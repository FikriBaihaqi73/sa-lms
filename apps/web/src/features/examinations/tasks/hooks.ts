import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EXAMINATIONS_QUERY_KEY } from "../hooks/useExaminations";
import {
	createExaminationTaskApi,
	deleteExaminationTaskApi,
	getExaminationDetailApi,
	getExaminationTaskApi,
	getExaminationTaskAssignmentTypesApi,
	getExaminationTaskSubmissionDetailApi,
	getExaminationTaskSubmissionsApi,
	getExaminationTasksApi,
	gradeExaminationTaskSubmissionApi,
	toggleExaminationTaskPublishApi,
	updateExaminationTaskApi,
	uploadExaminationTaskFileApi,
} from "./api";
import type {
	ExaminationTaskFilters,
	ExaminationTaskInput,
	ExaminationTaskSubmissionFilters,
	GradeExaminationTaskSubmissionInput,
} from "./types";

export const examinationTasksQueryKey = (examinationId: string) =>
	["examination-tasks", examinationId] as const;

export function useExaminationDetail(examinationId: string) {
	return useQuery({
		queryKey: [...EXAMINATIONS_QUERY_KEY, "detail", examinationId],
		queryFn: () => getExaminationDetailApi(examinationId),
		enabled: Boolean(examinationId),
	});
}

export function useExaminationTasks(
	examinationId: string,
	params: ExaminationTaskFilters,
) {
	return useQuery({
		queryKey: [...examinationTasksQueryKey(examinationId), params],
		queryFn: () => getExaminationTasksApi(examinationId, params),
		placeholderData: (previous) => previous,
		enabled: Boolean(examinationId),
	});
}

export function useExaminationTask(examinationId: string, taskId: string) {
	return useQuery({
		queryKey: [...examinationTasksQueryKey(examinationId), "detail", taskId],
		queryFn: () => getExaminationTaskApi(examinationId, taskId),
		enabled: Boolean(examinationId && taskId),
	});
}

export function useExaminationTaskAssignmentTypes() {
	return useQuery({
		queryKey: ["assignment-types", "examination-task-options"],
		queryFn: getExaminationTaskAssignmentTypesApi,
		staleTime: 5 * 60 * 1000,
	});
}

export function useCreateExaminationTask(examinationId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ExaminationTaskInput) =>
			createExaminationTaskApi(examinationId, input),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: examinationTasksQueryKey(examinationId),
			});
			void queryClient.invalidateQueries({ queryKey: EXAMINATIONS_QUERY_KEY });
		},
	});
}

export function useUpdateExaminationTask(examinationId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			taskId,
			input,
		}: {
			taskId: string;
			input: Partial<ExaminationTaskInput>;
		}) => updateExaminationTaskApi(examinationId, taskId, input),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: examinationTasksQueryKey(examinationId),
			});
			void queryClient.invalidateQueries({ queryKey: EXAMINATIONS_QUERY_KEY });
		},
	});
}

export function useToggleExaminationTaskPublish(examinationId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			taskId,
			isPublished,
		}: {
			taskId: string;
			isPublished: boolean;
		}) => toggleExaminationTaskPublishApi(examinationId, taskId, isPublished),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: examinationTasksQueryKey(examinationId),
			});
		},
	});
}

export function useDeleteExaminationTask(examinationId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (taskId: string) =>
			deleteExaminationTaskApi(examinationId, taskId),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: examinationTasksQueryKey(examinationId),
			});
			void queryClient.invalidateQueries({ queryKey: EXAMINATIONS_QUERY_KEY });
		},
	});
}

export function useUploadExaminationTaskFile() {
	return useMutation({
		mutationFn: (file: File) => uploadExaminationTaskFileApi(file),
	});
}

export function useExaminationTaskSubmissions(
	examinationId: string,
	taskId: string,
	params: ExaminationTaskSubmissionFilters,
) {
	return useQuery({
		queryKey: [
			...examinationTasksQueryKey(examinationId),
			"submissions",
			taskId,
			params,
		],
		queryFn: () => getExaminationTaskSubmissionsApi(examinationId, taskId, params),
		placeholderData: (previous) => previous,
		enabled: Boolean(examinationId && taskId),
	});
}

export function useExaminationTaskSubmissionDetail(
	examinationId: string,
	taskId: string,
	submissionId: string,
) {
	return useQuery({
		queryKey: [
			...examinationTasksQueryKey(examinationId),
			"submission-detail",
			taskId,
			submissionId,
		],
		queryFn: () =>
			getExaminationTaskSubmissionDetailApi(examinationId, taskId, submissionId),
		enabled: Boolean(examinationId && taskId && submissionId),
	});
}

export function useGradeExaminationTaskSubmission(
	examinationId: string,
	taskId: string,
) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			submissionId,
			input,
		}: {
			submissionId: string;
			input: GradeExaminationTaskSubmissionInput;
		}) =>
			gradeExaminationTaskSubmissionApi(
				examinationId,
				taskId,
				submissionId,
				input,
			),
		onSuccess: () => {
			void queryClient.invalidateQueries({
				queryKey: [...examinationTasksQueryKey(examinationId), "submissions", taskId],
			});
			void queryClient.invalidateQueries({
				queryKey: [
					...examinationTasksQueryKey(examinationId),
					"submission-detail",
					taskId,
				],
			});
			void queryClient.invalidateQueries({ queryKey: ["student-grades"] });
			void queryClient.invalidateQueries({ queryKey: ["examination-scores"] });
		},
	});
}
