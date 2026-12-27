// Shared by the three sign-up designs: the choices offered, their colors, and
// the person's answers as they go.

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { getCriterion } from "@/lib/profileFilters";
import { ageProblem, cleanProfile, missingAnswers, type ProfileType } from "@/lib/profileRules";
import { createProfile } from "@/lib/supabase";

export const HAIR_COLORS: Record<string, string> = {
  Black: "#1c1917", Brown: "#6b3f2a", Blonde: "#e8bf5a", Red: "#b5471f", Gray: "#a8a29e",
};
export const EYE_COLORS: Record<string, string> = {
  Amber: "#c77d0a", Blue: "#2563eb", Brown: "#6b3816", Gray: "#6b7280", Green: "#15803d", Hazel: "#8a7a2a",
};

// The exact answers the database accepts for a question.
export const answersFor = (type: ProfileType, key: string): string[] =>
  (getCriterion(key)?.options?.(type) ?? []).map((o) => o.value);

const isAnswered = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== "");

export type SignUp = ReturnType<typeof useSignUp>;

export function useSignUp(type: ProfileType, userId: string) {
  const router = useRouter();
  const key = `sign-up-${type}-${userId}`;
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [joined, setJoined] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const busy = useRef(false);

  // Keep answers through a refresh, in this browser tab only.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (draft && typeof draft === "object") setAnswers((a) => ({ ...draft, ...a }));
    } catch {}
  }, [key]);

  const set = useCallback(
    (field: string, value: any) => {
      setProblem(null);
      setAnswers((a) => {
        const next = { ...a, [field]: value };
        try {
          sessionStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [key]
  );

  // What is still needed among these questions, in words, or null.
  const check = (fields: string[]): string | null => {
    const missing = missingAnswers(type, answers, fields);
    if (missing.length) return `Please add: ${missing.join(", ").toLowerCase()}.`;
    return fields.includes("age") ? ageProblem(answers.age) : null;
  };

  const join = async () => {
    if (busy.current) return; // a second tap while the first is saving
    const missing = missingAnswers(type, answers);
    const invalid = missing.length ? `Please go back and add: ${missing.join(", ").toLowerCase()}.` : ageProblem(answers.age);
    if (invalid) {
      setProblem(invalid);
      return;
    }
    busy.current = true;
    setSaving(true);
    setProblem(null);
    try {
      await createProfile({ ...cleanProfile(answers), type });
      try {
        sessionStorage.removeItem(key);
      } catch {}
      setJoined(true);
    } catch (error: any) {
      // 23505: this account already has a profile, so there is nothing to fix.
      if (error?.code === "23505") {
        router.push("/profiles");
        return;
      }
      console.error("Error creating profile:", error);
      setProblem("Your profile wasn't saved. Your answers are still here, so please try again in a moment.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return { type, answers, set, check, join, saving, joined, problem, setProblem, isAnswered: (f: string) => isAnswered(answers[f]) };
}
