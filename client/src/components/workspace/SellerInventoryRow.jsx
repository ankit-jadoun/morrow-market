import React from "react";
import { useState } from "react";
import { Check, PackageCheck } from "lucide-react";
import { money } from "../../utils/format.js";

export default function SellerInventoryRow({ product, onSave }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [variants, setVariants] = useState(product.variants || []);
  async function save() {
    setSaving(true);
    if (await onSave(product._id, variants)) setEditing(false);
    setSaving(false);
  }
  return (
    <div className="seller-inventory-entry">
      <div className="table-row">
        <img className="row-thumbnail" src={product.image} alt="" />
        <div className="row-main">
          <strong>{product.name}</strong>
          <span>
            {product.category} · {money(product.price)} · {product.stock} total
            in stock
          </span>
        </div>
        <span className={`status-pill ${product.status}`}>
          {product.status}
        </span>
        <button
          className="quiet-button inventory-toggle"
          onClick={() => setEditing((current) => !current)}
        >
          <PackageCheck size={14} /> {editing ? "Close" : "Stock"}
        </button>
      </div>
      {editing && (
        <div className="seller-stock-editor">
          <div className="stock-editor-heading">
            <strong>Size / colour inventory</strong>
            <span>
              {variants.reduce(
                (sum, option) => sum + Number(option.stock || 0),
                0,
              )}{" "}
              total units
            </span>
          </div>
          <div className="stock-editor-grid">
            {variants.map((variant, index) => (
              <label key={variant.sku}>
                <span>{variant.label}</span>
                <input
                  aria-label={`${variant.label} stock`}
                  type="number"
                  min="0"
                  max="100000"
                  value={variant.stock}
                  onChange={(event) =>
                    setVariants((items) =>
                      items.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, stock: event.target.value }
                          : item,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <button className="button-outline" onClick={save} disabled={saving}>
            {saving ? (
              "Saving…"
            ) : (
              <>
                <Check size={14} /> Save stock changes
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
