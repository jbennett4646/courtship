import type { AppProps } from 'next/app'
import '../styles/globals.css';
import { Toaster } from "@/components/ui/toaster"
import { Announcement } from "@/components/Announcement"
import { Arrivals } from "@/components/Arrivals"
import { StandingNotice } from "@/components/StandingNotice"
import { Visit } from "@/components/Visit"
import { useEffect, useState } from 'react';
import Head from 'next/head';
import Footer from '@/components/Footer';

export default function App({ Component, pageProps, router }: AppProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Get the color-scheme value from :root
    const root = document.documentElement;
    const computedStyle = getComputedStyle(root);
    const colorScheme = computedStyle.getPropertyValue('--mode').trim().replace(/"/g, '');
    if (colorScheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.add('light');
    }
    setMounted(true);
  }, []);

  // Prevent flash while theme loads
  if (!mounted) {
    return null;
  }

  return (
    <>
      <Head>
        <title>Courtingly</title>
      </Head>
      <div className="min-h-screen flex flex-col">
        <Component {...pageProps} />
        {/* Sign-up fills the whole screen; these two pages place their own, and the desk has tabs there. */}
        {!/^\/(join|faq|privacy-policy|desk)/.test(router.pathname) && <Footer />}
        <Toaster />
        <Arrivals />
        <StandingNotice />
        <Announcement />
        <Visit />
      </div>
    </>
  )
}