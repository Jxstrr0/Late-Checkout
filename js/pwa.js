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
  // First visit: the music starts loading before the worker is running, so
  // hand it the list and next time nothing is downloaded twice.
  // (A sound still downloading at that moment is listed as it finishes.)
  if (!sw.controller) sw.addEventListener('controllerchange', () => {
    const took = performance.now();
    const keep = (list) => {
      const urls = list.filter((r) => r.startTime < took && r.name.includes('/audio/')).map((r) => r.name);
      if (urls.length) sw.controller?.postMessage({ type: 'KEEP_SOUNDS', urls });
    };
    keep(performance.getEntriesByType('resource'));
    try { new PerformanceObserver((l) => keep(l.getEntries())).observe({ type: 'resource' }); } catch (_) {}
  }, { once: true });
  sw.addEventListener('controllerchange', () => {
    if (reloading || !waiting) return;
    // Reload was tapped in another tab while this one is in a shift: finish
    // it, and the bar is up afterwards.
    if (document.documentElement.classList.contains('inshift')) {
      waiting = null;
      return void bar.classList.add('on');
    }
    reloading = true;
    location.reload();
  });
  // Only a worker newer than the one running this page is an update. On a
  // first visit the page starts with no controller and the first worker
  // claims it as soon as it activates; that claim can land before its
  // "installed" event does, so "there is a controller" alone would show the
  // bar to someone who has never played.
  const fresh = (w) => !!sw.controller && sw.controller !== w;
  sw.register('sw.js').then((reg) => {
    const watch = (w) => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && fresh(w)) offer(w); });
    if (reg.waiting && fresh(reg.waiting)) offer(reg.waiting);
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
