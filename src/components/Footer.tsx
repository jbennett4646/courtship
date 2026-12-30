import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PAGES_CHANGED } from '@/lib/ownerPages';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

const Footer = ({ compact = false }: { compact?: boolean }) => {
  // The founder's page has a link only while he has it switched on.
  const [founder, setFounder] = useState(false);
  useEffect(() => {
    const load = () => {
      supabase.rpc('shown_pages').then(({ data }) => setFounder(Array.isArray(data) && data.includes('founder')));
    };
    load();
    window.addEventListener(PAGES_CHANGED, load);
    return () => window.removeEventListener(PAGES_CHANGED, load);
  }, []);

  return (
    <footer className="w-full border-t mt-auto">
      <div className={cn("container mx-auto px-4", compact ? "py-3" : "py-6")}>
        <div className="flex flex-wrap justify-center items-center gap-x-3 gap-y-1 [&>*]:whitespace-nowrap">
          <Link 
            href="/faq" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            FAQs
          </Link>
          <span className="text-sm text-muted-foreground">•</span>
          <Link 
            href="/privacy-policy" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Privacy Policy
          </Link>
          <span className="text-sm text-muted-foreground">•</span>
          <Link 
            href="/marriage-ledger" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Marriage Ledger
          </Link>
          <span className="text-sm text-muted-foreground">•</span>
          {founder && (
            <>
              <Link
                href="/founder"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Our founder
              </Link>
              <span className="text-sm text-muted-foreground">•</span>
            </>
          )}
          <span className="text-sm text-muted-foreground">© 2026 Courtingly</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
