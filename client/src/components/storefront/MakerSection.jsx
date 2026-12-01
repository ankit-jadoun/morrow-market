import React from "react";
import { ArrowRight } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function MakerSection() {
  const { openAuth } = useMarketplace();
  return (
    <section className="maker-banner page-gutter">
      <div className="maker-photo" />
      <div className="maker-copy">
        <div className="eyebrow">GOOD THINGS ARE BETTER SHARED</div>
        <h2>
          Small makers.
          <br />
          <em>Big heart.</em>
        </h2>
        <p>
          We make room for independent labels doing things their own way. The
          makers, the materials, the details — it all matters.
        </p>
        <button
          className="button-dark"
          onClick={() => openAuth("register", "seller")}
        >
          Bring your shop to Morrow <ArrowRight size={15} />
        </button>
      </div>
      <div className="maker-stamp">
        <span>MADE WITH</span>
        <span>INTENTION</span>
        <span className="stamp-star">✳</span>
      </div>
    </section>
  );
}
