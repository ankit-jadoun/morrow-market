import React from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Package,
  ShoppingBag,
  Store,
} from "lucide-react";
import MetricCard from "./MetricCard.jsx";
import {
  CardHeading,
  EmptyNotice,
  OrderTable,
} from "./DashboardPrimitives.jsx";
import { money } from "../../utils/format.js";
import SellerProductForm from "./SellerProductForm.jsx";
import SellerInventoryRow from "./SellerInventoryRow.jsx";

export default function SellerWorkspace({
  user,
  workspace,
  onAddProduct,
  busy,
  token,
  onUpdateStock,
}) {
  const products = workspace.products || [];
  const orders = workspace.orders || [];
  const approved = user.sellerStatus === "approved";
  return (
    <>
      <div className={`review-banner ${approved ? "approved-banner" : ""}`}>
        <span className="review-icon">
          {approved ? <CheckCircle2 size={18} /> : <Clock3 size={18} />}
        </span>
        <span>
          <strong>
            {approved
              ? "Your shop is open."
              : "Your shop is with us for a quick review."}
          </strong>
          <small>
            {approved
              ? "Nice work. Add a new piece or check in on your recent orders."
              : "You can start adding pieces now — they’ll appear once your shop is approved."}
          </small>
        </span>
        <span className={`status-pill ${approved ? "approved" : "pending"}`}>
          {approved ? "Approved" : user.sellerStatus || "pending review"}
        </span>
      </div>
      <div className="metrics-grid seller-metrics">
        <MetricCard
          label="Pieces in your shop"
          value={products.length}
          note="Across all statuses"
          icon={Package}
        />
        <MetricCard
          label="Live pieces"
          value={
            products.filter((product) => product.status === "published").length
          }
          note="Showing in the edit"
          icon={BadgeCheck}
        />
        <MetricCard
          label="Orders to date"
          value={orders.length}
          note="Containing your pieces"
          icon={ShoppingBag}
        />
        <MetricCard
          label="Shop status"
          value={approved ? "Open" : "In review"}
          note={user.shopName || "Your label"}
          icon={Store}
        />
      </div>
      <div className="dashboard-grid seller-panels">
        <section className="dashboard-card add-product-card">
          <CardHeading eyebrow="MAKE IT YOURS" title="Add a new piece" />
          <p className="card-intro">
            A good photo and a few details go a long way.
          </p>
          <SellerProductForm
            onSubmit={onAddProduct}
            busy={busy}
            token={token}
          />
        </section>
        <section className="dashboard-card">
          <CardHeading
            eyebrow="YOUR EDIT"
            title="Your pieces"
            count={products.length}
          />
          <div className="table-list">
            {products.length ? (
              products.map((product) => (
                <SellerInventoryRow
                  key={product._id}
                  product={product}
                  onSave={onUpdateStock}
                />
              ))
            ) : (
              <EmptyNotice
                title="Your first piece starts here."
                copy="Add a product and we’ll take it from there."
              />
            )}
          </div>
        </section>
        <section className="dashboard-card wide-card">
          <CardHeading
            eyebrow="WHEN YOUR PIECES FIND A HOME"
            title="Your orders"
            count={orders.length}
          />
          <OrderTable orders={orders} />
        </section>
      </div>
    </>
  );
}
