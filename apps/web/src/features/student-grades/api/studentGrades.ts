import { getClassStudentsApi } from "@/features/class-student/api/class-students";
import { getClassSubjectsApi } from "@/features/class-subject/api/classSubjects";
import { apiFetch } from "@/lib/api";
import type {
	AutoCalculateStudentGradeInput,
	AutoCalculateStudentGradeResult,
	StudentGradeClassSubjectOption,
	StudentGradeFilters,
	StudentGradeInput,
	StudentGradeListResult,
	StudentGradeStats,
	StudentGradeStudentOption,
} from "../types";

interface ApiResponse<T> {
	data: T;
	meta?: StudentGradeListResult["meta"];
}
export async function getStudentGradesApi(
	params: StudentGradeFilters = {},
): Promise<StudentGradeListResult> {
	const query = new URLSearchParams({
		page: String(params.page ?? 1),
		limit: String(params.limit ?? 10),
	});
	if (params.search?.trim()) query.set("search", params.search.trim());
	if (params.classSubjectId) query.set("classSubjectId", params.classSubjectId);
	if (params.academicYearId) query.set("academicYearId", params.academicYearId);
	if (params.studentId) query.set("studentId", params.studentId);
	const response = (await apiFetch(
		`/student-grades?${query.toString()}`,
	)) as ApiResponse<StudentGradeListResult | StudentGradeListResult["data"]>;
	if (Array.isArray(response.data)) {
		return {
			data: response.data,
			meta: response.meta ?? {
				totalData: response.data.length,
				totalPages: response.data.length > 0 ? 1 : 0,
				currentPage: params.page ?? 1,
				perPage: params.limit ?? 10,
			},
		};
	}
	return response.data;
}
export async function getStudentGradeStatsApi(): Promise<StudentGradeStats> {
	const response = (await apiFetch(
		"/student-grades/stats",
	)) as ApiResponse<StudentGradeStats>;
	return response.data;
}
export async function getAllStudentGradeClassSubjectsApi(): Promise<
	StudentGradeClassSubjectOption[]
> {
	const options: StudentGradeClassSubjectOption[] = [];
	let page = 1;
	while (true) {
		const response = await getClassSubjectsApi({ page, limit: 100 });
		options.push(
			...response.data.map((item) => ({
				id: item.id,
				classId: item.class_id,
				academicYearId: item.academic_year_id,
				label: `${item.subject?.name ?? "-"} - ${item.class?.name ?? "-"} (${item.academic_year?.academic_year ?? "-"})`,
			})),
		);
		if (page >= response.meta.totalPages) break;
		page += 1;
	}
	return options;
}
export async function getAllStudentGradeStudentsApi(
	classId: string,
): Promise<StudentGradeStudentOption[]> {
	const options: StudentGradeStudentOption[] = [];
	let page = 1;
	while (true) {
		const response = await getClassStudentsApi({ page, limit: 100, classId });
		options.push(
			...response.data.flatMap((item) =>
				item.student
					? [
							{
								id: item.student.id,
								label: `${item.student.profile?.fullName ?? "-"} (${item.student.studentNumber})`,
							},
						]
					: [],
			),
		);
		if (page >= response.meta.totalPages) break;
		page += 1;
	}
	return options;
}
export async function createStudentGradeApi(input: StudentGradeInput) {
	const response = (await apiFetch("/student-grades", {
		method: "POST",
		body: JSON.stringify(input),
	})) as ApiResponse<unknown>;
	return response.data;
}
export async function updateStudentGradeApi(
	id: string,
	input: Partial<
		Omit<StudentGradeInput, "studentId" | "classSubjectId" | "academicYearId">
	>,
) {
	const response = (await apiFetch(
		`/student-grades/${encodeURIComponent(id)}`,
		{ method: "PATCH", body: JSON.stringify(input) },
	)) as ApiResponse<unknown>;
	return response.data;
}
export async function deleteStudentGradeApi(id: string) {
	await apiFetch(`/student-grades/${encodeURIComponent(id)}`, {
		method: "DELETE",
	});
	return { id };
}
export async function autoCalculateStudentGradesApi(
	input: AutoCalculateStudentGradeInput,
): Promise<AutoCalculateStudentGradeResult> {
	const response = (await apiFetch("/student-grades/auto-calculate", {
		method: "POST",
		body: JSON.stringify(input),
	})) as ApiResponse<AutoCalculateStudentGradeResult>;
	return response.data;
}
