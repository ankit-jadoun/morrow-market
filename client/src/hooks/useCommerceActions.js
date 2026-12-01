import React from "react";
import { useEffect, useState } from "react";
import { API_BASE, apiRequest } from "../services/api.js";

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () =>
      reject(
        new Error("Could not load Razorpay checkout. Please try again."),
      );
    document.body.appendChild(script);
  });
}

export function useCommerceActions(ui, catalog, account) {
  const [paymentOptions, setPaymentOptions] = useState({
    cod: true,
    razorpay: false,
    stripe: false,
  });
  const apiCall = (route, options = {}) =>
    apiRequest(route, options, account.token);
  const orderItems = () =>
    catalog.cart.map((item) => ({
      productId: item.product._id || item.product.id,
      variantSku: item.variant?.sku || "",
      quantity: item.quantity,
    }));

  useEffect(() => {
    fetch(`${API_BASE}/payments/options`)
      .then((response) => (response.ok ? response.json() : null))
      .then((options) => options && setPaymentOptions(options))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!account.token || account.user?.role !== "buyer") return;
    if (params.get("payment") === "success" && params.get("session_id")) {
      apiCall(
        `/payments/stripe/verify?session_id=${encodeURIComponent(params.get("session_id"))}`,
      )
        .then((result) => {
          if (!result.verified)
            throw new Error(
              "Stripe is still processing your payment. Refresh your orders page in a moment.",
            );
          catalog.setCart([]);
          ui.setToast("Stripe payment verified — order placed!");
          account.enterWorkspace();
        })
        .catch((error) => ui.setToast(error.message))
        .finally(() =>
          window.history.replaceState({}, "", window.location.pathname),
        );
    } else if (
      params.get("payment") === "cancelled" &&
      params.get("order_id")
    ) {
      apiCall("/payments/cancel", {
        method: "POST",
        body: JSON.stringify({ orderId: params.get("order_id") }),
      }).catch(() => {});
      ui.setToast("Payment was cancelled. Your bag is still saved.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [account.token, account.user?.role]);

  async function cancelPendingPayment(orderId) {
    try {
      await apiCall("/payments/cancel", {
        method: "POST",
        body: JSON.stringify({ orderId }),
      });
    } catch {
      /* Pending provider orders are rechecked by the server's stale-order sweep. */
    }
  }

  async function checkout(details) {
    if (!account.user) {
      account.openAuth("login");
      ui.setToast("Please sign in to place your order.");
      return false;
    }
    if (account.user.role !== "buyer") {
      ui.setToast("Please sign in with a buyer account to check out.");
      return false;
    }
    if (!details) return true;
    ui.setBusy(true);
    try {
      const body = {
        items: orderItems(),
        shippingAddress: details.shippingAddress,
        paymentMethod: details.paymentMethod || "cod",
        couponCode: details.couponCode || "",
      };
      if (body.paymentMethod === "cod") {
        await apiCall("/orders", {
          method: "POST",
          body: JSON.stringify(body),
        });
        catalog.setCart([]);
        ui.setActiveModal("");
        ui.setToast("Order placed — Thanks!");
        await account.enterWorkspace();
        return true;
      }
      const checkoutData = await apiCall("/payments/checkout", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (checkoutData.provider === "stripe") {
        window.location.assign(checkoutData.checkoutUrl);
        return true;
      }
      try {
        await loadRazorpay();
        await new Promise((resolve, reject) => {
          const instance = new window.Razorpay({
            key: checkoutData.keyId,
            amount: checkoutData.amount,
            currency: checkoutData.currency,
            name: checkoutData.name,
            description: checkoutData.description,
            order_id: checkoutData.razorpayOrderId,
            prefill: checkoutData.prefill,
            theme: { color: "#42523e" },
            handler: async (response) => {
              try {
                const result = await apiCall("/payments/razorpay/verify", {
                  method: "POST",
                  body: JSON.stringify({
                    orderId: checkoutData.orderId,
                    ...response,
                  }),
                });
                if (!result.verified)
                  throw new Error(
                    "Payment verification is still pending. Please check your order status shortly.",
                  );
                catalog.setCart([]);
                ui.setActiveModal("");
                ui.setToast("Razorpay payment verified — order placed!");
                await account.enterWorkspace();
                resolve();
              } catch (error) {
                reject(error);
              }
            },
            modal: {
              ondismiss: () => {
                const error = new Error(
                  "Payment was cancelled. Your bag is still saved.",
                );
                error.keepReservation = true;
                reject(error);
              },
            },
          });
          instance.on("payment.failed", (event) => {
            cancelPendingPayment(checkoutData.orderId);
            reject(
              new Error(
                event.error?.description || "Payment could not be completed.",
              ),
            );
          });
          instance.open();
        });
      } catch (razorpayError) {
        if (!razorpayError.keepReservation)
          await cancelPendingPayment(checkoutData.orderId);
        throw razorpayError;
      }
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    } finally {
      ui.setBusy(false);
    }
  }

  async function refreshWorkspace() {
    await account.loadWorkspaceFor(account.user);
    const products = await fetch(`${API_BASE}/products`)
      .then((response) => response.json())
      .catch(() => []);
    if (products.length) catalog.setProducts(products);
  }

  async function updateWorkspaceItem(route, body, message) {
    try {
      await apiCall(route, { method: "PATCH", body: JSON.stringify(body) });
      await refreshWorkspace();
      ui.setToast(message);
    } catch (error) {
      ui.setToast(error.message);
    }
  }

  function adminUpdateSeller(sellerId, status) {
    return updateWorkspaceItem(
      `/admin/sellers/${sellerId}`,
      { status },
      `Seller ${status}`,
    );
  }
  function adminUpdateProduct(productId, status) {
    return updateWorkspaceItem(
      `/products/${productId}`,
      { status },
      `Product ${status}`,
    );
  }
  function adminUpdateOrder(orderId, status) {
    return updateWorkspaceItem(
      `/admin/orders/${orderId}`,
      { status },
      "Order status updated",
    );
  }

  async function adminVerifyOrderPayment(orderId) {
    try {
      const result = await apiCall(
        `/admin/orders/${orderId}/verify-payment`,
        { method: "POST" },
      );
      await refreshWorkspace();
      ui.setToast(result.message || "Payment status checked.");
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    }
  }

  async function adminManuallyVerifyOrderPayment(orderId, reference) {
    try {
      const result = await apiCall(
        `/admin/orders/${orderId}/manual-verify-payment`,
        {
          method: "POST",
          body: JSON.stringify({ reference }),
        },
      );
      await refreshWorkspace();
      ui.setToast(result.message || "Payment manually verified.");
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    }
  }

  async function updateSellerStock(productId, variants) {
    const stock = variants.reduce(
      (sum, variant) => sum + Number(variant.stock || 0),
      0,
    );
    try {
      await apiCall(`/products/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ variants, stock }),
      });
      await refreshWorkspace();
      ui.setToast("Product inventory updated.");
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    }
  }

  async function adminCreateCoupon(payload) {
    try {
      await apiCall("/admin/coupons", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await refreshWorkspace();
      ui.setToast("Coupon created.");
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    }
  }

  async function adminToggleCoupon(couponId, active) {
    return updateWorkspaceItem(
      `/admin/coupons/${couponId}`,
      { active },
      active ? "Coupon active" : "Coupon paused",
    );
  }

  async function cancelOrder(orderId) {
    try {
      await apiCall(`/orders/${orderId}/cancel`, { method: "PATCH" });
      await refreshWorkspace();
      ui.setToast("Order cancelled. Available stock has been restored.");
    } catch (error) {
      ui.setToast(error.message);
    }
  }

  async function createProduct(payload) {
    ui.setBusy(true);
    try {
      await apiCall("/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await refreshWorkspace();
      ui.setToast("Product submitted for review.");
      return true;
    } catch (error) {
      ui.setToast(error.message);
      return false;
    } finally {
      ui.setBusy(false);
    }
  }

  return {
    paymentOptions,
    checkout,
    cancelOrder,
    adminUpdateSeller,
    adminUpdateProduct,
    adminUpdateOrder,
    adminVerifyOrderPayment,
    adminManuallyVerifyOrderPayment,
    updateSellerStock,
    adminCreateCoupon,
    adminToggleCoupon,
    createProduct,
  };
}
