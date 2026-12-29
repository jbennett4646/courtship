import { useState } from 'react'
import Link from 'next/link'
import { LetterField, SealedLetter, flapLink, letterButton } from '@/components/SealedLetter'
import { authMessage, sendPasswordReset } from '@/lib/auth'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    const { error } = await sendPasswordReset(email.trim())
    if (error) setError(authMessage(error))
    else setSent(true)
    setIsLoading(false)
  }

  const flap = <Link href="/auth" className={flapLink}>Back to sign in</Link>

  if (sent) {
    return (
      <SealedLetter
        title="Check your email"
        lead={<p role="status">If <strong className="break-words">{email.trim()}</strong> has an account, a link to choose a new password is on its way.</p>}
        flap={flap}
      >
        <p className="text-center text-lg leading-snug">Look in your spam folder too.</p>
      </SealedLetter>
    )
  }

  return (
    <SealedLetter title="Forgot your password?" lead="We will send you a link to choose a new one." flap={flap}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <LetterField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {error && <p role="alert" className="text-lg font-bold leading-snug text-rose-800">{error}</p>}
        <button type="submit" disabled={isLoading} className={letterButton}>{isLoading ? 'Sending...' : 'Send link'}</button>
      </form>
    </SealedLetter>
  )
}
