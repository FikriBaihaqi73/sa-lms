import type { AssignmentItem } from "../types";

export interface SubjectAssignmentSummary {
	subjectKey: string;
	subjectName: string;
	subjectCode?: string | null;
	teacherName: string;
	classNames: string[];
	assignments: AssignmentItem[];
	totalSubmitted: number | null;
	totalExpected: number | null;
}

export function groupAssignmentsBySubject(
	assignments: AssignmentItem[],
	submissionsCountMap: Record<
		string,
		{ submitted: number; total: number; pendingGrading: number }
	> = {},
	fallbackClassName = "Kelas Terpilih",
): SubjectAssignmentSummary[] {
	const map = new Map<
		string,
		SubjectAssignmentSummary & { classSet: Set<string>; countsComplete: boolean }
	>();

	for (const assignment of assignments) {
		const subject = assignment.module?.class_subject?.subject;
		const subjectKey = subject?.id || `subject-${assignment.module?.id || assignment.id}`;
		const counts = submissionsCountMap[assignment.id];
		let group = map.get(subjectKey);

		if (!group) {
			group = {
				subjectKey,
				subjectName: subject?.name || assignment.module?.title || "Mata Pelajaran",
				subjectCode: subject?.code ?? null,
				teacherName:
					assignment.module?.class_subject?.teacher?.profile?.fullName ||
					"Guru Pengampu",
				classNames: [],
				assignments: [],
				totalSubmitted: 0,
				totalExpected: 0,
				classSet: new Set<string>(),
				countsComplete: true,
			};
			map.set(subjectKey, group);
		}

		group.assignments.push(assignment);
		const className =
			assignment.module?.class_subject?.class?.name || fallbackClassName;
		if (className) group.classSet.add(className);

		if (counts) {
			group.totalSubmitted = (group.totalSubmitted ?? 0) + counts.submitted;
			group.totalExpected = (group.totalExpected ?? 0) + counts.total;
		} else {
			group.countsComplete = false;
		}
	}

	return Array.from(map.values()).map((group) => ({
		subjectKey: group.subjectKey,
		subjectName: group.subjectName,
		subjectCode: group.subjectCode,
		teacherName: group.teacherName,
		classNames: Array.from(group.classSet),
		assignments: group.assignments,
		totalSubmitted: group.countsComplete ? group.totalSubmitted : null,
		totalExpected: group.countsComplete ? group.totalExpected : null,
	}));
}
