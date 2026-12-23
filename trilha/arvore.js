/* A subida: telas, campo de ondas, árvore em três dimensões e recompensas */
const OR = [];
F.forEach(([f, l], i) => l.forEach((a, j) => OR.push({ id: a[0], d: a[1], t: a[2], sec: a[3], nv: i, n: j + 1, f, tot: l.length })));
const CAP = {};
L.forEach((b) => b[2].forEach((c, ci) => { if (c[2]) CAP[c[2]] = b[0] + ci; }));
Object.keys(EX).forEach((k) => { CAP[k] = EX[k][0] + EX[k][1]; });
const achaCap = (k) => { const b = L.find((x) => x[0] === k.slice(0, 2)); return [b, b[2][+k.slice(2)]]; };
const EST = [[0, 'Despertar', 'Os primeiros passos: começar a questionar a realidade.'], [8, 'Percepção', 'Os conceitos começam a fazer sentido e ganham nome.'], [20, 'Compreensão', 'As ideias se conectam entre aulas e livros.'], [35, 'Integração', 'O conhecimento começa a virar prática no dia a dia.'], [50, 'Ressonância', 'Os temas se reforçam uns aos outros com naturalidade.'], [68, 'Unidade', 'Visão de conjunto: o caminho inteiro faz sentido.'], [85, 'Plenitude', 'O caminho percorrido por inteiro, revisado e vivido.']];
const hm = (s) => { const p = s.split(':').map(Number); return p.length === 3 ? p[0] + 'h' + String(p[1]).padStart(2, '0') : p[0] + ' min'; };
const XS = [50, 112, 228, 290, 228, 112];
/* a árvore em três dimensões: o olhar fica embaixo, voltado para o alto, e gira em volta do tronco enquanto sobe */
const NC = [0, 13, 27, 40, 53, 67, 80], centroDe = (j) => NC.reduce((r, n, i) => j >= n ? i : r, 0);
const VAOG = 150, VAOC = 250, W0 = 120, WG = OR.map((a, j) => W0 + j * VAOG + (centroDe(j) + 1) * VAOC), WC = NC.map((n, i) => W0 + (n - 0.5) * VAOG + (i + 0.5) * VAOC), WMAX = WC[6] + 60, ALT = Math.round(WMAX * 0.72 + 700);
const wLuz = (n) => n >= 80 ? WC[6] : WG[n], PET = [4, 6, 10, 12, 16, 8, 20], TAU = Math.PI * 2, GIRO = 0.36, DEGRAU = 116;
/* cada aula é uma peça: o pino de uma entra no encaixe da seguinte, do outro lado do tronco. Medidas a partir da base da peça. */
/* número de cada aula no curso Caminho das Palestras 1 */
const CURSO = (j) => !j ? 1938 : j < 12 ? 1946 + j : j === 12 ? 2732 : 1945 + j;
const PINO = 152, ENC = PINO - DEGRAU, OLHO = (H) => H < 720 ? 0.68 : 0.63, fimBloco = (j) => j >= 79 || centroDe(j + 1) !== centroDe(j), iniBloco = (j) => !j || centroDe(j - 1) !== centroDe(j);
const medida = (W) => { const w = Math.min(156, (W - 58) / 2), v = Math.max(10, Math.min(20, W - 2 * w - 52)); return { w, v, s: Math.max(4, Math.min(12, W / 2 - 18 - w - v / 2)) }; };
/* contorno da peça, desenhado para o lado esquerdo e espelhado para o direito */
const peca = (w, h, v, esq, pino, enc) => {
  const R = 16, X = (x) => (esq ? x : w - x).toFixed(1), a = (r, x, y, f) => 'A' + r + ' ' + r + ' 0 ' + (f > 1 ? 1 : 0) + ' ' + ((f % 2 === 1) === esq ? 1 : 0) + ' ' + X(x) + ' ' + y.toFixed(1), l = (x, y) => 'L' + X(x) + ' ' + y.toFixed(1), yp = h - PINO, ye = h - ENC;
  return 'M' + X(R) + ' 0' + l(w - R, 0) + a(R, w, R, 1) + (pino ? l(w, yp - 5) + l(w + v - 1, yp - 5) + a(8, w + v - 1, yp + 5, 3) + l(w, yp + 5) : '') + (enc ? l(w, ye - 7) + l(w - 1, ye - 7) + a(10, w - 1, ye + 7, 2) + l(w, ye + 7) : '') + l(w, h - R) + a(R, w - R, h, 1) + l(R, h) + a(R, 0, h - R, 1) + l(0, R) + a(R, R, 0, 1) + 'Z';
};
const corW = (w) => { const n = WG.findIndex((g) => g > w); return COR80[n < 0 ? 79 : n]; };
const PO = Array.from({ length: 110 }, (z, i) => { const f = (k) => { const v = Math.sin((i + 1) * k) * 43758.5; return v - Math.floor(v); }; return { a: f(12.9) * TAU, r: 50 + f(78.2) * 330, y: f(37.7) * 1500, v: 14 + f(5.3) * 40, s: 0.6 + f(91.1) * 1.3 }; });
class Subida {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.t = 0; this.cam = null; this.vel = 0; this.yaw = 0; this.osc = 0; this.gy = 0; this.rastro = []; this.flash = 0; this.salto = 0; this.volta = 0; this.gate = 0; this.trac = TEMA.map(([n]) => new Path2D(SIMB[n])); }
  /* ponto do mundo (raio, ângulo, altura) para a tela */
  p(r, a, y) {
    const x = r * Math.cos(a), z = r * Math.sin(a), dy = y - this.cam, d = 540 + z * 0.743 + dy * 0.669; if (d < 70) return null;
    const s = this.f / d; return [this.cx + x * s, this.cy - (dy * 0.743 - z * 0.669) * s, s];
  }
  ang(y) { return (y - this.cam) / VAOG * GIRO + this.yaw + this.osc + this.volta; }
  linha(ps) { const g = this.g; let m = false; for (const q of ps) { if (!q) { m = false; continue; } if (m) g.lineTo(q[0], q[1]); else { g.moveTo(q[0], q[1]); m = true; } } }
  traco(ps, cor, l, al) { const g = this.g; g.beginPath(); this.linha(ps); g.strokeStyle = cor; g.lineWidth = l; g.globalAlpha = al; g.stroke(); }
  anel(y, r, n, amp, fase, cor, l, al) { const q = [], N = Math.max(84, n * 9), a0 = this.ang(y) + fase; for (let i = 0; i <= N; i++) { const a = i / N * TAU; q.push(this.p(r * (1 + amp * Math.cos(n * a)), a + a0, y)); } this.traco(q, cor, l, al); }
  folha(r, a, y, da, cor, on, al, k) {
    const g = this.g, r1 = r + 26 * k, b = this.p(r, a, y), t = this.p(r1 + 6 * k, a + da * 0.12, y + 24 * k), e = this.p(r1 - 12 * k, a + da * 0.12 - 0.1, y + 16 * k), h = this.p(r1 - 6 * k, a + da * 0.12 + 0.13, y + 6 * k); if (!b || !t || !e || !h) return;
    g.beginPath(); g.moveTo(b[0], b[1]); g.quadraticCurveTo(e[0], e[1], t[0], t[1]); g.quadraticCurveTo(h[0], h[1], b[0], b[1]);
    if (on) { g.fillStyle = cor; g.globalAlpha = al * 0.55; g.fill(); } g.strokeStyle = on ? cor : '#ffffff'; g.lineWidth = 1.2 * b[2]; g.globalAlpha = on ? al : al * 0.4; g.stroke();
  }
  /* o símbolo da palestra na ponta do galho, sempre de frente para quem olha */
  simbolo(p, j, cor, on, at, al) {
    if (!p) return; const g = this.g, k = 0.92 * p[2] / this.k * (at ? 1.12 + 0.05 * Math.sin(this.t * 2.2) : 1), d = this.trac[j]; if (!d) return;
    g.save(); g.translate(p[0], p[1]); g.scale(k, k); g.translate(-24, -24);
    g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(24, 24, 32, 0, TAU); g.fillStyle = '#08080d'; g.globalAlpha = al * 0.88; g.fill(); g.strokeStyle = on || at ? cor : '#ffffff'; g.lineWidth = 1.2; g.globalAlpha = al * (on || at ? 0.8 : 0.3); g.stroke(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = on || at ? cor : '#e8e4f0'; g.lineWidth = 1.9; g.globalAlpha = al * (on || at ? 1 : 0.6); g.stroke(d); g.restore();
  }
  desenha(dt, o) {
    const c = this.cv, g = this.g, W = c.clientWidth, H = c.clientHeight; if (!W || !H) return false;
    if (dt) { this.md = (this.md || 0.016) * 0.95 + dt * 0.05; if (this.md > 0.026 && !this.leve) this.leve = true; } const q = Math.min(window.devicePixelRatio || 1, this.leve ? 1.25 : 2); if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    this.t += dt; this.osc = o.calmo ? 0 : 0.045 * Math.sin(this.t * 0.42); const ant = this.cam === null ? o.alvo : this.cam;
    this.cam = this.cam === null || !dt ? o.alvo : ant + (o.alvo - ant) * (1 - Math.exp(-dt * 9)); if (dt) this.vel += ((this.cam - ant) / dt - this.vel) * Math.min(1, dt * 8);
    const vn = Math.min(1, Math.abs(this.vel) / 1500), k = Math.max(0.72, Math.min(1.12, H / 780, Math.max(0.8, W / 410))); this.vn = vn; this.salto *= Math.exp(-dt * 1.25); this.volta = TAU * (1 - Math.pow(1 - this.salto, 2)) * -1; this.f = 540 * k * (1 - 0.2 * vn) * (1 - 0.3 * Math.sin(Math.PI * Math.min(1, this.salto))); this.cx = W / 2; this.cy = H * (OLHO(H) + (o.calmo ? 0 : 0.008 * Math.sin(this.t * 0.6))); this.k = k; this.flash *= Math.exp(-dt * 3);
    for (let i = 0; i < 7; i++) if ((ant - WC[i]) * (this.cam - WC[i]) < 0) { this.flash = 1; this.gate = i; if (!o.calmo) this.salto = 1; if (o.cruza) o.cruza(i); }
    g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    /* o cenário acompanha os centros já concluídos e muda aos poucos */
    this.fase = this.fase === undefined || o.calmo ? o.fase : this.fase + Math.max(-dt * 1.6, Math.min(dt * Math.max(0.4, (o.fase - this.fase) * 0.8), o.fase - this.fase)); Cenario.pinta(g, W, H, this.t, this.fase, this.cam, this.leve);
    const cam = this.cam, neb = (y) => Math.max(0, Math.min(1, (y - cam + 420) / 200)) * Math.exp(-Math.max(0, y - cam) / 900);
    /* a luz do alto */
    const to = this.p(0, 0, WC[6] + 260), pr = cam / WMAX, per = Math.max(0, 1 - (WMAX - cam) / 1500);
    if (to) { to[1] = Math.max(H * 0.17, to[1]); const R = (90 + 120 * pr + 330 * per) * k * (1 + 0.04 * Math.sin(this.t * 1.7)), gr = g.createRadialGradient(to[0], to[1], 0, to[0], to[1], R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.12, '#f3e6ff'); gr.addColorStop(0.4, 'rgba(190,150,255,.28)'); gr.addColorStop(1, 'rgba(120,90,255,0)'); g.fillStyle = gr; g.globalAlpha = 0.22 + 0.12 * pr - 0.14 * per; g.fillRect(to[0] - R, to[1] - R, R * 2, R * 2);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + this.t * 0.03, l = R * (0.55 + 0.35 * Math.sin(i * 2.4 + this.t * 0.8)); this.traco([[to[0] + Math.cos(a) * R * 0.2, to[1] + Math.sin(a) * R * 0.2], [to[0] + Math.cos(a) * l, to[1] + Math.sin(a) * l]], '#e6d4ff', 1, 0.05 + 0.12 * per); } }
    /* anéis de frequência por onde se passa */
    for (let i = Math.max(0, Math.ceil((cam - 720) / 300)); i * 300 < Math.min(cam + 1500, WC[6]); i++) { const y = i * 300 + 300 - (this.t * 16) % 300, n = PET[centroDe(Math.max(0, WG.findIndex((w) => w > y)))]; this.anel(y, 285, n, 0.055, this.t * (i % 2 ? 0.12 : -0.12), corW(y), 1, neb(y) * (y < o.luz ? 0.11 : 0.06)); }
    /* centros: discos de onda que o olhar atravessa */
    WC.forEach((y, i) => { const e = neb(y); if (e < 0.02 || y > cam + 2600) return; const on = y <= o.luz + 1, cor = on ? COR7[i] : '#ffffff', al = e * (on ? 0.36 : 0.16), n = PET[i];
      [[58, 0.24], [110, 0.18], [172, 0.1]].forEach(([r, am], z) => { const m = r * (1 + 0.03 * Math.sin(this.t * 1.6 - z)); this.anel(y, m, n, am, this.t * (z % 2 ? 0.1 : -0.08) + z * Math.PI / n, cor, on ? 1.3 : 1, al * (1 - z * 0.2)); }); });
    /* portais: em volta de cada centro, um túnel de arcos que se abre quando o olhar chega e gira em sentidos opostos */
    WC.forEach((y, i) => { const d = y - cam; if (d < -330 || d > 1500) return; const on = y <= o.luz + 1, cor = on ? COR7[i] : '#ffffff', n = PET[i], ab = Math.max(0, 1 - Math.abs(d) / 1300);
      for (let z = -4; z <= 4; z += 4) { const yy = y + z * 34, e = neb(yy) * ab, b = 1 - Math.abs(z) / 6; if (e < 0.02) continue; const R = 238 + 34 * Math.cos(z * 0.6 + this.t * 0.8), gi = this.t * (z ? 0.1 : -0.1) + z * 0.16; this.anel(yy, R, n, 0.09, gi, cor, 1 + b * 0.6, e * b * (on ? 0.4 : 0.14)); }
      const c0 = this.p(0, 0, y); if (c0 && d > 0) { const R = 250 * c0[2], pe = Math.max(0, 1 - d / 900), gr = g.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], R); gr.addColorStop(0, on ? cor : '#a9a6b4'); gr.addColorStop(0.55, (on ? cor : '#a9a6b4') + '33'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = pe * (on ? 0.07 : 0.05); g.fillRect(c0[0] - R, c0[1] - R, R * 2, R * 2); } });
    /* raízes */
    if (cam < 900) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, ps = []; for (let u = 0; u <= 10; u++) { const v = u / 10; ps.push(this.p(12 + 260 * v * v + 20 * v, a + 0.5 * Math.sin(v * 3 + i), 30 - 150 * v - 30 * Math.sin(v * 5 + i))); } this.traco(ps, COR7[0], 1.4, 0.42); }
    /* tronco em tripla hélice, com a energia subindo */
    for (let i = Math.max(0, Math.floor((cam - 450) / 75)); i * 75 < Math.min(cam + 2400, WC[6]); i++) {
      const y0 = i * 75, y1 = Math.min(y0 + 75, WC[6]), e = Math.exp(-Math.max(0, y0 - cam) / 1100), cor = corW(y0 + 1);
      [0, 1, 2].forEach((h) => { const ac = [], ap = []; for (let u = 0; u <= 6; u++) { const y = y0 + (y1 - y0) * u / 6, r = 20 - 9 * y / WMAX, q2 = this.p(r, y * 0.021 + h * TAU / 3 + this.ang(y) + this.t * 0.25, y); if (y <= o.luz) ac.push(q2); else { if (!ap.length && ac.length) ap.push(ac[ac.length - 1]); ap.push(q2); } }
        if (ac.length > 1) { const s = (ac[0] || [0, 0, 1])[2]; this.traco(ac, cor, 8 * s, 0.06 * e); this.traco(ac, cor, 1.8 * s, 0.72 * e); } if (ap.length > 1) this.traco(ap, '#ffffff', 1.2, 0.26 * e); });
    }
    for (let h = 0; h < 2; h++) { const y = (this.t * 260 + h * 1260) % 2520 + Math.max(0, cam - 500); if (y > o.luz || o.calmo) continue; const ps = []; for (let u = 0; u < 9; u++) { const w = y - u * 11; ps.push(this.p(20 - 9 * w / WMAX, w * 0.021 + (h % 3) * TAU / 3 + this.ang(w) + this.t * 0.25, w)); } const s = ps[0] ? ps[0][2] : 1; this.traco(ps, '#ffffff', 2 * s, 0.45 * Math.exp(-Math.max(0, y - cam) / 900)); }
    /* o caminho que falta: passos de luz subindo pelo tronco até o alto */
    if (!o.calmo) for (let h = 0; h < 4; h++) { const y = cam + ((this.t * 130 + h * 560) % 2240); if (y < o.luz + 40 || y > WC[6]) continue; const A = this.p(0, 0, y), B = this.p(0, 0, y + 46); if (A && B) { const e = Math.min(1, (y - o.luz) / 200) * Math.exp(-(y - cam) / 1500); this.traco([A, B], o.cor, 7 * A[2], 0.12 * e); this.traco([A, B], '#ffffff', 2 * A[2], 0.6 * e); } }
    /* galhos: cada um nasce girado em relação ao de baixo */
    this.pontas = {}; const pend = [];
    for (let j = 0; j < 80; j++) {
      const y = WG[j]; if (y < cam - 380 || y > cam + 2300) continue;
      const e = neb(y), on = o.acesa(j), cor = COR80[j], a = this.ang(y) + (j % 2 ? 0 : Math.PI), bal = Math.sin(this.t * 0.9 + j) * 1.2, cres = j === o.novo ? Math.min(1, o.cres) : 1, pt = (u) => this.p(10 + 150 * u, a + 0.16 * Math.sin(u * 3) * (j % 3 - 1), y + 30 * u * u + 12 * Math.sin(u * 4) + bal * u);
      const base = [], br = []; for (let u = 0; u <= 10; u++) { base.push(pt(u / 10)); br.push(pt(u / 10 * cres)); } const s = base[0] ? base[0][2] : 1;
      if (!on || cres < 1) this.traco(base, '#ffffff', j === o.at ? 1.8 * s : 1.1 * s, e * (j === o.at ? 0.8 : 0.2)); if (on) this.traco(br, cor, 2 * s, 0.75 * e);
      [[0.55, 1]].forEach(([u, d]) => { const vis = on && cres > u; if (!vis) return; const r = 10 + 150 * u, yy = y + 30 * u * u + 12 * Math.sin(u * 4) + bal * u, a1 = a + 0.16 * Math.sin(u * 3) * (j % 3 - 1), ps = [0, 0.5, 1].map((v) => this.p(r + 26 * v, a1 + d * 0.42 * v, yy + 14 * v * v)); this.traco(ps, vis ? cor : '#ffffff', 1.3 * s, e * 0.5); this.folha(r + 26, a1 + d * 0.42, yy + 14, d, cor, on && cres === 1, e * 0.6, 1); });
      this.pontas[j] = pt(1); pend.push([this.pontas[j], j, TOM[TEMA[j][0]] || cor, on && cres === 1, j === o.at, e]);
    }
    pend.reverse().forEach((x) => { const v = Math.min(1, 3.4 - (WG[x[1]] - cam) / VAOG); if (v > 0) { x[5] *= v; this.simbolo(...x); } });
    /* centelhas: ficam para trás quando se sobe */
    PO.forEach((p, i) => { if (i % 4) return; const y = cam - 420 + (((p.y - this.t * p.v * 1.7 - cam) % 1500) + 1500) % 1500, a = p.a + this.ang(y), A = this.p(p.r, a, y), B = this.p(p.r, a, y - 2 - this.vel * 0.045); if (A && B) this.traco([A, B], corW(Math.max(0, y)), p.s * A[2] * 1.3, 0.4 * neb(y)); });
    /* rastro da bola de luz */
    const ra = this.rastro; for (let i = 1; i < ra.length; i++) { const A = this.p(...ra[i - 1]), B = this.p(...ra[i]); if (A && B) { this.traco([A, B], o.cor, 16 * i / ra.length, 0.14 * i / ra.length); this.traco([A, B], '#ffffff', 4 * i / ra.length, 0.6 * i / ra.length); } }
    { const q3 = this.p(...o.bola); if (q3 && o.luz < WMAX - 100) Cenario.chama(g, q3[0], q3[1], Math.max(0.35, Math.min(1.25, q3[2] / this.k)), o.calmo ? 1 : this.t, o.dias, o.hoje, o.cor); }
    /* a travessia: raios que passam pelo olhar e ondas que se abrem, na forma do centro atravessado */
    if (this.salto > 0.03) { const v = 1 - this.salto, cor = COR7[this.gate], n = PET[this.gate], x0 = W / 2, y0 = H * 0.42, D = Math.hypot(W, H) * 0.62;
      for (let i = 0; i < 20; i++) { const q3 = PO[i], a = q3.a + v * 0.5, u = (q3.s * 0.7 + v * (1.1 + q3.v / 40)) % 1.25, d0 = D * u * u, d1 = D * Math.pow(u + 0.05 + 0.16 * this.salto, 2); this.traco([[x0 + Math.cos(a) * d0, y0 + Math.sin(a) * d0], [x0 + Math.cos(a) * d1, y0 + Math.sin(a) * d1]], i % 3 ? cor : '#ffffff', 0.8 + 2.4 * u, this.salto * Math.min(1, u * 1.6) * 0.35); }
      for (let z = 0; z < 2; z++) { const u = v * 1.5 - z * 0.16; if (u <= 0 || u > 1.2) continue; const q3 = [], N = n * 10; for (let i = 0; i <= N; i++) { const a = i / N * TAU + v * (z % 2 ? 1.2 : -1.2), R = D * u * (1 + 0.1 * Math.cos(n * (i / N * TAU))); q3.push([x0 + Math.cos(a) * R, y0 + Math.sin(a) * R]); } this.traco(q3, z ? cor : '#ffffff', 2.5 * (1.2 - u), this.salto * (1.2 - u) * 0.5); } }
    if (this.flash > 0.02) { const R = H * 0.55 * (1.35 - this.flash * 0.6), gr = g.createRadialGradient(W / 2, this.cy, 0, W / 2, this.cy, R); gr.addColorStop(0, corW(cam)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = this.flash * 0.1; g.fillRect(0, 0, W, H); }
    /* altura: uma linha fina à direita, da raiz à luz */
    const x = W - 12, a0 = 130, a1 = H - 130, hy = (w) => a1 - (a1 - a0) * w / WMAX; this.traco([[x, a0], [x, a1]], '#ffffff', 1, 0.2); this.traco([[x, hy(Math.min(o.luz, WMAX))], [x, a1]], o.cor, 2, 0.9); WC.forEach((w, i) => { g.beginPath(); g.arc(x, hy(w), 2.6, 0, TAU); g.fillStyle = w <= o.luz + 1 ? COR7[i] : '#77747f'; g.globalAlpha = 1; g.fill(); }); g.beginPath(); g.arc(x, hy(cam), 5, 0, TAU); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.globalAlpha = 1; g.stroke();
    return true;
  }
}
const IC = { quiz: 'M12 21A9 9 0 1 0 12 3A9 9 0 1 0 12 21M9.300 9.600C9.300 6.500 14.700 6.500 14.700 9.700C14.700 11.800 12 11.900 12 14M12 16.900V17', carta: 'M10 3H18.500A1.500 1.500 0 0 1 20 4.500V18.500A1.500 1.500 0 0 1 18.500 20H10A1.500 1.500 0 0 1 8.500 18.500V4.500A1.500 1.500 0 0 1 10 3ZM14.250 7L15.300 10.450L18 11.500L15.300 12.550L14.250 16L13.200 12.550L10.500 11.500L13.200 10.450ZM8.500 5.700L5.100 6.600A1.500 1.500 0 0 0 4 8.450L7.100 20A1.500 1.500 0 0 0 8.950 21L12.500 20', mapa: 'M12 5C11 3 8 3 7.500 5.200C5 5 4 7.500 5.200 9.200C3 10.300 3.200 13.500 5.300 14.300C4.800 17 7 18.800 9 18.200C9.800 20.200 12 20 12 18.500M12 5C13 3 16 3 16.500 5.200C19 5 20 7.500 18.800 9.200C21 10.300 20.800 13.500 18.700 14.300C19.200 17 17 18.800 15 18.200C14.200 20.200 12 20 12 18.500V5M9 9.300C9 10.800 7.800 11.500 6.800 11.300M15 9.300C15 10.800 16.200 11.500 17.200 11.300M9.300 15.200C8.500 14.600 8.400 13.800 8.700 13M14.700 15.200C15.500 14.600 15.600 13.800 15.300 13' };
const conta = (o) => Object.keys(o).filter((k) => o[k]).length;
const estr = (s, id) => [!!s.feita[id], !!s.conf[id]];
const subiu = (s) => { const i = OR.findIndex((a) => !s.feita[a.id]); return i < 0 ? 80 : i; }, centrosDe = (s) => NC.filter((n) => n && subiu(s) >= n).length;
/* o sinal de subir é para quem está nos primeiros galhos */
const guiar = (s) => Loja.ensinaSubir() && subiu(s) < 3;
const xpDe = (s) => conta(s.feita) * 30 + conta(s.conf) * 20 + conta(s.res) * 50 + centrosDe(s) * 100 + Object.keys(s.ind).reduce((t, k) => t + (s.ind[k] ? k[0] === 'f' ? 30 : 100 : 0), 0) + s.outros * 100 + s.revs * 10;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R,C;uniform float T,S,X,D,P,F;uniform vec4 A,B;uniform vec3 K;out vec4 o;
float campo(vec2 p,vec4 q){float n=q.x,f=0.;for(int i=0;i<12;i++){if(float(i)>=n)break;float a=6.2831853*float(i)/n+q.w;f+=cos(dot(p,vec2(cos(a),sin(a)))*q.y+T*.35);}
f/=sqrt(n);return f+q.z*cos(length(p)*q.y*.62-T*.5);}
void main(){vec2 p=(gl_FragCoord.xy-C)/S;float r=length(p),a=T*.03,ch=1.-smoothstep(.5,.92,-p.y);p=mat2(cos(a),-sin(a),sin(a),cos(a))*p*(1.-P*.05);
float f=mix(campo(p,A),campo(p,B),X),w=fwidth(f)+1e-4,h=sin(f*4.2),wh=fwidth(h)+1e-4,l=exp(-abs(f)/w*.8)+.5*exp(-abs(h)/wh*.95),g=.05/(abs(f)+.05)*.7+pow(max(0.,abs(f)-1.1),2.)*.28;
float env=exp(-pow(r/1.02,5.)),furo=smoothstep(.2,.52,r),aro=exp(-abs(r-1.06)/.004)*.5;
vec3 c=K,ir=.5+.5*cos(vec3(0.,2.1,4.2)+r*4.2+f*1.1-T*.25);c=mix(c,c*.45+ir*.8,.45);
vec3 z=(c*(g*.42+l*.55)+vec3(1.)*l*l*.32)*env*mix(.1,1.,furo)*(1.+P*.9)+K*aro*(.6+P)+K*exp(-r*2.1)*.13;
z*=D*1.12*mix(1.,mix(.04,1.,ch),F);z+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;o=vec4(z,1.);}`;
/* padrão de cada centro: ordem de simetria, densidade, onda circular, giro */
const PAD = [[8, 24, 0.9, 0], [6, 23, 1.7, 0.5236], [10, 20, 1.2, 0], [12, 19, 0.3, 0], [8, 20, 0.4, 0], [4, 15, 2.2, 0], [12, 27, 1.1, 0]];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
class Campo {
  constructor(cv, parado) {
    this.cv = cv; this.parado = parado; this.a = 0; this.b = 0; this.x = 1; this.t = 8; this.p = 0;
    this.v = { y: 0.4, s: 0.5, d: 1 }; this.alvo = { y: 0.4, s: 0.5, d: 1 }; this.k = rgb('#ffffff'); this.ka = this.k;
    const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: !!parado }); if (!g) return;
    const pr = g.createProgram(); [[g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'], [g.FRAGMENT_SHADER, FRAG]].forEach(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(h)); g.attachShader(pr, h); });
    g.linkProgram(pr); g.useProgram(pr); this.u = {}; 'R C T S X D P F A B K'.split(' ').forEach((n) => { this.u[n] = g.getUniformLocation(pr, n); });
    this.calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.passo = (n) => { this.id = 0; const dt = Math.min(0.05, (n - (this.n || n)) / 1000); this.n = n; this.anda(dt); if (!this.parado && !this.calmo) this.id = requestAnimationFrame(this.passo); };
  }
  vai(i, cor, alvo) {
    if (!this.g) return;
    if (i !== this.b) { this.a = this.x > 0.5 ? this.b : this.a; this.b = i; this.x = 0; }
    this.ka = rgb(cor); this.alvo = alvo;
    if (this.parado || this.calmo) { this.x = 1; this.v = Object.assign({}, alvo); this.k = this.ka; }
    if (!this.id) this.id = requestAnimationFrame(this.passo);
  }
  anda(dt) {
    const g = this.g, c = this.cv, q = Math.min(window.devicePixelRatio || 1, 1.75), W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) { c.width = Math.round(W * q); c.height = Math.round(H * q); }
    const e = 1 - Math.exp(-dt * 3.2); this.t += dt * (1 + this.p * 1.5); this.x = Math.min(1, this.x + dt / 1.6); this.p *= Math.exp(-dt * 2.4);
    ['y', 's', 'd'].forEach((z) => { this.v[z] += (this.alvo[z] - this.v[z]) * e; }); this.k = this.k.map((z, i) => z + (this.ka[i] - z) * e);
    const ry = this.livre ? 0 : this.rola || 0, u = this.u, X = this.x * this.x * (3 - 2 * this.x);
    g.viewport(0, 0, c.width, c.height); g.uniform2f(u.R, c.width, c.height); g.uniform2f(u.C, c.width / 2, c.height - (this.v.y * H - ry * 0.55) * q);
    g.uniform1f(u.T, this.t); g.uniform1f(u.S, this.v.s * Math.min(W, 520, H * 0.8) * q); g.uniform1f(u.X, X); g.uniform1f(u.D, this.v.d * Math.max(0.1, 1 - ry / 300)); g.uniform1f(u.P, this.p); g.uniform1f(u.F, this.livre ? 0 : 1);
    g.uniform4fv(u.A, PAD[this.a]); g.uniform4fv(u.B, PAD[this.b]); g.uniform3fv(u.K, this.k); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  fim() { cancelAnimationFrame(this.id); }
}
class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = Object.assign({ tela: 'entrada', aula: 0, livro: 'p1', aba: 'helio', som: false, voo: null, volta: 0, novo: 0, foco: 0, q: '', mais: 0, pop: '', festa: null, prova: null, carta: 0, parte: '', de: '', some: false, vis: {} }, Loja.foto());
    this.rolo = (e) => { if (e && e !== this.el) e.addEventListener('scroll', () => { if (this.campo) this.campo.rola = e.scrollTop; this.liga(); }, { passive: true }); if (e && e !== this.el) { this.arrasta(e); this.puxa(e); e.addEventListener('click', (v) => this.tocaGalho(v)); } this.el = e; };
    this.camada = (e) => { this.cam2 = e; };
    this.musRef = (e) => Musica.painel(e);
    this.contaRef = (e) => { if (e && window.trilhaSync) window.trilhaSync.pinta(); };
    this.frRef = (e) => { this.fr = e; };
    this.cv3 = (e) => { this.sub = e ? new Subida(e) : null; if (e) { this.liga(); setTimeout(() => this.liga(), 60); } };
    this.visto = subiu(this.state);
    this.cv = (e) => { if (e && !this.campo) { this.campo = new Campo(e, false); this.rege(); } };
  }
  componentDidUpdate() { this.muda(); this.rege(); if (this.state.tela === 'caminho') { this.poe(); this.liga(); } }
  componentDidMount() {
    Loja.liga(() => this.setState(Loja.foto()));
    Musica.prepara((toca) => { if (toca && !this.state.som) this.setState({ som: true }); this.fundo(toca); });
    document.addEventListener('visibilitychange', () => { if (!this.state.som) return; const v = document.visibilityState === 'visible'; if (v) { if (this.ac) this.ac.resume(); Musica.toca(); } else { Musica.para(); if (this.ac) this.ac.suspend(); } });
  }
  /* centro concluído: a árvore ganha mais uma camada de luz, de cenário e de som */
  muda() {
    const s = this.state, n = centrosDe(s), a = this.nivel; if (!Loja.pronto() || s.voo) return; if (this.voz) this.voz.fase(n);
    /* a luz ainda vai voar até o próximo galho: a frase espera a chegada */
    if (a !== undefined && s.tela === 'caminho' && this.visto !== subiu(s)) return; this.nivel = n;
    if (a === undefined || n <= a || s.tela !== 'caminho') return; this.diz(Cenario.NASCE[n]); if (this.campo) this.campo.p = 2; this.sino(293.7 * Math.pow(2, n / 6));
  }
  diz(t) { const b = this.fr; if (!b || !b.animate) return; b.textContent = t; b.className = 'frase alta'; if (this.fa) this.fa.cancel(); this.ft = performance.now() + 2500; this.dizF = performance.now() + 3900; this.fa = b.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1)', offset: 0.2 }, { opacity: 1, transform: 'scale(1.02)', offset: 0.8 }, { opacity: 0, transform: 'scale(1.08)' }], { duration: 4600, easing: 'ease-out' }); }
  /* o campo acompanha a tela, o centro e o som */
  rege() {
    const s = this.state, k = this.campo; if (!k) return;
    const nn = Math.min(79, subiu(s)), t = s.festa ? 'festa' : s.tela, au = Math.max(0, OR.findIndex((a) => a.id === s.aula));
    k.livre = t === 'caminho'; if (k.livre) { this.segue(); return; }
    const w = s.festa ? s.festa.g : t === 'aula' ? centroDe(au) : t === 'entrada' ? 6 : centroDe(nn), cor = s.festa ? COR7[w] : t === 'aula' ? COR80[au] : t === 'entrada' ? '#cf94ff' : COR80[nn];
    const H = k.cv.clientHeight || 844, a = { entrada: { y: Math.max(0.16, (H - 300) * 0.4 / H), s: 0.62, d: 0.2 }, hoje: { y: 170 / H, s: 0.62, d: 0.24 }, aula: { y: 178 / H, s: 0.44, d: 0.12 }, avanco: { y: 250 / H, s: 0.7, d: 0.07 }, festa: { y: 0.36, s: 0.54, d: 0.5 } }[t] || { y: 0.06, s: 0.8, d: 0.05 };
    if (!s.festa && this.tf) k.rola = this.el ? this.el.scrollTop : 0; if (s.festa) k.rola = 0; this.tf = !!s.festa;
    k.vai(w, cor, a);
  }
  alvoDe(w) { const e = this.el; return e ? Math.max(0, (e.scrollHeight - e.clientHeight) * (1 - w / WMAX)) : 0; }
  altura() { const e = this.el, m = e ? e.scrollHeight - e.clientHeight : 0; return m > 0 ? WMAX * (1 - Math.min(1, Math.max(0, e.scrollTop / m))) : 0; }
  /* no fundo, o campo de ondas é o do próximo centro e cresce quando se chega perto */
  segue() {
    const k = this.campo; if (!k || !k.livre || !k.g) return;
    const w = this.sub && this.sub.cam !== null ? this.sub.cam : this.altura(), i = WC.reduce((r, y, j) => Math.abs(y - w) < Math.abs(WC[r] - w) ? j : r, 0), on = this.luzW() >= WC[i] - 1;
    k.vai(i, on ? COR7[i] : '#8a8794', { y: 0.2, s: 0.6, d: 0.06 + 0.3 * Math.max(0, 1 - Math.abs(WC[i] - w) / 420) });
  }
  luzW() { return this.lw === undefined || !this.state.voo ? wLuz(subiu(this.state)) : this.lw; }
  /* arrastar para o lado gira a árvore; ao soltar, ela volta devagar */
  arrasta(e) {
    let x = null; e.addEventListener('pointerdown', (v) => { x = v.clientX; this.pega = true; }, { passive: true });
    e.addEventListener('pointermove', (v) => { if (x === null || !this.sub) return; const g = (v.clientX - x) * 0.008; this.sub.yaw -= g; this.sub.gy = -g * 40; x = v.clientX; }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => e.addEventListener(n, () => { x = null; this.pega = false; }, { passive: true }));
  }
  /* na raiz não há nada abaixo: deslizar o dedo para cima também sobe, em vez de não fazer nada */
  puxa(e) {
    let x = 0, y = 0, na = false, foi = false; const base = () => this.state.tela === 'caminho' && !this.state.voo && this.altura() < WG[0] + VAOG * 0.5;
    e.addEventListener('touchstart', (v) => { x = v.touches[0].clientX; y = v.touches[0].clientY; na = v.touches.length === 1 && base(); foi = false; }, { passive: true });
    e.addEventListener('touchmove', (v) => { if (!na) return; const dx = v.touches[0].clientX - x, dy = v.touches[0].clientY - y; if (dy >= 0 || Math.abs(dx) > -dy) { if (Math.abs(dx) + dy > 10) na = false; return; } if (v.cancelable) v.preventDefault(); if (dy < -28 && !foi) { foi = true; this.sobeUm(); } }, { passive: false });
  }
  /* sobe dois galhos a partir de onde se está */
  sobeUm() {
    const e = this.el; if (!e) return; this.olha = false; cancelAnimationFrame(this.sb);
    const de = e.scrollTop, alvo = this.alvoDe(Math.min(WMAX, Math.max(this.altura(), WG[0]) + VAOG * 2)); if (this.campo && this.campo.calmo) { e.scrollTop = alvo; this.liga(); return; }
    let t0 = 0; const f = (t) => { t0 = t0 || t; const u = Math.min(1, (t - t0) / 1500); e.scrollTop = de + (alvo - de) * (1 - Math.pow(1 - u, 3)); if (u < 1) this.sb = requestAnimationFrame(f); };
    e.addEventListener('touchstart', () => cancelAnimationFrame(this.sb), { once: true, passive: true }); this.sb = requestAnimationFrame(f);
  }
  /* tocar no símbolo também abre a aula */
  tocaGalho(ev) {
    const u = this.sub; if (!u || !u.pontas || this.state.voo || this.state.tela !== 'caminho' || (ev.target.closest && ev.target.closest('button'))) return; const b = u.cv.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top; let m = null, d0 = 1e9;
    Object.keys(u.pontas).forEach((j) => { const p = u.pontas[j]; if (!p || Math.abs(WG[j] - u.cam) > VAOG * 2.6) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < Math.max(24, 32 * p[2] / u.k) && d < d0) { d0 = d; m = j; } });
    if (m !== null) this.vai({ tela: 'aula', aula: OR[m].id });
  }
  liga() { if (!this.qd) this.qd = requestAnimationFrame((t) => this.quadro(t)); }
  quadro(t) {
    this.qd = 0; const s = this.state, u = this.sub, e = this.el; if (!u || !e || s.tela !== 'caminho' || s.festa) { this.qt = 0; return; }
    const fixo = !!(this.campo && this.campo.calmo), dt = fixo ? 0 : Math.min(0.05, this.qt ? (t - this.qt) / 1000 : 0.016); this.qt = t;
    if (this.vooF) this.vooF(t);
    if (!this.pega) { u.yaw += u.gy * dt; u.gy *= Math.exp(-dt * 3); u.yaw *= Math.exp(-dt * 1.1); }
    const n = subiu(s), voa = !!s.voo, ce = this.luzW();
    if (!u.desenha(dt, { alvo: this.altura(), luz: ce, at: voa ? -1 : n, cor: COR80[Math.min(79, n)], calmo: fixo, fase: centrosDe(s), bola: [this.lr || 0, this.la || 0, ce], dias: s.seq, hoje: s.semana[(new Date().getDay() + 6) % 7], novo: s.novo ? OR.findIndex((a) => a.id === s.novo) : -1, cres: this.cr0 ? (t - this.cr0) / 1000 : 1, acesa: (j) => !!s.feita[OR[j].id], cruza: (i) => { if (this.campo) this.campo.p = 2.2; this.portal(i); } })) { if (!fixo) this.liga(); return; }
    this.poe(true); this.segue();
    if (guiar(this.state) && !this.olha && !voa && u.cam > ce + VAOG * 1.2) { Loja.jaSubiu(); this.setState({}); }
    const f = WG.reduce((r, w, j) => Math.abs(w - u.cam) < Math.abs(WG[r] - u.cam) ? j : r, 0);
    if (!voa && u.cv.clientHeight > 720 && this.altura() < WMAX - 60 && !Loja.ensina() && !s.pop && t - (this.ft || 0) > (f > (this.fj === undefined ? -1 : this.fj) ? 2600 : 20000)) { this.fj = f; this.ft = t; this.frase(f); }
    if (f !== s.foco) { this.setState({ foco: f }); if (s.som && this.toca && t - (this.tn || 0) > 90) { this.tn = t; const h = [146.8, 174.6, 196, 220, 261.6][f % 5] * (1 + Math.floor(f / 27)); this.toca(h, h, this.ac.currentTime + 0.01, 0.05, 1.6); } }
    if (this.vento && s.som) this.vento.gain.setTargetAtTime((this.semMusica ? 0.05 : 0.004) + 0.2 * u.vn, this.ac.currentTime, 0.12);
    if (!fixo) this.liga();
  }
  /* títulos, bola de luz e topo acompanham a árvore */
  poe(risca) {
    const u = this.sub, L = this.cam2, e = this.el; if (!u || !L || !e || u.cam === null || !u.pontas) return;
    const off = u.cv.clientHeight - e.clientHeight, W = u.cv.clientWidth, luz = this.luzW();
    /* duas colunas fixas, ímpares de um lado e pares do outro: a placa só anda com a rolagem, nunca com o balanço da árvore */
    const Hc = u.cv.clientHeight, pe = Hc * OLHO(Hc) - off - 30, M = medida(W), en = this.encaixa(risca);
    for (const b of L.children) {
      if (b.dataset.j === undefined) continue;
      const j = +b.dataset.j, p = u.pontas[j], la = j % 2, dy = (WG[j] - u.cam) / VAOG, q = en(j), fora = (1 - q) * M.s;
      if (b.larg !== M.w) { b.larg = M.w; b.style.width = M.w + 'px'; } b.classList.toggle('dir', !!la);
      const h = b.offsetHeight, y = pe - dy * DEGRAU - (1 - q) * 14, x = la ? W / 2 + M.v / 2 + fora : W / 2 - M.v / 2 - M.w - fora, k = j + '|' + h + '|' + M.w;
      if (b.forma !== k) { b.forma = k; const d = peca(M.w, h, M.v, !la, !fimBloco(j), !iniBloco(j)); b.querySelectorAll('.peca path').forEach((e) => e.setAttribute('d', d)); }
      let o = Math.max(0, Math.min(1, dy < 0 ? (1.7 + dy) * 2.5 : (2.7 - dy) * 2)) * Math.max(0, Math.min(1, (y - h + 34) / 30)) * (1 - 0.7 * u.salto); if (this.vooF || performance.now() < (this.dizF || 0)) o *= 0.1;
      b.style.opacity = o.toFixed(2); b.style.pointerEvents = o > 0.3 ? 'auto' : 'none'; if (!o) continue;
      if (risca && p && (p[0] > W / 2) === !!la && p[1] - 29.5 * p[2] / u.k > y + off) { const x1 = Math.max(x + 20, Math.min(x + M.w - 20, p[0])); u.traco([[p[0], p[1] - 29.5 * p[2] / u.k], [x1, y + off]], b.dataset.cor, 1.4, o * 0.75); }
      b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - h).toFixed(1) + 'px)';
    }
    for (const b of L.children) {
      if (b.dataset.j !== undefined) continue;
      if (b.dataset.luz) { const p = u.p(this.lr || 0, this.la || 0, luz); b.style.visibility = p ? 'visible' : 'hidden'; if (p) b.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + (p[1] - off).toFixed(1) + 'px) scale(' + Math.max(0.35, Math.min(1.25, p[2] / u.k)).toFixed(3) + ')'; } else { b.style.opacity = Math.max(0, 1 - (WMAX - u.cam) / 420).toFixed(2); b.style.transform = 'translateY(28px)'; }
    }
  }
  /* a próxima aula espera um pouco afastada e desliza até se encaixar quando a luz chega nela */
  encaixa(anda) {
    const s = this.state, n = s.voo ? s.voo.de : subiu(s), t = performance.now(), E = this.enc = this.enc || {}, calmo = this.campo && this.campo.calmo;
    if (n !== this.encN) { this.encT = this.encN === undefined ? 0 : t; this.encN = n; }
    const dt = Math.min(0.033, (t - (this.encA || t)) / 1000); if (anda) this.encA = t;
    return (j) => {
      const al = j <= n ? 1 : 0; let e = E[j]; if (!e || calmo) e = E[j] = { q: al, v: 0 };
      if (anda && (e.q !== al || e.v) && t - this.encT > 450) {
        const antes = e.q; e.v += ((al - e.q) * 190 - e.v * 17) * dt; e.q += e.v * dt;
        if (al && antes < 0.97 && e.q >= 0.97 && s.som && this.toca) { this.toca(196, 98, this.ac.currentTime + 0.01, 0.16, 0.16); this.toca(784, 784, this.ac.currentTime + 0.01, 0.03, 0.5); }
        if (Math.abs(al - e.q) < 0.002 && Math.abs(e.v) < 0.02) { e.q = al; e.v = 0; }
      }
      return e.q;
    };
  }
  sobe(anima) {
    const e = this.el; if (!e) return;
    const alvo = this.alvoDe(wLuz(subiu(this.state))), calmo = this.campo && this.campo.calmo; cancelAnimationFrame(this.sb);
    if (!anima || calmo) { e.scrollTop = alvo; if (this.sub) this.sub.cam = null; this.liga(); return; }
    if (anima === 'raiz' && guiar(this.state)) { this.mostraCaminho(alvo); return; }
    const de = anima === 'raiz' ? e.scrollHeight - e.clientHeight : e.scrollTop, dur = anima === 'raiz' ? 6500 : Math.min(4000, 900 + Math.abs(alvo - e.scrollTop) * 0.6); e.scrollTop = de; if (anima === 'raiz' && this.sub) this.sub.cam = null; let t0 = 0;
    const f = (t) => { t0 = t0 || t; const u = Math.min(1, (t - t0) / dur), q = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; e.scrollTop = de + (alvo - de) * q; if (u < 1) this.sb = requestAnimationFrame(f); };
    const para = () => cancelAnimationFrame(this.sb); e.addEventListener('touchstart', para, { once: true, passive: true }); e.addEventListener('wheel', para, { once: true, passive: true });
    this.sb = requestAnimationFrame(f);
  }
  /* primeira vez: a vista sobe alguns galhos, mostra que o caminho segue, e volta para a luz */
  mostraCaminho(alvo) {
    const e = this.el, raiz = e.scrollHeight - e.clientHeight, alto = this.alvoDe(Math.min(WMAX, wLuz(subiu(this.state)) + VAOG * 3.4)), suave = (u) => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; e.scrollTop = raiz; if (this.sub) this.sub.cam = null; this.olha = true; let t0 = 0;
    const f = (t) => { t0 = t0 || t; const s = (t - t0) / 1000; e.scrollTop = s < 3 ? raiz + (alto - raiz) * suave(s / 3) : s < 3.3 ? alto : alto + (alvo - alto) * suave(Math.min(1, (s - 3.3) / 2)); if (s < 5.3) this.sb = requestAnimationFrame(f); else setTimeout(() => { this.olha = false; }, 600); };
    const para = () => { if (this.olha) { cancelAnimationFrame(this.sb); this.olha = false; } }; e.addEventListener('touchstart', para, { once: true, passive: true }); e.addEventListener('wheel', para, { once: true, passive: true });
    this.sb = requestAnimationFrame(f);
  }
  /* frases ditas na palestra passam pelo olhar enquanto se sobe */
  frase(j, alto) {
    const b = this.fr, a = AULAS[j]; if (!b || !a || !b.animate) return; const n = this.nf = (this.nf || 0) + 1, f = a.f[n % a.f.length][0], calmo = this.campo && this.campo.calmo;
    b.textContent = '“' + f + '”'; b.className = alto ? 'frase alta' : 'frase'; if (this.fa) this.fa.cancel(); this.ft = performance.now();
    this.fa = b.animate(calmo ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translateY(46px) scale(.72)', filter: 'blur(8px)' }, { opacity: 1, transform: 'translateY(8px) scale(.98)', filter: 'blur(0)', offset: 0.24 }, { opacity: 1, transform: 'translateY(-10px) scale(1.03)', filter: 'blur(0)', offset: 0.76 }, { opacity: 0, transform: 'translateY(-64px) scale(1.22)', filter: 'blur(8px)' }], { duration: alto ? 2700 : 5200, easing: 'linear' });
  }
  /* o ok na própria árvore: o galho acende e a luz flutua pelo tronco até o próximo */
  okArvore() {
    const s = this.state, j = subiu(s); if (s.voo || j >= 80) return;
    Loja.tocouLuz();
    const id = OR[j].id, n = Object.assign({}, s, { feita: Object.assign({}, s.feita, { [id]: 1 }) }), dif = xpDe(n) - xpDe(s), ce = centrosDe(n) > centrosDe(s);
    if (this.campo) this.campo.p = 1.6;
    this.sino(293.7);
    Loja.marca('feita', id, true);
    this.setState(Object.assign(Loja.foto(), { novo: id }), () => this.voa(j, () => {
      if (subiu(this.state) >= 80) { this.setState({ festa: { g: 6, t: 'Iluminação', s: 'Você chegou ao topo da árvore. As oitenta palestras estão em você.', x: '+' + dif + ' XP' } }); return; }
      this.mostra((ce ? 'Portal aberto  ' : '') + '+' + dif + ' XP', id);
    }));
  }
  voa(de, fim) {
    const e = this.el, u = this.sub, para = subiu(this.state), y0 = wLuz(de), y1 = wLuz(para); this.visto = para; cancelAnimationFrame(this.sb);
    if (!e || !u || para <= de || !this.campo || this.campo.calmo) { this.sobe(false); if (fim) fim(); return; }
    this.lw = y0; this.cr0 = performance.now(); u.rastro = [];
    this.setState({ voo: { de } }, () => {
      const dur = Math.min(6000, 2100 + (y1 - y0) * 3.2), voltas = Math.max(1, Math.round((y1 - y0) / 220)); let t0 = 0, segura = true;
      const solta = () => { segura = false; }; e.addEventListener('touchstart', solta, { once: true, passive: true }); e.addEventListener('wheel', solta, { once: true, passive: true });
      const r0 = e.scrollTop, r1 = this.alvoDe(y1), fs = [de, de].slice(0, dur > 4600 ? 2 : 1); let fi = 0; this.fj = para;
      this.vooF = (t) => {
        t0 = t0 || t; const v = Math.max(0, Math.min(1, (t - t0 - 350) / (dur - 350))), q = -(Math.cos(Math.PI * v) - 1) / 2;
        this.lw = y0 + (y1 - y0) * q; this.lr = 74 * Math.sin(Math.PI * v); this.la = -Math.PI / 2 + q * voltas * TAU; if (segura) e.scrollTop = r0 + (r1 - r0) * q;
        if (fi < fs.length && t - t0 > 250 + fi * 2500) this.frase(fs[fi++], true);
        u.rastro.push([this.lr, this.la, this.lw]); if (u.rastro.length > 34) u.rastro.shift();
        if (v < 1) return;
        this.vooF = null; this.lr = 0; u.rastro = []; e.removeEventListener('touchstart', solta); e.removeEventListener('wheel', solta); this.sino(587.3); this.campo.p = 1.4;
        this.setState({ voo: null, novo: 0 }, () => { if (fim) fim(); });
      };
      this.liga();
    });
  }
  sino(f) { if (this.state.som && this.toca) { const t = this.ac.currentTime + 0.02; this.toca(f, f, t, 0.12, 4); this.toca(f * 2.71, f * 2.71, t, 0.03, 2.4); } }
  /* cada portal soa mais alto que o anterior: uma nota grave que sobe e um acorde que se abre */
  portal(i) { if (!this.state.som || !this.toca) return; const t = this.ac.currentTime + 0.02, f = 146.8 * Math.pow(2, [0, 2, 4, 5, 7, 9, 12][i] / 12); this.toca(f / 2, f, t, 0.16, 3.5); [1, 1.5, 2, 3].forEach((m, z) => this.toca(f * m, f * m, t + 0.12 * z, 0.07 / (1 + z * 0.4), 4.5)); }
  desfaz() { const id = this.state.volta; clearTimeout(this.tm); Loja.marca('feita', id, false); this.setState(Object.assign(Loja.foto(), { pop: '', volta: 0 }), () => { this.visto = subiu(this.state); this.sobe(true); }); }
  componentWillUnmount() { cancelAnimationFrame(this.qd); if (this.campo) this.campo.fim(); clearTimeout(this.tm); clearInterval(this.ti); clearInterval(this.tv); cancelAnimationFrame(this.sb); if (this.ac) this.ac.close(); }
  /* Sons da própria Trilha: notas dos galhos, sinos e vento da subida. A base grave, o tambor e as taças só tocam se a música do YouTube não puder tocar. */
  monta() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    const ac = this.ac = new C(), R = ac.sampleRate, no = (t, f) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = f; return o; }, ga = (v) => { const g = ac.createGain(); g.gain.value = v; return g; };
    const sai = this.sai = ga(0), eco = ac.createConvolver(), imp = ac.createBuffer(2, R * 4, R);
    for (let c = 0; c < 2; c++) { const b = imp.getChannelData(c); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 3); }
    eco.buffer = imp; const me = ga(0.5); eco.connect(me); me.connect(sai); sai.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; const gb = ga(0.07); lp.connect(gb); const pb = this.base = ga(0); gb.connect(pb); pb.connect(sai); pb.connect(eco);
    [73.4, 110, 110.6, 146.8, 220, 220.9].forEach((f, i) => { const o = no(i % 2 ? 'triangle' : 'sawtooth', f), g = ga(i > 3 ? 0.35 : 0.7); o.connect(g); g.connect(lp); o.start(); });
    const l1 = no('sine', 0.07), a1 = ga(240); l1.connect(a1); a1.connect(lp.frequency); l1.start();
    const nb = ac.createBuffer(1, R * 4, R), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const v = ac.createBufferSource(); v.buffer = nb; v.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.8;
    const gv = ga(0.0001), l2 = no('sine', 0.11), a2 = ga(260), l3 = no('sine', 0.05), a3 = ga(0.004); l2.connect(a2); a2.connect(bp.frequency); l3.connect(a3); a3.connect(gv.gain); l2.start(); l3.start(); v.connect(bp); bp.connect(gv); gv.connect(sai); v.start();
    const toca = (f0, f1, t, vol, dur) => { const o = no('sine', f0), g = ga(0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(sai); g.connect(eco); o.start(t); o.stop(t + dur + 0.1); };
    this.toca = toca; this.vento = gv; this.voz = Cenario.sons(ac, sai, eco, toca); this.voz.fase(centrosDe(this.state)); this.tv = setInterval(() => { if (this.state.som && document.visibilityState === 'visible') this.voz.bate(); }, 300);
    let td = ac.currentTime + 1.2, ts = td + 2.4, n = 0; const nt = [293.7, 440, 349.2, 523.3, 392];
    this.ti = setInterval(() => {
      if (!this.state.som || !this.semMusica) { td = Math.max(td, ac.currentTime + 0.6); ts = Math.max(ts, ac.currentTime + 2); return; }
      while (td < ac.currentTime + 1.5) { toca(150, 62, td, 0.55, 0.9); setTimeout(() => { if (this.campo && this.state.som) this.campo.p = 0.8; }, Math.max(0, td - ac.currentTime) * 1000); toca(130, 58, td + 0.42, 0.32, 0.8); td += 4.2; }
      while (ts < ac.currentTime + 1.5) { const f = nt[n++ % 5]; toca(f, f, ts, 0.09, 6); toca(f * 2.71, f * 2.71, ts, 0.025, 3.5); ts += 8.4; }
    }, 500);
    return true;
  }
  tocaSom(on) {
    if (on) Musica.toca(); else Musica.para();
    if (this.ac || this.monta()) { this.ac.resume(); this.sai.gain.setTargetAtTime(on ? 0.3 : 0, this.ac.currentTime, on ? 0.6 : 0.2); }
    this.setState({ som: on });
  }
  fundo(musica) { this.semMusica = !musica; if (this.base) this.base.gain.setTargetAtTime(musica ? 0 : 1, this.ac.currentTime, 1.2); }
  vai(o, anima) {
    this.vooF = null; this.lr = 0; const de = this.visto;
    /* quem chegou pela busca volta para ela, com o mesmo tema */
    this.setState(Object.assign({ pop: '', volta: 0, voo: null, novo: 0, parte: '', veio: o.tela === 'aula' || o.tela === 'livro' ? this.state.veio : '' }, o), () => {
      cancelAnimationFrame(this.sb); const n = subiu(this.state);
      if (this.state.tela === 'caminho' && anima !== 'raiz' && n > de && this.el) { this.el.scrollTop = this.alvoDe(wLuz(de)); this.voa(de); }
      else if (this.state.tela === 'caminho') { this.visto = n; this.sobe(anima); } else if (this.el) this.el.scrollTop = 0;
      if (this.campo) { this.campo.rola = this.el ? this.el.scrollTop : 0; this.campo.p = Math.max(this.campo.p, 0.5); }
    });
  }
  mostra(pop, volta) { clearTimeout(this.tm); this.setState({ pop, volta: volta || 0 }); this.tm = setTimeout(() => this.setState({ pop: '', volta: 0 }), volta ? 4500 : 1700); }
  ganha(g, k, aula, quieto) {
    const s = this.state, n = Object.assign({}, s, { [g]: Object.assign({}, s[g], { [k]: s[g][k] ? 0 : 1 }) });
    const dif = xpDe(n) - xpDe(s), nvA = Math.floor(xpDe(s) / 250), nvB = Math.floor(xpDe(n) / 250);
    Loja.marca(g, k, !s[g][k]); const o = Loja.foto(), a = aula && OR.find((x) => x.id === aula);
    if (dif > 0) {
      if (this.campo) this.campo.p = 1.6;
      const ce = centrosDe(n), x = '+' + dif + ' XP';
      if (quieto) this.mostra(x);
      else if (g === 'feita' && subiu(n) === 80) o.festa = { g: 6, t: 'Iluminação', s: 'Você chegou ao topo da árvore. As oitenta palestras estão em você.', x };
      else if (g === 'feita' && ce > centrosDe(s)) o.festa = { g: ce, t: 'Um centro se acendeu', s: 'A energia subiu mais um trecho do tronco.', x };
      else if (a && estr(n, aula).every(Boolean) && !estr(s, aula).every(Boolean)) o.festa = { g: centroDe(OR.indexOf(a)), t: 'Aula completa', s: a.t, x };
      else if (nvB > nvA) o.festa = { g: centroDe(Math.min(79, subiu(n))), t: 'Nível ' + (nvB + 1), s: 'Você está mais alto na árvore.', x };
      else this.mostra(x);
    }
    if (o.festa) { clearTimeout(this.tm); o.pop = ''; }
    this.setState(o);
  }
  /* check de cada item: marca e desmarca, sem tirar nada da tela. Na aula da vez, o check faz a luz subir. */
  checa(g, id) {
    const s = this.state; if (s.voo) return; const on = !s[g][id];
    if (g === 'feita' && s.tela === 'caminho') {
      if (on && OR[subiu(s)] && OR[subiu(s)].id === id) { this.okArvore(); return; }
      clearTimeout(this.tm); this.setState({ pop: '', volta: 0 }); this.ganha(g, id, id, true); if (on) this.sino(293.7); setTimeout(() => { this.visto = subiu(this.state); this.liga(); }, 0); return;
    }
    if (on) this.sino(440); this.ganha(g, id, id, true);
  }
  chk(g, id, nome) { const on = !!this.state[g][id]; return { on, op: on ? 1 : 0, bg: on ? '#ffffff' : 'rgba(4,4,6,.6)', tx: on ? 'Feito' : 'Marcar como feito', rot: 'Feito: ' + nome, vai: () => this.checa(g, id) }; }
  /* questionário: uma pergunta por vez, com as respostas embaralhadas a cada rodada */
  comeca(id) { const q = AULAS[OR.findIndex((a) => a.id === id)].q; this.setState({ prova: { id, i: 0, ac: 0, esc: -1, rev: [], ord: q.map(() => [0, 1, 2, 3].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1])) } }); }
  responde(k) {
    const p = this.state.prova, q = AULAS[OR.findIndex((a) => a.id === p.id)].q[p.i]; if (p.esc >= 0) return; const ok = p.ord[p.i][k] === 0;
    if (this.campo) this.campo.p = ok ? 1.2 : 0.2; if (ok) this.sino(440 + 40 * p.ac);
    this.setState({ prova: Object.assign({}, p, { esc: k, ac: p.ac + (ok ? 1 : 0), rev: ok ? p.rev : [...p.rev, q[1]] }) }, () => this.olha('explica', 'nearest'));
  }
  olha(id, onde) { const h = document.getElementById(id); if (h) h.scrollIntoView({ block: onde, behavior: this.campo && this.campo.calmo ? 'auto' : 'smooth' }); }
  segueProva() {
    const p = this.state.prova, s = this.state; if (p.i < 9) { this.setState({ prova: Object.assign({}, p, { i: p.i + 1, esc: -1 }) }, () => { const h = document.getElementById('prova'); if (h) h.focus({ preventScroll: true }); this.olha('prova', 'start'); }); return; }
    const nova = !s.conf[p.id]; Loja.nota(p.id, p.ac); const o = Loja.foto(); if (this.campo) this.campo.p = 1.8; this.sino(587.3);
    this.setState(Object.assign(o, { prova: Object.assign({}, p, { fim: true }) }), () => this.olha('nota', 'start')); if (nova) this.mostra('+20 XP');
  }
  provaVals(p, A) {
    if (!p) return { pFim: false, pVai: false, ops: [] }; const L4 = 'ABCD', q = A.q[p.i], ord = p.ord[p.i], resp = p.esc >= 0, ok = resp && ord[p.esc] === 0;
    if (p.fim) return { pVai: false, pFim: true, pNota: p.ac, pMsg: p.ac === 10 ? 'Você entendeu tudo. Esta aula já é sua.' : p.ac >= 7 ? 'Você entendeu a aula. Falta só um detalhe ou outro.' : p.ac >= 4 ? 'O principal está aí. Vale rever alguns trechos.' : 'Esta aula pede mais uma escuta. Ela vai render mais da próxima vez.', pRev: p.rev.length ? 'Para rever em ' + A.l + ': p. ' + [...new Set(p.rev)].join(', ') + '.' : '', pDe: () => this.comeca(p.id), ops: [] };
    return { pFim: false, pVai: true, pOnde: 'Pergunta ' + (p.i + 1) + ' de 10', pPc: (p.i + (resp ? 1 : 0)) * 10, pQ: q[0], pResp: resp, pOk: ok ? 'Isso mesmo.' : 'A resposta é a letra ' + L4[ord.indexOf(0)] + '.', pEx: q[6], pPg: A.l + ', p. ' + q[1], pSeg: p.i < 9 ? 'Próxima pergunta' : 'Ver quanto acertei', pSegue: () => this.segueProva(),
      ops: ord.map((v, k) => { const c = resp && v === 0, e = resp && k === p.esc && v; return { l: c ? '✓' : e ? '✕' : L4[k], t: q[2 + v], bd: c ? '#7fe3a6' : e ? '#ff9a8a' : 'rgba(255,255,255,.4)', bg: c ? 'rgba(127,227,166,.16)' : e ? 'rgba(255,154,138,.14)' : 'rgba(4,4,6,.7)', cl: c ? '#7fe3a6' : e ? '#ff9a8a' : '#ffffff', o: resp && !c && !e ? 0.6 : 1, trava: resp, vai: () => this.responde(k) }; }) };
  }
  /* questionário, carta e mapa mental abrem cada um na sua tela */
  parte(id, parte) {
    const s = this.state, de = s.tela === 'aula' && !s.parte ? 'aula' : s.tela === 'aula' ? s.de : s.tela;
    this.vai({ tela: 'aula', aula: id, parte, de, some: false, vis: {}, carta: 0 }); this.leque = null; if (parte === 'quiz') this.comeca(id);
  }
  partes(j) {
    const id = OR[j].id, nt = this.state.nota[id], t = ' da aula ' + (j + 1);
    return !AULAS[j] ? [] : [['quiz', nt ? nt[1] + ' de 10' : 'Perguntas', 'Questionário' + t, IC.quiz], ['carta', 'Carta', 'Carta' + t, IC.carta], ['mapa', 'Resumo', 'Resumo e mapa mental' + t, IC.mapa]].map(([p, l, rot, d]) => ({ l, d, rot2: 'Feito: ' + rot, ...this.chk({ quiz: 'conf', carta: 'cartaF', mapa: 'mapaF' }[p], id, rot), rot, marca: () => this.checa({ quiz: 'conf', carta: 'cartaF', mapa: 'mapaF' }[p], id), vai: () => this.parte(id, p) }));
  }
  mapaVals(A) {
    const s = this.state; if (!A) return { mapa: [], res: [] };
    return { res: A.r.map((t) => ({ t })), some: s.some, someTx: s.some ? 'Mostrar tudo' : 'Testar a memória', someDica: s.some ? 'Tente lembrar e toque em cada ramo para conferir.' : '', somePoe: () => this.setState({ some: !s.some, vis: {} }),
      mapa: A.m.map((m, i) => { const e = i % 2, ab = !s.some || !!s.vis[i]; return { t: m[0], c: COR7[i % 7], ab, fe: !ab, fo: m.slice(1).map((t) => ({ t })), ml: e ? '55%' : '0', mt: i ? '-34px' : '0', at: (0.25 + i * 0.13).toFixed(2) + 's', sl: e ? 'auto' : '100%', sr: e ? '100%' : 'auto', sd: e ? 'M40 20C24 20 20 4 0 4' : 'M0 20C16 20 20 4 40 4', toca: () => { if (s.some) this.setState({ vis: Object.assign({}, s.vis, { [i]: !s.vis[i] }) }); } }; }) };
  }
  /* oráculo: três cartas viradas, cada uma com uma mensagem. As já vistas só voltam quando restam menos de três novas; elas ficam no aparelho. */
  baralho(A) { return [...A.o, ...A.f.map(([t, pg]) => ['“' + t + '”', (A.t ? A.l : 'Dito na palestra') + ', p. ' + pg + '.']), [A.e, 'Uma pergunta para levar com você.']]; }
  vistas(id, n) { let v = {}; try { v = JSON.parse(localStorage.getItem('cp1-orac') || '{}') || {}; } catch (e) { /* sem armazenamento */ } this.orac = Object.assign({}, this.orac, v); const l = (this.orac[id] || []).filter((i) => i < n); return l.length >= n ? l.slice(-1) : l; }
  tres(id, A) {
    if (this.leque && this.leque.id === id) return this.leque.t; const n = this.baralho(A).length, vis = this.vistas(id, n), mistura = (l) => l.map((i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const todas = [...Array(n).keys()], t = [...mistura(todas.filter((i) => !vis.includes(i))), ...mistura(vis.slice(0, -1))].slice(0, 3); this.leque = { id, t }; return t;
  }
  tira(id, A, i) {
    const n = this.baralho(A).length; this.orac = Object.assign({}, this.orac, { [id]: [...this.vistas(id, n).filter((x) => x !== i), i] }); try { localStorage.setItem('cp1-orac', JSON.stringify(this.orac)); } catch (e) { /* sem armazenamento */ }
    this.sino(330 + 33 * (i % 6)); this.setState({ carta: { id, i } }, () => this.olha('oraculo', 'nearest'));
  }
  cartaVals(a, A) {
    const c = this.state.carta, ab = !!A && !!c && c.id === a.id, m = ab ? this.baralho(A)[c.i] : ['', ''], fe = !!A && !ab && this.state.parte === 'carta';
    return { temCarta: !!A, cFec: fe, cAb: ab, cMsg: m[0], cCtx: m[1], cOutra: () => { this.leque = null; this.sino(294); this.setState({ carta: 0 }, () => this.olha('oraculo', 'nearest')); },
      cVerso: fe ? this.tres(a.id, A).map((n, i) => ({ rot: 'Carta ' + (i + 1) + ' de 3', tr: 'rotate(' + (i - 1) * 17 + 'deg)', at: i * 0.12 + 's', vai: () => this.tira(a.id, A, n) })) : [] };
  }
  /* busca por tema: aulas e páginas dos livros */
  buscaVals() {
    const s = this.state, q = s.q.trim(), vazia = { bVazio: true, bTem: false, bNada: false, bAulas: [], bLivros: [], bMaisA: false, bMaisL: false }; if (s.tela !== 'busca') return vazia;
    const base = { bq: s.q, bMuda: (ev) => this.setState({ q: ev.target.value, mais: 0 }), bLimpa: () => this.setState({ q: '', mais: 0 }), bTemas: Busca.TEMAS.map((t, i) => ({ t: t.t, ic: t.ic, c: COR7[i % 7], vai: () => { if (document.activeElement) document.activeElement.blur(); this.setState({ q: t.t, mais: 0 }); if (this.el) this.el.scrollTop = 0; } })) };
    if (this.bq !== q) { this.bq = q; this.br = q.length > 1 ? Busca.acha(q) : null; } const r = this.br; if (!r) return Object.assign(vazia, base);
    const nA = s.mais & 1 ? 20 : 5, nL = s.mais & 2 ? 20 : 5, pgs = (l) => 'p. ' + l.join(', ');
    return Object.assign(base, { bVazio: false, bTem: r.aulas.length + r.livros.length > 0, bNada: !(r.aulas.length + r.livros.length), bTemA: r.aulas.length > 0, bTemL: r.livros.length > 0, bResumo: r.aulas.length + r.livros.length ? (r.aulas.length === 1 ? '1 aula' : r.aulas.length + ' aulas') + ' e ' + (r.livros.length === 1 ? '1 capítulo' : r.livros.length + ' capítulos') : '',
      bAulas: r.aulas.slice(0, nA).map(({ j, f, cap }) => ({ n: j + 1, t: OR[j].t, ic: SIMB[TEMA[j][0]], c: TOM[TEMA[j][0]] || COR80[j], d: f ? '“' + f[0] + '”' : TEMA[j][1], p: f ? AULAS[j].l + ', p. ' + f[1] : cap ? L.find((b) => b[0] === cap.id)[1] + ', ' + pgs(cap.pg) : '', ok: !!s.feita[OR[j].id], rot: 'Aula ' + (j + 1) + ': ' + OR[j].t, vai: () => this.vai({ tela: 'aula', aula: OR[j].id, veio: 'busca' }) })),
      bLivros: r.livros.slice(0, nL).map((l) => { const i = L.findIndex((b) => b[0] === l.id); return { t: l.cap, l: L[i][1], c: COR7[i], pg: pgs(l.pg), vai: () => this.vai({ tela: 'livro', livro: l.id, veio: 'busca' }) }; }),
      bMaisA: r.aulas.length > nA, bMaisL: r.livros.length > nL, verA: () => this.setState({ mais: s.mais | 1 }), verL: () => this.setState({ mais: s.mais | 2 }) });
  }
  renderVals() {
    const s = this.state, tela = s.tela, abre = (id) => () => this.vai({ tela: 'aula', aula: id });
    const xp = xpDe(s), nv = Math.floor(xp / 250) + 1, seq = s.seq;
    const feitas = OR.filter((a) => s.feita[a.id]).length, faltam = 80 - feitas, at = OR.find((a) => !s.feita[a.id]) || OR[79];
    const dt = new Date(); dt.setDate(dt.getDate() + Math.ceil(faltam / s.ritmo * 7));
    const fim = dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    
    const alt = subiu(s), nn = Math.min(79, alt), corN = COR80[nn], eC = tela === 'caminho';
    const galhos = !eC ? [] : OR.map((a, j) => {
      const ok = !!s.feita[a.id], cur = a.id === at.id && !s.voo;
      return { j, t: a.t, n: j + 1, ic: SIMB[TEMA[j][0]], icc: ok || cur ? TOM[TEMA[j][0]] || COR80[j] : '#d9d5e2', lin: ok || cur ? COR80[j] : '#ffffff', bd: cur ? COR80[j] : ok ? COR80[j] + '99' : 'rgba(255,255,255,.26)', foto: 'fotos/' + (j + 1) + '.jpg', fs: a.t.length > 44 ? 14 : 16, br: ok || cur ? 1 : 0.72, toca: cur, fu: cur ? COR80[j] + '2e' : ok ? COR80[j] + '1f' : 'rgba(255,255,255,.05)', sc: ok || cur ? COR80[j] : '#c2becb', rot: 'Aula ' + (j + 1) + ' de 80: ' + a.t, abre: abre(a.id), tem: !!AULAS[j], ck: this.chk('feita', a.id, 'aula ' + (j + 1) + ', ' + a.t), gr: 'Aula ' + (j + 1) + ': perguntas, carta e resumo', icp: ok || cur ? COR80[j] : '#e6e3ec', partes: this.partes(j) };
    }).slice(Math.max(0, s.foco - 1), s.foco + 4);
    const cheia = tela === 'entrada', ar = { off: '', r: RAI }; COR7.forEach((c, i) => { ar['g' + i] = ''; ar['t' + i] = TRO[i] || ''; ar['o' + i] = cheia || alt >= NC[i] ? 1 : 0.16; });
    if (cheia || tela === 'avanco') GAL.forEach((d, j) => { if (cheia || s.feita[OR[j].id]) ar['g' + Math.round(j / 79 * 6)] += d; else ar.off += d; });
    const a = OR.find((x) => x.id === s.aula) || at, c = CAP[a.id], cp = c && achaCap(c), q = a.sec[0] && SEC[a.sec[0]], e3 = estr(s, a.id), ne = e3.filter(Boolean).length, ja = OR.indexOf(a), AU = AULAS[ja], pv = s.prova && s.prova.id === a.id ? s.prova : null, nt = s.nota[a.id], ca = TOM[TEMA[ja][0]] || COR80[ja];
    const passo = (on, o) => Object.assign({ on, b: on ? 'transparent' : '#ffffff', bk: on ? '#ffffff' : '#08080b', bb: on ? COR80[OR.indexOf(a)] : '#ffffff', link: false, quiz: false, prova: false, botao: true }, o);
    const ps = [passo(e3[0], { h: 'Assista à palestra', s: (a.d ? hm(a.d) + ' de vídeo' : 'Vídeo na plataforma'), x: 30, link: true, bt: e3[0] ? '✓  Assistida' : 'Já assisti', vai: () => this.ganha('feita', a.id, a.id) })];
    if (AU) { if (s.parte) ps.length = 0; if (s.parte === 'quiz') ps.push(passo(e3[1], { h: 'Questionário', s: '', x: 20, prova: !!pv, botao: false })); }
    else if (q) ps.push(passo(e3[1], { h: 'Responda sem olhar', s: 'Pense primeiro. Depois veja a resposta.', x: 20, quiz: true, bt: e3[1] ? 'Conferida' : 'Ver a resposta do livro', vai: () => this.ganha('conf', a.id, a.id) }));
    else ps.push(passo(e3[1], { h: 'Explique em voz alta', s: 'Conte a ideia principal como se ensinasse a alguém.', x: 20, bt: e3[1] ? 'Explicada' : 'Já expliquei', vai: () => this.ganha('conf', a.id, a.id) }));
    const pg = { quiz: ['conf', 'questionário'], carta: ['cartaF', 'carta'], mapa: ['mapaF', 'resumo e mapa mental'] }[s.parte];
    const au = Object.assign(this.provaVals(pv, AU), this.cartaVals(a, AU), this.mapaVals(AU), { temCk: !!pg && !!AU, ck: pg ? this.chk(pg[0], a.id, pg[1] + ' da aula ' + (ja + 1)) : {}, tematica: !!AU && !!AU.t, resT: AU && AU.t ? 'Resumo do tema' : 'Resumo da aula', inteira: !s.parte, temPartes: !s.parte && !!AU, partes: this.partes(ja), pCarta: s.parte === 'carta', pMapa: s.parte === 'mapa', icMapa: IC.mapa, ne, ca, ic: SIMB[TEMA[ja][0]], tema: TEMA[ja][1], c: COR80[OR.indexOf(a)], t: a.t, onde: s.parte ? 'Aula ' + (ja + 1) : 'Aula ' + (ja + 1) + ' de 80', stTx: ne === 2 ? 'Aula completa' : ja === 79 ? 'A última aula do caminho' : 'Depois desta, ' + (ja === 78 ? 'falta 1 aula' : 'faltam ' + (79 - ja) + ' aulas'), passos: ps, foto: 'fotos/' + (ja + 1) + '.jpg', link: 'https://www.cursosheliocouto.com.br/m/lessons/caminho-das-palestras-1?classId=' + CURSO(ja),
      q: q ? q[2] : '', r: q ? q[3] : '', qf: q ? 'Mentes In-Formadas, ' + q[0] + ', p. ' + q[1] : '',
      temCap: !!cp && !s.parte, livro: cp ? cp[0][1] : '', cap: cp ? cp[1][0] : '', pg: cp ? cp[1][1] : '', verLivro: () => { if (cp) this.vai({ tela: 'livro', livro: cp[0][0] }); } });
    const cont = (b) => b[2].filter((x, i) => s.lido[b[0] + i]).length;
    const capTot = L.reduce((t, b) => t + b[2].length, 0), capLidos = L.reduce((t, b) => t + cont(b), 0);
    const capa = (i) => ({ c: COR7[i], fc: COR7[i] + '3d', ros: ROS[i] });
    const livros = L.map((b, i) => Object.assign(capa(i), { t: b[1], pc: cont(b) / b[2].length * 100, sub: cont(b) + ' de ' + b[2].length, abre: () => this.vai({ tela: 'livro', livro: b[0] }) }));
    const marcado = (on) => ({ on, op: on ? 1 : 0, bg: on ? '#ffffff' : 'transparent' });
    const B = L.find((b) => b[0] === s.livro), nb = cont(B);
    const lv = Object.assign(capa(L.indexOf(B)), { t: B[1], pc: nb / B[2].length * 100, sub: nb === B[2].length ? 'Livro completo' : 'Faltam ' + (B[2].length - nb) + ' de ' + B[2].length + ' capítulos',
      caps: B[2].map((x, i) => Object.assign(marcado(!!s.lido[B[0] + i]), { t: x[0], p: x[1], rot: 'Capítulo lido: ' + x[0], marca: () => this.ganha('lido', B[0] + i), temAula: !!x[2], abre: x[2] ? abre(x[2]) : null })) });
    const pre = s.aba === 'filmes' ? 'f' : 'l', nInd = (p) => Object.keys(s.ind).filter((z) => z[0] === p && s.ind[z]).length;
    const lista = (pre === 'f' ? HF : HL).map((x, i) => Object.assign(marcado(!!s.ind[pre + i]), { t: x[0], a: x[1], marca: () => this.ganha('ind', pre + i) }));
    const semC = OR.find((x) => s.feita[x.id] && !s.conf[x.id]) || at;
    const h1 = OR.find((x) => x.id === s.hj.feita), h2 = OR.find((x) => x.id === s.hj.conf), mA = h1 || at, mC = h2 || semC;
    const missoes = [{ t: 'Assistir a uma palestra', s: mA.t, x: '+30 XP', ok: !!h1, ck: () => this.checa('feita', mA.id), abre: abre(mA.id) }, { t: 'Responder às perguntas', s: mC.t, x: '+20 XP', ok: !!h2, ck: () => this.checa('conf', mC.id), abre: AULAS[OR.indexOf(mC)] ? () => this.parte(mC.id, 'quiz') : abre(mC.id) }].map((m) => Object.assign(m, { bg: m.ok ? '#ffffff' : 'transparent', op: m.ok ? 1 : 0, rot: 'Feito: ' + m.t, x: m.ok ? 'Feito' : m.x }));
    const pcT = Math.round(feitas / 80 * 100), ei = EST.reduce((r, z, i) => pcT >= z[0] ? i : r, 0);
    const est = { n: EST[ei][1], d: EST[ei][2], p: EST[ei + 1] ? 'Próximo estágio: ' + EST[ei + 1][1] : 'Você chegou ao último estágio' };
    const nQz = conta(s.nota), dez = Object.keys(s.nota).some((k) => s.nota[k][1] === 10);
    const med = [['Primeira palestra', feitas >= 1], ['5 palestras', feitas >= 5], ['Primeiro questionário', nQz >= 1], ['10 questionários', nQz >= 10], ['Primeiro filme', nInd('f') >= 1], ['Primeiro centro', alt >= 13], ['7 dias seguidos', seq >= 7], ['Nota 10', dez], ['Meio da árvore', feitas >= 40], ['20 palestras', feitas >= 20], ['Quinto centro', alt >= 67], ['Iluminação', feitas === 80]];
    const medalhas = med.map(([l, on], i) => ({ l, d: ROS[(i * 3 + 1) % 7], c: on ? COR7[i % 7] : '#ffffff', o: on ? 1 : 0.3, t: on ? '#f4f2ef' : '#bcb8c6' }));
    const N = [['hoje', 'Hoje'], ['caminho', 'Caminho'], ['livros', 'Estante'], ['avanco', 'Árvore']];
    const pai = { aula: 'caminho', livro: 'livros', busca: 'livros' }[tela] || tela, fez = s.semana[(new Date().getDay() + 6) % 7];
    const fe = Object.assign({ g: 0, t: '', s: '', x: '' }, s.festa);
    return { ...this.buscaVals(), eBusca: tela === 'busca', irBusca: () => { this.vai({ tela: 'busca', q: '', mais: 0 }); this.setState({}, () => { const b = document.getElementById('busca'); if (b) b.focus({ preventScroll: true }); }); }, fDias: seq, fRot: (seq === 1 ? '1 dia seguido' : seq + ' dias seguidos') + (fez ? '' : ', falta o passo de hoje'), fCor: !seq ? '#a5a2b0' : fez ? '#ffb04a' : '#d99a6c', fOp: seq ? (fez ? 0.9 : 0.35) : 0, irHoje: () => this.vai({ tela: 'hoje' }), rolo: this.rolo, cv: this.cv, cor: tela === 'aula' ? COR80[OR.indexOf(a)] : corN, H: ALT, corH: corN + '55', cv3: this.cv3, camada: this.camada, galhos, ar, luz: faltam ? (faltam === 1 ? 'Falta 1 palestra' : 'Faltam ' + faltam + ' palestras') + ' até a iluminação.' : 'Você chegou à iluminação.', topoTx: faltam ? 'O topo da árvore. Faltam ' + faltam + '.' : 'Você chegou ao topo.', ondeEstou: () => this.sobe(true), okArvore: () => this.okArvore(), okO: s.voo || alt >= 80 ? 0 : 1, luzRot: alt >= 80 ? 'Iluminação' : 'Já assisti: ' + OR[nn].t, temVolta: !!s.volta, popY: eC ? 126 : 74, longe: Math.abs(s.foco - nn) > 1, foraC: !eC, volta: () => this.desfaz(), dentro: tela !== 'entrada' && !s.festa, eEntrada: tela === 'entrada', eCaminho: tela === 'caminho', eSubida: tela === 'caminho' && !s.festa, guia: guiar(s) && !s.voo && !s.pop && faltam > 0, sobeUm: () => this.sobeUm(), seta: !guiar(s) && Loja.ensina() && !s.voo && !s.pop && faltam > 0, frRef: this.frRef, numA: nn + 1, faltaB: faltam ? (faltam === 1 ? 'falta 1' : 'faltam ' + faltam) : 'caminho completo', eHoje: tela === 'hoje', eAula: tela === 'aula', eLivros: tela === 'livros', eLivro: tela === 'livro', eAvanco: tela === 'avanco',
      som: s.som, somD: s.som ? 'M3 10V14M7.500 6V18M12 3V21M16.500 7V17M21 10V14' : 'M3 12V12.100M7.500 12V12.100M12 12V12.100M16.500 12V12.100M21 12V12.100', tocaSom: () => this.tocaSom(!s.som), entrar: () => { if (!Loja.pronto()) return; this.tocaSom(true); this.vai({ tela: 'caminho' }, 'raiz'); },
      espera: !Loja.pronto(), entraTx: Loja.pronto() ? (feitas ? 'Continuar a subir' : 'Começar a subir') : 'Abrindo a sua árvore…', seqH: seq === 1 ? '1 dia em sequência' : seq ? seq + ' dias em sequência' : 'Comece a sua sequência', sinc: Loja.sinc(), alerta: (window.trilhaSync && window.trilhaSync.msg()) || '', contaRef: this.contaRef, musRef: this.musRef, temRev: s.rever.length + s.relem.length > 0, revTx: !s.rever.length ? 'Tudo relembrado' : s.rever.length === 1 ? '1 palestra' : s.rever.length + ' palestras',
      rever: OR.filter((x) => s.relem.includes(x.id) || s.rever.slice(0, 5).includes(x.id)).map(({ id, t }) => { const on = s.relem.includes(id); return { t, on, bg: on ? '#ffffff' : 'transparent', op: on ? 1 : 0, rot: 'Relembrei: ' + t, abre: abre(id), vai: () => { Loja.marca('rev', id, !on); this.setState(Loja.foto()); if (!on) this.mostra('+10 XP'); } }; }),
      xp, nv, seq, xpPc: xp % 250 / 2.5, faltam, fim, au, livros, lv, lista, missoes, misOk: missoes.filter((m) => m.ok).length, est, pcT, medalhas, medOk: med.filter((m) => m[1]).length, medTot: med.length, capTot, capLidos,
      atual: { t: at.t, c: corN, onde: 'Aula ' + (nn + 1) + ' de 80' }, abreAtual: abre(at.id), irCaminho: () => this.vai(s.parte && s.de === 'aula' ? { tela: 'aula', aula: a.id } : { tela: s.veio || (s.parte && s.de === 'hoje' ? 'hoje' : 'caminho') }), irLivros: () => this.vai({ tela: s.veio || 'livros' }),
      temPop: !!s.pop, pop: s.pop, temFesta: !!s.festa, festa: Object.assign({ c: COR7[fe.g], d: CEN[fe.g] }, fe, { vai: () => this.setState({ festa: null }) }),
      abas: [['helio', 'Do Hélio'], ['ind', 'Indicados'], ['filmes', 'Filmes']].map(([id, l]) => ({ l, on: s.aba === id, bg: s.aba === id ? '#ffffff' : 'transparent', c: s.aba === id ? '#ffffff' : '#bcb8c6', vai: () => this.setState({ aba: id }) })), abaHelio: s.aba === 'helio', abaLista: s.aba !== 'helio',
      seqTx: fez ? 'A chama está acesa. Até amanhã.' : seq ? 'Um passo hoje mantém a chama acesa.' : 'Um passo hoje acende a chama.',
      ondaSem: (() => { let d = 'M0 50'; for (let x = 1; x <= 350; x += 1.5) { const i = Math.floor(x / 50), on = !!s.semana[i], e = Math.sin(Math.PI * (x % 50) / 50); d += 'L' + x.toFixed(1) + ' ' + (50 - e * e * (on ? 30 + (i * 7) % 13 : 2.5) * Math.sin(x * 0.7)).toFixed(1); } return d; })(),
      falta: [['Palestras', feitas, 80], ['Questionários', Math.min(nQz, Object.keys(AULAS).length), Object.keys(AULAS).length], ['Capítulos da estante', capLidos, capTot], ['Livros indicados', nInd('l'), HL.length], ['Filmes', nInd('f'), HF.length]].map(([l, n, t]) => ({ l, n: 'faltam ' + (t - n) + ' de ' + t, pc: n / t * 100 })),
      ritmos: [2, 3, 5, 7].map((n) => ({ l: n, on: s.ritmo === n, bg: s.ritmo === n ? '#ffffff' : 'transparent', cor: s.ritmo === n ? '#08080b' : '#ffffff', vai: () => { Loja.ritmo(n); this.setState(Loja.foto()); } })),
      nav: N.map(([id, l]) => ({ l, on: pai === id, cor: pai === id ? '#08080b' : '#ffffff', bg: pai === id ? '#ffffff' : 'transparent', vai: () => this.vai({ tela: id }) })) };
  }
}

Mini.monta(new Component(), document.getElementById('molde'), document.getElementById('app'));
