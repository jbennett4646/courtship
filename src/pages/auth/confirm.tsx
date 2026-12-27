import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'

export default function ConfirmPage() {
  const router = useRouter()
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

  return (
    <div className="container flex items-center justify-center min-h-screen py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Email Confirmation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === 'loading' && (
            <p className="text-center">Verifying your email...</p>
          )}
          {(status === 'signed-in' || status === 'confirmed') && (
            <div className="space-y-4">
              <p className="text-center text-green-600">
                Your email has been successfully verified!
              </p>
              <Button 
                className="w-full" 
                onClick={() => router.push(status === 'signed-in' ? '/join' : '/auth')}
              >
                {status === 'signed-in' ? 'Create Your Profile' : 'Continue to Sign In'}
              </Button>
            </div>
          )}
          {status === 'error' && (
            <div className="space-y-4">
              <p className="text-center text-red-600">
                There was an error verifying your email. The link may have expired or been used already. Try signing in: if your email still needs confirming, you can send a new link there.
              </p>
              <Button 
                className="w-full" 
                onClick={() => router.push('/auth')}
              >
                Back to Sign In
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}