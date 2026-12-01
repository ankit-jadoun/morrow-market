import React, { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import heroSlides from "../../data/heroSlides.js";

export default function HeroSection() {
  const { chooseCategory } = useMarketplace();
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [activeSlide]);

  return (
    <section
      className="hero-wrap"
      aria-roledescription="carousel"
      aria-label="Morrow featured fashion"
    >
      <div className="hero-image" aria-hidden="true">
        {heroSlides.map((slide, index) => (
          <img
            key={slide.src}
            className={`hero-slide ${activeSlide === index ? "is-active" : ""}`}
            src={slide.src}
            alt=""
            draggable="false"
            decoding="async"
            fetchpriority={index === 0 ? "high" : "auto"}
            style={{
              "--hero-position-desktop": slide.desktopPosition,
              "--hero-position-mobile": slide.mobilePosition,
            }}
          />
        ))}
      </div>
      <div className="hero-gradient" />
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-line" /> THE EVERYDAY EDIT · NO. 01
        </div>
        <h1>
          Good things
          <br />
          for <em>every day.</em>
        </h1>
        <p>
          Pieces you’ll reach for, made by people who care. Meet your new
          everyday, considered.
        </p>
        <button className="button-dark" onClick={() => chooseCategory("All")}>
          Explore the edit <ArrowRight size={16} />
        </button>
      </div>
      <div className="hero-index">
        <span>{String(activeSlide + 1).padStart(2, "0")}</span> / {String(heroSlides.length).padStart(2, "0")}{" "}
        <span className="hero-index-rule" />
      </div>
      <div className="hero-dots" role="group" aria-label="Choose a hero slide">
        {heroSlides.map((slide, index) => (
          <button
            key={slide.src}
            className={`hero-dot ${activeSlide === index ? "is-active" : ""}`}
            type="button"
            aria-label={`Show hero slide ${index + 1}`}
            aria-pressed={activeSlide === index}
            onClick={() => setActiveSlide(index)}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="hero-note">
        NEW SEASON, SAME YOU <ArrowDownRight size={14} />
      </div>
    </section>
  );
}
