const SUPABASE_URL = "https://bacewwoaiysqjbbzabxa.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_nx_ms3viRLO0H4QW0PAYdQ_CC6Zpnc1";
const CACHE_NAME = "sera401-bg-v1";

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(self.clients.claim());
});

async function afficherNotif(titre, body, url = "/", tag = "sera401-data") {
  if (!titre) return;
  await self.registration.showNotification(titre, {
    body: body || "",
    icon: "/logo-401.png",
    badge: "/logo-401.png",
    tag,
    renotify: true,
    data: { url }
  });
}

async function verifierNouvellesDonnees() {
  try {
    const cache = await caches.open(CACHE_NAME);
    const prevReq = await cache.match("last-snapshot");
    let prevIds = { orders: [], vendor_requests: [] };
    if (prevReq) {
      prevIds = await prevReq.json().catch(() => prevIds);
    }

    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: "Bearer " + SUPABASE_ANON_KEY
    };

    const [ordRes, reqRes] = await Promise.all([
      fetch(SUPABASE_URL + "/rest/v1/orders?select=id,raw&order=id.desc&limit=10", { headers }),
      fetch(SUPABASE_URL + "/rest/v1/vendor_requests?select=id,raw&order=id.desc&limit=10", { headers })
    ]);

    const orders = ordRes.ok ? await ordRes.json() : [];
    const requests = reqRes.ok ? await reqRes.json() : [];

    const currentOrders = Array.isArray(orders) ? orders.map((o) => String(o.id)) : [];
    const currentRequests = Array.isArray(requests) ? requests.map((r) => String(r.id)) : [];

    if (prevReq) {
      const newOrders = currentOrders.filter((id) => !prevIds.orders.includes(id));
      const newRequests = currentRequests.filter((id) => !prevIds.vendor_requests.includes(id));

      if (newOrders.length > 0) {
        await afficherNotif(
          "Nouvelle commande Sera 401",
          newOrders.length + " nouvelle(s) commande(s) disponible(s).",
          "/?vue=vendeur",
          "sera401-orders"
        );
      }
      if (newRequests.length > 0) {
        await afficherNotif(
          "Nouvelle demande vendeur",
          newRequests.length + " nouvelle(s) demande(s) à examiner.",
          "/?vue=admin",
          "sera401-vendors"
        );
      }
    }

    await cache.put(
      "last-snapshot",
      new Response(JSON.stringify({ orders: currentOrders, vendor_requests: currentRequests }), {
        headers: { "Content-Type": "application/json" }
      })
    );
  } catch (_) {}
}

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { title: "Sera 401", body: event.data ? event.data.text() : "" };
  }
  const titre = payload.title || payload.titre || "Sera 401";
  const body = payload.body || payload.message || "";
  const url = payload.url || "/";
  const tag = payload.tag || "sera401-push";

  event.waitUntil(afficherNotif(titre, body, url, tag));
});

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "sera401-check-data") {
    event.waitUntil(verifierNouvellesDonnees());
  }
});

self.addEventListener("sync", (event) => {
  if (event.tag === "sera401-sync-data") {
    event.waitUntil(verifierNouvellesDonnees());
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CHECK_NEW_DATA") {
    event.waitUntil(verifierNouvellesDonnees());
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client && targetUrl !== "/") {
            return client.navigate(targetUrl);
          }
          return;
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
