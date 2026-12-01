import React from "react";
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";

const response = (data, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => data,
});

describe("Morrow storefront", () => {
  it("shows the full category set and filters the catalog", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const user = userEvent.setup();
    const { container } = render(createElement(App));

    expect(
      await screen.findByRole("heading", { name: "A little of everything." }),
    ).toBeTruthy();
    expect(container.querySelector(".hero-slide")?.getAttribute("fetchpriority")).toBe("high");
    for (const category of [
      "Clothing",
      "Shoes",
      "Accessories",
      "Jewellery",
      "Watches",
      "Beauty",
      "Personal care",
    ]) {
      expect(
        screen.getAllByText(new RegExp(category, "i")).length,
      ).toBeGreaterThan(0);
    }
    await user.click(
      screen.getByRole("button", { name: /Jewellery Little details/ }),
    );
    expect(
      screen.getByRole("heading", { name: "Goldline Hoops" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "The Everyday Knit" }),
    ).toBeNull();
  });

  it("adds pieces to the bag and updates quantities", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(
      (await screen.findAllByRole("button", { name: "Add to bag" }))[0],
    );
    expect(
      screen.getByRole("button", { name: "Shopping bag, 1 items" }),
    ).toBeTruthy();
    await user.click(
      screen.getByRole("button", { name: "Shopping bag, 1 items" }),
    );
    expect(screen.getByRole("heading", { name: "Your bag (1)" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Add one" }));
    expect(screen.getByText("2", { selector: "span" })).toBeTruthy();
  });

  it("opens the multi-image product gallery and selects an in-stock size and colour", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByAltText("City Runner 02"));
    expect(
      await screen.findByRole("heading", { level: 2, name: "City Runner 02" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Show photo 2" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Show photo 2" }));
    await user.click(screen.getByRole("button", { name: "UK 8" }));
    await user.click(screen.getByRole("button", { name: "Black" }));
    expect(screen.getAllByText(/in stock/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /Add to bag ·/ }));
    await user.click(
      screen.getByRole("button", { name: "Shopping bag, 1 items" }),
    );
    expect(screen.getByText("UK 8 / Black")).toBeTruthy();
  });

  it("offers separate buyer and seller registration forms", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "Account" }));
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    expect(screen.getByRole("button", { name: "Shop at Morrow" })).toBeTruthy();
    await user.click(
      screen.getAllByRole("button", { name: "Sell with us" }).at(-1),
    );
    expect(screen.getByLabelText("Shop name")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Create seller account" }),
    ).toBeTruthy();
  });

  it("collects delivery details and submits a cash-on-delivery order", async () => {
    const testUser = {
      id: "buyer-id",
      name: "Test Buyer",
      email: "buyer@example.test",
      role: "buyer",
      sellerStatus: "none",
    };
    let savedOrder;
    const fetchMock = vi.fn(async (input, init = {}) => {
      const url = String(input);
      if (url.endsWith("/api/products")) return response([]);
      if (url.endsWith("/api/auth/register"))
        return response({ token: "test-token", user: testUser }, 201);
      if (url.endsWith("/api/auth/me")) return response({ user: testUser });
      if (url.endsWith("/api/orders") && init.method === "POST") {
        savedOrder = JSON.parse(init.body);
        return response(
          { order: { orderNumber: "MR-TEST", total: 2890 } },
          201,
        );
      }
      if (url.endsWith("/api/orders")) return response([]);
      return response({});
    });
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "Account" }));
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await user.type(screen.getByLabelText("Your name"), "Test Buyer");
    await user.type(
      screen.getByLabelText("Email address"),
      "buyer@example.test",
    );
    await user.type(screen.getByLabelText("Password"), "strong-password-123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await user.click(
      (await screen.findAllByRole("button", { name: "Add to bag" }))[0],
    );
    await user.click(
      screen.getByRole("button", { name: "Shopping bag, 1 items" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Continue to checkout" }),
    );
    expect(screen.getByText("Cash on delivery")).toBeTruthy();
    await user.type(screen.getByLabelText("Full name"), "Test Buyer");
    await user.type(screen.getByLabelText("Phone number"), "9876543210");
    await user.type(screen.getByLabelText("Street address"), "10 Market Road");
    await user.type(screen.getByLabelText("City"), "Pune");
    await user.type(screen.getByLabelText("State"), "Maharashtra");
    await user.type(screen.getByLabelText("PIN code"), "411001");
    await user.click(screen.getByRole("button", { name: /Place order/ }));

    await waitFor(() => expect(savedOrder).toBeTruthy());
    expect(savedOrder.paymentMethod).toBe("cod");
    expect(savedOrder.shippingAddress).toMatchObject({
      name: "Test Buyer",
      phone: "9876543210",
      city: "Pune",
      pincode: "411001",
    });
    expect(await screen.findByText("Order placed — Thanks!")).toBeTruthy();
    expect(localStorage.getItem("morrow-token")).toBe("test-token");
  });

  it("restores a legacy saved session after refresh and keeps logout permanent", async () => {
    const buyer = {
      id: "buyer-session-1",
      name: "Mina Buyer",
      email: "mina@example.test",
      role: "buyer",
      sellerStatus: "none",
    };
    const authorizationHeaders = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input, init = {}) => {
        const url = String(input);
        if (url.endsWith("/api/auth/me")) {
          authorizationHeaders.push(init.headers?.Authorization);
          return response({ user: buyer });
        }
        if (url.endsWith("/api/orders")) return response([]);
        if (url.endsWith("/api/wishlist")) return response([]);
        if (url.endsWith("/api/products")) return response([]);
        return response({});
      }),
    );
    localStorage.setItem("morrow-token", JSON.stringify("persisted-token"));
    localStorage.setItem("morrow-user", JSON.stringify(buyer));
    const user = userEvent.setup();
    const { unmount } = render(createElement(App));

    expect(
      await screen.findByRole("button", { name: "Account" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(authorizationHeaders).toContain("Bearer persisted-token"),
    );
    expect(localStorage.getItem("morrow-token")).toBe("persisted-token");

    await user.click(screen.getByRole("button", { name: "Account" }));
    expect(
      await screen.findByRole("heading", { name: "Your little corner." }),
    ).toBeTruthy();
    await user.click(screen.getByTitle("Sign out"));
    expect(await screen.findByText("Sign in")).toBeTruthy();
    expect(localStorage.getItem("morrow-token")).toBeNull();
    expect(localStorage.getItem("morrow-user")).toBeNull();

    unmount();
    render(createElement(App));
    expect(screen.getByText("Sign in")).toBeTruthy();
  });

  it("keeps a saved account signed in when session validation has a network error", async () => {
    const buyer = {
      id: "buyer-offline-1",
      name: "Mina Buyer",
      email: "mina@example.test",
      role: "buyer",
      sellerStatus: "none",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) => {
        if (String(input).endsWith("/api/auth/me"))
          throw new Error("Network unavailable.");
        throw new Error("Network unavailable.");
      }),
    );
    localStorage.setItem("morrow-token", "saved-token");
    localStorage.setItem("morrow-user", JSON.stringify(buyer));
    render(createElement(App));

    expect(
      await screen.findByRole("button", { name: "Account" }),
    ).toBeTruthy();
    await waitFor(() =>
      expect(localStorage.getItem("morrow-token")).toBe("saved-token"),
    );
    expect(JSON.parse(localStorage.getItem("morrow-user"))).toMatchObject({
      id: "buyer-offline-1",
    });
  });

  it("shows the buyer workspace and saved order history", async () => {
    const buyer = {
      id: "buyer-1",
      name: "Mina Buyer",
      email: "mina@example.test",
      role: "buyer",
      sellerStatus: "none",
    };
    const orders = [
      {
        _id: "order-1",
        orderNumber: "MR-00000001",
        buyer: "buyer-1",
        buyerName: "Mina Buyer",
        createdAt: "2026-11-27T10:00:00Z",
        total: 1890,
        status: "confirmed",
        items: [{ name: "Goldline Hoops", quantity: 1 }],
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input) => {
        const url = String(input);
        if (url.endsWith("/api/auth/me")) return response({ user: buyer });
        if (url.endsWith("/api/orders")) return response(orders);
        if (url.endsWith("/api/products")) return response([]);
        return response({});
      }),
    );
    localStorage.setItem("morrow-token", "buyer-token");
    localStorage.setItem("morrow-user", JSON.stringify(buyer));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "Account" }));
    expect(
      await screen.findByRole("heading", { name: "Your little corner." }),
    ).toBeTruthy();
    expect(await screen.findByText("MR-00000001")).toBeTruthy();
    expect(screen.getByText("confirmed")).toBeTruthy();
  });

  it("shows saved products in the buyer wishlist and removes them", async () => {
    const buyer = {
      id: "buyer-wishlist-1",
      name: "Mina Buyer",
      email: "mina@example.test",
      role: "buyer",
      sellerStatus: "none",
    };
    const savedProduct = {
      _id: "saved-product-1",
      name: "Saved Tee",
      category: "Clothing",
      price: 1990,
      image: "https://images.example.test/saved-tee.jpg",
      sellerName: "Studio Loom",
      stock: 4,
      ratingAverage: 4.5,
      reviewCount: 1,
    };
    let isSaved = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input, init = {}) => {
        const url = String(input);
        if (url.endsWith("/api/auth/me")) return response({ user: buyer });
        if (url.endsWith("/api/orders")) return response([]);
        if (url.endsWith("/api/wishlist/saved-product-1")) {
          isSaved = !isSaved;
          return response({
            saved: isSaved,
            wishlist: isSaved ? [savedProduct._id] : [],
          });
        }
        if (url.endsWith("/api/wishlist"))
          return response(isSaved ? [savedProduct] : []);
        if (url.endsWith("/api/products")) return response([savedProduct]);
        return response({});
      }),
    );
    localStorage.setItem("morrow-token", "buyer-token");
    localStorage.setItem("morrow-user", JSON.stringify(buyer));
    localStorage.setItem("morrow-favorites", JSON.stringify([]));
    const user = userEvent.setup();
    render(createElement(App));

    expect(await screen.findByAltText("Saved Tee")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Save this piece" }));
    expect(await screen.findByText("Saved to your wishlist")).toBeTruthy();
    await waitFor(() => expect(isSaved).toBe(true));
    await user.click(screen.getByRole("button", { name: "Account" }));
    expect(
      await screen.findByRole("heading", { name: "Your wishlist" }),
    ).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Saved Tee" })).toBeTruthy();
    expect(isSaved).toBe(true);

    await user.click(
      screen.getByRole("button", { name: "Remove from saved pieces" }),
    );
    expect(
      await screen.findByText("Your saved pieces will show up here."),
    ).toBeTruthy();
    await waitFor(() => expect(isSaved).toBe(false));
  });

  it("shows admin review queues and sends seller, product, and order decisions", async () => {
    const admin = {
      id: "admin-1",
      name: "Morrow Admin",
      email: "admin@morrow.store",
      role: "admin",
      sellerStatus: "none",
    };
    const pendingSeller = {
      _id: "seller-1",
      name: "Sana Seller",
      email: "sana@example.test",
      role: "seller",
      shopName: "Sana Studio",
      sellerStatus: "pending",
    };
    const pendingProduct = {
      _id: "product-1",
      name: "Review Tee",
      category: "Clothing",
      price: 1200,
      image: "https://images.example.test/tee.jpg",
      sellerName: "Sana Studio",
      status: "pending",
    };
    const order = {
      _id: "order-1",
      orderNumber: "MR-00000002",
      buyerName: "Mina Buyer",
      createdAt: "2026-11-27T10:00:00Z",
      total: 1200,
      status: "placed",
      items: [{ name: "Review Tee", quantity: 1 }],
    };
    const pendingOnlineOrder = {
      _id: "order-online-1",
      orderNumber: "MR-00000003",
      buyerName: "Noah Buyer",
      createdAt: "2026-11-28T10:00:00Z",
      total: 2400,
      status: "pending_payment",
      paymentMethod: "stripe",
      paymentStatus: "pending",
      items: [{ name: "Review Tee", quantity: 2 }],
    };
    const changes = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input, init = {}) => {
        const url = String(input);
        if (url.endsWith("/api/auth/me")) return response({ user: admin });
        if (url.endsWith("/api/admin/overview"))
          return response({
            revenue: 1200,
            orders: 1,
            users: 1,
            sellers: 1,
            pendingSellers: 1,
            pendingProducts: 1,
          });
        if (url.endsWith("/api/admin/users")) return response([pendingSeller]);
        if (url.endsWith("/api/admin/orders"))
          return response([order, pendingOnlineOrder]);
        if (url.endsWith("/api/products/mine"))
          return response([pendingProduct]);
        if (url.endsWith("/api/products")) return response([]);
        if (init.method === "PATCH") {
          changes.push({ url, body: JSON.parse(init.body) });
          return response({});
        }
        if (init.method === "POST" && url.endsWith("/verify-payment")) {
          changes.push({ url, body: null });
          return response({
            state: "paid",
            message: "Payment verified. Order moved to placed.",
          });
        }
        if (
          init.method === "POST" &&
          url.endsWith("/manual-verify-payment")
        ) {
          changes.push({ url, body: JSON.parse(init.body) });
          return response({
            state: "paid",
            message: "Payment manually verified. Order moved to placed.",
          });
        }
        return response({});
      }),
    );
    localStorage.setItem("morrow-token", "admin-token");
    localStorage.setItem("morrow-user", JSON.stringify(admin));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "Account" }));
    expect(
      await screen.findByRole("heading", { name: "The big picture." }),
    ).toBeTruthy();
    expect(await screen.findByText("Sana Studio")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Approve" }));
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Status for MR-00000002" }),
      "shipped",
    );
    await user.click(
      screen.getByRole("button", { name: "Verify payment" }),
    );

    await waitFor(() => expect(changes).toHaveLength(4));
    expect(changes.map((change) => change.body?.status)).toEqual([
      "approved",
      "published",
      "shipped",
      undefined,
    ]);
    expect(changes[3].url).toContain(
      "/api/admin/orders/order-online-1/verify-payment",
    );
    expect(
      await screen.findByText("Payment verified. Order moved to placed."),
    ).toBeTruthy();
    await user.click(
      screen.getByRole("button", { name: "Manually verify" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Manually verify payment" }),
    ).toBeTruthy();
    await user.type(
      screen.getByRole("textbox", {
        name: "Payment reference or verification note",
      }),
      "BANK-TRANSFER-TEST-001",
    );
    await user.click(screen.getByRole("button", { name: "Confirm payment" }));
    await waitFor(() => expect(changes).toHaveLength(5));
    expect(changes[4].url).toContain(
      "/api/admin/orders/order-online-1/manual-verify-payment",
    );
    expect(changes[4].body.reference).toBe("BANK-TRANSFER-TEST-001");
    expect(
      await screen.findByText(
        "Payment manually verified. Order moved to placed.",
      ),
    ).toBeTruthy();
  });

  it("shows the seller review status and submits a product into moderation", async () => {
    const seller = {
      id: "seller-1",
      name: "Sana Seller",
      email: "sana@example.test",
      role: "seller",
      shopName: "Sana Studio",
      sellerStatus: "pending",
    };
    let submittedProduct;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input, init = {}) => {
        const url = String(input);
        if (url.endsWith("/api/auth/me")) return response({ user: seller });
        if (url.endsWith("/api/products/mine")) return response([]);
        if (url.endsWith("/api/orders")) return response([]);
        if (url.endsWith("/api/products") && init.method === "POST") {
          submittedProduct = JSON.parse(init.body);
          return response(
            {
              product: {
                ...submittedProduct,
                _id: "new-product",
                status: "pending",
              },
            },
            201,
          );
        }
        if (url.endsWith("/api/products")) return response([]);
        return response({});
      }),
    );
    localStorage.setItem("morrow-token", "seller-token");
    localStorage.setItem("morrow-user", JSON.stringify(seller));
    const user = userEvent.setup();
    render(createElement(App));

    await user.click(screen.getByRole("button", { name: "Account" }));
    expect(
      await screen.findByRole("heading", { name: "Your shop, your way." }),
    ).toBeTruthy();
    expect(
      screen.getByText("Your shop is with us for a quick review."),
    ).toBeTruthy();
    await user.type(screen.getByLabelText("Piece name"), "Soft Sunday Shirt");
    await user.selectOptions(screen.getByRole("combobox"), "Beauty");
    await user.type(screen.getByLabelText("Price (₹)"), "1290");
    await user.type(
      screen.getByLabelText("Image URL"),
      "https://images.example.test/product.jpg",
    );
    await user.click(screen.getByRole("button", { name: "Add URL" }));
    await user.click(screen.getByRole("button", { name: "Send for review" }));

    await waitFor(() => expect(submittedProduct).toBeTruthy());
    expect(submittedProduct).toMatchObject({
      name: "Soft Sunday Shirt",
      category: "Beauty",
      price: 1290,
    });
    expect(submittedProduct.images).toEqual([
      "https://images.example.test/product.jpg",
    ]);
    expect(submittedProduct.variants).toHaveLength(2);
  });
});
