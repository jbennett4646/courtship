import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Link from 'next/link'
import { authMessage, resendConfirmation, signIn, signUp } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/router'
import { useToast } from '@/components/ui/use-toast'
import { ToastAction } from '@/components/ui/toast'
import { titled } from '@/lib/courtship'
import { whatsWaiting } from '@/lib/welcome'

export default function AuthPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [tab, setTab] = useState('login')
  const [isLoading, setIsLoading] = useState(false)
  // Stays on screen, unlike a toast: what to do after registering.
  const [notice, setNotice] = useState<string | null>(null)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)

  // "Begin Thy Journey" opens this page ready to register.
  useEffect(() => {
    if (router.query.tab === 'register') setTab('register')
  }, [router.query.tab])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, isLogin: boolean) => {
    e.preventDefault()
    setIsLoading(true)
    setNotice(null)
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
          setNotice(
            `Check ${email} for a link to confirm your account, and look in your spam folder too. ` +
              "Nothing after a few minutes? You may already have an account: try signing in, or reset your password."
          )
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
      setNotice(`We sent another confirmation link to ${email}. Look in your spam folder too.`)
    }
  }

  return (
    <div className="container flex items-center justify-center min-h-screen py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome to Courtingly</CardTitle>
          <CardDescription>Sign in or create an account to continue</CardDescription>
        </CardHeader>
        <CardContent>
          {notice && (
            <p role="status" className="mb-4 rounded-lg bg-rose-50 p-4 text-sm text-rose-900">{notice}</p>
          )}
          {unconfirmedEmail && (
            <Button variant="outline" className="mb-4 w-full" onClick={() => handleResend(unconfirmedEmail)}>
              Send the confirmation email again
            </Button>
          )}
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={(e) => handleSubmit(e, true)}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="Email"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      placeholder="Password"
                      required
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? "Loading..." : "Sign In"}
                  </Button>
                  <Link href="/auth/forgot" className="block text-center text-sm underline">
                    Forgot password?
                  </Link>
                </div>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={(e) => handleSubmit(e, false)}>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Input
                      id="register-email"
                      name="email"
                      type="email"
                      placeholder="Email"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Input
                      id="register-password"
                      name="password"
                      type="password"
                      minLength={6}
                      placeholder="Password"
                      required
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={isLoading}
                  >
                    {isLoading ? "Loading..." : "Join the Realm"}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}