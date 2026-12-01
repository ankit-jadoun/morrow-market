import React from "react";
import { ArrowRight } from "lucide-react";
import { categoryTiles } from "../../data/categories.js";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import CategoryTile from "./CategoryTile.jsx";

export default function CategorySection() {
  const { chooseCategory } = useMarketplace();
  return (
    <section className="category-section page-gutter">
      <div className="section-heading">
        <div>
          <div className="eyebrow">FIND YOUR SOMETHING</div>
          <h2>A little of everything.</h2>
        </div>
        <button className="text-link" onClick={() => chooseCategory("All")}>
          View all categories <ArrowRight size={15} />
        </button>
      </div>
      <div className="category-grid">
        {categoryTiles.map((tile) => (
          <CategoryTile
            key={tile.title}
            {...tile}
            onClick={() =>
              chooseCategory(
                tile.title === "Personal Care" ? "Personal Care" : tile.title,
              )
            }
            className={tile.featured ? "category-large" : ""}
          />
        ))}
      </div>
    </section>
  );
}
