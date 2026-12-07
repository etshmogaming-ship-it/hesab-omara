/* حساب العمارة — service worker
   - بيفتح البرنامج من غير نت
   - بيستقبل إشعارات الموبايل
*/
var CACHE = 'hesab-omara-v6';
var ASSETS = [
  './',
  './index.html',
  './style.css',
  './fonts/cairo-arabic.woff2',
  './fonts/cairo-latin.woff2',
  './config.js',
  './app.js',
  './js/core.js',
  './js/api.js',
  './js/push.js',
  './js/ui.js',
  './js/screens.js',
  './vendor/supabase.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () { });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function refresh(req) {
  return fetch(req).then(function (res) {
    if (res && res.status === 200) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return res;
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // طلبات قاعدة البيانات لازم تروح للنت على طول
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('./index.html').then(function (hit) {
        var net = refresh(req).catch(function () { return hit; });
        return hit || net;
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = refresh(req).catch(function () { return hit; });
      return hit || net;
    })
  );
});

/* ---------- الإشعارات ---------- */
self.addEventListener('push', function (e) {
  var data = { title: 'حساب العمارة', body: 'فيه تحديث في حساب العمارة.' };
  try { if (e.data) data = Object.assign(data, e.data.json()); } catch (err) { }
  e.waitUntil(
    self.registration.showNotification(data.title || 'حساب العمارة', {
      body: data.body || '',
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      tag: data.tag || 'hesab',
      data: { url: data.url || './' }
    })
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var target = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })
  );
});
