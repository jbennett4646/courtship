import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

  return (
    <div className="container flex items-center justify-center min-h-screen py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Choose a new password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === 'loading' && <p className="text-center">Checking your link...</p>}
          {status === 'expired' && (
            <>
              <p>This link has expired or was already used.</p>
              <Button asChild className="w-full">
                <Link href="/auth/forgot">Send a new link</Link>
              </Button>
            </>
          )}
          {status === 'ready' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="password"
                aria-label="New password"
                autoComplete="new-password"
                placeholder="New password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Saving...' : 'Save new password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
