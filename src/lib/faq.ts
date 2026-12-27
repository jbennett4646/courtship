// The questions on the FAQ page, in order. Each answer is a list of paragraphs;
// `steps` turns the lines after a paragraph into a numbered list.

export type Answer = { text: string; steps?: string[] };

export const FAQ: { question: string; answer: Answer[] }[] = [
  {
    question: "What is Courtingly?",
    answer: [
      { text: "Courtingly is a Christian courtship platform designed to foster faith-based relationships that honor biblical principles, traditional values, and intentional matchmaking. In today's society, the path to marriage and family has become increasingly difficult. Economic burdens, career pressures, cultural distractions, and secular influences all work against young adults. Courtingly was founded to make it easier for Christians to form marriages earlier, build families, and raise the next generation in faith." },
    ],
  },
  {
    question: "How do I sign up for Courtingly?",
    answer: [
      { text: "You can sign up by creating an account and confirming your email. Once your account is verified, you can join the realm by answering a few questions for your role: Knights (for men), Ladies (for women), Patriarchs (for fathers)." },
    ],
  },
  {
    question: "How is Courtingly different from other dating platforms?",
    answer: [
      { text: "Courtingly is designed for Christians seeking marriage-oriented relationships rooted in biblical values and intentional courtship, rather than casual dating or fleeting connections." },
      { text: "We emphasize biblical values, intentional courtship, and provide role-based profiles that reflect Christian principles and traditions. One of our unique features is the Patriarch Profile, which allows fathers to play a guiding role in presenting their daughter for courtship, reflecting traditional Christendom values of family-led matchmaking." },
      { text: "Additionally, we offer role-based profiles - Knights for men, Ladies for women - allowing users to express their vision for marriage within a structured, faith-centered framework. At Courtingly, we uphold the sanctity of marriage as a covenant under God and provide a platform where like-minded individuals can seek lifelong, Christ-centered unions." },
    ],
  },
  {
    question: "Is Courtingly free to use?",
    answer: [
      { text: "Yes, Courtingly is completely free to use. We believe that finding a Christ-centered spouse should not come with financial barriers, and we are committed to keeping this platform open to all who seek biblical courtship. While Courtingly is free to use, we gratefully accept voluntary donations. If you met your spouse through Courtingly, please consider making a voluntary donation to help maintain the platform and make it accessible for others seeking traditional Christian marriages!" },
    ],
  },
  {
    question: "How does matchmaking work on Courtingly?",
    answer: [
      { text: "Users can browse profiles to find potential matches based on faith, values, and compatibility. Courtingly also provides a messaging feature, allowing users to communicate directly once they have found someone of interest. While we facilitate meaningful introductions, the next steps are entirely up to you." },
    ],
  },
  {
    question: "Is Courtingly for all Christian denominations?",
    answer: [
      { text: "Courtingly welcomes individuals from various Christian denominations who uphold biblical marriage principles." },
    ],
  },
  {
    question: "What information is required to create a profile?",
    answer: [
      { text: "To join, we ask for your name, age, location, race, hair and eye color, church and denomination, and your height if you are a Knight or Lady. Patriarchs answer for their daughter. Everything else, such as your photo, values, skills and hopes for marriage, is optional and can be added in Settings." },
    ],
  },
  {
    question: "Can fathers create a profile for their daughter?",
    answer: [
      { text: "Yes, Courtingly allows Patriarch profiles, where fathers can present a daughter's profile and oversee courtship inquiries." },
    ],
  },
  {
    question: "How can I ensure my privacy while using Courtingly?",
    answer: [
      { text: "Your profile is shown only to signed-in members: knights can see ladies and patriarchs, while ladies and patriarchs can see knights. Beyond the basics, every question is optional, and you can change or clear your answers in Settings at any time." },
      { text: "Photos are a little different. Anyone who has the exact web link to a photo can open it without signing in, so choose photos you are comfortable sharing." },
    ],
  },
  {
    question: "Can I report inappropriate behavior?",
    answer: [
      { text: "Yes, any user engaging in dishonest, disrespectful, or immoral behavior can be reported. Send an email to josh@joshwbennett.com to report any inappropriate behavior." },
    ],
  },
  {
    question: "Can I delete my account if I no longer need it?",
    answer: [
      { text: "Yes, you can delete your account at any time in Settings. Your profile, photos and sign-in are removed for good. Messages you have already sent stay with the people you sent them to." },
      { text: "If you are engaged or married, we would love to add your names to the Courtingly Marriage Ledger as a record of the faithful who seek to restore Christendom through marriage!" },
    ],
  },
  {
    question: "Can I share my courtship or marriage story?",
    answer: [
      { text: "Absolutely! We love celebrating Christian marriages! You can send us your story from the Marriage Ledger page to encourage others on their journey." },
    ],
  },
  {
    question: "Is Courtingly available as a mobile app in the App Store or Google Play?",
    answer: [
      { text: "Not yet! Courtingly is currently a web-based platform with a fully-functional mobile site, and while we plan to develop a dedicated mobile app in the future, you can still create an app-like experience on your phone right now." },
      { text: "To save Courtingly as a shortcut on your home screen for quick access:" },
      { text: "For iPhone (Safari Users):", steps: ["Open Courtingly in Safari.", "Tap the Share button (square with an arrow).", "Select \"Add to Home Screen.\"", "Name it \"Courtingly\" and tap \"Add.\""] },
      { text: "For Android (Chrome Users):", steps: ["Open Courtingly in Chrome.", "Tap the three-dot menu in the top-right corner.", "Select \"Add to Home Screen.\"", "Name it \"Courtingly\" and tap \"Add.\""] },
      { text: "This will create an app-like shortcut on your device, allowing you to access Courtingly just like a mobile app! We appreciate your patience as we continue to grow, and in the meantime, we hope this helps streamline your experience." },
    ],
  },
];
