import { useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import IconSprite from '../generated/IconSprite.jsx';
import useContentReady from '../hooks/useContentReady.js';
import useAmbientMotion from '../hooks/useAmbientMotion.js';
import useScrollSequences from '../hooks/useScrollSequences.js';
import useFaqAccordion from '../hooks/useFaqAccordion.js';
import useVideoPlayers from '../hooks/useVideoPlayers.js';
import useScrollReveal from '../hooks/useScrollReveal.js';
import useSmoothScroll from '../hooks/useSmoothScroll.js';

// Mirrors the wrapper structure Framer renders around every page: the route
// content, an (unused without the editor) overlay mount point, then the
// persistent nav and footer — siblings of the page content, not wrapped
// around it, exactly as in the original export.
export default function Layout() {
  const { pathname } = useLocation();
  const outletRef = useRef(null);
  // `pathname` alone fires before the route's lazy-loaded content chunk has
  // necessarily mounted (see useContentReady) — every enhancement hook
  // below needs the real "content is in the DOM" signal instead, or a
  // fresh page load can silently find nothing to enhance.
  const ready = useContentReady(pathname, outletRef);
  useSmoothScroll();
  useAmbientMotion(ready);
  useScrollSequences(ready);
  useFaqAccordion(ready);
  useVideoPlayers(ready);
  useScrollReveal(ready);

  return (
    <div
      className="framer-eSUjv framer-Xpj46 framer-LjgO7 framer-Stgiz framer-Gu0MN framer-oVaau framer-nW0hK framer-UTPM9 framer-1bxgor"
      style={{ minHeight: '100vh', width: 'auto' }}
    >
      <div
        ref={outletRef}
        className="framer-V7F88 framer-9S855 framer-LjgO7 framer-XpmD2 framer-Xpj46 framer-nW0hK framer-72rtr7"
        style={{ minHeight: '100vh', width: 'auto', display: 'contents' }}
      >
        <Outlet />
      </div>
      <div id="overlay" />
      <div className="framer-1f2u182" />
      <IconSprite />
      <Header />
      <Footer />
    </div>
  );
}
