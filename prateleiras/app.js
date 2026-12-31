import * as N from './nucleo.js';
import { lerProdutos, gerarXlsx } from './planilha.js';
const $ = (s, r = document) => r.querySelector(s), el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const aviso = (t) => { $('#aviso').hidden = !t; $('#aviso').textContent = t || ''; if (t) $('#aviso').scrollIntoView({ block: 'center' }); };
let nId = Date.now(); const novoId = () => ++nId;

// ---------- guardar no aparelho ----------
const banco = new Promise((ok, no) => { const r = indexedDB.open('leitor-prateleiras', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const pegar = async (k) => { const b = await banco; return new Promise((ok, no) => { const r = b.transaction('d').objectStore('d').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const guardar = async (k, v) => { const b = await banco; return new Promise((ok, no) => { const t = b.transaction('d', 'readwrite'); t.objectStore('d').put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); };

let cat = N.montarCatalogo([]), itens = [], prats = [], memoria = [], lendo = false, parar = false;

// ---------- lista de produtos ----------
function telaCat(d) { $('#catTxt').textContent = cat.n ? `${cat.n.toLocaleString('pt-BR')} produtos guardados neste aparelho${d ? `, desde ${d}` : ''}. Troque quando chegar mercadoria nova.` : 'Sem a lista, o app só mostra o texto lido na lombada. Com ela, corrige o título e preenche autor, editora e ISBN.'; $('#catBt').textContent = cat.n ? 'Trocar a lista' : 'Escolher a lista (CSV ou Excel)'; }
$('#fCat').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; aviso(); $('#catTxt').textContent = 'Lendo a lista...';
  try { const p = lerProdutos(new Uint8Array(await f.arrayBuffer())), d = new Date().toLocaleDateString('pt-BR'); cat = N.montarCatalogo(p); await guardar('catalogo', { p, d }); telaCat(d); navigator.storage?.persist?.(); } catch (x) { telaCat(); aviso(x.message); }
};

// ---------- vídeos e fotos ----------
const espera = (alvo, ev, ms = 8000) => new Promise((ok, no) => { const t = setTimeout(() => { fim(); no(new Error('tempo')); }, ms), a = () => { fim(); ok(); }, b = () => { fim(); no(new Error('erro')); }; const fim = () => { clearTimeout(t); alvo.removeEventListener(ev, a); alvo.removeEventListener('error', b); }; alvo.addEventListener(ev, a); alvo.addEventListener('error', b); });
async function abrirVideo(f) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(f); v.load();
  await espera(v, 'loadedmetadata', 20000); try { await v.play(); v.pause(); } catch { /* o iPhone só libera os quadros depois do play */ }
  if (!isFinite(v.duration)) { v.currentTime = 1e7; await espera(v, 'durationchange').catch(() => {}); } return v;
}
async function irPara(v, t) { t = Math.max(0, Math.min(v.duration - .04, t)); if (Math.abs(v.currentTime - t) < .001 && v.readyState >= 2) return; const p = espera(v, 'seeked'); v.currentTime = t; await p; if (v.readyState < 2) await espera(v, 'canplay').catch(() => {}); }
const fecharVideo = (v) => { const u = v.src; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); };
const mini = (fonte, w, hh) => { const c = document.createElement('canvas'), k = 160 / Math.max(w, hh); c.width = w * k; c.height = hh * k; c.getContext('2d').drawImage(fonte, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .7); };

$('#fMid').onchange = async (e) => {
  const fs = [...e.target.files]; e.target.value = ''; aviso();
  for (const f of fs) {
    const video = f.type.startsWith('video') || /\.(mov|mp4|m4v|webm)$/i.test(f.name), it = { id: novoId(), f, video, cortes: [], cont: false };
    try { if (video) { const v = await abrirVideo(f); await irPara(v, Math.min(1, v.duration / 2)); it.dur = v.duration; it.img = mini(v, v.videoWidth, v.videoHeight); fecharVideo(v); } else { const b = await createImageBitmap(f); it.img = mini(b, b.width, b.height); b.close(); } itens.push(it); }
    catch { aviso(`Não consegui abrir "${f.name}". Tente gravar de novo ou enviar em outro formato.`); }
    telaItens();
  }
};
$('#nome').oninput = () => { telaNomes(); guardar('nome', $('#nome').value); };
const trechos = () => { let n = ($('#nome').value.trim() || 'PRATELEIRA 01'), prim = true; const T = []; for (const it of itens) { const c = [0, ...it.cortes]; it.nomes = []; c.forEach((t, i) => { const junta = it.cont && i === 0 && T.length; if (!junta) { if (!prim) n = N.proximo(n); prim = false; } it.nomes.push(n); const p = { it, t0: t, t1: c[i + 1] ?? it.dur }; if (junta) T[T.length - 1].partes.push(p); else T.push({ nome: n, partes: [p] }); }); } return T; };
const rotulo = (it) => it.nomes.length > 1 ? `${it.nomes[0]} até ${it.nomes[it.nomes.length - 1]}` : it.nomes[0];
function telaNomes() { trechos(); for (const it of itens) { const b = $(`#n${it.id}`); if (b) b.textContent = rotulo(it); } }
function telaItens() {
  trechos(); const c = $('#itens'); c.innerHTML = '';
  itens.forEach((it, i) => {
    const d = el(`<div class="it"><img alt="" src="${it.img}"><div><b id="n${it.id}">${h(rotulo(it))}</b><div class="m">${it.video ? `Vídeo de ${Math.round(it.dur)} s` : 'Foto'}${it.cont ? ', continuação da anterior' : ''}</div><div class="lin">${it.video ? '<button data-a="dividir">Tem mais de uma prateleira</button>' : ''}${i ? `<button data-a="cont">${it.cont ? 'É outra prateleira' : 'Continua a anterior'}</button>` : ''}<button data-a="tirar">Tirar</button></div></div></div>`);
    d.onclick = (e) => { const a = e.target.dataset?.a; if (!a || lendo) return; if (a === 'tirar') itens = itens.filter((x) => x !== it); if (a === 'cont') it.cont = !it.cont; if (a === 'dividir') return dividir(it); telaItens(); };
    c.append(d);
  }); $('#ler').hidden = !itens.length;
}
const dlg = $('#dlg'); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
function dividir(it) {
  dlg.innerHTML = `<h2>Onde começa cada prateleira?</h2><p class="m">Ande no vídeo até o começo da próxima prateleira e toque em marcar.</p><video controls playsinline muted></video><div class="lin" style="margin-top:8px"><button data-v="-1">Voltar 1 s</button><button data-v="1">Avançar 1 s</button></div><button class="pri cheio" id="mk" style="margin-top:8px">Marcar: aqui começa outra</button><div id="cs"></div><button class="cheio" id="fc" style="margin-top:12px">Pronto</button>`;
  const v = $('video', dlg); v.src = URL.createObjectURL(it.f);
  const lista = () => { trechos(); const c = $('#cs', dlg); c.innerHTML = ''; [0, ...it.cortes].forEach((t, i) => { const d = el(`<div class="cab" style="padding:6px 0"><span>${h(it.nomes[i])}: começa em ${t.toFixed(1).replace('.', ',')} s</span>${i ? '<button>Apagar</button>' : ''}</div>`); if (i) $('button', d).onclick = () => { it.cortes.splice(i - 1, 1); lista(); }; c.append(d); }); };
  dlg.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { v.pause(); v.currentTime = Math.max(0, v.currentTime + +b.dataset.v); }; });
  $('#mk', dlg).onclick = () => { const t = v.currentTime; if (t > .5 && t < it.dur - .5 && !it.cortes.some((c) => Math.abs(c - t) < .5)) { it.cortes.push(t); it.cortes.sort((a, b) => a - b); } lista(); };
  $('#fc', dlg).onclick = () => dlg.close(); dlg.onclose = () => { URL.revokeObjectURL(v.src); v.src = ''; dlg.onclose = null; telaItens(); }; lista(); dlg.showModal();
}

// ---------- leitura ----------
let motor, seq = 0; const pend = new Map();
function pedir(m, tr) {
  if (!motor) {
    motor = new Worker('ocr-worker.js', { type: 'module' });
    motor.onmessage = ({ data: d }) => { if (d.tipo === 'baixando') { if (d.total) andar(`Preparando o leitor, só na primeira vez (${d.parte} de 2)...`, d.lido / d.total); return; } const p = pend.get(d.id); pend.delete(d.id); if (d.tipo === 'erro') p?.no(new Error(d.erro)); else p?.ok(d); };
    motor.onerror = (e) => { for (const p of pend.values()) p.no(new Error(e.message || 'o leitor parou')); pend.clear(); motor.terminate(); motor = null; };
  }
  return new Promise((ok, no) => { const id = ++seq; pend.set(id, { ok, no }); motor.postMessage({ ...m, id }, tr || []); });
}
const andar = (t, v) => { $('#andTxt').textContent = t; if (v == null) $('#andBar').removeAttribute('value'); else $('#andBar').value = v; };

// perfil das bordas verticais do quadro: serve para medir quanto a câmera andou e a nitidez
const LP = 240, cP = document.createElement('canvas');
function perfil(v, w, hh) {
  cP.width = LP; cP.height = Math.max(40, Math.round(LP * hh / w)); const x = cP.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, LP, cP.height); const d = x.getImageData(0, 0, LP, cP.height).data, B = [0, 1, 2].map(() => new Float32Array(LP)); let nit = 0;
  const y0 = Math.round(cP.height * .15), y1 = Math.round(cP.height * .85);
  for (let y = y0; y < y1; y++) { const b = B[Math.min(2, ((y - y0) / (y1 - y0) * 3) | 0)]; for (let i = 1; i < LP; i++) { const p = (y * LP + i) * 4, g = d[p] + d[p + 1] * 2 + d[p + 2] - d[p - 4] - d[p - 3] * 2 - d[p - 2]; b[i] += g; nit += g * g; } }
  return { B, nit };
}
function andou(a, b) { // px do perfil que a cena foi para a esquerda entre a e b
  let m = { n: -1, d: 0 }; for (let d = -100; d <= 100; d++) { let s = 0, na = 0, nb = 0; for (let k = 0; k < 3; k++) for (let i = Math.max(1, d + 1); i < Math.min(LP, LP + d); i++) { const x = a.B[k][i], y = b.B[k][i - d]; s += x * y; na += x * x; nb += y * y; } const n = s / Math.sqrt(na * nb + 1) - Math.abs(d) * .0006; if (n > m.n) m = { n, d }; } return m;
}
async function escolherQuadros(v, t0, t1, aoAndar) {
  const w = v.videoWidth, hh = v.videoHeight, passo = Math.max(.1, Math.min(.2, (t1 - t0) / 12)); let ant = null, pos = 0; const Q = [];
  for (let t = t0 + .05; t < t1; t += passo) { if (parar) throw new Error('parado'); await irPara(v, t); const p = perfil(v, w, hh); if (ant) { const m = andou(ant, p); if (m.n > .2) pos += m.d; else pos += LP * .15 * Math.sign(pos || 1); } Q.push({ t, pos, nit: p.nit }); ant = p; aoAndar((t - t0) / (t1 - t0)); }
  // um quadro nítido a cada ~28% da tela, para cada lombada aparecer em mais de um
  const G = new Map(), larg = LP * .28; for (const q of Q) { const k = Math.round(q.pos / larg), a = G.get(k), nota = q.nit * (1 - .5 * Math.abs(q.pos / larg - k)); if (!a || nota > a.nota) G.set(k, { ...q, nota }); }
  const K = [...G].sort((a, b) => a[0] - b[0]).map((x) => x[1]); return K.map((q, i) => ({ t: q.t, desloc: i ? (q.pos - K[i - 1].pos) / LP * w : null }));
}

const cG = document.createElement('canvas');
/** Lê um quadro. faixa = [topo, base] da prateleira em fração da altura, para aproveitar melhor a resolução. */
async function lerQuadro(fonte, w, hh, faixa) {
  const f0 = faixa ? faixa[0] : 0, f1 = faixa ? faixa[1] : 1, ah = (f1 - f0) * hh, k = Math.min(1.6, Math.max(Math.min(1, 1300 / ah), Math.min(1, 2400 / ah)), Math.sqrt(9e6 / (w * ah)));
  const H = Math.round(ah * k), W = Math.round(w * k); cG.width = H; cG.height = W; const x = cG.getContext('2d', { willReadFrequently: true }); x.setTransform(0, -1, 1, 0, 0, W); x.drawImage(fonte, 0, f0 * hh, w, ah, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
  const im = x.getImageData(0, 0, H, W), esc = Math.min(1, 1450 / H, Math.sqrt(2.6e6 / (W * H))); const { linhas } = await pedir({ tipo: 'ler', im, maxLado: Math.round(esc * Math.max(W, H)) }, [im.data.buffer]);
  const S = N.lombadas(linhas, W, H, cat); if (!S.length) return { S, W: w, faixa: null };
  const passo = S.length > 1 ? S.slice(1).map((s, i) => s.x - S[i].x).sort((a, b) => a - b)[(S.length - 1) >> 1] : W / 12, c = document.createElement('canvas');
  for (const s of S) { // recorte deitado da lombada, para a pessoa conferir
    const g = s.linhas.reduce((a, b) => (a.L > b.L ? a : b)), cy = (s.y0 + s.y1) / 2, L = (s.y1 - s.y0) * 1.08 + 20, A = Math.max(passo, s.A * 1.3), z = Math.min(1, 900 / L), s1 = g.uy < 0 ? -1 : 1, ux = g.ux * s1, uy = g.uy * s1, cx = s.x + (ux / uy) * (cy - g.y) - (ux / uy) * (s.linhas.reduce((q, l) => q + l.y * l.L, 0) / s.forca - g.y);
    c.width = L * z; c.height = A * z; const p = c.getContext('2d'); p.translate(c.width / 2, c.height / 2); p.scale(z, z); if (g.vira) p.rotate(Math.PI); p.rotate(Math.atan2(ux, uy)); p.drawImage(cG, -cy, -(W - cx)); s.img = c.toDataURL('image/jpeg', .72);
  }
  for (const s of S) { s.x /= k; s.A /= k; s.forca /= k; }
  return { S, W: w, faixa: [f0 + Math.min(...S.map((s) => s.y0)) / H * (f1 - f0), f0 + Math.max(...S.map((s) => s.y1)) / H * (f1 - f0)] };
}
const folga = (f) => { const a = f[1] - f[0]; return [Math.max(0, f[0] - a * .16), Math.min(1, f[1] + a * .16)]; };

function livroDe(g) {
  const ed = N.edicoes(g.cands) > 0, sug = g.cands.map((c) => ({ isbn: c.r.isbn, titulo: c.r.titulo, autor: c.r.autor, editora: c.r.editora })), l = { id: novoId(), st: g.st, txt: g.txt, img: g.melhor.s.img, sug, ed: g.st === 'ok' && ed, vao: !!g.vao };
  if (g.st !== 'sem' && sug[0]) Object.assign(l, sug[0]);
  if (g.st !== 'ok') { const t = N.limpar(g.txt); if (t.length >= 14) { let m = null; for (const x of memoria) { const p = N.parecido(t, x.t); if (p > .86 && Math.min(t.length, x.t.length) / Math.max(t.length, x.t.length) > .75 && (!m || p > m.p)) m = { p, x }; } if (m) Object.assign(l, m.x.l, { st: 'ok', ed: false }); } }
  return l;
}

export async function lerPrateleira(T, i, total) {
  const quadros = []; let faixa = null; const rot = `${T.nome}${total > 1 ? ` (${i + 1} de ${total})` : ''}`;
  for (const p of T.partes) {
    let v = null, bmp = null, K;
    try {
      if (p.it.video) { v = await abrirVideo(p.it.f); K = await escolherQuadros(v, p.t0, p.t1, (x) => andar(`${rot}: olhando o vídeo...`, x * .15)); } else { bmp = await createImageBitmap(p.it.f); K = [{ desloc: null }]; }
      const f = v || bmp, w = v ? v.videoWidth : bmp.width, hh = v ? v.videoHeight : bmp.height; if (bmp) faixa = null;
      for (let j = 0; j < K.length; j++) {
        if (parar) throw new Error('parado'); andar(`${rot}: lendo as lombadas, imagem ${j + 1} de ${K.length}`, .15 + .85 * j / K.length); if (v) await irPara(v, K[j].t);
        let q = await lerQuadro(f, w, hh, faixa && folga(faixa));
        if (!faixa && q.faixa && q.faixa[1] - q.faixa[0] < .62) q = await lerQuadro(f, w, hh, folga(q.faixa)); // aproxima da prateleira e lê de novo
        if (q.faixa) faixa = q.faixa; else faixa = null; quadros.push({ S: q.S, W: w, desloc: K[j].desloc });
      }
    } finally { if (v) fecharVideo(v); bmp?.close(); }
  }
  const { G, falhas } = N.emendar(quadros); return { id: novoId(), nome: T.nome, livros: G.map(livroDe), falhas: falhas.length };
}

$('#parar').onclick = () => { parar = true; andar('Parando...'); };
$('#ler').onclick = async () => {
  if (lendo) return; lendo = true; parar = false; aviso(); $('#ler').hidden = true; $('#andamento').hidden = false; let trava; try { trava = await navigator.wakeLock?.request('screen'); } catch { /* sem trava de tela */ }
  const T = trechos(); let feitos = 0; const vazias = [];
  try { andar('Preparando o leitor...'); await pedir({ tipo: 'abrir' }); for (const [i, t] of T.entries()) { const r = await lerPrateleira(t, i, T.length); if (r.livros.length) { prats = prats.filter((p) => p.nome !== r.nome); prats.push(r); await salvar(); telaRes(); } else vazias.push(t.nome); feitos++; } itens = []; $('#nome').value = N.proximo(T[T.length - 1].nome); guardar('nome', $('#nome').value); if (vazias.length) aviso(`Não consegui ler nenhuma lombada em: ${vazias.join(', ')}. Filme mais perto e mais devagar.`); else $('#res section:last-child')?.scrollIntoView({ behavior: 'smooth' }); }
  catch (e) { console.error(e); if (!parar) aviso('A leitura parou: ' + (e.message || e) + '. As prateleiras já lidas estão guardadas. Tente de novo.'); if (feitos) { const n = T[feitos]?.nome; const usados = new Set(T.slice(0, feitos).flatMap((t) => t.partes.map((p) => p.it))); if (!T[feitos].partes.some((p) => usados.has(p.it))) { itens = itens.filter((x) => !usados.has(x)); if (n) $('#nome').value = n; } } }
  lendo = false; trava?.release?.(); $('#andamento').hidden = true; telaItens();
};

// ---------- resultado ----------
const salvar = () => guardar('prateleiras', prats).catch(() => aviso('O aparelho está sem espaço para guardar o resultado. Baixe o Excel agora.'));
const NOMES = { ok: 'Reconhecido', certo: 'Conferido', conferir: 'Conferir', sem: 'Não identificado' };
function telaRes() {
  const c = $('#res'), abertas = new Set([...c.querySelectorAll('details[open]')].map((d) => d.dataset.id)); c.innerHTML = ''; $('#barra').hidden = !prats.length;
  for (const p of prats) {
    const n = p.livros.length, b = p.livros.filter((l) => l.st === 'ok' || l.st === 'certo').length;
    const s = el(`<section><div class="cab"><h2 style="margin:0">${h(p.nome)}</h2><button data-a="apagar">Apagar</button></div><p style="margin-top:6px">${n} ${n === 1 ? 'livro' : 'livros'}: ${b} ${b === 1 ? 'reconhecido' : 'reconhecidos'} e ${n - b} para conferir.</p>${p.falhas ? '<div class="av">A câmera andou rápido em algum ponto. Confira se não faltou ou repetiu livro.</div>' : ''}<details data-id="${p.id}"><summary>Ver a lista</summary><div class="ls"></div></details></section>`);
    const ls = $('.ls', s), dt = $('details', s); const enche = () => { if (ls.firstChild) return; p.livros.forEach((l, i) => { if (l.vao) { const d = el('<div class="av" style="padding:4px 6px 4px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px"><span>Espaço maior aqui. Falta um livro?</span><span class="lin" style="flex-wrap:nowrap"><button>Incluir</button><button>Não</button></span></div>'), [sim, nao] = d.querySelectorAll('button'); nao.onclick = () => { l.vao = false; salvar(); d.remove(); }; sim.onclick = () => { l.vao = false; const n = { id: novoId(), st: 'sem', txt: '', sug: [] }; p.livros.splice(p.livros.indexOf(l), 0, n); salvar(); telaRes(); editar(p, n); }; ls.append(d); } const r = el(`<button class="lv">${l.img ? `<img alt="Foto da lombada" loading="lazy" src="${l.img}">` : ''}<b>${i + 1}. ${h(l.titulo || 'Sem título')}</b><span class="tag ${l.st}">${l.ed ? 'Conferir edição' : NOMES[l.st]}</span><span class="m">${h([l.autor, l.editora].filter(Boolean).join(', '))}</span></button>`); r.onclick = () => editar(p, l); ls.append(r); }); };
    dt.ontoggle = () => { if (dt.open) enche(); }; if (abertas.has(String(p.id)) || prats.length === 1) { dt.open = true; enche(); }
    $('[data-a=apagar]', s).onclick = (e) => { const bt = e.target; if (bt.dataset.c) { prats = prats.filter((x) => x !== p); salvar(); telaRes(); } else { bt.dataset.c = 1; bt.textContent = 'Toque de novo para apagar'; setTimeout(() => { if (bt.isConnected) { delete bt.dataset.c; bt.textContent = 'Apagar'; } }, 3000); } }; c.append(s);
  }
}
function buscar(q) { const d = q.replace(/\D/g, ''); if (d.length >= 8 && d.length >= q.trim().length - 4) return cat.L.filter((r) => r.isbn.startsWith(d)).slice(0, 6); const t = N.limpar(q); if (t.length < 3) return []; const ini = cat.L.filter((r) => r.t.startsWith(t)).slice(0, 3), mid = N.procurar(cat, [q], 8).map((x) => x.r); return [...new Set([...ini, ...mid])].slice(0, 8); }
function editar(p, l) {
  const i = p.livros.indexOf(l);
  dlg.innerHTML = `<h2>${h(p.nome)}, livro ${i + 1}</h2>${l.img ? `<img class="g" alt="Foto da lombada" src="${l.img}">` : ''}${l.txt ? `<p class="m" style="margin-top:6px">Texto lido: ${h(l.txt)}</p>` : ''}<div id="sg"></div><p style="margin:14px 0 4px"><label for="bq">Procurar por título, autor ou código de barras</label></p><input type="search" id="bq" autocomplete="off"><div id="rs"></div><div class="lin" style="margin-top:16px"><button data-a="antes">Incluir livro antes</button><button data-a="depois">Incluir livro depois</button><button data-a="fora">Tirar da lista</button></div><button class="cheio" id="fc" style="margin-top:8px">Fechar</button>`;
  const usar = (r, digitado) => { Object.assign(l, { isbn: r.isbn || '', titulo: r.titulo, autor: r.autor || '', editora: r.editora || '', st: 'certo', ed: false }); if (!digitado && N.limpar(l.txt).length >= 14) { const t = N.limpar(l.txt); memoria = memoria.filter((x) => x.t !== t); memoria.push({ t, l: { isbn: l.isbn, titulo: l.titulo, autor: l.autor, editora: l.editora } }); if (memoria.length > 3000) memoria.shift(); guardar('memoria', memoria); } salvar(); dlg.close(); telaRes(); };
  const bot = (r, tx) => { const b = el(`<button class="sg"><b>${h(tx || r.titulo)}</b><span class="m">${h([r.autor, r.editora, r.isbn].filter(Boolean).join(', '))}</span></button>`); return b; };
  const sg = $('#sg', dlg); if (l.sug?.length) { sg.append(el('<p style="margin:10px 0 0">Qual é o livro?</p>')); for (const r of l.sug) { const b = bot(r); b.onclick = () => usar(r); sg.append(b); } }
  $('#bq', dlg).oninput = (e) => { const q = e.target.value, c = $('#rs', dlg); c.innerHTML = ''; for (const r of buscar(q)) { const b = bot(r); b.onclick = () => usar(r); c.append(b); } if (q.trim().length > 2) { const b = bot({ autor: 'Usar o que digitei, sem ISBN' }, q.trim()); b.onclick = () => usar({ titulo: q.trim() }, true); c.append(b); } };
  dlg.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { const a = b.dataset.a; dlg.close(); if (a === 'fora') p.livros.splice(i, 1); else { const n = { id: novoId(), st: 'sem', txt: '', sug: [] }; p.livros.splice(a === 'antes' ? i : i + 1, 0, n); salvar(); telaRes(); return editar(p, n); } salvar(); telaRes(); }; });
  $('#fc', dlg).onclick = () => dlg.close(); dlg.showModal(); dlg.scrollTop = 0;
}

export function montarExcel() {
  const cab = ['Prateleira', 'Posição', 'Título', 'Autor', 'Editora', 'Lombadas', 'ISBN', 'Resultado', 'Texto lido'], linhas = prats.flatMap((p) => N.linhasExcel(p.nome, p.livros));
  const res = [['Prateleira', 'Livros', 'Reconhecidos ou conferidos', 'Para conferir'], ...prats.map((p) => { const b = p.livros.filter((l) => l.st === 'ok' || l.st === 'certo').length; return [p.nome, p.livros.length, b, p.livros.length - b]; })];
  return gerarXlsx([{ nome: 'Livros', linhas: [cab, ...linhas], cor: (l) => (/^Não/.test(l[7]) ? 3 : /onferir/.test(l[7]) ? 2 : 0) }, { nome: 'Resumo', linhas: res }]);
}
$('#excel').onclick = async () => {
  const nome = `prateleiras-${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.xlsx`, tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', f = new File([montarExcel()], nome, { type: tipo });
  if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// ---------- começo ----------
(async () => {
  try { const c = await pegar('catalogo'); if (c) cat = N.montarCatalogo(c.p); telaCat(c?.d); prats = (await pegar('prateleiras')) || []; memoria = (await pegar('memoria')) || []; $('#nome').value = (await pegar('nome')) || ''; telaRes(); } catch { telaCat(); aviso('Este navegador não deixa guardar dados. Saia da janela anônima para usar o app.'); }
  const pg = $('main'); pg.inert = false; pg.removeAttribute('aria-busy');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; if (!crossOriginIsolated && !sessionStorage.recarregou && !itens.length && !lendo) { sessionStorage.recarregou = 1; location.reload(); } } catch { /* sem uso offline */ } }
})();
// página antiga reaberta da memória do navegador: recarrega para mostrar o que está guardado
addEventListener('pageshow', (e) => { if (e.persisted && !lendo) location.reload(); });
