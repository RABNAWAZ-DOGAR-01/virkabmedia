import { useEffect } from 'react';
import Lenis from 'lenis';

// The original site runs on Lenis (confirmed directly off the live/mirrored
// original: its <html> carries `class="lenis lenis-autoToggle
// lenis-scrolling"`, Lenis's own marker classes) for eased, momentum-style
// scrolling in place of the browser's native instant wheel/trackpad scroll.
// That's a page-wide feel, not a single animation, so it's its own hook
// rather than folded into useScrollSequences.js.
//
// Lenis drives real `window.scrollTo()` calls under a requestAnimationFrame
// loop and still dispatches native `scroll` events as it does — every other
// hook here that reads `window.scrollY` / `getBoundingClientRect()` or
// listens for `scroll` (useScrollSequences, useScrollReveal's
// IntersectionObserver) keeps working unmodified.
export default function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const lenis = new Lenis();
    let frameId;
    const raf = (time) => {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    };
    frameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frameId);
      lenis.destroy();
    };
  }, []);
}
