import { z } from "zod";
import Product from "../models/Product.js";
import { galleryFor } from "../utils/productGallery.js";

const variantSchema = z.object({
  sku: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(100),
  size: z.string().trim().max(50).optional().default(""),
  color: z.string().trim().max(50).optional().default(""),
  stock: z.coerce.number().int().min(0).max(100000),
});

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  price: z.coerce.number().positive().max(10000000),
  compareAt: z.coerce.number().min(0).optional().default(0),
  image: z.string().url().optional().or(z.literal("")),
  images: z.array(z.string().url()).max(4).optional().default([]),
  description: z.string().max(2000).optional().default(""),
  stock: z.coerce.number().int().min(0).max(100000).optional().default(1),
  variants: z.array(variantSchema).max(100).optional().default([]),
  badge: z.string().max(40).optional().default(""),
});

const productUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  price: z.coerce.number().positive().max(10000000).optional(),
  compareAt: z.coerce.number().min(0).optional(),
  image: z.string().url().optional().or(z.literal("")),
  images: z.array(z.string().url()).max(4).optional(),
  description: z.string().max(2000).optional(),
  stock: z.coerce.number().int().min(0).max(100000).optional(),
  variants: z.array(variantSchema).max(100).optional(),
  badge: z.string().max(40).optional(),
  status: z.enum(["pending", "published", "hidden"]).optional(),
  featured: z.boolean().optional(),
});

const safeImageUrl = (value) => {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

export async function listProducts(req, res) {
  try {
    for (const key of ["minPrice", "maxPrice", "minRating"]) {
      if (
        req.query[key] !== undefined &&
        req.query[key] !== "" &&
        !Number.isFinite(Number(req.query[key]))
      )
        return res
          .status(400)
          .json({ message: `${key} must be a valid number.` });
    }
    if (req.query.minPrice !== undefined && Number(req.query.minPrice) < 0)
      return res
        .status(400)
        .json({ message: "Minimum price cannot be negative." });
    if (
      req.query.maxPrice !== undefined &&
      req.query.maxPrice !== "" &&
      Number(req.query.maxPrice) < 0
    )
      return res
        .status(400)
        .json({ message: "Maximum price cannot be negative." });
    if (
      req.query.minRating !== undefined &&
      (Number(req.query.minRating) < 0 || Number(req.query.minRating) > 5)
    )
      return res
        .status(400)
        .json({ message: "Minimum rating must be between 0 and 5." });
    const filter = { status: "published" };
    if (req.query.category && req.query.category !== "All")
      filter.category = req.query.category;
    if (req.query.search) {
      const term = String(req.query.search)
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = ["name", "category", "sellerName", "description"].map(
        (field) => ({ [field]: { $regex: term, $options: "i" } }),
      );
    }
    if (Number.isFinite(Number(req.query.minPrice)))
      filter.price = {
        ...filter.price,
        $gte: Math.max(0, Number(req.query.minPrice)),
      };
    if (
      Number.isFinite(Number(req.query.maxPrice)) &&
      req.query.maxPrice !== ""
    )
      filter.price = { ...filter.price, $lte: Number(req.query.maxPrice) };
    if (req.query.minRating)
      filter.ratingAverage = {
        $gte: Math.min(5, Math.max(0, Number(req.query.minRating))),
      };
    if (req.query.available === "true") filter.stock = { $gt: 0 };
    const sortMap = {
      featured: { featured: -1, createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { ratingAverage: -1, reviewCount: -1 },
      newest: { createdAt: -1 },
    };
    const products = await Product.find(filter)
      .sort(sortMap[req.query.sort] || sortMap.featured)
      .limit(100)
      .lean();
    return res.json(
      products.map((product) => ({ ...product, images: galleryFor(product) })),
    );
  } catch (error) {
    return res
      .status(503)
      .json({
        message: "Product catalog is unavailable.",
        error: error.message,
      });
  }
}

export async function createProduct(req, res) {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({
          message:
            "Check the product name, price, image URLs, stock and options.",
          issues: parsed.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
    const input = parsed.data;
    if (
      new Set(input.variants.map((variant) => variant.sku)).size !==
      input.variants.length
    )
      return res
        .status(400)
        .json({
          message: "Each size and colour option must have a unique SKU.",
        });
    const images = [
      ...new Set([...(input.images || []), input.image].filter(Boolean)),
    ].slice(0, 4);
    if (!images.length || images.some((url) => !safeImageUrl(url)))
      return res
        .status(400)
        .json({
          message: "Add at least one valid HTTP or HTTPS product image URL.",
        });
    const variants = input.variants.map((variant, index) => ({
      ...variant,
      sku: variant.sku || `MM-${Date.now()}-${index + 1}`,
    }));
    const stock = variants.length
      ? variants.reduce((sum, variant) => sum + variant.stock, 0)
      : input.stock;
    const product = await Product.create({
      ...input,
      image: images[0],
      images,
      variants,
      stock,
      seller: req.user.role === "seller" ? req.user._id : null,
      sellerName:
        req.user.role === "seller"
          ? req.user.shopName || req.user.name
          : "Morrow edit",
      status: req.user.role === "admin" ? "published" : "pending",
    });
    return res
      .status(201)
      .json({
        product: {
          ...product.toObject(),
          images: galleryFor(product.toObject()),
        },
      });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "Could not save this product." });
  }
}

export async function listMyProducts(req, res) {
  const filter = req.user.role === "admin" ? {} : { seller: req.user._id };
  const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
  return res.json(
    products.map((product) => ({ ...product, images: galleryFor(product) })),
  );
}

export async function updateProduct(req, res) {
  try {
    const parsed = productUpdateSchema.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({
          message: "The product update details are invalid.",
          issues: parsed.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        });
    const input = parsed.data;
    if (
      input.variants &&
      new Set(input.variants.map((variant) => variant.sku)).size !==
        input.variants.length
    )
      return res
        .status(400)
        .json({
          message: "Each size and colour option must have a unique SKU.",
        });
    const product = await Product.findById(req.params.id);
    if (!product)
      return res.status(404).json({ message: "Product not found." });
    if (
      req.user.role !== "admin" &&
      String(product.seller) !== String(req.user._id)
    )
      return res
        .status(403)
        .json({ message: "This product belongs to another shop." });
    const editableFields =
      req.user.role === "admin"
        ? [
            "name",
            "category",
            "price",
            "compareAt",
            "image",
            "images",
            "description",
            "stock",
            "badge",
            "featured",
            "status",
            "variants",
          ]
        : [
            "name",
            "category",
            "price",
            "compareAt",
            "image",
            "images",
            "description",
            "stock",
            "badge",
            "variants",
          ];
    editableFields.forEach((field) => {
      if (input[field] !== undefined) product[field] = input[field];
    });
    if (product.variants?.length && input.variants !== undefined)
      product.stock = product.variants.reduce(
        (sum, variant) => sum + variant.stock,
        0,
      );
    if (input.images !== undefined || input.image !== undefined) {
      const images = [
        ...new Set(
          [
            ...(input.images || product.images || []),
            input.image || product.image,
          ].filter(Boolean),
        ),
      ].slice(0, 4);
      if (!images.length || images.some((url) => !safeImageUrl(url)))
        return res
          .status(400)
          .json({
            message: "Product images must use valid HTTP or HTTPS URLs.",
          });
      product.images = images;
      product.image = images[0];
    }
    await product.save();
    return res.json({
      product: {
        ...product.toObject(),
        images: galleryFor(product.toObject()),
      },
    });
  } catch (error) {
    return res
      .status(400)
      .json({ message: error.message || "Could not update this product." });
  }
}
