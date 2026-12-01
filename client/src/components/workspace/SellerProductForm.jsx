import React from "react";
import { useEffect, useState } from "react";
import { ImagePlus, Link2, LoaderCircle, Plus, X } from "lucide-react";
import { uploadProductImages } from "../../services/uploads.js";
import { createVariantRows } from "../../utils/variantPresets.js";

const categories = [
  "Clothing",
  "Shoes",
  "Accessories",
  "Jewellery",
  "Watches",
  "Beauty",
  "Personal Care",
  "Home",
];

export default function SellerProductForm({ onSubmit, busy, token }) {
  const [category, setCategory] = useState("Clothing");
  const [images, setImages] = useState([]);
  const [urlDraft, setUrlDraft] = useState("");
  const [variants, setVariants] = useState(() => createVariantRows("Clothing"));
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    setVariants(createVariantRows(category));
  }, [category]);

  function addUrls() {
    const next = urlDraft
      .split(/[\n,]+/)
      .map((url) => url.trim())
      .filter(Boolean);
    if (images.length + next.length > 4) {
      setError("A product can have up to 4 images.");
      return;
    }
    if (
      next.some((url) => {
        try {
          return !["https:", "http:"].includes(new URL(url).protocol);
        } catch {
          return true;
        }
      })
    ) {
      setError("Enter a valid HTTP or HTTPS URL for each image.");
      return;
    }
    setImages((current) => [...new Set([...current, ...next])].slice(0, 4));
    setUrlDraft("");
    setError("");
  }

  async function handleFiles(event) {
    const files = [...(event.target.files || [])];
    event.target.value = "";
    if (!files.length) return;
    if (images.length + files.length > 4) {
      setError("A product can have up to 4 images.");
      return;
    }
    setUploading(true);
    setError("");
    setProgress(0);
    try {
      const uploaded = await uploadProductImages(files, token, setProgress);
      setImages((current) =>
        [...new Set([...current, ...uploaded])].slice(0, 4),
      );
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!images.length) {
      setError("Add or upload at least one product photo.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const activeVariants = variants
      .map((variant) => ({ ...variant, stock: Number(variant.stock) }))
      .filter((variant) => variant.stock > 0);
    if (!activeVariants.length) {
      setError(
        "Set stock to at least 1 for one size and colour option.",
      );
      return;
    }
    const formElement = event.currentTarget;
    const saved = await onSubmit({
      name: form.get("name"),
      category,
      price: Number(form.get("price")),
      compareAt: Number(form.get("compareAt") || 0),
      image: images[0],
      images,
      description: form.get("description"),
      variants: activeVariants,
      stock: activeVariants.reduce((sum, item) => sum + item.stock, 0),
    });
    if (saved) {
      formElement.reset();
      setImages([]);
      setVariants(createVariantRows(category));
    }
  }

  return (
    <form className="product-form seller-product-form" onSubmit={submit}>
      <label>
        Piece name
        <input
          name="name"
          required
          minLength="2"
          maxLength="120"
          placeholder="e.g. The Sunday Tote"
        />
      </label>
      <div className="form-row">
        <label>
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Price (₹)
          <input
            name="price"
            required
            type="number"
            min="1"
            placeholder="2490"
          />
        </label>
      </div>
      <label>
        Compare at price (optional)
        <input
          name="compareAt"
          type="number"
          min="0"
          placeholder="Original price"
        />
      </label>
      <div className="seller-image-tools">
        <div>
          <strong>Product photos</strong>
          <small>Up to 4 JPG, PNG, WEBP or AVIF images · max 6 MB each</small>
        </div>
        <label className="upload-button">
          <ImagePlus size={16} /> Upload from device
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            onChange={handleFiles}
            disabled={uploading || images.length >= 4}
          />
        </label>
      </div>
      {uploading && (
        <div className="upload-progress">
          <LoaderCircle size={15} className="spin" /> Cloud upload {progress}%
        </div>
      )}
      <div className="image-url-add">
        <input
          aria-label="Image URL"
          value={urlDraft}
          onChange={(event) => setUrlDraft(event.target.value)}
          placeholder="Paste image URLs (separate multiple URLs with commas)"
        />
        <button type="button" className="button-outline" onClick={addUrls}>
          <Link2 size={15} /> Add URL
        </button>
      </div>
      {images.length > 0 && (
        <div className="seller-image-previews">
          {images.map((image) => (
            <span key={image}>
              <img src={image} alt="Product preview" />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() =>
                  setImages((current) =>
                    current.filter((item) => item !== image),
                  )
                }
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="variant-editor-heading">
        <div>
          <strong>Size, colour & stock</strong>
          <small>Options with zero stock appear as sold out to buyers.</small>
        </div>
        <span>
          {variants.filter((item) => Number(item.stock) > 0).length} available
        </span>
      </div>
      <div className="variant-editor">
        {variants.map((variant, index) => (
          <label key={variant.sku}>
            <span>
              {variant.size} · {variant.color}
            </span>
            <input
              aria-label={`${variant.label} stock`}
              type="number"
              min="0"
              max="100000"
              value={variant.stock}
              onChange={(event) =>
                setVariants((current) =>
                  current.map((item, rowIndex) =>
                    rowIndex === index
                      ? { ...item, stock: event.target.value }
                      : item,
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
      <label>
        A little about it
        <textarea
          name="description"
          rows="3"
          maxLength="2000"
          placeholder="What makes this piece special?"
        />
      </label>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="button-dark" disabled={busy || uploading}>
        {busy ? (
          "Saving…"
        ) : (
          <>
            <Plus size={15} /> Send for review
          </>
        )}
      </button>
    </form>
  );
}
