import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useSaveExaminationType } from "../hooks/useExaminationTypes";
import {
	type ExaminationTypeFormValues,
	examinationTypeFormSchema,
} from "../schemas";
import type { ExaminationType } from "../types";

export function ExaminationTypeDialog({
	item,
	onClose,
	onSaved,
}: {
	item?: ExaminationType;
	onClose: () => void;
	onSaved: () => void;
}) {
	const save = useSaveExaminationType();
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<ExaminationTypeFormValues>({
		resolver: zodResolver(examinationTypeFormSchema),
		defaultValues: {
			name: item?.name ?? "",
			description: item?.description ?? "",
		},
	});
	const error = save.error;
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !save.isPending) onClose();
			}}
		>
			<DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 dark:bg-[#111927] dark:text-slate-100 sm:rounded-2xl sm:p-6">
				<DialogHeader className="pr-5 text-left">
					<DialogTitle>{item ? "Ubah" : "Tambah"} Jenis Ujian</DialogTitle>
					<DialogDescription>
						Nama ini akan muncul di filter ujian dan pengaturan tugas ujian.
					</DialogDescription>
				</DialogHeader>
				<form
					className="grid min-w-0 gap-4 text-sm"
					onSubmit={handleSubmit((input) =>
						save.mutate({ id: item?.id, input }, { onSuccess: onSaved }),
					)}
				>
					<div>
						<label htmlFor="type-name" className="font-medium">
							Nama jenis ujian
						</label>
						<Input
							id="type-name"
							className="mt-1.5 h-10 rounded-xl"
							placeholder="Misalnya, Ujian Tengah Semester"
							aria-required
							aria-invalid={!!errors.name}
							{...register("name")}
						/>
						{errors.name && (
							<p
								role="alert"
								className="mt-1 text-xs text-rose-600 dark:text-rose-400"
							>
								{errors.name.message}
							</p>
						)}
					</div>
					<div>
						<label htmlFor="type-description" className="font-medium">
							Deskripsi{" "}
							<span className="font-normal text-slate-500 dark:text-slate-400">
								(opsional)
							</span>
						</label>
						<textarea
							id="type-description"
							className="mt-1.5 block w-full resize-y rounded-xl border bg-transparent px-3 py-2 focus-visible:outline-blue-500"
							rows={3}
							placeholder="Kapan jenis ujian ini digunakan?"
							{...register("description")}
						/>
					</div>
					{error && (
						<p
							role="alert"
							className="text-sm text-rose-600 wrap-anywhere dark:text-rose-400"
						>
							{error instanceof ApiError && error.fieldErrors.length
								? error.fieldErrors.map((issue) => issue.message).join(" ")
								: error.message}
						</p>
					)}
					<DialogFooter className="gap-2 border-t pt-4">
						<Button
							type="button"
							variant="outline"
							disabled={save.isPending}
							onClick={onClose}
						>
							Batal
						</Button>
						<Button
							type="submit"
							disabled={save.isPending}
							className="bg-blue-600 text-white hover:bg-blue-700"
						>
							{save.isPending
								? "Menyimpan…"
								: item
									? "Simpan Perubahan"
									: "Simpan"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
