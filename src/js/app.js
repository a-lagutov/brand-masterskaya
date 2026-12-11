const menuButton = /** @type {HTMLButtonElement} */ (document.querySelector('.header__toggle'));
const mobileNav = /** @type {HTMLElement} */ (document.querySelector('#mobile-nav'));
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileNav.hidden = !open;
});
mobileNav.querySelectorAll('a').forEach((a) =>
  a.addEventListener('click', () => {
    mobileNav.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Открыть меню');
  }),
);
const tabs = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('[role=tab]')]);

/**
 * Makes one tab active and shows only its panel.
 * @param {HTMLElement} tab Tab to select.
 */
function selectTab(tab) {
  tabs.forEach((t) => {
    const selected = t === tab;
    t.setAttribute('aria-selected', String(selected));
    t.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(t.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !selected;
  });
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (e) => {
    let next;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    if (next !== undefined) {
      e.preventDefault();
      selectTab(tabs[next]);
      tabs[next].focus();
    }
  });
});

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');
const ACCORDION_MS = 280;
const ACCORDION_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Makes a <details> open and close with a height animation instead of a jump.
 * @param {HTMLDetailsElement} details
 */
function animateDetails(details) {
  const summary = /** @type {HTMLElement} */ (details.querySelector('summary'));
  /** @type {Animation | null} */
  let running = null;

  /**
   * Tweens the element's height and hands back the animation.
   * @param {number} fromHeight Pixels at the start.
   * @param {number} toHeight Pixels at the end.
   * @returns {Animation}
   */
  function tween(fromHeight, toHeight) {
    running?.cancel();
    details.style.overflow = 'hidden';
    running = details.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], {
      duration: ACCORDION_MS,
      easing: ACCORDION_EASING,
    });
    return running;
  }

  /** Puts the element back to its natural size once an animation has ended or was cut. */
  function settle() {
    running = null;
    details.style.overflow = '';
    details.classList.remove('accordion--closing');
  }

  summary.addEventListener('click', (event) => {
    if (REDUCED_MOTION.matches) return;
    event.preventDefault();
    // Measure from the size on screen now, so a click mid-animation reverses smoothly.
    const startHeight = details.getBoundingClientRect().height;
    if (details.open && !details.classList.contains('accordion--closing')) {
      // Closing: shrink to the summary's row, then drop [open].
      details.classList.add('accordion--closing');
      // The closed height, borders included, read by closing it for a moment before any paint.
      running?.cancel();
      details.style.overflow = '';
      details.open = false;
      const closedHeight = details.getBoundingClientRect().height;
      details.open = true;
      const closeAnimation = tween(startHeight, closedHeight);
      closeAnimation.addEventListener('finish', () => {
        // A newer animation took over: this one's end no longer matters.
        if (running !== closeAnimation) return;
        details.open = false;
        settle();
      });
      return;
    }
    // Opening, or reopening while it is still closing.
    details.classList.remove('accordion--closing');
    details.open = true;
    // Measure the natural height, borders included: scrollHeight leaves them out and the line
    // under the item would jump at the end. Cancel a running tween first so it does not skew this.
    running?.cancel();
    details.style.overflow = '';
    const openHeight = details.getBoundingClientRect().height;
    const openAnimation = tween(startHeight, openHeight);
    openAnimation.addEventListener('finish', () => {
      if (running === openAnimation) settle();
    });
  });
}
/** @type {NodeListOf<HTMLDetailsElement>} */ (document.querySelectorAll('.accordion')).forEach(
  animateDetails,
);
