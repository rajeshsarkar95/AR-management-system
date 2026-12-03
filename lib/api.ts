const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "https://edumanagebackend-1.onrender.com";

export const API_BASE_URL = `${configuredApiUrl
  .replace(/\/+$/, "")
  .replace(/\/api(?:\/v1)?$/i, "")}/api/v1`;

const TOKEN_KEYS = ["token", "accessToken", "authToken"];
const OBJECT_KEYS = ["user", "auth"];

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

function cleanToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim().replace(/^"|"$/g, "").replace(/^Bearer\s+/i, "");
  return token && token !== "null" && token !== "undefined" ? token : null;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;

  for (const storage of [window.localStorage, window.sessionStorage]) {
    for (const key of TOKEN_KEYS) {
      const token = cleanToken(storage.getItem(key));
      if (token) return token;
    }

    for (const key of OBJECT_KEYS) {
      const saved = storage.getItem(key);
      if (!saved) continue;
      try {
        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null) {
          const value = parsed as { token?: unknown; accessToken?: unknown };
          const token = cleanToken(value.token ?? value.accessToken);
          if (token) return token;
        }
      } catch {
        continue;
      }
    }
  }

  return null;
}

export function getStoredRole(): string | null {
  if (typeof window === "undefined") return null;

  // This is a UI hint only; the API remains responsible for authorization.
  for (const storage of [window.localStorage, window.sessionStorage]) {
    const accountRole = storage.getItem("accountRole")?.trim();
    if (accountRole) return accountRole.toLowerCase();

    for (const key of OBJECT_KEYS) {
      const saved = storage.getItem(key);
      if (!saved) continue;
      try {
        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed !== "object" || parsed === null) continue;
        const record = parsed as { role?: unknown; user?: { role?: unknown } };
        const role = record.role ?? record.user?.role;
        if (typeof role === "string" && role.trim()) return role.trim().toLowerCase();
      } catch {
        continue;
      }
    }

    for (const key of TOKEN_KEYS) {
      const token = cleanToken(storage.getItem(key));
      const payload = token?.split(".")[1];
      if (!payload) continue;
      try {
        const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = window.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
        const claims: unknown = JSON.parse(decoded);
        if (typeof claims === "object" && claims !== null) {
          const role = (claims as { role?: unknown; user?: { role?: unknown } }).role
            ?? (claims as { user?: { role?: unknown } }).user?.role;
          if (typeof role === "string" && role.trim()) return role.trim().toLowerCase();
        }
      } catch {
        continue;
      }
    }
  }

  return null;
}

function responseMessage(body: unknown, status: number): string {
  if (typeof body === "object" && body !== null && "message" in body) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return `Request failed (${status})`;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Cannot reach the school server. Check your connection and API URL.", 0);
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      throw new ApiError("The server returned an invalid response.", response.status);
    }
  }
  if (!response.ok) {
    throw new ApiError(responseMessage(body, response.status), response.status);
  }
  return body as T;
}

export async function apiRequestBlob(path: string): Promise<Blob> {
  const headers = new Headers({ Accept: "application/octet-stream" });
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Cannot reach the school server. Check your connection and API URL.", 0);
  }
  if (!response.ok) {
    const text = await response.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        throw new ApiError("The server returned an invalid response.", response.status);
      }
    }
    throw new ApiError(responseMessage(body, response.status), response.status);
  }
  return response.blob();
}
