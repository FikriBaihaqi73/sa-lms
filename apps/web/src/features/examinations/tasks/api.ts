import { ApiError, apiFetch, config } from "@/lib/api";
import type { Examination } from "../types";
import type {
	ExaminationTask,
	ExaminationTaskFile,
	ExaminationTaskFilters,
	ExaminationTaskInput,
	ExaminationTaskListResult,
	ExaminationTaskSubmissionDetail,
	ExaminationTaskSubmissionFilters,
	ExaminationTaskSubmissionListResult,
	GradeExaminationTaskSubmissionInput,
} from "./types";

interface ApiResponse<T> {
	data: T;
}

interface AssignmentTypeOption {
	id: string;
	name: string;
}

function responseArray<T>(payload: unknown): T[] {
	let current = payload;
	while (current && typeof current === "object") {
		if (Array.isArray(current)) return current as T[];
		if (!("data" in current)) return [];
		current = (current as { data: unknown }).data;
	}
	return [];
}

function responseTotalPages(payload: unknown): number | undefined {
	if (!payload || typeof payload !== "object") return undefined;
	const record = payload as {
		meta?: { totalPages?: number };
		data?: { meta?: { totalPages?: number } };
	};
	return record.meta?.totalPages ?? record.data?.meta?.totalPages;
}

export async function getExaminationDetailApi(
	examinationId: string,
): Promise<Examination> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}`,
	)) as ApiResponse<Examination>;
	return response.data;
}

export async function getExaminationTasksApi(
	examinationId: string,
	params: ExaminationTaskFilters = {},
): Promise<ExaminationTaskListResult> {
	const query = new URLSearchParams({
		page: String(params.page ?? 1),
		limit: String(params.limit ?? 10),
	});
	if (params.search?.trim()) query.set("search", params.search.trim());
	if (params.isPublished === "true" || params.isPublished === "false") {
		query.set("isPublished", params.isPublished);
	}
	if (params.assignmentTypeId) {
		query.set("assignmentTypeId", params.assignmentTypeId);
	}
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks?${query.toString()}`,
	)) as ApiResponse<ExaminationTaskListResult>;
	return response.data;
}

export async function getExaminationTaskApi(
	examinationId: string,
	taskId: string,
): Promise<ExaminationTask> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}`,
	)) as ApiResponse<ExaminationTask>;
	return response.data;
}

export async function getExaminationTaskAssignmentTypesApi(): Promise<
	AssignmentTypeOption[]
> {
	const items: AssignmentTypeOption[] = [];
	let page = 1;
	let hasMorePages = true;

	while (hasMorePages) {
		const response: unknown = await apiFetch(
			`/assignment-types?page=${page}&limit=100`,
		);
		items.push(...responseArray<AssignmentTypeOption>(response));
		const totalPages = responseTotalPages(response);
		hasMorePages =
			totalPages !== undefined ? page < totalPages : items.length >= page * 100;
		page += 1;
	}

	return items;
}

export async function createExaminationTaskApi(
	examinationId: string,
	input: ExaminationTaskInput,
): Promise<ExaminationTask> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks`,
		{
			method: "POST",
			body: JSON.stringify(input),
		},
	)) as ApiResponse<ExaminationTask>;
	return response.data;
}

export async function updateExaminationTaskApi(
	examinationId: string,
	taskId: string,
	input: Partial<ExaminationTaskInput>,
): Promise<ExaminationTask> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}`,
		{
			method: "PATCH",
			body: JSON.stringify(input),
		},
	)) as ApiResponse<ExaminationTask>;
	return response.data;
}

export async function toggleExaminationTaskPublishApi(
	examinationId: string,
	taskId: string,
	isPublished: boolean,
): Promise<ExaminationTask> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}/publish`,
		{
			method: "PATCH",
			body: JSON.stringify({ isPublished }),
		},
	)) as ApiResponse<ExaminationTask>;
	return response.data;
}

export async function deleteExaminationTaskApi(
	examinationId: string,
	taskId: string,
): Promise<{ id: string }> {
	await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}`,
		{
			method: "DELETE",
		},
	);
	return { id: taskId };
}

export async function uploadExaminationTaskFileApi(
	file: File,
): Promise<ExaminationTaskFile> {
	const formData = new FormData();
	formData.append("file", file);

	const response = (await apiFetch("/files/upload", {
		method: "POST",
		body: formData,
	})) as ApiResponse<ExaminationTaskFile>;
	return response.data;
}

export async function openExaminationTaskFileApi(
	file: ExaminationTaskFile,
): Promise<void> {
	if (!config.apiUrl) {
		throw new Error("VITE_API_URL belum dikonfigurasi.");
	}
	const token =
		typeof window !== "undefined"
			? localStorage.getItem("access_token") || localStorage.getItem("token")
			: null;

	const response = await fetch(
		`${config.apiUrl}/files/${encodeURIComponent(file.id)}/download`,
		{
			headers: token ? { Authorization: `Bearer ${token}` } : {},
		},
	);

	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			message?: string;
		} | null;
		throw new ApiError(
			body?.message || `Gagal membuka berkas (status ${response.status}).`,
			{ status: response.status },
		);
	}

	const blob = await response.blob();
	const objectUrl = URL.createObjectURL(blob);
	const mime = file.mimeType || "";
	const isInlinePreviewable = mime.includes("pdf") || mime.startsWith("image/");

	if (isInlinePreviewable) {
		const opened = window.open(objectUrl, "_blank", "noopener,noreferrer");
		if (opened) {
			setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
			return;
		}
	}

	const link = document.createElement("a");
	link.href = objectUrl;
	link.download = file.originalName;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export async function getExaminationTaskSubmissionsApi(
	examinationId: string,
	taskId: string,
	params: ExaminationTaskSubmissionFilters = {},
): Promise<ExaminationTaskSubmissionListResult> {
	const query = new URLSearchParams({
		page: String(params.page ?? 1),
		limit: String(params.limit ?? 10),
	});
	if (params.search?.trim()) query.set("search", params.search.trim());
	if (params.status) query.set("status", params.status);
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}/submissions?${query.toString()}`,
	)) as ApiResponse<ExaminationTaskSubmissionListResult>;
	return response.data;
}

export async function getExaminationTaskSubmissionDetailApi(
	examinationId: string,
	taskId: string,
	submissionId: string,
): Promise<ExaminationTaskSubmissionDetail> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}/submissions/${encodeURIComponent(submissionId)}`,
	)) as ApiResponse<ExaminationTaskSubmissionDetail>;
	return response.data;
}

export async function gradeExaminationTaskSubmissionApi(
	examinationId: string,
	taskId: string,
	submissionId: string,
	input: GradeExaminationTaskSubmissionInput,
): Promise<{
	submission: ExaminationTaskSubmissionDetail;
	syncedToStudentGrades: boolean;
}> {
	const response = (await apiFetch(
		`/examinations/${encodeURIComponent(examinationId)}/tasks/${encodeURIComponent(taskId)}/submissions/${encodeURIComponent(submissionId)}/grade`,
		{
			method: "PATCH",
			body: JSON.stringify(input),
		},
	)) as ApiResponse<{
		submission: ExaminationTaskSubmissionDetail;
		syncedToStudentGrades: boolean;
	}>;
	return response.data;
}
