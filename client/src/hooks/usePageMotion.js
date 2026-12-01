import React from "react";
import { useEffect } from "react";

export function usePageMotion(screen) {
  useEffect(() => {
    const targets = [
      ...document.querySelectorAll(
        ".hero-wrap, .category-section, .shop-section, .value-strip, .maker-banner, .newsletter, .site-footer, .workspace-title, .dashboard-card",
      ),
    ];
    if (
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      targets.forEach((target) => target.classList.add("motion-visible"));
      return undefined;
    }
    targets.forEach((target, index) => {
      target.classList.add("motion-reveal");
      target.style.setProperty(
        "--reveal-delay",
        `${Math.min(index % 5, 4) * 55}ms`,
      );
    });
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("motion-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [screen]);
}
