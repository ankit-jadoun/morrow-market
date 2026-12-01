import Product from "../models/Product.js";
import { demoProducts } from "../data/demoProducts.js";
import { seedDefaultCoupons } from "./couponService.js";

export async function ensureDemoCatalog() {
  for (const product of demoProducts) {
    const existing = await Product.findOne({
      name: product.name,
      seller: null,
    });
    if (!existing) {
      await Product.create(product);
    } else if (!existing.variants?.length) {
      // Upgrade earlier demo records once; after options exist, keep live stock intact on restarts.
      existing.images = product.images;
      const baseStock = Math.max(0, existing.stock || 0);
      const perOption = Math.floor(baseStock / product.variants.length);
      let remainder = baseStock % product.variants.length;
      existing.variants = product.variants.map((variant) => ({
        ...variant,
        stock: perOption + (remainder-- > 0 ? 1 : 0),
      }));
      existing.stock = baseStock;
      await existing.save();
    }
  }
  await seedDefaultCoupons();
}
