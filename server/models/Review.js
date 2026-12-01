import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyerName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100, default: "" },
    body: { type: String, trim: true, required: true, maxlength: 1200 },
    verifiedPurchase: { type: Boolean, default: true },
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, buyer: 1 }, { unique: true });
export default mongoose.models.Review || mongoose.model("Review", reviewSchema);
