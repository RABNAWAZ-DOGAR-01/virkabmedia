import { lazy, useRef } from 'react';
import useFormEnhancement from '../hooks/useFormEnhancement.js';

const ContactContent = lazy(() => import('../generated/pages/ContactContent.jsx'));

// The contact form needs real submit behaviour (see useFormEnhancement),
// which the generic route wiring in App.jsx doesn't provide, so this page
// gets its own small wrapper instead of going through the generic Page.
export default function ContactPage() {
  const containerRef = useRef(null);
  useFormEnhancement(containerRef);

  return (
    <div ref={containerRef} style={{ display: 'contents' }}>
      <ContactContent />
    </div>
  );
}
