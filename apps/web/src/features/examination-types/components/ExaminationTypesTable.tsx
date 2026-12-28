import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildPaginationItems } from "@/lib/pagination";
import type { ExaminationType, ExaminationTypePage } from "../types";

interface Props extends ExaminationTypePage {
	onEdit: (row: ExaminationType) => void;
	onDelete: (row: ExaminationType) => void;
	onPage: (page: number) => void;
}

export function ExaminationTypesTable({
	data,
	meta,
	onEdit,
	onDelete,
	onPage,
}: Props) {
	const { currentPage, totalData, perPage, totalPages } = meta;
	const pages = buildPaginationItems(currentPage, totalPages);
	const offset = (currentPage - 1) * perPage;
	return (
		<>
			<table
				aria-label="Daftar jenis ujian"
				className="block w-full table-fixed text-left text-sm sm:table"
			>
				<thead className="hidden border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300 sm:table-header-group">
					<tr>
						<th scope="col" className="w-[30%] px-5 py-3 font-semibold">
							Nama
						</th>
						<th scope="col" className="px-4 py-3 font-semibold">
							Deskripsi
						</th>
						<th scope="col" className="w-48 px-6 py-3 text-right font-semibold">
							Aksi
						</th>
					</tr>
				</thead>
				<tbody className="grid gap-3 sm:table-row-group sm:divide-y sm:divide-slate-200 dark:sm:divide-slate-800">
					{data.map((row) => (
						<tr
							key={row.id}
							className="grid min-w-0 gap-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111927] sm:table-row sm:rounded-none sm:border-0 sm:hover:bg-slate-50 dark:sm:hover:bg-slate-800/50"
						>
							<th
								scope="row"
								className="min-w-0 font-semibold wrap-anywhere sm:px-5 sm:py-4"
							>
								{row.name}
							</th>
							<td className="min-w-0 whitespace-pre-wrap text-slate-600 wrap-anywhere dark:text-slate-400 sm:px-4 sm:py-4">
								{row.description?.trim() || "Tanpa deskripsi"}
							</td>
							<td className="sm:px-3 sm:py-3">
								<div className="flex justify-end gap-1 max-sm:mt-2 max-sm:border-t max-sm:pt-2">
									<Button
										size="sm"
										variant="ghost"
										className="max-sm:h-10"
										onClick={() => onEdit(row)}
									>
										<Pencil />
										Ubah
									</Button>
									<Button
										size="sm"
										variant="ghost"
										className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50 max-sm:h-10"
										onClick={() => onDelete(row)}
									>
										<Trash2 />
										Hapus
									</Button>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
			<footer className="flex flex-col items-center justify-between gap-3 py-4 text-xs text-slate-600 tabular-nums dark:text-slate-400 sm:border-t sm:border-slate-200 sm:px-5 dark:sm:border-slate-800 md:flex-row">
				<p aria-live="polite">
					Menampilkan{" "}
					<strong className="font-semibold text-slate-900 dark:text-slate-100">
						{offset + 1}–{offset + data.length}
					</strong>{" "}
					dari{" "}
					<strong className="font-semibold text-slate-900 dark:text-slate-100">
						{totalData}
					</strong>{" "}
					jenis ujian
				</p>
				<nav
					aria-label="Halaman jenis ujian"
					className="flex max-w-full min-w-0 items-center justify-center gap-1 sm:gap-1.5"
				>
					<Button
						size="icon"
						variant="outline"
						className="size-9 rounded-lg"
						aria-label="Halaman sebelumnya"
						disabled={currentPage <= 1}
						onClick={() => onPage(currentPage - 1)}
					>
						<ChevronLeft />
					</Button>
					{pages.map((page, index) =>
						page === "ellipsis" ? (
							<span
								key={index === 1 ? "before" : "after"}
								aria-hidden
								className="px-1 text-slate-400"
							>
								…
							</span>
						) : (
							<Button
								key={page}
								size="sm"
								variant="outline"
								aria-label={`Halaman ${page}`}
								aria-current={page === currentPage ? "page" : undefined}
								className="size-9 rounded-lg px-0 tabular-nums sm:w-auto sm:min-w-9 sm:px-2 aria-[current=page]:border-blue-600 aria-[current=page]:bg-blue-600 aria-[current=page]:text-white"
								onClick={() => onPage(page)}
							>
								{page}
							</Button>
						),
					)}
					<Button
						size="icon"
						variant="outline"
						className="size-9 rounded-lg"
						aria-label="Halaman berikutnya"
						disabled={currentPage >= totalPages}
						onClick={() => onPage(currentPage + 1)}
					>
						<ChevronRight />
					</Button>
				</nav>
			</footer>
		</>
	);
}
