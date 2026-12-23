const C='trilha-v28';
const ARQ=['./','./index.html','./painel.html','./conta.js?v=28','./dados.js?v=28','./mini.js?v=28','./loja.js?v=28','./musica.js?v=28','./aulas.js?v=28','./simbolos.js?v=28','./cenario.js?v=28','./indice.js?v=28','./busca.js?v=28','./arvore.js?v=28','./estrada.js?v=28','./fotos3d.js?v=28','./ceu.jpg','./mandala.png','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(ARQ)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin===location.origin){/* a página sempre confere se há versão nova */e.respondWith(fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache'}):r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||u.hostname==='cdn.jsdelivr.net'){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))}});
