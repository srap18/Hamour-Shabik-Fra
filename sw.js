self.addEventListener("install", function (e) { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "هامور شابك", body: e.data ? e.data.text() : "" }; }
  var title = d.title || "هامور شابك";
  e.waitUntil(self.registration.showNotification(title, {
    body: d.body || "",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: d.tag || "hs",
    renotify: true,
    lang: "ar",
    dir: "rtl",
    data: { go: d.go || "" }
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var go = (e.notification.data && e.notification.data.go) || "";
  e.waitUntil((async function () {
    var cs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (var i = 0; i < cs.length; i++) {
      try { await cs[i].focus(); cs[i].postMessage({ hsGo: go }); return; } catch (x) {}
    }
    await self.clients.openWindow(self.registration.scope + (go ? "?go=" + go : ""));
  })());
});
