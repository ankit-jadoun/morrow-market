import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { createReview, listReviews } from "../controllers/reviewController.js";

const router = Router();
router.get("/products/:productId/reviews", asyncHandler(listReviews));
router.post(
  "/products/:productId/reviews",
  authenticate,
  allow("buyer"),
  asyncHandler(createReview),
);
export default router;
