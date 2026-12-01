import crypto from "node:crypto";
import Razorpay from "razorpay";
import Stripe from "stripe";
import Order from "../models/Order.js";
import {
  confirmOrderPayment,
  failPendingPaymentOrder,
} from "./orderService.js";

function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY)
    throw new Error(
      "Stripe is not configured yet. Add STRIPE_SECRET_KEY to server/.env.",
    );
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

function razorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET)
    throw new Error(
      "Razorpay is not configured yet. Add its test keys to server/.env.",
    );
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

export function isPaymentProviderReady(provider) {
  return provider === "stripe"
    ? Boolean(process.env.STRIPE_SECRET_KEY)
    : provider === "razorpay"
      ? Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
      : provider === "cod";
}

export async function createProviderCheckout(order, provider, gatewayClient) {
  if (provider === "stripe") {
    const stripe = gatewayClient || stripeClient();
    const currency = "inr";
    const clientUrl =
      (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // Restrict the dynamically selected payment methods to cards.
      allowed_payment_method_types: ["card"],
      client_reference_id: String(order._id),
      customer_email: order.shippingAddress?.email,
      metadata: { orderId: String(order._id), orderNumber: order.orderNumber },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: Math.round(order.total * 100),
            product_data: { name: `Morrow order ${order.orderNumber}` },
          },
        },
      ],
      success_url: `${clientUrl}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/?payment=cancelled&order_id=${order._id}`,
    });
    await Order.updateOne(
      { _id: order._id },
      { paymentProviderSessionId: session.id },
    );
    return {
      provider: "stripe",
      checkoutUrl: session.url,
      sessionId: session.id,
      orderId: order._id,
    };
  }

  if (provider === "razorpay") {
    const razorpay = gatewayClient || razorpayClient();
    const providerOrder = await razorpay.orders.create({
      amount: Math.round(order.total * 100),
      currency: "INR",
      receipt: order.orderNumber,
      notes: { orderId: String(order._id) },
    });
    await Order.updateOne(
      { _id: order._id },
      { paymentProviderOrderId: providerOrder.id },
    );
    return {
      provider: "razorpay",
      orderId: order._id,
      razorpayOrderId: providerOrder.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      amount: providerOrder.amount,
      currency: providerOrder.currency,
      name: "Morrow Market",
      description: `Order ${order.orderNumber}`,
      prefill: {
        name: order.shippingAddress.name,
        contact: order.shippingAddress.phone,
      },
    };
  }
  throw new Error("Select a supported payment method.");
}

export async function verifyRazorpayCheckout({
  orderId,
  buyerId,
  paymentId,
  signature,
  gatewayClient,
}) {
  const order = await Order.findOne({
    _id: orderId,
    buyer: buyerId,
    paymentMethod: "razorpay",
  });
  if (!order || !order.paymentProviderOrderId)
    throw new Error("Payment order not found.");
  if (order.status !== "pending_payment" && order.paymentStatus !== "paid")
    throw new Error("This order is no longer awaiting payment.");
  if (!signature || !paymentId)
    throw new Error("Payment response is incomplete.");
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new Error("Razorpay is not configured yet.");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${order.paymentProviderOrderId}|${paymentId}`)
    .digest("hex");
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    receivedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
  ) {
    throw new Error("Razorpay payment signature could not be verified.");
  }
  const payment = await (gatewayClient || razorpayClient()).payments.fetch(
    paymentId,
  );
  if (
    payment.order_id !== order.paymentProviderOrderId ||
    payment.status !== "captured"
  ) {
    throw new Error(
      "Payment has not been captured yet. Your order will update when the gateway confirms it.",
    );
  }
  if (
    Number(payment.amount) !== Math.round(order.total * 100) ||
    payment.currency !== "INR"
  ) {
    throw new Error("The verified payment amount does not match this order.");
  }
  const updated = await confirmOrderPayment(order._id, paymentId);
  return updated || Order.findById(order._id);
}

function assertStripeSessionMatchesOrder(session, order) {
  if (
    session.id !== order.paymentProviderSessionId ||
    session.metadata?.orderId !== String(order._id) ||
    session.client_reference_id !== String(order._id) ||
    session.mode !== "payment"
  ) {
    throw new Error("Stripe checkout session does not match this order.");
  }
  if (session.currency !== "inr")
    throw new Error("Stripe payment currency does not match this order.");
  if (Number(session.amount_total) !== Math.round(order.total * 100))
    throw new Error("The verified payment amount does not match this order.");
}

async function stripePaymentIntentStatus(stripe, session) {
  let intent = session.payment_intent;
  if (typeof intent === "string")
    intent = await stripe.paymentIntents.retrieve(intent);
  return intent?.status;
}

async function failPendingProviderOrder(orderId, note) {
  const failed = await failPendingPaymentOrder(orderId, note);
  const current = failed || (await Order.findById(orderId));
  if (current?.paymentStatus === "paid")
    return { state: "paid", order: current };
  if (current?.status === "cancelled" && current.paymentStatus === "failed")
    return { state: "failed", order: current };
  return { state: "not_pending", order: current };
}

export async function verifyStripeCheckout({
  sessionId,
  buyerId,
  gatewayClient,
}) {
  const stripe = gatewayClient || stripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const order = await Order.findOne({
    _id: session.metadata?.orderId,
    buyer: buyerId,
    paymentMethod: "stripe",
    paymentProviderSessionId: sessionId,
  });
  if (!order)
    throw new Error("Stripe checkout session does not match your order.");
  assertStripeSessionMatchesOrder(session, order);
  if (session.status !== "complete")
    throw new Error("Stripe checkout has not completed yet.");
  if (session.payment_status !== "paid")
    throw new Error("Stripe has not confirmed payment yet.");
  const paymentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id;
  const updated = await confirmOrderPayment(order._id, paymentId || session.id);
  return updated || Order.findById(order._id);
}

export async function reconcilePendingProviderPayment({
  orderId,
  gatewayClient,
}) {
  const order = await Order.findById(orderId);
  if (!order) return { state: "not_found", order: null };
  if (order.paymentStatus === "paid") return { state: "paid", order };
  if (order.status !== "pending_payment" || order.paymentStatus !== "pending")
    return { state: "not_pending", order };

  if (order.paymentMethod === "stripe") {
    if (!order.paymentProviderSessionId)
      throw new Error("Stripe checkout session is not linked to this order.");
    const stripe = gatewayClient || stripeClient();
    const session = await stripe.checkout.sessions.retrieve(
      order.paymentProviderSessionId,
    );
    assertStripeSessionMatchesOrder(session, order);

    if (session.payment_status === "paid") {
      const paymentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id || session.id;
      const confirmed = await confirmOrderPayment(order._id, paymentId);
      return {
        state: "paid",
        order: confirmed || (await Order.findById(order._id)),
      };
    }

    if (session.status === "expired") {
      return failPendingProviderOrder(
        order._id,
        "Stripe checkout expired before payment completed",
      );
    }

    if (session.status === "complete" && session.payment_status === "unpaid") {
      const intentStatus = await stripePaymentIntentStatus(stripe, session);
      if (["requires_payment_method", "canceled"].includes(intentStatus)) {
        return failPendingProviderOrder(
          order._id,
          "Stripe payment attempt failed",
        );
      }
    }

    return { state: "pending", order };
  }

  if (order.paymentMethod === "razorpay") {
    if (!order.paymentProviderOrderId)
      throw new Error("Razorpay order is not linked to this order.");
    const razorpay = gatewayClient || razorpayClient();
    const result = await razorpay.orders.fetchPayments(
      order.paymentProviderOrderId,
    );
    const payments = result.items || [];
    const captured = payments.find((payment) => payment.status === "captured");
    if (captured) {
      if (
        captured.order_id !== order.paymentProviderOrderId ||
        Number(captured.amount) !== Math.round(order.total * 100) ||
        captured.currency !== "INR"
      )
        throw new Error("Captured payment does not match this order.");
      const confirmed = await confirmOrderPayment(order._id, captured.id);
      return {
        state: "paid",
        order: confirmed || (await Order.findById(order._id)),
      };
    }

    const activePayment = payments.some((payment) =>
      ["authorized", "created", "pending"].includes(payment.status),
    );
    const terminalFailures = new Set(["failed", "cancelled", "refunded"]);
    if (
      payments.length > 0 &&
      !activePayment &&
      payments.every((payment) => terminalFailures.has(payment.status))
    ) {
      return failPendingProviderOrder(
        order._id,
        "Razorpay payment attempts failed",
      );
    }

    return { state: "pending", order };
  }

  return { state: "not_pending", order };
}

export async function cancelPendingProviderCheckout({ orderId, buyerId }) {
  const order = await Order.findOne({
    _id: orderId,
    buyer: buyerId,
    status: "pending_payment",
    paymentStatus: "pending",
  });
  if (!order) return null;
  if (order.paymentMethod === "stripe" && order.paymentProviderSessionId) {
    const stripe = stripeClient();
    let session = await stripe.checkout.sessions.retrieve(
      order.paymentProviderSessionId,
    );
    assertStripeSessionMatchesOrder(session, order);
    if (session.payment_status === "paid") {
      await confirmOrderPayment(
        order._id,
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id || session.id,
      );
      throw new Error(
        "Payment is complete and the order is being updated. Contact support to request a cancellation or refund.",
      );
    }
    if (session.status === "complete" && session.payment_status === "unpaid") {
      const intentStatus = await stripePaymentIntentStatus(stripe, session);
      if (["requires_payment_method", "canceled"].includes(intentStatus)) {
        const result = await failPendingProviderOrder(
          order._id,
          "Stripe payment attempt failed",
        );
        if (result.state === "failed") return result.order;
        if (result.state === "paid")
          throw new Error(
            "Payment is complete and the order is being updated. Contact support to request a cancellation or refund.",
          );
        if (result.order?.status === "cancelled") return result.order;
      }
    }
    if (session.status === "open")
      session = await stripe.checkout.sessions.expire(session.id);
    if (session.status !== "expired")
      throw new Error(
        "Checkout is still active with the payment provider. Please try again shortly.",
      );
  } else if (
    order.paymentMethod === "razorpay" &&
    order.paymentProviderOrderId
  ) {
    const razorpay = razorpayClient();
    const result = await razorpay.orders.fetchPayments(
      order.paymentProviderOrderId,
    );
    const payments = result.items || [];
    const captured = payments.find((payment) => payment.status === "captured");
    if (captured) {
      if (
        Number(captured.amount) !== Math.round(order.total * 100) ||
        captured.currency !== "INR"
      )
        throw new Error("Captured payment amount does not match this order.");
      await confirmOrderPayment(order._id, captured.id);
      throw new Error(
        "Payment is complete and the order is being updated. Contact support to request a cancellation or refund.",
      );
    }
    if (
      payments.some(
        (payment) =>
          payment.status === "authorized" ||
          payment.status === "created" ||
          payment.status === "pending",
      )
    )
      throw new Error(
        "The payment provider is still processing the payment. Check your order again shortly.",
      );
  }
  const result = await failPendingProviderOrder(
    order._id,
    "Payment checkout cancelled by buyer",
  );
  if (result.state === "paid")
    throw new Error(
      "Payment is complete and the order is being updated. Contact support to request a cancellation or refund.",
    );
  if (result.state === "not_pending")
    throw new Error("This payment order is no longer awaiting confirmation.");
  return result.order;
}

export async function expireStalePaymentOrders() {
  const staleOrders = await Order.find({
    status: "pending_payment",
    paymentStatus: "pending",
    paymentMethod: { $in: ["stripe", "razorpay"] },
    createdAt: { $lt: new Date(Date.now() - 30 * 60 * 1000) },
  })
    .limit(50)
    .select("_id buyer");
  for (const order of staleOrders) {
    try {
      await cancelPendingProviderCheckout({
        orderId: order._id,
        buyerId: order.buyer,
      });
    } catch {
      /* Payment in flight or provider temporarily unavailable; retry on the next sweep. */
    }
  }
}
