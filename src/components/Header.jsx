import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import NavDesktop from '../generated/NavDesktop.jsx';
import NavPhone from '../generated/NavPhone.jsx';
import MobileMenu from './MobileMenu.jsx';

// The Framer export drives its hamburger button via the (unshipped) Framer
// runtime, so the static markup has no click behaviour at all. This wires
// the real button up to a self-authored mobile menu panel — the desktop nav
// needs no JS since CSS alone shows/hides each breakpoint variant.
export default function Header() {
  const containerRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const toggle = containerRef.current?.querySelector('.framer-0w3Ab.framer-k4xav5');
    if (!toggle) return undefined;
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('aria-label', 'Toggle menu');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.tabIndex = 0;
    const open = () => setMenuOpen((v) => !v);
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    };
    toggle.addEventListener('click', open);
    toggle.addEventListener('keydown', onKey);
    return () => {
      toggle.removeEventListener('click', open);
      toggle.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const toggle = containerRef.current?.querySelector('.framer-0w3Ab.framer-k4xav5');
    toggle?.classList.toggle('is-menu-open', menuOpen);
    toggle?.setAttribute('aria-expanded', String(menuOpen));
  }, [menuOpen]);

  return (
    <div className="framer-ca1k8a-container" style={{ opacity: 1, transform: 'none' }} ref={containerRef}>
      <div className="ssr-variant hidden-3ncqs3">
        <NavDesktop />
      </div>
      <div className="ssr-variant hidden-1445s4m hidden-1bxgor">
        <NavPhone />
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  );
}
