import { Plus, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ExaminationTypeHeader({ onAdd }: { onAdd: () => void }) {
	return (
		<header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<div className="flex items-center gap-3">
				<div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
					<Tags className="size-6" aria-hidden />
				</div>
				<div>
					<h1 className="text-xl font-bold tracking-tight sm:text-2xl">
						Jenis Ujian
					</h1>
					<p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
						Kelola pilihan jenis untuk ujian dan tugas ujian di institusi Anda.
					</p>
				</div>
			</div>
			<Button
				className="h-10 rounded-xl bg-blue-600 text-white hover:bg-blue-700"
				onClick={onAdd}
			>
				<Plus />
				Tambah Jenis Ujian
			</Button>
		</header>
	);
}
