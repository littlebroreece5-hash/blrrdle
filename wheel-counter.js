(() => {
  const count = document.querySelector('#dailySpinCount');
  const note = document.querySelector('#dailySpinNote');
  if (!count || !note) return;
  const endpoint = 'https://qgomsmdzbxlujbtgebdw.supabase.co/functions/v1/wheel-spins';
  const normalNote = 'Across all players · Resets at midnight Eastern';
  let currentDay = '';
  let currentTotal = 0;
  let resetTimer;

  function showUnavailable() {
    count.textContent = '—';
    note.textContent = 'Count temporarily unavailable';
  }

  function render(payload) {
    const reset = Date.parse(payload.resetsAt);
    const now = Date.parse(payload.serverNow);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.date) ||
        !Number.isSafeInteger(payload.totalSpins) || payload.totalSpins < 0 ||
        !Number.isFinite(reset) || !Number.isFinite(now)) throw new Error('Invalid spin count');
    if (payload.date < currentDay) return;
    if (payload.date !== currentDay) {
      currentDay = payload.date;
      currentTotal = 0;
    }
    currentTotal = Math.max(currentTotal, payload.totalSpins);
    count.textContent = currentTotal.toLocaleString('en-US');
    note.textContent = normalNote;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      count.textContent = '…';
      refresh();
    }, Math.max(1000, reset - now + 150));
  }

  async function request(spinId) {
    const options = {
      method: spinId ? 'POST' : 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    };
    if (spinId) {
      options.headers = { 'Content-Type': 'application/json' };
      options.body = JSON.stringify({ spinId });
    }
    const response = await fetch(endpoint, options);
    if (!response.ok) throw new Error('Counter unavailable');
    render(await response.json());
  }

  async function refresh() {
    try { await request(); } catch { showUnavailable(); }
  }

  window.addEventListener('wheel:spin', async () => {
    let spinId;
    try { spinId = crypto.randomUUID(); } catch { showUnavailable(); return; }
    // A retry reuses the ID, so an uncertain response cannot double-count a spin.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try { await request(spinId); return; } catch { /* Retry once, then resume normal refreshes. */ }
    }
    showUnavailable();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  window.addEventListener('pageshow', refresh);
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 30000);
  refresh();
})();
