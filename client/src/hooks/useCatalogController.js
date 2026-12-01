import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { catalog as demoCatalog } from "../data/products.js";
import { API_BASE, apiRequest } from "../services/api.js";
import { readStoredValue, saveStoredValue } from "../utils/storage.js";

export function useCatalogController({
  setToast,
  setScreen,
  setMobileMenu,
  setActiveModal,
  setActiveProduct,
  user,
  token,
}) {
  const [products, setProducts] = useState(demoCatalog);
  const [cart, setCart] = useState(() => readStoredValue("morrow-cart", []));
  const [favorites, setFavorites] = useState(() =>
    readStoredValue("morrow-favorites", []),
  );
  const favoritesRevision = useRef(0);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("0");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  useEffect(() => saveStoredValue("morrow-cart", cart), [cart]);
  useEffect(() => saveStoredValue("morrow-favorites", favorites), [favorites]);

  useEffect(() => {
    fetch(`${API_BASE}/products`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => {
        if (data.length) setProducts(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role !== "buyer" || !token) return;
    const revisionAtRequest = favoritesRevision.current;
    let active = true;
    apiRequest("/wishlist", {}, token)
      .then((items) => {
        if (
          active &&
          favoritesRevision.current === revisionAtRequest &&
          Array.isArray(items)
        ) {
          setFavorites(items.map((item) => String(item._id || item)));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id, user?.role, token]);

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;
      const searchable =
        `${product.name} ${product.category} ${product.sellerName} ${product.description || ""}`.toLowerCase();
      const matchesSearch =
        !search.trim() || searchable.includes(search.toLowerCase());
      const matchesMinPrice =
        !minPrice || Number(product.price) >= Number(minPrice);
      const matchesMaxPrice =
        !maxPrice || Number(product.price) <= Number(maxPrice);
      const matchesRating =
        Number(product.ratingAverage || 0) >= Number(minRating || 0);
      const matchesStock = !onlyAvailable || Number(product.stock || 0) > 0;
      return (
        matchesCategory &&
        matchesSearch &&
        matchesMinPrice &&
        matchesMaxPrice &&
        matchesRating &&
        matchesStock
      );
    });
    const sorters = {
      featured: (a, b) => Number(b.featured) - Number(a.featured),
      price_asc: (a, b) => Number(a.price) - Number(b.price),
      price_desc: (a, b) => Number(b.price) - Number(a.price),
      rating: (a, b) =>
        Number(b.ratingAverage || 0) - Number(a.ratingAverage || 0),
      newest: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    };
    return filtered.sort(sorters[sortBy] || sorters.featured);
  }, [
    products,
    category,
    search,
    minPrice,
    maxPrice,
    minRating,
    onlyAvailable,
    sortBy,
  ]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const bagTotal = cart.reduce(
    (sum, item) => sum + Number(item.product.price) * item.quantity,
    0,
  );

  function chooseCategory(nextCategory) {
    setCategory(nextCategory);
    setScreen("home");
    setMobileMenu(false);
    document
      .getElementById("shop")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goHome() {
    setCategory("All");
    setSearch("");
    setScreen("home");
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openProduct(product) {
    setActiveProduct(product);
    setActiveModal("product");
  }

  function addToBag(product, variant = null, quantity = 1) {
    const id = product._id || product.id;
    const chosen =
      variant || product.variants?.find((option) => option.stock > 0) || null;
    if (product.variants?.length && !chosen) {
      setToast("This product is currently out of stock.");
      return;
    }
    const stock = chosen?.stock ?? product.stock ?? 99;
    const found = cart.find(
      (item) =>
        String(item.product._id || item.product.id) === String(id) &&
        (item.variant?.sku || "") === (chosen?.sku || ""),
    );
    if ((found?.quantity || 0) + quantity > stock) {
      setToast(`Only ${stock} available for this option.`);
      return;
    }
    setCart((current) => {
      return found
        ? current.map((item) =>
            String(item.product._id || item.product.id) === String(id) &&
            (item.variant?.sku || "") === (chosen?.sku || "")
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          )
        : [...current, { product, variant: chosen, quantity }];
    });
    setToast(
      `${product.name}${chosen ? ` · ${chosen.label}` : ""} added to your bag`,
    );
  }

  function changeQuantity(id, delta, variantSku = "") {
    const found = cart.find(
      (item) =>
        String(item.product._id || item.product.id) === String(id) &&
        (item.variant?.sku || "") === variantSku,
    );
    const stock = found?.variant?.stock ?? found?.product.stock ?? 99;
    if (delta > 0 && found && found.quantity + delta > stock) {
      setToast("You’ve added all available stock for this option.");
      return;
    }
    setCart((current) =>
      current
        .map((item) => {
          if (
            String(item.product._id || item.product.id) !== String(id) ||
            (item.variant?.sku || "") !== variantSku
          )
            return item;
          return { ...item, quantity: item.quantity + delta };
        })
        .filter((item) => item.quantity > 0),
    );
  }

  async function toggleFavorite(product) {
    const id = String(product._id || product.id);
    const isSaved = favorites.includes(id);
    const shouldSave = !isSaved;
    const actionRevision = ++favoritesRevision.current;
    setFavorites((current) => {
      if (shouldSave) return current.includes(id) ? current : [...current, id];
      return current.filter((saved) => saved !== id);
    });
    setToast(isSaved ? "Removed from wishlist" : "Saved to your wishlist");
    if (user?.role === "buyer" && token && product._id) {
      try {
        const result = await apiRequest(
          `/wishlist/${product._id}`,
          { method: "PUT" },
          token,
        );
        if (favoritesRevision.current === actionRevision) {
          setFavorites((current) => {
            const serverSaved = Boolean(result.saved);
            if (serverSaved)
              return current.includes(id) ? current : [...current, id];
            return current.filter((saved) => saved !== id);
          });
        }
      } catch (error) {
        if (favoritesRevision.current === actionRevision) {
          setFavorites((current) => {
            if (isSaved)
              return current.includes(id) ? current : [...current, id];
            return current.filter((saved) => saved !== id);
          });
          setToast(error.message);
        }
      }
    }
  }

  return {
    products,
    setProducts,
    visibleProducts,
    cart,
    setCart,
    favorites,
    category,
    search,
    sortBy,
    minPrice,
    maxPrice,
    minRating,
    onlyAvailable,
    bagCount,
    bagTotal,
    setCategory,
    setSearch,
    setSortBy,
    setMinPrice,
    setMaxPrice,
    setMinRating,
    setOnlyAvailable,
    chooseCategory,
    goHome,
    openProduct,
    addToBag,
    changeQuantity,
    toggleFavorite,
  };
}
