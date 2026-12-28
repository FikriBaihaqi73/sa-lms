import { zodResolver } from "@hookform/resolvers/zod";
import { BellPlus, Search, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import {
	type NotificationFormValues,
	notificationFormSchema,
} from "../schemas/notificationSchema";
import {
	getNotificationUserFullName,
	type NotificationItem,
	type NotificationRecipientOption,
} from "../types";

interface NotificationDialogProps {
	open: boolean;
	item?: NotificationItem | null;
	recipients: NotificationRecipientOption[];
	isRecipientsLoading?: boolean;
	isSaving: boolean;
	onClose: () => void;
	onSave: (values: NotificationFormValues) => Promise<void>;
}

const defaults: NotificationFormValues = {
	userIds: [],
	title: "",
	message: "",
	isRead: false,
};

export function NotificationDialog({
	open,
	item,
	recipients,
	isRecipientsLoading = false,
	isSaving,
	onClose,
	onSave,
}: NotificationDialogProps) {
	const [recipientSearch, setRecipientSearch] = useState("");
	const {
		register,
		handleSubmit,
		reset,
		control,
		setValue,
		formState: { errors },
	} = useForm<NotificationFormValues>({
		resolver: zodResolver(notificationFormSchema),
		defaultValues: defaults,
	});

	const selectedUserIds = useWatch({ control, name: "userIds" }) ?? [];

	useEffect(() => {
		if (!open) return;
		setRecipientSearch("");
		reset(
			item
				? {
						userIds: [item.user_id],
						title: item.title,
						message: item.message ?? "",
						isRead: item.is_read,
					}
				: defaults,
		);
	}, [item, open, reset]);

	const filteredRecipients = useMemo(() => {
		const q = recipientSearch.trim().toLowerCase();
		if (!q) return recipients;
		return recipients.filter(
			(r) =>
				r.label.toLowerCase().includes(q) ||
				(r.roleName ?? "").toLowerCase().includes(q),
		);
	}, [recipients, recipientSearch]);

	const toggleRecipient = (id: string) => {
		const next = selectedUserIds.includes(id)
			? selectedUserIds.filter((itemId) => itemId !== id)
			: [...selectedUserIds, id];
		setValue("userIds", next, { shouldValidate: true });
	};

	const toggleAllFiltered = () => {
		const filteredIds = filteredRecipients.map((r) => r.id);
		const allSelected =
			filteredIds.length > 0 &&
			filteredIds.every((id) => selectedUserIds.includes(id));
		if (allSelected) {
			setValue(
				"userIds",
				selectedUserIds.filter((id) => !filteredIds.includes(id)),
				{ shouldValidate: true },
			);
		} else {
			setValue(
				"userIds",
				Array.from(new Set([...selectedUserIds, ...filteredIds])),
				{ shouldValidate: true },
			);
		}
	};

	const editFullName = getNotificationUserFullName(item?.users);
	const recipientNameForEdit = item
		? editFullName
			? `${editFullName} (${item.users?.email ?? "-"})`
			: (item.users?.email ?? item.user_id)
		: "";

	return (
		<Dialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen && !isSaving) onClose();
			}}
		>
			<DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<BellPlus className="size-5 text-blue-600 dark:text-blue-400" />
						<span>{item ? "Ubah Notifikasi" : "Kirim Notifikasi Baru"}</span>
					</DialogTitle>
					<DialogDescription>
						{item
							? "Perbarui judul, isi pesan, atau status baca notifikasi."
							: "Pilih satu atau beberapa pengguna penerima untuk mengirimkan notifikasi."}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={handleSubmit((values) => void onSave(values))}
					className="space-y-4"
				>
					{item ? (
						<div>
							<Label>Penerima</Label>
							<Input value={recipientNameForEdit} disabled />
						</div>
					) : (
						<div className="space-y-2">
							<div className="flex items-center justify-between gap-2">
								<Label className="flex items-center gap-1.5">
									<Users className="size-3.5 text-slate-500" />
									<span>Penerima ({selectedUserIds.length} dipilih)</span>
								</Label>
								{filteredRecipients.length > 0 && (
									<button
										type="button"
										onClick={toggleAllFiltered}
										className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
									>
										{filteredRecipients.every((r) =>
											selectedUserIds.includes(r.id),
										)
											? "Batalkan Pilihan"
											: "Pilih Semua"}
									</button>
								)}
							</div>

							<div className="relative">
								<Search className="absolute left-3 top-2.5 size-3.5 text-slate-400" />
								<Input
									value={recipientSearch}
									onChange={(e) => setRecipientSearch(e.target.value)}
									placeholder="Cari nama atau email penerima..."
									className="pl-8 text-xs"
								/>
							</div>

							<div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-950">
								{isRecipientsLoading ? (
									<p className="py-3 text-center text-xs text-slate-500">
										Memuat daftar pengguna...
									</p>
								) : filteredRecipients.length === 0 ? (
									<p className="py-3 text-center text-xs text-slate-500">
										Pengguna tidak ditemukan.
									</p>
								) : (
									filteredRecipients.map((recipient) => (
										<label
											key={recipient.id}
											className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-slate-900"
										>
											<span className="flex min-w-0 items-center gap-2">
												<input
													type="checkbox"
													checked={selectedUserIds.includes(recipient.id)}
													onChange={() => toggleRecipient(recipient.id)}
													className="size-3.5 rounded border-slate-300 accent-blue-600"
												/>
												<span className="truncate text-slate-800 dark:text-slate-100">
													{recipient.label}
												</span>
											</span>
											{recipient.roleName && (
												<span className="shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
													{recipient.roleName}
												</span>
											)}
										</label>
									))
								)}
							</div>
							{errors.userIds && (
								<p className="text-xs text-rose-500">
									{errors.userIds.message}
								</p>
							)}
						</div>
					)}

					<div className="space-y-1.5">
						<Label htmlFor="notification-title">Judul Notifikasi</Label>
						<Input
							id="notification-title"
							placeholder="Contoh: Jadwal Ujian Semester Telah Terbit"
							{...register("title")}
						/>
						{errors.title && (
							<p className="text-xs text-rose-500">{errors.title.message}</p>
						)}
					</div>

					<div className="space-y-1.5">
						<Label htmlFor="notification-message">Pesan (Opsional)</Label>
						<textarea
							id="notification-message"
							rows={4}
							placeholder="Tulis detail pesan notifikasi untuk penerima..."
							{...register("message")}
							className="w-full rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-950 dark:border-zinc-800 dark:focus-visible:ring-zinc-300"
						/>
						{errors.message && (
							<p className="text-xs text-rose-500">{errors.message.message}</p>
						)}
					</div>

					{item && (
						<label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
							<input
								type="checkbox"
								{...register("isRead")}
								className="size-4 rounded border-slate-300 accent-blue-600"
							/>
							<span>Tandai sudah dibaca</span>
						</label>
					)}

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={isSaving}
							onClick={onClose}
						>
							Batal
						</Button>
						<Button
							type="submit"
							disabled={isSaving}
							className="bg-blue-600 text-white hover:bg-blue-700"
						>
							{isSaving
								? "Menyimpan..."
								: item
									? "Simpan Perubahan"
									: "Kirim Notifikasi"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
