import React, { useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import Link from "next/link";
import { FamilyCrest } from "@/components/FamilyCrest";
import { Envelope, Helmet } from "@/components/join/art";
import { Fonts } from "@/components/join/shared";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const SampleCrest = ({ className }: { className?: string }) => (
  <span className={cn("flex w-[40%] items-end lg:w-[78%]", className)}>
    <FamilyCrest
      className="w-full"
      profile={{ last_name: "Faith", eye_color: "Blue", hair_color: "Blonde", skills: ["Homeschooling", "Singing", "Childcare"], courtship_involvement: "Active" }}
    />
  </span>
);

const ROLES = [
  { type: "lady", name: "A lady", about: "Hoping to be courted with grace", colors: "bg-[#ffd9de] text-[#4c0519]", Art: Envelope },
  { type: "knight", name: "A knight", about: "Ready to pursue with honor", colors: "bg-[#9bd1ff]", Art: Helmet },
  { type: "patriarch", name: "A patriarch", about: "Guiding a daughter toward marriage", colors: "bg-[#4c0519] text-white", Art: SampleCrest },
];

export default function Join() {
  const router = useRouter();

  useEffect(() => {
    // Check authentication status and profile existence when component mounts
    const checkAuthAndProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        router.push('/auth');
        return;
      }


      // Check if user already has a profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('type')
        .eq('id', session.user.id)
        .maybeSingle(); // Using maybeSingle instead of single to handle no results case


      if (profile?.type) {
        router.push('/settings');
      }
    };

    checkAuthAndProfile();

    // Keep this callback simple: asking Supabase anything from inside it
    // freezes every later request until the page is refreshed.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') router.push('/auth');
    });

    // Cleanup subscription on unmount
    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  return (
    <>
      <Head>
        <title>Who is joining us? | Courtingly</title>
        <meta name="description" content="Join Courtingly as a lady, a knight or a patriarch" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Figtree:wght@400;500;600;700" />
      <main className="flex min-h-[100dvh] flex-col bg-white text-stone-900 [font-family:Figtree,system-ui,sans-serif]">
        <div className="flex items-center justify-between gap-4 px-6 py-5 lg:px-8">
          <h1 className="text-[30px] font-bold leading-tight tracking-tight lg:text-[44px]">Who is joining us?</h1>
          <Link href="/" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Courtingly home" className="h-7 lg:h-11" />
          </Link>
        </div>
        <div className="flex flex-1 flex-col lg:flex-row">
          {ROLES.map(({ type, name, about, colors, Art }) => (
            <Link
              key={type}
              href={`/join/${type}`}
              className={cn("relative min-h-[180px] flex-1 overflow-hidden px-7 py-6 focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-stone-900", colors)}
            >
              <span className="block text-[36px] font-bold leading-none tracking-tight">{name}</span>
              <span className="mt-2.5 block max-w-[135px] text-[19px] leading-snug lg:max-w-[230px]">{about}</span>
              <Art className="absolute bottom-[7%] right-[6%] h-[72%] max-w-[50%] lg:h-[62%] lg:max-w-[86%]" />
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
