import { apiFetch } from "@/lib/api";
import type {
	AcademicYearOption,
	AssignmentFilters,
	AssignmentItem,
	AssignmentSubmissionItem,
	AssignmentTypeItem,
	ClassOption,
	CreateAssignmentPayload,
	LearningModuleOption,
	UpdateAssignmentPayload,
} from "../types";

interface ApiResponse<T> {
	status?: string;
	code?: number;
	message?: string;
	data: T;
	meta?: {
		totalData?: number;
		totalPages?: number;
		currentPage?: number;
		perPage?: number;
	};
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

export async function getAssignmentsApi(
	params: AssignmentFilters = {},
): Promise<{
	data: AssignmentItem[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
}> {
	const query = new URLSearchParams();
	const page = params.page ?? 1;
	const limit = params.limit ?? 50;
	query.set("page", String(page));
	query.set("limit", String(limit));
	if (params.search?.trim()) query.set("search", params.search.trim());

	const response = (await apiFetch(
		`/assignments?${query.toString()}`,
	)) as ApiResponse<AssignmentItem[]>;

	const list = Array.isArray(response.data) ? response.data : [];
	return {
		data: list,
		meta: {
			totalData: response.meta?.totalData ?? list.length,
			totalPages:
				response.meta?.totalPages ??
				(list.length >= limit ? page + 1 : page),
			currentPage: response.meta?.currentPage ?? page,
			perPage: response.meta?.perPage ?? limit,
		},
	};
}

export async function getAssignmentByIdApi(
	id: string,
): Promise<AssignmentItem> {
	const response = (await apiFetch(
		`/assignments/${id}`,
	)) as ApiResponse<AssignmentItem>;
	return response.data;
}

export async function createAssignmentApi(
	payload: CreateAssignmentPayload,
): Promise<AssignmentItem> {
	const response = (await apiFetch("/assignments", {
		method: "POST",
		body: JSON.stringify(payload),
	})) as ApiResponse<AssignmentItem>;
	return response.data;
}

export async function updateAssignmentApi(
	id: string,
	payload: UpdateAssignmentPayload,
): Promise<AssignmentItem> {
	const response = (await apiFetch(`/assignments/${id}`, {
		method: "PATCH",
		body: JSON.stringify(payload),
	})) as ApiResponse<AssignmentItem>;
	return response.data;
}

export async function deleteAssignmentApi(
	id: string,
): Promise<{ success: boolean; id: string }> {
	const response = (await apiFetch(`/assignments/${id}`, {
		method: "DELETE",
	})) as ApiResponse<{ success: boolean; id: string }>;
	return response.data;
}

export async function getAssignmentSubmissionsApi(
	params: { assignmentId?: string; search?: string } = {},
): Promise<AssignmentSubmissionItem[]> {
	const limit = 100;
	const list: AssignmentSubmissionItem[] = [];
	let page = 1;
	let hasMorePages = true;
	while (hasMorePages) {
		const query = new URLSearchParams({ page: String(page), limit: String(limit) });
		if (params.search) query.set("search", params.search);
		const response: unknown = await apiFetch(
			`/assignment-submissions?${query.toString()}`,
		);
		list.push(...responseArray<AssignmentSubmissionItem>(response));
		const totalPages = responseTotalPages(response);
		hasMorePages = totalPages !== undefined ? page < totalPages : list.length >= page * limit;
		page += 1;
	}

	if (params.assignmentId) {
		return list.filter((s) => s.assignmentId === params.assignmentId);
	}
	return list;
}

export async function getAssignmentTypesOptionsApi(): Promise<
	AssignmentTypeItem[]
> {
	try {
		const items: AssignmentTypeItem[] = [];
		let page = 1;
		let hasMorePages = true;
		while (hasMorePages) {
			const response: unknown = await apiFetch(`/assignment-types?page=${page}&limit=100`);
			items.push(...responseArray<AssignmentTypeItem>(response));
			const totalPages = responseTotalPages(response);
			hasMorePages = totalPages !== undefined ? page < totalPages : items.length >= page * 100;
			page += 1;
		}
		return items;
	} catch {
		return [];
	}
}

export async function getModulesOptionsApi(): Promise<LearningModuleOption[]> {
	try {
		const items: LearningModuleOption[] = [];
		let page = 1;
		let hasMorePages = true;
		while (hasMorePages) {
			const response: unknown = await apiFetch(`/modules?page=${page}&limit=100`);
			items.push(...responseArray<LearningModuleOption>(response));
			const totalPages = responseTotalPages(response);
			hasMorePages = totalPages !== undefined ? page < totalPages : items.length >= page * 100;
			page += 1;
		}
		return items;
	} catch {
		return [];
	}
}

export async function getClassesOptionsApi(
	academicYearId?: string,
): Promise<ClassOption[]> {
	try {
		const items: Array<{
				id: string;
				name: string;
				academic_year_id?: string | null;
				academicYearId?: string | null;
				academic_year?: { id?: string | null } | null;
				department?: { name?: string | null } | null;
			}> = [];
		let page = 1;
		let hasMorePages = true;
		while (hasMorePages) {
			const query = new URLSearchParams({ page: String(page), limit: "100" });
			if (academicYearId) query.set("academic_year_id", academicYearId);
			const response: unknown = await apiFetch(`/classes?${query.toString()}`);
			items.push(...responseArray<(typeof items)[number]>(response));
			const totalPages = responseTotalPages(response);
			hasMorePages = totalPages !== undefined ? page < totalPages : items.length >= page * 100;
			page += 1;
		}
		return items.map((c) => {
			const ayId =
				c.academic_year_id ?? c.academicYearId ?? c.academic_year?.id ?? null;
			return {
				id: c.id,
				name: c.name,
				departmentName: c.department?.name || undefined,
				academic_year_id: ayId,
				academicYearId: ayId,
			};
		});
	} catch {
		return [];
	}
}

export async function getAcademicYearsOptionsApi(): Promise<
	AcademicYearOption[]
> {
	try {
		const items: Array<{ id: string; academic_year: string; is_active: boolean }> = [];
		let page = 1;
		let hasMorePages = true;
		while (hasMorePages) {
			const response: unknown = await apiFetch(`/academic-years?page=${page}&limit=100`);
			items.push(...responseArray<(typeof items)[number]>(response));
			const totalPages = responseTotalPages(response);
			hasMorePages = totalPages !== undefined ? page < totalPages : items.length >= page * 100;
			page += 1;
		}
		return items.map((ay) => ({
			id: ay.id,
			academic_year: ay.academic_year,
			is_active: ay.is_active,
			label: `${ay.academic_year} (${ay.is_active ? "Aktif" : "Tidak Aktif"})`,
		}));
	} catch {
		return [];
	}
}

export async function getClassStudentsOptionsApi(classId?: string): Promise<
	Array<{
		id: string;
		studentId: string;
		fullName: string;
		studentNumber: string;
		email: string;
		className: string;
	}>
> {
	if (!classId) return [];
	const items: Array<{
		id: string;
		classId?: string;
		class_id?: string;
		student_id?: string;
		studentId?: string;
		student?: {
			id: string;
			studentNumber?: string;
			profile?: { fullName?: string; email?: string };
		};
		class?: { id?: string; name?: string };
	}> = [];
	let page = 1;
	let hasMorePages = true;
	while (hasMorePages) {
		const query = new URLSearchParams({ page: String(page), limit: "100", classId });
		const response: unknown = await apiFetch(`/class-students?${query.toString()}`);
		items.push(...responseArray<(typeof items)[number]>(response));
		const totalPages = responseTotalPages(response);
		hasMorePages = totalPages !== undefined ? page < totalPages : items.length >= page * 100;
		page += 1;
	}
	const matchingItems = items.filter((cs) => {
		const csClassId = cs.classId ?? cs.class_id ?? cs.class?.id;
		return !csClassId || csClassId === classId;
	});
	return matchingItems.map((cs) => {
		const stId = cs.student?.id || cs.student_id || cs.studentId || cs.id;
		return {
			id: cs.id,
			studentId: stId,
			fullName:
				cs.student?.profile?.fullName ||
				`Siswa #${cs.student?.studentNumber || cs.id.slice(0, 4)}`,
			studentNumber: cs.student?.studentNumber || "-",
			email: cs.student?.profile?.email || "-",
			className: cs.class?.name || "Kelas",
		};
	});
}
