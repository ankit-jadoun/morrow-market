import { Router } from "express";
import {
  listAllOrders,
  listUsers,
  manuallyVerifyOrderPayment,
  overview,
  updateOrder,
  updateSeller,
  verifyOrderPayment,
} from "../controllers/adminController.js";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createCoupon,
  listCoupons,
  updateCoupon,
} from "../controllers/couponController.js";

const router = Router();
router.use(authenticate, allow("admin"));
router.get("/overview", asyncHandler(overview));
router.get("/users", asyncHandler(listUsers));
router.get("/orders", asyncHandler(listAllOrders));
router.patch("/sellers/:id", asyncHandler(updateSeller));
router.patch("/orders/:id", asyncHandler(updateOrder));
router.post("/orders/:id/verify-payment", asyncHandler(verifyOrderPayment));
router.post(
  "/orders/:id/manual-verify-payment",
  asyncHandler(manuallyVerifyOrderPayment),
);
router.get("/coupons", asyncHandler(listCoupons));
router.post("/coupons", asyncHandler(createCoupon));
router.patch("/coupons/:id", asyncHandler(updateCoupon));
export default router;
