import { supabase } from './supabase'

// Plain-language versions of the errors people are most likely to meet.
const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Please try again, or reset your password.",
  email_not_confirmed: "Please confirm your email first. Look for a message from us, and check your spam folder.",
  over_email_send_rate_limit: "Too many emails have been requested. Please wait a while and try again.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  email_address_not_authorized: "We couldn't send a confirmation email. Please try again later.",
  email_exists: "That email already has an account here.",
  email_address_invalid: "That doesn't look like a working email address. Please check it.",
  user_banned: "This account has been closed. If you think that's a mistake, write to josh@joshwbennett.com.",
  same_password: "Please choose a password you haven't used here before.",
}

export function authMessage(error: { code?: string; status?: number; name?: string; message: string }) {
  if (error.name === 'AuthRetryableFetchError') {
    return "We couldn't reach the server. Check your connection and try again."
  }
  return (error.code && MESSAGES[error.code]) || error.message
}

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
  })
  return { data, error }
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export async function resendConfirmation(email: string) {
  return supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
  })
}

export async function sendPasswordReset(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset`,
  })
}

// The sign-in email changes only after the link in the email is tapped.
export async function changeEmail(email: string) {
  return supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${window.location.origin}/settings` }
  )
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}
