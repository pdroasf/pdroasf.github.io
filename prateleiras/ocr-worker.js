// Leitura de texto no próprio aparelho: PP-OCRv6 (Apache 2.0) rodando em ONNX Runtime Web. Nada sai do celular.
import * as ort from './vendor/ort.wasm.min.mjs';

let det, rec, letras;
const base = new URL('./', import.meta.url);

async function baixar(nome, aoAndar) {
  const r = await fetch(new URL(nome, base)); if (!r.ok) throw new Error('Não consegui baixar ' + nome);
  const total = +r.headers.get('content-length') || 0; const partes = []; let lido = 0; const leitor = r.body.getReader();
  for (;;) { const { done, value } = await leitor.read(); if (done) break; partes.push(value); lido += value.length; aoAndar(lido, total); }
  const u = new Uint8Array(lido); let p = 0; for (const x of partes) { u.set(x, p); p += x.length; } return u;
}

async function abrir() {
  ort.env.wasm.wasmPaths = new URL('./vendor/', base).href;
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  const op = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  const av = (parte) => (lido, total) => postMessage({ tipo: 'baixando', parte, lido, total });
  letras = await (await fetch(new URL('modelos/letras.json', base))).json();
  const d = await baixar('modelos/det.onnx', av(1)), r = await baixar('modelos/rec.onnx', av(2));
  det = await ort.InferenceSession.create(d, op); rec = await ort.InferenceSession.create(r, op);
}

// ---------- achar onde há texto ----------
function entradaDet(im, maxLado) {
  const k = Math.min(1, maxLado / Math.max(im.width, im.height));
  const w = Math.max(32, Math.round(im.width * k / 32) * 32), h = Math.max(32, Math.round(im.height * k / 32) * 32);
  const t = new Float32Array(3 * w * h), sx = im.width / w, sy = im.height / h, d = im.data, W = im.width, H = im.height;
  for (let y = 0; y < h; y++) {
    const fy = Math.min(H - 1, Math.max(0, (y + .5) * sy - .5)), y0 = fy | 0, y1 = Math.min(H - 1, y0 + 1), b = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = Math.min(W - 1, Math.max(0, (x + .5) * sx - .5)), x0 = fx | 0, x1 = Math.min(W - 1, x0 + 1), a = fx - x0;
      const p = (y0 * W + x0) * 4, q = (y0 * W + x1) * 4, r = (y1 * W + x0) * 4, s = (y1 * W + x1) * 4;
      for (let c = 0; c < 3; c++) {
        const o = 2 - c; // a rede usa BGR
        const v = (d[p + o] * (1 - a) + d[q + o] * a) * (1 - b) + (d[r + o] * (1 - a) + d[s + o] * a) * b;
        t[c * w * h + y * w + x] = v / 127.5 - 1;
      }
    }
  }
  return { t, w, h, sx, sy };
}

const cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function casco(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const f = (l) => { const r = []; for (const q of l) { while (r.length > 1 && cruz(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
  return p.length < 3 ? p : f(p).concat(f(p.slice().reverse()));
}
function menorRetangulo(p) { // devolve centro, eixo do comprimento, comprimento e altura
  let m = null;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length]; let ux = b[0] - a[0], uy = b[1] - a[1]; const n = Math.hypot(ux, uy); if (!n) continue; ux /= n; uy /= n;
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const q of p) { const s = q[0] * ux + q[1] * uy, t = -q[0] * uy + q[1] * ux; if (s < a0) a0 = s; if (s > a1) a1 = s; if (t < b0) b0 = t; if (t > b1) b1 = t; }
    const ar = (a1 - a0) * (b1 - b0); if (!m || ar < m.ar) m = { ar, ux, uy, a0, a1, b0, b1 };
  }
  if (!m) return null;
  let { ux, uy } = m, s = (m.a0 + m.a1) / 2, t = (m.b0 + m.b1) / 2, L = m.a1 - m.a0, A = m.b1 - m.b0;
  const cx = s * ux - t * uy, cy = s * uy + t * ux; if (A > L) { [L, A] = [A, L]; [ux, uy] = [-uy, ux]; } if (ux < 0) { ux = -ux; uy = -uy; }
  return { cx, cy, ux, uy, L, A };
}

function caixas(prob, w, h) {
  const visto = new Uint8Array(w * h), fila = new Int32Array(w * h), out = [];
  for (let i = 0; i < w * h; i++) {
    if (visto[i] || prob[i] <= .3) continue;
    let ini = 0, fim = 0, soma = 0; fila[fim++] = i; visto[i] = 1; const min = new Map(), max = new Map();
    while (ini < fim) {
      const p = fila[ini++], x = p % w, y = (p / w) | 0; soma += prob[p];
      if (!(min.get(y) <= x)) min.set(y, x); if (!(max.get(y) >= x)) max.set(y, x);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = Y * w + X; if (!visto[q] && prob[q] > .3) { visto[q] = 1; fila[fim++] = q; }
      }
    }
    if (fim < 12 || soma / fim < .5) continue;
    const pts = []; for (const [y, x] of min) { pts.push([x, y], [max.get(y) + 1, y], [x, y + 1], [max.get(y) + 1, y + 1]); }
    const r = menorRetangulo(casco(pts)); if (!r || r.A < 2) continue;
    const d = r.L * r.A * 1.6 / (2 * (r.L + r.A)); r.L += 2 * d; r.A += 2 * d; out.push(r);
  }
  return out;
}

// ---------- ler cada linha ----------
function recorte(im, r, vira) {
  const h = 48, w = Math.max(48, Math.min(2400, Math.ceil(h * r.L / r.A))), W = Math.ceil(w / 32) * 32 + 32, t = new Float32Array(3 * h * W);
  const d = im.data, iw = im.width, ih = im.height, s = vira ? -1 : 1, ux = r.ux * s, uy = r.uy * s;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = ((x + .5) / w - .5) * r.L, b = ((y + .5) / h - .5) * r.A; const fx = r.cx + a * ux - b * uy - .5, fy = r.cy + a * uy + b * ux - .5;
    const x0 = Math.max(0, Math.min(iw - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(ih - 2, Math.floor(fy))), A = Math.max(0, Math.min(1, fx - x0)), B = Math.max(0, Math.min(1, fy - y0));
    const p = (y0 * iw + x0) * 4, q = p + iw * 4;
    for (let c = 0; c < 3; c++) { const o = 2 - c; t[(c * h + y) * W + x] = ((d[p + o] * (1 - A) + d[p + 4 + o] * A) * (1 - B) + (d[q + o] * (1 - A) + d[q + 4 + o] * A) * B) / 127.5 - 1; }
  }
  return new ort.Tensor('float32', t, [1, 3, h, W]);
}
async function lerLinha(im, r, vira) {
  const x = recorte(im, r, vira), o = await rec.run({ [rec.inputNames[0]]: x }), s = o[rec.outputNames[0]], [, T, C] = s.dims, d = s.data; let txt = '', soma = 0, n = 0, ult = 0;
  for (let t = 0; t < T; t++) {
    let m = 0, v = d[t * C]; const b = t * C; for (let j = 0; j < letras.idx.length; j++) { const z = d[b + letras.idx[j]]; if (z > v) { v = z; m = j + 1; } }
    if (m && m !== ult) { txt += letras.chr[m - 1]; soma += v; n++; } ult = m;
  }
  s.dispose?.(); x.dispose?.(); return { txt: txt.trim(), conf: n ? soma / n : 0 };
}

/** im = quadro já girado 90° para a esquerda (as lombadas ficam deitadas). Devolve as linhas nas coordenadas da foto em pé. */
async function ler(im, maxLado) {
  const e = entradaDet(im, maxLado), o = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', e.t, [1, 3, e.h, e.w]) }), s = o[det.outputNames[0]];
  const cs = caixas(s.data, e.w, e.h); s.dispose?.(); const linhas = [];
  for (const c of cs) {
    const r = { ...c, cx: c.cx * e.sx, cy: c.cy * e.sy, L: c.L * e.sx, A: c.A * e.sy };
    if (r.A < 6 || r.L < 1.4 * r.A) continue;
    let a = await lerLinha(im, r, false), vira = false;
    if (a.conf < .86) { const b = await lerLinha(im, r, true); if (b.conf > a.conf + .03) { a = b; vira = true; } }
    if (a.conf < .35 || !a.txt) continue;
    linhas.push({ x: im.height - r.cy, y: r.cx, ux: -r.uy, uy: r.ux, L: r.L, A: r.A, txt: a.txt, conf: +a.conf.toFixed(3), vira });
  }
  return linhas;
}

let pronto;
onmessage = async ({ data: m }) => {
  try {
    if (m.tipo === 'abrir') { pronto ??= abrir(); await pronto; postMessage({ tipo: 'pronto', id: m.id }); }
    if (m.tipo === 'ler') { pronto ??= abrir(); await pronto; const t = performance.now(); const linhas = await ler(m.im, m.maxLado || 1600); postMessage({ tipo: 'lido', id: m.id, linhas, ms: performance.now() - t }); }
  } catch (e) { pronto = det && rec ? pronto : undefined; postMessage({ tipo: 'erro', id: m.id, erro: String(e?.message || e) }); }
};
