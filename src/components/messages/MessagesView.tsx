import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { ConversationList } from "./ConversationList";
import { ConversationThread } from "./ConversationThread";
import { ProfilePanel } from "./ProfilePanel";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Shared by /messages (inbox) and /messages/[userId] (one conversation).
// Phones show one or the other; wider screens show them side by side.
export function MessagesView({ recipientId }: { recipientId?: string }) {
  const router = useRouter();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<any>(null);
  const [missing, setMissing] = useState(false);
  const [sentCount, setSentCount] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setCurrentUserId(session.user.id);
      else router.push("/auth");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRecipient(null);
    setMissing(false);
    if (!recipientId || !currentUserId) return;
    if (!UUID.test(recipientId)) {
      setMissing(true);
      return;
    }
    let stale = false;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", recipientId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (stale) return;
        if (error) console.error("Error fetching profile:", error);
        else if (data) setRecipient(data);
        else setMissing(true);
      });
    return () => {
      stale = true;
    };
  }, [recipientId, currentUserId]);

  return (
    <div className="flex flex-1 flex-col bg-background">
      <Header />
      {!currentUserId ? (
        <p className="py-16 text-center text-muted-foreground">Loading messages...</p>
      ) : (
        <main className="flex-1 lg:flex lg:h-[calc(100vh-6rem)] lg:min-h-[560px] lg:flex-none">
          <div
            className={cn(
              "mx-auto w-full max-w-2xl lg:mx-0 lg:block lg:w-[360px] lg:shrink-0 lg:border-r",
              recipientId && "hidden"
            )}
          >
            <ConversationList
              currentUserId={currentUserId}
              activeId={recipientId}
              refreshKey={sentCount}
            />
          </div>

          <div
            className={cn(
              "min-w-0 bg-background lg:static lg:block lg:h-full lg:flex-1",
              // On phones the conversation takes over the whole screen.
              recipientId ? "fixed inset-0 z-40 h-[100dvh]" : "hidden"
            )}
          >
            {recipientId && !missing ? (
              <ConversationThread
                key={recipientId}
                currentUserId={currentUserId}
                recipientId={recipientId}
                recipient={recipient}
                onSent={() => setSentCount((n) => n + 1)}
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">
                {missing ? "This person isn't on Courtingly right now." : "Choose a conversation to read it here."}
                {missing && (
                  <button
                    type="button"
                    onClick={() => router.push("/messages")}
                    className="min-h-[44px] font-semibold text-rose-700"
                  >
                    Back to messages
                  </button>
                )}
              </div>
            )}
          </div>

          {recipient && (
            <aside className="hidden w-[300px] shrink-0 border-l xl:block">
              <ProfilePanel person={recipient} />
            </aside>
          )}
        </main>
      )}
    </div>
  );
}
