const API_ORIGIN =
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "https://edumanagebackend-1.onrender.com";
const ORIGIN = API_ORIGIN
    .replace(/\/+$/, "")
    .replace(/\/api(?:\/v1)?$/i, "");

const BASE_URL = `${ORIGIN}/api/v1`;

const TOKEN_KEYS = ["token", "accessToken", "authToken"];
const OBJECT_KEYS = ["user", "auth"];
export class ApiError extends Error {
    constructor(message: string, public status: number) {
        super(message);
        this.name = "ApiError";
    }
}
function parseJson(text: string): any {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
function clean(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const token = value
        .trim()
        .replace(/^"|"$/g, "")
        .replace(/^Bearer\s+/i, "");
    return token && token !== "null" && token !== "undefined" ? token : null;
}
function getToken(): string | null {
    if (typeof window === "undefined") return null;
    try {
        for (const store of [window.localStorage, window.sessionStorage]) {
            for (const key of TOKEN_KEYS){
                const token = clean(store.getItem(key));
                if (token) return token;
            }
            for (const key of OBJECT_KEYS){
                const saved = parseJson(store.getItem(key) ?? "");
                const token = clean(saved?.token ?? saved?.accessToken);
                if (token) return token;
            }
        }
    } catch{
    }
    return null;
}
export async function request(path: string, init: RequestInit = {}): Promise<any> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    let response: Response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            ...init,
            headers,
            cache: "no-store",
        });
    } catch {
        throw new ApiError("Cannot reach the server. Check your connection and API URL.", 0);
    }
    const text = await response.text();
    const body = text ? parseJson(text) : null;
    if (!response.ok) {
        const serverMessage = body?.message ?? body?.error?.message ?? body?.error;
        let message =
            typeof serverMessage === "string"
                ? serverMessage
                : `Request failed (${response.status})`;

        if (response.status === 401) {
            message = token
                ? `Not authorized: ${message}. Please sign in again.`
                : "No login token found. Please sign in.";
        }
        throw new ApiError(message, response.status);
    }
    if (text && body === null && text.trim() !== "null") {
        throw new ApiError("The server returned an invalid response. Check your API URL.", response.status);
    }
    return body;
}
export function unwrap(body: any, key: string): any {
    return body?.data?.[key] ?? body?.[key] ?? body?.data ?? body;
}
export function describeError(error: unknown): string {
    return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}