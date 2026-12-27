import { supabase } from "@/lib/supabase";

// Where "Begin Thy Journey" leads, depending on how far along someone is.
export async function nextStep(): Promise<"/auth?tab=register" | "/join" | "/profiles"> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return "/auth?tab=register";
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", session.user.id)
    .maybeSingle();
  return profile ? "/profiles" : "/join";
}
