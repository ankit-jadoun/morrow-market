import assert from "node:assert/strict";
import crypto from "node:crypto";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Coupon from "../models/Coupon.js";
import Review from "../models/Review.js";
import {
  createProviderCheckout,
  reconcilePendingProviderPayment,
  verifyRazorpayCheckout,
  verifyStripeCheckout,
} from "../services/paymentService.js";
import { ensureDemoCatalog } from "../services/catalogService.js";

let mongo;
let buyerToken;
let sellerToken;
let adminToken;
let sellerId;
let listingId;
let buyerId;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Coupon.deleteMany({}),
    Review.deleteMany({}),
  ]);
  await ensureDemoCatalog();
  const { seedAdmin } = await import("../seed-admin.js");
  const admin = await seedAdmin({
    email: "admin@morrow.store",
    password: "Morrow-Admin!2026",
    name: "Test Admin",
  });
  assert.equal(admin.email, "admin@morrow.store");
  await seedAdmin({
    email: "admin@morrow.store",
    password: "Morrow-Admin!2026",
    name: "Test Admin",
  });
  assert.equal(
    await User.countDocuments({ role: "admin" }),
    1,
    "admin seeding updates the same admin record",
  );
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test("catalog, authentication, seller review, moderation, checkout, and admin order tools work end to end", async () => {
  const health = await request(app).get("/api/health").expect(200);
  assert.equal(health.body.database, "connected");
  await request(app).get("/api/products/demo-2/reviews").expect(400);

  const catalog = await request(app).get("/api/products").expect(200);
  assert.equal(catalog.body.length, 16);
  assert.ok(
    catalog.body.every((product) => product.images.length === 4),
    "every product has a four-photo gallery",
  );
  assert.ok(
    catalog.body.every(
      (product) =>
        product.variants.length > 0 &&
        product.variants.every((variant) => variant.stock > 0),
    ),
    "catalog products expose in-stock size and colour options",
  );
  for (const category of ["Jewellery", "Watches", "Beauty", "Personal Care"]) {
    assert.ok(
      catalog.body.some((product) => product.category === category),
      `${category} catalog section exists`,
    );
  }
  const jewellery = await request(app)
    .get("/api/products?category=Jewellery")
    .expect(200);
  assert.ok(jewellery.body.length >= 2);
  const search = await request(app)
    .get("/api/products?search=serum")
    .expect(200);
  assert.ok(search.body.some((product) => product.name === "Daily Dew Serum"));
  const sorted = await request(app)
    .get("/api/products?category=Shoes&sort=price_asc&available=true")
    .expect(200);
  assert.ok(sorted.body.length > 0);
  assert.deepEqual(
    sorted.body.map((product) => product.price),
    [...sorted.body.map((product) => product.price)].sort((a, b) => a - b),
  );
  await request(app).get("/api/products?minRating=8").expect(400);

  const buyer = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test Buyer",
      email: "buyer@example.test",
      password: "buyer-password-123",
    })
    .expect(201);
  buyerToken = buyer.body.token;
  buyerId = buyer.body.user.id;
  assert.equal(buyer.body.user.role, "buyer");
  await request(app)
    .post("/api/auth/register")
    .send({
      name: "Duplicate",
      email: "buyer@example.test",
      password: "buyer-password-123",
    })
    .expect(409);
  await request(app)
    .post("/api/auth/login")
    .send({ email: "buyer@example.test", password: "incorrect-password" })
    .expect(401);
  await request(app)
    .get("/api/auth/me")
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(200);
  await request(app)
    .get("/api/products/mine")
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(403);

  const seller = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test Seller",
      email: "seller@example.test",
      password: "seller-password-123",
      role: "seller",
      shopName: "Sample Studio",
    })
    .expect(201);
  sellerToken = seller.body.token;
  sellerId = seller.body.user.id;
  assert.equal(seller.body.user.sellerStatus, "pending");
  const listing = await request(app)
    .post("/api/products")
    .set("Authorization", `Bearer ${sellerToken}`)
    .send({
      name: "Test Seller Shirt",
      category: "Clothing",
      price: 1200,
      image: "https://images.example.test/shirt.jpg",
      images: [
        "https://images.example.test/shirt.jpg",
        "https://images.example.test/shirt-detail.jpg",
      ],
      stock: 8,
      variants: [
        {
          sku: "shirt-s-natural",
          label: "S / Natural",
          size: "S",
          color: "Natural",
          stock: 4,
        },
        {
          sku: "shirt-m-natural",
          label: "M / Natural",
          size: "M",
          color: "Natural",
          stock: 4,
        },
      ],
    })
    .expect(201);
  listingId = listing.body.product._id;
  assert.equal(listing.body.product.status, "pending");
  assert.equal(listing.body.product.variants.length, 2);
  assert.equal(listing.body.product.images.length, 4);
  assert.equal(listing.body.product.stock, 8);
  await request(app)
    .patch(`/api/products/${listingId}`)
    .set("Authorization", `Bearer ${sellerToken}`)
    .send({ status: "published" })
    .expect(200);
  assert.equal(
    (await Product.findById(listingId)).status,
    "pending",
    "seller cannot bypass product review",
  );
  assert.equal(
    (await Product.findById(listingId)).stock,
    8,
    "seller status edits cannot reset inventory",
  );
  await request(app)
    .post("/api/products")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({
      name: "Unauthorized",
      category: "Shoes",
      price: 100,
      image: "https://images.example.test/item.jpg",
    })
    .expect(403);

  const adminLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: "admin@morrow.store", password: "Morrow-Admin!2026" })
    .expect(200);
  adminToken = adminLogin.body.token;
  const overviewBeforeOrder = await request(app)
    .get("/api/admin/overview")
    .set("Authorization", `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(overviewBeforeOrder.body.pendingSellers, 1);
  assert.equal(overviewBeforeOrder.body.pendingProducts, 1);
  await request(app)
    .patch(`/api/admin/sellers/${sellerId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "approved" })
    .expect(200);
  assert.equal((await User.findById(sellerId)).sellerStatus, "approved");
  await request(app)
    .patch(`/api/products/${listingId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "published" })
    .expect(200);
  assert.ok(
    (await request(app).get("/api/products").expect(200)).body.some(
      (product) => product._id === listingId,
    ),
  );
  const saved = await request(app)
    .put(`/api/wishlist/${listingId}`)
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(200);
  assert.equal(saved.body.saved, true);
  const wishlist = await request(app)
    .get("/api/wishlist")
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(200);
  assert.equal(wishlist.body.length, 1);
  await request(app)
    .get("/api/admin/users")
    .set("Authorization", `Bearer ${adminToken}`)
    .expect(200);
  await request(app)
    .get("/api/admin/orders")
    .set("Authorization", `Bearer ${adminToken}`)
    .expect(200);
  await request(app)
    .get("/api/admin/overview")
    .set("Authorization", `Bearer ${sellerToken}`)
    .expect(403);
  const defaultCoupons = await request(app)
    .get("/api/admin/coupons")
    .set("Authorization", `Bearer ${adminToken}`)
    .expect(200);
  assert.ok(defaultCoupons.body.some((coupon) => coupon.code === "WELCOME10"));
  const createdCoupon = await request(app)
    .post("/api/admin/coupons")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      code: "APITEST20",
      discountType: "percentage",
      amount: 20,
      maxDiscount: 300,
      minSubtotal: 1000,
      usageLimit: 5,
      expiresAt: "",
    })
    .expect(201);
  await request(app)
    .patch(`/api/admin/coupons/${createdCoupon.body.coupon._id}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ active: false })
    .expect(200);

  const address = {
    name: "Test Buyer",
    phone: "9876543210",
    line1: "10 Market Road",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
  };
  await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ items: [{ productId: listingId, quantity: 2 }] })
    .expect(400);
  const item = {
    productId: listingId,
    variantSku: "shirt-s-natural",
    quantity: 2,
  };
  const couponPreview = await request(app)
    .post("/api/payments/coupon/validate")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ code: "WELCOME10", items: [item] })
    .expect(200);
  assert.deepEqual(
    {
      subtotal: couponPreview.body.subtotal,
      discount: couponPreview.body.discount,
      shippingFee: couponPreview.body.shippingFee,
      total: couponPreview.body.total,
    },
    { subtotal: 2400, discount: 240, shippingFee: 0, total: 2160 },
  );
  await request(app)
    .post("/api/payments/coupon/validate")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ code: "APITEST20", items: [item] })
    .expect(400);
  const paymentOptions = await request(app)
    .get("/api/payments/options")
    .expect(200);
  assert.equal(paymentOptions.body.cod, true);
  assert.equal(paymentOptions.body.razorpay, false);
  assert.equal(paymentOptions.body.stripe, false);
  await request(app)
    .post("/api/payments/checkout")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({
      items: [item],
      shippingAddress: address,
      paymentMethod: "razorpay",
    })
    .expect(503);
  const cloudEnv = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ].map((key) => [key, process.env[key]]);
  try {
    process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
    process.env.CLOUDINARY_API_KEY = "test-key";
    process.env.CLOUDINARY_API_SECRET = "test-secret";
    const uploadSignature = await request(app)
      .post("/api/uploads/signature")
      .set("Authorization", `Bearer ${sellerToken}`)
      .expect(200);
    assert.equal(uploadSignature.body.cloudName, "test-cloud");
    assert.equal(uploadSignature.body.folder, "morrow/products");
    assert.ok(uploadSignature.body.signature.length > 20);
  } finally {
    for (const [key, value] of cloudEnv)
      value === undefined
        ? delete process.env[key]
        : (process.env[key] = value);
  }
  await request(app)
    .post("/api/uploads/signature")
    .set("Authorization", `Bearer ${sellerToken}`)
    .expect(503);
  await request(app)
    .post("/api/payments/razorpay/webhook")
    .send("{}")
    .expect(404);
  await request(app)
    .post("/api/payments/stripe/webhook")
    .send("{}")
    .expect(404);
  const checkout = await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({
      items: [item],
      shippingAddress: address,
      paymentMethod: "cod",
      couponCode: "WELCOME10",
    })
    .expect(201);
  const orderId = checkout.body.order._id;
  assert.equal(checkout.body.order.total, 2160);
  assert.equal(checkout.body.order.subtotal, 2400);
  assert.equal(checkout.body.order.discount, 240);
  assert.equal(checkout.body.order.items[0].variantLabel, "S / Natural");
  assert.equal(checkout.body.order.paymentMethod, "cod");
  assert.deepEqual(checkout.body.order.shippingAddress, address);
  assert.equal(
    (await Product.findById(listingId)).stock,
    6,
    "stock is reduced after checkout",
  );
  assert.equal(
    (await Product.findById(listingId)).variants.find(
      (variant) => variant.sku === "shirt-s-natural",
    ).stock,
    2,
  );
  await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ items: [{ ...item, quantity: 3 }], shippingAddress: address })
    .expect(400);

  const buyerOrders = await request(app)
    .get("/api/orders")
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(200);
  assert.equal(buyerOrders.body.length, 1);
  assert.equal(String(buyerOrders.body[0].buyer), buyerId);
  const sellerOrders = await request(app)
    .get("/api/orders")
    .set("Authorization", `Bearer ${sellerToken}`)
    .expect(200);
  assert.equal(sellerOrders.body.length, 1);
  assert.equal(sellerOrders.body[0].items.length, 1);
  await request(app)
    .patch(`/api/admin/orders/${orderId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "shipped" })
    .expect(200);
  const shippedOrder = (
    await request(app)
      .get("/api/orders")
      .set("Authorization", `Bearer ${buyerToken}`)
      .expect(200)
  ).body[0];
  assert.equal(shippedOrder.status, "shipped");
  assert.ok(shippedOrder.trackingCode.startsWith("MR-TRK-"));
  assert.ok(
    shippedOrder.statusHistory.some((event) => event.status === "shipped"),
  );
  await request(app)
    .post(`/api/products/${listingId}/reviews`)
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ rating: 5, body: "Lovely product and the size fits well." })
    .expect(403);
  await request(app)
    .patch(`/api/admin/orders/${orderId}`)
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ status: "delivered" })
    .expect(200);
  const review = await request(app)
    .post(`/api/products/${listingId}/reviews`)
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({
      rating: 5,
      title: "Really lovely",
      body: "Lovely product and the size fits well.",
    })
    .expect(201);
  assert.equal(review.body.review.verifiedPurchase, true);
  await request(app)
    .post(`/api/products/${listingId}/reviews`)
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({ rating: 4, body: "This duplicate review should fail." })
    .expect(409);
  assert.equal((await Product.findById(listingId)).ratingAverage, 5);
  assert.equal(await Review.countDocuments({ product: listingId }), 1);

  const secondOrder = await request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${buyerToken}`)
    .send({
      items: [
        { productId: listingId, variantSku: "shirt-s-natural", quantity: 1 },
      ],
      shippingAddress: address,
      paymentMethod: "cod",
    })
    .expect(201);
  assert.equal(
    secondOrder.body.order.shippingFee,
    99,
    "small orders include the visible delivery fee",
  );
  assert.equal((await Product.findById(listingId)).stock, 5);
  await request(app)
    .patch(`/api/orders/${secondOrder.body.order._id}/cancel`)
    .set("Authorization", `Bearer ${buyerToken}`)
    .expect(200);
  assert.equal(
    (await Product.findById(listingId)).stock,
    6,
    "cancelled COD order returns stock",
  );

  const overviewAfterOrder = await request(app)
    .get("/api/admin/overview")
    .set("Authorization", `Bearer ${adminToken}`)
    .expect(200);
  assert.equal(overviewAfterOrder.body.orders, 2);
  assert.equal(overviewAfterOrder.body.revenue, 2160);

  const originalRazorpaySecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.RAZORPAY_KEY_SECRET = "test-razorpay-checkout-secret";
  let razorpayOrder;
  let stripeOrder;
  let manualOrder;
  try {
    manualOrder = await Order.create({
      orderNumber: "MR-TEST-MANUAL-0001",
      buyer: buyerId,
      buyerName: "Test Buyer",
      subtotal: 1200,
      total: 1200,
      paymentMethod: "stripe",
      paymentStatus: "pending",
      status: "pending_payment",
    });
    await request(app)
      .post(`/api/admin/orders/${manualOrder._id}/manual-verify-payment`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reference: "no" })
      .expect(400);
    const manuallyVerified = await request(app)
      .post(`/api/admin/orders/${manualOrder._id}/manual-verify-payment`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reference: "BANK-TRANSFER-TEST-001" })
      .expect(200);
    assert.equal(manuallyVerified.body.order.status, "placed");
    assert.equal(manuallyVerified.body.order.paymentStatus, "paid");
    assert.equal(
      manuallyVerified.body.order.paymentVerificationMethod,
      "admin_manual",
    );
    assert.equal(
      manuallyVerified.body.order.paymentVerificationReference,
      "BANK-TRANSFER-TEST-001",
    );

    razorpayOrder = await Order.create({
      orderNumber: "MR-TEST-RZP-0001",
      buyer: buyerId,
      buyerName: "Test Buyer",
      subtotal: 2400,
      total: 2400,
      paymentMethod: "razorpay",
      paymentStatus: "pending",
      status: "pending_payment",
      shippingAddress: {
        name: "Test Buyer",
        phone: "9876543210",
        line1: "10 Market Road",
        city: "Pune",
        state: "Maharashtra",
        pincode: "411001",
      },
    });
    const fakeRazorpayCheckout = {
      orders: {
        create: async (payload) => {
          assert.equal(payload.amount, 240000);
          assert.equal(payload.currency, "INR");
          assert.equal(payload.receipt, razorpayOrder.orderNumber);
          return {
            id: "order_test_morrow_0001",
            amount: payload.amount,
            currency: payload.currency,
          };
        },
      },
    };
    const razorpayCheckout = await createProviderCheckout(
      razorpayOrder,
      "razorpay",
      fakeRazorpayCheckout,
    );
    assert.equal(razorpayCheckout.razorpayOrderId, "order_test_morrow_0001");
    razorpayOrder = await Order.findById(razorpayOrder._id);
    const razorpayPaymentId = "pay_test_morrow_0001";
    const razorpaySignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrder.paymentProviderOrderId}|${razorpayPaymentId}`)
      .digest("hex");
    const fakeRazorpay = {
      payments: {
        fetch: async (paymentId) => ({
          id: paymentId,
          order_id: razorpayOrder.paymentProviderOrderId,
          status: "captured",
          amount: 240000,
          currency: "INR",
        }),
      },
      orders: {
        fetchPayments: async (providerOrderId) => ({
          items: [
            {
              id: razorpayPaymentId,
              order_id: providerOrderId,
              status: "captured",
              amount: 240000,
              currency: "INR",
            },
          ],
        }),
      },
    };
    const reconciledRazorpay = await reconcilePendingProviderPayment({
      orderId: razorpayOrder._id,
      gatewayClient: fakeRazorpay,
    });
    assert.equal(reconciledRazorpay.state, "paid");
    assert.equal(reconciledRazorpay.order.status, "placed");
    await assert.rejects(
      verifyRazorpayCheckout({
        orderId: razorpayOrder._id,
        buyerId,
        paymentId: razorpayPaymentId,
        signature: "invalid-signature",
        gatewayClient: fakeRazorpay,
      }),
      /signature could not be verified/,
    );
    await assert.rejects(
      verifyRazorpayCheckout({
        orderId: razorpayOrder._id,
        buyerId,
        paymentId: razorpayPaymentId,
        signature: razorpaySignature,
        gatewayClient: {
          payments: {
            fetch: async () => ({
              order_id: razorpayOrder.paymentProviderOrderId,
              status: "captured",
              amount: 100,
              currency: "INR",
            }),
          },
        },
      }),
      /amount does not match/,
    );
    const verifiedRazorpay = await verifyRazorpayCheckout({
      orderId: razorpayOrder._id,
      buyerId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
      gatewayClient: fakeRazorpay,
    });
    assert.equal(verifiedRazorpay.paymentStatus, "paid");
    assert.equal(verifiedRazorpay.status, "placed");
    assert.equal(verifiedRazorpay.paymentId, razorpayPaymentId);

    stripeOrder = await Order.create({
      orderNumber: "MR-TEST-STRIPE-0001",
      buyer: buyerId,
      buyerName: "Test Buyer",
      subtotal: 2400,
      total: 2400,
      paymentMethod: "stripe",
      paymentStatus: "pending",
      status: "pending_payment",
    });
    let stripeSession;
    const fakeStripe = {
      checkout: {
        sessions: {
          create: async (payload) => {
            assert.deepEqual(payload.allowed_payment_method_types, ["card"]);
            assert.equal(payload.client_reference_id, String(stripeOrder._id));
            assert.equal(payload.line_items[0].price_data.unit_amount, 240000);
            return {
              id: "cs_test_morrow_0001",
              url: "https://checkout.stripe.test/session",
            };
          },
          retrieve: async () => stripeSession,
        },
      },
    };
    const stripeCheckout = await createProviderCheckout(
      stripeOrder,
      "stripe",
      fakeStripe,
    );
    assert.equal(stripeCheckout.sessionId, "cs_test_morrow_0001");
    stripeOrder = await Order.findById(stripeOrder._id);
    stripeSession = {
      id: stripeOrder.paymentProviderSessionId,
      client_reference_id: String(stripeOrder._id),
      metadata: { orderId: String(stripeOrder._id) },
      mode: "payment",
      status: "complete",
      payment_status: "paid",
      currency: "inr",
      amount_total: 240000,
      payment_intent: "pi_test_morrow_0001",
    };
    const reconciledStripe = await reconcilePendingProviderPayment({
      orderId: stripeOrder._id,
      gatewayClient: fakeStripe,
    });
    assert.equal(reconciledStripe.state, "paid");
    assert.equal(reconciledStripe.order.status, "placed");
    await assert.rejects(
      verifyStripeCheckout({
        sessionId: stripeOrder.paymentProviderSessionId,
        buyerId,
        gatewayClient: {
          checkout: {
            sessions: {
              retrieve: async () => ({ ...stripeSession, amount_total: 100 }),
            },
          },
        },
      }),
      /amount does not match/,
    );
    const verifiedStripe = await verifyStripeCheckout({
      sessionId: stripeOrder.paymentProviderSessionId,
      buyerId,
      gatewayClient: fakeStripe,
    });
    assert.equal(verifiedStripe.paymentStatus, "paid");
    assert.equal(verifiedStripe.status, "placed");
    assert.equal(verifiedStripe.paymentId, "pi_test_morrow_0001");
  } finally {
    originalRazorpaySecret === undefined
      ? delete process.env.RAZORPAY_KEY_SECRET
      : (process.env.RAZORPAY_KEY_SECRET = originalRazorpaySecret);
    await Order.deleteMany({
      _id: {
        $in: [manualOrder?._id, razorpayOrder?._id, stripeOrder?._id].filter(
          Boolean,
        ),
      },
    });
  }
});
