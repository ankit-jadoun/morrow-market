import { Router } from "express";
import { authenticate, allow } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signProductUpload } from "../controllers/uploadController.js";

const router = Router();
router.post(
  "/signature",
  authenticate,
  allow("seller", "admin"),
  signProductUpload,
);
export default router;
