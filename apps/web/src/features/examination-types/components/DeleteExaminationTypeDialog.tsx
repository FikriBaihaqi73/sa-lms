import { Trash2 } from "lucide-react";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useDeleteExaminationType } from "../hooks/useExaminationTypes";
import type { ExaminationType } from "../types";

export function DeleteExaminationTypeDialog({
	item,
	onClose,
	onDeleted,
}: {
	item: ExaminationType;
	onClose: () => void;
	onDeleted: () => void;
}) {
	const remove = useDeleteExaminationType();
	return (
		<AlertDialog
			open
			onOpenChange={(open) => {
				if (!open && !remove.isPending) onClose();
			}}
		>
			<AlertDialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white text-slate-900 dark:bg-[#111927] dark:text-slate-100 sm:rounded-2xl">
				<AlertDialogHeader className="min-w-0 text-left">
					<AlertDialogTitle className="flex items-center gap-2">
						<Trash2 className="size-5 text-rose-500" />
						Hapus Jenis Ujian?
					</AlertDialogTitle>
					<AlertDialogDescription className="wrap-anywhere">
						“{item.name}” akan hilang dari pilihan ujian dan tugas ujian.
					</AlertDialogDescription>
				</AlertDialogHeader>
				{remove.error && (
					<p
						role="alert"
						className="text-sm text-rose-600 wrap-anywhere dark:text-rose-400"
					>
						{remove.error.message}
					</p>
				)}
				<AlertDialogFooter>
					<AlertDialogCancel disabled={remove.isPending}>
						Batal
					</AlertDialogCancel>
					<Button
						disabled={remove.isPending}
						className="bg-rose-600 text-white hover:bg-rose-700"
						onClick={() => remove.mutate(item.id, { onSuccess: onDeleted })}
					>
						{remove.isPending ? "Menghapus…" : "Hapus Jenis Ujian"}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
