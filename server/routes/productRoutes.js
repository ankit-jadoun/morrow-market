import { Router } from "express";
import {
  createProduct,
  listMyProducts,
  listProducts,
  updateProduct,
} from "../controllers/productController.js";
import { allow, authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.get("/", asyncHandler(listProducts));
router.post(
  "/",
  authenticate,
  allow("seller", "admin"),
  asyncHandler(createProduct),
);
router.get(
  "/mine",
  authenticate,
  allow("seller", "admin"),
  asyncHandler(listMyProducts),
);
router.patch(
  "/:id",
  authenticate,
  allow("seller", "admin"),
  asyncHandler(updateProduct),
);
export default router;
