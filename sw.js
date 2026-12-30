const CACHE_NAME = 'recipe-reader-v135';

// Core UI: must be cached for the service worker to install.
const CORE_ASSETS = [
    './',
    './index.html',
    './add-recipe.html',
    './photo.html',
    './library.html',
    './my-recipes.html',
    './reader.html',
    './favorites.html',
    './voice-settings.html',
    './styles.css',
    './app.js',
    './heic-sandbox.html',
    './manifest.webmanifest',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png'
];

// HEIC converter (~1.3 MB): cached in the background after activation so
// install finishes quickly and HEIC conversion works offline.
const OFFLINE_TOOL_ASSETS = [
    './vendor/heic2any/heic2any.min.js'
];

async function cacheOfflineTools() {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(OFFLINE_TOOL_ASSETS.map(async (asset) => {
        try {
            if (await cache.match(asset)) return;
            const response = await fetch(asset);
            if (response.ok && response.type === 'basic') await cache.put(asset, response);
        } catch (error) {
            console.warn(`Offline tool not cached yet: ${asset}`, error);
        }
    }));
}

self.addEventListener('install', (event) => {
    const coreAssetRequests = CORE_ASSETS.map((asset) =>
        new Request(new URL(asset, self.registration.scope), { cache: 'reload' })
    );
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(coreAssetRequests))
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
            .then(() => cacheOfflineTools())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);

        // Cache-first: serve from local cache without contacting the host
        // even when internet is available.
        const cached = await cache.match(event.request, { ignoreSearch: true });
        if (cached) return cached;

        // For page navigations, always serve the cached app shell immediately.
        if (event.request.mode === 'navigate') {
            const cachedIndex = await cache.match('./index.html') || await cache.match('./');
            if (cachedIndex) return cachedIndex;
        }

        // Only contact the network if the asset is not cached yet.
        try {
            const response = await fetch(event.request);
            if (response.ok && response.type === 'basic') {
                cache.put(event.request, response.clone()).catch(() => { });
                return response;
            }
            if (event.request.mode === 'navigate') {
                const fallback = await cache.match('./index.html') || await cache.match('./');
                if (fallback) return fallback;
            }
            return response;
        } catch (error) {
            if (event.request.mode === 'navigate') {
                const fallback = await cache.match('./index.html') || await cache.match('./');
                if (fallback) return fallback;
            }
            throw error;
        }
    })());
});
