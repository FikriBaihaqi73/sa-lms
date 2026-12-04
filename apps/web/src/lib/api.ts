/**
 * Centralized API configuration to ensure base URLs are never hardcoded.
 */

const API_URL =
	import.meta.env.VITE_API_URL ||
	(import.meta.env.DEV ? "http://localhost:5000" : "");

export const config = {
	apiUrl: API_URL,
};

/**
 * Satu field error dari response validasi backend.
 * Format backend (nestez-zod): errors: [{ path: ["academic_year"], message: "..." }].
 */
export interface ApiFieldError {
	field: string;
	message: string;
}

/**
 * Error HTTP yang dibuang oleh apiFetch. Membawa pesan utama sekaligus
 * daftar error per-field, sehingga form dapat menampilkan pesan validasi
 * backend tepat di bawah field yang bersangkutan.
 */
export class ApiError extends Error {
	readonly status: number;
	readonly fieldErrors: ApiFieldError[];

	constructor(
		message: string,
		options: { status: number; fieldErrors?: ApiFieldError[] },
	) {
		super(message);
		this.name = "ApiError";
		this.status = options.status;
		this.fieldErrors = options.fieldErrors ?? [];
	}
}

/**
 * Bangun ApiError dari body error backend.
 * Mendukung dua bentuk response:
 * - Validasi zod: { message: "Validation failed", errors: [{ path, message }] }.
 * - Umum: { message: string | string[] } tanpa array `errors`.
 */
function parseApiError(status: number, body: unknown): ApiError {
	const fallback = `Permintaan ke server gagal (status ${status}).`;
	if (!body || typeof body !== "object") {
		return new ApiError(fallback, { status });
	}

	const record = body as { message?: unknown; errors?: unknown };

	let message = fallback;
	if (typeof record.message === "string" && record.message.length > 0) {
		message = record.message;
	} else if (Array.isArray(record.message)) {
		const joined = record.message
			.filter((item): item is string => typeof item === "string")
			.join(", ");
		if (joined.length > 0) message = joined;
	}

	const fieldErrors: ApiFieldError[] = [];
	if (Array.isArray(record.errors)) {
		for (const issue of record.errors) {
			if (!issue || typeof issue !== "object") continue;
			const { path, message: detail } = issue as {
				path?: unknown;
				message?: unknown;
			};
			if (typeof detail !== "string" || detail.length === 0) continue;
			let field = "";
			if (Array.isArray(path)) {
				field = path.map((segment) => String(segment)).join(".");
			} else if (typeof path === "string") {
				field = path;
			}
			fieldErrors.push({ field, message: detail });
		}
	}

	return new ApiError(message, { status, fieldErrors });
}

let refreshPromise: Promise<string | null> | null = null;

function isAuthBypassEndpoint(endpoint: string): boolean {
	return (
		endpoint.includes("/auth/login") ||
		endpoint.includes("/auth/register") ||
		endpoint.includes("/auth/refresh")
	);
}

function clearAuthAndNotify(endpoint: string): void {
	if (typeof window === "undefined") return;
	localStorage.removeItem("access_token");
	localStorage.removeItem("token");
	localStorage.removeItem("refresh_token");
	window.dispatchEvent(
		new CustomEvent("auth:unauthorized", {
			detail: { endpoint, status: 401 },
		}),
	);
}

async function performTokenRefresh(): Promise<string | null> {
	if (typeof window === "undefined") return null;
	const refreshToken = localStorage.getItem("refresh_token");
	if (!refreshToken) return null;

	try {
		const res = await fetch(`${config.apiUrl}/auth/refresh`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ refreshToken }),
		});
		if (!res.ok) return null;

		const json = (await res.json().catch(() => null)) as {
			data?: { accessToken?: unknown; refreshToken?: unknown };
		} | null;

		const nextAccessToken =
			typeof json?.data?.accessToken === "string"
				? json.data.accessToken
				: null;
		if (!nextAccessToken) return null;

		localStorage.setItem("access_token", nextAccessToken);
		localStorage.setItem("token", nextAccessToken);

		if (typeof json?.data?.refreshToken === "string") {
			localStorage.setItem("refresh_token", json.data.refreshToken);
		}
		return nextAccessToken;
	} catch {
		return null;
	}
}

async function refreshAccessToken(): Promise<string | null> {
	if (!refreshPromise) {
		refreshPromise = performTokenRefresh().finally(() => {
			refreshPromise = null;
		});
	}
	return refreshPromise;
}

/**
 * Standard fetch wrapper that prepends the base API URL and attaches Authorization header.
 * Automatically performs a single-flight silent token refresh on 401 Unauthorized.
 */
export async function apiFetch(
	endpoint: string,
	options: RequestInit = {},
	hasRetried = false,
) {
	if (!config.apiUrl) {
		throw new Error("VITE_API_URL belum dikonfigurasi.");
	}
	const url = `${config.apiUrl}${endpoint}`;

	const token =
		typeof window !== "undefined"
			? localStorage.getItem("access_token") || localStorage.getItem("token")
			: null;

	const isFormData =
		typeof FormData !== "undefined" && options.body instanceof FormData;
	const headers: Record<string, string> = {
		...(isFormData ? {} : { "Content-Type": "application/json" }),
		...(token ? { Authorization: `Bearer ${token}` } : {}),
		...(options.headers as Record<string, string>),
	};

	const response = await fetch(url, { ...options, headers });

	if (!response.ok) {
		if (
			response.status === 401 &&
			!isAuthBypassEndpoint(endpoint) &&
			!hasRetried &&
			typeof window !== "undefined"
		) {
			const nextToken = await refreshAccessToken();
			if (nextToken) {
				return apiFetch(endpoint, options, true);
			}
			clearAuthAndNotify(endpoint);
		} else if (
			response.status === 401 &&
			(hasRetried || endpoint.includes("/auth/refresh"))
		) {
			clearAuthAndNotify(endpoint);
		}
		const body: unknown = await response.json().catch(() => null);
		throw parseApiError(response.status, body);
	}

	return response.json();
}
