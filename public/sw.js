/**
 * Service Worker for SS Jobtracker
 *
 * Caches PWA icons, avatars, and app shell for offline support.
 * Uses the app logo and notification badge for push notifications.
 */

const CACHE_NAME = 'ss-jobtracker-v11';

/** Assets to precache on install (Static media ONLY - never cache HTML shell) */
const PRECACHE_ASSETS = [
  '/manifest.json',
  '/favicon.png',
  '/logo.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/notification-badge.png',
];

// Install: precache critical assets and skip waiting immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
});

// Activate: clean up ALL old caches and claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: NEVER cache HTML/navigation requests so the latest UI always loads on first open
self.addEventListener('fetch', (event) => {
  // Navigation / HTML page loads must always come from network
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(fetch(event.request));
    return;
  }

  const url = new URL(event.request.url);

  // Network-first for icons, manifest, and favicon so new branding is immediately retrieved
  if (
    url.pathname.startsWith('/icons/') ||
    url.pathname === '/manifest.json' ||
    url.pathname === '/favicon.png' ||
    url.pathname === '/favicon.ico' ||
    url.pathname === '/logo.png'
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache-first for avatars
  if (url.pathname.startsWith('/avatars/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
    return;
  }

  // Network for everything else, fallback to cache if offline
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

// Push notifications
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();

  const options = {
    body: data.body || '',
    icon: '/logo.png?v=11',
    badge: '/icons/notification-badge.png?v=11',
    image: data.senderAvatar || undefined,
    data: {
      url: data.url || '/',
      senderAvatar: data.senderAvatar,
    },
    vibrate: [100, 50, 100],
    tag: data.tag || 'ss-jobtracker',
    renotify: true,
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'SS Jobtracker', options)
  );
});

// Notification click: open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      // Focus existing window if open
      for (const client of clients) {
        if (client.url.includes(url) && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open new window
      return self.clients.openWindow(url);
    })
  );
});

// Client postMessage handler to show local/browser notifications directly via Service Worker
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    event.waitUntil(
      self.registration.showNotification(title || 'SS Job Tracker', options || {})
    );
  }
});
