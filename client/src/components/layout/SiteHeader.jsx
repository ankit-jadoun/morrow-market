import React from "react";
import { useEffect } from "react";
import {
  CircleUserRound,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Store,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import { navigationCategories } from "../../data/categories.js";
import AnnouncementBar from "./AnnouncementBar.jsx";

export default function SiteHeader() {
  const {
    user,
    bagCount,
    mobileMenu,
    setMobileMenu,
    setSearchOpen,
    setActiveModal,
    openAuth,
    enterWorkspace,
    signOut,
    goHome,
    chooseCategory,
  } = useMarketplace();
  useEffect(() => {
    if (!mobileMenu) return undefined;
    const closeOnEscape = (event) =>
      event.key === "Escape" && setMobileMenu(false);
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenu, setMobileMenu]);

  return (
    <>
      <AnnouncementBar />
      <header className="site-header">
        <button
          className="mobile-menu icon-button"
          aria-label="Open menu"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          {mobileMenu ? <X size={20} /> : <Menu size={20} />}
        </button>
        <button className="wordmark" onClick={goHome} aria-label="Morrow home">
          <span className="mark-icon">m.</span>
          <span>morrow</span>
        </button>
        <nav className={`main-nav ${mobileMenu ? "is-open" : ""}`}>
          {navigationCategories.map(({ label, value }) => (
            <button key={value} onClick={() => chooseCategory(value)}>
              {label}
            </button>
          ))}
          <button onClick={goHome}>Home</button>
          <button
            className="nav-sell"
            aria-label="Sell with Morrow"
            onClick={() =>
              user?.role === "seller"
                ? enterWorkspace()
                : openAuth("register", "seller")
            }
          >
            Sell with us <ArrowUpRight size={13} />
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button search-trigger"
            aria-label="Search"
            onClick={() => {
              setSearchOpen(true);
              setTimeout(
                () => document.getElementById("search-input")?.focus(),
                50,
              );
            }}
          >
            <Search size={19} />
          </button>
          <button
            className="icon-button account-trigger"
            aria-label="Account"
            onClick={enterWorkspace}
          >
            <CircleUserRound size={19} />
            <span>{user ? "Account" : "Sign in"}</span>
          </button>
          {user && (
            <button
              className="icon-button logout-trigger"
              title="Sign out"
              onClick={signOut}
            >
              <LogOut size={17} />
            </button>
          )}
          <button
            className="icon-button bag-trigger"
            aria-label={`Shopping bag, ${bagCount} items`}
            onClick={() => setActiveModal("cart")}
          >
            <ShoppingBag size={19} />
            <span className="bag-label">Bag</span>
            <b>{bagCount}</b>
          </button>
        </div>
      </header>
    </>
  );
}
