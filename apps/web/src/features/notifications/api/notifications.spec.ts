import { describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import {
	createBulkNotificationsApi,
	getNotificationStatsApi,
	getNotificationsApi,
	updateNotificationApi,
} from "./notifications";

vi.mock("@/lib/api", () => ({
	apiFetch: vi.fn(),
}));

describe("notifications API", () => {
	it("serializes pagination, search, and isRead filters", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } },
		});

		await getNotificationsApi({
			page: 2,
			limit: 25,
			search: "ujian",
			isRead: false,
		});

		expect(apiFetch).toHaveBeenCalledWith(
			"/notifications?page=2&limit=25&search=ujian&isRead=false",
		);
	});

	it("fetches notification stats from /notifications/stats", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { total: 5, unread: 2, read: 3 },
		});

		const stats = await getNotificationStatsApi();
		expect(apiFetch).toHaveBeenCalledWith("/notifications/stats");
		expect(stats).toEqual({ total: 5, unread: 2, read: 3 });
	});

	it("creates bulk notifications for multiple recipients", async () => {
		vi.mocked(apiFetch).mockResolvedValue({ data: { id: "notif-1" } });

		const result = await createBulkNotificationsApi({
			userIds: ["u-1", "u-2"],
			title: "Pengumuman",
			message: "Besok libur",
		});

		expect(apiFetch).toHaveBeenCalledTimes(2);
		expect(result).toHaveLength(2);
	});

	it("updates notification read status via PATCH", async () => {
		vi.mocked(apiFetch).mockResolvedValue({
			data: { id: "notif-1", is_read: true },
		});

		const updated = await updateNotificationApi("notif-1", { isRead: true });
		expect(apiFetch).toHaveBeenCalledWith("/notifications/notif-1", {
			method: "PATCH",
			body: JSON.stringify({ isRead: true }),
		});
		expect(updated.is_read).toBe(true);
	});
});
