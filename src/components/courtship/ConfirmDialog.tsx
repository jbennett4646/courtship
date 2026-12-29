import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { primary, quiet } from "./parts";

export function ConfirmDialog({ open, title, text, yes, no, busy, onYes, onClose }: {
  open: boolean;
  title: string;
  text: string;
  yes: string;
  no: string;
  busy: boolean;
  onYes: () => void;
  onClose: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-2xl p-6 text-stone-900">
        <AlertDialogTitle className="text-2xl font-bold tracking-tight">{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-base text-stone-700">{text}</AlertDialogDescription>
        <div className="mt-3 flex flex-wrap justify-end gap-2.5">
          <button type="button" disabled={busy} onClick={onClose} className={`${quiet} flex-1 sm:flex-none`}>{no}</button>
          <button type="button" disabled={busy} onClick={onYes} className={`${primary} flex-1 sm:flex-none`}>{busy ? "One moment..." : yes}</button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
