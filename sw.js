/* CIPHERVAULT SERVICE WORKER v2.0 — BYPASS_LABS */
const CACHE = 'cv-v2';
const ASSETS = ['./index.html', './games_hub.html', './unblockers.html', './sound_board.html', './codes.html', './chat1.html', './manifest.json', './notification-service.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => { })));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request).then(r => r || Response.error())));
});

self.addEventListener('push', e => {
  let d = { title: 'CIPHERVAULT', body: 'New transmission.', tag: 'cv-push' };
  if (e.data) { try { Object.assign(d, e.data.json()); } catch (_) { d.body = e.data.text(); } }
  e.waitUntil(self.registration.showNotification(d.title, {
    body: d.body, tag: d.tag, renotify: true, vibrate: [200, 100, 200],
    data: { url: d.url || './' },
    actions: [{ action: 'open', title: '▶ OPEN' }, { action: 'dismiss', title: '✕' }]
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if (c.url.includes(url) && 'focus' in c) return c.focus(); }
    if (clients.openWindow) return clients.openWindow(url);
  }));
});

self.addEventListener('message', e => {
  const { type, payload } = e.data || {};
  if (type === 'SHOW_NOTIFICATION') {
    e.waitUntil(self.registration.showNotification(payload.title || 'CIPHERVAULT', {
      body: payload.body || 'Update.', tag: payload.tag || ('cv-' + Date.now()),
      renotify: true, vibrate: [150, 80, 150], data: { url: payload.url || './' },
      actions: [{ action: 'open', title: '▶ OPEN' }, { action: 'dismiss', title: '✕' }]
    }));
  }
});