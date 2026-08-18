import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_NAME = 'Virkab Media';

function upsertMeta(name, content) {
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Thin per-route wrapper: sets the document title/description (each Framer
 * page had its own <title>/<meta description>) and scrolls to top on
 * navigation, then renders the page's generated content.
 */
export default function Page({ title, description, rootClass, Content }) {
  const location = useLocation();

  useEffect(() => {
    document.title = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
    if (description) upsertMeta('description', description);
    window.scrollTo(0, 0);
  }, [title, description, location.pathname]);

  // Framer scopes each page's component CSS under that page's own
  // `[data-framer-root]` class list (a different class per route) — this
  // reapplies it as an ancestor so those rules match again. `display:
  // contents` keeps the wrapper itself out of layout, matching the
  // original's non-rendering root div.
  return (
    <div className={rootClass} style={{ display: 'contents' }}>
      <Content />
    </div>
  );
}
