import type { Words } from "@/lib/pageWords";

// Gives a page the owner's saved words when it is built, so they are there from
// the first moment. Saving rebuilds the page (see api/refresh), and it also
// checks again by itself every minute.
export const wordsFor = (page: string) => async () => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/site_words`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
      body: JSON.stringify({ page }),
    });
    if (!res.ok) throw new Error(`site_words: ${res.status}`);
    return { props: { saved: (await res.json()) as Words | null }, revalidate: 60 };
  } catch (error) {
    // While the site is up, failing here keeps the last good page. While it is
    // being built there isn't one yet, so start with the original words.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw error;
    console.error("Using the original words:", error);
    return { props: { saved: null }, revalidate: 10 };
  }
};
