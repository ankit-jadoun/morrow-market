import React from "react";
import { ArrowRight, Search } from "lucide-react";
import { productCategories } from "../../data/categories.js";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import ProductCard from "./ProductCard.jsx";

export default function ProductSection() {
  const {
    search,
    category,
    visibleProducts,
    favorites,
    setCategory,
    setSearch,
    setProducts,
    addToBag,
    toggleFavorite,
    openProduct,
    sortBy,
    setSortBy,
    minPrice,
    setMinPrice,
    maxPrice,
    setMaxPrice,
    minRating,
    setMinRating,
    onlyAvailable,
    setOnlyAvailable,
  } = useMarketplace();

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("0");
    setOnlyAvailable(false);
    setSortBy("featured");
  };

  return (
    <section className="shop-section page-gutter" id="shop">
      <div className="section-heading product-heading">
        <div>
          <div className="eyebrow">A GOOD PLACE TO START</div>
          <h2>
            {search
              ? `Looking for “${search}”`
              : category === "All"
                ? "Things we’re into."
                : `${category}, for you.`}
          </h2>
        </div>
        <span className="product-count">
          {visibleProducts.length} good finds
        </span>
      </div>
      <div className="filter-row">
        <div className="filter-tabs">
          {productCategories.map((item) => (
            <button
              key={item}
              className={category === item ? "selected" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="shop-tools">
          <label className="filter-price">
            ₹{" "}
            <input
              aria-label="Minimum price"
              type="number"
              min="0"
              placeholder="Min"
              value={minPrice}
              onChange={(event) => setMinPrice(event.target.value)}
            />
            <span>–</span>
            <input
              aria-label="Maximum price"
              type="number"
              min="0"
              placeholder="Max"
              value={maxPrice}
              onChange={(event) => setMaxPrice(event.target.value)}
            />
          </label>
          <label className="filter-rating">
            Rating{" "}
            <select
              aria-label="Minimum rating"
              value={minRating}
              onChange={(event) => setMinRating(event.target.value)}
            >
              <option value="0">Any</option>
              <option value="3">3★ & up</option>
              <option value="4">4★ & up</option>
              <option value="4.5">4.5★ & up</option>
            </select>
          </label>
          <label className="stock-filter">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(event) => setOnlyAvailable(event.target.checked)}
            />{" "}
            In stock
          </label>
          <select
            className="sort-button"
            aria-label="Sort products"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="featured">Curated for you</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
            <option value="newest">Newest arrivals</option>
          </select>
        </div>
      </div>
      <div className="product-grid">
        {visibleProducts.map((product, index) => (
          <ProductCard
            key={product._id || product.id || index}
            product={product}
            saved={favorites.includes(String(product._id || product.id))}
            onAdd={() => addToBag(product)}
            onSave={() => toggleFavorite(product)}
            onView={() => openProduct(product)}
          />
        ))}
      </div>
      {!visibleProducts.length && (
        <div className="empty-state">
          <Search size={23} />
          <p>Nothing here just yet. Try another search or category.</p>
          <button className="text-link" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}
      <div className="centered-link">
        <button
          className="button-outline"
          onClick={clearFilters}
        >
          See the whole collection <ArrowRight size={15} />
        </button>
      </div>
    </section>
  );
}
