import { getUsersApi } from "@/features/users/api/users";
import { apiFetch } from "@/lib/api";
import type {
	CreateNotificationInput,
	NotificationFilters,
	NotificationItem,
	NotificationListResult,
	NotificationRecipientOption,
	NotificationStats,
	UpdateNotificationInput,
} from "../types";

interface ApiResponse<T> {
	data: T;
}

export async function getNotificationsApi(
	params: NotificationFilters = {},
): Promise<NotificationListResult> {
	const query = new URLSearchParams({
		page: String(params.page ?? 1),
		limit: String(params.limit ?? 10),
	});
	if (params.search?.trim()) query.set("search", params.search.trim());
	if (params.isRead !== undefined) query.set("isRead", String(params.isRead));
	if (params.userId) query.set("userId", params.userId);

	const response = (await apiFetch(
		`/notifications?${query.toString()}`,
	)) as ApiResponse<NotificationListResult>;
	return response.data;
}

export async function getNotificationStatsApi(): Promise<NotificationStats> {
	const response = (await apiFetch(
		"/notifications/stats",
	)) as ApiResponse<NotificationStats>;
	return response.data;
}

export async function createNotificationApi(
	input: CreateNotificationInput,
): Promise<NotificationItem> {
	const response = (await apiFetch("/notifications", {
		method: "POST",
		body: JSON.stringify(input),
	})) as ApiResponse<NotificationItem>;
	return response.data;
}

export async function createBulkNotificationsApi(params: {
	userIds: string[];
	title: string;
	message?: string;
	isRead?: boolean;
}): Promise<NotificationItem[]> {
	return Promise.all(
		params.userIds.map((userId) =>
			createNotificationApi({
				userId,
				title: params.title,
				...(params.message ? { message: params.message } : {}),
				...(params.isRead !== undefined ? { isRead: params.isRead } : {}),
			}),
		),
	);
}

export async function updateNotificationApi(
	id: string,
	input: UpdateNotificationInput,
): Promise<NotificationItem> {
	const response = (await apiFetch(`/notifications/${encodeURIComponent(id)}`, {
		method: "PATCH",
		body: JSON.stringify(input),
	})) as ApiResponse<NotificationItem>;
	return response.data;
}

export async function markAllNotificationsAsReadApi(
	userId?: string,
): Promise<{ updatedCount: number }> {
	const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
	const response = (await apiFetch(`/notifications/mark-all-read${query}`, {
		method: "PATCH",
	})) as ApiResponse<{ updatedCount: number }>;
	return response.data;
}

export async function deleteNotificationApi(id: string): Promise<void> {
	await apiFetch(`/notifications/${encodeURIComponent(id)}`, {
		method: "DELETE",
	});
}

export async function getNotificationRecipientsApi(): Promise<
	NotificationRecipientOption[]
> {
	const result = await getUsersApi({ page: 1, limit: 100, status: "active" });
	return (result.data ?? []).map((user) => {
		const primaryProfile = user.profile?.[0];
		const fullName = primaryProfile?.fullName?.trim();
		const roleName = primaryProfile?.role?.name;
		return {
			id: user.id,
			email: user.email,
			roleName,
			label: fullName ? `${fullName} (${user.email})` : user.email,
		};
	});
}
