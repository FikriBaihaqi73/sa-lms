// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TeacherDialogForm } from "./TeacherDialogForm";

describe("TeacherDialogForm email", () => {
	afterEach(cleanup);

	const renderCreateForm = (onSaveCreate = vi.fn().mockResolvedValue(undefined)) => {
		render(
			<TeacherDialogForm
				open
				statuses={[]}
				specializations={[]}
				departments={[]}
				isSaving={false}
				onClose={vi.fn()}
				onSaveCreate={onSaveCreate}
				onSaveUpdate={vi.fn().mockResolvedValue(undefined)}
			/>,
		);
		return onSaveCreate;
	};

	it("focuses, retains, and submits a manually entered email", async () => {
		const onSaveCreate = renderCreateForm();
		const emailInput = screen.getByLabelText(/Email Login/) as HTMLInputElement;
		emailInput.focus();
		expect(document.activeElement).toBe(emailInput);
		fireEvent.change(emailInput, {
			target: { value: "teacher.synthetic@example.test" },
		});
		fireEvent.change(screen.getByLabelText(/Nama Lengkap Guru/), {
			target: { value: "Guru Uji" },
		});
		fireEvent.change(screen.getByLabelText(/NIP \/ No\. Guru/), {
			target: { value: "TEST-TEACHER-0001" },
		});

		expect(emailInput.disabled).toBe(false);
		expect(emailInput.value).toBe("teacher.synthetic@example.test");
		fireEvent.click(screen.getByRole("button", { name: /Simpan & Buat Akun/i }));
		await waitFor(() =>
			expect(onSaveCreate).toHaveBeenCalledWith(
				expect.objectContaining({
					full_name: "Guru Uji",
					email: "teacher.synthetic@example.test",
					teacher_number: "TEST-TEACHER-0001",
				}),
			),
		);
	});

	it("shows invalid email feedback and does not submit", async () => {
		const onSaveCreate = renderCreateForm();
		fireEvent.change(screen.getByLabelText(/Nama Lengkap Guru/), {
			target: { value: "Guru Uji" },
		});
		fireEvent.change(screen.getByLabelText(/Email Login/), {
			target: { value: "bukan-email" },
		});
		fireEvent.change(screen.getByLabelText(/NIP \/ No\. Guru/), {
			target: { value: "TEST-TEACHER-0002" },
		});
		fireEvent.click(screen.getByRole("button", { name: /Simpan & Buat Akun/i }));

		expect(await screen.findByText("Format email tidak valid.")).toBeTruthy();
		expect(onSaveCreate).not.toHaveBeenCalled();
	});
});
