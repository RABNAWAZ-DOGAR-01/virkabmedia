import { useEffect } from 'react';

/**
 * Progressively enhances any Framer-exported <form> found inside the given
 * container ref with real submit behaviour. The original forms posted to
 * Framer's own hosted form backend, which this converted app has no access
 * to — there is nothing to POST to — so this validates client-side (HTML5
 * `required`/`type="email"`, already present on the inputs) and shows an
 * inline confirmation instead. Wire `onSubmit`'s payload to a real endpoint
 * (e.g. Formspree, a serverless function) when one exists.
 */
export default function useFormEnhancement(containerRef) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return undefined;

    const cleanups = [];
    root.querySelectorAll('form').forEach((form) => {
      const status = document.createElement('p');
      status.className = 'app-form-status';
      form.insertAdjacentElement('afterend', status);

      const fields = () => form.querySelectorAll('input, textarea, button');

      const onSubmit = (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        fields().forEach((f) => {
          f.disabled = true;
        });
        status.dataset.state = 'success';
        status.textContent = 'Sending…';
        window.setTimeout(() => {
          status.textContent = "Thanks! We'll be in touch soon.";
          form.reset();
          fields().forEach((f) => {
            f.disabled = false;
          });
        }, 500);
      };

      form.addEventListener('submit', onSubmit);
      cleanups.push(() => {
        form.removeEventListener('submit', onSubmit);
        status.remove();
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [containerRef]);
}
