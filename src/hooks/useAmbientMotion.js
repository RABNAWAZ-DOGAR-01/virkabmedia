import { useEffect } from 'react';

/**
 * Restores the site's continuous, JS-driven decorative animations that
 * Framer's static export has no fallback for: the logos ticker (a
 * horizontally looping marquee), and the hero's text-on-path crawl. Both
 * were originally driven by Framer/Motion at runtime — the static markup
 * captures only a single frozen frame (see README's "Known rough edge" /
 * scroll-linked animations section) — so this progressively enhances that
 * frozen markup the same way useFormEnhancement does for forms: find the
 * generated elements after mount, layer in the missing behaviour, and clean
 * up on unmount/route change.
 *
 * Runs once per route (Layout re-renders `<Outlet/>` content on navigation,
 * but this effect's cleanup + re-run via the `pathname` dependency handles
 * re-scanning without needing per-page wiring).
 */
export default function useAmbientMotion(pathname) {
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups = [enhanceTickers(), enhanceHeroTextPath(reduceMotion)];
    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);
}

// ---------------------------------------------------------------------
// Logos ticker: Framer's "Marquee" component renders one static set of
// items with `transform: none`; at runtime it duplicates the set and
// continuously translates it for a seamless loop. Reproduce that by
// wrapping the existing <ul> and a cloned copy in a flex "track" and
// animating the track with CSS (see .app-ticker-track in app.css) — the
// animation itself is disabled under prefers-reduced-motion via a plain
// media query in that stylesheet, so no JS branch is needed here.
function enhanceTickers() {
  const cleanups = [];
  const seenLists = new Set();
  document.querySelectorAll('.ticker-item').forEach((item) => {
    const list = item.closest('ul');
    if (!list || seenLists.has(list) || list.closest('.app-ticker-track')) return;
    seenLists.add(list);

    const parent = list.parentElement;
    if (!parent) return;
    const track = document.createElement('div');
    track.className = 'app-ticker-track';
    parent.insertBefore(track, list);

    // Shrink each set to its natural content width so `translateX(-50%)`
    // in the keyframes lands exactly on one set's width regardless of how
    // many items/breakpoint sizing is in play.
    list.style.width = 'max-content';
    list.style.maxWidth = 'none';
    track.appendChild(list);

    const clone = list.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    track.appendChild(clone);

    cleanups.push(() => {
      parent.insertBefore(list, track);
      list.style.width = '';
      list.style.maxWidth = '';
      track.remove();
      seenLists.delete(list);
    });
  });
  return () => cleanups.forEach((fn) => fn());
}

// ---------------------------------------------------------------------
// Hero text-on-path: the SVG <textPath> that carries the repeated
// "SOCIAL MEDIA MANAGEMENT • ..." string is frozen at `startOffset="0%"`.
// Live Framer continuously advances startOffset (measured ~3.5%/s,
// increasing) to crawl the text along the curve. SMIL's <animate> is the
// only way to animate an SVG attribute like startOffset with true
// cross-browser support (it isn't a CSS-animatable property), and it's
// still supported in every evergreen browser despite old deprecation
// rumors.
function enhanceHeroTextPath(reduceMotion) {
  if (reduceMotion) return () => {};
  const cleanups = [];
  document.querySelectorAll('textPath').forEach((textPath) => {
    if (textPath.querySelector('animate[data-app-ticker]')) return;
    const NS = 'http://www.w3.org/2000/svg';
    const animate = document.createElementNS(NS, 'animate');
    animate.setAttribute('data-app-ticker', 'true');
    animate.setAttribute('attributeName', 'startOffset');
    animate.setAttribute('from', '-100%');
    animate.setAttribute('to', '0%');
    animate.setAttribute('dur', '28s');
    animate.setAttribute('repeatCount', 'indefinite');
    textPath.appendChild(animate);
    cleanups.push(() => animate.remove());
  });
  return () => cleanups.forEach((fn) => fn());
}
