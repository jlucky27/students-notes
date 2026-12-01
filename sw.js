// Offline support: use the newest version when online, the saved copy when offline
const CACHE = 'student-notes-v6';
const FONT_CSS = [
  'https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Courier+Prime:ital,wght@0,400;0,700;1,400;1,700&family=Dancing+Script:wght@400;700&family=Indie+Flower&family=Nunito:ital,wght@0,400;0,700;1,400;1,700&family=Pacifico&family=Patrick+Hand&family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&family=Poppins:ital,wght@0,400;0,700;1,400;1,700&family=Quicksand:wght@400;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Abril+Fatface&family=Architects+Daughter&family=Baloo+2&family=Bebas+Neue&family=Chewy&family=Comfortaa&family=Cormorant+Garamond&family=EB+Garamond&family=Fredoka&family=Gaegu&family=Gochi+Hand&family=Great+Vibes&family=Handlee&family=Itim&family=Kalam&family=Libre+Baskerville&family=Lobster&family=Parisienne&family=Pixelify+Sans&family=Sacramento&family=Satisfy&family=Shadows+Into+Light&family=Special+Elite&family=Sue+Ellen+Francisco&family=VT323&display=swap'
];
// Saves the fonts too, for English and other Latin-alphabet text (this keeps the download small).
// If they cannot be downloaded, the app still installs.
async function saveFonts(cache) {
  await Promise.all(FONT_CSS.map(async css => {
    const res = await fetch(css);
    if (!res.ok) return;
    await cache.put(css, res.clone());
    const blocks = (await res.text()).matchAll(/\/\* latin(?:-ext)? \*\/\s*@font-face\s*{[^}]*?url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g);
    await Promise.all([...new Set([...blocks].map(m => m[1]))].map(url => cache.add(url).catch(() => {})));
  }).map(job => job.catch(() => {})));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(['./', './index.html', './themes.js', './about.js', './manifest.json', './icon-192.png', './icon-512.png']);
    await saveFonts(c).catch(() => {});
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const font = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(e.request.url);
  if (!font && !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
