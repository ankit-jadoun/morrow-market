import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { publicUser } from "../utils/publicUser.js";
import {
  manuallyConfirmPendingPayment,
  releaseOrderInventory,
} from "../services/orderService.js";
import { reconcilePendingProviderPayment } from "../services/paymentService.js";

export async function overview(_req, res) {
  const [
    users,
    sellers,
    pendingSellers,
    products,
    pendingProducts,
    orders,
    revenue,
  ] = await Promise.all([
    User.countDocuments({ role: "buyer" }),
    User.countDocuments({ role: "seller" }),
    User.countDocuments({ role: "seller", sellerStatus: "pending" }),
    Product.countDocuments(),
    Product.countDocuments({ status: "pending" }),
    Order.countDocuments(),
    Order.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
  ]);
  return res.json({
    users,
    sellers,
    pendingSellers,
    products,
    pendingProducts,
    orders,
    revenue: revenue[0]?.total || 0,
  });
}

export async function listUsers(_req, res) {
  const users = await User.find({ role: { $ne: "admin" } })
    .select("-passwordHash")
    .sort({ createdAt: -1 })
    .lean();
  return res.json(users.map((user) => ({ ...user, id: user._id })));
}

export async function listAllOrders(_req, res) {
  return res.json(await Order.find().sort({ createdAt: -1 }).lean());
}

export async function verifyOrderPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: "Order id is invalid." });

  const result = await reconcilePendingProviderPayment({
    orderId: req.params.id,
  });
  if (result.state === "not_found")
    return res.status(404).json({ message: "Order not found." });

  const messages = {
    paid: "Payment verified. Order moved to placed.",
    failed: "Payment failed. Order was cancelled and reserved stock was released.",
    pending: "The payment provider still reports this order as pending.",
    not_pending: "This order is no longer waiting for payment.",
  };
  return res.json({
    state: result.state,
    order: result.order,
    message: messages[result.state],
  });
}

export async function manuallyVerifyOrderPayment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: "Order id is invalid." });

  const reference = String(req.body.reference || "").trim();
  if (reference.length < 5 || reference.length > 200)
    return res.status(400).json({
      message: "Enter a payment reference or verification note (5–200 characters).",
    });

  const order = await manuallyConfirmPendingPayment({
    orderId: req.params.id,
    adminId: req.user._id,
    reference,
  });
  if (!order)
    return res.status(409).json({
      message: "Only pending online payments can be manually verified.",
    });

  return res.json({
    state: "paid",
    order,
    message: "Payment manually verified. Order moved to placed.",
  });
}

export async function updateSeller(req, res) {
  if (!["approved", "rejected"].includes(req.body.status))
    return res.status(400).json({ message: "Choose approved or rejected." });
  const seller = await User.findOneAndUpdate(
    { _id: req.params.id, role: "seller" },
    { sellerStatus: req.body.status },
    { new: true },
  ).select("-passwordHash");
  if (!seller) return res.status(404).json({ message: "Seller not found." });
  return res.json({ user: publicUser(seller) });
}

export async function updateOrder(req, res) {
  const validStatuses = [
    "placed",
    "confirmed",
    "processing",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];
  if (!validStatuses.includes(req.body.status))
    return res.status(400).json({ message: "Choose a valid order status." });
  const current = await Order.findById(req.params.id);
  if (!current) return res.status(404).json({ message: "Order not found." });
  if (current.status === req.body.status) return res.json({ order: current });
  if (req.body.status === "cancelled") {
    if (current.status === "pending_payment")
      return res
        .status(409)
        .json({
          message:
            "Cancel a pending checkout through the buyer or payment provider flow.",
        });
    if (current.paymentStatus === "paid")
      return res
        .status(409)
        .json({
          message:
            "Refund the payment through the gateway before cancelling a paid order.",
        });
    const cancelled = await releaseOrderInventory(
      req.params.id,
      "Cancelled by store admin",
    );
    if (cancelled) return res.json({ order: cancelled });
  }
  const nextStatuses = {
    placed: ["confirmed", "processing", "shipped"],
    confirmed: ["processing", "shipped"],
    processing: ["shipped"],
    shipped: ["out_for_delivery", "delivered"],
    out_for_delivery: ["delivered"],
  };
  if (!(nextStatuses[current.status] || []).includes(req.body.status))
    return res
      .status(409)
      .json({
        message: `An order cannot move from ${current.status} to ${req.body.status}.`,
      });
  const update = { status: req.body.status };
  if (req.body.status === "delivered" && current.paymentMethod === "cod")
    update.paymentStatus = "paid";
  if (req.body.status === "shipped") {
    update.trackingCode =
      req.body.trackingCode?.trim() ||
      `MR-TRK-${String(req.params.id).slice(-6).toUpperCase()}`;
  }
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    {
      $set: update,
      $push: {
        statusHistory: {
          status: req.body.status,
          note: req.body.note || `Order ${req.body.status}`,
          createdAt: new Date(),
        },
      },
    },
    { new: true },
  );
  if (!order) return res.status(404).json({ message: "Order not found." });
  return res.json({ order });
}
