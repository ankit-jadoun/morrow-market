import React from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  CircleUserRound,
  Package,
  Store,
} from "lucide-react";
import { money } from "../../utils/format.js";
import CouponManager from "./CouponManager.jsx";
import MetricCard from "./MetricCard.jsx";
import {
  CardHeading,
  EmptyNotice,
  OrderTable,
} from "./DashboardPrimitives.jsx";

export default function AdminWorkspace({
  workspace,
  onApproveSeller,
  onUpdateProduct,
  onUpdateOrder,
  onVerifyOrderPayment,
  onManualVerifyOrderPayment,
  onCreateCoupon,
  onToggleCoupon,
}) {
  const stats = workspace.overview || {};
  const pendingSellers = (workspace.users || []).filter(
    (item) => item.role === "seller" && item.sellerStatus === "pending",
  );
  const pendingProducts = (workspace.products || []).filter(
    (item) => item.status === "pending",
  );
  return (
    <>
      <div className="metrics-grid">
        <MetricCard
          label="Gross sales"
          value={money(stats.revenue)}
          note="Across all orders"
          icon={ArrowUpRight}
        />
        <MetricCard
          label="Orders"
          value={stats.orders ?? "—"}
          note="All time"
          icon={Package}
        />
        <MetricCard
          label="Customers"
          value={stats.users ?? "—"}
          note="Registered buyers"
          icon={CircleUserRound}
        />
        <MetricCard
          label="Independent shops"
          value={stats.sellers ?? "—"}
          note={
            stats.pendingSellers
              ? `${stats.pendingSellers} need review`
              : "All caught up"
          }
          icon={Store}
        />
      </div>
      <div className="dashboard-grid admin-panels">
        <section className="dashboard-card">
          <CardHeading
            eyebrow="SHOP OWNERS"
            title="Seller applications"
            count={pendingSellers.length}
          />
          <div className="table-list">
            {pendingSellers.length ? (
              pendingSellers.map((seller) => (
                <div className="table-row seller-row" key={seller._id}>
                  <div className="initial-avatar">
                    {seller.shopName?.[0] || seller.name?.[0]}
                  </div>
                  <div className="row-main">
                    <strong>{seller.shopName || seller.name}</strong>
                    <span>
                      {seller.name} · {seller.email}
                    </span>
                  </div>
                  <div className="row-actions">
                    <button
                      className="approve-button"
                      onClick={() => onApproveSeller(seller._id, "approved")}
                    >
                      <Check size={14} /> Approve
                    </button>
                    <button
                      className="quiet-button"
                      onClick={() => onApproveSeller(seller._id, "rejected")}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyNotice
                title="No applications waiting."
                copy="New seller requests will show up here."
              />
            )}
          </div>
        </section>
        <section className="dashboard-card">
          <CardHeading
            eyebrow="NEW PIECES"
            title="Product review"
            count={pendingProducts.length}
          />
          <div className="table-list">
            {pendingProducts.length ? (
              pendingProducts.map((product) => (
                <div className="table-row" key={product._id}>
                  <img className="row-thumbnail" src={product.image} alt="" />
                  <div className="row-main">
                    <strong>{product.name}</strong>
                    <span>
                      {product.sellerName} · {product.category}
                    </span>
                  </div>
                  <strong className="row-price">{money(product.price)}</strong>
                  <div className="row-actions">
                    <button
                      className="approve-button"
                      onClick={() => onUpdateProduct(product._id, "published")}
                    >
                      <Check size={14} /> Publish
                    </button>
                    <button
                      className="quiet-button"
                      onClick={() => onUpdateProduct(product._id, "hidden")}
                    >
                      Hide
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyNotice
                title="All caught up."
                copy="Seller submissions will be ready for review here."
              />
            )}
          </div>
        </section>
        <section className="dashboard-card wide-card">
          <CardHeading
            eyebrow="THE LATEST"
            title="Recent orders"
            count={(workspace.orders || []).length}
          />
          <OrderTable
            orders={workspace.orders || []}
            admin
            onUpdateOrder={onUpdateOrder}
            onVerifyPayment={onVerifyOrderPayment}
            onManualVerifyPayment={onManualVerifyOrderPayment}
          />
        </section>
        <CouponManager
          coupons={workspace.coupons || []}
          onCreate={onCreateCoupon}
          onToggle={onToggleCoupon}
        />
        <section className="dashboard-card wide-card">
          <CardHeading
            eyebrow="THE COMMUNITY"
            title="People on Morrow"
            count={(workspace.users || []).length}
          />
          <div className="community-list">
            {(workspace.users || []).slice(0, 8).map((person) => (
              <div className="community-row" key={person._id}>
                <div className="initial-avatar light">{person.name?.[0]}</div>
                <span>
                  <strong>{person.name}</strong>
                  <small>{person.email}</small>
                </span>
                <span className={`status-pill ${person.role}`}>
                  {person.role === "seller"
                    ? `Seller · ${person.sellerStatus}`
                    : "Buyer"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
