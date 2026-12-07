const root = new URL(self.registration.scope);
const versionPrefix = new URL('v/', root).pathname;
const sources = new Map();
const assetRoots = new Set(['design', 'assets', 'models', 'images', 'fonts', 'vendor', '3d', 'low-poly-3d']);
const mimeTypes = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript',
  css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', ico: 'image/x-icon', webp: 'image/webp',
  gif: 'image/gif', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', wasm: 'application/wasm',
};
const repos = new Set(['vanok', 'vanok-board', 'vanok-teaser', 'vanok-belt', 'vanok-conveyor', 'vanok-case-scroll']);

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function getSource(folder) {
  if (!sources.has(folder)) {
    const source = fetch(new URL(folder + 'source.json', root)).then(async (response) => {
      if (!response.ok) throw new Error('Version record unavailable');
      const data = await response.json();
      if (!repos.has(data.repo) || !/^[0-9a-f]{40}$/.test(data.commit)) {
        throw new Error('Version record is invalid');
      }
      return data;
    }).catch((error) => {
      sources.delete(folder);
      throw error;
    });
    sources.set(folder, source);
  }
  return sources.get(folder);
}

function versionPath(url) {
  if (url.origin !== root.origin || !url.pathname.startsWith(versionPrefix)) return null;
  const [group, version, ...segments] = url.pathname.slice(versionPrefix.length).split('/');
  if (!group || !version || !segments.length) return null;
  return { folder: 'v/' + group + '/' + version + '/', file: segments.join('/') || 'index.html' };
}

async function serveVersion(request, folder, file) {
  const { repo, commit } = await getSource(folder);
  const headers = new Headers();
  if (request.headers.has('Range')) headers.set('Range', request.headers.get('Range'));
  const options = { method: request.method, headers, credentials: 'omit' };
  const path = repo + '/' + commit + '/' + file;
  const cdnPath = repo + '@' + commit + '/' + file;
  const cdn = () => fetch('https://cdn.jsdelivr.net/gh/fovkotov/' + cdnPath, options);
  const raw = () => fetch('https://raw.githubusercontent.com/fovkotov/' + path, options);
  const ranged = headers.has('Range');
  const primary = ranged ? cdn : raw;
  const fallback = ranged ? raw : cdn;
  let stored = await primary().catch(fallback);
  if (!stored.ok && stored.status !== 404) stored = await fallback();
  if (!stored.ok) return new Response(null, { status: stored.status });
  const resultHeaders = new Headers(stored.headers);
  const type = mimeTypes[file.split('.').at(-1).toLowerCase()];
  if (type) resultHeaders.set('Content-Type', type);
  resultHeaders.delete('Content-Encoding');
  if (stored.status !== 206) resultHeaders.delete('Content-Length');
  return new Response(stored.body, { status: stored.status, headers: resultHeaders });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== root.origin || (request.method !== 'GET' && request.method !== 'HEAD')) return;
  const version = versionPath(url);
  if (version && version.file !== 'source.json') {
    event.respondWith(serveVersion(request, version.folder, version.file).catch(() => fetch(request)));
    return;
  }
  const [first] = url.pathname.slice(1).split('/');
  if (assetRoots.has(first) && event.clientId) {
    event.respondWith((async () => {
      const client = await self.clients.get(event.clientId);
      const page = client && versionPath(new URL(client.url));
      if (!page) return fetch(request);
      return serveVersion(request, page.folder, url.pathname.slice(1));
    })().catch(() => fetch(request)));
  }
});
