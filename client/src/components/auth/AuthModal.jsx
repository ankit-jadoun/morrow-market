import React from "react";
import { ArrowRight, ShieldCheck, ShoppingBag, Store, X } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function AuthModal() {
  const {
    authMode: mode,
    authRole: role,
    setAuthMode,
    setAuthRole,
    setActiveModal,
    submitAuth,
    busy,
  } = useMarketplace();
  const close = () => setActiveModal("");
  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <section className="auth-modal">
        <button
          className="modal-close icon-button"
          onClick={close}
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <div className="eyebrow">A VERY GOOD PLACE TO BE</div>
        <h2>{mode === "login" ? "Welcome back." : "Come on in."}</h2>
        <p className="auth-subtitle">
          {mode === "login"
            ? "Your good things are right where you left them."
            : "A little more thoughtful. A lot more you."}
        </p>
        {mode === "register" && (
          <div className="role-tabs">
            <button
              type="button"
              className={role === "buyer" ? "active" : ""}
              onClick={() => setAuthRole("buyer")}
            >
              <ShoppingBag size={15} /> Shop at Morrow
            </button>
            <button
              type="button"
              className={role === "seller" ? "active" : ""}
              onClick={() => setAuthRole("seller")}
            >
              <Store size={15} /> Sell with us
            </button>
          </div>
        )}
        {role === "seller" && mode === "register" && (
          <div className="seller-invite">
            <Store size={16} />
            <span>
              Share what you make. We’ll review your shop before it goes live.
            </span>
          </div>
        )}
        <form className="auth-form" onSubmit={submitAuth}>
          {mode === "register" && (
            <label>
              Your name
              <input
                name="name"
                required
                placeholder="e.g. Alex Morgan"
                autoComplete="name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              required
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
          {mode === "register" && role === "seller" && (
            <label>
              Shop name
              <input
                name="shopName"
                required
                placeholder="Your label or shop"
              />
            </label>
          )}
          <label>
            Password
            <input
              name="password"
              required
              type="password"
              minLength={mode === "register" ? 8 : undefined}
              placeholder={
                mode === "register" ? "At least 8 characters" : "Your password"
              }
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
          </label>
          <button className="button-dark auth-submit" disabled={busy}>
            {busy
              ? "One moment…"
              : mode === "login"
                ? "Sign in"
                : role === "seller"
                  ? "Create seller account"
                  : "Create account"}{" "}
            <ArrowRight size={16} />
          </button>
        </form>
        {mode === "login" && (
          <button
            type="button"
            className="role-hint"
            onClick={() => setAuthRole(role === "seller" ? "buyer" : "seller")}
          >
            {role === "seller" ? "Buyer" : "Seller or admin"} account? You can
            sign in here either way.
          </button>
        )}
        <div className="auth-switch">
          {mode === "login" ? "New around here?" : "Already part of Morrow?"}{" "}
          <button
            type="button"
            onClick={() => setAuthMode(mode === "login" ? "register" : "login")}
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </div>
        <div className="auth-footnote">
          <ShieldCheck size={14} /> Your details are kept safe and private.
        </div>
      </section>
    </div>
  );
}
