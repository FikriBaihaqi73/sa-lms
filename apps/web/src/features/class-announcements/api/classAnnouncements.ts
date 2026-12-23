import { apiFetch } from "@/lib/api";
import { getClassesApi } from "@/features/classes/api/classes";
import type { ClassAnnouncement, ClassAnnouncementInput, ClassAnnouncementPage, ClassAnnouncementStats, ClassOption } from "../types";

interface ApiResponse<T> { data: T; meta?: { totalData?: number; totalPages?: number; currentPage?: number; perPage?: number } }

export async function getClassAnnouncements(params: { page: number; limit: number; search?: string; classId?: string }): Promise<ClassAnnouncementPage> {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.classId) query.set("classId", params.classId);
  const response = await apiFetch(`/class-announcements?${query}`) as ApiResponse<ClassAnnouncement[]>;
  const totalData = response.meta?.totalData ?? response.data.length;
  return { data: response.data, meta: { totalData, totalPages: response.meta?.totalPages ?? 1, currentPage: response.meta?.currentPage ?? params.page, perPage: response.meta?.perPage ?? params.limit } };
}

export async function getClassAnnouncementStats(): Promise<ClassAnnouncementStats> {
  return (await apiFetch("/class-announcements/stats") as ApiResponse<ClassAnnouncementStats>).data;
}

export async function getClassOptions(): Promise<ClassOption[]> {
  const first = await getClassesApi({ page: 1, limit: 100 });
  const remaining = await Promise.all(Array.from({ length: Math.max(first.meta.totalPages - 1, 0) }, (_, index) => getClassesApi({ page: index + 2, limit: 100 })));
  return [first, ...remaining].flatMap(({ data }) => data.map(({ id, name }) => ({ id, name })));
}

export async function saveClassAnnouncement(input: ClassAnnouncementInput, id?: string): Promise<ClassAnnouncement> {
  const response = await apiFetch(id ? `/class-announcements/${id}` : "/class-announcements", { method: id ? "PATCH" : "POST", body: JSON.stringify(input) }) as ApiResponse<ClassAnnouncement>;
  return response.data;
}

export async function deleteClassAnnouncement(id: string): Promise<void> {
  await apiFetch(`/class-announcements/${id}`, { method: "DELETE" });
}
