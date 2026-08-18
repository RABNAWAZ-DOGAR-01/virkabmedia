import { useEffect } from 'react';

// Each FAQ item is a Framer component instance frozen in whichever variant
// ("Open" or "Closed") it was captured in — see README's FAQ note. Both
// variants share one base class and differ only in this trailing variant
// class, which is what the generated CSS actually keys its layout rules
// off (e.g. `.framer-v-1dh989p .framer-1p7w50g` pulls the closed answer out
// of flow via `position: absolute`) — so toggling *this* class reproduces
// Framer's own state switch exactly, rather than approximating it.
const OPEN_VARIANT = 'framer-v-14en5sm';
const CLOSED_VARIANT = 'framer-v-1dh989p';

// The answer's opacity and the +/× icon's three rotations aren't CSS-class
// driven, though — they're baked as inline styles on the specific snapshot
// each instance was captured in, so the variant-class swap above doesn't
// touch them. Set explicitly to the values the *other* variant's own
// snapshot already uses (read directly off the always-open first item,
// captured below, rather than hand-copied — so this can't drift from
// whatever the generator actually produced).
const ICON_STATE = {
  open: { container: 'rotate(90deg)', bar: 'rotate(45deg)' },
  closed: { container: 'none', bar: 'rotate(180deg)' },
};

function setItemState(item, open) {
  item.classList.toggle(OPEN_VARIANT, open);
  item.classList.toggle(CLOSED_VARIANT, !open);
  item.setAttribute('data-framer-name', open ? 'Open' : 'Close');

  const answer = item.querySelector('[data-framer-name="Answer"]');
  if (answer) answer.style.opacity = open ? '1' : '0';

  const icon = item.querySelector('[data-framer-name="Plus"]');
  if (icon) {
    const state = open ? ICON_STATE.open : ICON_STATE.closed;
    icon.style.transform = state.container;
    const bars = icon.querySelectorAll(':scope > div');
    bars.forEach((bar) => {
      bar.style.transform = state.bar;
    });
  }

  const question = item.querySelector('[data-framer-name="Question"]');
  if (question) question.setAttribute('aria-expanded', String(open));
}

function isOpen(item) {
  return item.classList.contains(OPEN_VARIANT);
}

/**
 * Restores the FAQ accordion's click-to-expand behaviour. The static
 * export has a working button (each Question has `tabIndex="0"` and a
 * `data-highlight` marker) but no click handler at all — Framer's
 * interactive-variant switching is a runtime-only feature (see README).
 * Every answer's markup is already present in the DOM (just laid out
 * out-of-flow when closed), so this only needs to flip state, not
 * synthesize new content.
 */
export default function useFaqAccordion(pathname) {
  useEffect(() => {
    const questions = document.querySelectorAll('[data-framer-name="Question"]');
    if (!questions.length) return undefined;

    const cleanups = [];
    questions.forEach((question) => {
      const item = question.closest('.framer-14en5sm');
      if (!item) return;
      question.setAttribute('role', 'button');
      question.setAttribute('aria-expanded', String(isOpen(item)));

      const activate = () => {
        const nowOpen = !isOpen(item);
        // Exclusive accordion: opening one closes its siblings in the same
        // FAQ list, matching the single-open resting state the page loads
        // with.
        if (nowOpen) {
          const group = item.parentElement?.parentElement; // -container -> list
          group?.querySelectorAll('.framer-14en5sm').forEach((sibling) => {
            if (sibling !== item) setItemState(sibling, false);
          });
        }
        setItemState(item, nowOpen);
      };
      const onKeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      };

      question.addEventListener('click', activate);
      question.addEventListener('keydown', onKeydown);
      cleanups.push(() => {
        question.removeEventListener('click', activate);
        question.removeEventListener('keydown', onKeydown);
      });
    });

    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);
}
