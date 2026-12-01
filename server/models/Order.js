import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyerName: String,
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        image: String,
        quantity: Number,
        price: Number,
        seller: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        sellerName: String,
        variantSku: String,
        variantLabel: String,
        size: String,
        color: String,
      },
    ],
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    total: Number,
    shippingAddress: {
      name: String,
      phone: String,
      line1: String,
      city: String,
      state: String,
      pincode: String,
    },
    paymentMethod: {
      type: String,
      enum: ["cod", "razorpay", "stripe"],
      default: "cod",
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },
    paymentProviderOrderId: { type: String, default: "" },
    paymentProviderSessionId: { type: String, default: "" },
    paymentId: { type: String, default: "" },
    paymentVerificationMethod: {
      type: String,
      enum: ["gateway", "admin_manual", ""],
      default: "",
    },
    paymentVerificationReference: { type: String, maxlength: 200, default: "" },
    paymentVerifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    paymentVerifiedAt: { type: Date, default: null },
    inventoryReleased: { type: Boolean, default: false },
    status: {
      type: String,
      enum: [
        "pending_payment",
        "placed",
        "confirmed",
        "processing",
        "shipped",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      default: "placed",
    },
    statusHistory: [
      {
        status: String,
        note: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    trackingCode: { type: String, default: "" },
  },
  { timestamps: true },
);

orderSchema.index({ buyer: 1, createdAt: -1 });
orderSchema.index({ "items.seller": 1, createdAt: -1 });
orderSchema.index({ paymentProviderOrderId: 1 });

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
