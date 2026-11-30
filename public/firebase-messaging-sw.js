importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAm4wNOb7ec_GAljU70L6W6nktZVfAXqd4",
  authDomain: "syntax-error-6f27a.firebaseapp.com",
  projectId: "syntax-error-6f27a",
  messagingSenderId: "820651134978",
  appId: "1:820651134978:web:ee42b9abbe67312485d71b",
});

// Tapping the notification opens the post it is about
const SITE = "https://syntaxerrorr.com";
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || SITE + "/openings";
  event.waitUntil(
    (async () => {
      try {
        const list = await clients.matchAll({ type: "window", includeUncontrolled: true });
        for (const c of list) {
          if (!c.url.startsWith(SITE)) continue;
          try {
            await c.navigate(url); // works for tabs this service worker controls
            return c.focus();
          } catch (e) { /* uncontrolled tab: fall back to opening a new one */ }
        }
      } catch (e) { /* ignore and open a new window */ }
      return clients.openWindow(url);
    })()
  );
});