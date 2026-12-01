import React from "react";
import { useEffect, useState } from "react";
import { API_BASE, apiRequest } from "../services/api.js";
import {
  clearStoredSession,
  readStoredToken,
  readStoredValue,
  saveStoredValue,
  saveStoredToken,
} from "../utils/storage.js";

export function useAccountController(ui) {
  const [user, setUser] = useState(() => readStoredValue("morrow-user", null));
  const [token, setToken] = useState(readStoredToken);

  useEffect(() => {
    if (!token) return;
    let active = true;

    async function restoreSession() {
      try {
        const response = await fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!active) return;
        if (response.status === 401) {
          clearStoredSession();
          setToken("");
          setUser(null);
          ui.setToast("Your session has expired. Please sign in again.");
          return;
        }
        if (!response.ok) {
          throw new Error("Could not verify your session. Please try again.");
        }

        const data = await response.json();
        if (!data.user) {
          throw new Error("Could not restore your account. Please try again.");
        }
        if (active) {
          setUser(data.user);
          saveStoredValue("morrow-user", data.user);
        }
      } catch (error) {
        if (active) {
          ui.setToast(
            error.message || "Could not verify your session. Please try again.",
          );
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [token, ui.setToast]);

  async function loadWorkspaceFor(actingUser, actingToken = token) {
    const fetchForUser = (route) => apiRequest(route, {}, actingToken);
    const routes =
      actingUser.role === "admin"
        ? [
            "/admin/overview",
            "/admin/users",
            "/admin/orders",
            "/products/mine",
            "/admin/coupons",
          ]
        : actingUser.role === "seller"
          ? ["/products/mine", "/orders"]
          : ["/orders"];
    const data = await Promise.all(routes.map(fetchForUser));
    ui.setWorkspace(
      actingUser.role === "admin"
        ? {
            overview: data[0],
            users: data[1],
            orders: data[2],
            products: data[3],
            coupons: data[4],
          }
        : actingUser.role === "seller"
          ? { products: data[0], orders: data[1] }
          : { orders: data[0] },
    );
  }

  function openAuth(mode = "register", role = "buyer") {
    ui.setAuthMode(mode);
    ui.setAuthRole(role);
    ui.setActiveModal("auth");
  }

  function signOut() {
    setUser(null);
    setToken("");
    ui.setScreen("home");
    ui.setWorkspace({});
    clearStoredSession();
    ui.setToast("You have signed out");
  }

  async function enterWorkspace() {
    if (!user) {
      openAuth("login");
      return;
    }
    ui.setScreen("workspace");
    try {
      await loadWorkspaceFor(user);
    } catch (error) {
      ui.setToast(error.message);
    }
  }

  async function submitAuth(event) {
    event.preventDefault();
    ui.setBusy(true);
    const payload = Object.fromEntries(
      new FormData(event.currentTarget).entries(),
    );
    try {
      const endpoint = ui.authMode === "login" ? "login" : "register";
      const authPayload =
        ui.authMode === "login"
          ? { email: payload.email, password: payload.password }
          : { ...payload, role: ui.authRole };
      const data = await apiRequest(
        `/auth/${endpoint}`,
        { method: "POST", body: JSON.stringify(authPayload) },
        token,
      );
      saveStoredToken(data.token);
      saveStoredValue("morrow-user", data.user);
      setToken(data.token);
      setUser(data.user);
      ui.setActiveModal("");
      ui.setToast(
        data.user.role === "seller"
          ? "Your seller account is ready for review"
          : "Welcome to Morrow",
      );
      if (data.user.role !== "buyer") {
        ui.setScreen("workspace");
        loadWorkspaceFor(data.user, data.token).catch((error) =>
          ui.setToast(error.message),
        );
      }
    } catch (error) {
      ui.setToast(error.message);
    } finally {
      ui.setBusy(false);
    }
  }

  return {
    user,
    token,
    setUser,
    setToken,
    loadWorkspaceFor,
    openAuth,
    signOut,
    enterWorkspace,
    submitAuth,
  };
}
