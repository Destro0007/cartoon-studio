const CACHE = 'cartoon-studio-v2';
const ASSETS = ['/', '/index.html', '/icon.svg', '/manifest.webmanifest', '/toonmaker.js', '/sfx-library.js', '/music-engine.js', '/jszip.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
