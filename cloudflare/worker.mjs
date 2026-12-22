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
