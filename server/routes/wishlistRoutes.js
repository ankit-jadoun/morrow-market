import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getWishlist,
  toggleWishlist,
} from "../controllers/wishlistController.js";

const router = Router();
router.use(authenticate, allow("buyer"));
router.get("/", asyncHandler(getWishlist));
router.put("/:productId", asyncHandler(toggleWishlist));
export default router;
