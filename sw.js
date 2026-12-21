/* معيدك AK — Service Worker: تخزين الصفحات الأساسية والعمل من غير نت */
const CACHE = 'mo3eedak-ak-v3';
const SHELL = [
  'index.html', 'login.html', 'register.html', 'app.html', 'lecture.html',
  'library.html', 'account.html', 'docs.html', 'demo.html', 'privacy.html',
  'terms.html', 'offline.html', 'manifest.webmanifest',
  'style.css', 'core.js', 'analyze.js', 'ai.js', 'pdfx.js', 'ui.js', 'icon-192.png', 'icon-512.png', 'amer.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL).catch(() => undefined)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // مكتبات خارجية: سيبها للشبكة

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('offline.html')))
    );
    return;
  }

  /* ملفات ثابتة: الشبكة الأول (عشان أي تحديث يظهر فورًا)، والكاش لو مفيش نت */
  event.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => undefined);
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || Response.error()))
  );
});
