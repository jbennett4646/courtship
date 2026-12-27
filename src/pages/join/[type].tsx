import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { CrestBuilder } from "@/components/join/CrestBuilder";
import { Letter } from "@/components/join/Letter";
import { Quest } from "@/components/join/Quest";
import type { ProfileType } from "@/lib/profileRules";
import { useSignUp } from "@/lib/signUp";
import { supabase } from "@/lib/supabase";

const DESIGNS = { lady: Letter, knight: Quest, patriarch: CrestBuilder };
const TITLES = { lady: "Lady", knight: "Knight", patriarch: "Patriarch" };

export default function JoinType() {
  const router = useRouter();
  const type = router.query.type as ProfileType | undefined;
  const known = type && type in DESIGNS ? type : null;
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkAccount = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/auth");
        return;
      }
      // Someone who already has a profile edits it in Settings instead.
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", session.user.id)
        .maybeSingle();
      if (existing) router.push("/settings");
      else setUserId(session.user.id);
    };
    checkAccount();
    // Once, on arrival: checking again after joining would skip the last screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (router.isReady && !known) router.replace("/join");
  }, [router, known]);

  return (
    <>
      <Head>
        <title>{known ? `Join as a ${TITLES[known]} | Courtingly` : "Join | Courtingly"}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      {known && userId ? (
        <Flow key={known} type={known} userId={userId} />
      ) : (
        <div className="flex min-h-[100dvh] items-center justify-center">
          <div role="status" aria-label="Loading" className="h-8 w-8 animate-spin rounded-full border-b-2 border-rose-700" />
        </div>
      )}
    </>
  );
}

function Flow({ type, userId }: { type: ProfileType; userId: string }) {
  const Design = DESIGNS[type];
  return <Design signUp={useSignUp(type, userId)} />;
}
