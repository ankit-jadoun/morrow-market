import React from "react";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { productImages } from "../../utils/productGallery.js";

export default function ProductGallery({ product }) {
  const images = productImages(product);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const step = (amount) =>
    setActive((index) => (index + amount + images.length) % images.length);
  return (
    <div className="gallery-wrap">
      <div className="gallery-main">
        <img
          src={images[active]}
          alt={`${product.name}, photo ${active + 1}`}
          onClick={() => setZoomed(true)}
        />
        <button
          className="gallery-arrow previous"
          aria-label="Previous photo"
          onClick={() => step(-1)}
        >
          <ChevronLeft />
        </button>
        <button
          className="gallery-arrow next"
          aria-label="Next photo"
          onClick={() => step(1)}
        >
          <ChevronRight />
        </button>
        <button
          className="gallery-expand"
          aria-label="Zoom image"
          onClick={() => setZoomed(true)}
        >
          <Expand size={16} />
        </button>
        <span className="gallery-count">
          {active + 1} / {images.length}
        </span>
      </div>
      <div className="gallery-thumbnails" aria-label="Product photos">
        {images.map((image, index) => (
          <button
            key={image}
            className={active === index ? "active" : ""}
            onClick={() => setActive(index)}
            aria-label={`Show photo ${index + 1}`}
          >
            <img src={image} alt="" />
          </button>
        ))}
      </div>
      {zoomed && (
        <div
          className="image-zoom"
          role="dialog"
          aria-label="Zoomed product photo"
          onClick={() => setZoomed(false)}
        >
          <button aria-label="Close zoom">
            <X />
          </button>
          <img src={images[active]} alt={product.name} />
          <span onClick={(event) => event.stopPropagation()}>
            <button aria-label="Previous photo" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            {active + 1} / {images.length}
            <button aria-label="Next photo" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </span>
        </div>
      )}
    </div>
  );
}
