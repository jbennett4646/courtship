import { useEffect, useState } from 'react'
import { LetterField, SealedLetter, flapLink, letterButton, letterLink } from '@/components/SealedLetter'
import Link from 'next/link'
import { authMessage, resendConfirmation, signIn, signUp } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/router'
import { useToast } from '@/components/ui/use-toast'
import { ToastAction } from '@/components/ui/toast'
import { titled } from '@/lib/courtship'
import { whatsWaiting } from '@/lib/welcome'
import { cn } from '@/lib/utils'

export default function AuthPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  // The address a confirmation link went to. Replaces the form.
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)

  // "Begin Thy Journey" opens this page ready to register.
  useEffect(() => {
    if (router.query.tab === 'register') setTab('register')
  }, [router.query.tab])

  // The owner can stop new sign-ups for a while.
  const [closed, setClosed] = useState(false)
  useEffect(() => {
    supabase.rpc('site_settings').then(({ data }) => setClosed((data as any)?.joins_open === false))
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, isLogin: boolean) => {
    e.preventDefault()
    setIsLoading(true)
    setSentTo(null)
    setUnconfirmedEmail(null)

    const formData = new FormData(e.currentTarget)
    const email = (formData.get('email') as string).trim()
    const password = formData.get('password') as string

    try {
      const { data, error } = isLogin 
        ? await signIn(email, password)
        : await signUp(email, password)

      if (error) {
        if (error.code === 'email_not_confirmed') setUnconfirmedEmail(email)
        toast({
          variant: "destructive",
          title: isLogin ? "You're not signed in" : "Your account wasn't created",
          description: authMessage(error),
        })
      } else {
        if (data.session && data.user) {
          // People who haven't finished a profile yet carry on with that.
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('type, first_name, last_name')
            .eq('id', data.user.id)
            .maybeSingle()
          router.push(profile || profileError ? '/' : '/join')
          if (!profile) {
            toast({
              seal: 'heart',
              title: isLogin ? 'Welcome back' : 'Welcome to Courtingly',
              description: profileError ? 'You are signed in.' : 'Next, tell us a little about yourself.',
            })
            return
          }
          const { description, href, link } = await whatsWaiting(data.user.id)
          toast({
            seal: 'heart',
            title: `Welcome back, ${titled(profile as any)}`,
            description,
            ...(href && {
              duration: 10000,
              action: (
                <ToastAction altText={`${link}: open ${href}`} asChild>
                  <Link href={href}>{link}</Link>
                </ToastAction>
              ),
            }),
          })
        } else {
          // Same words whether or not the email is already registered, so
          // nobody can use this form to find out who is a member.
          setSentTo(email)
        }
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Something went wrong",
        description: "Check your connection and try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async (email: string) => {
    const { error } = await resendConfirmation(email)
    setUnconfirmedEmail(null)
    if (error) {
      toast({ variant: "destructive", title: "The link wasn't sent", description: authMessage(error) })
    } else {
      setSentTo(email)
    }
  }

  const switchTo = (next: 'login' | 'register') => {
    setTab(next)
    setSentTo(null)
    setUnconfirmedEmail(null)
  }

  if (sentTo) {
    return (
      <SealedLetter
        title="Check your email"
        lead={<p role="status">We sent a link to <strong className="break-words">{sentTo}</strong>. Open it to confirm your account.</p>}
        flap={<button type="button" onClick={() => switchTo('login')} className={flapLink}>Back to sign in</button>}
      >
        <p className="text-lg leading-snug">
          Look in your spam folder too. Nothing after a few minutes? You may already have an account: try signing in, or{' '}
          <Link href="/auth/forgot" className="font-bold text-rose-800 underline underline-offset-4">reset your password</Link>.
        </p>
      </SealedLetter>
    )
  }

  const joining = tab === 'register'
  if (joining && closed) {
    return (
      <SealedLetter
        title="The gates are closed"
        lead="Courtingly isn't taking new members right now. Please come back soon."
        flap={<>Already a member?<button type="button" onClick={() => switchTo('login')} className={flapLink}>Sign in</button></>}
      >
        <p className="text-lg leading-snug">Questions? Write to <a href="mailto:josh@joshwbennett.com" className="break-words font-bold text-rose-800 underline underline-offset-4">josh@joshwbennett.com</a>.</p>
      </SealedLetter>
    )
  }
  return (
    <SealedLetter
      title={joining ? 'You are invited' : 'Welcome back'}
      lead={joining ? 'to meet a godly husband or wife. Create your account to begin.' : 'It is good to see you again.'}
      flap={
        <>
          {joining ? 'Already a member?' : 'New to Courtingly?'}
          <button type="button" onClick={() => switchTo(joining ? 'login' : 'register')} className={flapLink}>
            {joining ? 'Sign in' : 'Create an account'}
          </button>
        </>
      }
    >
      {unconfirmedEmail && (
        <button type="button" className={cn(letterButton, 'mb-4 border-2 border-rose-800 bg-transparent text-rose-800 hover:bg-rose-100')} onClick={() => handleResend(unconfirmedEmail)}>
          Send the confirmation email again
        </button>
      )}
      <form onSubmit={(e) => handleSubmit(e, !joining)} className="flex flex-col gap-4">
        <LetterField label="Email" name="email" type="email" autoComplete={joining ? 'email' : 'username'} value={email} onChange={(e) => setEmail(e.target.value)} required />
        <LetterField
          key={tab}
          label={joining ? 'Password, at least 6 characters' : 'Password'}
          name="password"
          type="password"
          autoComplete={joining ? 'new-password' : 'current-password'}
          minLength={joining ? 6 : undefined}
          required
        />
        <button type="submit" disabled={isLoading} className={letterButton}>
          {isLoading ? 'One moment...' : joining ? 'Join the realm' : 'Sign in'}
        </button>
        {joining ? (
          <p className="text-[17px] leading-snug">Next, we will email you a link to confirm your address.</p>
        ) : (
          <Link href="/auth/forgot" className={cn(letterLink, '-my-1.5 self-start')}>Forgot password?</Link>
        )}
      </form>
    </SealedLetter>
  )
}
