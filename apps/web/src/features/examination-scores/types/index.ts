export interface StandardGrade {
	id: string;
	grade: string;
	minimumScore: number | null;
	maximumScore: number | null;
	description: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface ExaminationScoreItem {
	id: string;
	examinationId: string;
	studentId: string;
	score: number | null;
	notes: string | null;
	gradedBy: string | null;
	gradedAt: string | null;
	createdAt?: string;
	updatedAt?: string;
	grader?: {
		id: string;
		email?: string;
		profile?: {
			id: string;
			fullName: string;
		} | null;
	} | null;
	student?: {
		id: string;
		studentNumber: string;
		profile?: {
			id: string;
			fullName: string;
		} | null;
	} | null;
	examination?: {
		id: string;
		title: string;
		examinationDate?: string | null;
		maximumScore?: number | null;
		examinationType?: {
			id: string;
			name: string;
		} | null;
		classSubject?: {
			id: string;
			class?: {
				id: string;
				name: string;
				institution_id?: string;
			} | null;
			subject?: {
				id: string;
				name: string;
			} | null;
			academic_year?: {
				id: string;
				academic_year: string;
			} | null;
		} | null;
	} | null;
}

export interface StudentParticipant {
	studentId: string;
	studentNumber: string;
	fullName: string;
	className?: string;
	scoreRecord?: ExaminationScoreItem | null;
}

export interface ExaminationParticipantRow extends StudentParticipant {
	rowKey: string;
	examinationId: string;
	examinationTitle: string;
	examinationDate?: string | null;
	maximumScore?: number | null;
	examinationTypeName?: string | null;
	subjectName?: string | null;
	classId?: string | null;
	academicYearId?: string | null;
	academicYearName?: string | null;
}

export interface ExaminationSummary {
	id: string;
	title: string;
	examinationDate: string | null;
	classSubject: {
		class: { id: string; name: string } | null;
		subject: { id: string; name: string } | null;
		academic_year: { id: string; academic_year: string } | null;
	} | null;
	participantCount: number;
	gradedCount: number;
	unggradedCount: number;
	averageScore: number | null;
	progressPercent: number;
	progress: "all" | "complete" | "incomplete" | "empty";
}

export interface ExaminationParticipantApiRow {
	studentId: string;
	studentNumber: string;
	fullName: string;
	email: string | null;
	className: string;
	isClassMember: boolean;
	score: {
		id: string;
		score: number | null;
		notes: string | null;
		gradedBy: { email: string } | null;
		gradedAt: string | null;
	} | null;
}

export interface ExaminationParticipantsResult {
	examination: ExaminationOption;
	stats: {
		participantCount: number;
		gradedCount: number;
		ungradedCount: number;
		averageScore: number | null;
		minScore: number | null;
		maxScore: number | null;
	};
	participants: ExaminationParticipantApiRow[];
}

export interface PaginatedResult<T> {
	data: T;
	totalData: number;
	totalPages: number;
	currentPage: number;
	perPage: number;
}

export interface GradeMatchResult {
	grade: string;
	description: string | null;
	scoreRangeText: string;
	isMatched: boolean;
	colorBadge: {
		bg: string;
		text: string;
		border: string;
	};
}

export interface ExaminationOption {
	id: string;
	title: string;
	description?: string | null;
	examinationDate?: string | null;
	duration?: number | null;
	maximumScore?: number | null;
	classSubjectId?: string | null;
	classSubject?: {
		id: string;
		class?: {
			id: string;
			name: string;
			institution_id?: string;
		} | null;
		subject?: {
			id: string;
			name: string;
		} | null;
		academic_year?: {
			id: string;
			academic_year: string;
		} | null;
	} | null;
	examinationType?: {
		id: string;
		name: string;
	} | null;
}

export interface AcademicYearOption {
	id: string;
	name: string;
	academic_year?: string;
	is_active?: boolean;
	label: string;
}

export interface ClassOption {
	id: string;
	name: string;
	grade_level?: number;
	academic_year_id?: string;
}

export interface CreateScoreInput {
	examinationId: string;
	studentId: string;
	score?: number;
	notes?: string;
	gradedBy?: string;
	gradedAt?: string;
}

export interface UpdateScoreInput {
	score?: number;
	notes?: string;
	gradedBy?: string;
	gradedAt?: string;
	examinationId?: string;
	studentId?: string;
}
