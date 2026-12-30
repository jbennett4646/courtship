import { supabase } from "@/lib/supabase";

// Deletes your own account, or, for the owner, the one in `id`. True if it's gone.
export async function deleteAccount(id?: string): Promise<boolean> {
  const { error } = await supabase.functions.invoke("delete-account", { body: id ? { id } : {} });
  if (error) console.error("Account not deleted:", error);
  return !error;
}
