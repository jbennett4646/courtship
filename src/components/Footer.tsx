import { Fragment } from 'react';
import Link from 'next/link';
import { useShownPages } from '@/hooks/useShownPages';
import { cn } from '@/lib/utils';

const Footer = ({ compact = false }: { compact?: boolean }) => {
  // These have a link only while the owner has them switched on.
  const shown = useShownPages();
  const extra = [['give', 'Give'], ['founder', 'Our founder']].filter(([name]) => shown.includes(name));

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
          {extra.map(([name, label]) => (
            <Fragment key={name}>
              <Link
                href={`/${name}`}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {label}
              </Link>
              <span className="text-sm text-muted-foreground">•</span>
            </Fragment>
          ))}
          <span className="text-sm text-muted-foreground">© 2026 Courtingly</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
