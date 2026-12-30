import { useEffect, useRef } from "react";
import Head from "next/head";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { Fonts, HEART } from "@/components/join/shared";
import { cn } from "@/lib/utils";

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: "collect",
    title: "Information We Collect",
    body: (
      <p>
        We collect the information you provide when you create an account, such as your name, email, and profile details.
        Additionally, we may collect usage data to improve the platform and enhance matchmaking. We also store what you do on Courtingly, such as your messages, pledges, favors, keepsakes and
        courtships.
      </p>
    ),
  },
  {
    id: "use",
    title: "How We Use Your Information",
    body: (
      <>
        <p>Your data is used solely for the following purposes:</p>
        <List
          items={[
            "To create and manage your Courtingly account.",
            "To facilitate matchmaking, messaging, and profile discovery.",
            "To email you when someone writes to you or shows interest. You can turn these emails off in Settings.",
            "To maintain the security and integrity of Courtingly.",
            "To improve user experience and platform functionality.",
          ]}
        />
      </>
    ),
  },
  {
    id: "storage",
    title: "Data Storage & Security",
    body: (
      <>
        <p>
          Your data is securely stored using Supabase, a trusted backend service known for its strong security and
          enterprise-grade encryption standards. Supabase prioritizes privacy, data integrity, and access control, ensuring
          that your personal information remains protected against unauthorized access.
        </p>
        <p>
          Your profile is shown only to signed-in members. Photos are stored at a web address that anyone with the exact
          link can open without signing in, so please choose photos you are comfortable sharing.
        </p>
        <p>
          Pledges, favors, invitations and requests for a blessing are shown only to you and the person you send them to. Your keepsakes are
          shown only to you. If you declare a courtship, signed-in members can see that you are in one, but not with whom.
        </p>
        <p>
          If someone reports a member, the owner of Courtingly can read the report. If it came from a conversation, he can also
          read the most recent messages between those two people, and we keep a copy of them with the report, even if one of them later leaves.
          The person reported is never told who reported them.
        </p>
        <p>
          If you ask to join the Marriage Ledger, the first names, wedding date, story, and photo you send are shown to anyone once the owner
          approves them. Anything else you tell us on that form is read only by the owner.
        </p>
        <p>
          While we take all reasonable steps to safeguard your data, no online platform can guarantee absolute security. We
          encourage users to practice caution and use Courtingly responsibly.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Sharing of Information",
    body: (
      <p>
        We do not sell, rent, or share your personal data with third parties. Your information is used solely within
        Courtingly to provide matchmaking services and maintain platform security.
      </p>
    ),
  },
  {
    id: "choices",
    title: "Your Choices & Rights",
    body: (
      <List
        items={[
          <><strong>Updating Information:</strong> You may edit your profile and account details at any time.</>,
          <>
            <strong>Deleting Your Account:</strong> If you choose to leave Courtingly, you can delete your account in
            Settings. Your profile, photos, sign-in, pledges, favors, keepsakes, and courtships will be removed from our systems. Messages you have already sent
            stay with the people you sent them to. A story you shared in the Marriage Ledger stays until you ask us to take it down.
          </>,
        ]}
      />
    ),
  },
  {
    id: "updates",
    title: "Updates to This Policy",
    body: <p>We may update this policy as needed. Continued use of Courtingly means you accept any changes.</p>,
  },
  {
    id: "contact",
    title: "Contact Us",
    body: (
      <p>
        If you have any questions, reach out to{" "}
        <a href="mailto:josh@joshwbennett.com" className="break-words font-bold text-rose-800 underline underline-offset-2">josh@joshwbennett.com</a>.
      </p>
    ),
  },
];

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.6em] h-2 w-2 shrink-0 rotate-45 bg-rose-600" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

// Marks on the rolled paper, repeating every GRAIN_REPEAT pixels. They move with
// the page, as do the ridges on the handles, so both rolls look like they turn.
const GRAIN_REPEAT = 120;
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="${GRAIN_REPEAT}" fill="none" stroke="#7a4a1c"><path stroke-width="1.6" opacity=".5" d="M0 11h190M260 11h440M0 47h420M470 47h230M0 88h90M150 88h550"/><path opacity=".35" d="M60 24h330M430 31h270M0 63h260M330 70h250M90 102h400M540 109h160"/></svg>`
)}")`;

// One roll of the scroll. Paper winds onto the top roll as it leaves the bottom
// one, so the top grows and the bottom shrinks. The half of the strip nearest the
// text is see-through, so the paper always meets the roll.
function Roll({ bottom = false }: { bottom?: boolean }) {
  const wound = bottom ? "(1 - var(--read))" : "var(--read)";
  const handle = "h-[46%] w-4 shrink-0 bg-[#d99a24] sm:w-8";
  const ridges = {
    backgroundImage: "linear-gradient(rgba(90,45,0,.45),transparent 35%,rgba(255,240,190,.35) 50%,transparent 65%,rgba(90,45,0,.5)),repeating-linear-gradient(#0000 0 6px,rgba(110,60,0,.4) 6px 8px)",
    backgroundPosition: "0 0, 0 calc(0px - var(--turn))",
  };
  return (
    <div
      aria-hidden="true"
      className={cn(
        "sticky z-10 flex h-[68px] items-center sm:h-[92px] print:hidden",
        bottom ? "bottom-0 bg-[linear-gradient(transparent_50%,#4c0519_50%)]" : "top-0 bg-[linear-gradient(#4c0519_50%,transparent_50%)]"
      )}
    >
      <div className="flex w-full items-center [--least:30px] [--most:26px] sm:[--least:42px] sm:[--most:34px]" style={{ height: `calc(var(--least) + var(--most) * ${wound})` }}>
        <span className={cn(handle, "rounded-l-xl")} style={ridges} />
        <span
          className={cn("relative h-full flex-1 overflow-hidden rounded-[7px]", bottom ? "shadow-[0_-8px_14px_rgba(60,20,10,.28)]" : "shadow-[0_8px_14px_rgba(60,20,10,.34)]")}
          style={{ backgroundColor: "#f3dfb4", backgroundImage: GRAIN, backgroundPosition: "0 calc(0px - var(--turn))" }}
        >
          <span className="absolute inset-0 bg-[linear-gradient(rgba(96,50,12,.55),rgba(96,50,12,.12)_22%,rgba(255,250,230,.55)_42%,rgba(96,50,12,.1)_66%,rgba(96,50,12,.6))]" />
        </span>
        <span className={cn(handle, "rounded-r-xl")} style={ridges} />
      </div>
    </div>
  );
}

export default function PrivacyPolicy() {
  const page = useRef<HTMLElement>(null);

  // Turn the rolls as the paper moves. Written straight to the page, without
  // re-rendering, to keep up with fast scrolling.
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    let frame = 0;
    const turn = () => {
      frame = 0;
      const length = el.scrollHeight - el.clientHeight;
      const at = Math.min(Math.max(el.scrollTop, 0), length);
      el.style.setProperty("--read", String(length > 0 ? at / length : 0));
      el.style.setProperty("--turn", `${at % GRAIN_REPEAT}px`);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(turn);
    };
    turn();
    el.focus({ preventScroll: true }); // so arrow keys and the space bar scroll it
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <Head>
        <title>Privacy Policy | Courtingly</title>
        <meta name="description" content="How Courtingly collects, uses and protects your information" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preload" href="/fonts/alegreya-sans-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      {/* The header and footer stay put; only the paper between them moves. */}
      <div className="flex h-[100dvh] flex-col bg-white print:block print:h-auto">
        <Header />
        <main
          ref={page}
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto font-alegreya lining-nums overscroll-contain bg-[#4c0519] outline-none [--read:0] [--turn:0px] [scrollbar-color:#a8576b_#4c0519] motion-safe:scroll-smooth print:overflow-visible print:bg-white"
        >
          <div className="mx-auto flex max-w-[1120px] justify-center gap-14 px-2 sm:px-6 lg:px-10">
            <nav aria-label="Sections of this policy" className="sticky top-0 hidden w-[250px] shrink-0 self-start pt-24 lg:block print:hidden">
              {SECTIONS.map(({ id, title }) => (
                <a key={id} href={`#${id}`} className="flex min-h-[44px] items-center text-lg font-medium leading-tight text-[#ffe3e7] hover:text-[#ffd166] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166]">
                  {title}
                </a>
              ))}
            </nav>

            <article className="w-full min-w-0 max-w-[760px]">
              <Roll />
              <div className="mx-[26px] -my-[34px] bg-[#fbf0d9] px-[22px] pb-20 pt-[72px] text-[17px] font-medium leading-normal text-[#3a2212] shadow-[inset_16px_0_18px_-14px_rgba(140,90,30,.35),inset_-16px_0_18px_-14px_rgba(140,90,30,.35)] sm:mx-12 sm:-my-[46px] sm:px-14 sm:pb-28 sm:pt-[104px] sm:text-lg sm:leading-relaxed">
                <h1 className="text-center text-[46px] font-medium leading-none text-rose-800 [font-family:'Grenze_Gotisch',Georgia,serif] sm:text-[66px]">Privacy Policy</h1>
                <p className="mb-6 mt-2 text-center text-base text-[#6b4a2e]">Last Updated: December 2026</p>
                <p>
                  Courtingly values your privacy and is committed to protecting your personal information. This Privacy Policy
                  explains how we collect, use, and safeguard your data.
                </p>
                {SECTIONS.map(({ id, title, body }) => (
                  <section key={id} id={id} className="scroll-mt-[60px] pt-8 sm:scroll-mt-[84px]">
                    <h2 className="mb-2 text-[23px] font-extrabold leading-tight text-rose-800 sm:text-[27px]">{title}</h2>
                    <div className="space-y-3">{body}</div>
                  </section>
                ))}
                <p className="mt-10 text-center font-bold">By using Courtingly, you agree to this Privacy Policy.</p>
                <svg viewBox="0 0 100 100" className="mx-auto mt-5 w-[104px]" aria-hidden="true">
                  <path d="M50 3c8 0 10 7 17 8s13-3 18 4 0 12 4 19 9 9 8 17-8 9-9 16 3 14-4 19-12 0-19 4-8 8-16 7-9-7-16-8-14 3-19-4 0-12-4-19S2 58 3 50s8-9 9-16-3-13 4-19 12 0 19-4 7-8 15-8Z" fill="#9f1239" />
                  <circle cx="50" cy="50" r="31" fill="none" stroke="#e11d48" strokeWidth="3.5" />
                  <path d={HEART} fill="#ffd9de" transform="translate(29 28) scale(1.75)" />
                </svg>
              </div>
              <Roll bottom />
            </article>
          </div>
        </main>
        <Footer compact />
      </div>
    </>
  );
}
