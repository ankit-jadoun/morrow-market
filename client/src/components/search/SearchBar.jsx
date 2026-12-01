import React from "react";
import { Search, X } from "lucide-react";
import { useMarketplace } from "../../context/MarketplaceContext.jsx";

export default function SearchBar() {
  const {
    searchOpen,
    search,
    setSearch,
    setSearchOpen,
    setScreen,
    setCategory,
  } = useMarketplace();
  if (!searchOpen) return null;
  return (
    <div className="search-bar">
      <Search size={17} />
      <input
        id="search-input"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setCategory("All");
          setScreen("home");
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            document
              .getElementById("shop")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }}
        placeholder="Search pieces, labels, categories…"
      />
      <button
        aria-label="Close search"
        onClick={() => {
          setSearch("");
          setSearchOpen(false);
        }}
      >
        <X size={17} />
      </button>
    </div>
  );
}
