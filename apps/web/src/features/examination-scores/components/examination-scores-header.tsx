import type React from "react";

export const ExaminationScoresHeader: React.FC = () => {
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
		</header>
	);
};
