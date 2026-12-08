const CACHE = 'cartoon-studio-v8';
const ASSETS = ['/', '/index.html', '/icon.svg', '/manifest.webmanifest', '/toonmaker.js', '/toonfx.js', '/rigplayer.js', '/studiohub.js', '/multiplane.js', '/faceparts.js', '/episodeplayer.js', '/rig.js', '/clips.js', '/artist.js', '/artist2.js', '/learn.js', '/aidraw.js', '/paint.js', '/studio.js', '/inspector.js', '/sfx-library.js', '/music-engine.js', '/jszip.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('fetch', e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))));
