import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ApiError } from "@/lib/api";
import { useSaveClassAnnouncement } from "../hooks/useClassAnnouncements";
import {
  type ClassAnnouncementFormValues,
  classAnnouncementSchema,
} from "../schemas/classAnnouncementSchema";
import type { ClassAnnouncement, ClassOption } from "../types";
import { AnnouncementModal } from "./announcement-modal";

const fieldStyle =
  "h-10 border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950";
export function ClassAnnouncementDialog({
  onClose,
  item,
  classes,
  classesError,
  retryClasses,
  onCreated,
}: {
  onClose: () => void;
  item: ClassAnnouncement | null;
  classes: ClassOption[];
  classesError: boolean;
  retryClasses: () => void;
  onCreated: (id: string) => void;
}) {
  const form = useForm<ClassAnnouncementFormValues>({
    resolver: zodResolver(classAnnouncementSchema),
    defaultValues: item
      ? {
          classId: item.classId,
          title: item.title,
          content: item.content ?? "",
        }
      : { classId: "", title: "", content: "" },
  });
  const mutation = useSaveClassAnnouncement();
  const submit = (values: ClassAnnouncementFormValues) =>
    mutation.mutate(
      {
        id: item?.id,
        input: { ...values, content: values.content || undefined },
      },
      {
        onSuccess: (saved) => {
          if (!item) onCreated(saved.id);
        },
        onError: (error) => {
          if (error instanceof ApiError)
            for (const issue of error.fieldErrors)
              if (
                issue.field === "classId" ||
                issue.field === "title" ||
                issue.field === "content"
              )
                form.setError(issue.field, {
                  type: "server",
                  message: issue.message,
                });
        },
      },
    );

  return (
    <AnnouncementModal
      pending={mutation.isPending}
      success={mutation.isSuccess}
      onClose={onClose}
    >
      <DialogHeader className="shrink-0 text-left">
        <DialogTitle>
          {item ? "Ubah Pengumuman" : "Tambah Pengumuman"}
        </DialogTitle>
        <DialogDescription>
          Pilih kelas dan tulis informasi untuk siswa di kelas tersebut.
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit)}
          className="flex min-h-0 flex-col gap-4"
        >
          <div className="min-h-0 space-y-4 overflow-x-hidden overflow-y-auto p-1">
            <FormField
              control={form.control}
              name="classId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Kelas <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Select
                      {...field}
                      className={fieldStyle}
                      disabled={classesError || classes.length === 0}
                    >
                      <option value="">Pilih kelas</option>
                      {classes.map((classItem) => (
                        <option key={classItem.id} value={classItem.id}>
                          {classItem.name}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                  <FormMessage />
                  {classesError && (
                    <div className="flex items-center justify-between gap-2 text-sm text-destructive">
                      <span>Daftar kelas gagal dimuat.</span>
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        onClick={retryClasses}
                      >
                        Coba lagi
                      </Button>
                    </div>
                  )}
                  {!classesError && classes.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Belum ada kelas aktif untuk institusi ini.
                    </p>
                  )}
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Judul <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      maxLength={200}
                      className={fieldStyle}
                      placeholder="Contoh: Jadwal penilaian tengah semester"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Isi pengumuman</FormLabel>
                  <FormControl>
                    <textarea
                      {...field}
                      rows={6}
                      className="w-full resize-y rounded-md border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="Tulis pengumuman untuk siswa..."
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <DialogFooter className="shrink-0 gap-2 sm:space-x-0">
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={mutation.isPending}
              >
                Batal
              </Button>
            </DialogClose>
            <Button
              type="submit"
              className="min-h-11 bg-blue-600 text-white hover:bg-blue-700"
              disabled={
                mutation.isPending || classesError || classes.length === 0
              }
            >
              {mutation.isPending
                ? "Menyimpan…"
                : item
                  ? "Simpan Perubahan"
                  : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </AnnouncementModal>
  );
}
