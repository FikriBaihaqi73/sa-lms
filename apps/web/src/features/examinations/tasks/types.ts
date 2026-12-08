export interface ExaminationTaskFile {
	id: string;
	originalName: string;
	fileName: string;
	filePath: string;
	fileExtension: string | null;
	mimeType: string | null;
	fileSize: number | null;
}

export interface ExaminationTask {
	id: string;
	examinationId: string;
	assignmentTypeId: string | null;
	title: string;
	instructions: string | null;
	fileId: string | null;
	scheduledAt: string | null;
	dueDate: string | null;
	durationMinutes: number | null;
	maximumScore: number | null;
	isPublished: boolean;
	createdAt: string;
	updatedAt: string;
	assignmentType: { id: string; name: string } | null;
	file: ExaminationTaskFile | null;
}

export interface ExaminationTaskStats {
	total: number;
	published: number;
	draft: number;
}

export interface ExaminationTaskListResult {
	data: ExaminationTask[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
	stats: ExaminationTaskStats;
}

export type ExaminationTaskPublishFilter = "" | "true" | "false";

export interface ExaminationTaskFilters {
	page?: number;
	limit?: number;
	search?: string;
	isPublished?: ExaminationTaskPublishFilter;
	assignmentTypeId?: string;
}

export interface ExaminationTaskInput {
	title: string;
	assignmentTypeId?: string | null;
	instructions?: string | null;
	fileId?: string | null;
	scheduledAt?: string | null;
	dueDate?: string | null;
	durationMinutes?: number | null;
	maximumScore?: number | null;
	isPublished: boolean;
}
