import { z } from "zod";
import { randomInt } from "node:crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import {
  calculateDiscount,
  findCoupon,
  releaseCoupon,
  reserveCoupon,
} from "./couponService.js";

const cartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantSku: z.string().optional().default(""),
        quantity: z.coerce.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(30),
});

export const addressSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+() -]{10,16}$/),
  line1: z.string().trim().min(4).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().max(100).optional().default(""),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/),
});

export async function quoteCart(inputItems) {
  const parsed = cartSchema.safeParse({ items: inputItems });
  if (!parsed.success)
    throw new Error("Check the products and quantities in your bag.");
  const lines = [];
  for (const item of parsed.data.items) {
    const product = await Product.findOne({
      _id: item.productId,
      status: "published",
    }).lean();
    if (!product)
      throw new Error("A product in your bag is no longer available.");
    let variant = null;
    if (product.variants?.length) {
      variant = product.variants.find((entry) => entry.sku === item.variantSku);
      if (!variant)
        throw new Error(`Choose an available option for ${product.name}.`);
      if (variant.stock < item.quantity)
        throw new Error(
          `${product.name} has only ${variant.stock} of this option left.`,
        );
    } else {
      if (item.variantSku)
        throw new Error(
          `Refresh the options for ${product.name} and try again.`,
        );
      if (product.stock < item.quantity)
        throw new Error(`${product.name} has only ${product.stock} left.`);
    }
    lines.push({
      product: product._id,
      name: product.name,
      image: product.image,
      seller: product.seller,
      sellerName: product.sellerName,
      variantSku: variant?.sku || "",
      variantLabel: variant?.label || "",
      size: variant?.size || "",
      color: variant?.color || "",
      quantity: item.quantity,
      price: product.price,
    });
  }
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0,
  );
  const shippingFee = subtotal >= 1499 ? 0 : 99;
  return { lines, subtotal, shippingFee };
}

async function changeInventory(lines, direction) {
  for (const line of lines) {
    if (line.variantSku) {
      await Product.updateOne(
        { _id: line.product, "variants.sku": line.variantSku },
        {
          $inc: {
            "variants.$.stock": direction * line.quantity,
            stock: direction * line.quantity,
          },
        },
      );
    } else {
      await Product.updateOne(
        { _id: line.product },
        { $inc: { stock: direction * line.quantity } },
      );
    }
  }
}

async function reserveInventory(lines) {
  const reserved = [];
  try {
    for (const line of lines) {
      const query = { _id: line.product, status: "published" };
      const update = { $inc: { stock: -line.quantity } };
      if (line.variantSku) {
        query.variants = {
          $elemMatch: { sku: line.variantSku, stock: { $gte: line.quantity } },
        };
        update.$inc["variants.$.stock"] = -line.quantity;
      } else {
        query.stock = { $gte: line.quantity };
      }
      const updated = await Product.findOneAndUpdate(query, update, {
        new: true,
      });
      if (!updated)
        throw new Error(
          `${line.name} sold out while you were checking out. Please review your bag.`,
        );
      reserved.push(line);
    }
  } catch (error) {
    await changeInventory(reserved, 1);
    throw error;
  }
}

export async function createOrderRecord({
  buyer,
  items,
  shippingAddress,
  paymentMethod,
  couponCode = "",
  status = "placed",
}) {
  const parsedAddress = addressSchema.safeParse(shippingAddress);
  if (!parsedAddress.success)
    throw new Error(
      "Enter a valid delivery name, phone, address, city and six-digit PIN code.",
    );
  const quote = await quoteCart(items);
  const coupon = couponCode ? await findCoupon(couponCode) : null;
  const discount = calculateDiscount(coupon, quote.subtotal);
  let couponReserved = false;
  await reserveInventory(quote.lines);
  try {
    await reserveCoupon(coupon);
    couponReserved = Boolean(coupon);
    const order = await Order.create({
      orderNumber: `MR-${Date.now().toString().slice(-8)}-${randomInt(1000, 10000)}`,
      buyer: buyer._id,
      buyerName: buyer.name,
      items: quote.lines,
      subtotal: quote.subtotal,
      discount,
      couponCode: coupon?.code || "",
      shippingFee: quote.shippingFee,
      total: quote.subtotal - discount + quote.shippingFee,
      shippingAddress: parsedAddress.data,
      paymentMethod,
      paymentStatus: "pending",
      status,
      statusHistory: [
        {
          status,
          note:
            status === "pending_payment"
              ? "Waiting for payment confirmation"
              : "Order received",
        },
      ],
    });
    return order;
  } catch (error) {
    await changeInventory(quote.lines, 1);
    if (couponReserved) await releaseCoupon(coupon.code);
    throw error;
  }
}

export async function releaseOrderInventory(
  orderId,
  note = "Payment was not completed",
) {
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      inventoryReleased: false,
      status: { $nin: ["delivered", "cancelled"] },
    },
    {
      $set: { inventoryReleased: true, status: "cancelled" },
      $push: {
        statusHistory: { status: "cancelled", note, createdAt: new Date() },
      },
    },
    { new: true },
  );
  if (!order) return null;
  if (order.paymentMethod !== "cod" && order.paymentStatus === "pending") {
    await Order.updateOne({ _id: order._id }, { paymentStatus: "failed" });
    order.paymentStatus = "failed";
  }
  await changeInventory(order.items, 1);
  await releaseCoupon(order.couponCode);
  return order;
}

export async function failPendingPaymentOrder(
  orderId,
  note = "Payment was not completed",
) {
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      inventoryReleased: false,
      status: "pending_payment",
      paymentStatus: "pending",
    },
    {
      $set: {
        inventoryReleased: true,
        status: "cancelled",
        paymentStatus: "failed",
      },
      $push: {
        statusHistory: { status: "cancelled", note, createdAt: new Date() },
      },
    },
    { new: true },
  );
  if (!order) return null;
  await changeInventory(order.items, 1);
  await releaseCoupon(order.couponCode);
  return order;
}

export async function confirmOrderPayment(orderId, paymentId) {
  return Order.findOneAndUpdate(
    { _id: orderId, status: "pending_payment", paymentStatus: "pending" },
    {
      $set: {
        paymentStatus: "paid",
        paymentId,
        paymentVerificationMethod: "gateway",
        paymentVerificationReference: paymentId,
        paymentVerifiedBy: null,
        paymentVerifiedAt: new Date(),
        status: "placed",
      },
      $push: {
        statusHistory: {
          status: "placed",
          note: "Payment confirmed",
          createdAt: new Date(),
        },
      },
    },
    { new: true },
  );
}

export async function manuallyConfirmPendingPayment({
  orderId,
  adminId,
  reference,
}) {
  const verifiedAt = new Date();
  return Order.findOneAndUpdate(
    {
      _id: orderId,
      status: "pending_payment",
      paymentStatus: "pending",
      paymentMethod: { $in: ["razorpay", "stripe"] },
      inventoryReleased: false,
    },
    {
      $set: {
        paymentStatus: "paid",
        paymentVerificationMethod: "admin_manual",
        paymentVerificationReference: reference,
        paymentVerifiedBy: adminId,
        paymentVerifiedAt: verifiedAt,
        status: "placed",
      },
      $push: {
        statusHistory: {
          status: "placed",
          note: `Payment manually verified by admin. Reference: ${reference}`,
          createdAt: verifiedAt,
        },
      },
    },
    { new: true },
  );
}
