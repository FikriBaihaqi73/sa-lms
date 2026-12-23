import { apiFetch } from "@/lib/api";
import type { ExaminationTypeFormValues } from "../schemas";
import type { ExaminationType, ExaminationTypePage } from "../types";

const endpoint = "/examination-types";

export function getExaminationTypesApi(
	page: number,
	search = "",
	limit = 10,
): Promise<ExaminationTypePage> {
	const query = new URLSearchParams({
		page: String(page),
		limit: String(limit),
	});
	if (search.trim()) query.set("search", search.trim());
	return apiFetch(`${endpoint}?${query}`);
}

export async function getExaminationTypeOptionsApi() {
	const items: ExaminationType[] = [];
	for (let page = 1; ; page++) {
		const { data, meta } = await getExaminationTypesApi(page, "", 100);
		items.push(...data);
		if (!data.length || page >= (meta?.totalPages ?? 1)) return items;
	}
}

export async function saveExaminationTypeApi({
	id,
	input,
}: {
	id?: string;
	input: ExaminationTypeFormValues;
}): Promise<ExaminationType> {
	const response = await apiFetch(
		id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint,
		{
			method: id ? "PATCH" : "POST",
			body: JSON.stringify(input),
		},
	);
	return response.data;
}

export async function deleteExaminationTypeApi(id: string): Promise<void> {
	await apiFetch(`${endpoint}/${encodeURIComponent(id)}`, { method: "DELETE" });
}
