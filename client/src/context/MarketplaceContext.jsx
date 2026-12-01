import React from "react";
import { createContext, useContext } from "react";
import { useMarketplaceController } from "../hooks/useMarketplaceController.js";

const MarketplaceContext = createContext(null);

export function MarketplaceProvider({ children }) {
  const marketplace = useMarketplaceController();
  return (
    <MarketplaceContext.Provider value={marketplace}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const marketplace = useContext(MarketplaceContext);
  if (!marketplace)
    throw new Error("useMarketplace must be used inside MarketplaceProvider.");
  return marketplace;
}
