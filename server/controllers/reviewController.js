import { z } from "zod";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";

export async function listReviews(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId))
    return res.status(400).json({ message: "Invalid product id." });
  const product = await Product.findOne({
    _id: req.params.productId,
    status: "published",
  }).select("_id");
  if (!product) return res.status(404).json({ message: "Product not found." });
  const reviews = await Review.find({ product: product._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  return res.json(reviews);
}

export async function createReview(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId))
    return res.status(400).json({ message: "Invalid product id." });
  const schema = z.object({
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(100).optional().default(""),
    body: z.string().trim().min(10).max(1200),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({
        message:
          "Rating 1–5 stars and a review of at least 10 characters are required.",
      });
  const product = await Product.findOne({
    _id: req.params.productId,
    status: "published",
  });
  if (!product) return res.status(404).json({ message: "Product not found." });
  const verifiedOrder = await Order.exists({
    buyer: req.user._id,
    "items.product": product._id,
    status: { $in: ["delivered"] },
  });
  if (!verifiedOrder)
    return res
      .status(403)
      .json({
        message: "A delivered order is required before reviewing this product.",
      });
  try {
    const review = await Review.create({
      product: product._id,
      buyer: req.user._id,
      buyerName: req.user.name,
      ...parsed.data,
      verifiedPurchase: true,
    });
    const [summary] = await Review.aggregate([
      { $match: { product: product._id } },
      {
        $group: {
          _id: "$product",
          average: { $avg: "$rating" },
          count: { $sum: 1 },
        },
      },
    ]);
    product.ratingAverage = Number(summary.average.toFixed(2));
    product.reviewCount = summary.count;
    await product.save();
    return res
      .status(201)
      .json({
        review,
        ratingAverage: product.ratingAverage,
        reviewCount: product.reviewCount,
      });
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({ message: "You have already reviewed this product." });
    throw error;
  }
}
