const CACHE_NAME = 'recipe-reader-v50';

// Core UI: must be cached for the service worker to install.
const CORE_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './starter-recipes.json',
    './heic-sandbox.html',
    './heic-sandbox.js',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
];

// HEIC converter (~1.3 MB): cached in the background so it works offline
// after the phone is disconnected from the PC.
const OFFLINE_TOOL_ASSETS = [
    './vendor/heic2any/heic2any.min.js'
];

async function cacheOfflineTools() {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(OFFLINE_TOOL_ASSETS.map(async (asset) => {
        try {
            if (await cache.match(asset)) return;
            const response = await fetch(asset, { cache: 'no-cache' });
            if (response.ok) await cache.put(asset, response);
        } catch (error) {
            console.warn(`Offline tool not cached yet: ${asset}`, error);
        }
    }));
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(CORE_ASSETS))
            .then(() => cacheOfflineTools())
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
            // Retry any tool that failed during install (e.g. connection dropped).
            .then(() => cacheOfflineTools())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith((async () => {
        try {
            const response = await fetch(event.request, { cache: 'no-cache' });
            if (response.ok && response.type === 'basic') {
                const cache = await caches.open(CACHE_NAME);
                cache.put(event.request, response.clone()).catch(() => {});
            }
            return response;
        } catch (error) {
            const cached = await caches.match(event.request, { ignoreSearch: true });
            if (cached) return cached;
            throw error;
        }
    })());
});
