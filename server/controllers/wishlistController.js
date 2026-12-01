import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";

export async function getWishlist(req, res) {
  const user = await User.findById(req.user._id)
    .populate({ path: "wishlist", match: { status: "published" } })
    .lean();
  return res.json(user?.wishlist || []);
}

export async function toggleWishlist(req, res) {
  if (!mongoose.isValidObjectId(req.params.productId))
    return res.status(400).json({ message: "Product id is invalid." });
  const product = await Product.findOne({
    _id: req.params.productId,
    status: "published",
  }).select("_id");
  if (!product) return res.status(404).json({ message: "Product not found." });
  const hasProduct = req.user.wishlist.some(
    (id) => String(id) === String(product._id),
  );
  const update = hasProduct
    ? { $pull: { wishlist: product._id } }
    : { $addToSet: { wishlist: product._id } };
  const user = await User.findByIdAndUpdate(req.user._id, update, {
    new: true,
  }).select("wishlist");
  return res.json({ saved: !hasProduct, wishlist: user.wishlist });
}
