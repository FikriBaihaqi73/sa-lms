import { apiFetch } from "@/lib/api";
import type {
	CreateProfileChangeRequestInput,
	ProfileChangeRequestFilters,
	ProfileChangeRequestItem,
	ProfileChangeRequestListResult,
	StudentProfileOverview,
} from "../types";

interface ApiResponse<T> {
	data: T;
	meta?: ProfileChangeRequestListResult["meta"];
}

export async function getMyProfileChangeOverviewApi(): Promise<StudentProfileOverview> {
	const response = (await apiFetch(
		"/profile-change-requests/me",
	)) as ApiResponse<StudentProfileOverview>;
	return response.data;
}

export async function createProfileChangeRequestApi(
	input: CreateProfileChangeRequestInput,
): Promise<ProfileChangeRequestItem> {
	const response = (await apiFetch("/profile-change-requests", {
		method: "POST",
		body: JSON.stringify(input),
	})) as ApiResponse<ProfileChangeRequestItem>;
	return response.data;
}

export async function getAdminProfileChangeRequestsApi(
	params: ProfileChangeRequestFilters = {},
): Promise<ProfileChangeRequestListResult> {
	const query = new URLSearchParams({
		page: String(params.page ?? 1),
		limit: String(params.limit ?? 10),
	});
	if (params.status) query.set("status", params.status);
	if (params.search?.trim()) query.set("search", params.search.trim());

	const response = (await apiFetch(
		`/profile-change-requests?${query.toString()}`,
	)) as ApiResponse<ProfileChangeRequestItem[]>;
	return {
		data: response.data ?? [],
		meta: response.meta ?? {
			totalData: response.data?.length ?? 0,
			totalPages: 1,
			currentPage: params.page ?? 1,
			perPage: params.limit ?? 10,
		},
	};
}

export async function approveProfileChangeRequestApi(
	id: string,
	note?: string,
): Promise<ProfileChangeRequestItem> {
	const response = (await apiFetch(
		`/profile-change-requests/${encodeURIComponent(id)}/approve`,
		{
			method: "PATCH",
			body: JSON.stringify(note ? { note } : {}),
		},
	)) as ApiResponse<ProfileChangeRequestItem>;
	return response.data;
}

export async function rejectProfileChangeRequestApi(
	id: string,
	rejectionReason: string,
): Promise<ProfileChangeRequestItem> {
	const response = (await apiFetch(
		`/profile-change-requests/${encodeURIComponent(id)}/reject`,
		{
			method: "PATCH",
			body: JSON.stringify({ rejectionReason }),
		},
	)) as ApiResponse<ProfileChangeRequestItem>;
	return response.data;
}
