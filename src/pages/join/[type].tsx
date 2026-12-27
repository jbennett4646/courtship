import React, { useRef, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { createProfile } from "@/lib/supabase";
import { ageProblem, cleanProfile, countProblem, missingAnswers, type ProfileType } from "@/lib/profileRules";
import { useRouter } from "next/router";
import Head from "next/head";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GiGriffinShield, GiBroadsword, GiTiara } from "react-icons/gi";
import KnightQuestionnaire from "@/components/KnightQuestionnaire";
import { LadyQuestionnaire } from "@/components/LadyQuestionnaire";
import { PatriarchQuestionnaire } from "@/components/PatriarchQuestionnaire";

export default function JoinType() {
  const router = useRouter();
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  
  useEffect(() => {
    // Check authentication status when component mounts
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        // If not authenticated, redirect to auth page
        router.push('/auth');
        return;
      }

      // Someone who already has a profile edits it in Settings instead.
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', session.user.id)
        .maybeSingle();
      if (existing && !submitting.current) router.push('/settings');
    };

    checkAuth();
  }, [router]);
  const { type } = router.query;
  const [knightData, setKnightData] = useState<any>(null);
  const [patriarchData, setPatriarchData] = useState<any>(null);

  const getProfileInfo = () => {
    switch (type) {
      case "lady":
        return {
          title: "Lady",
          icon: <GiTiara className="w-8 h-8" />,
          description: "Create your profile and let noble knights pursue you"
        };
      case "knight":
        return {
          title: "Knight",
          icon: <GiBroadsword className="w-8 h-8" />,
          description: "Create your profile and pursue noble ladies with honor"
        };
      case "patriarch":
        return {
          title: "Patriarch",
          icon: <GiGriffinShield className="w-8 h-8" />,
          description: "Create a profile to guide your kin toward noble unions"
        };
      default:
        return {
          title: "",
          icon: null,
          description: ""
        };
    }
  };

  const { title, icon, description } = getProfileInfo();

  const [ladyData, setLadyData] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (submitting.current) return; // a second tap while the first is saving

    const profileType = type as ProfileType;
    const answers = { knight: knightData, lady: ladyData, patriarch: patriarchData }[profileType] ?? {};

    const missing = missingAnswers(profileType, answers);
    if (missing.length > 0) {
      setProblem(`Please answer these before joining: ${missing.join(', ')}.`);
      return;
    }
    const invalid = ageProblem(answers.age) ?? countProblem(answers);
    if (invalid) {
      setProblem(invalid);
      return;
    }

    setProblem(null);
    submitting.current = true;
    setIsSubmitting(true);
    try {
      await createProfile({ ...cleanProfile(answers), type: profileType });
      router.push('/profiles');
    } catch (error: any) {
      // 23505: this account already has a profile, so there is nothing to fix.
      if (error?.code === '23505') {
        router.push('/profiles');
        return;
      }
      console.error('Error creating profile:', error);
      setProblem("Your profile wasn't saved. Your answers are still here, so please try again in a moment.");
      submitting.current = false;
      setIsSubmitting(false);
    }
  };



  if (!title) return null;

  return (
    <>
      <Head>
        <title>{title} Registration | Courtingly</title>
        <meta name="description" content={`Register as a ${title}`} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="bg-background min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 p-3 rounded-full bg-primary/10 w-fit">
                {icon}
              </div>
              <h1 className="text-2xl font-bold mb-2">Join as a {title}</h1>
              <p className="text-muted-foreground">{description}</p>
            </CardHeader>
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-6">
                {type === 'lady' ? (
                  <LadyQuestionnaire onSubmit={setLadyData} />
                ) : type === 'knight' ? (
                  <KnightQuestionnaire onSubmit={setKnightData} />
                ) : type === 'patriarch' ? (
                  <PatriarchQuestionnaire onSubmit={setPatriarchData} />
                ) : null}
              </CardContent>
              <CardFooter>
                <div className="w-full space-y-4">
                  {problem && (
                    <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{problem}</p>
                  )}
                  <Button className="w-full" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating your profile..." : "Join the Realm"}
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
        </main>
      </div>
    </>
  );
}