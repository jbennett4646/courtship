import { useState } from "react";
import { useRouter } from "next/router";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { authMessage, changeEmail, sendPasswordReset } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { setLeaveCheck } from "@/lib/unsaved";
import { cn } from "@/lib/utils";

type Action = "email" | "password" | "delete";

const button =
  "min-h-[46px] rounded-lg border px-3.5 font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2 disabled:opacity-60";
const quiet = `${button} border-stone-400 bg-white hover:bg-stone-50`;

export function AccountActions({ email }: { email: string }) {
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = (next: Action) => {
    setAction(next);
    setNewEmail("");
    setSent(false);
    setError(null);
    setOpen(true);
  };

  const deleteAccount = async (): Promise<string | null> => {
    const { data: { session } } = await supabase.auth.getSession();
    const response = session
      ? await fetch("/api/delete-profile", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
      : null;
    if (!response?.ok) return "Your profile couldn't be deleted. Please try again.";
    await supabase.auth.signOut();
    setLeaveCheck(null); // nothing left to save
    router.push("/");
    return null;
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (action === "delete") {
        const problem = await deleteAccount();
        if (problem) setError(problem);
        else setOpen(false);
      } else {
        const { error } = action === "email" ? await changeEmail(newEmail.trim()) : await sendPasswordReset(email);
        if (error) setError(authMessage(error));
        else setSent(true);
      }
    } catch (error) {
      console.error("Account action failed:", error);
      setError("Something went wrong. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const words = {
    email: {
      title: "Change your email",
      text: "We'll send a link to the new address. Your sign-in changes once you tap it.",
      yes: "Send link",
      done: `Check ${newEmail.trim()} and tap the link. If you also get one at ${email}, tap that too.`,
    },
    password: {
      title: "Change your password",
      text: `We'll email a link to ${email} where you can choose a new one.`,
      yes: "Email me a link",
      done: `Check ${email} and tap the link to choose a new password. If you don't see it, look in your spam folder.`,
    },
    delete: {
      title: "Delete your profile?",
      text: "Your profile, photos and sign-in will be gone for good. This cannot be undone. Messages you have already sent stay with the people you sent them to.",
      yes: "Delete my profile",
      done: "",
    },
  }[action ?? "email"];

  return (
    <div className="mt-10 flex flex-wrap items-center gap-2.5 border-t border-stone-300 pt-5">
      <p className="w-full break-words">Signed in as {email}</p>
      <button type="button" className={cn(quiet, "flex-1 sm:flex-none")} onClick={() => ask("email")}>
        Change email
      </button>
      <button type="button" className={cn(quiet, "flex-1 sm:flex-none")} onClick={() => ask("password")}>
        Change password
      </button>
      <button type="button" className={cn(quiet, "flex-1 text-red-700 sm:flex-none")} onClick={() => ask("delete")}>
        Delete profile
      </button>

      <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-2xl p-6 text-stone-900">
          <form onSubmit={confirm}>
            <AlertDialogTitle className="text-2xl font-bold tracking-tight">{sent ? "Link sent" : words.title}</AlertDialogTitle>
            <AlertDialogDescription className="mt-2.5 break-words text-base text-stone-700">
              {sent ? words.done : words.text}
            </AlertDialogDescription>
            {action === "email" && !sent && (
              <label className="mt-4 block font-semibold">
                New email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-2 h-12 w-full rounded-lg border border-stone-400 px-3.5 text-base font-normal focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
                />
              </label>
            )}
            {error && (
              <p role="alert" className="mt-3 text-red-700">
                {error}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button type="button" className={cn(quiet, "flex-1 sm:flex-none")} disabled={busy} onClick={() => setOpen(false)}>
                {sent ? "Close" : action === "delete" ? "Keep my profile" : "Cancel"}
              </button>
              {!sent && (
                <button
                  type="submit"
                  disabled={busy}
                  className={cn(
                    button,
                    "flex-1 border-transparent text-white sm:flex-none",
                    action === "delete" ? "bg-red-700 hover:bg-red-800" : "bg-rose-700 hover:bg-rose-800"
                  )}
                >
                  {busy ? "One moment..." : words.yes}
                </button>
              )}
            </div>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
