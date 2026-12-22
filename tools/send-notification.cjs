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
