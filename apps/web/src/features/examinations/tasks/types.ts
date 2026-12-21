export interface ExaminationTaskFile {
	id: string;
	originalName: string;
	fileName: string;
	filePath: string;
	fileExtension: string | null;
	mimeType: string | null;
	fileSize: number | null;
}

export type ExaminationTaskQuestionType =
	| "multiple_choice"
	| "checkbox"
	| "short_answer"
	| "paragraph";

export interface ExaminationTaskQuestionOption {
	id?: string;
	label: string;
	isCorrect?: boolean;
	sortOrder?: number;
}

export interface ExaminationTaskQuestion {
	id?: string;
	questionType: ExaminationTaskQuestionType;
	prompt: string;
	description?: string | null;
	isRequired: boolean;
	allowOther: boolean;
	points?: number;
	sortOrder?: number;
	options: ExaminationTaskQuestionOption[];
}

export interface ExaminationTask {
	id: string;
	examinationId: string;
	examinationTypeId: string | null;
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
	examinationType: { id: string; name: string } | null;
	file: ExaminationTaskFile | null;
	questions: ExaminationTaskQuestion[];
	questionCount?: number;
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
	examinationTypeId?: string;
}

export interface ExaminationTaskInput {
	title: string;
	examinationTypeId?: string | null;
	instructions?: string | null;
	fileId?: string | null;
	scheduledAt?: string | null;
	dueDate?: string | null;
	durationMinutes?: number | null;
	maximumScore?: number | null;
	isPublished: boolean;
	questions?: ExaminationTaskQuestion[];
}

export type ExaminationTaskSubmissionStatus =
	| "in_progress"
	| "pending_manual_grading"
	| "graded";

export interface ExaminationTaskSubmissionListItem {
	id: string;
	examinationTaskId: string;
	studentId: string;
	status: ExaminationTaskSubmissionStatus;
	autoScore: number;
	manualScore: number;
	totalScore: number;
	maxScore: number;
	percentageScore: number;
	submittedAt: string | null;
	gradedAt: string | null;
	gradedBy: string | null;
	feedback: string | null;
	pendingManualCount: number;
	student: {
		id: string;
		studentNumber: string;
		profile: { fullName: string } | null;
	};
}

export interface ExaminationTaskSubmissionAnswer {
	id: string;
	questionId: string;
	selectedOptionIds: string[];
	textAnswer: string | null;
	isCorrect: boolean | null;
	earnedPoints: number;
	requiresManualGrading: boolean;
	isManuallyGraded: boolean;
	graderNotes: string | null;
	question: {
		id: string;
		questionType: ExaminationTaskQuestionType;
		prompt: string;
		description: string | null;
		points: number;
		sortOrder: number;
		options: Array<{
			id: string;
			label: string;
			isCorrect: boolean;
			sortOrder: number;
		}>;
	};
}

export interface ExaminationTaskSubmissionDetail
	extends ExaminationTaskSubmissionListItem {
	answers: ExaminationTaskSubmissionAnswer[];
}

export interface ExaminationTaskSubmissionListResult {
	data: ExaminationTaskSubmissionListItem[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
	stats: {
		total: number;
		pendingManualGrading: number;
		graded: number;
		averagePercentageScore: number | null;
	};
}

export interface ExaminationTaskSubmissionFilters {
	page?: number;
	limit?: number;
	search?: string;
	status?: ExaminationTaskSubmissionStatus | "";
}

export interface GradeExaminationTaskSubmissionInput {
	grades: Array<{
		questionId: string;
		earnedPoints: number;
		graderNotes?: string | null;
	}>;
	feedback?: string | null;
}
