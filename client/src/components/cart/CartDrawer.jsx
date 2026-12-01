import React from "react";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  LockKeyhole,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";
import { apiRequest } from "../../services/api.js";
import { money } from "../../utils/format.js";

export default function CartDrawer({ onClose, onShop }) {
  const {
    cart,
    bagTotal,
    changeQuantity,
    checkout,
    busy,
    paymentOptions = { cod: true },
    token,
  } = useMarketplace();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const items = cart.map((item) => ({
    productId: item.product._id || item.product.id,
    variantSku: item.variant?.sku || "",
    quantity: item.quantity,
  }));
  const discount = coupon?.subtotal === bagTotal ? coupon.discount : 0;
  const shippingFee = bagTotal >= 1499 ? 0 : 99;
  const total = Math.max(0, bagTotal - discount + shippingFee);
  useEffect(() => {
    setCoupon(null);
    setCouponMessage("");
  }, [bagTotal]);

  async function applyCoupon() {
    setCouponBusy(true);
    setCouponMessage("");
    try {
      const result = await apiRequest(
        "/payments/coupon/validate",
        { method: "POST", body: JSON.stringify({ code: couponCode, items }) },
        token,
      );
      setCoupon(result);
      setCouponMessage(`Aapne ${money(result.discount)} bachaye.`);
    } catch (error) {
      setCoupon(null);
      setCouponMessage(error.message);
    } finally {
      setCouponBusy(false);
    }
  }

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <aside className="cart-drawer">
        <div className="drawer-head">
          <div>
            <span className="eyebrow">THE GOOD STUFF</span>
            <h2>
              Your bag <span>({bagCount})</span>
            </h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close bag"
          >
            <X size={20} />
          </button>
        </div>
        <div className="shipping-meter">
          <div className="shipping-copy">
            <span>
              {bagTotal >= 1499
                ? "You’ve unlocked free delivery"
                : `You’re ${money(1499 - bagTotal)} away from free delivery`}
            </span>
            <Check size={15} />
          </div>
          <div className="meter-track">
            <span
              style={{
                width: `${Math.min(100, Math.round((bagTotal / 1499) * 100))}%`,
              }}
            />
          </div>
        </div>
        <div className="bag-items">
          {cart.length ? (
            cart.map(({ product, variant, quantity }) => {
              const id = product._id || product.id;
              const sku = variant?.sku || "";
              const stock = variant?.stock ?? product.stock ?? 99;
              return (
                <div className="bag-item" key={`${id}-${sku}`}>
                  <img src={product.image} alt={product.name} />
                  <div className="bag-item-info">
                    <span className="product-maker">{product.sellerName}</span>
                    <strong>{product.name}</strong>
                    {variant?.label && (
                      <small className="bag-variant">{variant.label}</small>
                    )}
                    <span>{money(product.price)}</span>
                    <div className="quantity-control">
                      <button
                        onClick={() => changeQuantity(id, -1, sku)}
                        aria-label="Remove one"
                      >
                        <Minus size={13} />
                      </button>
                      <span>{quantity}</span>
                      <button
                        onClick={() => changeQuantity(id, 1, sku)}
                        aria-label="Add one"
                        disabled={quantity >= stock}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <strong className="line-total">
                    {money(product.price * quantity)}
                  </strong>
                </div>
              );
            })
          ) : (
            <div className="cart-empty">
              <span className="empty-bag">
                <ShoppingBag size={23} />
              </span>
              <h3>Your bag is taking a little break.</h3>
              <p>Find something that feels like you.</p>
              <button className="button-dark" onClick={onShop}>
                Explore the edit <ArrowRight size={15} />
              </button>
            </div>
          )}
        </div>
        {cart.length > 0 && (
          <div className="drawer-bottom">
            <div className="total-row">
              <span>Subtotal</span>
              <strong>{money(bagTotal)}</strong>
            </div>
            {discount > 0 && (
              <div className="total-row discount-row">
                <span>Coupon ({coupon.code})</span>
                <strong>−{money(discount)}</strong>
              </div>
            )}
            <div className="total-row">
              <span>Delivery</span>
              <strong>{shippingFee ? money(shippingFee) : "Free"}</strong>
            </div>
            <p>Shipping and taxes calculated at checkout.</p>
            {checkoutOpen ? (
              <form
                className="checkout-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const values = Object.fromEntries(
                    new FormData(event.currentTarget).entries(),
                  );
                  checkout({
                    shippingAddress: {
                      name: values.name,
                      phone: values.phone,
                      line1: values.line1,
                      city: values.city,
                      state: values.state,
                      pincode: values.pincode,
                    },
                    paymentMethod,
                    couponCode: coupon?.code || "",
                  });
                }}
              >
                <div className="checkout-form-heading">
                  <strong>Where should we send it?</strong>
                  <button
                    type="button"
                    className="quiet-button"
                    onClick={() => setCheckoutOpen(false)}
                  >
                    Back to bag
                  </button>
                </div>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    autoComplete="name"
                    minLength="2"
                    placeholder="Name on the delivery"
                  />
                </label>
                <label>
                  Phone number
                  <input
                    name="phone"
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="10-digit mobile number"
                    pattern="[0-9+() -]{10,16}"
                  />
                </label>
                <label>
                  Street address
                  <input
                    name="line1"
                    required
                    autoComplete="street-address"
                    minLength="4"
                    placeholder="House, street, area"
                  />
                </label>
                <div className="checkout-form-row">
                  <label>
                    City
                    <input
                      name="city"
                      required
                      autoComplete="address-level2"
                      minLength="2"
                    />
                  </label>
                  <label>
                    State
                    <input name="state" autoComplete="address-level1" />
                  </label>
                </div>
                <label>
                  PIN code
                  <input
                    name="pincode"
                    required
                    inputMode="numeric"
                    autoComplete="postal-code"
                    minLength="6"
                    maxLength="6"
                    pattern="[0-9]{6}"
                    placeholder="6-digit PIN code"
                  />
                </label>
                <div className="coupon-entry">
                  <label htmlFor="coupon-code">Coupon code</label>
                  <div>
                    <input
                      id="coupon-code"
                      value={couponCode}
                      onChange={(event) =>
                        setCouponCode(event.target.value.toUpperCase())
                      }
                      placeholder="WELCOME10"
                    />
                    <button
                      type="button"
                      className="button-outline"
                      disabled={couponBusy || !couponCode.trim()}
                      onClick={applyCoupon}
                    >
                      {couponBusy ? "Checking…" : "Apply"}
                    </button>
                  </div>
                  {couponMessage && (
                    <small role="status">{couponMessage}</small>
                  )}
                </div>
                <fieldset className="payment-options">
                  <legend>Choose payment</legend>
                  {[
                    {
                      id: "cod",
                      name: "Cash on delivery",
                      copy: "Pay when your order arrives",
                      enabled: true,
                    },
                    {
                      id: "razorpay",
                      name: "Razorpay",
                      copy: paymentOptions.razorpay
                        ? "UPI, cards & net banking"
                        : "Add Razorpay test keys in server/.env",
                      enabled: paymentOptions.razorpay,
                    },
                    {
                      id: "stripe",
                      name: "Stripe",
                      copy: paymentOptions.stripe
                        ? "Secure card checkout"
                        : "Add Stripe test key in server/.env",
                      enabled: paymentOptions.stripe,
                    },
                  ].map((option) => (
                    <label
                      key={option.id}
                      className={`${paymentMethod === option.id ? "selected" : ""} ${!option.enabled ? "disabled" : ""}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.id}
                        checked={paymentMethod === option.id}
                        disabled={!option.enabled}
                        onChange={() => setPaymentMethod(option.id)}
                      />
                      <span>
                        <strong>{option.name}</strong>
                        <small>{option.copy}</small>
                      </span>
                    </label>
                  ))}
                </fieldset>
                <div className="total-row checkout-total">
                  <span>Total due</span>
                  <strong>{money(total)}</strong>
                </div>
                <button
                  className="button-dark checkout-button"
                  disabled={busy || !cart.length}
                >
                  {busy
                    ? "Processing secure checkout…"
                    : `${paymentMethod === "cod" ? "Place order" : `Pay with ${paymentMethod === "stripe" ? "Stripe" : "Razorpay"}`} · ${money(total)}`}{" "}
                  <ArrowRight size={16} />
                </button>
              </form>
            ) : (
              <button
                className="button-dark checkout-button"
                onClick={async () => {
                  if (await checkout()) setCheckoutOpen(true);
                }}
              >
                Continue to checkout <ArrowRight size={16} />
              </button>
            )}
            <div className="secure-note">
              <LockKeyhole size={13} /> Secure checkout · Payment verified on
              server
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
