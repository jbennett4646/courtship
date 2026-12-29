import { useEffect, useState } from 'react'
import Link from 'next/link'
import { SealedLetter, letterButton } from '@/components/SealedLetter'
import { supabase } from '@/lib/supabase'

export default function ConfirmPage() {
  const [status, setStatus] = useState<'loading' | 'signed-in' | 'confirmed' | 'error'>('loading')

  useEffect(() => {
    const handleEmailConfirmation = async () => {
      // Links that failed come back with an error in the address.
      const address = window.location.hash + window.location.search
      if (/error(_code|_description)?=/.test(address)) {
        setStatus('error')
        return
      }
      // The Supabase client signs the person in from the link by itself.
      const { data: { session } } = await supabase.auth.getSession()
      if (session) setStatus('signed-in')
      // An older link opened on another device confirms the email but can't
      // sign them in here.
      else if (/[?&]code=/.test(address)) setStatus('confirmed')
      else setStatus('error')
    }

    handleEmailConfirmation()
  }, [])

  if (status === 'loading') return <SealedLetter title="One moment" lead="Confirming your email..." />

  if (status === 'error') {
    return (
      <SealedLetter title="This link didn't work" lead="It may have expired, or already been used.">
        <p className="mb-5 text-lg leading-snug">Try signing in. If your email still needs confirming, you can send a new link there.</p>
        <Link href="/auth" className={letterButton}>Sign in</Link>
      </SealedLetter>
    )
  }

  const signedIn = status === 'signed-in'
  return (
    <SealedLetter title="You are confirmed" lead={signedIn ? 'Next, tell us a little about yourself.' : 'Sign in to tell us about yourself.'}>
      <Link href={signedIn ? '/join' : '/auth'} className={letterButton}>{signedIn ? 'Create your profile' : 'Sign in'}</Link>
    </SealedLetter>
  )
}
