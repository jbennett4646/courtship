// The words and the look of emails to members. Email programs ignore most
// modern CSS and SVG, so this is tables, inline styles and two pictures.

export type Due = {
  id: string;
  email: string;
  kind: string;
  other_id: string;
  other_type: string | null;
  first_name: string | null;
  last_name: string | null;
  reasons: string[] | null;
};

const SITE = "https://www.courtingly.love";

// Names come from members. Keep only what a name is made of, so nobody can
// put a link or code in an email that comes from us.
const plain = (s: string | null) => (s ?? "").replace(/[^\p{L}\p{M}' -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 40);

const titled = (d: Due) => {
  const name = plain(d.other_type === "patriarch" ? d.last_name : d.first_name);
  if (!name) return "Someone";
  return `${d.other_type === "patriarch" ? "Mr." : d.other_type === "lady" ? "Lady" : "Sir"} ${name}`;
};

const DRAWN_TO: Record<string, string> = {
  Faith: "your faith",
  Values: "your values",
  "Family goals": "your family goals",
  Interests: "your interests",
  Skills: "your skills",
  "What you wrote": "what you wrote",
};

const drawnTo = (d: Due) => {
  const parts = (d.reasons ?? []).map((r) => DRAWN_TO[r]).filter(Boolean);
  if (!parts.length) return "";
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `${d.other_type === "lady" ? "She" : "He"} was drawn to ${list}. `;
};

type Words = { title: string; text: string; button: string; note?: string; path: string };

export function wordsFor(d: Due): Words {
  const who = titled(d);
  const his = d.other_type === "lady" ? "her" : "his";
  const thread = `/messages/${d.other_id}`;
  const list = "/courtship";
  const noRush = "There is no rush. Answer whenever you are ready.";
  const write = "You can write to each other now.";
  switch (d.kind) {
    case "message":
      return { title: `${who} has written to you`, text: "A letter is waiting for you at Courtingly.", button: `Read ${his} letter`, note: "To keep it private, we never put the letter itself in an email.", path: thread };
    case "pledge":
      return { title: `${who} has pledged his interest`, text: `${drawnTo(d)}If you grant your favor, you can write to each other.`, button: "See his pledge", note: noRush, path: list };
    case "favor":
      return { title: `${who} has sent you her favor`, text: `${drawnTo(d)}If you make your pledge, you can write to each other.`, button: "See her favor", note: noRush, path: list };
    case "blessing":
      return { title: `${who} asks for your blessing`, text: "He would like to get to know your daughter. If you give your blessing, you can write to each other.", button: "Read his request", note: noRush, path: list };
    case "invitation":
      return { title: `${who} invites you to call`, text: `${drawnTo(d)}If you accept, you can write to each other.`, button: "See his invitation", note: noRush, path: list };
    case "pledge_accepted":
      return { title: `${who} has granted you her favor`, text: write, button: "Write to her", path: thread };
    case "favor_accepted":
      return { title: `${who} has made you his pledge`, text: write, button: "Write to him", path: thread };
    case "blessing_accepted":
      return { title: `${who} has given you his blessing`, text: write, button: "Write to him", path: thread };
    case "invitation_accepted":
      return { title: `${who} has accepted your invitation`, text: write, button: "Write to him", path: thread };
    case "courtship_asked":
      return { title: `${who} asks to declare a courtship`, text: "If you accept, neither of you will send or receive other pledges and favors while you court.", button: `Answer ${who}`, note: noRush, path: thread };
    case "courtship_began":
      return { title: `Your courtship with ${who} has begun`, text: `${who} said yes.`, button: `Write to ${d.other_type === "lady" ? "her" : "him"}`, path: thread };
    default:
      throw new Error(`No email for ${d.kind}`);
  }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Letter = { title: string; text: string; button?: string; link?: string; note?: string; foot: string };

// Also used for the sign-up and password emails, which are pasted into
// Supabase (see supabase/templates).
export function letter(w: Letter): string {
  const sans = "font-family:Arial,Helvetica,sans-serif";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light only"><title>${esc(w.title)}</title></head>
<body style="margin:0;padding:0;background-color:#fdecef">
<div style="display:none;max-height:0;overflow:hidden">${esc(w.text)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fdecef"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">
<tr><td colspan="3" align="center" style="padding-bottom:22px;font-family:Georgia,serif;font-size:22px;font-weight:bold"><a href="${SITE}" style="color:#be123c;text-decoration:none">Courtingly</a></td></tr>
<tr><td colspan="3" style="font-size:0;line-height:0"><img src="${SITE}/email/letter-top.png" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td width="6%" style="font-size:0">&nbsp;</td>
<td width="88%" align="center" bgcolor="#fbeed5" style="padding:14px 22px 10px;border-left:2px solid #d9b878;border-right:2px solid #d9b878">
<h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:32px;line-height:38px;color:#9f1239">${esc(w.title)}</h1>
<p style="margin:14px 0 24px;${sans};font-size:18px;line-height:27px;color:#2a1016">${esc(w.text)}</p>
${w.button ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#be123c" style="border-radius:10px"><a href="${w.link}" style="display:inline-block;padding:16px 34px;${sans};font-size:18px;font-weight:bold;color:#ffffff;text-decoration:none">${esc(w.button)}</a></td></tr></table>` : ""}
${w.note ? `<p style="margin:22px 0 0;${sans};font-size:15px;line-height:22px;color:#5c4030">${esc(w.note)}</p>` : ""}
</td><td width="6%" style="font-size:0">&nbsp;</td></tr>
<tr><td colspan="3" style="font-size:0;line-height:0"><img src="${SITE}/email/letter-bottom.png" width="600" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>
<tr><td colspan="3" align="center" style="padding-top:22px;${sans};font-size:14px;line-height:21px;color:#6b3a48">${w.foot}<br>Courtingly, www.courtingly.love</td></tr>
</table></td></tr></table></body></html>`;
}

export function render(d: Due): { subject: string; html: string; text: string } {
  const w = wordsFor(d);
  const link = SITE + w.path;
  const settings = `${SITE}/settings#emails`;
  return {
    subject: w.title,
    html: letter({ ...w, link, foot: `You can turn these emails off in <a href="${settings}" style="color:#6b3a48">Settings</a>.` }),
    text: [w.title, w.text, `${w.button}: ${link}`, w.note, `Turn these emails off in Settings: ${settings}`].filter(Boolean).join("\n\n"),
  };
}

// Reports, and what was decided about them.
export type Notice = { id: string; email: string; kind: string; details: any };

const REASONS: Record<string, string> = {
  inappropriate: "Inappropriate or immoral",
  dishonest: "Dishonest or a fake profile",
  money: "Asked for money",
  harassment: "Harassing or threatening",
  other: "Something else",
};

const CONTACT = "josh@joshwbennett.com";
const DECISIONS: Record<string, { title: string; text: string; note: string }> = {
  warned: {
    title: "A warning from Courtingly",
    text: "Another member reported something you wrote or did on Courtingly, and we agree it wasn't right. Please treat everyone here with honor.",
    note: "If it happens again, you may lose your account.",
  },
  paused: {
    title: "Your account is paused",
    text: "Another member reported something you wrote or did on Courtingly. While your account is paused, your profile is hidden and you can't write to anyone.",
    note: `If you have questions, reply to this email or write to ${CONTACT}.`,
  },
  banned: {
    title: "Your account has been closed",
    text: "Another member reported something you wrote or did on Courtingly. After looking into it, we have closed your account.",
    note: `If you think that's a mistake, reply to this email or write to ${CONTACT}.`,
  },
  lifted: {
    title: "Your account is open again",
    text: "Your profile is showing again, and you can write to people as before. Thank you for your patience.",
    note: "",
  },
};

const LEDGER: Record<string, { title: string; text: string; button: string; path: string }> = {
  ledger_shown: {
    title: "Your pane is lit",
    text: "Your names and story are now in the Marriage Ledger for everyone to see. Congratulations, and God bless your marriage.",
    button: "See your pane",
    path: "/marriage-ledger",
  },
  ledger_declined: {
    title: "About your Ledger request",
    text: `We couldn't add your story to the Marriage Ledger as it is. Reply to this email or write to ${CONTACT} and we'll help. You can also change it and send it again.`,
    button: "Open your request",
    path: "/marriage-ledger/share",
  },
};

export function renderNotice(n: Notice): { subject: string; html: string; text: string } {
  if (n.kind === "report") {
    // To the owner: plain on purpose, like the sign-up alert.
    const name = (p: any) => titled({ other_type: p?.type, first_name: p?.first_name, last_name: p?.last_name } as Due);
    const full = (p: any) => [plain(p?.first_name), plain(p?.last_name)].filter(Boolean).join(" ") || "Someone";
    const link = `${SITE}/review?report=${n.details.id}`;
    const why = REASONS[n.details.reason] ?? "Something else";
    const note = String(n.details.note ?? "");
    return {
      subject: `Courtingly Report: ${name(n.details.reported)}`,
      html: `<p><strong>${esc(full(n.details.reporter))}</strong> reported <strong>${esc(full(n.details.reported))}</strong> on Courtingly.</p>
<p><strong>Reason:</strong> ${esc(why)}</p>
${note ? `<p><strong>Details:</strong> ${esc(note).replace(/\n/g, "<br>")}</p>` : ""}
<p><a href="${link}">Review this report</a></p>
<p>Nothing happens to them until you decide.</p>`,
      text: [`${full(n.details.reporter)} reported ${full(n.details.reported)} on Courtingly.`, `Reason: ${why}`, note && `Details: ${note}`, `Review this report: ${link}`, "Nothing happens to them until you decide."].filter(Boolean).join("\n\n"),
    };
  }
  if (n.kind === "ledger") {
    const couple = [plain(n.details.husband), plain(n.details.wife)].filter(Boolean).join(" and ") + ` ${plain(n.details.last_name)}`;
    const link = `${SITE}/ledger-requests?request=${n.details.id}`;
    return {
      subject: `Courtingly Ledger Request: ${couple}`,
      html: `<p><strong>${esc(couple)}</strong> would like to join the Marriage Ledger.</p>\n<p><a href="${link}">Read their request</a></p>\n<p>It won't show until you add it.</p>`,
      text: [`${couple} would like to join the Marriage Ledger.`, `Read their request: ${link}`, "It won't show until you add it."].join("\n\n"),
    };
  }
  const pane = LEDGER[n.kind];
  if (pane) {
    const link = SITE + pane.path;
    return {
      subject: pane.title,
      html: letter({ title: pane.title, text: pane.text, button: pane.button, link, foot: "This email is about your Marriage Ledger request." }),
      text: [pane.title, pane.text, `${pane.button}: ${link}`].join("\n\n"),
    };
  }
  const d = DECISIONS[n.kind];
  if (!d) throw new Error(`No email for ${n.kind}`);
  const words = String(n.details?.words ?? "").trim();
  const text = words ? `${d.text} ${words}` : d.text;
  return {
    subject: d.title,
    html: letter({ title: d.title, text, note: d.note || undefined, ...(n.kind === "lifted" ? { button: "Return to Courtingly", link: SITE } : {}), foot: "This email is about your account." }),
    text: [d.title, text, d.note].filter(Boolean).join("\n\n"),
  };
}
