import { ChartPie, CheckCircle2, FileClock, Tags } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useExaminationTypeOptions } from "../hooks/useExaminationTypes";
import type { ExaminationType } from "../types";

export function ExaminationTypeStats({
	completeList,
	needsAll,
}: {
	completeList?: ExaminationType[];
	needsAll: boolean;
}) {
	const options = useExaminationTypeOptions(needsAll);
	const types = completeList ?? options.data;
	if (!completeList && options.error) {
		return (
			<p role="alert" className="rounded-xl border p-4 text-sm">
				Ringkasan jenis ujian gagal dimuat.{" "}
				<button
					type="button"
					className="font-semibold text-blue-600 underline dark:text-blue-400"
					onClick={() => void options.refetch()}
				>
					Coba lagi
				</button>
			</p>
		);
	}
	const total = types?.length ?? 0;
	const described =
		types?.filter((type) => type.description?.trim()).length ?? 0;
	const cards = [
		{
			label: "Total jenis ujian",
			value: total,
			Icon: Tags,
			color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400",
		},
		{
			label: "Dengan deskripsi",
			value: described,
			Icon: CheckCircle2,
			color:
				"bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
		},
		{
			label: "Tanpa deskripsi",
			value: total - described,
			Icon: FileClock,
			color:
				"bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
		},
		{
			label: "Kelengkapan deskripsi",
			value: total ? `${Math.round((described * 100) / total)}%` : "—",
			Icon: ChartPie,
			color:
				"bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400",
		},
	];
	return (
		<dl
			aria-label="Ringkasan jenis ujian"
			className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
		>
			{cards.map(({ label, value, Icon, color }) => (
				<div
					key={label}
					className="relative flex flex-col justify-center rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-[#111927] sm:p-4"
				>
					<dt className="text-xs font-medium text-slate-600 dark:text-slate-400 sm:pr-10">
						{label}
						<span
							className={`absolute right-3 bottom-3 grid size-8 place-items-center rounded-xl sm:top-1/2 sm:right-4 sm:size-10 sm:-translate-y-1/2 ${color}`}
						>
							<Icon aria-hidden className="size-4 sm:size-5" />
						</span>
					</dt>
					<dd className="mt-1 text-2xl font-bold tabular-nums tracking-tight">
						{types ? value : <Skeleton className="h-8 w-12" />}
					</dd>
				</div>
			))}
		</dl>
	);
}
