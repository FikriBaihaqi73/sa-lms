import {
	CheckCircle2,
	Clock,
	Edit3,
	GraduationCap,
	Lock,
	ShieldAlert,
	User,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import {
	useCreateProfileChangeRequest,
	useMyProfileChangeOverview,
} from "../hooks/useProfileChangeRequests";
import type {
	FieldPermissionRule,
	ProfileChangeRequestItem,
	StudentProfileFieldName,
	StudentProfileOverview,
} from "../types";

function getErrorMessage(error: unknown) {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
}

function getFieldValueDisplay(
	overview: StudentProfileOverview,
	fieldName: StudentProfileFieldName,
): string {
	const p = overview.studentProfile;
	switch (fieldName) {
		case "fullName":
			return p.fullName || "-";
		case "identityNumber":
			return p.identityNumber || "-";
		case "gender":
			return p.gender || "-";
		case "birthPlace":
			return p.birthPlace || "-";
		case "birthDate":
			return p.birthDate || "-";
		case "address":
			return p.address || "-";
		case "phoneNumber":
			return p.phoneNumber || "-";
		case "email":
			return p.email || "-";
		case "photoUrl":
			return p.photoUrl || "-";
		case "studentNumber":
			return p.studentNumber || "-";
		case "departmentId":
			return p.departmentName || "-";
		case "classId":
			return p.className || "-";
		default:
			return "-";
	}
}

function getRawFieldValue(
	overview: StudentProfileOverview,
	fieldName: StudentProfileFieldName,
): string {
	const p = overview.studentProfile;
	const value = p[fieldName as keyof typeof p];
	return typeof value === "string" ? value : "";
}

function StatusBadge({
	status,
}: {
	status: ProfileChangeRequestItem["status"];
}) {
	if (status === "approved") {
		return (
			<span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
				<CheckCircle2 className="size-3" />
				<span>Disetujui</span>
			</span>
		);
	}
	if (status === "rejected") {
		return (
			<span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
				<XCircle className="size-3" />
				<span>Ditolak</span>
			</span>
		);
	}
	return (
		<span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
			<Clock className="size-3" />
			<span>Pending Approval</span>
		</span>
	);
}

export function StudentProfileSection() {
	const overviewQuery = useMyProfileChangeOverview();
	const createRequestMutation = useCreateProfileChangeRequest();

	const [editingRule, setEditingRule] = useState<FieldPermissionRule | null>(
		null,
	);
	const [newValue, setNewValue] = useState("");
	const [reason, setReason] = useState("");

	const overview = overviewQuery.data;

	const openRequestDialog = (rule: FieldPermissionRule) => {
		if (!overview) return;
		setEditingRule(rule);
		setNewValue(getRawFieldValue(overview, rule.fieldName));
		setReason("");
	};

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!editingRule) return;
		try {
			const res = await createRequestMutation.mutateAsync({
				fieldName: editingRule.fieldName,
				newValue,
				reason,
			});
			toast.success(
				res.status === "pending"
					? "Pengajuan perubahan dikirim dan menunggu persetujuan admin."
					: "Data profil berhasil diperbarui.",
			);
			setEditingRule(null);
		} catch (error) {
			toast.error(getErrorMessage(error));
		}
	};

	if (overviewQuery.isPending) {
		return (
			<div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
				Memuat aturan field &amp; status pengajuan profil siswa...
			</div>
		);
	}

	if (!overview) {
		return null;
	}

	const pendingByField = new Map<string, ProfileChangeRequestItem>();
	for (const req of overview.requests) {
		if (req.status === "pending" && !pendingByField.has(req.fieldName)) {
			pendingByField.set(req.fieldName, req);
		}
	}

	const editableRules = overview.rules.filter(
		(r) => r.category !== "system" && r.fieldName !== "photoUrl",
	);

	return (
		<div className="space-y-6">
			{/* Field-Level Permission & Academic Profile */}
			<section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
				<div className="mb-4 flex flex-col gap-1 border-b border-slate-200 pb-3 dark:border-slate-800">
					<h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
						<GraduationCap className="size-5 text-blue-600 dark:text-blue-400" />
						<span>Data Profil Siswa &amp; Hak Edit Field</span>
					</h2>
					<p className="text-xs text-slate-500 dark:text-slate-400">
						Perubahan data akademik (NIS/NISN, Kelas, Jurusan) dan identitas
						memerlukan persetujuan admin. Data lama tetap aktif hingga
						disetujui.
					</p>
				</div>

				<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
					{editableRules.map((rule) => {
						const pendingReq = pendingByField.get(rule.fieldName);
						const currentDisplay = getFieldValueDisplay(
							overview,
							rule.fieldName,
						);

						return (
							<div
								key={rule.fieldName}
								className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
							>
								<div className="space-y-1.5">
									<div className="flex items-center justify-between gap-2">
										<span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
											{rule.category === "academic" ? (
												<GraduationCap className="size-3.5 text-blue-600 dark:text-blue-400" />
											) : (
												<User className="size-3.5 text-slate-500" />
											)}
											<span>{rule.label}</span>
										</span>
										{rule.requiresApproval ? (
											<span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
												<ShieldAlert className="size-3" />
												Butuh Approval
											</span>
										) : (
											<span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
												Edit Langsung
											</span>
										)}
									</div>

									<p className="text-sm font-bold text-slate-900 dark:text-white">
										{currentDisplay}
									</p>
									<p className="text-[11px] text-slate-500">
										Batas edit: {rule.maxEditsPerWindow}x / {rule.windowDays}{" "}
										hari
									</p>

									{pendingReq && (
										<div className="rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
											Menunggu persetujuan untuk nilai baru:{" "}
											<strong>{pendingReq.newValue}</strong>
										</div>
									)}
								</div>

								<div className="mt-3 flex justify-end">
									{!rule.editable ? (
										<span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
											<Lock className="size-3" /> Terkunci
										</span>
									) : (
										<Button
											type="button"
											size="sm"
											variant="outline"
											disabled={Boolean(pendingReq)}
											onClick={() => openRequestDialog(rule)}
											className="h-7 gap-1 text-xs"
										>
											<Edit3 className="size-3" />
											{pendingReq
												? "Sedang Pending"
												: rule.requiresApproval
													? "Ajukan Perubahan"
													: "Ubah Data"}
										</Button>
									)}
								</div>
							</div>
						);
					})}
				</div>
			</section>

			{/* Riwayat Status Pengajuan Perubahan Siswa */}
			<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
				<div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
					<h2 className="text-base font-bold text-slate-900 dark:text-white">
						Riwayat Pengajuan Perubahan Profil
					</h2>
					<p className="text-xs text-slate-500 dark:text-slate-400">
						Pantau status persetujuan admin untuk setiap pengajuan perubahan
						data Anda.
					</p>
				</div>

				{overview.requests.length === 0 ? (
					<div className="p-8 text-center text-xs text-slate-500">
						Belum ada riwayat pengajuan perubahan profil.
					</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[780px] text-left text-xs">
							<thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950">
								<tr>
									<th className="px-4 py-3">Field</th>
									<th className="px-4 py-3">Nilai Lama</th>
									<th className="px-4 py-3">Nilai Diajukan</th>
									<th className="px-4 py-3">Alasan Siswa</th>
									<th className="px-4 py-3">Status</th>
									<th className="px-4 py-3">Catatan / Alasan Penolakan</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-100 dark:divide-slate-800">
								{overview.requests.map((req) => (
									<tr key={req.id}>
										<td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
											{overview.rules.find((r) => r.fieldName === req.fieldName)
												?.label ?? req.fieldName}
										</td>
										<td className="px-4 py-3 text-slate-500">
											{req.oldValue || "-"}
										</td>
										<td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
											{req.newValue || "-"}
										</td>
										<td className="px-4 py-3 text-slate-600 dark:text-slate-300">
											{req.reason || "-"}
										</td>
										<td className="px-4 py-3">
											<StatusBadge status={req.status} />
										</td>
										<td className="px-4 py-3 text-slate-600 dark:text-slate-300">
											{req.status === "rejected"
												? req.rejectionReason || "-"
												: req.status === "approved"
													? "Disetujui & data aktif diperbarui"
													: "Menunggu peninjauan admin"}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>

			{/* Dialog Ajukan Perubahan */}
			<Dialog
				open={Boolean(editingRule)}
				onOpenChange={(open) => {
					if (!open && !createRequestMutation.isPending) setEditingRule(null);
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>
							{editingRule?.requiresApproval
								? `Ajukan Perubahan ${editingRule.label}`
								: `Ubah ${editingRule?.label ?? ""}`}
						</DialogTitle>
						<DialogDescription>
							{editingRule?.validationDescription}
						</DialogDescription>
					</DialogHeader>

					{editingRule && (
						<form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
							<div>
								<Label>Nilai Saat Ini</Label>
								<Input
									value={getFieldValueDisplay(overview, editingRule.fieldName)}
									disabled
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="profile-change-new-value">Nilai Baru</Label>
								{editingRule.fieldName === "departmentId" ? (
									<Select
										id="profile-change-new-value"
										value={newValue}
										onChange={(e) => setNewValue(e.target.value)}
									>
										<option value="">Pilih Jurusan</option>
										{overview.options.departments.map((d) => (
											<option key={d.id} value={d.id}>
												{d.name}
											</option>
										))}
									</Select>
								) : editingRule.fieldName === "classId" ? (
									<Select
										id="profile-change-new-value"
										value={newValue}
										onChange={(e) => setNewValue(e.target.value)}
									>
										<option value="">Pilih Kelas</option>
										{overview.options.classes.map((c) => (
											<option key={c.id} value={c.id}>
												{c.name}
											</option>
										))}
									</Select>
								) : editingRule.fieldName === "gender" ? (
									<Select
										id="profile-change-new-value"
										value={newValue}
										onChange={(e) => setNewValue(e.target.value)}
									>
										<option value="">Pilih Jenis Kelamin</option>
										<option value="Laki-laki">Laki-laki</option>
										<option value="Perempuan">Perempuan</option>
									</Select>
								) : (
									<Input
										id="profile-change-new-value"
										type={
											editingRule.fieldName === "birthDate" ? "date" : "text"
										}
										value={newValue}
										onChange={(e) => setNewValue(e.target.value)}
										required
									/>
								)}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="profile-change-reason">Alasan Perubahan</Label>
								<textarea
									id="profile-change-reason"
									rows={3}
									required
									minLength={3}
									value={reason}
									onChange={(e) => setReason(e.target.value)}
									placeholder="Jelaskan alasan perubahan data ini..."
									className="w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:focus-visible:ring-zinc-300"
								/>
							</div>

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									disabled={createRequestMutation.isPending}
									onClick={() => setEditingRule(null)}
								>
									Batal
								</Button>
								<Button
									type="submit"
									disabled={
										createRequestMutation.isPending ||
										!newValue.trim() ||
										reason.trim().length < 3
									}
									className="bg-blue-600 text-white hover:bg-blue-700"
								>
									{createRequestMutation.isPending
										? "Mengirim..."
										: editingRule.requiresApproval
											? "Kirim Pengajuan"
											: "Simpan Perubahan"}
								</Button>
							</DialogFooter>
						</form>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
