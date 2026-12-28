import { Bell, Calendar, CheckCircle2, MailOpen, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { getNotificationUserFullName, type NotificationItem } from "../types";

interface NotificationDetailDialogProps {
	item: NotificationItem | null;
	onClose: () => void;
	onToggleRead: (item: NotificationItem) => Promise<void>;
	isUpdating?: boolean;
}

function formatDateTime(value?: string | null) {
	if (!value) return "-";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "-";
	return date.toLocaleString("id-ID", {
		dateStyle: "medium",
		timeStyle: "short",
	});
}

export function NotificationDetailDialog({
	item,
	onClose,
	onToggleRead,
	isUpdating = false,
}: NotificationDetailDialogProps) {
	if (!item) return null;

	const recipientName = getNotificationUserFullName(item.users);
	const recipientLabel = recipientName
		? `${recipientName} (${item.users?.email ?? "-"})`
		: (item.users?.email ?? item.user_id);

	return (
		<Dialog
			open={Boolean(item)}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) onClose();
			}}
		>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Bell className="size-5 text-blue-600 dark:text-blue-400" />
						<span>Detail Notifikasi</span>
					</DialogTitle>
					<DialogDescription>
						Informasi lengkap notifikasi dan status pembacaan oleh penerima.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4 text-sm">
					<div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
						<div className="mb-2 flex items-center justify-between gap-2">
							<span
								className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
									item.is_read
										? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
										: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
								}`}
							>
								{item.is_read ? (
									<>
										<CheckCircle2 className="size-3" />
										<span>Sudah Dibaca</span>
									</>
								) : (
									<>
										<MailOpen className="size-3" />
										<span>Belum Dibaca</span>
									</>
								)}
							</span>
							<span className="flex items-center gap-1 text-xs text-slate-500">
								<Calendar className="size-3.5" />
								{formatDateTime(item.created_at)}
							</span>
						</div>

						<h3 className="text-base font-bold text-slate-900 dark:text-white">
							{item.title}
						</h3>
						<p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
							{item.message?.trim() || "Tidak ada isi pesan tambahan."}
						</p>
					</div>

					<div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800 sm:grid-cols-2">
						<div>
							<p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
								Penerima
							</p>
							<p className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
								<User className="size-3.5 shrink-0 text-slate-400" />
								<span className="truncate">{recipientLabel}</span>
							</p>
						</div>
						<div>
							<p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
								Waktu Dibaca
							</p>
							<p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
								{item.is_read ? formatDateTime(item.read_at) : "Belum dibaca"}
							</p>
						</div>
					</div>
				</div>

				<DialogFooter className="gap-2 sm:justify-between">
					<Button
						type="button"
						variant="outline"
						disabled={isUpdating}
						onClick={() => void onToggleRead(item)}
					>
						{item.is_read ? "Tandai Belum Dibaca" : "Tandai Sudah Dibaca"}
					</Button>
					<Button type="button" onClick={onClose}>
						Tutup
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
