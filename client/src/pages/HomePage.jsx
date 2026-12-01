import React from "react";
import HeroSection from "../components/storefront/HeroSection.jsx";
import BenefitsStrip from "../components/storefront/BenefitsStrip.jsx";
import CategorySection from "../components/storefront/CategorySection.jsx";
import ProductSection from "../components/storefront/ProductSection.jsx";
import MakerSection from "../components/storefront/MakerSection.jsx";
import NewsletterSignup from "../components/newsletter/NewsletterSignup.jsx";

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <BenefitsStrip />
      <CategorySection />
      <ProductSection />
      <MakerSection />
      <NewsletterSignup />
    </main>
  );
}
