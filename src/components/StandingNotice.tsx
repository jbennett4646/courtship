import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { primary } from "@/components/courtship/parts";
import { toast } from "@/components/ui/use-toast";
import { useStanding } from "@/hooks/useStanding";
import { authMessage } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

// Tells a member about a warning or a pause. Mounted once, in _app.
export function StandingNotice() {
  const router = useRouter();
  const { standing, reload } = useStanding();
  const [busy, setBusy] = useState(false);
  const banned = standing?.state === "banned";

  useEffect(() => {
    if (!banned) return;
    supabase.auth.signOut({ scope: "local" }).then(() => {
      toast({ variant: "destructive", title: "You've been signed out", description: authMessage({ code: "user_banned", message: "" }) });
      router.push("/auth");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banned]);

  const understood = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("acknowledge_warning");
    if (error) toast({ variant: "destructive", title: "That didn't go through", description: "Check your connection and try again." });
    await reload();
    setBusy(false);
  };

  if (!standing || banned) return null;
  return (
    <>
      {standing.state === "paused" && (
        <div role="status" className="order-first bg-[#4c0519] px-4 py-3 text-center text-white">
          Your account is paused, so your profile is hidden and you can&apos;t write to anyone. Questions? Write to{" "}
          <a href="mailto:josh@joshwbennett.com" className="font-semibold underline underline-offset-4">josh@joshwbennett.com</a>.
        </div>
      )}
      <AlertDialog open={standing.warning !== null}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-2xl p-6 text-stone-900">
          <AlertDialogTitle className="text-2xl font-bold tracking-tight">A warning from Courtingly</AlertDialogTitle>
          <AlertDialogDescription className="text-base text-stone-700">
            Another member reported something you wrote or did here, and we agree it wasn&apos;t right. Please treat everyone on Courtingly with honor. If it happens again, you may lose your account.
          </AlertDialogDescription>
          {standing.warning && <p className="whitespace-pre-line break-words rounded-xl bg-rose-50 p-4">{standing.warning}</p>}
          <button type="button" disabled={busy} onClick={understood} className={`${primary} mt-2`}>{busy ? "One moment..." : "I understand"}</button>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
