# Integrating with an existing Blogger PWA

A site can have several worker registrations with different scopes, but registering a new script at the same scope can update and replace the existing one. Do not deploy the standalone root worker on an existing PWA without reviewing its current implementation.

1. Back up the original worker source and list registrations in browser DevTools.
2. In your existing classic worker, integrate the compatible Firebase scripts and matching configuration. Keep the original install, activate, fetch and notification-click logic. ES-module workers require a compatible bundled messaging setup instead.
3. Test in an isolated environment. Check caching, navigation fallback, app installation and updates as well as push messages.
4. Pass your existing worker registration explicitly to the Firebase token call rather than registering the example script.

```js
const registration = await navigator.serviceWorker.ready;
const token = await getToken(messaging, {
  vapidKey: YOUR_PUBLIC_VAPID_KEY,
  serviceWorkerRegistration: registration
});
```

This snippet assumes the active registration is the correct PWA worker and already includes working Firebase messaging. Firebase may display notification payloads automatically; avoid adding a second notification for the same payload.

[Official Firebase receiving guide](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)
