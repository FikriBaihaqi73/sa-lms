import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StudentGradeDialog } from "./StudentGradeDialog";

describe("StudentGradeDialog", () => {
  const props = { open: true, classSubjects: [{ id: "22222222-2222-4222-8222-222222222222", label: "Matematika - X" }], academicYears: [{ id: "33333333-3333-4333-8333-333333333333", label: "2026/2027" }], students: [{ id: "11111111-1111-4111-8111-111111111111", label: "Siswa (STD-1)" }], grades: [], isSaving: false, fieldError: null, onFieldChange: vi.fn(), onClose: vi.fn(), onSave: vi.fn().mockResolvedValue(undefined) };
  it("starts optional score inputs empty and keeps a valid zero", () => { render(<StudentGradeDialog {...props} />); const scores = screen.getAllByRole("spinbutton"); expect(scores).toHaveLength(5); expect(scores.every((input) => (input as HTMLInputElement).value === "")).toBe(true); fireEvent.change(scores[0], { target: { value: "0" } }); expect((scores[0] as HTMLInputElement).value).toBe("0"); });
  it("keeps the dialog stable while typing valid, zero, and invalid numbers", () => {
    render(<StudentGradeDialog {...props} />);
    const score = screen.getAllByRole("spinbutton")[0];
    fireEvent.change(score, { target: { value: "85.5" } });
    expect((score as HTMLInputElement).value).toBe("85.5");
    fireEvent.change(score, { target: { value: "0" } });
    expect((score as HTMLInputElement).value).toBe("0");
    Object.defineProperty(score, "validity", { configurable: true, value: { badInput: true } });
    fireEvent.change(score, { target: { value: "" } });
    expect(screen.getByText("Tugas harus berupa angka yang valid.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
  it("keeps the footer actions visible in the dialog structure", () => { render(<StudentGradeDialog {...props} />); expect(screen.getByRole("button", { name: "Batal" })).toBeTruthy(); expect(screen.getByRole("button", { name: "Simpan" })).toBeTruthy(); expect(screen.getByRole("dialog").querySelector("form > div.min-h-0.flex-1")).toBeTruthy(); });
  it("resets score fields when reopened after save", () => {
    const { rerender } = render(<StudentGradeDialog {...props} />);
    const score = screen.getAllByRole("spinbutton")[0];
    fireEvent.change(score, { target: { value: "0.02" } });
    expect((score as HTMLInputElement).value).toBe("0.02");
    rerender(<StudentGradeDialog {...props} open={false} />);
    rerender(<StudentGradeDialog {...props} open />);
    expect(screen.getAllByRole("spinbutton").every((input) => (input as HTMLInputElement).value === "")).toBe(true);
  });
});
