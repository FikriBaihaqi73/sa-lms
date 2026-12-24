import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	approveProfileChangeRequestApi,
	createProfileChangeRequestApi,
	getAdminProfileChangeRequestsApi,
	getMyProfileChangeOverviewApi,
	rejectProfileChangeRequestApi,
} from "../api/profile-change-requests";
import type {
	CreateProfileChangeRequestInput,
	ProfileChangeRequestFilters,
} from "../types";

export const PROFILE_CHANGE_REQUESTS_KEY = ["profile-change-requests"] as const;

export function useMyProfileChangeOverview(enabled = true) {
	return useQuery({
		queryKey: [...PROFILE_CHANGE_REQUESTS_KEY, "me"],
		queryFn: getMyProfileChangeOverviewApi,
		enabled,
	});
}

export function useCreateProfileChangeRequest() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateProfileChangeRequestInput) =>
			createProfileChangeRequestApi(input),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: PROFILE_CHANGE_REQUESTS_KEY,
			});
			void queryClient.invalidateQueries({ queryKey: ["profile"] });
		},
	});
}

export function useAdminProfileChangeRequests(
	params: ProfileChangeRequestFilters = {},
) {
	return useQuery({
		queryKey: [...PROFILE_CHANGE_REQUESTS_KEY, "admin", params],
		queryFn: () => getAdminProfileChangeRequestsApi(params),
		placeholderData: (prev) => prev,
	});
}

export function useApproveProfileChangeRequest() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, note }: { id: string; note?: string }) =>
			approveProfileChangeRequestApi(id, note),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: PROFILE_CHANGE_REQUESTS_KEY,
			});
		},
	});
}

export function useRejectProfileChangeRequest() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			id,
			rejectionReason,
		}: {
			id: string;
			rejectionReason: string;
		}) => rejectProfileChangeRequestApi(id, rejectionReason),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: PROFILE_CHANGE_REQUESTS_KEY,
			});
		},
	});
}
