// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "./api";

describe("apiFetch silent refresh", () => {
	const originalFetch = globalThis.fetch;

	beforeEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
		localStorage.clear();
	});

	it("silently refreshes token on 401 and retries request without logging out", async () => {
		localStorage.setItem("access_token", "expired-token");
		localStorage.setItem("token", "expired-token");
		localStorage.setItem("refresh_token", "valid-refresh-token");

		const onUnauthorized = vi.fn();
		window.addEventListener("auth:unauthorized", onUnauthorized);

		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ message: "Unauthorized" }), {
					status: 401,
				}),
			)
			.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						data: {
							accessToken: "fresh-access-token",
							refreshToken: "fresh-refresh-token",
						},
					}),
					{ status: 200 },
				),
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }),
			);
		globalThis.fetch = fetchMock as unknown as typeof fetch;

		const result = await apiFetch("/examinations");

		expect(result).toEqual({ data: { ok: true } });
		expect(localStorage.getItem("access_token")).toBe("fresh-access-token");
		expect(localStorage.getItem("refresh_token")).toBe("fresh-refresh-token");
		expect(onUnauthorized).not.toHaveBeenCalled();
		expect(fetchMock).toHaveBeenCalledTimes(3);

		window.removeEventListener("auth:unauthorized", onUnauthorized);
	});

	it("deduplicates concurrent 401 responses into a single refresh call", async () => {
		localStorage.setItem("access_token", "expired-token");
		localStorage.setItem("refresh_token", "valid-refresh-token");

		let refreshCalls = 0;
		const fetchMock = vi.fn(
			async (input: RequestInfo | URL, init?: RequestInit) => {
				const url = String(input);
				if (url.endsWith("/auth/refresh")) {
					refreshCalls += 1;
					return new Response(
						JSON.stringify({
							data: {
								accessToken: "shared-fresh-token",
								refreshToken: "shared-fresh-refresh",
							},
						}),
						{ status: 200 },
					);
				}
				const authHeader = (init?.headers as Record<string, string> | undefined)
					?.Authorization;
				if (authHeader === "Bearer shared-fresh-token") {
					return new Response(JSON.stringify({ data: { url } }), {
						status: 200,
					});
				}
				return new Response(JSON.stringify({ message: "Unauthorized" }), {
					status: 401,
				});
			},
		);
		globalThis.fetch = fetchMock as unknown as typeof fetch;

		const [res1, res2] = await Promise.all([
			apiFetch("/classes"),
			apiFetch("/subjects"),
		]);

		expect(refreshCalls).toBe(1);
		expect(res1.data.url).toContain("/classes");
		expect(res2.data.url).toContain("/subjects");
	});

	it("clears tokens and dispatches auth:unauthorized when refresh fails", async () => {
		localStorage.setItem("access_token", "expired-token");
		localStorage.setItem("token", "expired-token");
		localStorage.setItem("refresh_token", "expired-refresh-token");

		const onUnauthorized = vi.fn();
		window.addEventListener("auth:unauthorized", onUnauthorized);

		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ message: "Unauthorized" }), {
					status: 401,
				}),
			)
			.mockResolvedValueOnce(
				new Response(JSON.stringify({ message: "Refresh expired" }), {
					status: 401,
				}),
			);
		globalThis.fetch = fetchMock as unknown as typeof fetch;

		await expect(apiFetch("/examinations")).rejects.toBeInstanceOf(ApiError);

		expect(localStorage.getItem("access_token")).toBeNull();
		expect(localStorage.getItem("token")).toBeNull();
		expect(localStorage.getItem("refresh_token")).toBeNull();
		expect(onUnauthorized).toHaveBeenCalledTimes(1);

		window.removeEventListener("auth:unauthorized", onUnauthorized);
	});

	it("does not trigger refresh loop when /auth/login returns 401", async () => {
		localStorage.setItem("refresh_token", "some-refresh-token");
		const onUnauthorized = vi.fn();
		window.addEventListener("auth:unauthorized", onUnauthorized);

		const fetchMock = vi.fn().mockResolvedValueOnce(
			new Response(JSON.stringify({ message: "Email atau kata sandi salah" }), {
				status: 401,
			}),
		);
		globalThis.fetch = fetchMock as unknown as typeof fetch;

		await expect(
			apiFetch("/auth/login", { method: "POST", body: "{}" }),
		).rejects.toBeInstanceOf(ApiError);

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(onUnauthorized).not.toHaveBeenCalled();

		window.removeEventListener("auth:unauthorized", onUnauthorized);
	});
});
