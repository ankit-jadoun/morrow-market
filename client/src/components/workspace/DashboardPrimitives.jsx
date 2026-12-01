import React from "react";
import { Check, RefreshCw } from "lucide-react";
import { money } from "../../utils/format.js";

export function CardHeading({ eyebrow, title, count }) {
  return (
    <div className="card-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h3>{title}</h3>
      </div>
      {count !== undefined && <span className="heading-count">{count}</span>}
    </div>
  );
}

export function EmptyNotice({ title, copy }) {
  return (
    <div className="empty-notice">
      <span className="empty-check">
        <Check size={15} />
      </span>
      <span>
        <strong>{title}</strong>
        <small>{copy}</small>
      </span>
    </div>
  );
}

export function OrderTable({
  orders = [],
  admin = false,
  onUpdateOrder,
  onVerifyPayment,
  onManualVerifyPayment,
  onCancelOrder,
}) {
  const [verifyingOrderId, setVerifyingOrderId] = React.useState("");
  const [manualOrderId, setManualOrderId] = React.useState("");
  const [manualReference, setManualReference] = React.useState("");
  if (!orders.length)
    return (
      <EmptyNotice
        title="No orders to show yet."
        copy="Orders will find their way here when they arrive."
      />
    );
  return (
    <div className="orders-list">
      {orders.slice(0, 12).map((order) => (
        <div className="order-entry" key={order._id}>
          <div className="order-row">
            <div>
              <strong>
                {order.orderNumber ||
                  `#${String(order._id).slice(-7).toUpperCase()}`}
              </strong>
              <small>
                {new Date(order.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                {admin && order.buyerName ? ` · ${order.buyerName}` : ""}
              </small>
            </div>
            <div className="order-items-preview">
              {order.items
                ?.slice(0, 2)
                .map(
                  (item) =>
                    `${item.name}${item.variantLabel ? ` · ${item.variantLabel}` : ""}`,
                )
                .join(", ")}
              {order.items?.length > 2
                ? ` + ${order.items.length - 2} more`
                : ""}
            </div>
            <strong className="order-total">{money(order.total)}</strong>
            {admin ? (
              <div className="admin-order-actions">
                {order.status === "pending_payment" &&
                  ["stripe", "razorpay"].includes(order.paymentMethod) && (
                    <>
                      <button
                        className="quiet-button verify-payment-button"
                        type="button"
                        disabled={verifyingOrderId === order._id}
                        onClick={async () => {
                          setVerifyingOrderId(order._id);
                          try {
                            await onVerifyPayment?.(order._id);
                          } finally {
                            setVerifyingOrderId("");
                          }
                        }}
                      >
                        <RefreshCw
                          size={12}
                          className={
                            verifyingOrderId === order._id ? "is-spinning" : ""
                          }
                        />
                        {verifyingOrderId === order._id
                          ? "Checking"
                          : "Verify payment"}
                      </button>
                      <button
                        className="quiet-button manual-verify-button"
                        type="button"
                        disabled={verifyingOrderId === order._id}
                        onClick={() => {
                          setManualOrderId(order._id);
                          setManualReference("");
                        }}
                      >
                        Manually verify
                      </button>
                    </>
                  )}
                <select
                  className="status-select"
                  aria-label={`Status for ${order.orderNumber || "order"}`}
                  value={order.status}
                  disabled={order.status === "pending_payment"}
                  onChange={(event) =>
                    onUpdateOrder(order._id, event.target.value)
                  }
                >
                  {order.status === "pending_payment" && (
                    <option disabled value="pending_payment">
                      pending payment
                    </option>
                  )}
                  <option>placed</option>
                  <option>confirmed</option>
                  <option>processing</option>
                  <option>shipped</option>
                  <option>out_for_delivery</option>
                  <option>delivered</option>
                  <option>cancelled</option>
                </select>
              </div>
            ) : (
              <>
                <span className={`status-pill ${order.status}`}>
                  {order.status.replaceAll("_", " ")}
                </span>
                {onCancelOrder &&
                  ![
                    "shipped",
                    "out_for_delivery",
                    "delivered",
                    "cancelled",
                  ].includes(order.status) && (
                    <button
                      className="quiet-button order-cancel"
                      onClick={() => onCancelOrder(order._id)}
                    >
                      Cancel order
                    </button>
                  )}
              </>
            )}
          </div>
          {(order.trackingCode ||
            order.paymentMethod ||
            order.statusHistory?.length) && (
            <details className="order-details">
              <summary>
                Track order · {order.trackingCode || "Status history"}
              </summary>
              <div>
                <p>
                  <strong>Payment:</strong> {order.paymentMethod?.toUpperCase()}{" "}
                  · {order.paymentStatus}
                </p>
                {order.paymentVerificationMethod === "admin_manual" && (
                  <p>
                    <strong>Verification:</strong> Manually verified by admin
                    {order.paymentVerificationReference
                      ? ` · ${order.paymentVerificationReference}`
                      : ""}
                  </p>
                )}
                {order.shippingAddress?.line1 && (
                  <p>
                    <strong>Delivering to:</strong>{" "}
                    {order.shippingAddress.line1}, {order.shippingAddress.city}{" "}
                    {order.shippingAddress.pincode}
                  </p>
                )}
                <ol>
                  {(order.statusHistory || []).map((entry, index) => (
                    <li key={`${entry.status}-${index}`}>
                      <strong>{entry.status?.replaceAll("_", " ")}</strong>
                      <span>{entry.note}</span>
                      <time>
                        {entry.createdAt
                          ? new Date(entry.createdAt).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : ""}
                      </time>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          )}
        </div>
      ))}
      {manualOrderId && (
        <div
          className="manual-payment-scrim"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget)
              setManualOrderId("");
          }}
        >
          <section
            className="manual-payment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-payment-title"
          >
            <span className="eyebrow">ADMIN PAYMENT CHECK</span>
            <h3 id="manual-payment-title">Manually verify payment</h3>
            <p>
              Only continue after confirming that payment was received. This
              action marks the order as paid and placed without a gateway
              confirmation.
            </p>
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                setVerifyingOrderId(manualOrderId);
                try {
                  const completed = await onManualVerifyPayment?.(
                    manualOrderId,
                    manualReference.trim(),
                  );
                  if (completed) {
                    setManualOrderId("");
                    setManualReference("");
                  }
                } finally {
                  setVerifyingOrderId("");
                }
              }}
            >
              <label htmlFor="manual-payment-reference">
                Payment reference or verification note
              </label>
              <input
                id="manual-payment-reference"
                autoFocus
                required
                minLength={5}
                maxLength={200}
                value={manualReference}
                onChange={(event) => setManualReference(event.target.value)}
                placeholder="For example, bank transfer reference"
              />
              <div className="manual-payment-actions">
                <button
                  className="quiet-button"
                  type="button"
                  disabled={verifyingOrderId === manualOrderId}
                  onClick={() => setManualOrderId("")}
                >
                  Cancel
                </button>
                <button
                  className="button-dark"
                  type="submit"
                  disabled={
                    verifyingOrderId === manualOrderId ||
                    manualReference.trim().length < 5
                  }
                >
                  {verifyingOrderId === manualOrderId
                    ? "Verifying..."
                    : "Confirm payment"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
