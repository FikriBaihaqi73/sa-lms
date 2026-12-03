import {
	BookOpen,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	Edit2,
	Eye,
	EyeOff,
	FileText,
	Lock,
	Plus,
	Trash2,
	Unlock,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LearningModule, ModuleContent } from "../types";
import { sanitizeBookContent } from "../utils/sanitizeBookContent";
import { stripHtmlTags } from "../utils/quillReadState";

interface ModuleCardProps {
	module: LearningModule;
	onEditModule: (module: LearningModule) => void;
	onDeleteModule: (module: LearningModule) => void;
	onTogglePublish: (module: LearningModule) => void;
	onToggleLock: (module: LearningModule) => void;
	onAddContent: (module: LearningModule) => void;
	onEditContent: (content: ModuleContent, module: LearningModule) => void;
	onDeleteContent: (content: ModuleContent, module: LearningModule) => void;
}

export const ModuleCard: React.FC<ModuleCardProps> = ({
	module,
	onEditModule,
	onDeleteModule,
	onTogglePublish,
	onToggleLock,
	onAddContent,
	onEditContent,
	onDeleteContent,
}) => {
	const [isExpanded, setIsExpanded] = useState(false);
	const [pageIndex, setPageIndex] = useState(0);
	const contents = module.moduleContents || [];
	const pages = [
		...(module.description?.trim()
			? [
					{
						id: `${module.id}-chapter-intro`,
						title: module.title,
						content: module.description,
						contentItem: null as ModuleContent | null,
					},
				]
			: []),
		...contents
			.slice()
			.sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0))
			.map((content) => ({
				id: content.id,
				title: content.title,
				content: content.content,
				contentItem: content,
			})),
	];
	const visiblePageIndex = Math.min(pageIndex, Math.max(pages.length - 1, 0));
	const activePage = pages[visiblePageIndex];
	const activeContent = activePage?.contentItem;
	const pageCount = Math.max(pages.length, 1);
	const subjectName = module.class_subject?.subject?.name;
	const className = module.class_subject?.class?.name;
	const classSubjectDisplay =
		subjectName && className
			? `${subjectName} • ${className}`
			: "Mata Pelajaran Kelas";

	return (
		<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
			{/* Module Header Bar */}
			<div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex items-start gap-3.5">
					<button
						type="button"
						onClick={() => setIsExpanded(!isExpanded)}
						className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-400 dark:hover:bg-blue-900/60"
						aria-label={isExpanded ? "Tutup detail modul" : "Buka detail modul"}
					>
						{isExpanded ? (
							<ChevronUp className="size-5" />
						) : (
							<ChevronDown className="size-5" />
						)}
					</button>

					<div>
						<div className="flex flex-wrap items-center gap-2">
							<span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
								Bab {module.display_order ?? "-"}
							</span>

							<span className="rounded-md border border-blue-100 bg-blue-50/80 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
								{classSubjectDisplay}
							</span>

							{module.is_published ? (
								<span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
									<span className="size-1.5 rounded-full bg-emerald-500" />
									Diterbitkan
								</span>
							) : (
								<span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
									<span className="size-1.5 rounded-full bg-slate-400" />
									Draf
								</span>
							)}

							{module.is_locked ? (
								<span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
									<Lock className="size-3" />
									Terkunci
								</span>
							) : (
								<span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300">
									<Unlock className="size-3" />
									Terbuka
								</span>
							)}
						</div>

						<h3 className="mt-2 text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
							{module.title}
						</h3>

						{module.description && !isExpanded && (
							<p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
								{stripHtmlTags(module.description)}
							</p>
						)}

						<div className="mt-2.5 flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
							<span className="inline-flex items-center gap-1.5">
								<BookOpen className="size-3.5 text-blue-500" />
								{pages.length} Halaman Bab
							</span>
						</div>
					</div>
				</div>

				{/* Action Buttons */}
				<div className="flex flex-wrap items-center gap-1.5 self-end sm:self-start">
					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onAddContent(module)}
						className="h-8 gap-1.5 rounded-lg border-blue-200 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-950"
						title="Tambah Halaman"
					>
						<Plus className="size-3.5" />
						<span>Halaman</span>
					</Button>

					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onTogglePublish(module)}
						className="h-8 px-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
						title={module.is_published ? "Tarik ke Draf" : "Publikasikan Modul"}
						aria-label={
							module.is_published ? "Tarik ke Draf" : "Publikasikan Modul"
						}
					>
						{module.is_published ? (
							<EyeOff className="size-3.5" />
						) : (
							<Eye className="size-3.5" />
						)}
					</Button>

					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onToggleLock(module)}
						className="h-8 px-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
						title={module.is_locked ? "Buka Kunci Modul" : "Kunci Modul"}
						aria-label={module.is_locked ? "Buka Kunci Modul" : "Kunci Modul"}
					>
						{module.is_locked ? (
							<Unlock className="size-3.5" />
						) : (
							<Lock className="size-3.5" />
						)}
					</Button>

					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onEditModule(module)}
						className="h-8 px-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
						title="Edit Modul"
						aria-label="Edit Modul"
					>
						<Edit2 className="size-3.5" />
					</Button>

					<Button
						type="button"
						size="sm"
						variant="outline"
						onClick={() => onDeleteModule(module)}
						className="h-8 px-2 text-red-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/50"
						title="Hapus Modul"
						aria-label="Hapus Modul"
					>
						<Trash2 className="size-3.5" />
					</Button>
				</div>
			</div>

			{/* Expanded book reader. Each module content is one page in the chapter. */}
			{isExpanded && (
				<div className="border-t border-slate-200 bg-slate-100/80 p-4 dark:border-slate-800 dark:bg-slate-950/70 sm:p-6">
					<div className="mb-4 flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 dark:text-blue-400">
								Pembaca Bab
							</p>
							<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
								{pages.length} halaman dalam bab ini
							</p>
						</div>
						<Button
							type="button"
							size="sm"
							variant="outline"
							onClick={() => onAddContent(module)}
							className="h-8 gap-1.5 rounded-lg border-blue-200 text-xs font-semibold text-blue-600 dark:border-blue-900 dark:text-blue-400"
						>
							<Plus className="size-3.5" />
							<span>Tambah Halaman</span>
						</Button>
					</div>

					<div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-amber-200 bg-[#fffdf7] shadow-[0_18px_50px_-28px_rgba(15,23,42,0.55)] dark:border-amber-900/50 dark:bg-[#f7f0df]">
						<div className="grid min-h-[360px] md:grid-cols-[18px_minmax(0,1fr)]">
							<div className="hidden bg-gradient-to-r from-amber-900/20 via-amber-800/10 to-transparent md:block" />
							<div className="flex min-w-0 flex-col px-6 py-7 text-stone-800 sm:px-10 sm:py-9">
								<div className="flex items-center justify-between gap-4 border-b border-amber-900/15 pb-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
									<span className="truncate">{module.title}</span>
									<span className="shrink-0">Bab {module.display_order ?? "-"}</span>
								</div>
								{activePage ? (
									<>
										<h4 className="mt-6 font-serif text-2xl font-bold leading-tight sm:text-3xl">
											{activePage.title}
										</h4>
										<div
											className="prose prose-stone mt-5 max-w-none flex-1 whitespace-pre-wrap font-serif text-[15px] leading-8 [&_a]:text-blue-700 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-amber-700/40 [&_blockquote]:pl-4 [&_h1]:font-serif [&_h2]:font-serif [&_h3]:font-serif [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-stone-900 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:text-stone-100 [&_ul]:list-disc [&_ul]:pl-6"
											dangerouslySetInnerHTML={{
												__html: sanitizeBookContent(activePage.content),
											}}
										/>
									</>
								) : (
									<div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
										<FileText className="size-9 text-amber-700/50" />
										<p className="mt-3 font-serif text-lg font-semibold">
											Bab ini belum memiliki halaman
										</p>
										<p className="mt-1 max-w-sm text-sm text-stone-500">
											Tambahkan halaman pertama untuk mulai menyusun isi bab ini.
										</p>
									</div>
								)}
								<div className="mt-8 flex items-center justify-between border-t border-amber-900/15 pt-4">
									{activeContent ? (
										<div className="flex gap-1">
											<Button
												type="button"
												size="sm"
												variant="ghost"
												onClick={() => onEditContent(activeContent, module)}
												aria-label="Ubah halaman"
											>
												<Edit2 className="size-4" />
											</Button>
											<Button
												type="button"
												size="sm"
												variant="ghost"
												onClick={() => onDeleteContent(activeContent, module)}
												aria-label="Hapus halaman"
											>
												<Trash2 className="size-4" />
											</Button>
										</div>
									) : (
										<span className="text-[11px] text-stone-400">
											Halaman pembuka bab
										</span>
									)}
									<span className="font-serif text-xs italic text-stone-500">
										{visiblePageIndex + 1} / {pageCount}
									</span>
								</div>
							</div>
						</div>
					</div>

					<div className="mx-auto mt-4 flex max-w-4xl items-center justify-between">
						<Button
							type="button"
							variant="outline"
							disabled={visiblePageIndex <= 0}
							onClick={() => setPageIndex((current) => Math.max(current - 1, 0))}
							className="gap-1.5"
						>
							<ChevronLeft className="size-4" />
							Sebelumnya
						</Button>
						<div className="flex items-center gap-1.5">
							{pages.map((page, index) => (
								<button
									key={page.id}
									type="button"
									onClick={() => setPageIndex(index)}
									aria-label={`Buka halaman ${index + 1}`}
									aria-current={visiblePageIndex === index ? "page" : undefined}
									className={`size-2 rounded-full transition ${visiblePageIndex === index ? "bg-blue-600" : "bg-slate-300 hover:bg-slate-400 dark:bg-slate-600"}`}
								/>
							))}
						</div>
						<Button
							type="button"
							variant="outline"
							disabled={visiblePageIndex >= pages.length - 1}
							onClick={() =>
								setPageIndex((current) => Math.min(current + 1, pages.length - 1))
							}
							className="gap-1.5"
						>
							Berikutnya
							<ChevronRight className="size-4" />
						</Button>
					</div>
				</div>
			)}
		</div>
	);
};
