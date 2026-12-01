const configuredApiBase = import.meta.env.VITE_API_BASE?.trim();
export const API_BASE = configuredApiBase?.replace(/\/+$/, "") || "/api";

export async function apiRequest(route, options = {}, token = "") {
  const response = await fetch(`${API_BASE}${route}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}
