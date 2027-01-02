// Keeps a copy of the game on the device, so it opens without the internet. vite.config.ts fills in
// the two values below and puts this beside index.html. It looks after only the game's own files.
const VERSION = '16af5b4ea4aa';
/** Every file the game needs, from this folder. The page itself is './'. */
const FILES = ["./","assets/index-CHG7MlrC.js","assets/index-CyuL5gzL.css","manifest.webmanifest","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png"];

const PREFIX = 'benny-files-';
const CACHE = PREFIX + VERSION;
const PAGE = new URL('./', self.location).href;
const addresses = FILES.map((file) => new URL(file, self.location).href);

async function keepCopy() {
  const cache = await caches.open(CACHE);
  try {
    await cache.addAll(addresses.map((address) => new Request(address, { cache: 'reload' })));
    // Just after an update, the website can still serve the old page, which needs files we do not have.
    const page = await (await cache.match(PAGE)).text();
    if (!FILES.some((file) => file.endsWith('.js') && page.includes(file))) throw new Error('The page is from another version');
  } catch (error) {
    await caches.delete(CACHE);
    throw error; // The browser tries again on a later visit. Until then, the last version is used.
  }
}

// A new version waits here, and never takes over a game being played. See offline.ts.
self.addEventListener('install', (event) => event.waitUntil(keepCopy()));
self.addEventListener('message', ({ data }) => {
  if (data === 'use new version') self.skipWaiting();
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
})()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const address = request.url.split(/[?#]/)[0].replace(/index\.html$/, '');
  if (request.method !== 'GET' || !addresses.includes(address)) return;
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(address)).then((copy) => copy ?? fetch(request)));
});
