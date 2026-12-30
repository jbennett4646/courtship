import { createClient } from "@supabase/supabase-js";
import type { NextApiRequest } from "next";

export const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

// Who is asking comes only from their verified login, never from the request.
export async function callerId(req: NextApiRequest): Promise<string | null> {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return null;
  const { data: { user }, error } = await admin.auth.getUser(token);
  return error || !user ? null : user.id;
}

export async function isOwner(id: string): Promise<boolean> {
  const { data, error } = await admin.from("admins").select("user_id").eq("user_id", id).maybeSingle();
  if (error) throw error;
  return !!data;
}

// Photos uploaded before each member had a folder sit at the top of the bucket.
// Members can edit the photo address on their own profile, so an old photo only
// goes if nobody else's profile uses it.
async function removePhotos(userId: string) {
  const bucket = admin.storage.from('profile-images');

  const { data: files, error: listError } = await bucket.list(userId, { limit: 1000 });
  if (listError) throw listError;
  const paths = (files ?? []).map((file) => `${userId}/${file.name}`);

  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('profile_image')
    .eq('id', userId)
    .maybeSingle();
  if (profileError) throw profileError;

  const old = profile?.profile_image?.match(/\/profile-images\/([\w.-]+)$/)?.[1];
  if (old) {
    const { count, error } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .neq('id', userId)
      .like('profile_image', `%${old}%`);
    if (error) throw error;
    if (count === 0) paths.push(old);
  }

  if (paths.length === 0) return;
  const { error } = await bucket.remove(paths);
  if (error) throw error;
}

// Removes someone's photos, profile and sign-in. Photos go first: if that
// fails, nothing else is lost and it can be tried again.
export async function deleteAccount(userId: string) {
  await removePhotos(userId);
  const { error: profileError } = await admin.from('profiles').delete().eq('id', userId);
  if (profileError) throw profileError;
  const { error: authError } = await admin.auth.admin.deleteUser(userId);
  if (authError) throw authError;
}
