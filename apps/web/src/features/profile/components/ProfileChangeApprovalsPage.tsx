import {
	Check,
	CheckCircle2,
	Clock,
	RotateCcw,
	Search,
	ShieldCheck,
	X,
	XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import {
	useAdminProfileChangeRequests,
	useApproveProfileChangeRequest,
	useRejectProfileChangeRequest,
} from "../hooks/useProfileChangeRequests";
import type { ProfileChangeRequestItem, ProfileChangeStatus } from "../types";

type StatusFilter = "all" | ProfileChangeStatus;

function getErrorMessage(error: unknown) {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
}

const FIELD_LABELS: Record<string, string> = {
	fullName: "Nama Lengkap",
	identityNumber: "Nomor Identitas (NIK)",
	gender: "Jenis Kelamin",
	birthPlace: "Tempat Lahir",
	birthDate: "Tanggal Lahir",
	address: "Alamat",
	phoneNumber: "Nomor Telepon",
	email: "Email Kontak",
	photoUrl: "Foto Profil",
	studentNumber: "NIS / NISN",
	departmentId: "Jurusan",
	classId: "Kelas",
};

function formatDateTime(value?: string | null) {
	if (!value) return "-";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";
	return date.toLocaleString("id-ID", {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

export function ProfileChangeApprovalsPage() {
	const [search, setSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
	const [page, setPage] = useState(1);
	const [limit] = useState(10);

	const [approveTarget, setApproveTarget] =
		useState<ProfileChangeRequestItem | null>(null);
	const [approveNote, setApproveNote] = useState("");
	const [rejectTarget, setRejectTarget] =
		useState<ProfileChangeRequestItem | null>(null);
	const [rejectionReason, setRejectionReason] = useState("");

	const debouncedSearch = useDebounce(search, 350);

	const listQuery = useAdminProfileChangeRequests({
		page,
		limit,
		...(statusFilter !== "all" ? { status: statusFilter } : {}),
		...(debouncedSearch ? { search: debouncedSearch } : {}),
	});

	const approveMutation = useApproveProfileChangeRequest();
	const rejectMutation = useRejectProfileChangeRequest();

	const rows = listQuery.data?.data ?? [];
	const meta = listQuery.data?.meta ?? {
		totalData: 0,
		totalPages: 0,
		currentPage: page,
		perPage: limit,
	};

	const handleApprove = async () => {
		if (!approveTarget) return;
		try {
			await approveMutation.mutateAsync({
				id: approveTarget.id,
				...(approveNote.trim() ? { note: approveNote.trim() } : {}),
			});
			toast.success("Pengajuan disetujui dan profil siswa telah diperbarui.");
			setApproveTarget(null);
			setApproveNote("");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	const handleReject = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!rejectTarget) return;
		try {
			await rejectMutation.mutateAsync({
				id: rejectTarget.id,
				rejectionReason: rejectionReason.trim(),
			});
			toast.success("Pengajuan berhasil ditolak.");
			setRejectTarget(null);
			setRejectionReason("");
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-[1600px] space-y-4">
				<header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<div className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
							<ShieldCheck className="size-6" />
						</div>
						<div>
							<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
								Persetujuan Perubahan Profil Siswa
							</h1>
							<p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
								Tinjau, setujui, atau tolak pengajuan perubahan data profil dan
								akademik siswa pada institusi Anda.
							</p>
						</div>
					</div>
				</header>

				{/* Filter Bar */}
				<section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-end">
					<div className="flex-1">
						<label
							htmlFor="approval-search"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
						>
							Pencarian
						</label>
						<div className="relative">
							<Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
							<input
								id="approval-search"
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder="Cari nama siswa, NIS, atau field..."
								className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
							/>
						</div>
					</div>

					<div className="w-full md:w-52">
						<label
							htmlFor="approval-status-filter"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
						>
							Status Pengajuan
						</label>
						<select
							id="approval-status-filter"
							value={statusFilter}
							onChange={(e) => {
								setStatusFilter(e.target.value as StatusFilter);
								setPage(1);
							}}
							className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
						>
							<option value="all">Semua Status</option>
							<option value="pending">Pending Approval</option>
							<option value="approved">Disetujui</option>
							<option value="rejected">Ditolak</option>
						</select>
					</div>

					<button
						type="button"
						onClick={() => {
							setSearch("");
							setStatusFilter("pending");
							setPage(1);
						}}
						aria-label="Reset Filter"
						className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
					>
						<RotateCcw className="size-4" />
					</button>
				</section>

				{/* Table */}
				<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
					{listQuery.isError ? (
						<div className="p-12 text-center text-sm text-rose-600">
							{getErrorMessage(listQuery.error)}
						</div>
					) : listQuery.isPending ? (
						<div className="p-10 text-center text-xs text-slate-500">
							Memuat daftar pengajuan perubahan profil...
						</div>
					) : rows.length === 0 ? (
						<div className="p-12 text-center text-xs text-slate-500">
							Tidak ada pengajuan perubahan profil untuk filter saat ini.
						</div>
					) : (
						<div className="overflow-x-auto">
							<table className="w-full min-w-[1000px] text-left text-xs">
								<thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
									<tr>
										<th className="px-4 py-3">Siswa</th>
										<th className="px-4 py-3">Field</th>
										<th className="px-4 py-3">Nilai Lama</th>
										<th className="px-4 py-3">Nilai Baru</th>
										<th className="px-4 py-3">Alasan Siswa</th>
										<th className="px-4 py-3">Status</th>
										<th className="px-4 py-3 text-right">Aksi</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-100 dark:divide-slate-800">
									{rows.map((req) => (
										<tr key={req.id}>
											<td className="px-4 py-3">
												<p className="font-semibold text-slate-900 dark:text-white">
													{req.profile?.fullName ?? "-"}
												</p>
												<p className="text-[11px] text-slate-500">
													{req.student?.studentNumber ?? req.user?.email ?? "-"}
												</p>
											</td>
											<td className="px-4 py-3 font-medium">
												{FIELD_LABELS[req.fieldName] ?? req.fieldName}
											</td>
											<td className="px-4 py-3 text-slate-500">
												{req.oldValue || "-"}
											</td>
											<td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
												{req.newValue || "-"}
											</td>
											<td className="max-w-xs px-4 py-3 text-slate-600 dark:text-slate-300">
												<p>{req.reason || "-"}</p>
												<p className="mt-0.5 text-[10px] text-slate-400">
													{formatDateTime(req.createdAt)}
												</p>
											</td>
											<td className="px-4 py-3">
												{req.status === "approved" ? (
													<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
														<CheckCircle2 className="size-3" />
														Disetujui
													</span>
												) : req.status === "rejected" ? (
													<div className="space-y-1">
														<span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
															<XCircle className="size-3" />
															Ditolak
														</span>
														{req.rejectionReason && (
															<p className="text-[10px] text-rose-600">
																{req.rejectionReason}
															</p>
														)}
													</div>
												) : (
													<span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
														<Clock className="size-3" />
														Pending
													</span>
												)}
											</td>
											<td className="px-4 py-3 text-right whitespace-nowrap">
												{req.status === "pending" ? (
													<div className="flex items-center justify-end gap-1.5">
														<Button
															type="button"
															size="sm"
															onClick={() => {
																setApproveNote("");
																setApproveTarget(req);
															}}
															className="h-7 gap-1 bg-emerald-600 px-2.5 text-[11px] text-white hover:bg-emerald-700"
														>
															<Check className="size-3" />
															Setujui
														</Button>
														<Button
															type="button"
															size="sm"
															variant="destructive"
															onClick={() => {
																setRejectionReason("");
																setRejectTarget(req);
															}}
															className="h-7 gap-1 px-2.5 text-[11px]"
														>
															<X className="size-3" />
															Tolak
														</Button>
													</div>
												) : (
													<span className="text-[11px] text-slate-400">
														Diproses {formatDateTime(req.reviewedAt)}
													</span>
												)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</section>

				{meta.totalPages > 1 && (
					<div className="flex items-center justify-between text-xs text-slate-500">
						<span>
							Halaman {meta.currentPage} dari {meta.totalPages} (
							{meta.totalData} data)
						</span>
						<div className="flex gap-2">
							<Button
								variant="outline"
								size="sm"
								disabled={page <= 1}
								onClick={() => setPage((p) => p - 1)}
							>
								Sebelumnya
							</Button>
							<Button
								variant="outline"
								size="sm"
								disabled={page >= meta.totalPages}
								onClick={() => setPage((p) => p + 1)}
							>
								Berikutnya
							</Button>
						</div>
					</div>
				)}
			</div>

			{/* Dialog Setujui */}
			<Dialog
				open={Boolean(approveTarget)}
				onOpenChange={(open) => {
					if (!open && !approveMutation.isPending) setApproveTarget(null);
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>Setujui Pengajuan Perubahan?</DialogTitle>
						<DialogDescription>
							Perubahan akan langsung diterapkan ke data siswa secara atomic dan
							dicatat di Activity Log.
						</DialogDescription>
					</DialogHeader>
					{approveTarget && (
						<div className="space-y-3 text-xs">
							<div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
								<p>
									<strong>Siswa:</strong> {approveTarget.profile?.fullName}
								</p>
								<p>
									<strong>Field:</strong>{" "}
									{FIELD_LABELS[approveTarget.fieldName] ??
										approveTarget.fieldName}
								</p>
								<p>
									<strong>Perubahan:</strong> {approveTarget.oldValue || "-"} →{" "}
									<strong>{approveTarget.newValue}</strong>
								</p>
							</div>
							<div className="space-y-1">
								<Label htmlFor="approve-note">Catatan (Opsional)</Label>
								<textarea
									id="approve-note"
									rows={2}
									value={approveNote}
									onChange={(e) => setApproveNote(e.target.value)}
									className="w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-xs dark:border-zinc-800"
								/>
							</div>
						</div>
					)}
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={approveMutation.isPending}
							onClick={() => setApproveTarget(null)}
						>
							Batal
						</Button>
						<Button
							type="button"
							disabled={approveMutation.isPending}
							onClick={() => void handleApprove()}
							className="bg-emerald-600 text-white hover:bg-emerald-700"
						>
							{approveMutation.isPending
								? "Menyetujui..."
								: "Konfirmasi Setujui"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Dialog Tolak */}
			<Dialog
				open={Boolean(rejectTarget)}
				onOpenChange={(open) => {
					if (!open && !rejectMutation.isPending) setRejectTarget(null);
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>Tolak Pengajuan Perubahan</DialogTitle>
						<DialogDescription>
							Admin wajib memberikan alasan penolakan (minimal 5 karakter). Data
							lama siswa tetap dipertahankan.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={(e) => void handleReject(e)} className="space-y-4">
						<div className="space-y-1.5">
							<Label htmlFor="reject-reason">Alasan Penolakan</Label>
							<textarea
								id="reject-reason"
								rows={3}
								required
								minLength={5}
								value={rejectionReason}
								onChange={(e) => setRejectionReason(e.target.value)}
								placeholder="Tuliskan alasan penolakan pengajuan..."
								className="w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-xs dark:border-zinc-800"
							/>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								disabled={rejectMutation.isPending}
								onClick={() => setRejectTarget(null)}
							>
								Batal
							</Button>
							<Button
								type="submit"
								variant="destructive"
								disabled={
									rejectMutation.isPending || rejectionReason.trim().length < 5
								}
							>
								{rejectMutation.isPending ? "Menolak..." : "Tolak Pengajuan"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</main>
	);
}
