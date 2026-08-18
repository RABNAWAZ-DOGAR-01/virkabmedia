# Virkab Media — React app

The Virkab Media marketing site: a React + Vite conversion of a Framer-exported
template, kept pixel-identical to the source design and rebranded to
**VIRKAB MEDIA PRIVATE LIMITED** (premium influencer marketing and creative
marketing agency — [virkabmedia.com](https://virkabmedia.com)).

## Getting started

```bash
npm install
npm run dev       # dev server
npm run build     # production build -> dist/
npm run preview   # serve the production build locally
```

## Project layout

```
src/
  components/     Header, Footer, Layout, MobileMenu — hand-written, shared on every page
  pages/          Page.jsx (per-route <title>/meta wrapper), ContactPage.jsx (wires the contact form)
  hooks/          useFormEnhancement — progressive-enhancement for the two Framer forms
  generated/      AUTO-GENERATED page content, nav/footer chrome, icon sprite — see below
  styles/         AUTO-GENERATED Framer CSS (fonts/breakpoints/components) + hand-written app.css
scripts/          The conversion pipeline that produced src/generated and src/styles
shinta.framer.media/ , framerusercontent.com/
                  The original HTTrack-mirrored Framer export this app was generated from
```

### Regenerating from source

`src/generated/**` and `src/styles/framer-*.css` are produced by a small
pipeline that reads the original mirrored HTML/CSS and converts it to JSX —
they're not meant to be hand-edited. To regenerate after changing the
pipeline itself (e.g. a fix in `scripts/lib.mjs`):

```bash
npm run regenerate   # scripts/build-all.mjs + scripts/extract-css.mjs
```

`scripts/build-all.mjs` walks every page in `scripts/pages.mjs`, converts
each `<main>` to JSX, extracts the shared nav/footer once, collects the
site's icon sprite, and copies every referenced image into `public/images`.
`scripts/extract-css.mjs` merges every page's component CSS into one
deduplicated stylesheet (each page scopes its rules under its own
`[data-framer-root]` class — see `rootClass` in `src/generated/manifest.json`
and how `Page.jsx` re-applies it).

### Verifying a build

```bash
npm run build
npm run preview &            # serve dist/ on :4173
npm run verify                # screenshots every route at 3 viewports, checks for console errors
```

Playwright's Chromium needs to be installed once: `npx playwright install chromium`.

## What changed vs. the original export

The original site is a static HTML export from Framer that depends on a
proprietary JS runtime (loaded from `framerusercontent.com`) for animations,
routing, and form submission — none of that ships with a Framer export, so
none of it was available to convert. Concretely:

- **Layout, spacing, colors, typography, images, icons**: preserved exactly
  — the original per-page CSS was extracted, deduplicated, and reused
  as-is, and every page's markup was mechanically converted to JSX rather
  than rebuilt by hand, specifically to avoid drifting from the source
  design.
- **Responsive behavior**: unchanged — Framer renders all breakpoint
  variants in the DOM and toggles them with plain CSS media queries, which
  survives the conversion natively.
- **Hover states**: restored via real CSS `:hover` (Framer normally drives
  these with JS toggling a `.hover` class at runtime).
- **Mobile menu**: rebuilt from scratch. The static export has a working
  hamburger *button* but no menu panel markup at all (Framer injects it at
  runtime) — see `MobileMenu.jsx`.
- **Forms** (newsletter signup, contact form): the inputs/validation are
  real, but there is no backend to submit to (the original posts to
  Framer's hosted form backend). `useFormEnhancement` validates and shows a
  local confirmation instead of silently doing nothing — wire its
  `onSubmit` to a real endpoint (Formspree, a serverless function, …) when
  one exists.
- **FAQ accordion**: each question is a separate Framer component instance
  authored in either an "open" or "closed" variant; the default state
  (first question open) is preserved, but clicking a closed question
  doesn't expand it — that switch is one of Framer's interactive-variant
  features, which isn't part of a static export either.
- **Scroll-linked / continuous animations** (hero text-path rotation, the
  circular "More Works" loop, the pain-point pinned-scroll sequence): these
  were driven by Framer/Motion at runtime with no static fallback: they
  currently render in their resting position rather than animating.

## Known rough edge

The floating footer card sizes itself from a CSS rule
(`position: var(--framer-canvas-fixed-position, fixed)`) that Framer's own
canvas editor uses only while editing — outside that context this app fixes
it to `absolute` so the footer settles at the bottom of the page instead of
floating over content for the entire scroll (see the comment in
`src/styles/app.css`). On the very short 404 page this still leaves the
footer covering most of the visible content — a corner case worth a look if
the 404 page gets real content later.
