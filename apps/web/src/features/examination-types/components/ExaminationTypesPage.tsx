import { ChevronDown, Search, Tags } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useExaminationTypes } from "../hooks/useExaminationTypes";
import type { ExaminationType } from "../types";
import { DeleteExaminationTypeDialog } from "./DeleteExaminationTypeDialog";
import { ExaminationTypeDialog } from "./ExaminationTypeDialog";
import { ExaminationTypeHeader } from "./ExaminationTypeHeader";
import { ExaminationTypeStats } from "./ExaminationTypeStats";
import { ExaminationTypesTable } from "./ExaminationTypesTable";

type DialogState =
	| { action: "save"; item?: ExaminationType }
	| { action: "delete"; item: ExaminationType };

export function ExaminationTypesPage() {
	const [dialog, setDialog] = useState<DialogState | null>(null);
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(10);
	const term = useDebounce(search.trim(), 300);
	const { data, isPending, error, refetch } = useExaminationTypes(
		page,
		term,
		limit,
	);
	const needsAll = !!term || (data?.meta.totalPages ?? 0) > 1;
	if (data && page > 1 && page > data.meta.totalPages)
		setPage(Math.max(1, data.meta.totalPages));
	const onClose = () => setDialog(null);
	const onAdd = () => setDialog({ action: "save" });
	function changeSearch(value: string) {
		setSearch(value);
		setPage(1);
	}
	return (
		<main className="min-h-full bg-slate-50 p-4 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100 sm:p-6">
			<div className="mx-auto max-w-7xl space-y-5">
				<ExaminationTypeHeader onAdd={onAdd} />
				{!error && (
					<ExaminationTypeStats
						completeList={needsAll ? undefined : data?.data}
						needsAll={needsAll}
					/>
				)}
				<section aria-label="Jenis ujian institusi" className="space-y-4">
					<div className="flex items-center justify-between gap-3">
						<div className="relative min-w-0 flex-1 sm:max-w-sm">
							<Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" />
							<Input
								type="search"
								aria-label="Cari jenis ujian"
								placeholder="Cari jenis ujian…"
								className="h-10 rounded-xl border-slate-200 bg-white pl-9 shadow-sm dark:border-slate-800 dark:bg-[#111927]"
								value={search}
								onChange={(e) => changeSearch(e.target.value)}
							/>
						</div>
						<div className="relative shrink-0">
							<Select
								aria-label="Ukuran halaman"
								value={limit}
								onChange={(event) => {
									setLimit(Number(event.target.value));
									setPage(1);
								}}
								className="h-10 w-auto cursor-pointer rounded-xl border-slate-200 bg-white pr-8 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-800 dark:bg-[#111927] dark:text-slate-200"
							>
								{[10, 25, 50].map((size) => (
									<option key={size} value={size}>
										{size} per halaman
									</option>
								))}
							</Select>
							<ChevronDown
								aria-hidden
								className="pointer-events-none absolute top-3 right-3 size-4 text-slate-500"
							/>
						</div>
					</div>
					<div className="sm:overflow-hidden sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:shadow-sm dark:sm:border-slate-800 dark:sm:bg-[#111927]">
						{isPending ? (
							<div
								role="status"
								aria-label="Memuat jenis ujian"
								aria-busy="true"
								className="space-y-3 sm:p-5"
							>
								{["a", "b", "c", "d"].map((key) => (
									<Skeleton key={key} className="h-16 rounded-xl" />
								))}
							</div>
						) : error ? (
							<div role="alert" className="space-y-3 p-8 text-center">
								<p>Daftar jenis ujian gagal dimuat.</p>
								<p className="text-sm wrap-anywhere">{error.message}</p>
								<Button variant="outline" onClick={() => void refetch()}>
									Coba lagi
								</Button>
							</div>
						) : data.data.length ? (
							<ExaminationTypesTable
								{...data}
								onEdit={(item) => setDialog({ action: "save", item })}
								onDelete={(item) => setDialog({ action: "delete", item })}
								onPage={setPage}
							/>
						) : (
							<div className="space-y-3 px-4 py-12 text-center">
								<Tags className="mx-auto size-8 text-slate-400" />
								<h2 className="font-semibold">
									{term
										? "Tidak ada hasil yang cocok"
										: "Belum ada jenis ujian"}
								</h2>
								{term ? (
									<Button variant="outline" onClick={() => changeSearch("")}>
										Hapus pencarian
									</Button>
								) : (
									<Button
										variant="link"
										className="text-blue-600 dark:text-blue-400"
										onClick={onAdd}
									>
										Tambah jenis ujian pertama
									</Button>
								)}
							</div>
						)}
					</div>
				</section>
			</div>
			{dialog?.action === "save" && (
				<ExaminationTypeDialog
					item={dialog.item}
					onClose={onClose}
					onSaved={() => {
						if (!dialog.item) changeSearch("");
						toast.success(
							dialog.item
								? "Jenis ujian diperbarui."
								: "Jenis ujian ditambahkan.",
						);
						onClose();
					}}
				/>
			)}
			{dialog?.action === "delete" && (
				<DeleteExaminationTypeDialog
					item={dialog.item}
					onClose={onClose}
					onDeleted={() => {
						toast.success("Jenis ujian dihapus.");
						onClose();
					}}
				/>
			)}
		</main>
	);
}
