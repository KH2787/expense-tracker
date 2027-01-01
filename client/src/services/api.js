const configuredBase = import.meta.env.VITE_API_URL;
// Empty explicitly configured URL supports same-origin hosting.
const API_BASE = (configuredBase ?? (import.meta.env.DEV ? "http://localhost:3000" : "")).replace(/\/+$/, "");
export function apiFetch(path, options = {}) {
  return fetch(`${API_BASE}${path}`, { ...options, credentials: "include" });
}

// A rejected session must never leave financial data visible.
export async function authenticatedFetch(url, options = {}) {
  let response;
  try { response = await apiFetch(url, options); }
  catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Unable to reach the server. Check your connection. If saving, refresh records before retrying to avoid duplicates.", { cause: error });
  }
  if (response.status === 401 && !options.signal?.aborted) {
    window.location.reload();
    throw new Error("Session expired. Please log in again.");
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return response;
}

