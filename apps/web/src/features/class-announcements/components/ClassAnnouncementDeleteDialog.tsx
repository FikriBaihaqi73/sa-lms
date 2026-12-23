import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDeleteClassAnnouncement } from "../hooks/useClassAnnouncements";
import type { ClassAnnouncement } from "../types";
import { AnnouncementModal } from "./announcement-modal";

export function ClassAnnouncementDeleteDialog({
  item,
  onClose,
}: {
  item: ClassAnnouncement;
  onClose: (deleted: boolean) => void;
}) {
  const mutation = useDeleteClassAnnouncement();
  return (
    <AnnouncementModal
      role="alertdialog"
      pending={mutation.isPending}
      success={mutation.isSuccess}
      onClose={() => onClose(mutation.isSuccess)}
    >
      <DialogTitle className="shrink-0 leading-tight">
        Hapus pengumuman?
      </DialogTitle>
      <div className="min-h-0 space-y-2 overflow-y-auto">
        <DialogDescription>
          Pengumuman “{item.title}” akan dihapus dari daftar kelas.
        </DialogDescription>
        {mutation.isError && (
          <p role="alert" className="text-sm text-destructive">
            Pengumuman gagal dihapus. Coba lagi.
          </p>
        )}
      </div>
      <DialogFooter className="shrink-0 gap-2 sm:space-x-0">
        <DialogClose asChild>
          <Button
            variant="outline"
            className="min-h-11"
            disabled={mutation.isPending}
          >
            Batal
          </Button>
        </DialogClose>
        <Button
          className="min-h-11 bg-rose-100 text-rose-700 hover:bg-rose-200 dark:bg-rose-950 dark:text-rose-300"
          disabled={mutation.isPending || mutation.isSuccess}
          aria-busy={mutation.isPending}
          onClick={() => mutation.mutate(item.id)}
        >
          {mutation.isPending && (
            <LoaderCircle
              aria-hidden
              className="size-4 motion-safe:animate-spin"
            />
          )}
          Hapus
        </Button>
      </DialogFooter>
    </AnnouncementModal>
  );
}
