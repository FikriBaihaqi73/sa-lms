import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createBulkNotificationsApi,
	deleteNotificationApi,
	getNotificationRecipientsApi,
	getNotificationStatsApi,
	getNotificationsApi,
	markAllNotificationsAsReadApi,
	updateNotificationApi,
} from "../api/notifications";
import type { NotificationFilters, UpdateNotificationInput } from "../types";

export const NOTIFICATIONS_QUERY_KEY = ["notifications"] as const;

export function useNotifications(params: NotificationFilters = {}) {
	return useQuery({
		queryKey: [...NOTIFICATIONS_QUERY_KEY, params],
		queryFn: () => getNotificationsApi(params),
		placeholderData: (previous) => previous,
	});
}

export function useNotificationStats(enabled = true) {
	return useQuery({
		queryKey: [...NOTIFICATIONS_QUERY_KEY, "stats"],
		queryFn: getNotificationStatsApi,
		enabled,
	});
}

export function useNotificationRecipients(enabled = true) {
	return useQuery({
		queryKey: [...NOTIFICATIONS_QUERY_KEY, "recipients"],
		queryFn: getNotificationRecipientsApi,
		enabled,
	});
}

function invalidateNotifications(
	queryClient: ReturnType<typeof useQueryClient>,
) {
	void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
}

export function useCreateNotifications() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: createBulkNotificationsApi,
		onSuccess: () => invalidateNotifications(queryClient),
	});
}

export function useUpdateNotification() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			id,
			input,
		}: {
			id: string;
			input: UpdateNotificationInput;
		}) => updateNotificationApi(id, input),
		onSuccess: () => invalidateNotifications(queryClient),
	});
}

export function useMarkAllNotificationsAsRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (userId?: string) => markAllNotificationsAsReadApi(userId),
		onSuccess: () => invalidateNotifications(queryClient),
	});
}

export function useDeleteNotification() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteNotificationApi(id),
		onSuccess: () => invalidateNotifications(queryClient),
	});
}
