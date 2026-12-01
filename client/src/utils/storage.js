export function readStoredValue(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveStoredValue(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function readStoredToken() {
  const storedToken = localStorage.getItem("morrow-token");
  if (!storedToken) return "";

  try {
    const parsedToken = JSON.parse(storedToken);
    if (typeof parsedToken === "string") {
      localStorage.setItem("morrow-token", parsedToken);
      return parsedToken;
    }
  } catch {
    // Raw JWT values are not JSON; keep them as stored.
  }

  return storedToken;
}

export function saveStoredToken(token) {
  if (typeof token === "string" && token) {
    localStorage.setItem("morrow-token", token);
  } else {
    localStorage.removeItem("morrow-token");
  }
}

export function clearStoredSession() {
  localStorage.removeItem("morrow-token");
  localStorage.removeItem("morrow-user");
}
