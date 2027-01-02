// 背单词 PWA 离线缓存。发新版时同步改 CACHE 版本号（与 APP_VERSION 一致）。
var CACHE = 'wordbook-2027.01.02.3';
var CORE = ['./', './index.html', './manifest.json', './icon.svg', './icon-512.png',
  './wordlist.js?v=2027.01.02.3', './sentences.js?v=2027.01.02.3'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return; // 云端同步等跨域请求不拦截
  if (e.request.mode === 'navigate') {
    // 网页本体：先联网拿最新版，拿不到用缓存（离线也能背）
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
      return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  // 词库/例句/图标：先用缓存秒开，后台更新
  e.respondWith(caches.match(e.request).then(function (hit) {
    var net = fetch(e.request).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
