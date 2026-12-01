import React from "react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function SiteFooter() {
  const { chooseCategory, openAuth } = useMarketplace();
  return (
    <footer className="site-footer page-gutter">
      <div className="footer-main">
        <div className="footer-brand">
          <div className="wordmark footer-wordmark">
            <span className="mark-icon">m.</span>
            <span>morrow</span>
          </div>
          <p>Everyday things, a little more considered.</p>
          <div className="social-circles">
            <a href="https://instagram.com" aria-label="Instagram">
              ig
            </a>
            <a href="https://pinterest.com" aria-label="Pinterest">
              p
            </a>
          </div>
        </div>
        <div className="footer-links">
          <div>
            <strong>Find your thing</strong>
            <button onClick={() => chooseCategory("Clothing")}>Clothing</button>
            <button onClick={() => chooseCategory("Shoes")}>Shoes</button>
            <button onClick={() => chooseCategory("Accessories")}>
              Accessories
            </button>
            <button onClick={() => chooseCategory("All")}>
              The whole edit
            </button>
          </div>
          <div>
            <strong>Here to help</strong>
            <a href="mailto:hello@morrow.store">Contact us</a>
            <a href="mailto:hello@morrow.store">Shipping &amp; returns</a>
            <a href="mailto:hello@morrow.store">FAQs</a>
          </div>
          <div>
            <strong>Good company</strong>
            <button onClick={() => openAuth("register", "seller")}>
              Sell with Morrow
            </button>
            <a href="mailto:hello@morrow.store">Our story</a>
            <a href="mailto:hello@morrow.store">Sustainability</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 Morrow Market. Made for everyday.</span>
        <span>Thoughtfully found. Happily kept.</span>
        <span>India · ₹ INR</span>
      </div>
    </footer>
  );
}
