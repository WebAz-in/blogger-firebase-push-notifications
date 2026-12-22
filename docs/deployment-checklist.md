# Deployment checklist

## Before touching your live blog

- [ ] Export a backup from Blogger's Theme menu.
- [ ] Test on a separate blog or hostname.
- [ ] Verify the custom domain already loads over HTTPS.
- [ ] Inspect DevTools > Application > Service Workers for an existing PWA worker.
- [ ] Set up a Firebase web app and public VAPID key.

## Deployment and smoke test

1. Replace the example Firebase settings in both the Worker and gadget with matching values.
2. Deploy the Worker and configure only the service worker path on your custom hostname. Do not attach a catch-all route.
3. Visit the exact script URL. Check HTTP 200, JavaScript content type, and no redirect to another origin.
4. Install the gadget on your test blog; confirm ordinary pages still load.
5. Enable notifications using the button. If permission is blocked, change it manually in browser settings.
6. Copy the test token privately and send one test message from the private sender.
7. Test with the page active and in the background. Verify unsubscribe, then re-enable and repeat.
8. Remove the gadget and secret-free temporary files after testing if you are not proceeding to production.

## Rollback

Restore the Blogger theme backup and remove the narrow Cloudflare route if necessary. If you installed a new service worker on the test site, unregister only that worker from DevTools. Do not remove an existing PWA worker or its cached resources.

[Main guide](../README.md) · [Firebase documentation](https://firebase.google.com/docs/cloud-messaging/web/receive-messages) · [Cloudflare routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)
