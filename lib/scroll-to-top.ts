// Pressing the navigation item of the screen you are on scrolls its list to
// the top (motion.md, "Scrolling"). The navigation asks; the screen's list,
// which registered itself under the same address, answers.

import { useEffect } from "react";

type Scroller = () => void;

const scrollers = new Map<string, Set<Scroller>>();

/** Asks the lists shown under `href` to go to their top. */
export function requestScrollToTop(href: string): void {
  scrollers.get(href)?.forEach((scroll) => scroll());
}

/** Registers a list to go to its top when the navigation item for `href` is pressed again. */
export function useScrollToTop(href: string | undefined, scroll: Scroller): void {
  useEffect(() => {
    if (!href) return;
    const set = scrollers.get(href) ?? new Set<Scroller>();
    scrollers.set(href, set);
    set.add(scroll);
    return () => {
      set.delete(scroll);
    };
  }, [href, scroll]);
}
