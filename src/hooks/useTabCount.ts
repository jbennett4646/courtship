import { useEffect } from "react";

// Puts a count in the browser tab: "(3) Courtingly". Pages set their own
// titles, so this watches for that and adds the count back.
export function useTabCount(count: number) {
  useEffect(() => {
    const show = () => {
      const plain = document.title.replace(/^\(\d+\+?\) /, "");
      const next = count > 0 ? `(${count > 9 ? "9+" : count}) ${plain}` : plain;
      if (plain && document.title !== next) document.title = next;
    };
    show();
    const watch = new MutationObserver(show);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [count]);
}
