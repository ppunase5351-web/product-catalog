// Service worker: makes the site installable and lets pages open offline.
// Strategy: "network first, cache as backup" so users always see the latest
// version when online, and the last saved copy when offline.

const CACHE = 'catalog-v5';   // change the version to refresh saved files

// Files saved when the service worker is installed
const PRECACHE = [
  '/',
  '/login',
  '/register',
  '/contact',
  '/dashboard',
  '/offline.html',
  '/css/style.css',
  '/js/api.js',
  '/js/components.js',
  '/js/pwa.js',
  '/js/home.js',
  '/js/login.js',
  '/js/register.js',
  '/js/contact.js',
  '/js/dashboard.js',
  '/images/placeholder.png',
  '/images/map.jpg',
  '/images/icon-192.png',
  '/images/icon-512.png',
  '/manifest.json'
];

// Install: save the core files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())          // activate right away
  );
});

// Activate: delete caches from older versions
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch: decide how to answer each request
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle GET requests; never cache the API (data must be live and private),
  // except product images, which are public and don't change
  const isImage = url.pathname.startsWith('/api/images/');
  if (request.method !== 'GET' || (url.pathname.startsWith('/api/') && !isImage)) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        // Save a copy of good responses (our files and the CDN libraries)
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        // Offline: use the saved copy, or the offline page for navigation
        const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('/offline.html');
        return Response.error();
      })
  );
});
