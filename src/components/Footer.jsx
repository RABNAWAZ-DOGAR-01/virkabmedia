import { useRef } from 'react';
import FooterDesktop from '../generated/FooterDesktop.jsx';
import FooterPhone from '../generated/FooterPhone.jsx';
import useFormEnhancement from '../hooks/useFormEnhancement.js';

/**
 * The two breakpoint variants of the site footer.
 *
 * These render as bare `.ssr-variant` siblings with no wrapper of their own,
 * exactly as in the original export: `.ssr-variant` is `display: contents`,
 * so each `<footer>` participates directly in the outer `.framer-eSUjv`
 * column flex layout, where its own `order: 1002` places it last and the
 * `.framer-1f2u182` flex-grow spacer pushes it to the bottom on short pages.
 * Introducing any wrapper element here breaks that ordering.
 */
export default function Footer() {
  const desktopRef = useRef(null);
  const phoneRef = useRef(null);
  useFormEnhancement(desktopRef);
  useFormEnhancement(phoneRef);

  return (
    <>
      <div className="ssr-variant hidden-3ncqs3" ref={desktopRef}>
        <FooterDesktop />
      </div>
      <div className="ssr-variant hidden-1445s4m hidden-1bxgor" ref={phoneRef}>
        <FooterPhone />
      </div>
    </>
  );
}
