import { createClient } from "jsr:@supabase/supabase-js@2";

// Deletes an account: the caller's own, or, for the owner of Courtingly, the
// one in `id`. It lives here because Supabase gives functions the key this needs.
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

async function isOwner(id: string): Promise<boolean> {
  const { data, error } = await admin.from("admins").select("user_id").eq("user_id", id).maybeSingle();
  if (error) throw error;
  return !!data;
}

// Photos uploaded before each member had a folder sit at the top of the bucket.
// Members can edit the photo address on their own profile, so an old photo only
// goes if nobody else's profile uses it.
async function removePhotos(userId: string) {
  const bucket = admin.storage.from("profile-images");
  const { data: files, error: listError } = await bucket.list(userId, { limit: 1000 });
  if (listError) throw listError;
  const paths = (files ?? []).map((file) => `${userId}/${file.name}`);

  const { data: profile, error: profileError } = await admin.from("profiles").select("profile_image").eq("id", userId).maybeSingle();
  if (profileError) throw profileError;
  const old = profile?.profile_image?.match(/\/profile-images\/([\w.-]+)$/)?.[1];
  if (old) {
    const { count, error } = await admin.from("profiles").select("id", { count: "exact", head: true }).neq("id", userId).like("profile_image", `%${old}%`);
    if (error) throw error;
    if (count === 0) paths.push(old);
  }

  if (paths.length === 0) return;
  const { error } = await bucket.remove(paths);
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });
  try {
    // Who is asking comes only from their verified login, never from the request.
    const token = req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
    const { data: { user } } = token ? await admin.auth.getUser(token) : { data: { user: null } };
    if (!user) return reply(401, { error: "Not signed in" });

    const { id = user.id } = await req.json().catch(() => ({}));
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return reply(400, { error: "No such member" });
    if (id !== user.id) {
      if (!(await isOwner(user.id))) return reply(403, { error: "Not allowed" });
      if (await isOwner(id)) return reply(403, { error: "Owners can't be deleted here" });
    }

    // Photos go first: if that fails, nothing else is lost and it can be tried again.
    await removePhotos(id);
    const { error: profileError } = await admin.from("profiles").delete().eq("id", id);
    if (profileError) throw profileError;
    const { error: authError } = await admin.auth.admin.deleteUser(id);
    if (authError) throw authError;
    if (id === user.id) {
      // Counted for the owner's desk, without saying who. They're gone either way.
      const { error } = await admin.from("departures").insert({});
      if (error) console.error("Departure not counted:", error);
    }
    return reply(200, { ok: true });
  } catch (error) {
    console.error("Delete account error:", error);
    return reply(500, { error: "Not deleted" });
  }
});
