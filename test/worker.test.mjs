import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../cloudflare/worker.mjs';

test('serves the script as JavaScript with safe cache headers', async () => {
  const response = await worker.fetch(new Request('https://example.com/firebase-messaging-sw.js'));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/javascript/);
  assert.equal(response.headers.get('cache-control'), 'no-cache');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  const source = await response.text();
  assert.match(source, /firebase\.messaging\(\)/);
  assert.match(source, /YOUR_PROJECT_ID/);
  assert.doesNotThrow(() => new Function(source));
});

test('rejects non-GET requests to service worker path', async () => {
  const response = await worker.fetch(new Request('https://example.com/firebase-messaging-sw.js', { method: 'POST' }));
  assert.equal(response.status, 405);
});

test('passes ordinary pages to the origin', async (t) => {
  const request = new Request('https://example.com/post');
  t.mock.method(globalThis, 'fetch', async (input) => {
    assert.equal(input, request);
    return new Response('blog page');
  });
  assert.equal(await (await worker.fetch(request)).text(), 'blog page');
});
