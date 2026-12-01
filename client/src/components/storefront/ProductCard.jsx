import React from "react";
import { Heart, Plus, Star } from "lucide-react";
import { money } from "../../utils/format.js";

export default function ProductCard({ product, saved, onAdd, onSave, onView }) {
  return (
    <article className="product-card">
      <div
        className="product-photo"
        onClick={onView}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => event.key === "Enter" && onView()}
      >
        <img loading="lazy" src={product.image} alt={product.name} />
        <button
          className={`save-button ${saved ? "saved" : ""}`}
          onClick={(event) => {
            event.stopPropagation();
            onSave();
          }}
          aria-label={saved ? "Remove from saved pieces" : "Save this piece"}
        >
          <Heart size={17} fill={saved ? "currentColor" : "none"} />
        </button>
        {product.badge && (
          <span className="product-badge">{product.badge}</span>
        )}
        <button
          className="quick-add"
          disabled={Number(product.stock || 0) <= 0}
          onClick={(event) => {
            event.stopPropagation();
            onAdd();
          }}
        >
          <Plus size={16} /> <span>Add to bag</span>
        </button>
      </div>
      <div className="product-meta" onClick={onView}>
        <div>
          <span className="product-maker">
            {product.sellerName || "Morrow edit"}
          </span>
          <h3>{product.name}</h3>
        </div>
        <span className="product-price">
          {money(product.price)}
          {product.compareAt > product.price && (
            <small>{money(product.compareAt)}</small>
          )}
        </span>
      </div>
      <div className="product-category">{product.category}</div>
      <div className="product-proof">
        <span>
          <Star size={12} fill="currentColor" /> {Number(product.ratingAverage || 0) ? Number(product.ratingAverage).toFixed(1) : "New"}{product.reviewCount ? ` (${product.reviewCount})` : ""}
        </span>
        <span>{product.stock > 0 ? `${product.stock} in stock` : "Sold out"}</span>
      </div>
      <button className="product-details-link" onClick={onView}>
        View details & options <span>→</span>
      </button>
    </article>
  );
}
