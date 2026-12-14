(() => {
  const slot = document.querySelector('.wheel-slot');
  if (!slot) return;
  const access = slot.querySelector('.wheel-access');
  const button = slot.querySelector('.wheel-button');
  const promo = slot.querySelector('.wheel-promo');
  if (!access || !button || !promo) return;

  const storageKey = 'blrrdle-wheel-tried-v1';
  let tried = false;
  try { tried = localStorage.getItem(storageKey) === 'true'; } catch { /* Storage is optional. */ }

  function updatePromo() {
    promo.hidden = tried;
    if (tried) button.removeAttribute('aria-describedby');
    else button.setAttribute('aria-describedby', promo.id);
  }

  function markTried() {
    tried = true;
    updatePromo();
    try { localStorage.setItem(storageKey, 'true'); } catch { /* Remember for this page visit. */ }
  }

  [button, promo].forEach((link) => {
    link.addEventListener('click', markTried);
    link.addEventListener('auxclick', (event) => {
      if (event.button === 1) markTried();
    });
  });

  function updatePosition() {
    const topInset = 16 + (parseFloat(getComputedStyle(document.documentElement)
      .getPropertyValue('--wheel-safe-top')) || 0);
    access.classList.toggle('is-pinned', slot.getBoundingClientRect().top < topInset);
  }

  let scheduled = false;
  function schedulePosition() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updatePosition();
    });
  }

  window.addEventListener('scroll', schedulePosition, { passive: true });
  window.addEventListener('resize', schedulePosition);
  window.addEventListener('pageshow', schedulePosition);
  updatePromo();
  updatePosition();
})();
