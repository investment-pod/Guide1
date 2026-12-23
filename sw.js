/* 딜메이트 서비스 워커 — 휴대폰 알림(푸시)만 처리합니다. 화면 파일은 저장(캐시)하지 않습니다. */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  var title = d.title || "딜메이트";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "새 포트폴리오 소식이 있습니다.",
    icon: "icon-192.png",
    tag: d.tag || undefined,
    data: { url: d.url || "./" }
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var target = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf(self.registration.scope) === 0 && "focus" in c) {
        c.postMessage({ type: "open-news", url: target });
        return c.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
