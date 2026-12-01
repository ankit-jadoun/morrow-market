import React from "react";
import { useEffect, useState } from "react";

export function useMarketplaceUiState() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeModal, setActiveModal] = useState("");
  const [activeProduct, setActiveProduct] = useState(null);
  const [authMode, setAuthMode] = useState("register");
  const [authRole, setAuthRole] = useState("buyer");
  const [screen, setScreen] = useState("home");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [workspace, setWorkspace] = useState({});
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2900);
    return () => clearTimeout(timer);
  }, [toast]);

  return {
    searchOpen,
    setSearchOpen,
    activeModal,
    setActiveModal,
    activeProduct,
    setActiveProduct,
    authMode,
    setAuthMode,
    authRole,
    setAuthRole,
    screen,
    setScreen,
    toast,
    setToast,
    busy,
    setBusy,
    workspace,
    setWorkspace,
    mobileMenu,
    setMobileMenu,
  };
}
