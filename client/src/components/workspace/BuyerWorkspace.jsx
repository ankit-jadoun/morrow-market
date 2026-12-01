import React from "react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { CardHeading, OrderTable } from "./DashboardPrimitives.jsx";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import WishlistSection from "./WishlistSection.jsx";

export default function BuyerWorkspace({
  user,
  orders,
  onShop,
  onCancelOrder,
}) {
  const {
    products,
    favorites,
    toggleFavorite,
    addToBag,
    openProduct,
  } = useMarketplace();

  return (
    <>
      <div className="buyer-welcome">
        <div className="buyer-profile">
          <div className="buyer-avatar">
            {user.name
              ?.split(" ")
              .map((name) => name[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div>
            <span className="eyebrow">MORROW MEMBER</span>
            <h2>{user.name}</h2>
            <span>{user.email}</span>
          </div>
        </div>
        <button className="button-outline" onClick={onShop}>
          Find something good <ArrowRight size={15} />
        </button>
      </div>
      <WishlistSection
        products={products}
        favorites={favorites}
        onShop={onShop}
        onToggleFavorite={toggleFavorite}
        onAdd={addToBag}
        onView={openProduct}
      />
      <div className="dashboard-card buyer-orders">
        <CardHeading
          eyebrow="THE GOOD THINGS, ON THEIR WAY"
          title="Your orders"
          count={orders.length}
        />
        <OrderTable orders={orders} onCancelOrder={onCancelOrder} />
        {!orders.length && (
          <div className="buyer-empty">
            <span className="empty-bag">
              <ShoppingBag size={22} />
            </span>
            <h3>Your next favourite might be a click away.</h3>
            <p>When you order something, you’ll find it right here.</p>
            <button className="button-dark" onClick={onShop}>
              Explore the edit <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
