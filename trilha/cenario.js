/* O cenário da árvore. São sete fases, uma por chakra; cada centro concluído acrescenta uma camada, e nenhuma some:
   a mais nova aparece mais, as antigas ficam bem baixas, para a tela descansar a vista e os títulos serem lidos.
   n é a fase com fração: 2,4 = a terceira camada ainda está nascendo. */
const Cenario = (() => {
  const TAU2 = Math.PI * 2, CEU = [['#2a0604', '#0a0203', '#030204'], ['#2b1204', '#120807', '#050308'], ['#33230a', '#191006', '#080604'], ['#04301f', '#062021', '#050b12'], ['#063352', '#081f3b', '#070c1f'], ['#1b1a5c', '#151244', '#0b0928'], ['#432a66', '#2a1d55', '#161238']].map((c) => c.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
  const fr = (i, k) => { const v = Math.sin((i + 1) * k) * 43758.5; return v - Math.floor(v); };
  const EST2 = Array.from({ length: 96 }, (z, i) => [fr(i, 12.9), fr(i, 78.2) * 0.72, 0.5 + fr(i, 37.7) * 1.3, fr(i, 5.3) * TAU2]), BR = Array.from({ length: 46 }, (z, i) => [fr(i, 3.1), fr(i, 9.7), 0.6 + fr(i, 21.3), fr(i, 55.1) * TAU2]);
  /* constelações: cada estrela se liga à vizinha mais próxima */
  const LIG = EST2.slice(0, 34).map((a, i) => { let m = -1, d0 = 0.05; EST2.slice(0, 34).forEach((b, j) => { const d = (a[0] - b[0]) ** 2 * 0.25 + (a[1] - b[1]) ** 2; if (j > i && d < d0) { d0 = d; m = j; } }); return [i, m]; }).filter((x) => x[1] >= 0);
  const mix = (a, b, u) => a.map((x, i) => Math.round(x + (b[i] - x) * u)), rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function pinta(g, W, H, t, n, cam, leve) {
    /* perto do topo a luz do alto já é forte: o sol e a flor baixam para o título ser lido */
    const alto = Math.max(0, 1 - (WMAX - cam) / 700);
    const i0 = Math.min(6, Math.floor(n)), i1 = Math.min(6, i0 + 1), u = n - i0, c = [0, 1, 2].map((z) => mix(mix(CEU[i0][z], CEU[i1][z], u), [7, 7, 12], 0.5)), cor = mix(hex(COR7[i0]), hex(COR7[i1]), u), a = (i) => Math.max(0, Math.min(1, n - i + 1)) , pq = leve ? 0.35 : 0.5, ap = (i) => 0.42 * (1 - 0.7 * Math.max(0, Math.min(1, n - i)));
    /* o céu: a cor da fase sobe da terra */
    const s = g.createLinearGradient(0, H, 0, 0); s.addColorStop(0, rgba(c[0], 1)); s.addColorStop(0.55, rgba(c[1], 1)); s.addColorStop(1, rgba(c[2], 1)); g.globalAlpha = 1; g.fillStyle = s; g.fillRect(0, 0, W, H);
    let V = 1; const lin = (ps, co, l, al) => { g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = co; g.lineWidth = l; g.globalAlpha = al * V; g.stroke(); };
    const X = W / 2, YL = H * 0.17;
    /* 7: a flor de luz se abre no alto e o dia clareia */
    if (a(6) > 0) { V = ap(6); const v = a(6), R = Math.min(W, H) * 0.62, som = 1 - 0.6 * alto; for (let k = 0; k < 3; k++) for (let p = 0; p < 16; p++) { const an = p / 16 * TAU2 + t * (k % 2 ? 0.03 : -0.03) + k * 0.2, r = R * (0.45 + k * 0.28) * v, w = 0.2, q = (z, d) => [X + Math.cos(an + d) * z, YL + Math.sin(an + d) * z]; const A = q(r * 0.55, -w), B = q(r, 0), C = q(r * 0.55, w), O = q(R * 0.1, 0); g.beginPath(); g.moveTo(O[0], O[1]); g.quadraticCurveTo(A[0], A[1], B[0], B[1]); g.quadraticCurveTo(C[0], C[1], O[0], O[1]); g.strokeStyle = k === 1 ? '#ffe3a3' : '#e2c4ff'; g.lineWidth = 1.2; g.globalAlpha = V * v * som * (0.5 - k * 0.12); g.stroke(); } }
    /* 6: estrelas que se ligam */
    if (a(5) > 0) { V = ap(5); const v = a(5), P = EST2.map(([x, y, r, f]) => [x * W, (y * H + cam * 0.02 * r) % (H * 0.74), r, f]); LIG.forEach(([p, q], i) => { if (Math.abs(P[p][1] - P[q][1]) < 130) lin([P[p], P[q]], '#b9bdff', 0.8, v * (0.2 + 0.14 * Math.sin(t * 0.6 + i))); }); P.slice(0, 96 * pq).forEach(([x, y, r, f]) => { g.beginPath(); g.arc(x, y, r, 0, TAU2); g.fillStyle = '#ffffff'; g.globalAlpha = V * v * (0.45 + 0.45 * Math.sin(t * 1.4 + f)); g.fill(); }); }
    /* 3: o sol atrás da luz do alto */
    if (a(2) > 0) { V = ap(2); const v = a(2) * (1 - 0.7 * alto), R = H * 0.46 * v, d = g.createRadialGradient(X, YL, 0, X, YL, R); d.addColorStop(0, 'rgba(255,214,102,.5)'); d.addColorStop(0.35, 'rgba(255,170,60,.16)'); d.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = d; g.globalAlpha = 0.9 * V; g.fillRect(0, 0, W, YL + R); for (let i = 0; i < 20; i++) { const an = i / 20 * TAU2 + t * 0.035, r0 = 46 + 6 * Math.sin(t + i), r1 = r0 + (i % 2 ? 60 : 130) * v * (1 + 0.15 * Math.sin(t * 0.9 + i * 1.7)); lin([[X + Math.cos(an) * r0, YL + Math.sin(an) * r0], [X + Math.cos(an) * r1, YL + Math.sin(an) * r1]], '#ffd76a', 1.1, 0.42 * v); } }
    /* 4: a aurora */
    if (a(3) > 0) { V = ap(3); const v = a(3); [['#4fe08a', 0.36, 0], ['#5fe6d0', 0.27, 2.1], ['#9dffb8', 0.45, 4]].slice(0, leve ? 2 : 3).forEach(([co, y0, f], k) => { const cc = hex(co), base = (x) => H * y0 + 34 * Math.sin(x * 0.012 + t * 0.32 + f) + 16 * Math.sin(x * 0.031 - t * 0.5 + f), alt = (x) => (120 + 46 * Math.sin(x * 0.02 + t * 0.6 + f)) * v; g.beginPath(); for (let x = -8; x <= W + 8; x += 8) x > -8 ? g.lineTo(x, base(x)) : g.moveTo(x, base(x)); for (let x = W + 8; x >= -8; x -= 8) g.lineTo(x, base(x) - alt(x)); const gr = g.createLinearGradient(0, H * y0 + 40, 0, H * y0 - 150); gr.addColorStop(0, rgba(cc, 0.42)); gr.addColorStop(1, rgba(cc, 0)); g.fillStyle = gr; g.globalAlpha = V * v * (0.75 - k * 0.15); g.fill(); const p = []; for (let x = 0; x <= W + 8; x += 8) p.push([x, base(x)]); lin(p, co, 1.4, v * 0.6); }); }
    /* 5: ondas de som que se abrem */
    if (a(4) > 0) { V = ap(4); const v = a(4), Y = H * 0.63; for (let k = 0; k < 4; k++) { const z = (k / 4 + t * 0.03) % 1, r = 30 + z * H * 0.72, m = [], N = 90; for (let i = 0; i <= N; i++) { const an = i / N * TAU2, q = r + 5 * z * Math.sin(an * 24 + t * 1.2 * (k % 2 ? 1 : -1)); m.push([X + Math.cos(an) * q, Y + Math.sin(an) * q * 0.94]); } lin(m, '#6fc4ff', 1.5, v * 0.6 * Math.sin(Math.PI * z)); } }
    /* 2: a água, que reflete a luz */
    if (a(1) > 0) { V = ap(1); const v = a(1), y0 = H * 0.735; for (let k = 0; k < 8; k++) { const z = k / 7, y = y0 + (H - y0) * Math.pow(z, 1.5), p = []; for (let x = 0; x <= W + 12; x += 12) p.push([x, y + (2 + 9 * z) * Math.sin(x * (0.034 - 0.018 * z) + t * (1.1 + (k % 3) * 0.2) + k * 1.9) * v]); lin(p, rgba(mix(cor, [255, 220, 180], 0.2), 1), 1 + z, v * (0.24 + 0.34 * z)); const w = (26 + 60 * z) * (0.7 + 0.3 * Math.sin(t * 2 + k * 2.3)), dx = 7 * Math.sin(t * 1.3 + k); lin([[X - w + dx, y], [X + w + dx, y]], '#ffffff', 1.6, v * 0.32 * (1 - z * 0.4)); } }
    /* 1: brasas que sobem da terra */
    { const d = g.createRadialGradient(X, H * 1.04, 0, X, H * 1.04, W * 0.95), p = 0.75 + 0.25 * Math.pow(Math.max(0, Math.sin(t * 1.5)), 4); d.addColorStop(0, rgba(cor, 0.13 * p)); d.addColorStop(1, rgba(cor, 0)); g.fillStyle = d; g.globalAlpha = 1; g.fillRect(0, H * 0.45, W, H * 0.55); BR.slice(0, 46 * pq).forEach(([x, y, r, f]) => { const z = (y + t * 0.035 * r) % 1, px = x * W + 12 * Math.sin(t * 0.8 + f), py = H * (1.02 - z * 0.75); g.beginPath(); g.arc(px, py, 1.5 * r, 0, TAU2); g.fillStyle = rgba(mix(cor, [255, 255, 255], 0.35), 1); g.globalAlpha = 0.4 * Math.sin(Math.PI * z); g.fill(); }); }
    g.globalAlpha = 1;
  }
  /* a chama dos dias seguidos: cresce com a sequência; sem o passo de hoje ela baixa; sem sequência fica só a brasa */
  function chama(g, x, y, s, t, dias, hoje, cor) {
    if (!dias) { for (let i = 0; i < 5; i++) { const z = (t * 0.3 + i / 5) % 1; g.beginPath(); g.arc(x + 14 * Math.sin(i * 2.4 + t) * s, y - (20 + 34 * z) * s, 1.4 * s, 0, TAU2); g.fillStyle = '#c9a08c'; g.globalAlpha = 0.6 * Math.sin(Math.PI * z); g.fill(); } g.globalAlpha = 1; return; }
    const h0 = Math.min(118, 52 + 19 * Math.log(1 + dias)) * (hoje ? 1 : 0.62) * s, w0 = (25 + Math.min(11, dias * 0.7)) * (hoje ? 1 : 0.8) * s;
    [['#ffb45a', 1, 1], [cor, 0.84, 0.8], ['#ffc64a', 0.68, 0.62], ['#fff3cf', 0.46, 0.4]].forEach(([co, kh, kw], k) => {
      const h = h0 * kh * (1 + 0.07 * Math.sin(t * 5 + k * 1.7)), w = w0 * kw, L2 = [], R2 = []; for (let i = 0; i <= 12; i++) { const v = i / 12, b = Math.sin(Math.PI * Math.pow(v, 0.62)) * (1.08 - 0.4 * v), sx = Math.sin(t * 3.4 - v * 4.2 + k * 0.6) * v * v * 9 * s, yy = y + 14 * s - (h + 14 * s) * v; L2.push([x - w * b + sx, yy]); R2.unshift([x + w * b + sx, yy]); }
      g.beginPath(); [...L2, ...R2].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = co; g.globalAlpha = 0.12 + k * 0.05; g.fill(); g.strokeStyle = co; g.lineWidth = 7 * s; g.globalAlpha = 0.05; g.stroke(); g.lineWidth = 1.3 * s; g.globalAlpha = 0.6; g.stroke();
    });
    g.globalAlpha = 1;
  }
  /* o som da árvore: cada fase acrescenta uma voz baixa, por baixo da música */
  function sons(ac, sai, eco, toca) {
    const R = ac.sampleRate, ga = (v) => { const g = ac.createGain(); g.gain.value = v; return g; }, no = (t, f) => { const o = ac.createOscillator(); o.type = t; o.frequency.value = f; o.start(); return o; }, V = Array.from({ length: 7 }, () => { const g = ga(0); g.connect(sai); return g; }); let n = -1, prox = [0, 0, 0, 0];
    const nb = ac.createBuffer(1, R * 5, R), d = nb.getChannelData(0); let m = 0; for (let i = 0; i < d.length; i++) { m = m * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = m * 6; }
    const ru = () => { const b = ac.createBufferSource(); b.buffer = nb; b.loop = true; b.start(0, Math.random() * 4); return b; }, filt = (t, f, q) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
    const ag = filt('bandpass', 620, 0.9), l1 = no('sine', 0.17), a1 = ga(260); l1.connect(a1); a1.connect(ag.frequency); ru().connect(ag); ag.connect(V[1]);
    const acorde = (fs, tipo, k, v) => { const lp = filt('lowpass', 900, 0.4), g = ga(v), l = no('sine', 0.05 + k * 0.013), a = ga(v * 0.45); l.connect(a); a.connect(g.gain); fs.forEach((f) => { const o = no(tipo, f), p = no(tipo, f * 1.004); o.connect(lp); p.connect(lp); }); lp.connect(g); g.connect(V[k]); };
    acorde([146.8, 220], 'triangle', 2, 0.05); acorde([293.7, 370, 440], 'sine', 3, 0.035); acorde([587.3, 740, 880], 'sine', 6, 0.018);
    const ve = filt('highpass', 1800, 0.3); ru().connect(ve); const gv = ga(0.25); ve.connect(gv); gv.connect(V[6]);
    const vol = [0, 0.3, 1, 1, 0, 0, 1];
    return { fase(k) { if (k === n) return; n = k; V.forEach((g, i) => g.gain.setTargetAtTime(i <= k ? vol[i] : 0, ac.currentTime, 1.6)); },
      bate() { const t = ac.currentTime; if (prox[0] < t) { toca(92, 46, t + 0.05, 0.28, 0.5); toca(80, 42, t + 0.4, 0.18, 0.5); prox[0] = t + 4.2; } if (n >= 4 && prox[1] < t) { const f = [293.7, 440, 370, 587.3][Math.floor(Math.random() * 4)]; toca(f, f, t + 0.05, 0.06, 6); toca(f * 2.71, f * 2.71, t + 0.05, 0.016, 3.5); prox[1] = t + 7 + Math.random() * 4; } if (n >= 5 && prox[2] < t) { const f = [1174.7, 1480, 1760, 2349.3][Math.floor(Math.random() * 4)]; toca(f, f, t + 0.05, 0.018, 2.2); prox[2] = t + 1.4 + Math.random() * 2.6; } } };
  }
  const NASCE = ['', 'A água chegou ao caminho', 'O sol nasceu no caminho', 'A aurora se abriu', 'O som virou onda', 'As estrelas acordaram', 'A flor de luz se abriu'];
  return { pinta, chama, sons, NASCE };
})();
