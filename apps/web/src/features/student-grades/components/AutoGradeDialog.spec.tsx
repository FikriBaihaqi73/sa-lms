// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AutoGradeDialog } from "./AutoGradeDialog";

describe("AutoGradeDialog", () => {
	afterEach(() => {
		cleanup();
	});

	const classSubjects = [
		{
			id: "cs-1",
			classId: "cls-1",
			academicYearId: "ay-1",
			label: "Matematika - X IPA (2026/2027)",
		},
		{
			id: "cs-2",
			classId: "cls-1",
			academicYearId: "ay-1",
			label: "Fisika - X IPA (2026/2027)",
		},
	];

	it("supports selecting multiple subjects for 1 student, validates weight total, and triggers preview & apply", () => {
		const onPreview = vi.fn().mockResolvedValue(undefined);
		const onApply = vi.fn().mockResolvedValue(undefined);
		const onClassSubjectsChange = vi.fn();

		render(
			<AutoGradeDialog
				open
				classSubjects={classSubjects}
				students={[{ id: "stu-1", label: "Budi Santoso (001)" }]}
				isProcessing={false}
				previewResult={{
					classSubjectId: "cs-1",
					classSubjectIds: ["cs-1", "cs-2"],
					academicYearId: "ay-1",
					dryRun: true,
					weights: {
						assignmentWeight: 20,
						quizWeight: 20,
						midExamWeight: 30,
						finalExamWeight: 30,
					},
					processedCount: 2,
					createdCount: 0,
					updatedCount: 0,
					totalAvailableAssignments: 2,
					totalAvailableExaminations: 2,
					items: [
						{
							classSubjectId: "cs-1",
							subjectName: "Matematika",
							className: "X IPA",
							studentId: "stu-1",
							studentName: "Budi Santoso",
							studentNumber: "001",
							assignmentScore: 85,
							quizScore: null,
							midExamScore: 90,
							finalExamScore: null,
							finalScore: 88,
							gradeId: "g-a",
							gradeLabel: "A",
							completedAssignments: 2,
							totalAssignments: 2,
							completedExaminations: 1,
							totalExaminations: 1,
							action: "preview",
							studentGradeId: null,
						},
						{
							classSubjectId: "cs-2",
							subjectName: "Fisika",
							className: "X IPA",
							studentId: "stu-1",
							studentName: "Budi Santoso",
							studentNumber: "001",
							assignmentScore: 80,
							quizScore: null,
							midExamScore: 80,
							finalExamScore: null,
							finalScore: 80,
							gradeId: "g-a",
							gradeLabel: "A",
							completedAssignments: 1,
							totalAssignments: 1,
							completedExaminations: 1,
							totalExaminations: 1,
							action: "preview",
							studentGradeId: null,
						},
					],
				}}
				onClassSubjectsChange={onClassSubjectsChange}
				onPreview={onPreview}
				onApply={onApply}
				onClose={vi.fn()}
			/>,
		);

		fireEvent.click(screen.getByLabelText("Matematika - X IPA (2026/2027)"));
		fireEvent.click(screen.getByLabelText("Fisika - X IPA (2026/2027)"));
		expect(onClassSubjectsChange).toHaveBeenLastCalledWith(["cs-1", "cs-2"]);

		// Select 1 student
		fireEvent.change(screen.getByLabelText("Target Siswa (Opsional)"), {
			target: { value: "stu-1" },
		});

		// Preview table renders multiple subjects for 1 student
		expect(screen.getByText("Matematika")).toBeTruthy();
		expect(screen.getByText("Fisika")).toBeTruthy();
		expect(screen.getByText("88")).toBeTruthy();

		// Trigger preview & apply
		fireEvent.click(screen.getByRole("button", { name: /Pratinjau Hitung/i }));
		expect(onPreview).toHaveBeenCalledWith(
			expect.objectContaining({
				classSubjectIds: ["cs-1", "cs-2"],
				studentId: "stu-1",
				dryRun: true,
			}),
		);

		fireEvent.click(
			screen.getByRole("button", { name: /Hitung & Simpan Otomatis/i }),
		);
		expect(onApply).toHaveBeenCalledWith(
			expect.objectContaining({
				classSubjectIds: ["cs-1", "cs-2"],
				studentId: "stu-1",
				dryRun: false,
			}),
		);

		// Invalid weight disables action buttons
		fireEvent.change(screen.getByLabelText("Tugas (%)"), {
			target: { value: "50" },
		});
		expect(screen.getByText(/Harus 100%/i)).toBeTruthy();
		expect(
			(
				screen.getByRole("button", {
					name: /Hitung & Simpan Otomatis/i,
				}) as HTMLButtonElement
			).disabled,
		).toBe(true);
	});
});
