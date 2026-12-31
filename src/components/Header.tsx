import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Logo from './Logo';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { signOut } from '@/lib/auth';
import { canLeave } from '@/lib/unsaved';
import { useToast } from '@/components/ui/use-toast';
import { GoGear, GoSignOut } from "react-icons/go";
import { GiCrownedHeart, GiNestedHearts, GiHeartKey, GiPresent, GiTiedScroll } from "react-icons/gi";
import { cn } from '@/lib/utils';
import { SealCount } from '@/components/WaxSeal';
import { useShownPages } from '@/hooks/useShownPages';
import { useTabCount } from '@/hooks/useTabCount';
import { useCourtshipNews } from '@/hooks/useCourtship';
import { useUnreadCounts } from '@/hooks/useUnreadCounts';

const Header = () => {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { total: unread } = useUnreadCounts(isLoggedIn);
  const news = useCourtshipNews(isLoggedIn);
  useTabCount(unread + news);
  const giving = useShownPages().includes('give');
  const isJoinPage = router.pathname.startsWith('/join');
  const isAuthPage = router.pathname === '/auth';

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setIsLoggedIn(!!session);
    };
    
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    if (!(await canLeave())) return;
    const { error } = await signOut();
    if (error) {
      toast({
        variant: "destructive",
        title: "Error signing out",
        description: error.message,
      });
    } else {
      router.push('/');
    }
  };

  const NavButton = ({ href, icon: Icon, label, badge = 0, onClick }: { href?: string; icon: any; label: string; badge?: number; onClick?: () => void }) => {
    const content = (
      <Button
        variant="ghost"
        className={cn(
          "flex flex-col items-center gap-1 h-auto py-2 px-1.5 max-[389px]:px-0.5 md:px-3",
          "hover:bg-accent hover:text-accent-foreground",
          "md:flex-row md:gap-2"
        )}
        onClick={onClick}
      >
        <span className={cn("relative", badge > 0 && "md:mr-3.5")}>
          <Icon className="h-5 w-5 text-rose-500" />
          {badge > 0 && (
            <SealCount count={badge} className="absolute -right-[17px] -top-[15px] h-[29px] w-[29px]" />
          )}
        </span>
        <span className="text-xs md:text-sm">{label}</span>
      </Button>
    );

    return href ? <Link href={href}>{content}</Link> : content;
  };

  return (
    <div className="w-full border-b">
      <div className="flex justify-between items-center py-2 sm:py-4 px-3 sm:px-6 lg:px-8 gap-2 sm:gap-4">
        <div className="cursor-pointer" onClick={() => router.push("/")}>
          <Logo />
        </div>
        
        <div className="flex items-center justify-end sm:gap-1">
          {isLoggedIn && (
            <NavButton 
              href="/messages"
              icon={GiTiedScroll}
              label="Messages"
              badge={unread + news}
            />
          )}
          {isLoggedIn ? (
            <>
              <NavButton href="/profiles" icon={GiHeartKey} label="Browse" />
              {giving && <NavButton href="/give" icon={GiPresent} label="Give" />}
              <NavButton 
                href="/settings"
                icon={GoGear}
                label="Settings"
              />
              <NavButton icon={GoSignOut} label="Sign Out" onClick={handleSignOut} />
            </>
          ) : (
            <>
              {giving && !isAuthPage && (
                <Link href="/give" aria-current={router.pathname === '/give' ? 'page' : undefined} className="inline-flex h-10 items-center gap-2 rounded-md border border-rose-600 px-3 sm:px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
                  <GiPresent aria-hidden className="h-5 w-5 text-rose-500" />
                  Give
                </Link>
              )}
              {!isAuthPage && (
                <Button 
                  onClick={() => router.push("/auth")} 
                  className="ml-1 bg-rose-500 hover:bg-rose-600 text-white"
                >
                  Sign In/Register
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Header;