import Order from "../models/Order.js";
import {
  createOrderRecord,
  releaseOrderInventory,
} from "../services/orderService.js";
import mongoose from "mongoose";

export async function createOrder(req, res) {
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = "cod",
      couponCode = "",
    } = req.body;
    if (paymentMethod !== "cod")
      return res
        .status(400)
        .json({
          message: "Use the secure payment checkout for online payments.",
        });
    const order = await createOrderRecord({
      buyer: req.user,
      items,
      shippingAddress,
      paymentMethod,
      couponCode,
    });
    return res.status(201).json({ order });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "Could not place your order." });
  }
}

export async function listOrders(req, res) {
  const filter = {};
  if (req.user.role === "buyer") filter.buyer = req.user._id;
  if (req.user.role === "seller") filter["items.seller"] = req.user._id;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  return res.json(
    orders.map((order) =>
      req.user.role === "seller"
        ? {
            ...order,
            items: order.items.filter(
              (item) => String(item.seller) === String(req.user._id),
            ),
          }
        : order,
    ),
  );
}

export async function cancelOrder(req, res) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: "Order id is invalid." });
  const order = await Order.findOne({
    _id: req.params.id,
    buyer: req.user._id,
  });
  if (!order) return res.status(404).json({ message: "Order not found." });
  if (
    ["shipped", "out_for_delivery", "delivered", "cancelled"].includes(
      order.status,
    )
  ) {
    return res
      .status(409)
      .json({ message: "This order can no longer be cancelled online." });
  }
  if (order.paymentMethod !== "cod")
    return res
      .status(409)
      .json({
        message:
          "Cancel an online payment through its payment provider checkout page.",
      });
  if (order.paymentStatus === "paid")
    return res
      .status(409)
      .json({
        message:
          "Contact customer support to request a refund for a paid order.",
      });
  const cancelled = await releaseOrderInventory(
    order._id,
    "Cancelled by buyer",
  );
  return res.json({ order: cancelled || (await Order.findById(order._id)) });
}
