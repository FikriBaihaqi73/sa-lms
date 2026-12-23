export interface NotificationUser {
	email: string;
	profile:
		| {
				fullName: string;
		  }
		| {
				fullName: string;
		  }[]
		| null;
}

export function getNotificationUserFullName(
	user?: NotificationUser | null,
): string | null {
	if (!user?.profile) return null;
	if (Array.isArray(user.profile)) {
		return user.profile[0]?.fullName?.trim() || null;
	}
	return user.profile.fullName?.trim() || null;
}

export interface NotificationItem {
	id: string;
	created_at: string;
	updated_at: string;
	deleted_at: string | null;
	user_id: string;
	title: string;
	message: string | null;
	is_read: boolean;
	read_at: string | null;
	users: NotificationUser | null;
}

export interface NotificationListMeta {
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface NotificationListResult {
	data: NotificationItem[];
	meta: NotificationListMeta;
}

export interface NotificationStats {
	total: number;
	unread: number;
	read: number;
}

export interface NotificationFilters {
	page?: number;
	limit?: number;
	search?: string;
	isRead?: boolean;
	userId?: string;
}

export interface CreateNotificationInput {
	userId: string;
	title: string;
	message?: string;
	isRead?: boolean;
}

export interface UpdateNotificationInput {
	title?: string;
	message?: string;
	isRead?: boolean;
	readAt?: string;
}

export interface NotificationRecipientOption {
	id: string;
	label: string;
	email: string;
	roleName?: string;
}
