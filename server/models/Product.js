import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 1 },
    compareAt: { type: Number, default: 0 },
    image: { type: String, required: true },
    images: { type: [String], default: [] },
    variants: {
      type: [
        new mongoose.Schema(
          {
            sku: { type: String, required: true },
            label: { type: String, required: true },
            size: { type: String, default: "" },
            color: { type: String, default: "" },
            stock: { type: Number, min: 0, default: 0 },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    description: { type: String, default: "" },
    badge: { type: String, default: "" },
    stock: { type: Number, default: 12, min: 0 },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    sellerName: { type: String, default: "Morrow edit" },
    status: {
      type: String,
      enum: ["pending", "published", "hidden"],
      default: "published",
    },
    featured: { type: Boolean, default: false },
    ratingAverage: { type: Number, min: 0, max: 5, default: 0 },
    reviewCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

productSchema.index({ status: 1, category: 1, price: 1 });
productSchema.index({ name: "text", description: "text", sellerName: "text" });

export default mongoose.models.Product ||
  mongoose.model("Product", productSchema);
