import Link from 'next/link';
import { cn } from '@/lib/utils';

const Footer = ({ compact = false }: { compact?: boolean }) => {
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
          <span className="text-sm text-muted-foreground">© 2026 Courtingly</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
