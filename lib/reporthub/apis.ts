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
    const { response, token } = await send(path, init, "application/json");
    const text = await response.text();
    const body = text ? parseJson(text) : null;
    if (!response.ok) {
        throw new ApiError(responseError(body, response.status, token), response.status);
    }
    if (text && body === null && text.trim() !== "null") {
        throw new ApiError("The server returned an invalid response. Check your API URL.", response.status);
    }
    return body;
}
export async function requestBlob(path: string, init: RequestInit = {}): Promise<Blob> {
    const { response, token } = await send(path, init, "text/csv");
    if (!response.ok) {
        const text = await response.text();
        const body = text ? parseJson(text) : null;
        throw new ApiError(responseError(body, response.status, token), response.status);
    }
    return response.blob();
}

async function send(
    path: string,
    init: RequestInit,
    accept: string
): Promise<{ response: Response; token: string | null }> {
    const headers = new Headers(init.headers);
    headers.set("Accept", accept);
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    try {
        const response = await fetch(`${BASE_URL}${path}`, {
            ...init,
            headers,
            cache: "no-store",
        });
        return { response, token };
    } catch {
        throw new ApiError("Cannot reach the server. Check your connection and API URL.", 0);
    }
}
function responseError(body: any, status: number, token: string | null): string {
    const serverMessage = body?.message ?? body?.error?.message ?? body?.error;
    const message = typeof serverMessage === "string"
        ? serverMessage
        : `Request failed (${status})`;
    if (status !== 401) return message;
    if (!token) return "No login token found. Please sign in.";
    return `${message.replace(/[.!?]+$/, "")}. Please sign in again.`;
}
export function unwrap(body: any, key: string): any {
    return body?.data?.[key] ?? body?.[key] ?? body?.data ?? body;
}
export function describeError(error: unknown): string {
    return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}