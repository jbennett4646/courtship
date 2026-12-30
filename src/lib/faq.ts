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
      { text: "There is no swiping here. You browse full profiles, filter by what matters to you, and choose for yourself." },
      { text: "When someone interests you:", steps: ["Show your interest, with a few words of your own. A knight pledges his interest to a lady, and a lady sends a knight her favor.", "They accept or kindly decline.", "Once they accept, you can write to each other."] },
      { text: "No one can write to you until one of you has accepted the other. From there, the next steps are entirely up to you." },
    ],
  },
  {
    question: "What are pledges and favors?",
    answer: [
      { text: "In the days of tournaments, a lady might give a knight a ribbon to carry, called her favor. On Courtingly, a lady sends her favor and a knight makes his pledge. Both say the same thing: I would like to know you better." },
      { text: "Once your own profile is complete, open someone's profile and tell them what drew you to them. There is room for a note of up to 500 characters, so treat it as your opening letter. They can accept or kindly decline. You can find everything you've sent and received under Messages, in Pledges and favors." },
      { text: "You can have three waiting for an answer at a time, so each one means something. You can take one back at any time before it's answered. Once someone has kindly declined, you can't send them another." },
      { text: "A pledge or favor shows interest. It is not a promise to marry." },
    ],
  },
  {
    question: "When can I write to someone?",
    answer: [
      { text: "As soon as a pledge, favor, blessing or invitation is accepted. It doesn't matter which of you sent it. You'll find a button to write on their profile, and your conversation under Messages." },
      { text: "You can keep writing even if a courtship between you ends, unless one of you closes the conversation. While either of you is in a courtship with someone else, your conversation pauses." },
    ],
  },
  {
    question: "Can I stop someone from writing to me?",
    answer: [
      { text: "Yes. Open the conversation, tap the three dots at the top, and choose Close this conversation. Neither of you will be able to write or show interest in the other again, and any courtship between you ends. This can't be undone." },
      { text: "The messages stay in both inboxes. If someone has behaved badly, please also report it to josh@joshwbennett.com." },
    ],
  },
  {
    question: "Will Courtingly email me?",
    answer: [
      { text: "Yes. We'll email you if a message is waiting for you, or if someone shows interest in you, says yes to you, or asks to declare a courtship. The message itself is never in the email." },
      { text: "You can turn these emails off in Settings, under Email me about." },
    ],
  },
  {
    question: "How do I ask for a father's blessing?",
    answer: [
      { text: "When a father has made a profile for his daughter, a knight can open it and ask for his blessing with a short introduction. If he gives his blessing, you can write to each other. A request counts as one of your three." },
    ],
  },
  {
    question: "Can I save a profile for later?",
    answer: [
      { text: "Yes. Tap Keep on any profile and you'll find it under Keepsakes when you browse. Keepsakes are private: the other person is never told." },
    ],
  },
  {
    question: "What does it mean to declare a courtship?",
    answer: [
      { text: "When you and someone else are ready to get to know only each other, you can declare a courtship from your conversation. You both have to agree." },
      { text: "Other members will no longer see either of you when they browse. Anyone who kept your profile, or has written with you, will see that you are in a courtship, but not with whom." },
      { text: "Your other conversations pause so you can give each other your full attention. Knights can still write to fathers. Nothing is deleted, and they open again if the courtship ends." },
      { text: "Neither of you will receive new pledges, favors, invitations or requests for a blessing, and any still waiting will close." },
      { text: "Either of you can end the courtship at any time in Settings. The other person will see that it has ended, and your messages stay." },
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
      { text: "Just some basic information to join. You'll then need to complete your profile before other members can see it." },
    ],
  },
  {
    question: "Can fathers create a profile for their daughter?",
    answer: [
      { text: "Yes, Courtingly allows Patriarch profiles, where fathers can present a daughter's profile and oversee courtship inquiries." },
      { text: "A knight can ask for your blessing, and you can invite a knight to call. Once either is accepted, you can write to each other. You can have three invitations waiting at a time." },
    ],
  },
  {
    question: "How can I ensure my privacy while using Courtingly?",
    answer: [
      { text: "Your profile is shown only to signed-in members: knights can see ladies and patriarchs, while ladies and patriarchs can see knights. Nobody sees your profile until you have finished it. You can change your answers in Settings at any time. If you clear one, your profile is hidden again until you answer it." },
      { text: "Photos are a little different. Anyone who has the exact web link to a photo can open it without signing in, so choose photos you are comfortable sharing." },
    ],
  },
  {
    question: "Can I report inappropriate behavior?",
    answer: [
      { text: "Yes. Please report anyone who is dishonest, disrespectful or immoral, or who asks you for money. On their profile, choose Report. In a conversation, open the three dots at the top and choose Report." },
      { text: "The person is never told who reported them. If you report from a conversation, we'll see your recent messages with that person so we can understand what happened. You can close the conversation at the same time." },
      { text: "In an emergency, or if you are in danger, call 911 first." },
    ],
  },
  {
    question: "What happens after I report someone?",
    answer: [
      { text: "A real person reads every report. Nobody is punished automatically. Depending on what happened, we may do nothing, give a warning, pause the account while it's looked into, or ban the person from Courtingly." },
      { text: "A paused or banned member's profile is hidden, and they can't write to anyone." },
    ],
  },
  {
    question: "Can I delete my account if I no longer need it?",
    answer: [
      { text: "Yes, you can delete your account at any time in Settings. Your profile, photos, sign-in, pledges, favors, keepsakes and courtships are removed for good. Messages you have already sent stay with the people you sent them to. If you're in the Marriage Ledger, your pane stays unless you ask us to take it down." },
      { text: "If you are married, we would love to add your names to the Courtingly Marriage Ledger as a record of the faithful who seek to restore Christendom through marriage!" },
    ],
  },
  {
    question: "Can I share my courtship or marriage story?",
    answer: [
      { text: "Absolutely! We love celebrating Christian marriages! Sign in, open the Marriage Ledger and choose Light your pane. Tell us your first names, when you married and your story, and add a wedding photo if you like. We read each one before it appears, and we'll email you when yours does." },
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
