import { z } from "zod";
import Coupon from "../models/Coupon.js";

const couponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(3)
      .max(24)
      .regex(/^[A-Za-z0-9_-]+$/),
    discountType: z.enum(["percentage", "fixed"]),
    amount: z.coerce.number().positive().max(100000),
    maxDiscount: z.coerce.number().min(0).optional().default(0),
    minSubtotal: z.coerce.number().min(0).optional().default(0),
    usageLimit: z.coerce.number().int().min(0).optional().default(0),
    expiresAt: z.string().datetime().optional().or(z.literal("")),
  })
  .superRefine((value, context) => {
    if (value.discountType === "percentage" && value.amount > 100)
      context.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Percentage discount cannot exceed 100%.",
      });
  });

export async function listCoupons(_req, res) {
  return res.json(await Coupon.find().sort({ createdAt: -1 }).lean());
}

export async function createCoupon(req, res) {
  const parsed = couponSchema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ message: "Check coupon code, discount and limits." });
  try {
    const coupon = await Coupon.create({
      ...parsed.data,
      code: parsed.data.code.toUpperCase(),
      expiresAt: parsed.data.expiresAt || null,
    });
    return res.status(201).json({ coupon });
  } catch (error) {
    if (error.code === 11000)
      return res
        .status(409)
        .json({ message: "That coupon code already exists." });
    return res
      .status(400)
      .json({ message: error.message || "Could not create coupon." });
  }
}

export async function updateCoupon(req, res) {
  if (typeof req.body.active !== "boolean")
    return res
      .status(400)
      .json({ message: "Choose whether the coupon is active." });
  const coupon = await Coupon.findByIdAndUpdate(
    req.params.id,
    { active: req.body.active },
    { new: true },
  );
  if (!coupon) return res.status(404).json({ message: "Coupon not found." });
  return res.json({ coupon });
}
