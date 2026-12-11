import { ArrowRight, BookOpen, Eye, EyeOff, Lock, Unlock } from "lucide-react";
import type React from "react";
import { Button } from "@/components/ui/button";
import type { LearningModule } from "../types";
import { stripHtmlTags } from "../utils/quillReadState";

interface ModuleCardProps {
	module: LearningModule;
	onOpen: (module: LearningModule) => void;
	onEditModule: (module: LearningModule) => void;
	onDeleteModule: (module: LearningModule) => void;
	onTogglePublish: (module: LearningModule) => void;
	onToggleLock: (module: LearningModule) => void;
}

export const ModuleCard: React.FC<ModuleCardProps> = ({
	module,
	onOpen,
	onEditModule,
	onDeleteModule,
	onTogglePublish,
	onToggleLock,
}) => {
	const classSubject = [module.class_subject?.subject?.name, module.class_subject?.class?.name]
		.filter(Boolean)
		.join(" · ");

	const openBook = () => onOpen(module);
	return (
		<article
			onClick={openBook}
			onKeyDown={(event) => {
				if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
					event.preventDefault();
					openBook();
				}
			}}
			tabIndex={0}
			role="link"
			aria-label={`Buka buku ${module.title}`}
			className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600"
		>
			<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<div className="min-w-0">
					<div className="mb-2 flex flex-wrap items-center gap-2">
						<span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
							{classSubject || "Mata Pelajaran Kelas"}
						</span>
						<span className="text-xs text-slate-500">Buku {module.display_order ?? "—"}</span>
						<span className="text-xs text-slate-500">{module.moduleContents?.length ?? 0} bab</span>
						<span className="text-xs text-slate-600 dark:text-slate-300">{module.is_published ? "Diterbitkan" : "Draf"}</span>
						{module.is_locked && <span className="text-xs text-slate-600 dark:text-slate-300">Terkunci</span>}
					</div>
					<div className="text-left">
						<h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{module.title}</h2>
						{module.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{stripHtmlTags(module.description)}</p>}
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-2" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
					<Button type="button" variant="outline" size="sm" onClick={openBook} className="gap-2"> <BookOpen className="size-4" />Buka buku<ArrowRight className="size-4" /></Button>
					<Button type="button" variant="outline" size="sm" onClick={() => onTogglePublish(module)} aria-label={module.is_published ? "Tarik ke Draf" : "Publikasikan Buku"} title={module.is_published ? "Tarik ke Draf" : "Publikasikan Buku"}>{module.is_published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Button>
					<Button type="button" variant="outline" size="sm" onClick={() => onToggleLock(module)} aria-label={module.is_locked ? "Buka Kunci Buku" : "Kunci Buku"} title={module.is_locked ? "Buka Kunci Buku" : "Kunci Buku"}>{module.is_locked ? <Unlock className="size-4" /> : <Lock className="size-4" />}</Button>
					<Button type="button" variant="outline" size="sm" onClick={() => onEditModule(module)}>Edit</Button>
					<Button type="button" variant="outline" size="sm" onClick={() => onDeleteModule(module)}>Hapus</Button>
				</div>
			</div>
		</article>
	);
};
