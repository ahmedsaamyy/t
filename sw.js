const CACHE_NAME = "religious-app-v1.5.1";

const urlsToCache = [
    "/",
    "/index.html",
    "/manifest.json",
    "/icon-192.jpg",
    "/icon-512.jpg",
];

// Install
self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(urlsToCache))
            .then(() => self.skipWaiting())
    );
});

// Activate
self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((cacheNames) =>
                Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== CACHE_NAME) {
                            return caches.delete(cacheName);
                        }
                    })
                )
            )
            .then(() => self.clients.claim())
    );
});

// Fetch
self.addEventListener("fetch", (event) => {
    const request = event.request;

    // تجاهل الطلبات غير GET
    if (request.method !== "GET") {
        return;
    }

    // تجاهل الروابط الخارجية
    const url = new URL(request.url);
    if (url.origin !== location.origin) {
        return;
    }

    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(request)
                .then((networkResponse) => {
                    if (
                        !networkResponse ||
                        networkResponse.status !== 200
                    ) {
                        return networkResponse;
                    }

                    const responseToCache = networkResponse.clone();

                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseToCache);
                    });

                    return networkResponse;
                })
                .catch(() => {
                    return caches.match("/index.html");
                });
        })
    );
});

// Messages
self.addEventListener("message", (event) => {
    if (event.data?.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
});

// Background Sync
self.addEventListener("sync", (event) => {
    if (event.tag === "background-sync") {
        event.waitUntil(Promise.resolve());
    }
});

// Push Notifications
self.addEventListener("push", (event) => {
    const options = {
        body: event.data ? event.data.text() : "حان وقت الصلاة",
        icon: "/icon-192.jpg",
        badge: "/icon-192.jpg",
        vibrate: [300, 100, 300],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1,
        },
        actions: [
            {
                action: "explore",
                title: "فتح التطبيق",
            },
            {
                action: "close",
                title: "إغلاق",
            },
        ],
    };

    event.waitUntil(
        self.registration.showNotification("إني قريب", options)
    );
});

// Notification Click
self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    event.waitUntil(
        self.clients.matchAll({ type: "window" }).then((clients) => {
            for (const client of clients) {
                if ("focus" in client) {
                    return client.focus();
                }
            }

            if (self.clients.openWindow) {
                return self.clients.openWindow("/");
            }
        })
    );
});