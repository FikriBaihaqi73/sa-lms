import {
	BookOpen,
	ChevronDown,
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
								Dokumen Bab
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

					<div className="rounded-lg border border-slate-200 bg-slate-200 p-3 dark:border-slate-800 dark:bg-slate-950 sm:p-6">
						{pages.length > 0 ? (
							<div className="space-y-6">
								{pages.map((page, index) => {
									const contentItem = page.contentItem;
									return (
										<article
										key={page.id}
										data-testid="chapter-page"
										className="mx-auto flex min-h-[900px] w-full max-w-[816px] flex-col bg-white px-8 py-10 text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.16)] ring-1 ring-slate-300 sm:min-h-[1056px] sm:px-16 sm:py-14"
									>
										<div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
											<span className="truncate">{module.title}</span>
											<span className="shrink-0">Bab {module.display_order ?? "-"}</span>
										</div>
										<div className="flex items-start justify-between gap-3">
											<h4 className="mt-8 font-sans text-2xl font-semibold leading-tight sm:text-3xl">
												{page.title}
											</h4>
											{contentItem && (
												<div className="flex shrink-0 gap-1 pt-7">
													<Button type="button" size="sm" variant="ghost" onClick={() => onEditContent(contentItem, module)} aria-label={`Ubah halaman ${index + 1}`}>
														<Edit2 className="size-4" />
													</Button>
													<Button type="button" size="sm" variant="ghost" onClick={() => onDeleteContent(contentItem, module)} aria-label={`Hapus halaman ${index + 1}`}>
														<Trash2 className="size-4" />
													</Button>
												</div>
											)}
										</div>
										<div
											className="prose prose-slate mt-6 max-w-none flex-1 whitespace-pre-wrap font-sans text-base leading-7 [&_a]:text-blue-700 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-slate-900 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:text-white [&_ul]:list-disc [&_ul]:pl-6"
											dangerouslySetInnerHTML={{ __html: sanitizeBookContent(page.content) }}
										/>
										<div className="mt-auto border-t border-slate-200 pt-3 text-center text-xs text-slate-400">
											{index + 1}
										</div>
										</article>
									);
								})}
							</div>
						) : (
							<article data-testid="chapter-page" className="mx-auto flex min-h-[900px] w-full max-w-[816px] flex-col items-center justify-center bg-white p-8 text-center text-slate-500 shadow-sm ring-1 ring-slate-300 sm:min-h-[1056px]">
								<FileText className="size-9 text-slate-300" />
								<p className="mt-3 font-medium">Bab ini belum memiliki halaman</p>
								<p className="mt-1 text-sm">Tambahkan halaman pertama untuk mulai menyusun isi bab ini.</p>
							</article>
						)}
					</div>
				</div>
			)}
		</div>
	);
};
