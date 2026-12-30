import type { NextApiRequest, NextApiResponse } from 'next';
import { callerId, deleteAccount } from '@/lib/server/accounts';

// Deletes the caller's own account, and only ever their own.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const me = await callerId(req);
    if (!me) return res.status(401).json({ error: 'Not signed in' });
    await deleteAccount(me);
    return res.status(200).json({ message: 'Profile deleted successfully' });
  } catch (error) {
    console.error('Delete profile error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
