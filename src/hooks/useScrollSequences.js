import { useEffect } from 'react';

// About Us "Building contents that matters" — five images drift past at
// different rates as the user scrolls (classic parallax). The static export
// freezes every image at `transform: none` (or its baked-in centering
// translateX). Measured against the live original (which drives this with
// Framer/Motion), each image's vertical offset is a *linear* function of
// window.scrollY alone — no easing, no scroll-range clamping — so it can be
// reproduced exactly as `translateY(speed * scrollDelta)` with a fixed
// per-image `speed`. Speeds are relative fractions (not pixel values), so
// they hold up across breakpoints even though this was only measured at
// desktop width. `base` is the transform already baked into the generated
// markup (a centering translateX) that must be preserved alongside it.
const MISSION_PARALLAX_IMAGES = [
  { selector: '.framer-1lii50d', speed: 1 / 27, base: '' }, // Image big
  { selector: '.framer-18fr05x', speed: -4 / 27, base: '' }, // Image 4
  { selector: '.framer-1wlxabj', speed: -8 / 27, base: '' }, // Image 3
  { selector: '.framer-z069z4', speed: -0.5 / 27, base: 'translateX(-50%)' }, // Image 2
  { selector: '.framer-kh1yq3', speed: -3 / 27, base: 'translateX(-50%)' }, // Image 1
];

function enhanceMissionParallax() {
  const targets = MISSION_PARALLAX_IMAGES
    .map((cfg) => ({ ...cfg, el: document.querySelector(cfg.selector) }))
    .filter((t) => t.el);
  if (!targets.length) return () => {};

  // Anchored to the driver element's own document position rather than a
  // hardcoded scroll value, so the "resting" point (offset ~0) tracks
  // wherever this section actually sits in the current layout/breakpoint.
  const driver = document.getElementById('our-mission');
  let anchorY = 0;
  const computeAnchor = () => {
    const ref = driver || targets[0].el;
    anchorY = ref.getBoundingClientRect().top + window.scrollY;
  };
  computeAnchor();

  let ticking = false;
  const apply = () => {
    ticking = false;
    const delta = window.scrollY - anchorY;
    for (const { el, speed, base } of targets) {
      const ty = speed * delta;
      el.style.transform = base ? `${base} translateY(${ty}px)` : `translateY(${ty}px)`;
    }
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(apply);
  };
  const onResize = () => {
    computeAnchor();
    apply();
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  apply();

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    targets.forEach(({ el, base }) => {
      el.style.transform = base || 'none';
    });
  };
}

// Home "Social media feels harder than it should be": the pinned heading's
// backdrop crossfades from light to dark and back as the 5 pain-point cards
// scroll past beneath it (verified against the live original — the visible
// light panel's own background genuinely goes fully transparent mid-scroll,
// then opaque again). What actually shows through while it's transparent on
// the live site is a separate runtime-composited layer this static export
// never captured (see README's "Scroll-linked / continuous animations"
// note) — rather than leave the section permanently light (losing the
// effect) or fabricate guessed markup, this supplies that missing dark
// layer itself directly on the pinned section, using the same dark token
// used everywhere else on the site, and drives the crossfade from real
// scroll progress through the pinned range so the timing tracks whatever
// the user is actually doing rather than running on a fixed clock.
const PAIN_POINT_DARK_BG = 'var(--token-a94a69c8-4eb5-4dba-a2ac-d9b68e8c8b9e, rgb(28, 25, 23))';
const PAIN_POINT_DARK_TEXT = 'var(--token-a94a69c8-4eb5-4dba-a2ac-d9b68e8c8b9e, rgb(28, 25, 23))'; // heading's own resting (on-light) color
const PAIN_POINT_LIGHT_TEXT = 'var(--token-516e4704-9e17-454f-a5b3-385a87f41a7e, rgb(255, 255, 255))'; // on-dark color

// Smoothstep-style ease for the crossfade edges, so it isn't a linear ramp.
function smooth(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function enhancePainPointColorFlip() {
  const driver = document.getElementById('pain-point');
  const sticky = driver && driver.previousElementSibling;
  const whitePanel = sticky && sticky.querySelector('[data-framer-name="White"]');
  const heading = sticky && sticky.querySelector('h2');
  if (!driver || !sticky || !whitePanel || !heading) return () => {};

  sticky.style.backgroundColor = PAIN_POINT_DARK_BG;
  whitePanel.style.transition = 'opacity 0.25s linear';
  heading.style.transition = 'color 0.25s linear';

  // Progress through the sticky element's own pinned lifetime — from the
  // moment its containing section's top reaches the viewport top (pinning
  // starts) to the moment the section is fully scrolled past (pinning
  // releases) — not just through the driver/spacer's own range, which
  // starts a full viewport-height into that window since the pinned
  // section sits before it in normal flow.
  const section = sticky.parentElement;
  let ticking = false;
  const apply = () => {
    ticking = false;
    const sectionRect = section.getBoundingClientRect();
    const range = section.offsetHeight - sticky.offsetHeight;
    const progress = range > 0 ? Math.min(1, Math.max(0, -sectionRect.top / range)) : 0;
    // Light panel: fully opaque, fades out over ~[0.02, 0.14], fully
    // transparent (dark showing through) through the middle, fades back in
    // over ~[0.82, 0.94].
    let visible;
    if (progress <= 0.02) visible = 1;
    else if (progress <= 0.14) visible = 1 - smooth((progress - 0.02) / 0.12);
    else if (progress <= 0.82) visible = 0;
    else if (progress <= 0.94) visible = smooth((progress - 0.82) / 0.12);
    else visible = 1;

    whitePanel.style.opacity = String(visible);
    heading.style.color = visible > 0.5 ? PAIN_POINT_DARK_TEXT : PAIN_POINT_LIGHT_TEXT;
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(apply);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', apply);
  apply();

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', apply);
    sticky.style.backgroundColor = '';
    whitePanel.style.transition = '';
    whitePanel.style.opacity = '';
    heading.style.transition = '';
    heading.style.color = '';
  };
}

/**
 * Wires up scroll-position-driven effects that Framer's static export has
 * no fallback for (see README's "Scroll-linked / continuous animations"
 * section): the About Us parallax image set, and the Home pain-point
 * section's light/dark crossfade. Progressive enhancement over the
 * already-correct resting layout: elements keep their generated
 * positions/sizing, this only adds motion/color on top.
 */
export default function useScrollSequences(pathname) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const cleanups = [enhanceMissionParallax(), enhancePainPointColorFlip()];
    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);
}
