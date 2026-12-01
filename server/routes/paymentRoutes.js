import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  cancelPendingCheckout,
  confirmRazorpay,
  confirmStripe,
  paymentOptions,
  startCheckout,
  validateCoupon,
} from "../controllers/paymentController.js";

const router = Router();
router.get("/options", paymentOptions);
router.post(
  "/checkout",
  authenticate,
  allow("buyer"),
  asyncHandler(startCheckout),
);
router.post(
  "/cancel",
  authenticate,
  allow("buyer"),
  asyncHandler(cancelPendingCheckout),
);
router.post(
  "/razorpay/verify",
  authenticate,
  allow("buyer"),
  asyncHandler(confirmRazorpay),
);
router.get(
  "/stripe/verify",
  authenticate,
  allow("buyer"),
  asyncHandler(confirmStripe),
);
router.post(
  "/coupon/validate",
  authenticate,
  allow("buyer"),
  asyncHandler(validateCoupon),
);
export default router;
