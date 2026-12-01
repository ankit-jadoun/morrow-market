import { Router } from "express";
import {
  cancelOrder,
  createOrder,
  listOrders,
} from "../controllers/orderController.js";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.post("/", authenticate, allow("buyer"), asyncHandler(createOrder));
router.get("/", authenticate, asyncHandler(listOrders));
router.patch(
  "/:id/cancel",
  authenticate,
  allow("buyer"),
  asyncHandler(cancelOrder),
);
export default router;
