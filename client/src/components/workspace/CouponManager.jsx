import React from "react";
import { useState } from "react";
import { CardHeading, EmptyNotice } from "./DashboardPrimitives.jsx";
import { money } from "../../utils/format.js";

export default function CouponManager({ coupons = [], onCreate, onToggle }) {
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    const formElement = event.currentTarget;
    const values = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    );
    const payload = {
      ...values,
      amount: Number(values.amount),
      maxDiscount: Number(values.maxDiscount || 0),
      minSubtotal: Number(values.minSubtotal || 0),
      usageLimit: Number(values.usageLimit || 0),
      expiresAt: values.expiresAt
        ? new Date(values.expiresAt).toISOString()
        : "",
    };
    try {
      if (await onCreate(payload)) formElement.reset();
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="dashboard-card wide-card coupon-manager">
      <CardHeading
        eyebrow="CONVERSION TOOLS"
        title="Coupons & offers"
        count={coupons.length}
      />
      <form className="coupon-admin-form" onSubmit={submit}>
        <label>
          Code
          <input
            name="code"
            required
            minLength="3"
            maxLength="24"
            pattern="[A-Za-z0-9_-]+"
            placeholder="SPRING20"
          />
        </label>
        <label>
          Type
          <select name="discountType">
            <option value="percentage">Percentage</option>
            <option value="fixed">Fixed ₹</option>
          </select>
        </label>
        <label>
          Discount
          <input name="amount" required type="number" min="1" max="100000" />
        </label>
        <label>
          Max discount ₹
          <input name="maxDiscount" type="number" min="0" defaultValue="0" />
        </label>
        <label>
          Minimum basket ₹
          <input name="minSubtotal" type="number" min="0" defaultValue="0" />
        </label>
        <label>
          Use limit (0 = unlimited)
          <input name="usageLimit" type="number" min="0" defaultValue="0" />
        </label>
        <label>
          Expires (optional)
          <input name="expiresAt" type="datetime-local" />
        </label>
        <button className="button-dark" disabled={busy}>
          {busy ? "Creating…" : "Create coupon"}
        </button>
      </form>
      <div className="coupon-list">
        {coupons.length ? (
          coupons.map((coupon) => (
            <article key={coupon._id} className="coupon-row">
              <div>
                <strong>{coupon.code}</strong>
                <span>
                  {coupon.discountType === "percentage"
                    ? `${coupon.amount}% off`
                    : `${money(coupon.amount)} off`}{" "}
                  · Minimum {money(coupon.minSubtotal)}
                </span>
              </div>
              <span
                className={`status-pill ${coupon.active ? "published" : "hidden"}`}
              >
                {coupon.active ? "Active" : "Paused"}
              </span>
              <small>
                {coupon.usageCount || 0}
                {coupon.usageLimit ? ` / ${coupon.usageLimit}` : " uses"}
              </small>
              <button
                className="quiet-button"
                onClick={() => onToggle(coupon._id, !coupon.active)}
              >
                {coupon.active ? "Pause" : "Activate"}
              </button>
            </article>
          ))
        ) : (
          <EmptyNotice
            title="No coupons created yet."
            copy="Create an offer and it becomes available at checkout."
          />
        )}
      </div>
    </section>
  );
}
