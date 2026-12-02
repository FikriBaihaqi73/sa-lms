import { Plus } from "lucide-react";
import type React from "react";

interface ExaminationScoresHeaderProps {
	onOpenInputDialog: () => void;
}

export const ExaminationScoresHeader: React.FC<
	ExaminationScoresHeaderProps
> = ({ onOpenInputDialog }) => {
	return (
		<header className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between w-full">
			<div>
				<div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-50/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:border-blue-500/30 dark:bg-blue-950/60 dark:text-blue-400">
					<span>EVALUASI & HASIL AKADEMIK</span>
				</div>
				<h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
					Nilai Ujian (Examination Scores)
				</h1>
				<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
					Daftar siswa peserta ujian beserta pengelolaan nilai, predikat, dan
					audit hasil evaluasi dalam satu halaman terpadu.
				</p>
			</div>

			<div className="flex items-center justify-end sm:shrink-0 sm:ml-auto">
				<button
					type="button"
					onClick={onOpenInputDialog}
					className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-500"
				>
					<Plus className="size-3.5" />
					<span>Input / Koreksi Nilai</span>
				</button>
			</div>
		</header>
	);
};
