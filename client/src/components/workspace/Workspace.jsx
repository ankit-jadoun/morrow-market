import React from "react";
import { ArrowLeft, ArrowRight, LayoutDashboard } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import AdminWorkspace from "./AdminWorkspace.jsx";
import SellerWorkspace from "./SellerWorkspace.jsx";
import BuyerWorkspace from "./BuyerWorkspace.jsx";

export default function Workspace() {
  const {
    user,
    workspace,
    setScreen,
    createProduct,
    adminUpdateSeller,
    adminUpdateProduct,
    adminUpdateOrder,
    adminVerifyOrderPayment,
    adminManuallyVerifyOrderPayment,
    adminCreateCoupon,
    adminToggleCoupon,
    cancelOrder,
    updateSellerStock,
    busy,
    goHome,
    token,
  } = useMarketplace();
  if (!user) return null;
  const roleLabel =
    user.role === "admin"
      ? "Admin workspace"
      : user.role === "seller"
        ? "Seller studio"
        : "Your account";
  const title =
    user.role === "admin"
      ? "The big picture."
      : user.role === "seller"
        ? "Your shop, your way."
        : "Your little corner.";
  const description =
    user.role === "admin"
      ? "A quick look at what’s happening across Morrow."
      : user.role === "seller"
        ? "Keep an eye on your shop, your pieces, and the people finding them."
        : "Orders, saved pieces, and details — all in one place.";
  return (
    <main className="workspace page-gutter">
      <div className="workspace-top">
        <button className="back-link" onClick={goHome}>
          <ArrowLeft size={15} /> Back to the shop
        </button>
        <span className="workspace-badge">
          <LayoutDashboard size={14} /> {roleLabel}
        </span>
      </div>
      <div className="workspace-title">
        <div>
          <div className="eyebrow">
            GOOD TO SEE YOU, {user.name.split(" ")[0].toUpperCase()}
          </div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <button className="button-outline" onClick={goHome}>
          Back to shopping <ArrowRight size={15} />
        </button>
      </div>
      {user.role === "admin" ? (
        <AdminWorkspace
          workspace={workspace}
          onApproveSeller={adminUpdateSeller}
          onUpdateProduct={adminUpdateProduct}
          onUpdateOrder={adminUpdateOrder}
          onVerifyOrderPayment={adminVerifyOrderPayment}
          onManualVerifyOrderPayment={adminManuallyVerifyOrderPayment}
          onCreateCoupon={adminCreateCoupon}
          onToggleCoupon={adminToggleCoupon}
        />
      ) : user.role === "seller" ? (
        <SellerWorkspace
          user={user}
          workspace={workspace}
          onAddProduct={createProduct}
          busy={busy}
          token={token}
          onUpdateStock={updateSellerStock}
        />
      ) : (
        <BuyerWorkspace
          user={user}
          orders={workspace.orders || []}
          onShop={goHome}
          onCancelOrder={cancelOrder}
        />
      )}
    </main>
  );
}
