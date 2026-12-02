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
	title: string;
	instructions: string | null;
	fileId: string | null;
	dueDate: string | null;
	maximumScore: number | null;
	isPublished: boolean;
	createdAt: string;
	updatedAt: string;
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
}

export interface ExaminationTaskInput {
	title: string;
	instructions?: string | null;
	fileId?: string | null;
	dueDate?: string | null;
	maximumScore?: number | null;
	isPublished: boolean;
}
