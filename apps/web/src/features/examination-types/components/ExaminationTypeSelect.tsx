import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useExaminationTypeOptions } from "../hooks/useExaminationTypes";

export function ExaminationTypeSelect({
	filter = false,
	className,
	...props
}: ComponentProps<typeof Select> & { filter?: boolean }) {
	const { data, isPending, error, refetch } = useExaminationTypeOptions();
	return (
		<>
			<div className="relative min-w-0">
				<Select
					{...props}
					disabled={isPending || !!error}
					className={cn(
						"h-10 w-full truncate rounded-xl border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-[#0c1322] dark:text-slate-200",
						className,
						"pr-8",
					)}
				>
					<option value="">
						{isPending
							? "Memuat jenis ujian…"
							: filter
								? "Semua Jenis Ujian"
								: "Tanpa jenis ujian"}
					</option>
					{data?.map((type) => (
						<option key={type.id} value={type.id}>
							{type.name}
						</option>
					))}
				</Select>
				<ChevronDown
					aria-hidden
					className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
				/>
			</div>
			{error ? (
				<p
					role="alert"
					className="mt-2 text-xs text-rose-600 dark:text-rose-400"
				>
					{error.message}{" "}
					<button
						type="button"
						className="underline"
						onClick={() => void refetch()}
					>
						Coba lagi
					</button>
				</p>
			) : (
				data?.length === 0 && (
					<p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
						Belum ada jenis ujian. Tambahkan di halaman{" "}
						<a
							href="/examination-types"
							className="text-blue-600 underline dark:text-blue-400"
						>
							Jenis Ujian
						</a>
						.
					</p>
				)
			)}
		</>
	);
}
