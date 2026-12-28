import {
	Bell,
	BellOff,
	CheckCheck,
	Edit2,
	Eye,
	MailOpen,
	Plus,
	RotateCcw,
	Search,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/useDebounce";
import { ApiError } from "@/lib/api";
import {
	useCreateNotifications,
	useDeleteNotification,
	useMarkAllNotificationsAsRead,
	useNotificationRecipients,
	useNotificationStats,
	useNotifications,
	useUpdateNotification,
} from "../hooks/useNotifications";
import type { NotificationFormValues } from "../schemas/notificationSchema";
import { getNotificationUserFullName, type NotificationItem } from "../types";
import { NotificationDetailDialog } from "./NotificationDetailDialog";
import { NotificationDialog } from "./NotificationDialog";

type ReadFilter = "all" | "unread" | "read";

function errorMessage(error: unknown) {
	return error instanceof ApiError
		? error.message
		: error instanceof Error
			? error.message
			: "Terjadi kesalahan. Silakan coba lagi.";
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

export function NotificationsPage() {
	const [search, setSearch] = useState("");
	const [readFilter, setReadFilter] = useState<ReadFilter>("all");
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);

	const [dialogTarget, setDialogTarget] = useState<
		NotificationItem | null | undefined
	>(undefined);
	const [detailTarget, setDetailTarget] = useState<NotificationItem | null>(
		null,
	);
	const [deleteTarget, setDeleteTarget] = useState<NotificationItem | null>(
		null,
	);

	const debouncedSearch = useDebounce(search, 350);
	const isReadParam = readFilter === "all" ? undefined : readFilter === "read";

	const listQuery = useNotifications({
		page,
		limit,
		search: debouncedSearch,
		isRead: isReadParam,
	});
	const statsQuery = useNotificationStats();
	const recipientsQuery = useNotificationRecipients(dialogTarget === null);

	const createMutation = useCreateNotifications();
	const updateMutation = useUpdateNotification();
	const markAllReadMutation = useMarkAllNotificationsAsRead();
	const deleteMutation = useDeleteNotification();

	const rows = listQuery.data?.data ?? [];
	const meta = listQuery.data?.meta ?? {
		total: 0,
		page,
		limit,
		totalPages: 0,
	};
	const stats = statsQuery.data ?? { total: 0, unread: 0, read: 0 };
	const hasFilter = Boolean(search.trim() || readFilter !== "all");

	const handleSave = async (values: NotificationFormValues) => {
		try {
			if (dialogTarget) {
				await updateMutation.mutateAsync({
					id: dialogTarget.id,
					input: {
						title: values.title,
						message: values.message ?? "",
						isRead: values.isRead,
					},
				});
				toast.success("Notifikasi berhasil diperbarui.");
			} else {
				const created = await createMutation.mutateAsync({
					userIds: values.userIds,
					title: values.title,
					message: values.message,
					isRead: false,
				});
				toast.success(
					`Berhasil mengirim ${created.length} notifikasi ke penerima.`,
				);
			}
			setDialogTarget(undefined);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleToggleRead = async (item: NotificationItem) => {
		try {
			const updated = await updateMutation.mutateAsync({
				id: item.id,
				input: {
					isRead: !item.is_read,
				},
			});
			if (detailTarget?.id === item.id) {
				setDetailTarget(updated);
			}
			toast.success(
				updated.is_read
					? "Notifikasi ditandai sudah dibaca."
					: "Notifikasi ditandai belum dibaca.",
			);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleMarkAllAsRead = async () => {
		try {
			const res = await markAllReadMutation.mutateAsync(undefined);
			toast.success(`${res.updatedCount} notifikasi ditandai sudah dibaca.`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const handleDelete = async () => {
		if (!deleteTarget) return;
		try {
			await deleteMutation.mutateAsync(deleteTarget.id);
			setDeleteTarget(null);
			toast.success("Notifikasi berhasil dihapus.");
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};

	const resetFilters = () => {
		setSearch("");
		setReadFilter("all");
		setPage(1);
	};

	return (
		<main className="min-h-[calc(100vh-4rem)] bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-[1600px] space-y-4">
				{/* Header */}
				<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex items-center gap-3">
						<div className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
							<Bell className="size-6" />
						</div>
						<div>
							<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
								Notifikasi
							</h1>
							<p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
								Kelola dan kirim notifikasi kepada pengguna sistem secara
								terpusat.
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Button
							type="button"
							variant="outline"
							disabled={stats.unread === 0 || markAllReadMutation.isPending}
							className="h-9 gap-2 rounded-xl px-4 text-xs font-semibold"
							onClick={() => void handleMarkAllAsRead()}
						>
							<CheckCheck className="size-4" />
							<span>Tandai Semua Dibaca</span>
						</Button>
						<Button
							type="button"
							className="h-9 gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
							onClick={() => setDialogTarget(null)}
						>
							<Plus className="size-4" />
							<span>Kirim Notifikasi</span>
						</Button>
					</div>
				</header>

				{/* Kartu Statistik */}
				<section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
						<div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
							<Bell className="size-5" />
						</div>
						<div>
							<p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
								Total Notifikasi
							</p>
							<p className="text-2xl font-bold text-slate-900 dark:text-white">
								{statsQuery.isPending ? "-" : stats.total}
							</p>
						</div>
					</div>

					<div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
						<div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
							<MailOpen className="size-5" />
						</div>
						<div>
							<p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
								Belum Dibaca
							</p>
							<p className="text-2xl font-bold text-slate-900 dark:text-white">
								{statsQuery.isPending ? "-" : stats.unread}
							</p>
						</div>
					</div>

					<div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
						<div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
							<CheckCheck className="size-5" />
						</div>
						<div>
							<p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
								Sudah Dibaca
							</p>
							<p className="text-2xl font-bold text-slate-900 dark:text-white">
								{statsQuery.isPending ? "-" : stats.read}
							</p>
						</div>
					</div>
				</section>

				{/* Filter Bar */}
				<section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-end">
					<div className="flex-1">
						<label
							htmlFor="notification-search"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
						>
							Pencarian
						</label>
						<div className="relative">
							<Search className="absolute left-3 top-2.5 size-4 text-slate-400" />
							<input
								id="notification-search"
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setPage(1);
								}}
								placeholder="Cari judul, pesan, atau penerima..."
								className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
							/>
						</div>
					</div>

					<div className="w-full md:w-52">
						<label
							htmlFor="notification-read-filter"
							className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500"
						>
							Status Baca
						</label>
						<select
							id="notification-read-filter"
							value={readFilter}
							onChange={(e) => {
								setReadFilter(e.target.value as ReadFilter);
								setPage(1);
							}}
							className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950"
						>
							<option value="all">Semua Status</option>
							<option value="unread">Belum Dibaca</option>
							<option value="read">Sudah Dibaca</option>
						</select>
					</div>

					<button
						type="button"
						onClick={resetFilters}
						aria-label="Reset Filter"
						title="Reset Filter"
						className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:hover:bg-slate-800"
					>
						<RotateCcw className="size-4" />
					</button>
				</section>

				{/* Daftar Notifikasi */}
				<section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
					{listQuery.isError ? (
						<div className="p-12 text-center text-sm text-rose-600">
							{errorMessage(listQuery.error)}
							<div className="mt-3">
								<Button
									variant="outline"
									onClick={() => void listQuery.refetch()}
								>
									Coba Lagi
								</Button>
							</div>
						</div>
					) : listQuery.isPending ? (
						<div className="space-y-3 p-5">
							{[1, 2, 3, 4].map((idx) => (
								<div
									key={idx}
									className="h-14 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60"
								/>
							))}
						</div>
					) : rows.length === 0 ? (
						<div className="p-12 text-center">
							<BellOff className="mx-auto size-10 text-slate-400" />
							<p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
								{hasFilter
									? "Notifikasi tidak ditemukan"
									: "Belum ada notifikasi"}
							</p>
							<p className="mt-1 text-xs text-slate-500">
								{hasFilter
									? "Coba ubah kata kunci atau filter status baca."
									: "Klik tombol Kirim Notifikasi untuk membuat notifikasi baru."}
							</p>
						</div>
					) : (
						<div className="overflow-x-auto">
							<table className="w-full min-w-[900px] text-left text-xs">
								<thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950">
									<tr>
										<th className="px-4 py-3">Notifikasi</th>
										<th className="px-4 py-3">Penerima</th>
										<th className="px-4 py-3">Status</th>
										<th className="px-4 py-3">Waktu Kirim</th>
										<th className="px-4 py-3 text-right">Aksi</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
									{rows.map((item) => {
										const recipientName = getNotificationUserFullName(
											item.users,
										);
										return (
											<tr
												key={item.id}
												className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
											>
												<td className="max-w-md px-4 py-3">
													<p className="font-semibold text-slate-900 dark:text-white">
														{item.title}
													</p>
													<p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
														{item.message?.trim() || "Tidak ada pesan tambahan"}
													</p>
												</td>
												<td className="px-4 py-3">
													<p className="font-medium text-slate-800 dark:text-slate-200">
														{recipientName || item.users?.email || "-"}
													</p>
													{recipientName && item.users?.email && (
														<p className="text-[11px] text-slate-500">
															{item.users.email}
														</p>
													)}
												</td>
												<td className="px-4 py-3">
													<span
														className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
															item.is_read
																? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
																: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
														}`}
													>
														{item.is_read ? "Sudah Dibaca" : "Belum Dibaca"}
													</span>
												</td>
												<td className="px-4 py-3 text-slate-600 dark:text-slate-300">
													{formatDateTime(item.created_at)}
												</td>
												<td className="px-4 py-3 text-right whitespace-nowrap">
													<div className="flex items-center justify-end gap-1.5">
														<Button
															type="button"
															size="sm"
															variant="outline"
															disabled={updateMutation.isPending}
															onClick={() => void handleToggleRead(item)}
															className="h-7 px-2.5 text-[11px]"
														>
															{item.is_read
																? "Tandai Belum Dibaca"
																: "Tandai Dibaca"}
														</Button>
														<button
															type="button"
															onClick={() => setDetailTarget(item)}
															title="Lihat Detail"
															aria-label="Lihat Detail"
															className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
														>
															<Eye className="size-3.5" />
														</button>
														<button
															type="button"
															onClick={() => setDialogTarget(item)}
															title="Ubah"
															aria-label="Ubah"
															className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
														>
															<Edit2 className="size-3.5" />
														</button>
														<button
															type="button"
															onClick={() => setDeleteTarget(item)}
															title="Hapus"
															aria-label="Hapus"
															className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:hover:bg-rose-950/40"
														>
															<Trash2 className="size-3.5" />
														</button>
													</div>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					)}
				</section>

				{/* Pagination */}
				{meta.total > 0 && (
					<div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
						<div className="flex items-center gap-2">
							<span>Total {meta.total} notifikasi</span>
							<select
								aria-label="Jumlah data per halaman"
								value={limit}
								onChange={(e) => {
									setLimit(Number(e.target.value));
									setPage(1);
								}}
								className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-800 dark:bg-slate-900"
							>
								{[10, 25, 50, 100].map((count) => (
									<option key={count} value={count}>
										{count} / halaman
									</option>
								))}
							</select>
						</div>

						{meta.totalPages > 1 && (
							<div className="flex items-center gap-2">
								<Button
									variant="outline"
									size="sm"
									disabled={page <= 1}
									onClick={() => setPage((p) => p - 1)}
								>
									Sebelumnya
								</Button>
								<span>
									Halaman {meta.page} dari {meta.totalPages}
								</span>
								<Button
									variant="outline"
									size="sm"
									disabled={page >= meta.totalPages}
									onClick={() => setPage((p) => p + 1)}
								>
									Berikutnya
								</Button>
							</div>
						)}
					</div>
				)}
			</div>

			<NotificationDialog
				open={dialogTarget !== undefined}
				item={dialogTarget}
				recipients={recipientsQuery.data ?? []}
				isRecipientsLoading={recipientsQuery.isPending}
				isSaving={createMutation.isPending || updateMutation.isPending}
				onClose={() => setDialogTarget(undefined)}
				onSave={handleSave}
			/>

			<NotificationDetailDialog
				item={detailTarget}
				onClose={() => setDetailTarget(null)}
				onToggleRead={handleToggleRead}
				isUpdating={updateMutation.isPending}
			/>

			{deleteTarget && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
					<div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
						<h2 className="text-base font-bold text-slate-900 dark:text-white">
							Hapus notifikasi?
						</h2>
						<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
							Notifikasi <strong>{deleteTarget.title}</strong> akan dihapus
							secara permanen.
						</p>
						<div className="mt-5 flex justify-end gap-2">
							<Button
								type="button"
								variant="outline"
								onClick={() => setDeleteTarget(null)}
							>
								Batal
							</Button>
							<Button
								type="button"
								variant="destructive"
								disabled={deleteMutation.isPending}
								onClick={() => void handleDelete()}
							>
								Hapus
							</Button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
