import { paragraphs } from "@/lib/pageWords";

// **bold** words, and email addresses you can tap.
const inline = (line: string) =>
  line.split(/(\*\*.+?\*\*|[\w.+-]+@[\w-]+\.[\w.-]*\w)/).map((part, i) =>
    /^\*\*.+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong>
    : /^[\w.+-]+@[\w-]+\.[\w.-]*\w$/.test(part) ? <a key={i} href={`mailto:${part}`} className="break-words font-bold text-rose-800 underline underline-offset-2">{part}</a>
    : part
  );

// Words the owner can edit: paragraphs, with "- " for bullets and "1. " for steps.
export function RichText({ text }: { text: string }) {
  return (
    <>
      {paragraphs(text).map((block, i) => {
        const parts: { kind: "p" | "ul" | "ol"; lines: string[] }[] = [];
        for (const raw of block.split("\n")) {
          const line = raw.trim();
          const kind = /^- /.test(line) ? "ul" : /^\d+\. /.test(line) ? "ol" : "p";
          const words = line.replace(/^(- |\d+\. )/, "");
          const last = parts[parts.length - 1];
          if (last?.kind === kind) last.lines.push(words);
          else parts.push({ kind, lines: [words] });
        }
        return (
          <div key={i} className="space-y-1.5">
            {parts.map(({ kind, lines }, n) =>
              kind === "ul" ? (
                <ul key={n} className="space-y-2">
                  {lines.map((line, k) => (
                    <li key={k} className="flex gap-3">
                      <span aria-hidden="true" className="mt-[0.6em] h-2 w-2 shrink-0 rotate-45 bg-rose-600" />
                      <span className="min-w-0">{inline(line)}</span>
                    </li>
                  ))}
                </ul>
              ) : kind === "ol" ? (
                <ol key={n} className="list-decimal space-y-1 pl-6">{lines.map((line, k) => <li key={k}>{inline(line)}</li>)}</ol>
              ) : (
                <p key={n}>{inline(lines.join(" "))}</p>
              )
            )}
          </div>
        );
      })}
    </>
  );
}
