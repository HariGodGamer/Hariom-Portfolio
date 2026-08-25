/* ==========================================================================
   CERTIFICATES — stack fan/spread + certificate lightbox
   ==========================================================================
   Cards are authored as static HTML (never generated here). script.js grabs
   the .reveal list once at DOMContentLoaded and runs before this file, so any
   JS-injected card would never be observed and would sit at opacity 0 forever.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  const stack = document.getElementById('cert-stack');
  const toggle = document.getElementById('cert-stack-toggle');
  const toggleLabel = document.getElementById('cert-toggle-label');
  const hint = document.getElementById('cert-stack-hint');

  const lightbox = document.getElementById('cert-lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('cert-lightbox-title');
  const lbIssuer = document.getElementById('lightbox-issuer');
  const lbYear = document.getElementById('lightbox-year');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');

  const isMobile = () => window.matchMedia('(max-width: 639px)').matches;

  /* ----------------------------------------------------------------------
     Read certificate data straight out of the markup
     ---------------------------------------------------------------------- */

  const cardEls = Array.from(document.querySelectorAll('[data-cert]'));

  const certs = cardEls.map(el => {
    const img = el.querySelector('.cert-shot-img');
    const issuerLine = el.querySelector('.cert-issuer');
    // Markup renders "Issuer · Year" in one line — split it back apart
    const parts = (issuerLine ? issuerLine.textContent : '').split('·');
    return {
      el,
      src: img ? img.getAttribute('src') : '',
      title: (el.querySelector('.cert-title') || {}).textContent?.trim() || 'Certificate',
      issuer: (parts[0] || '').trim(),
      year: (parts[1] || '').trim()
    };
  });

  /* ----------------------------------------------------------------------
     Stack: the CSS grid IS the spread state. We measure each card's natural
     grid slot, then hand CSS the delta (--dx/--dy) needed to translate it
     back onto the first card, forming the pile. Because the offsets are
     measured rather than hardcoded, any card count or column width works.
     ---------------------------------------------------------------------- */

  const stackCards = stack ? Array.from(stack.querySelectorAll('.cert-stack-card')) : [];

  function clearPile() {
    stackCards.forEach(card => {
      card.style.removeProperty('--dx');
      card.style.removeProperty('--dy');
    });
    if (stack) stack.style.height = '';
  }

  function applyHeight() {
    if (!stack || !stackCards.length) return;
    // Piled cards are transforms, which don't shrink the grid's own height —
    // collapse the box manually so the page doesn't keep a tall empty gap.
    if (stack.dataset.state === 'stacked' && !isMobile()) {
      stack.style.height = stackCards[0].offsetHeight + 'px';
    } else {
      stack.style.height = '';
    }
  }

  function measurePile() {
    if (!stack || !stackCards.length) return;

    if (isMobile()) {
      clearPile();
      return;
    }

    const restore = stack.dataset.state;

    // Freeze transitions and drop to the untransformed grid to take clean numbers
    stack.classList.add('is-measuring');
    stack.dataset.state = 'measuring';
    stack.style.height = '';
    stackCards.forEach(card => {
      card.style.setProperty('--dx', '0px');
      card.style.setProperty('--dy', '0px');
    });

    const base = stackCards[0].getBoundingClientRect();
    const rects = stackCards.map(card => card.getBoundingClientRect());

    stackCards.forEach((card, i) => {
      card.style.setProperty('--dx', `${base.left - rects[i].left}px`);
      card.style.setProperty('--dy', `${base.top - rects[i].top}px`);
    });

    stack.dataset.state = restore === 'spread' ? 'spread' : 'stacked';
    applyHeight();

    // Re-enable transitions only after the browser has painted the new values
    requestAnimationFrame(() => {
      requestAnimationFrame(() => stack.classList.remove('is-measuring'));
    });
  }

  function setStackState(next) {
    if (!stack) return;
    stack.dataset.state = next;
    const spread = next === 'spread';
    if (toggle) toggle.setAttribute('aria-expanded', String(spread));
    if (toggleLabel) toggleLabel.textContent = spread ? 'Collapse the stack' : 'Spread the stack';
    if (hint) hint.classList.toggle('is-hidden', spread);
    applyHeight();
  }

  if (toggle && stack) {
    toggle.addEventListener('click', () => {
      setStackState(stack.dataset.state === 'stacked' ? 'spread' : 'stacked');
    });
  }

  if (stack) {
    measurePile();

    // Grid columns reflow on resize, so the deltas have to be recomputed
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measurePile, 180);
    });

    // Images settling in can change card heights and shift the grid
    window.addEventListener('load', measurePile);
  }

  /* ----------------------------------------------------------------------
     Lightbox
     ---------------------------------------------------------------------- */

  let currentIndex = 0;
  let lastFocused = null;

  function isOpen() {
    return lightbox && !lightbox.classList.contains('hidden');
  }

  function render(index) {
    const cert = certs[index];
    if (!cert) return;
    currentIndex = index;
    lbImg.src = cert.src;
    lbImg.alt = `${cert.title} certificate`;
    lbTitle.textContent = cert.title;
    lbIssuer.textContent = cert.issuer;
    lbYear.textContent = cert.year;
    lbCounter.textContent = `${index + 1} / ${certs.length}`;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lastFocused = document.activeElement;
    render(index);
    lightbox.classList.remove('hidden');
    // Dormant hook in style.css: locks body scroll AND makes script.js skip its
    // wheel/touch page-snap handlers, so scrolling here can't fling us to
    // the next page.
    document.body.classList.add('timeline-focus-lock');
    // A visibility:hidden element silently refuses focus. .hidden transitions
    // visibility, so it still computes as hidden synchronously AND on the next
    // frame (the transition sits at progress 0); it only flips to visible on
    // the second frame. Measured, not guessed — hence the double rAF.
    if (lbClose) {
      requestAnimationFrame(() => requestAnimationFrame(() => lbClose.focus()));
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.add('hidden');
    document.body.classList.remove('timeline-focus-lock');
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  const step = delta => render((currentIndex + delta + certs.length) % certs.length);

  certs.forEach((cert, index) => {
    const activate = () => {
      // A click on the resting pile spreads it rather than opening a card —
      // otherwise you'd be opening whatever happened to be on top.
      if (
        stack &&
        cert.el.classList.contains('cert-stack-card') &&
        stack.dataset.state === 'stacked' &&
        !isMobile()
      ) {
        setStackState('spread');
        return;
      }
      openLightbox(index);
    };

    cert.el.addEventListener('click', activate);
    cert.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
      }
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => step(-1));
  if (lbNext) lbNext.addEventListener('click', () => step(1));

  // Backdrop click (but not clicks landing on the frame itself)
  if (lightbox) {
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
  });

  // Swipe between certificates on touch, matching experience.js conventions
  if (lightbox) {
    let touchX = 0;
    lightbox.addEventListener('touchstart', e => {
      touchX = e.changedTouches[0].clientX;
    }, { passive: true });

    lightbox.addEventListener('touchend', e => {
      const delta = e.changedTouches[0].clientX - touchX;
      if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1);
    }, { passive: true });
  }

  console.log('Certificates module loaded.');
});
