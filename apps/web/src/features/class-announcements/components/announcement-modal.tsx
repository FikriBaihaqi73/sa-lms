import * as Dialog from "@radix-ui/react-dialog";
import { type ReactNode, useRef, useState } from "react";

export function AnnouncementModal({
  pending,
  success,
  onClose,
  children,
  role = "dialog",
}: {
  pending: boolean;
  success: boolean;
  onClose: () => void;
  children: ReactNode;
  role?: "dialog" | "alertdialog";
}) {
  const [closing, setClosing] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root
      open={!closing && !success}
      onOpenChange={(open) => {
        if (!open && !pending) setClosing(true);
      }}
    >
      <Dialog.Portal container={document.body}>
        <Dialog.Overlay className="class-announcement-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55">
          <Dialog.Content
            role={role}
            inert={closing || success}
            className="class-announcement-dialog flex max-h-[90dvh] w-[calc(100%_-_2rem)] min-w-0 max-w-lg flex-col gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-left text-slate-900 shadow-xl [overflow-wrap:anywhere] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 sm:p-6"
            onOpenAutoFocus={() => {
              if (document.activeElement instanceof HTMLElement)
                trigger.current = document.activeElement;
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!closing && !success) return;
              trigger.current?.focus({ preventScroll: true });
              onClose();
            }}
          >
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
