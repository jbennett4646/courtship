import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { LetterField, SealedLetter, flapLink, letterButton } from '@/components/SealedLetter'
import { useToast } from '@/components/ui/use-toast'
import { authMessage } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

// Opened from the "reset your password" email, which signs the person in.
export default function ResetPasswordPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired'>('loading')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const failed = /error(_code|_description)?=/.test(window.location.hash + window.location.search)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setStatus(session && !failed ? 'ready' : 'expired')
    })
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    const { error } = await supabase.auth.updateUser({ password })
    setIsLoading(false)
    if (error) {
      setError(authMessage(error))
      return
    }
    toast({ title: 'Password changed', description: 'You are signed in with your new password.' })
    router.push('/')
  }

  if (status === 'loading') return <SealedLetter title="One moment" lead="Checking your link..." />

  if (status === 'expired') {
    return (
      <SealedLetter title="This link has expired" lead="It may be old, or already used." flap={<Link href="/auth" className={flapLink}>Back to sign in</Link>}>
        <Link href="/auth/forgot" className={letterButton}>Send a new link</Link>
      </SealedLetter>
    )
  }

  return (
    <SealedLetter title="Choose a new password">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <LetterField
          label="New password, at least 6 characters"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p role="alert" className="text-lg font-bold leading-snug text-rose-800">{error}</p>}
        <button type="submit" disabled={isLoading} className={letterButton}>{isLoading ? 'Saving...' : 'Save new password'}</button>
      </form>
    </SealedLetter>
  )
}
