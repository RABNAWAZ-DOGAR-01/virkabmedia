import { useEffect, useRef, useState } from 'react';

/**
 * Every route's content is lazy-loaded (`App.jsx` code-splits each page —
 * HomeContent alone is a ~480KB chunk) and rendered inside a `<Suspense>`
 * boundary. Layout mounts immediately on navigation, before that chunk has
 * necessarily finished fetching/evaluating, so a plain `useEffect(fn,
 * [pathname])` in Layout can query the DOM for content that doesn't exist
 * yet and silently find nothing — every enhancement hook (video players,
 * scroll reveal, the FAQ accordion, …) would then never wire up on a fresh
 * page load, only on a second, no-op re-render.
 *
 * Returns a value that changes once when `pathname` changes, and again
 * each time the outlet's subtree actually grows shortly after — pass it
 * (instead of `pathname` alone) as an enhancement hook's effect dependency
 * so the hook's query re-runs once the lazy chunk has actually mounted.
 * The observer stops itself once content has been stable for a bit, so
 * this doesn't turn into a live "re-run on every future DOM change" —
 * only the initial-mount race is what this covers.
 */
export default function useContentReady(pathname, containerRef) {
  const [version, setVersion] = useState(0);
  const settleTimer = useRef(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;
    let stopped = false;
    let bumped = false;

    // A large lazy-loaded page (HomeContent alone is ~480KB of JSX) mounts
    // as dozens of separate mutation batches, not one — bumping `version`
    // on every batch would re-run every enhancement hook dozens of times
    // per page load (each teardown+setup cycle is wasted work, and briefly
    // running several copies of a scroll handler in parallel before the
    // previous one's cleanup lands is exactly the kind of race that turns
    // "was correct a moment ago" into "silently wrong now"). Debounce
    // instead: wait for mutations to actually stop for a beat, then bump
    // version exactly once.
    const settle = () => {
      if (stopped || bumped) return;
      bumped = true;
      stopped = true;
      setVersion((v) => v + 1);
    };

    const observer = new MutationObserver(() => {
      if (stopped) return;
      clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(settle, 120);
    });
    observer.observe(root, { childList: true, subtree: true });
    // Nothing may ever mutate again (content already present at mount) —
    // still resolve after a bounded window either way.
    settleTimer.current = setTimeout(settle, 120);

    return () => {
      stopped = true;
      clearTimeout(settleTimer.current);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return `${pathname}:${version}`;
}
