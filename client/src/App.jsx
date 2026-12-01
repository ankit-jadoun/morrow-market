import React from "react";
import {
  MarketplaceProvider,
  useMarketplace,
} from "./context/MarketplaceContext.jsx";
import SiteHeader from "./components/layout/SiteHeader.jsx";
import SiteFooter from "./components/layout/SiteFooter.jsx";
import AssistantPill from "./components/layout/AssistantPill.jsx";
import SearchBar from "./components/search/SearchBar.jsx";
import HomePage from "./pages/HomePage.jsx";
import Workspace from "./components/workspace/Workspace.jsx";
import CartDrawer from "./components/cart/CartDrawer.jsx";
import AuthModal from "./components/auth/AuthModal.jsx";
import Toast from "./components/feedback/Toast.jsx";
import ProductDetailModal from "./components/storefront/ProductDetailModal.jsx";
import { usePageMotion } from "./hooks/usePageMotion.js";

function MarketplaceApp() {
  const market = useMarketplace();
  usePageMotion(market.screen);
  const closeCart = () => market.setActiveModal("");
  const shopFromCart = () => {
    closeCart();
    document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="app-shell">
      <SiteHeader />
      <SearchBar />
      {market.screen === "home" ? (
        <>
          <HomePage />
          <SiteFooter />
        </>
      ) : (
        <Workspace />
      )}

      {market.activeModal === "cart" && (
        <CartDrawer onClose={closeCart} onShop={shopFromCart} />
      )}
      {market.activeModal === "auth" && <AuthModal />}
      {market.activeModal === "product" && market.activeProduct && (
        <ProductDetailModal
          product={market.activeProduct}
          onClose={() => market.setActiveModal("")}
        />
      )}
      <Toast />
      <AssistantPill />
    </div>
  );
}

export default function App() {
  return (
    <MarketplaceProvider>
      <MarketplaceApp />
    </MarketplaceProvider>
  );
}
