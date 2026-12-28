export interface Examination {
	id: string;
	classSubjectId: string;
	examinationTypeId: string | null;
	title: string;
	description: string | null;
	examinationDate: string | null;
	duration: number | null;
	maximumScore: number | null;
	classSubject: {
		id: string;
		class: { id: string; name: string } | null;
		subject: { id: string; name: string } | null;
		academic_year: { id: string; academic_year: string } | null;
	} | null;
	examinationType: { id: string; name: string } | null;
	_count?: { tasks: number };
}

export type ExaminationStatusFilter = "" | "upcoming" | "completed";

export interface ExaminationFilters {
	page?: number;
	limit?: number;
	search?: string;
	academicYearId?: string;
	activeAcademicYearsOnly?: boolean;
	classId?: string;
	classSubjectId?: string;
	subjectId?: string;
	examinationTypeId?: string;
	status?: ExaminationStatusFilter;
	dateFrom?: string;
	dateTo?: string;
}

export interface ExaminationClassSubjectOption {
	id: string;
	label: string;
	classId?: string;
	subjectId?: string;
	subjectName?: string;
	academicYearId?: string;
	isActiveAcademicYear?: boolean;
}

export interface ExaminationListResult {
	data: Examination[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
}

export interface ExaminationStats {
	total: number;
	upcoming: number;
	completed: number;
	withoutDate: number;
}

export interface BulkCreateExaminationResult {
	createdCount: number;
	items: Examination[];
}

export interface ExaminationInput {
	classSubjectId?: string;
	applyToAllClasses?: boolean;
	academicYearId?: string;
	subjectId?: string;
	examinationTypeId?: string | null;
	title: string;
	description?: string;
	examinationDate?: string;
	duration?: number;
	maximumScore?: number;
}
