importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAm4wNOb7ec_GAljU70L6W6nktZVfAXqd4",
  authDomain: "syntax-error-6f27a.firebaseapp.com",
  projectId: "syntax-error-6f27a",
  messagingSenderId: "820651134978",
  appId: "1:820651134978:web:ee42b9abbe67312485d71b",
});

const messaging = firebase.messaging();

// The server sends data-only messages; we build the notification here.
messaging.onBackgroundMessage((payload) => {
  const d = payload.data || {};
  self.registration.showNotification(d.title || "Syntax Error", {
    body: d.body || "",
    icon: "/syntax-logo.jpeg",
    data: { url: d.url || "https://syntaxerrorr.com/openings" },
  });
});

// Tapping the notification opens the right page
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "https://syntaxerrorr.com/openings";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith("https://syntaxerrorr.com") && "navigate" in c) {
          return c.navigate(url).then((w) => w && w.focus());
        }
      }
      return clients.openWindow(url);
    })
  );
});