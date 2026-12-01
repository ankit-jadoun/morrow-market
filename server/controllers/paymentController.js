import mongoose from "mongoose";
import Order from "../models/Order.js";
import {
  createOrderRecord,
  failPendingPaymentOrder,
  quoteCart,
} from "../services/orderService.js";
import { calculateDiscount, findCoupon } from "../services/couponService.js";
import {
  cancelPendingProviderCheckout,
  createProviderCheckout,
  isPaymentProviderReady,
  verifyRazorpayCheckout,
  verifyStripeCheckout,
} from "../services/paymentService.js";

export async function paymentOptions(_req, res) {
  return res.json({
    cod: true,
    razorpay: isPaymentProviderReady("razorpay"),
    stripe: isPaymentProviderReady("stripe"),
    currency: "INR",
  });
}

export async function startCheckout(req, res) {
  let order;
  try {
    const { items, shippingAddress, paymentMethod, couponCode = "" } = req.body;
    if (!["razorpay", "stripe"].includes(paymentMethod))
      return res
        .status(400)
        .json({ message: "Choose Razorpay or Stripe for online checkout." });
    if (!isPaymentProviderReady(paymentMethod))
      return res
        .status(503)
        .json({
          message: `${paymentMethod} is not configured. Add its test keys to server/.env.`,
        });
    order = await createOrderRecord({
      buyer: req.user,
      items,
      shippingAddress,
      paymentMethod,
      couponCode,
      status: "pending_payment",
    });
    const checkout = await createProviderCheckout(order, paymentMethod);
    return res
      .status(201)
      .json({
        ...checkout,
        total: order.total,
        subtotal: order.subtotal,
        discount: order.discount,
      });
  } catch (error) {
    if (order)
      await failPendingPaymentOrder(
        order._id,
        "Payment checkout could not be started",
      );
    return res
      .status(400)
      .json({ message: error.message || "Could not start payment checkout." });
  }
}

export async function confirmRazorpay(req, res) {
  try {
    const order = await verifyRazorpayCheckout({
      orderId: req.body.orderId,
      buyerId: req.user._id,
      paymentId: req.body.razorpay_payment_id,
      signature: req.body.razorpay_signature,
    });
    return res.json({ order, verified: order.paymentStatus === "paid" });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "Could not verify Razorpay payment." });
  }
}

export async function confirmStripe(req, res) {
  try {
    const order = await verifyStripeCheckout({
      sessionId: req.query.session_id,
      buyerId: req.user._id,
    });
    return res.json({ order, verified: order.paymentStatus === "paid" });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "Could not verify Stripe payment." });
  }
}

export async function cancelPendingCheckout(req, res) {
  if (!mongoose.isValidObjectId(req.body.orderId))
    return res.status(400).json({ message: "Order id is invalid." });
  try {
    const cancelled = await cancelPendingProviderCheckout({
      orderId: req.body.orderId,
      buyerId: req.user._id,
    });
    if (!cancelled)
      return res
        .status(404)
        .json({ message: "Pending payment checkout not found." });
    return res.json({ cancelled: true, order: cancelled });
  } catch (error) {
    return res
      .status(409)
      .json({
        message: error.message || "Payment checkout cannot be cancelled yet.",
      });
  }
}

export async function validateCoupon(req, res) {
  try {
    const quote = await quoteCart(req.body.items);
    const coupon = await findCoupon(req.body.code);
    const discount = calculateDiscount(coupon, quote.subtotal);
    return res.json({
      code: coupon.code,
      subtotal: quote.subtotal,
      discount,
      shippingFee: quote.shippingFee,
      total: quote.subtotal - discount + quote.shippingFee,
    });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "This coupon could not be applied." });
  }
}
