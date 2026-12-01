import React from "react";
import { ArrowRight } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function NewsletterSignup() {
  const { setToast } = useMarketplace();
  function subscribe(event) {
    event.preventDefault();
    setToast("You’re on the list. Keep an eye on your inbox.");
    event.currentTarget.reset();
  }
  return (
    <section className="newsletter page-gutter">
      <div>
        <div className="eyebrow">A NOTE FROM US, NOW AND THEN</div>
        <h2>Good mail. No noise.</h2>
        <p>First looks, little stories, and 10% off your first order.</p>
      </div>
      <form onSubmit={subscribe}>
        <input
          type="email"
          required
          placeholder="Your email address"
          aria-label="Your email address"
        />
        <button aria-label="Subscribe">
          <ArrowRight size={18} />
        </button>
      </form>
    </section>
  );
}
