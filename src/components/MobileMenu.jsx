import { Link } from 'react-router-dom';

const LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Projects', href: '/projects' },
  { label: 'About Us', href: '/about-us' },
  { label: 'Blog', href: '/blog' },
  { label: 'Contact', href: '/contact' },
];

const SOCIALS = [
  { label: 'Facebook', href: 'https://www.facebook.com/61583407202621', clip: '0px 15px 15px 0px', iconClass: 'framer-c34KP' },
  { label: 'X', href: 'https://x.com/', clip: '0px 0px 32px 0px', iconClass: 'framer-WLrrN' },
  { label: 'Instagram', href: 'https://www.instagram.com/virkabmedia/', clip: '0px 0px 15px 15px', iconClass: 'framer-Cf6cG' },
];

// A self-authored panel: the Framer export's mobile menu content only ever
// existed inside the JS runtime we don't ship, so there is no original
// markup to convert here. It reuses the site's real design tokens/classes
// (including the icon glyphs baked into framer-components.css as SVG
// mask-images) so it reads as part of the same design system.
export default function MobileMenu({ open, onClose }) {
  return (
    <div className={`app-mobile-menu hidden-1445s4m hidden-1bxgor${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <nav className="app-mobile-menu__panel" style={{ fontFamily: '"Geist", "Geist Placeholder", sans-serif' }}>
        <ul className="app-mobile-menu__links">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link to={l.href} onClick={onClose} className="app-mobile-menu__link">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="app-mobile-menu__contact">
          <a href="mailto:Virenderkabir@virkabmedia.com" className="app-mobile-menu__contact-link">
            Virenderkabir@virkabmedia.com
          </a>
          <a href="tel:+918920590233" className="app-mobile-menu__contact-link">
            +91 8920590233
          </a>
        </div>
        <div className="app-mobile-menu__social">
          {SOCIALS.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noopener"
              aria-label={s.label}
              className="framer-lWhv0 framer-ir74bo framer-v-ir74bo framer-d6jhaw"
              style={{ '--ybjwcl': s.clip, height: '100%', width: '100%' }}
            >
              <div
                className="framer-bur7wl"
                data-framer-name="Content"
                style={{
                  backgroundColor: 'var(--token-a94a69c8-4eb5-4dba-a2ac-d9b68e8c8b9e, rgb(28, 25, 23))',
                  borderRadius: '50px',
                }}
              >
                <div
                  className={`${s.iconClass} framer-bftyzb`}
                  style={{ '--1vgxeuo': 'var(--token-516e4704-9e17-454f-a5b3-385a87f41a7e, rgb(255, 255, 255))' }}
                />
              </div>
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}
