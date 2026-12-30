import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Header from "@/components/Header";
import { ProfileView } from "@/components/ProfileView";
import { FounderCard, FounderProfile } from "@/components/Founder";
import { ProfileProgress } from "@/components/ProfileProgress";
import { ProfileActions } from "@/components/courtship/ProfileActions";
import { useCourtship } from "@/hooks/useCourtship";
import { Fonts } from "@/components/join/shared";
import { GiLockedHeart } from "react-icons/gi";
import { getProfiles, type Profile } from "@/lib/supabase";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { ProfileFilters } from "@/components/ProfileFilters";
import { ProfileGrid } from "@/components/ProfileGrid";
import {
  isItemSet,
  rankProfiles,
  type FilterItem,
  type TargetType,
} from "@/lib/profileFilters";
import { cn } from "@/lib/utils";

type FilterType = "knight" | "lady" | "patriarch" | "keepsakes" | "my-profile";

const NOUNS: Record<TargetType, [string, string]> = {
  lady: ["lady", "ladies"],
  knight: ["knight", "knights"],
  patriarch: ["patriarch", "patriarchs"],
};

export default function Profiles() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterType | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorLink, setErrorLink] = useState<{ href: string; label: string } | null>(null);
  const [userType, setUserType] = useState<FilterType | null>(null);
  // The person whose full profile is open; null shows everyone.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [items, setItems] = useState<FilterItem[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false); // phone only
  const hasLoaded = useRef(false);
  const openedFromLink = useRef(false);
  const listScroll = useRef(0);
  const courtship = useCourtship();
  const kept = courtship.data?.kept ?? [];

  useEffect(() => {
    const fetchUserAndProfiles = async () => {
      try {
        // Later refreshes happen quietly so an open panel or profile stays put.
        if (!hasLoaded.current) setLoading(true);
        setError(null);
        
        // Get current user
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const user = session?.user;
        if (!user) {
          setErrorLink({ href: '/auth', label: 'Sign in' });
          setError("Please sign in to view profiles");
          return;
        }

        setCurrentUserId(user.id);

        // Get user's profile type
        const { data: userProfile, error: profileError } = await supabase
          .from('profiles')
          .select('type')
          .eq('id', user.id)
          .maybeSingle();
        if (profileError) throw profileError;

        if (!userProfile) {
          setErrorLink({ href: '/join', label: 'Complete your profile' });
          setError("Please complete your profile to view others");
          return;
        }

        if (userProfile) {
          setUserType(userProfile.type as FilterType);
          
          // Set initial filter based on user type
          if (!filter) {
            if (userProfile.type === 'knight') {
              setFilter('lady');
            } else if (userProfile.type === 'lady') {
              setFilter('knight');
            } else if (userProfile.type === 'patriarch') {
              setFilter('knight');
            }
          }
        }

        // Fetch all profiles
        const data = await getProfiles();
        if (data) {
          setProfiles(data);
          hasLoaded.current = true;
        }
      } catch (err) {
        console.error('Error fetching profiles:', err);
        // A brief connection drop shouldn't replace a page that already works.
        if (hasLoaded.current) return;
        setErrorLink(null);
        setError("Profiles couldn't load. Check your connection and refresh the page.");
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndProfiles();

    // Add visibility change listener
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchUserAndProfiles();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [filter]);

  // The profile type currently being browsed (drives which filters apply).
  const targetType: TargetType | null =
    filter === 'my-profile' || filter === 'keepsakes' || !filter
      ? null
      : userType === 'knight'
      ? (filter as TargetType)
      : 'knight';

  // Couples in a courtship aren't shown to anyone else, so wait to know who they are.
  const busy = loading || (!!userType && !courtship.data && !courtship.failed);

  // Who this person may see, before their own filters are applied.
  const visibleProfiles = profiles.filter((profile) => {
    if (!userType || !filter || !currentUserId) return false;

    // Show only current user's profile when "my-profile" is selected
    if (filter === 'my-profile') {
      return profile.id === currentUserId;
    }

    // The founder is shown on his own, and unfinished profiles not at all.
    if (profile.founder || !profile.complete) return false;

    // People I've kept, as long as I'd see them when browsing.
    if (filter === 'keepsakes') {
      return kept.includes(profile.id) && (userType === 'knight') !== (profile.type === 'knight');
    }

    // Nobody browses their way to someone who's taken.
    if (courtship.data?.courting.has(profile.id) && profile.id !== courtship.partnerId) return false;

    // Role-based visibility
    if (userType === 'knight') {
      // Knights can view ladies and patriarchs
      return profile.type === filter && (filter === 'lady' || filter === 'patriarch');
    }
    // Ladies and patriarchs can only view knights
    return profile.type === 'knight';
  });

  const ranked = rankProfiles(visibleProfiles, targetType ? items : []);
  const activeCount = items.filter(isItemSet).length;
  const hasNiceToHaves = items.some((i) => !i.must && isItemSet(i));
  const selectedIndex = ranked.findIndex((r) => r.profile.id === selectedId);
  const me = profiles.find((p) => p.id === currentUserId);
  const founder = profiles.find((p) => p.founder && p.id !== currentUserId);
  const ownProfile = filter === 'my-profile' ? visibleProfiles[0] : undefined;
  const openProfile = ownProfile ?? ranked[selectedIndex]?.profile ?? profiles.find((p) => p.id === selectedId);

  const countLabel = filter === 'keepsakes'
    ? `${ranked.length} ${ranked.length === 1 ? 'keepsake' : 'keepsakes'}`
    : targetType
    ? `${ranked.length} ${NOUNS[targetType][ranked.length === 1 ? 0 : 1]}`
    : '';

  // Filters are specific to the type of profile being viewed, so switching
  // the toggle starts over.
  const changeFilter = (next: FilterType) => {
    setFilter(next);
    setItems([]);
    setSelectedId(null);
  };

  const showProfile = (id: string) => {
    listScroll.current = window.scrollY;
    setSelectedId(id);
    window.scrollTo(0, 0);
  };

  const closeProfile = () => {
    setSelectedId(null);
    // Return to the same place in the list.
    requestAnimationFrame(() => window.scrollTo(0, listScroll.current));
  };

  // /profiles?view=<id> opens one person directly (linked from Messages).
  useEffect(() => {
    const id = router.query.view;
    if (openedFromLink.current || typeof id !== 'string' || !userType) return;
    const target = profiles.find((p) => p.id === id);
    if (!target) return;
    openedFromLink.current = true;
    if (target.founder) {
      setSelectedId(id);
      return;
    }
    const allowed =
      userType === 'knight' ? target.type !== 'knight' : target.type === 'knight';
    if (!allowed) return;
    setFilter(target.type);
    setSelectedId(id);
  }, [router.query.view, profiles, userType]);

  // The phone filter panel covers the page, so stop the page behind scrolling.
  useEffect(() => {
    if (!filtersOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [filtersOpen]);

  // Knights see ladies and patriarchs; ladies and patriarchs see knights.
  const tabs: [FilterType, string][] = [
    ...(userType === 'knight'
      ? ([['lady', 'Ladies'], ['patriarch', 'Patriarchs']] as [FilterType, string][])
      : ([['knight', 'Knights']] as [FilterType, string][])),
    ['keepsakes', 'Keepsakes'],
    ['my-profile', 'My profile'],
  ];

  // Step through the ranked list from an open profile, wrapping at the ends.
  const step = (by: number) => {
    if (ranked.length === 0) return;
    const next = (selectedIndex + by + ranked.length) % ranked.length;
    setSelectedId(ranked[next].profile.id);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Head>
        <title>Courtingly</title>
        <meta name="description" content="Browse noble knights and fair ladies seeking traditional relationships" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      {profiles.some((p) => p.type === 'patriarch') && <Fonts families="family=Grenze+Gotisch:wght@500" />}
      <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900">
        <div className="bg-white">
          <Header />
        </div>
        <main className="mx-auto w-full flex-1 max-w-[1280px] px-4 py-4 sm:px-6 sm:py-7 lg:px-10">
          <h1 className="sr-only">Browse</h1>

          {userType && (
            <div className="-mx-4 mb-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:mb-6 sm:gap-6 sm:px-0">
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  onClick={() => changeFilter(value)}
                  className={cn(
                    "min-h-[46px] shrink-0 whitespace-nowrap border-b-[3px] text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500 sm:text-xl",
                    filter === value ? "border-stone-900 font-bold" : "border-transparent font-semibold text-stone-600 hover:text-stone-900"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {busy && !error && (
            <div className="text-center py-8">
              <p className="text-lg">Loading profiles...</p>
            </div>
          )}

          {error && (
            <div className="text-center py-8 flex flex-col items-center gap-4">
              <GiLockedHeart className="w-32 h-32 text-rose-500" />
              <p className="text-red-500 text-lg">{error}</p>
              {errorLink && (
                <Button onClick={() => router.push(errorLink.href)}>{errorLink.label}</Button>
              )}
            </div>
          )}

          {!busy && !error && me && !me.founder && (
            <div className="mb-4 empty:hidden sm:mb-6">
              <ProfileProgress profile={me} link />
            </div>
          )}

          {!busy && !error && userType && openProfile && (
            <div className={cn(!ownProfile && "pb-24 md:pb-0")}>
              {!ownProfile && (
                <div className="mb-4">
                  <Button variant="outline" className="h-11 rounded-xl border-stone-400 bg-white" onClick={closeProfile}>
                    <ArrowLeft className="h-4 w-4" />
                    Back to everyone
                  </Button>
                </div>
              )}
              {openProfile.founder ? <FounderProfile person={openProfile} /> : <ProfileView
                key={openProfile.id}
                profile={openProfile}
                items={ownProfile ? [] : items}
                courting={courtship.data?.courting.has(openProfile.id)}
                actions={openProfile.id !== currentUserId && <ProfileActions person={openProfile} courtship={courtship} />}
              />}
              {!ownProfile && selectedIndex >= 0 && (
                <div className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-center gap-4 border-t bg-white p-3 md:static md:mt-4 md:border-0 md:bg-transparent">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous profile"
                    onClick={() => step(-1)}
                    className="h-11 w-11"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                  <span className="text-sm font-medium">
                    {selectedIndex + 1} / {ranked.length}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next profile"
                    onClick={() => step(1)}
                    className="h-11 w-11"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {!busy && !error && filter === 'keepsakes' && !openProfile && (
            ranked.length > 0 ? (
              <>
                <h2 className="mb-1 text-xl font-bold">{countLabel}</h2>
                <p className="mb-4 text-stone-600">Only you can see who you keep.</p>
                <ProfileGrid people={ranked} items={[]} courting={courtship.data?.courting} onOpen={showProfile} />
              </>
            ) : (
              <div className="py-16 text-center">
                <p className="text-lg font-semibold">No keepsakes yet</p>
                <p className="mx-auto max-w-[28em] text-stone-600">Open a profile and tap Keep to find it here later. Only you can see who you keep.</p>
              </div>
            )
          )}

          {!busy && !error && userType && targetType && (
            // Kept mounted while a profile is open so the panel keeps its place.
            <div className={cn("lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-8", openProfile && "hidden lg:hidden")}>
              <aside
                className={cn(
                  "bg-white lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:shadow-lg lg:shadow-stone-900/10",
                  filtersOpen ? "fixed inset-0 z-50 h-[100dvh]" : "hidden"
                )}
              >
                <ProfileFilters
                  key={targetType}
                  targetType={targetType}
                  items={items}
                  onChange={setItems}
                  onClose={() => setFiltersOpen(false)}
                  closeLabel={ranked.length ? `Show ${countLabel}` : "No matches yet"}
                />
              </aside>

              <section>
                {founder && (
                  <div className="mb-5">
                    <FounderCard person={founder} onOpen={() => showProfile(founder.id)} />
                  </div>
                )}
                <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <h2 className="text-xl font-bold">{countLabel}</h2>
                  {hasNiceToHaves && ranked.length > 0 && (
                    <span className="hidden text-stone-600 sm:inline">
                      Most nice to haves first
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(true)}
                    className="ml-auto flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-700 px-5 font-semibold text-white lg:hidden"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    {activeCount ? `Filters (${activeCount})` : "Filters"}
                  </button>
                </div>
                {ranked.length > 0 ? (
                  <ProfileGrid people={ranked} items={items} courting={courtship.data?.courting} onOpen={showProfile} />
                ) : (
                  <div className="py-16 text-center">
                    <p className="text-lg font-semibold">
                      {activeCount ? "No one has every must have" : "No profiles found"}
                    </p>
                    {activeCount > 0 && (
                      <p className="text-stone-600">Try changing one to a nice to have.</p>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
