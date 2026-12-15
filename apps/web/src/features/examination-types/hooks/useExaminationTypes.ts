import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
	deleteExaminationTypeApi,
	getExaminationTypeOptionsApi,
	getExaminationTypesApi,
	saveExaminationTypeApi,
} from "../api/examination-types";

const key = ["examination-types"] as const;

export function useExaminationTypes(
	page: number,
	search: string,
	limit: number,
) {
	const { user } = useAuth();
	return useQuery({
		queryKey: [...key, user?.id, page, search, limit],
		queryFn: () => getExaminationTypesApi(page, search, limit),
		gcTime: 0,
	});
}

export function useExaminationTypeOptions(enabled = true) {
	const { user } = useAuth();
	return useQuery({
		queryKey: [...key, user?.id, "options"],
		queryFn: getExaminationTypeOptionsApi,
		enabled,
		staleTime: 60_000,
		gcTime: 0,
	});
}

export function useSaveExaminationType() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: saveExaminationTypeApi,
		onSuccess: (_, { id }) => {
			if (id) {
				for (const name of [
					"examinations",
					"examination-tasks",
					"examination-scores",
					"examinations-lookup",
				]) {
					void client.invalidateQueries({ queryKey: [name] });
				}
			}
			return client.invalidateQueries({ queryKey: key });
		},
	});
}

export function useDeleteExaminationType() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: deleteExaminationTypeApi,
		onSuccess: () => client.invalidateQueries({ queryKey: key }),
	});
}
