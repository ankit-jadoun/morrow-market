import Coupon from "../models/Coupon.js";

export async function seedDefaultCoupons() {
  const defaults = [
    {
      code: "WELCOME10",
      discountType: "percentage",
      amount: 10,
      maxDiscount: 1000,
      minSubtotal: 500,
    },
    {
      code: "MORROW15",
      discountType: "percentage",
      amount: 15,
      maxDiscount: 1500,
      minSubtotal: 1500,
    },
  ];
  await Coupon.bulkWrite(
    defaults.map((coupon) => ({
      updateOne: {
        filter: { code: coupon.code },
        update: { $setOnInsert: coupon },
        upsert: true,
      },
    })),
  );
}

export async function findCoupon(code) {
  if (!code?.trim()) return null;
  const coupon = await Coupon.findOne({
    code: code.trim().toUpperCase(),
    active: true,
  });
  if (!coupon) throw new Error("Coupon code is invalid or inactive.");
  if (coupon.expiresAt && coupon.expiresAt <= new Date())
    throw new Error("This coupon has expired.");
  if (coupon.usageLimit > 0 && coupon.usageCount >= coupon.usageLimit)
    throw new Error("This coupon has reached its usage limit.");
  return coupon;
}

export function calculateDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  if (subtotal < coupon.minSubtotal)
    throw new Error(
      `Add items worth ${coupon.minSubtotal} or more to use this coupon.`,
    );
  const rawDiscount =
    coupon.discountType === "percentage"
      ? Math.round(subtotal * (coupon.amount / 100))
      : coupon.amount;
  const cappedDiscount =
    coupon.maxDiscount > 0
      ? Math.min(rawDiscount, coupon.maxDiscount)
      : rawDiscount;
  return Math.min(subtotal, cappedDiscount);
}

export async function reserveCoupon(coupon) {
  if (!coupon) return;
  const filter = { _id: coupon._id, active: true };
  if (coupon.usageLimit > 0) filter.usageCount = { $lt: coupon.usageLimit };
  if (coupon.expiresAt) filter.expiresAt = { $gt: new Date() };
  const reserved = await Coupon.findOneAndUpdate(
    filter,
    { $inc: { usageCount: 1 } },
    { new: true },
  );
  if (!reserved) throw new Error("This coupon is no longer available.");
}

export async function releaseCoupon(code) {
  if (!code) return;
  await Coupon.updateOne(
    { code, usageCount: { $gt: 0 } },
    { $inc: { usageCount: -1 } },
  );
}
