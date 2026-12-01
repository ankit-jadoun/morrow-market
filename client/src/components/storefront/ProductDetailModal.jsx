import React from "react";
import { useEffect, useMemo, useState } from "react";
import { Heart, ShieldCheck, Star, X } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import { API_BASE, apiRequest } from "../../services/api.js";
import { money } from "../../utils/format.js";
import ProductGallery from "./ProductGallery.jsx";

export default function ProductDetailModal({ product, onClose }) {
  const {
    addToBag,
    toggleFavorite,
    favorites,
    token,
    user,
    products,
    openProduct,
    openAuth,
  } = useMarketplace();
  const variants = (product.variants || []).filter((item) => item.stock > 0);
  const [selected, setSelected] = useState(variants[0] || null);
  const [reviews, setReviews] = useState([]);
  const [review, setReview] = useState({ rating: "5", title: "", body: "" });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [loadingReviews, setLoadingReviews] = useState(true);
  const related = useMemo(
    () =>
      products
        .filter(
          (item) =>
            String(item._id || item.id) !== String(product._id || product.id) &&
            item.category === product.category,
        )
        .slice(0, 3),
    [products, product],
  );
  useEffect(() => {
    let active = true;
    const productId = product._id;
    if (!/^[a-f\d]{24}$/i.test(productId || "")) {
      setReviews([]);
      setLoadingReviews(false);
      return () => {
        active = false;
      };
    }
    setLoadingReviews(true);
    fetch(`${API_BASE}/products/${productId}/reviews`)
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        if (active) setReviews(Array.isArray(data) ? data : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingReviews(false);
      });
    return () => {
      active = false;
    };
  }, [product._id]);
  useEffect(() => setSelected(variants[0] || null), [product._id, product.id]);
  const sizes = [...new Set(variants.map((item) => item.size).filter(Boolean))];
  const colors = [
    ...new Set(variants.map((item) => item.color).filter(Boolean)),
  ];
  function selectVariant(axis, value) {
    const next =
      variants.find(
        (item) =>
          item[axis] === value &&
          (!selected?.[axis === "size" ? "color" : "size"] ||
            item[axis === "size" ? "color" : "size"] ===
              selected[axis === "size" ? "color" : "size"]),
      ) || variants.find((item) => item[axis] === value);
    if (next) setSelected(next);
  }
  const available = selected ? selected.stock : Number(product.stock || 0);
  async function submitReview(event) {
    event.preventDefault();
    if (!token) {
      setReviewMessage(
        "Please sign in with a buyer account to write a review.",
      );
      return;
    }
    setReviewBusy(true);
    setReviewMessage("");
    try {
      const result = await apiRequest(
        `/products/${product._id}/reviews`,
        { method: "POST", body: JSON.stringify(review) },
        token,
      );
      setReviews((items) => [result.review, ...items]);
      setReviewMessage("Thank you! Your verified review has been added.");
      setReview({ rating: "5", title: "", body: "" });
    } catch (error) {
      setReviewMessage(error.message);
    } finally {
      setReviewBusy(false);
    }
  }
  return (
    <div
      className="modal-scrim product-modal-scrim"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="product-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} details`}
      >
        <button
          className="icon-button product-detail-close"
          onClick={onClose}
          aria-label="Close product details"
        >
          <X />
        </button>
        <div className="product-detail-grid">
          <ProductGallery product={product} />
          <div className="product-detail-info">
            <span className="product-maker">
              {product.sellerName || "Morrow edit"} · {product.category}
            </span>
            <h2>{product.name}</h2>
            <div className="detail-rating">
              <span className="stars">
                <Star size={14} fill="currentColor" />{" "}
                {Number(product.ratingAverage || 0).toFixed(1)}
              </span>
              <span>{product.reviewCount || reviews.length} reviews</span>
            </div>
            <div className="detail-price">
              {money(product.price)}{" "}
              {product.compareAt > product.price && (
                <del>{money(product.compareAt)}</del>
              )}
            </div>
            <p className="detail-description">
              {product.description || "Thoughtfully selected for the everyday."}
            </p>
            {variants.length > 0 && (
              <div className="variant-picker">
                <div className="variant-title">
                  <strong>Select your option</strong>
                  <span>
                    {selected
                      ? `${selected.stock} in stock`
                      : "Choose an option"}
                  </span>
                </div>
                {sizes.length > 0 && (
                  <div className="variant-axis">
                    <span>Size</span>
                    <div>
                      {sizes.map((size) => (
                        <button
                          key={size}
                          className={selected?.size === size ? "selected" : ""}
                          onClick={() => selectVariant("size", size)}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {colors.length > 0 && (
                  <div className="variant-axis">
                    <span>Colour</span>
                    <div>
                      {colors.map((color) => (
                        <button
                          key={color}
                          className={
                            selected?.color === color ? "selected" : ""
                          }
                          onClick={() => selectVariant("color", color)}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className={`stock-note ${available < 5 ? "low-stock" : ""}`}>
              {available > 0
                ? `${available} in stock · Ships free over ₹1,499`
                : "Currently out of stock"}
            </div>
            <div className="detail-actions">
              <button
                className="button-dark"
                disabled={!available || (variants.length > 0 && !selected)}
                onClick={() => {
                  addToBag(product, selected);
                }}
              >
                Add to bag · {money(product.price)}
              </button>
              <button
                className={`save-button detail-save ${favorites.includes(String(product._id || product.id)) ? "saved" : ""}`}
                onClick={() => toggleFavorite(product)}
                aria-label="Toggle wishlist"
              >
                <Heart
                  fill={
                    favorites.includes(String(product._id || product.id))
                      ? "currentColor"
                      : "none"
                  }
                />
              </button>
            </div>
            <div className="detail-promise">
              <ShieldCheck size={17} /> Secure checkout · Stock confirmed when
              you order
            </div>
          </div>
        </div>
        <section className="detail-reviews">
          <div className="card-heading">
            <div>
              <span className="eyebrow">REAL NOTES</span>
              <h3>Reviews & ratings</h3>
            </div>
            <strong>
              {(reviews.length
                ? reviews.reduce((sum, item) => sum + item.rating, 0) /
                  reviews.length
                : Number(product.ratingAverage || 0)
              ).toFixed(1)}{" "}
              ★
            </strong>
          </div>
          {user?.role === "buyer" ? (
            <form className="review-form" onSubmit={submitReview}>
              <select
                aria-label="Rating"
                value={review.rating}
                onChange={(event) =>
                  setReview({ ...review, rating: event.target.value })
                }
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} stars
                  </option>
                ))}
              </select>
              <input
                aria-label="Review title"
                placeholder="Short title (optional)"
                value={review.title}
                onChange={(event) =>
                  setReview({ ...review, title: event.target.value })
                }
              />
              <textarea
                aria-label="Review"
                minLength="10"
                required
                placeholder="Share what you think (10+ characters)"
                value={review.body}
                onChange={(event) =>
                  setReview({ ...review, body: event.target.value })
                }
              />
              <button className="button-outline" disabled={reviewBusy}>
                {reviewBusy ? "Submitting…" : "Submit verified review"}
              </button>
              {reviewMessage && <p>{reviewMessage}</p>}
            </form>
          ) : (
            !user && (
              <button
                className="text-link review-signin"
                onClick={() => openAuth("login", "buyer")}
              >
                Sign in as a buyer to leave a verified review
              </button>
            )
          )}
          <div className="review-list">
            {loadingReviews ? (
              <p>Loading reviews…</p>
            ) : reviews.length ? (
              reviews.map((item) => (
                <article key={item._id} className="review-item">
                  <div>
                    <strong>{item.buyerName}</strong>
                    <span>
                      {"★".repeat(item.rating)} ·{" "}
                      {item.verifiedPurchase ? "Verified purchase" : ""}
                    </span>
                  </div>
                  {item.title && <b>{item.title}</b>}
                  <p>{item.body}</p>
                </article>
              ))
            ) : (
              <p>No reviews yet. Buyers can review this product after delivery.</p>
            )}
          </div>
        </section>
        {!!related.length && (
          <section className="related-products">
            <div className="eyebrow">MORE TO LOVE</div>
            <div>
              {related.map((item) => (
                <button
                  key={item._id || item.id}
                  onClick={() => openProduct(item)}
                >
                  <img src={item.image} alt="" />
                  <span>{item.name}</span>
                  <strong>{money(item.price)}</strong>
                </button>
              ))}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}
