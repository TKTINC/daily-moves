// Caches the app so it opens offline. The Daily 30 video is saved only when the user asks.
const CACHE = 'daily-moves-v5', VIDEO_CACHE = 'daily30-video-v1';
const SHELL = ['./', 'index.html', 'figure.js?v=5', 'routines.js?v=5', 'd30.js?v=5', 'app.js?v=5', 'daily30-poster.jpg', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'}))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== VIDEO_CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// iPhones ask for video in byte ranges, so a saved copy has to be served in pieces.
async function video(req) {
  const hit = await (await caches.open(VIDEO_CACHE)).match(req.url);
  if (!hit) return fetch(req);
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) return hit;
  const blob = await hit.blob(), size = blob.size;
  const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
  const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (start >= size || start > end) return new Response(null, {status: 416, headers: {'Content-Range': `bytes */${size}`}});
  return new Response(blob.slice(start, end + 1, 'video/mp4'), {status: 206, headers: {
    'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}`}});
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  if (url.pathname.endsWith('.mp4')) { e.respondWith(video(e.request)); return; }
  // Network first so updates show up; fall back to cache offline.
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
