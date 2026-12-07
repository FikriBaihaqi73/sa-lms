import {
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	autoCalculateStudentGradesApi,
	createStudentGradeApi,
	deleteStudentGradeApi,
	getAllStudentGradeClassSubjectsApi,
	getAllStudentGradeStudentsApi,
	getStudentGradeStatsApi,
	getStudentGradesApi,
	updateStudentGradeApi,
} from "../api/studentGrades";
import type {
	AutoCalculateStudentGradeInput,
	StudentGradeFilters,
	StudentGradeInput,
} from "../types";
export const STUDENT_GRADES_QUERY_KEY = ["student-grades"] as const;
export function useStudentGrades(params: StudentGradeFilters) {
	return useQuery({
		queryKey: [...STUDENT_GRADES_QUERY_KEY, params],
		queryFn: () => getStudentGradesApi(params),
		placeholderData: (previous) => previous,
	});
}
export function useStudentGradeStats() {
	return useQuery({
		queryKey: [...STUDENT_GRADES_QUERY_KEY, "stats"],
		queryFn: getStudentGradeStatsApi,
	});
}
export function useStudentGradeClassSubjects() {
	return useQuery({
		queryKey: [...STUDENT_GRADES_QUERY_KEY, "class-subject-options"],
		queryFn: getAllStudentGradeClassSubjectsApi,
	});
}
export function useStudentGradeStudents(
	classId: string | undefined,
	enabled = true,
) {
	return useQuery({
		queryKey: [...STUDENT_GRADES_QUERY_KEY, "class-student-options", classId],
		queryFn: () => getAllStudentGradeStudentsApi(classId as string),
		enabled: Boolean(classId) && enabled,
	});
}
export function useMultiClassGradeStudents(classIds: string[], enabled = true) {
	const uniqueIds = Array.from(new Set(classIds.filter(Boolean)));
	const queries = useQueries({
		queries: uniqueIds.map((classId) => ({
			queryKey: [...STUDENT_GRADES_QUERY_KEY, "class-student-options", classId],
			queryFn: () => getAllStudentGradeStudentsApi(classId),
			enabled,
		})),
	});

	const isPending = queries.some((q) => q.isPending);
	const studentMap = new Map<string, { id: string; label: string }>();
	for (const q of queries) {
		for (const item of q.data ?? []) {
			if (!studentMap.has(item.id)) {
				studentMap.set(item.id, item);
			}
		}
	}

	return {
		data: Array.from(studentMap.values()),
		isPending,
	};
}
function invalidate(queryClient: ReturnType<typeof useQueryClient>) {
	void queryClient.invalidateQueries({ queryKey: STUDENT_GRADES_QUERY_KEY });
	void queryClient.invalidateQueries({
		queryKey: [...STUDENT_GRADES_QUERY_KEY, "stats"],
	});
}
export function useCreateStudentGrade() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: StudentGradeInput) => createStudentGradeApi(input),
		onSuccess: () => invalidate(queryClient),
	});
}
export function useUpdateStudentGrade() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({
			id,
			input,
		}: {
			id: string;
			input: Partial<StudentGradeInput>;
		}) => updateStudentGradeApi(id, input),
		onSuccess: () => invalidate(queryClient),
	});
}
export function useDeleteStudentGrade() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteStudentGradeApi(id),
		onSuccess: () => invalidate(queryClient),
	});
}
export function useAutoCalculateStudentGrades() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: AutoCalculateStudentGradeInput) =>
			autoCalculateStudentGradesApi(input),
		onSuccess: (result) => {
			if (!result.dryRun) {
				invalidate(queryClient);
			}
		},
	});
}
