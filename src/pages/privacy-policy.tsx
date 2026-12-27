import Head from "next/head";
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
        Additionally, we may collect usage data to improve the platform and enhance matchmaking.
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
            Settings. Your profile, photos, and sign-in will be removed from our systems. Messages you have already sent
            stay with the people you sent them to.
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

// The wooden rollers stay put at the top and bottom of the screen while the
// page scrolls, so the parchment appears to roll between them.
function Roller({ bottom = false }: { bottom?: boolean }) {
  const knob = "h-7 w-4 shrink-0 bg-[linear-gradient(#f2b83c_50%,#c98a1c_50%)] sm:h-9 sm:w-8";
  return (
    <div aria-hidden="true" className={cn("sticky z-10 flex items-center bg-[#4c0519] print:hidden", bottom ? "bottom-0 pb-3" : "top-0 pt-3")}>
      <span className={cn(knob, "rounded-l-xl rounded-r")} />
      <span
        className={cn(
          "h-11 flex-1 rounded-lg bg-[linear-gradient(#e9cf9c_16%,#f8e9c8_16%_46%,#e3c58c_46%_78%,#c9a463_78%)] sm:h-14",
          bottom ? "shadow-[0_-9px_14px_rgba(60,20,10,.22)]" : "shadow-[0_9px_14px_rgba(60,20,10,.3)]"
        )}
      />
      <span className={cn(knob, "rounded-l rounded-r-xl")} />
    </div>
  );
}

export default function PrivacyPolicy() {
  return (
    <>
      <Head>
        <title>Privacy Policy | Courtingly</title>
        <meta name="description" content="How Courtingly collects, uses and protects your information" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Alegreya+Sans:wght@400;500;700;800&family=Grenze+Gotisch:wght@500" />
      <div className="bg-white">
        <Header />
      </div>
      <main className="flex-1 bg-[#4c0519] [font-family:'Alegreya_Sans',system-ui,sans-serif] print:bg-white">
        <div className="mx-auto flex max-w-[1120px] justify-center gap-14 px-2 py-2 sm:px-6 lg:px-10">
          <nav aria-label="Sections of this policy" className="sticky top-0 hidden w-[250px] shrink-0 self-start pt-24 lg:block print:hidden">
            {SECTIONS.map(({ id, title }) => (
              <a key={id} href={`#${id}`} className="flex min-h-[44px] items-center text-[19px] font-medium leading-tight text-[#ffe3e7] hover:text-[#ffd166] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166]">
                {title}
              </a>
            ))}
          </nav>

          <article className="w-full min-w-0 max-w-[760px]">
            <Roller />
            <div className="mx-[26px] -my-2 bg-[#fbf0d9] px-[22px] pb-14 pt-11 text-lg font-medium leading-normal text-[#3a2212] shadow-[inset_16px_0_18px_-14px_rgba(140,90,30,.35),inset_-16px_0_18px_-14px_rgba(140,90,30,.35)] sm:mx-12 sm:px-14 sm:pb-20 sm:pt-16 sm:text-xl sm:leading-relaxed">
              <h1 className="text-center text-[46px] font-medium leading-none text-rose-800 [font-family:'Grenze_Gotisch',Georgia,serif] sm:text-[66px]">Privacy Policy</h1>
              <p className="mb-6 mt-2 text-center text-[17px] text-[#6b4a2e]">Last Updated: December 2026</p>
              <p>
                Courtingly values your privacy and is committed to protecting your personal information. This Privacy Policy
                explains how we collect, use, and safeguard your data.
              </p>
              {SECTIONS.map(({ id, title, body }) => (
                <section key={id} id={id} className="scroll-mt-24 pt-8">
                  <h2 className="mb-2 text-[30px] font-medium leading-tight text-rose-800 [font-family:'Grenze_Gotisch',Georgia,serif] sm:text-[35px]">{title}</h2>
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
            <Roller bottom />
          </article>
        </div>
      </main>
    </>
  );
}
