/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/**
 * sw.js — 離線快取。安裝時預先快取全部檔案；連線時先取最新版本，離線時改用快取。
 * 修改網站內容後，把 VERSION 加一，舊快取就會清除。
 */
const VERSION = 'v2', PREFIX = 'kt-landcrabs-', CACHE = PREFIX + VERSION;
const FILES = ['./', './index.html', './manifest.json', './css/style.css',
  ...['main', 'data', 'util', 'env', 'water', 'flora', 'models', 'crabs', 'site', 'site-gangkou', 'site-baoli', 'site-alangyi', 'overview', 'dash', 'narration', 'audio'].map(f => `./js/${f}.js`),
  './vendor/three.bundle.min.js', './vendor/gsap.min.js', './vendor/Tone.js',
  './assets/geo/dem.png', './assets/geo/lines.json', './assets/fonts/kai-subset.woff2',
  './assets/icons/icon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/maskable-512.png', './assets/icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const big = /\/(vendor|assets)\//.test(r.url); // 函式庫與素材很少變動，直接用快取
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(r, { ignoreSearch: true }); if (big && hit) return hit;
    try { const n = await fetch(r); if (n.ok) c.put(r.url.split('?')[0], n.clone()); return n; }
    catch { return hit ?? (r.mode === 'navigate' ? await c.match('./index.html') : null) ?? Response.error(); }
  })());
});
