import { GraduationCap, Plus } from "lucide-react";
import type React from "react";
import { Button } from "@/components/ui/button";

interface StudyResultsHeaderProps {
	onAddResult: () => void;
}

export const StudyResultsHeader: React.FC<StudyResultsHeaderProps> = ({
	onAddResult,
}) => {
	return (
		<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div className="flex items-center gap-3">
				<div className="flex size-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
					<GraduationCap className="size-6" />
				</div>
				<div>
					<h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
						Hasil Belajar Siswa
					</h1>
					<p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
						Pantau hasil studi, capaian SKS, dan indeks prestasi siswa secara
						terintegrasi per semester.
					</p>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2.5">
				<Button
					type="button"
					onClick={onAddResult}
					className="h-9 gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
				>
					<Plus className="size-4" />
					<span>Tambah Hasil Belajar</span>
				</Button>
			</div>
		</header>
	);
};
