// @vitest-environment jsdom
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileChangeApprovalsPage } from "./ProfileChangeApprovalsPage";

const mockApprove = vi.fn();
const mockReject = vi.fn();

vi.mock("../hooks/useProfileChangeRequests", () => ({
	useAdminProfileChangeRequests: () => ({
		data: {
			data: [
				{
					id: "req-1",
					createdAt: "2026-12-24T03:00:00.000Z",
					updatedAt: "2026-12-24T03:00:00.000Z",
					institutionId: "inst-1",
					userId: "user-stu",
					profileId: "prof-stu",
					studentId: "stu-1",
					fieldName: "studentNumber",
					oldValue: "2026001",
					newValue: "2026999",
					status: "pending",
					reason: "Perbaikan NISN",
					rejectionReason: null,
					reviewedBy: null,
					reviewedAt: null,
					profile: {
						id: "prof-stu",
						fullName: "Budi Santoso",
						email: "budi@nexora.com",
					},
					student: {
						id: "stu-1",
						studentNumber: "2026001",
					},
				},
			],
			meta: { totalData: 1, totalPages: 1, currentPage: 1, perPage: 10 },
		},
		isPending: false,
		isError: false,
		error: null,
	}),
	useApproveProfileChangeRequest: () => ({
		mutateAsync: mockApprove,
		isPending: false,
	}),
	useRejectProfileChangeRequest: () => ({
		mutateAsync: mockReject,
		isPending: false,
	}),
}));

describe("ProfileChangeApprovalsPage", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockApprove.mockResolvedValue({ id: "req-1", status: "approved" });
		mockReject.mockResolvedValue({ id: "req-1", status: "rejected" });
	});

	afterEach(() => {
		cleanup();
	});

	it("renders pending requests and requires rejection reason when rejecting", async () => {
		render(<ProfileChangeApprovalsPage />);

		expect(screen.getByText("Persetujuan Perubahan Profil Siswa")).toBeTruthy();
		expect(screen.getByText("Budi Santoso")).toBeTruthy();
		expect(screen.getByText("2026999")).toBeTruthy();

		// Approve flow
		fireEvent.click(screen.getByRole("button", { name: /Setujui/i }));
		fireEvent.click(
			screen.getByRole("button", { name: /Konfirmasi Setujui/i }),
		);
		await waitFor(() => {
			expect(mockApprove).toHaveBeenCalledWith({ id: "req-1" });
		});

		// Reject flow with mandatory reason
		fireEvent.click(screen.getByRole("button", { name: /Tolak/i }));
		const rejectSubmit = screen.getByRole("button", {
			name: /Tolak Pengajuan/i,
		}) as HTMLButtonElement;
		expect(rejectSubmit.disabled).toBe(true);

		fireEvent.change(screen.getByLabelText("Alasan Penolakan"), {
			target: { value: "NISN belum terverifikasi" },
		});
		expect(rejectSubmit.disabled).toBe(false);
		fireEvent.click(rejectSubmit);

		await waitFor(() => {
			expect(mockReject).toHaveBeenCalledWith({
				id: "req-1",
				rejectionReason: "NISN belum terverifikasi",
			});
		});
	});
});
