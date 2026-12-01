import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ExaminationTask } from "./types";

interface DeleteExaminationTaskDialogProps {
	item: ExaminationTask | null;
	isDeleting: boolean;
	onClose: () => void;
	onConfirm: () => Promise<void>;
}

export function DeleteExaminationTaskDialog({
	item,
	isDeleting,
	onClose,
	onConfirm,
}: DeleteExaminationTaskDialogProps) {
	return (
		<AlertDialog
			open={Boolean(item)}
			onOpenChange={(open) => !open && onClose()}
		>
			<AlertDialogContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800/80 dark:bg-[#111927] dark:text-slate-100">
				<AlertDialogHeader>
					<AlertDialogTitle>Hapus Tugas Ujian</AlertDialogTitle>
					<AlertDialogDescription>
						Yakin ingin menghapus tugas ujian{" "}
						<strong className="text-slate-900 dark:text-white">
							{item?.title}
						</strong>
						? Tindakan ini akan menyembunyikan tugas ujian secara permanen dari
						daftar.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
					<AlertDialogAction
						disabled={isDeleting}
						onClick={(event) => {
							event.preventDefault();
							void onConfirm();
						}}
						className="bg-rose-600 text-white hover:bg-rose-500"
					>
						{isDeleting ? "Menghapus..." : "Hapus"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
