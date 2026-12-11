import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const names = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => path.relative('dist', path.join(entry.parentPath, entry.name)))
  .sort()
const hash = createHash('sha256').update(await readFile(new URL(import.meta.url)))
for (const name of names) {
  hash.update(name)
  hash.update(await readFile(path.join('dist', name)))
}

const worker = `const prefix = 'caspar-travel-' + self.registration.scope + '-';
const cacheName = prefix + '${hash.digest('hex').slice(0, 16)}';
const urls = ${JSON.stringify(names)}.map((name) => new URL(name, self.registration.scope).href);
const index = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', (event) => {
  const requests = urls.map((url) => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.open(cacheName).then((cache) => cache.match(index))));
  } else if (urls.includes(request.url)) {
    event.respondWith(caches.open(cacheName).then((cache) => cache.match(request.url, { ignoreVary: true })).then((hit) => hit || fetch(request)));
  }
});
`
await writeFile('dist/sw.js', worker)
