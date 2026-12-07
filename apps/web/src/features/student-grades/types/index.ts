export interface StudentGrade {
	id: string;
	studentId: string;
	classSubjectId: string;
	academicYearId: string;
	assignmentScore: number | null;
	quizScore: number | null;
	midExamScore: number | null;
	finalExamScore: number | null;
	finalScore: number | null;
	gradeId: string | null;
	remarks: string | null;
	student: {
		id: string;
		studentNumber: string;
		profile: { fullName: string } | null;
	};
	classSubject: {
		id: string;
		class: { id: string; name: string } | null;
		subject: { id: string; name: string } | null;
		academic_year: { id: string; academic_year: string } | null;
	};
	academicYear: { id: string; academic_year: string };
	grade: {
		id: string;
		grade: string;
		minimumScore: number | null;
		maximumScore: number | null;
	} | null;
}
export interface StudentGradeFilters {
	page?: number;
	limit?: number;
	search?: string;
	classSubjectId?: string;
	academicYearId?: string;
	studentId?: string;
}
export interface StudentGradeListResult {
	data: StudentGrade[];
	meta: {
		totalData: number;
		totalPages: number;
		currentPage: number;
		perPage: number;
	};
}
export interface StudentGradeStats {
	total: number;
	complete: number;
	incomplete: number;
	averageFinalScore: number | null;
}
export interface StudentGradeInput {
	studentId: string;
	classSubjectId: string;
	academicYearId: string;
	assignmentScore?: number | null;
	quizScore?: number | null;
	midExamScore?: number | null;
	finalExamScore?: number | null;
	finalScore?: number | null;
	gradeId?: string | null;
	remarks?: string | null;
}
export interface StudentGradeClassSubjectOption {
	id: string;
	label: string;
	classId: string;
	academicYearId: string;
}
export interface StudentGradeStudentOption {
	id: string;
	label: string;
}
export interface AutoGradeWeights {
	assignmentWeight: number;
	quizWeight: number;
	midExamWeight: number;
	finalExamWeight: number;
}
export interface AutoCalculateStudentGradeInput {
	classSubjectId?: string;
	classSubjectIds?: string[];
	academicYearId?: string;
	studentId?: string;
	dryRun?: boolean;
	weights?: AutoGradeWeights;
}
export interface AutoCalculatedStudentBreakdown {
	classSubjectId?: string;
	subjectName?: string;
	className?: string;
	studentId: string;
	studentName: string;
	studentNumber: string;
	assignmentScore: number | null;
	quizScore: number | null;
	midExamScore: number | null;
	finalExamScore: number | null;
	finalScore: number | null;
	gradeId: string | null;
	gradeLabel: string | null;
	completedAssignments: number;
	totalAssignments: number;
	completedExaminations: number;
	totalExaminations: number;
	action: "created" | "updated" | "preview";
	studentGradeId: string | null;
}
export interface AutoCalculateStudentGradeResult {
	classSubjectId: string;
	classSubjectIds?: string[];
	academicYearId: string;
	dryRun: boolean;
	weights: AutoGradeWeights;
	processedCount: number;
	createdCount: number;
	updatedCount: number;
	totalAvailableAssignments: number;
	totalAvailableExaminations: number;
	items: AutoCalculatedStudentBreakdown[];
}
