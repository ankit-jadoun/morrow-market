import React from "react";
import { ArrowRight, Heart } from "lucide-react";
import ProductCard from "../storefront/ProductCard.jsx";
import { CardHeading } from "./DashboardPrimitives.jsx";

export default function WishlistSection({
  products,
  favorites,
  onShop,
  onToggleFavorite,
  onAdd,
  onView,
}) {
  const savedProducts = products.filter((product) =>
    favorites.includes(String(product._id || product.id)),
  );

  return (
    <section className="dashboard-card buyer-wishlist">
      <CardHeading
        eyebrow="KEEPING AN EYE ON"
        title="Your wishlist"
        count={savedProducts.length}
      />
      {savedProducts.length ? (
        <div className="product-grid">
          {savedProducts.map((product) => (
            <ProductCard
              key={product._id || product.id}
              product={product}
              saved
              onAdd={() => onAdd(product)}
              onSave={() => onToggleFavorite(product)}
              onView={() => onView(product)}
            />
          ))}
        </div>
      ) : (
        <div className="buyer-empty">
          <span className="empty-bag">
            <Heart size={21} />
          </span>
          <h3>Your saved pieces will show up here.</h3>
          <p>Tap the heart on anything you’d like to come back to.</p>
          <button className="button-dark" onClick={onShop}>
            Explore the edit <ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
