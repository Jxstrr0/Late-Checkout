// The service worker and the "New version ready" bar, as in the other
// Longlight games. sw.js (written by tools/make-sw.cjs) is registered on a
// real host, or on localhost with ?sw=1, so local testing is never cached.
// When a new version has installed and is waiting, the bar offers Reload:
// tapping it sends SKIP_WAITING, and the page reloads once the new worker
// takes over. The bar stays out of the way during a shift.

export function startPwa() {
  const bar = document.createElement('div');
  bar.id = 'pwaBar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>New version ready</span><button type="button" id="pwaReload">Reload</button><button type="button" class="pwalater" id="pwaLater" aria-label="Dismiss until next visit">Later</button>';
  document.body.appendChild(bar);
  let waiting = null;
  let reloading = false;
  const offer = (w) => { waiting = w; bar.classList.add('on'); };
  bar.querySelector('#pwaLater').addEventListener('click', () => bar.classList.remove('on'));
  bar.querySelector('#pwaReload').addEventListener('click', () => {
    if (waiting) waiting.postMessage({ type: 'SKIP_WAITING' });
    else location.reload();
  });

  const web = /^https?:$/.test(location.protocol);
  const local = /^(localhost|127\.\d+\.\d+\.\d+|\[?::1\]?|0\.0\.0\.0)$/.test(location.hostname);
  if (!('serviceWorker' in navigator) || !web || (local && !/[?&]sw=1(&|$)/.test(location.search))) return;
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => {
    if (reloading || !waiting) return;
    reloading = true;
    location.reload();
  });
  sw.register('sw.js').then((reg) => {
    const watch = (w) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) offer(w); });
    if (reg.waiting && sw.controller) offer(reg.waiting);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // A home screen copy can stay open for days: look for a new version when
    // it comes back to the front, and every few hours.
    const check = () => { try { reg.update().catch(() => {}); } catch (_) {} };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    setInterval(check, 4 * 3600 * 1000);
  }).catch(() => {});
}

// bump

// bump
