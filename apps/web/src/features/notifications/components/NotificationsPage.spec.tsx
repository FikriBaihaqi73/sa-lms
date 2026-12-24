// @vitest-environment jsdom
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationsPage } from "./NotificationsPage";

const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();

vi.mock("../hooks/useNotifications", () => ({
	useNotifications: () => ({
		data: {
			data: [
				{
					id: "notif-1",
					created_at: "2026-12-23T02:00:00.000Z",
					updated_at: "2026-12-23T02:00:00.000Z",
					deleted_at: null,
					user_id: "11111111-1111-4111-8111-111111111111",
					title: "Jadwal UTS Terbit",
					message: "Silakan cek jadwal UTS minggu depan.",
					is_read: false,
					read_at: null,
					users: {
						email: "siswa@nexora.com",
						profile: { fullName: "Budi Santoso" },
					},
				},
			],
			meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
		},
		isPending: false,
		isError: false,
		error: null,
		refetch: vi.fn(),
	}),
	useNotificationStats: () => ({
		data: { total: 3, unread: 2, read: 1 },
		isPending: false,
	}),
	useNotificationRecipients: () => ({
		data: [
			{
				id: "11111111-1111-4111-8111-111111111111",
				email: "siswa@nexora.com",
				label: "Budi Santoso (siswa@nexora.com)",
				roleName: "student",
			},
		],
		isPending: false,
	}),
	useCreateNotifications: () => ({
		mutateAsync: mockCreate,
		isPending: false,
	}),
	useMarkAllNotificationsAsRead: () => ({
		mutateAsync: vi.fn().mockResolvedValue({ updatedCount: 2 }),
		isPending: false,
	}),
	useUpdateNotification: () => ({
		mutateAsync: mockUpdate,
		isPending: false,
	}),
	useDeleteNotification: () => ({
		mutateAsync: mockDelete,
		isPending: false,
	}),
}));

describe("NotificationsPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockCreate.mockResolvedValue([{ id: "notif-new" }]);
		mockUpdate.mockResolvedValue({
			id: "notif-1",
			is_read: true,
		});
		mockDelete.mockResolvedValue(undefined);
	});

	afterEach(() => {
		cleanup();
	});

	it("renders stats cards, notification list, and supports toggling read status and sending notifications", async () => {
		render(<NotificationsPage />);

		expect(screen.getByRole("heading", { name: "Notifikasi" })).toBeTruthy();
		expect(screen.getByText("3")).toBeTruthy();
		expect(screen.getByText("2")).toBeTruthy();
		expect(screen.getByText("1")).toBeTruthy();

		expect(screen.getByText("Jadwal UTS Terbit")).toBeTruthy();
		expect(screen.getByText("Budi Santoso")).toBeTruthy();
		expect(
			screen.getByRole("button", { name: /Tandai Semua Dibaca/i }),
		).toBeTruthy();

		// Toggle read status
		fireEvent.click(screen.getByRole("button", { name: "Tandai Dibaca" }));
		await waitFor(() => {
			expect(mockUpdate).toHaveBeenCalledWith({
				id: "notif-1",
				input: { isRead: true },
			});
		});

		// Open create notification dialog & send
		fireEvent.click(screen.getByRole("button", { name: /Kirim Notifikasi/i }));
		expect(screen.getByText("Kirim Notifikasi Baru")).toBeTruthy();

		fireEvent.click(screen.getByLabelText(/Budi Santoso/i));
		fireEvent.change(screen.getByLabelText("Judul Notifikasi"), {
			target: { value: "Tugas Baru" },
		});
		const dialog = screen.getByRole("dialog");
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Kirim Notifikasi" }),
		);

		await waitFor(() => {
			expect(mockCreate).toHaveBeenCalledWith(
				expect.objectContaining({
					userIds: ["11111111-1111-4111-8111-111111111111"],
					title: "Tugas Baru",
				}),
			);
		});
	});
});
