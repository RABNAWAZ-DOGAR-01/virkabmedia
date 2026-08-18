import { useEffect } from 'react';
import hoverOnlyClasses from '../generated/hoverOnlyClasses.js';

const HOVER_ONLY = new Set(hoverOnlyClasses);

// Elements already driven by a different hook that continuously manages
// their own `transform` (the About Us parallax images) — the reveal here
// still fades their opacity in, but must never touch transform or it would
// fight useScrollSequences.js's scroll-position updates.
const TRANSFORM_OWNED_ELSEWHERE = new Set(['framer-1lii50d', 'framer-18fr05x', 'framer-1wlxabj', 'framer-z069z4', 'framer-kh1yq3']);

const TRANSITION = 'opacity 0.7s cubic-bezier(0.17, 0.67, 0.24, 0.99), transform 0.7s cubic-bezier(0.17, 0.67, 0.24, 0.99)';
const REDUCED_TRANSITION = 'opacity 0.15s linear';

function hasHoverOnlyClass(el) {
  for (const cls of el.classList) {
    if (HOVER_ONLY.has(cls)) return true;
  }
  return false;
}

/**
 * Restores Framer's scroll/load "appear" animations: cards, images and
 * section headings fading + scaling/translating into their resting state
 * as they enter the viewport. The static export freezes every such
 * element at `opacity:0` plus a transform offset (Framer/Motion drives the
 * reveal from there via an IntersectionObserver-keyed runtime this app
 * doesn't ship) — scripts/lib.mjs now preserves that captured resting
 * state instead of erasing it (see its comment for why), so the exact
 * per-element opacity/transform values this animates *from* are each
 * element's own real designed starting point, not a generic guess.
 *
 * Deliberately excludes anything in hoverOnlyClasses.js — the same
 * `opacity:0` + transform shape is also how Framer authors hover-only
 * reveals (see useAmbientMotion.js's nav-glow CSS), which must stay
 * hidden until a real :hover, not fade in on scroll.
 */
export default function useScrollReveal(pathname) {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const candidates = [...document.querySelectorAll('[style*="opacity"]')].filter((el) => {
      const style = el.getAttribute('style') || '';
      if (!/opacity:\s*0(\.\d+)?\b/.test(style)) return false;
      if (!/transform:/.test(style)) return false; // plain opacity:0 with no transform property at all is a different (interactive-hidden) case — leave it alone
      return !hasHoverOnlyClass(el);
    });
    if (!candidates.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          el.style.transition = reduceMotion ? REDUCED_TRANSITION : TRANSITION;
          el.style.opacity = '1';
          const ownsTransform = ![...el.classList].some((c) => TRANSFORM_OWNED_ELSEWHERE.has(c));
          // Clear the inline entrance-animation transform rather than forcing
          // it to 'none': some elements (e.g. the absolutely-positioned photo
          // cards in "The Content Experts") depend on a structural
          // `transform: translate(-50%, -50%)` defined on their CSS class for
          // centering on a percentage top/left anchor. Hard-setting 'none'
          // clobbers that with an inline declaration (which always beats the
          // class rule), shifting the element away from its intended
          // position. Removing the inline property instead lets the
          // stylesheet's own transform (if any) take back over, and still
          // resolves to 'none' for elements that never had one.
          if (ownsTransform) el.style.removeProperty('transform');
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -8% 0px' },
    );
    candidates.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [pathname]);
}
