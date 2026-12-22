# Blogger Push Notifications with Firebase and Cloudflare

Add opt-in web push notifications to a Blogger site without purchasing a separate push service. Firebase Cloud Messaging (FCM) delivers messages, and a Cloudflare Worker serves the service worker from your Blogger site's own domain.

Maintained for [WebAZ — Blogger tutorials and web development resources](https://www.webaz.in/).

> This beginner-friendly demo sends notifications to one consenting test browser. It does not collect visitor tokens or send bulk campaigns. A production subscriber database, unsubscribe flow and protected administration dashboard are separate additions. The example uses a pinned Firebase SDK and its registration-token API; Firebase now recommends migrating to Firebase Installation IDs.

## Downloadable examples

- [Cloudflare Worker](cloudflare/worker.mjs) — serves the messaging service worker.
- [Blogger gadget](blogger/notification-gadget.html) — opt-in and unsubscribe test snippet.
- [Offline interface demo](demo/index.html) — download and open locally; no Firebase account or permission required.
- [Private test sender](tools/send-notification.cjs) — run with your own credentials.
- [Deployment checklist](docs/deployment-checklist.md) and [PWA integration notes](docs/pwa-integration.md).
- [Privacy and security](SECURITY.md) and [contribution guidelines](CONTRIBUTING.md).

Run the Worker response tests with Node.js 20 or later:

```bash
node --test
```

## Before you begin

- A Blogger site with a custom HTTPS domain.
- The domain's DNS managed by Cloudflare, with the relevant hostname proxied and Blogger HTTPS working.
- A Firebase project with Cloud Messaging enabled.
- Permission to edit the Blogger theme and deploy a Worker.

**Important:** Service workers must be served from the same origin as the page. A Firebase service worker hosted on a `workers.dev` hostname cannot directly control your Blogger domain. If a PWA already uses a root-scope service worker, integrate Firebase into that existing worker instead of replacing it.

## 1. Set up Firebase

Open [Firebase Console](https://console.firebase.google.com/), create or select a test project, and register a Web app in Project settings. Copy the web configuration. Under Cloud Messaging, generate a Web Push certificate and copy its public VAPID key.

Use your own values in both examples below. The sample identifiers are intentionally fictional. Never paste service-account credentials in Blogger, a service worker, or GitHub.

```javascript
const firebaseConfig = {
  apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID'
};
```

## 2. Create the Cloudflare Worker

In Cloudflare, open Workers & Pages, create a new Worker, and replace its starter code with the following. Only the exact service worker path is handled; other requests are passed through. Use the same Firebase configuration as in step 1.

```javascript
export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/firebase-messaging-sw.js') return fetch(request);
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    const source = `
      importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');
      importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');
      firebase.initializeApp({
        apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
        authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
        projectId: 'YOUR_PROJECT_ID',
        messagingSenderId: 'YOUR_SENDER_ID',
        appId: 'YOUR_APP_ID'
      });
      firebase.messaging();
    `;
    return new Response(source, {
      headers: {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }
};
```

Deploy the Worker and add this route, replacing the sample hostname with your actual Blogger hostname:

```text
www.example.com/firebase-messaging-sw.js
```

Open `https://www.example.com/firebase-messaging-sw.js` in your browser. It should return JavaScript, not a Blogger error page or HTML redirect. Check that HTTPS and the original site still work before continuing. Do not change DNS or SSL settings on a live site without a backup and a test.

## 3. Add the opt-in button to Blogger

Back up your Blogger theme. For testing, go to Layout → Add a Gadget → HTML/JavaScript and paste the following snippet. Add your Firebase configuration and public VAPID key. The token stays in the browser and is shown only in the test field when the visitor explicitly enables notifications. Do not embed a server key or automatically open the permission prompt on page load.

```html
<button type="button" id="push-enable">Enable notifications</button>
<button type="button" id="push-disable" hidden>Disable notifications</button>
<p id="push-status" role="status" aria-live="polite"></p>
<textarea id="push-test-token" hidden readonly aria-label="Test browser token"></textarea>

<script type="module">
  import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js';
  import { getMessaging, getToken, deleteToken, onMessage, isSupported }
    from 'https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging.js';

  const config = {
    apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID'
  };
  const vapidKey = 'YOUR_PUBLIC_VAPID_KEY';
  const enable = document.getElementById('push-enable');
  const disable = document.getElementById('push-disable');
  const status = document.getElementById('push-status');
  const tokenBox = document.getElementById('push-test-token');

  (async () => {
    if (!window.isSecureContext || !await isSupported()) {
      enable.disabled = true;
      status.textContent = 'Push notifications are not supported in this browser.';
      return;
    }
    if (Object.values(config).some(value => value.includes('YOUR_')) || vapidKey.includes('YOUR_')) {
      enable.disabled = true;
      status.textContent = 'Replace the example Firebase settings first.';
      return;
    }
    const messaging = getMessaging(initializeApp(config));
    onMessage(messaging, payload => {
      status.textContent = payload.notification?.title || 'New notification received.';
    });
    enable.addEventListener('click', async () => {
      enable.disabled = true;
      try {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          status.textContent = 'Notifications were not enabled. Check your browser site settings.';
          return;
        }
        const expected = new URL('/firebase-messaging-sw.js', location.origin).href;
        const root = new URL('/', location.origin).href;
        const registrations = await navigator.serviceWorker.getRegistrations();
        const existing = registrations.find(reg => reg.scope === root);
        if (existing && [existing.active, existing.waiting, existing.installing]
            .some(worker => worker && worker.scriptURL !== expected)) {
          status.textContent = 'An existing PWA worker needs manual Firebase integration. Nothing was replaced.';
          return;
        }
        const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
        const ready = await navigator.serviceWorker.ready;
        if (ready.scope !== registration.scope ||
            ready.active?.scriptURL !== expected) {
          status.textContent = 'The correct worker is not active yet. Reload and try again.';
          return;
        }
        const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: registration });
        if (!token) throw new Error('No registration token');
        tokenBox.value = token;
        tokenBox.hidden = false;
        disable.hidden = false;
        status.textContent = 'Enabled. Copy the test token to your private test environment.';
      } catch {
        status.textContent = 'Could not enable notifications. Verify FCM settings and the service worker URL.';
      } finally { enable.disabled = false; }
    });
    if (Notification.permission === 'granted') disable.hidden = false;
    disable.addEventListener('click', async () => {
      try {
        await deleteToken(messaging);
        tokenBox.value = '';
        tokenBox.hidden = true;
        disable.hidden = true;
        status.textContent = 'Subscription removed. You can also revoke permission in site settings.';
      } catch { status.textContent = 'Could not remove subscription. Try again.'; }
    });
  })().catch(() => { status.textContent = 'Firebase setup failed.'; });
</script>
```

## 4. Send a test notification

Use a trusted machine with Node.js installed. Keep a Firebase service-account key outside your repository, or use Application Default Credentials with the appropriate Cloud Messaging permission. The test token is private; never publish or log it.

```bash
npm install firebase-admin
export GOOGLE_APPLICATION_CREDENTIALS=/secure/path/to/service-account.json
export FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
export PUSH_TEST_LINK=https://www.example.com/
```

Create a local `send-notification.cjs` file. Enter your consenting test browser's token privately when you run it.

```javascript
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
const readline = require('node:readline/promises');

initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID || 'YOUR_PROJECT_ID' });
(async () => {
  if (!process.env.FIREBASE_PROJECT_ID) throw new Error('Missing FIREBASE_PROJECT_ID');
  const link = new URL(process.env.PUSH_TEST_LINK || 'https://www.example.com/');
  if (link.protocol !== 'https:') throw new Error('Use an HTTPS test link');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const token = (await rl.question('Private test browser token: ')).trim();
  rl.close();
  if (!token) throw new Error('Missing test token');
  await getMessaging().send({
    token,
    notification: { title: 'Hello from Blogger!', body: 'Your push notification is working.' },
    webpush: { fcmOptions: { link: link.href } }
  });
  console.log('FCM accepted the test message.');
})().catch(() => { console.error('Sending failed. Check your credentials and test token.'); process.exitCode = 1; });
```

Run it from your private test environment:

```bash
node send-notification.cjs
```

Keep the Blogger tab in the background for the system notification test. When the tab is active, the sample updates its status message instead. Actual delivery depends on browser support, network connectivity, user permission and system notification settings.

## Troubleshooting

| Problem | Check |
| --- | --- |
| Worker registration fails | Use HTTPS, inspect the exact same-origin JavaScript URL, and check MIME type. |
| Permission is denied | Browser site settings must be changed manually by the visitor. |
| No message received | Ensure the same Firebase project is used by both scripts and the sending credentials. |
| Existing PWA stops working | Do not register a second worker on the same scope; integrate the messaging code into the existing worker. |
| FCM rejects the token | Generate a new token on the test browser and verify the project and IAM permission. |

## Moving to production

Do not use the visible token field on a public blog. A production setup needs a protected backend for sending, a consent-based registration endpoint with anti-abuse safeguards, private token storage, token refresh and removal, a clear opt-out, and a migration plan for the Firebase SDK registration API. Silent automatic permission prompts and public send endpoints are not included.

## More Blogger resources

- [WebAZ homepage](https://www.webaz.in/) — Blogger guides, web tools and widgets.
- [HTML code block with live preview for Blogger](https://www.webaz.in/2026/12/code-block-live-preview-blogger.html) — a related tutorial for presenting code examples.
- [Firebase web messaging setup](https://firebase.google.com/docs/cloud-messaging/web/get-started)
- [Receiving FCM web messages](https://firebase.google.com/docs/cloud-messaging/web/receive-messages)
- [FCM HTTP v1 authorization](https://firebase.google.com/docs/cloud-messaging/send/v1-api)
- [Cloudflare Workers route configuration](https://developers.cloudflare.com/workers/configuration/routing/routes/)

## Privacy

All example values are placeholders. Never commit keys, access tokens, subscriber identifiers, or personal contact details. This reference demo has not been deployed against a live Firebase or Blogger project.
