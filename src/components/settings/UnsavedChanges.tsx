import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { primary, quiet } from "@/components/courtship/parts";
import { hasLeaveCheck, setLeaveCheck } from "@/lib/unsaved";
import { cn } from "@/lib/utils";

const pathOf = (url: string) => url.split(/[?#]/)[0];

// Asks before leaving with unsaved changes: by a link, the back button or
// signing out. Closing the tab shows the browser's own question instead.
export function UnsavedChanges({ what = "your profile", dirty, saving, onSave }: { what?: string; dirty: boolean; saving: boolean; onSave: () => Promise<boolean> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const answer = useRef<((leave: boolean) => void) | null>(null);
  const leaving = useRef(false); // already said yes, so let them go

  const check = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        answer.current?.(false); // a second question replaces the first
        answer.current = resolve;
        setOpen(true);
      }).then((leave) => {
        leaving.current = leave;
        return leave;
      }),
    []
  );
  const settle = (leave: boolean) => {
    setOpen(false);
    answer.current?.(leave);
    answer.current = null;
  };

  useEffect(() => {
    if (!dirty) return;
    leaving.current = false;
    setLeaveCheck(check);
    const here = router.asPath;
    const entry = window.history.state;

    const onStart = (url: string) => {
      if (leaving.current || !hasLeaveCheck() || pathOf(url) === pathOf(here)) return;
      check().then((leave) => leave && router.push(url));
      router.events.emit("routeChangeError", new Error("Stopped to ask about unsaved changes"), url, { shallow: false });
      // The only way to stop a page change in this version of Next.js.
      throw "Stopped to ask about unsaved changes";
    };
    router.events.on("routeChangeStart", onStart);

    // The back button has already moved the address, so put it back and ask.
    router.beforePopState(({ as }) => {
      if (leaving.current || pathOf(as) === pathOf(here)) return true;
      window.history.pushState(entry, "", here);
      check().then((leave) => leave && router.push(as));
      return false;
    });

    return () => {
      setLeaveCheck(null);
      router.events.off("routeChangeStart", onStart);
      router.beforePopState(() => true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, check]);

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !saving && settle(false)}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-2xl p-6 text-stone-900">
        <AlertDialogTitle className="text-2xl font-bold tracking-tight">Save your changes?</AlertDialogTitle>
        <AlertDialogDescription className="mt-2.5 text-base text-stone-700">You changed {what} but haven&apos;t saved it yet.</AlertDialogDescription>
        <div className="mt-6 flex flex-col gap-2.5">
          <button type="button" disabled={saving} className={primary} onClick={async () => settle(await onSave())}>
            {saving ? "Saving..." : "Save and leave"}
          </button>
          <button type="button" disabled={saving} className={quiet} onClick={() => settle(true)}>
            Leave without saving
          </button>
          <button type="button" disabled={saving} className={cn(quiet, "border-transparent")} onClick={() => settle(false)}>
            Keep editing
          </button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
