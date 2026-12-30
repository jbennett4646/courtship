import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Header from '@/components/Header';
import { EndCourtship } from '@/components/courtship/EndCourtship';
import { AccountActions } from '@/components/settings/AccountActions';
import { ReviewLink } from '@/components/settings/ReviewLink';
import { EmailChoices } from '@/components/settings/EmailChoices';
import { FieldEditor } from '@/components/settings/FieldEditor';
import { FounderSettings } from '@/components/settings/FounderSettings';
import { ProfileProgress } from '@/components/ProfileProgress';
import { ProfilePreview } from '@/components/settings/ProfilePreview';
import { UnsavedChanges } from '@/components/settings/UnsavedChanges';
import { toast } from '@/components/ui/use-toast';
import { ageProblem, careerPreference, cleanProfile, countProblem } from '@/lib/profileRules';
import { isBlank, sectionsFor } from '@/lib/settingsFields';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

// What an emailed "change your email" link came back with. Read right away,
// because the Supabase client clears it from the address once it is used.
let linkResult = typeof window === 'undefined' ? '' : window.location.hash;

// Typing 24 over a stored 24 is not a change, though one is text and one a number.
const plain = (v: unknown) => (Array.isArray(v) ? JSON.stringify(v) : String(v ?? ''));
const same = (a: unknown, b: unknown) => plain(a) === plain(b);

export default function SettingsPage() {
  const router = useRouter();
  const [saved, setSaved] = useState<any>(null); // as stored
  const [profile, setProfile] = useState<any>(null); // as edited
  const [email, setEmail] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [sectionId, setSectionId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/auth');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching profile:', error);
        setLoadFailed(true);
        return;
      }

      // Signed in, but the questionnaire was never finished.
      if (!data) {
        router.push('/join');
        return;
      }

      const start = data.career_preference
        ? { ...data, career_preference: careerPreference(data.career_preference) }
        : data;
      setEmail(session.user.email ?? '');
      setSaved(start);
      setProfile(start);
      // Open on the first part that still needs answers.
      setSectionId(data.founder ? '' : sectionsFor(start).find((s) => s.fields.some((f) => isBlank(start[f.key])))?.id ?? '');

      const link = new URLSearchParams(linkResult.slice(1));
      linkResult = '';
      if (link.get('error') || link.get('error_code')) {
        toast({ title: "That link didn't work", description: 'It may have expired. You can send a new one below.', variant: 'destructive' });
      } else if (link.get('message')) {
        toast({ title: 'One more step', description: 'Now tap the link we sent to your other email address.' });
      } else if (link.get('type') === 'email_change') {
        toast({ title: 'Email changed', description: `You now sign in with ${session.user.email}.` });
      }
    };

    load();
    // Load once: reloading would throw away what the person is typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changed = useMemo(
    () => (profile ? Object.keys(profile).filter((key) => !same(profile[key], saved[key])) : []),
    [profile, saved]
  );
  const dirty = changed.length > 0;

  // Ask before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const put = useCallback((key: string, value: any) => setProfile((p: any) => ({ ...p, [key]: value })), []);

  if (!profile) {
    return (
      <div className="flex flex-1 flex-col bg-stone-100">
        <Header />
        <div className="flex min-h-[50vh] items-center justify-center px-4">
          {loadFailed ? (
            <div className="space-y-4 text-center">
              <p>Your settings couldn&apos;t load.</p>
              <button type="button" onClick={() => window.location.reload()} className="min-h-[46px] rounded-lg bg-rose-700 px-5 font-semibold text-white">
                Try again
              </button>
            </div>
          ) : (
            <div role="status" aria-label="Loading your settings" className="h-8 w-8 animate-spin rounded-full border-b-2 border-rose-700" />
          )}
        </div>
      </div>
    );
  }

  const sections = sectionsFor(profile);
  const section = sections.find((s) => s.id === sectionId) ?? sections[0];
  const blanksIn = (id: string) => (profile.founder ? 0 : sections.find((s) => s.id === id)?.fields.filter((f) => isBlank(profile[f.key])).length ?? 0);
  const showSectionWith = (key: string) =>
    setSectionId(sections.find((s) => s.fields.some((f) => f.key === key))?.id ?? '');

  // Sends these answers and says what that means for the profile.
  const store = async (updates: any, said?: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', saved.id)
      .select('complete')
      .single();
    if (error) throw error;
    const complete = !!data?.complete;
    // Only what was sent is saved: anything typed meanwhile stays unsaved.
    setSaved((s: any) => ({ ...s, complete }));
    setProfile((p: any) => ({ ...p, complete }));
    if (profile.founder || saved.complete === complete) {
      if (said) toast({ title: 'Saved', description: said });
    } else if (complete) {
      toast({ title: 'Your profile is complete', description: 'Others can see you now, and you can show interest in them.' });
    } else {
      toast({ title: 'Saved', description: 'Your profile is hidden until every question is answered.' });
    }
  };

  // A photo is finished once it's chosen, so it doesn't wait for Save.
  const savePhoto = async (url: string): Promise<boolean> => {
    try {
      await store({ profile_image: url });
      setSaved((s: any) => ({ ...s, profile_image: url }));
      put('profile_image', url);
      return true;
    } catch (error) {
      console.error('Error saving photo:', error);
      return false;
    }
  };

  const save = async (): Promise<boolean> => {
    if (saving) return false;
    if (!dirty) return true;

    const noName = !profile.first_name?.trim() || !profile.last_name?.trim();
    const badAge = profile.founder ? null : ageProblem(profile.age);
    const badCount = countProblem(profile);
    if (noName || badAge || badCount) {
      showSectionWith(noName ? 'first_name' : badAge ? 'age' : 'brothers_count');
      toast({
        title: 'Not saved yet',
        description: noName ? 'First and last name are required.' : badAge ?? badCount ?? '',
        variant: 'destructive',
      });
      return false;
    }

    setSaving(true);
    // Send only what changed, so nothing else can be overwritten.
    const edited = Object.fromEntries(changed.map((key) => [key, profile[key]]));
    try {
      await store(cleanProfile(edited), 'Your profile is up to date.');
      setSaved((s: any) => ({ ...s, ...edited }));
      return true;
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Your changes weren't saved",
        description: 'Check your connection and try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-stone-100 text-stone-900">
      <div className="bg-background">
        <Header />
      </div>
      <main className={cn('mx-auto w-full max-w-6xl flex-1 px-4 pt-5 lg:flex lg:items-start lg:gap-9 lg:px-8 lg:pt-8', dirty ? 'pb-28' : 'pb-12')}>
        <div className="lg:sticky lg:top-8 lg:w-[370px] lg:shrink-0">
          <ProfilePreview profile={profile} onPhoto={savePhoto} />
        </div>

        <div className="mt-6 min-w-0 flex-1 lg:mt-0">
          <h1 className="text-3xl font-bold tracking-tight">Edit your profile</h1>
          {!profile.founder && (
            <div className="mt-3 empty:hidden">
              <ProfileProgress profile={profile} />
            </div>
          )}
          <nav aria-label="Profile sections" className="-mx-4 mt-3 flex gap-5 overflow-x-auto border-b border-stone-300 px-4 lg:mx-0 lg:flex-wrap lg:gap-x-4 lg:gap-y-0 lg:px-0">
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-current={s === section ? 'true' : undefined}
                onClick={() => setSectionId(s.id)}
                className={cn(
                  'min-h-[46px] shrink-0 whitespace-nowrap border-b-[3px] text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-700',
                  s === section ? 'border-rose-700 font-bold' : 'border-transparent font-medium text-stone-600 hover:text-stone-900'
                )}
              >
                {s.name}
                {blanksIn(s.id) > 0 && (
                  <span className="relative ml-1.5 rounded-full bg-rose-100 px-2 py-0.5 text-sm font-semibold text-rose-800">
                    {blanksIn(s.id)}
                    <span className="sr-only"> left</span>
                  </span>
                )}
              </button>
            ))}
          </nav>

          <form id="profile-form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }} className="mt-6 grid items-start gap-5 sm:grid-cols-2">
            {section.fields.map((field) => (
              <FieldEditor key={field.key} field={field} unanswered={!profile.founder && isBlank(profile[field.key])} value={profile[field.key]} onChange={(value) => put(field.key, value)} />
            ))}
          </form>

          {profile.founder && <FounderSettings userId={saved.id} startHidden={!!saved.hidden} />}
          <EndCourtship />
          <EmailChoices userId={saved.id} />
          <ReviewLink />
          <AccountActions email={email} />
        </div>
      </main>

      <UnsavedChanges dirty={dirty} saving={saving} onSave={save} />

      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-300 bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-3 lg:px-8">
            <p role="status" className="mr-auto font-semibold">
              {changed.length === 1 ? '1 unsaved change' : `${changed.length} unsaved changes`}
            </p>
            <button type="button" disabled={saving} onClick={() => setProfile(saved)} className="min-h-[46px] rounded-lg border border-stone-400 bg-white px-4 font-semibold disabled:opacity-60">
              Undo
            </button>
            <button type="submit" form="profile-form" disabled={saving} className="min-h-[46px] rounded-lg bg-rose-700 px-5 font-semibold text-white hover:bg-rose-800 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
