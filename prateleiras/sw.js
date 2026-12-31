// Guarda o app no aparelho (funciona sem internet) e libera o uso de vários núcleos do processador.
const V = 'leitor-v1', PESADOS = 'leitor-modelos-v1';
const LEVES = ['./', 'index.html', 'app.js', 'nucleo.js', 'planilha.js', 'ocr-worker.js', 'app.webmanifest', 'icone.png', 'LICENCAS.txt', 'modelos/letras.json', 'vendor/fflate.js', 'vendor/ort.wasm.min.mjs', 'vendor/ort-wasm-simd-threaded.mjs'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => c.addAll(LEVES))); });
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('leitor-') && k !== V && k !== PESADOS) await caches.delete(k); await clients.claim(); })()));
const isolar = (r) => { if (!r || r.type === 'opaque' || r.status === 0) return r; const h = new Headers(r.headers); h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp'); h.set('Cross-Origin-Resource-Policy', 'same-origin'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(registration.scope)) return;
  const pesado = /\.(onnx|wasm)$/.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(pesado ? PESADOS : V);
    if (pesado) { const g = await c.match(e.request); if (g) return isolar(g); const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return isolar(r); }
    try { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return isolar(r); } catch (x) { const g = await c.match(e.request, { ignoreSearch: true }); if (g) return isolar(g); throw x; }
  })());
});
