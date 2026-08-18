import { useEffect } from 'react';

// The static export ships every <video> with `preload="none"` and no
// `autoplay` — on the live original these are click-to-play previews
// (verified against the live site: they sit paused at frame 0 indefinitely
// with no interaction; a real pointer click starts playback). Framer wires
// this up via its runtime, which this app doesn't ship, so every video
// currently just sits on its poster frame forever with a visible Play
// button that does nothing. This restores real click-to-play/pause,
// including the hero's 3-card draggable video stack (a genuine Framer
// drag-carousel: dragging the front card swaps which of the three videos
// is active — verified live via a real pointer drag, not guessed).
const STACK_SELECTOR = '.framer-1c3zhcn-container';
const DRAG_THRESHOLD = 60;

// The three fixed "depth" presets the live stack cycles cards through
// (read directly off the generated markup's own inline styles — see
// useAmbientMotion.js's header comment for why that's preferred over
// hand-copying values that could drift).
const ROLES = [
  { zIndex: '3', cursor: 'grab', transform: 'none', touchAction: 'none' },
  { zIndex: '2', cursor: 'default', transform: 'translateX(-40px) translateY(-8px) translateZ(-40px) scale(0.95) rotate(-3deg)', touchAction: '' },
  { zIndex: '1', cursor: 'default', transform: 'translateX(-80px) translateY(-16px) translateZ(-80px) scale(0.9) rotate(-6deg)', touchAction: '' },
];
const TRANSITION = 'transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)';

function togglePlay(layer) {
  const video = layer.querySelector('video');
  if (!video) return;
  const playBtn = layer.querySelector('[data-framer-name="Play"]');
  if (video.paused) {
    video.play().catch(() => {});
    if (playBtn) playBtn.style.opacity = '0';
  } else {
    video.pause();
    if (playBtn) playBtn.style.opacity = '1';
  }
}

function applyRole(layer, role) {
  layer.style.zIndex = role.zIndex;
  layer.style.cursor = role.cursor;
  layer.style.transform = role.transform;
  layer.style.touchAction = role.touchAction;
}

// Enhances a single standalone (non-stacked) video: click anywhere on it
// toggles play/pause and the Play-button overlay. Only applies to videos
// that actually have that click affordance (a "Pause"/"Play" wrapper with
// its own button UI, e.g. the hero stack, project-page previews) —
// verified against the live original by watching those specific videos
// stay paused indefinitely with no interaction.
function enhanceStandaloneVideo(video) {
  const layer = video.closest('[data-framer-name="Pause"], [data-framer-name="Play"]');
  if (!layer) return () => {};
  const onClick = () => togglePlay(layer);
  layer.addEventListener('click', onClick);
  return () => layer.removeEventListener('click', onClick);
}

// "Video mask" videos (e.g. the two Home "Feature" sections — "Performance-
// driven UGC that delivers results" / "Creator-led content, long-term
// growth.") have no Pause/Play wrapper, no poster, and no play-button UI
// at all — there is nothing for a user to click. Verified against the live
// original: these autoplay on their own as soon as they scroll into view
// (already mid-playback, `paused: false`, by the time they're visible) and
// there's no click-to-toggle affordance. `preload="none"` on these is
// Framer deferring the fetch until needed, not a hint to wait for a click
// — an IntersectionObserver triggers the load+play once the video actually
// enters view, and pauses it again once it scrolls out (real perf win: a
// looping video sitting fully decoded off-screen for the rest of the page
// is exactly the kind of cost "make it performant" is asking to avoid).
function enhanceAutoplayVideo(video) {
  if (video.closest('[data-framer-name="Pause"], [data-framer-name="Play"]')) return () => {};

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (video.preload === 'none') video.preload = 'auto';
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.15 },
  );
  observer.observe(video);
  return () => observer.disconnect();
}

// Enhances one 3-card draggable video stack: click-to-play on the front
// card, drag (or a big-enough flick) to cycle which card is front.
function enhanceStack(stackRoot) {
  const perspective = stackRoot.querySelector('[style*="perspective"]');
  const layers = perspective ? [...perspective.children] : [];
  if (layers.length !== ROLES.length) return () => {};

  let order = layers.slice(); // order[0] is always the current front card
  const render = (withTransition) => {
    order.forEach((layer, i) => {
      layer.style.transition = withTransition ? TRANSITION : 'none';
      applyRole(layer, ROLES[i]);
    });
  };
  render(false);

  let dragging = false;
  let startX = 0;
  let moved = 0;

  const onPointerDown = (e) => {
    if (order[0].style.cursor !== 'grab') return;
    dragging = true;
    moved = 0;
    startX = e.clientX;
    order[0].style.transition = 'none';
    order[0].setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    moved = e.clientX - startX;
    order[0].style.transform = `translateX(${moved}px) rotate(${moved / 20}deg)`;
  };
  const cycle = (direction) => {
    // direction 1 = advance (front -> back), -1 = go to previous card
    order = direction > 0 ? [...order.slice(1), order[0]] : [order[order.length - 1], ...order.slice(0, -1)];
    render(true);
  };
  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    if (Math.abs(moved) > DRAG_THRESHOLD) {
      cycle(moved < 0 ? 1 : -1);
    } else if (Math.abs(moved) < 4) {
      // A drag that barely moved reads as a click/tap.
      togglePlay(order[0]);
      render(true);
    } else {
      render(true);
    }
  };

  perspective.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return () => {
    perspective.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  };
}

export default function useVideoPlayers(pathname) {
  useEffect(() => {
    const cleanups = [];
    const stackedVideos = new Set();

    document.querySelectorAll(STACK_SELECTOR).forEach((stackRoot) => {
      stackRoot.querySelectorAll('video').forEach((v) => stackedVideos.add(v));
      cleanups.push(enhanceStack(stackRoot));
    });

    document.querySelectorAll('video').forEach((video) => {
      if (stackedVideos.has(video)) return;
      cleanups.push(enhanceStandaloneVideo(video));
      cleanups.push(enhanceAutoplayVideo(video));
    });

    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);
}
