import { createClient } from '@supabase/supabase-js';
import { NextApiRequest, NextApiResponse } from 'next';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Photos uploaded before each member had a folder sit at the top of the bucket.
// Members can edit the photo address on their own profile, so an old photo only
// goes if nobody else's profile uses it.
async function removePhotos(userId: string) {
  const bucket = supabase.storage.from('profile-images');

  const { data: files, error: listError } = await bucket.list(userId, { limit: 1000 });
  if (listError) throw listError;
  const paths = (files ?? []).map((file) => `${userId}/${file.name}`);

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('profile_image')
    .eq('id', userId)
    .maybeSingle();
  if (profileError) throw profileError;

  const old = profile?.profile_image?.match(/\/profile-images\/([\w.-]+)$/)?.[1];
  if (old) {
    const { count, error } = await supabase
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

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Whose account to delete comes only from the caller's verified login,
    // never from an id in the request, so people can only delete themselves.
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) {
      return res.status(401).json({ error: 'Not signed in' });
    }

    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      return res.status(401).json({ error: 'Not signed in' });
    }
    const user_id = user.id;

    // Photos go first: if that fails, nothing else is lost and they can retry.
    await removePhotos(user_id);

    // Delete from profiles table
    const { error: profileError } = await supabase
      .from('profiles')
      .delete()
      .eq('id', user_id);

    if (profileError) {
      console.error('Delete profile error:', profileError);
      return res.status(500).json({ error: 'Failed to delete profile' });
    }

    // Delete the user from auth.users
    const { error: authError } = await supabase.auth.admin.deleteUser(user_id);

    if (authError) {
      console.error('Delete auth user error:', authError);
      return res.status(500).json({ error: 'Failed to delete user authentication' });
    }

    return res.status(200).json({ message: 'Profile deleted successfully' });
  } catch (error) {
    console.error('Delete profile error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}