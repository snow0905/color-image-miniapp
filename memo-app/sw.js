// memo-app/sw.js
const CACHE_NAME = 'memo-v13';
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/utils.js',
  './js/store.js',
  './js/confetti.js',
  './js/list.js',
  './js/calendar.js',
  './js/form.js',
  './js/notifications.js',
  './js/app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

const GOOGLE_FONTS = [
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;

  if (GOOGLE_FONTS.some((origin) => url.startsWith(origin))) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

const timers = new Map();

self.addEventListener('message', (event) => {
  const data = event.data;

  if (data.type === 'schedule') {
    const { id, title, dueTime, timestamp } = data;
    const delay = timestamp - Date.now();

    if (delay <= 0) {
      showNotification(title, dueTime);
      return;
    }

    if (timers.has(id)) clearTimeout(timers.get(id));

    const timer = setTimeout(() => {
      showNotification(title, dueTime);
      timers.delete(id);
    }, delay);

    timers.set(id, timer);
  }

  if (data.type === 'cancel') {
    if (timers.has(data.id)) {
      clearTimeout(timers.get(data.id));
      timers.delete(data.id);
    }
  }
});

function showNotification(title, dueTime) {
  self.registration.showNotification('⏰ 到时间了', {
    body: `${title} — ${dueTime}`,
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    vibrate: [200, 100, 200],
    requireInteraction: true,
    tag: 'memo-reminder',
  });
}
