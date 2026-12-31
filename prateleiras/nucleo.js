// Regras do leitor: juntar linhas em lombadas, comparar com a lista de produtos e emendar os quadros do vídeo.
export const limpar = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/&/g, 'E').replace(/[^A-Z0-9]/g, '');
// o cadastro põe o artigo no fim ("CATALISADOR, O") e recados da edição ("CAPA NOVA", "3ED"); a lombada não
const tituloLimpo = (t) => { let s = ' ' + String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase() + ' ';
  s = s.replace(/\(.*?\)/g, ' ').replace(/[\s\-–]+(CAPA (NOVA|DURA|COMUM)|NOVA (EDICAO|EDIC|ED|CAPA)|ED(ICAO)? (ESPECIAL|REVISTA|DE LUXO|ECON\w*)|\d+\s?[AªÂ]?\s?ED(ICAO)?)\b.*$/, ' ');
  const m = /^(.*?)[,\s]+(OS|AS|UMA|UM|O|A)\s+$/.exec(s) || /^(.*?)(?:,|\s)\s+(OS|AS|UMA|UM|O|A)\s{2,}.*$/.exec(s); return m && m[1].trim() ? m[2] + ' ' + m[1] : s; };
const letrasDe = (s) => limpar(s).length;

// menor nº de erros para encaixar p inteiro em algum trecho de t
export function erros(p, t) {
  const n = t.length; let a = new Uint16Array(n + 1), b = new Uint16Array(n + 1);
  for (let i = 1; i <= p.length; i++) {
    b[0] = i; const c = p.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) { const s = a[j - 1] + (t.charCodeAt(j - 1) === c ? 0 : 1); b[j] = Math.min(s, a[j] + 1, b[j - 1] + 1); }
    [a, b] = [b, a];
  }
  let m = p.length; for (let j = 0; j <= n; j++) if (a[j] < m) m = a[j]; return m;
}
const cabe = (p, t) => (p.length ? 1 - erros(p, t) / p.length : 0);
export function parecido(a, b) { a = limpar(a); b = limpar(b); if (!a || !b) return 0; return a.length < b.length ? cabe(a, b) * (a.length / b.length) ** .3 : cabe(b, a) * (b.length / a.length) ** .3; }

// ---------- lista de produtos ----------
export function montarCatalogo(itens) {
  const L = [], idx = new Map(), U = new Map();
  for (const x of itens) { // o mesmo ISBN pode vir em mais de uma linha: junta o que cada uma sabe
    const k = String(x.isbn ?? '').replace(/\D/g, '') || limpar((x.titulo ?? '') + (x.autor ?? '')), j = U.get(k); if (!j) U.set(k, { ...x }); else { j.autor ||= x.autor; j.editora ||= x.editora; }
  }
  for (const x of U.values()) {
    const isbn = String(x.isbn ?? '').replace(/\D/g, ''), titulo = String(x.titulo ?? '').trim(); if (!titulo) continue;
        const tl = tituloLimpo(titulo), t = limpar(tl) || limpar(titulo), curto = limpar(tl.split(/\s[-–]\s|[:(]/)[0]);
    const aut = String(x.autor ?? '').split(/;|\/| e |,\s*(?=\S+\s\S)/i)[0].trim(); let ps = aut.split(',').reverse().join(' ').split(/\s+/).filter((p) => p.length > 1);
    const r = { isbn, titulo, autor: x.autor || '', editora: x.editora || '', estoque: x.estoque ?? null, t, c: curto.length >= 4 ? curto : t, a: limpar(ps.join('')), s: limpar(ps[ps.length - 1] || '') };
    L.push(r);
  }
  L.forEach((r, i) => { const g = new Set(); for (const s of [r.t, r.a]) for (let k = 0; k + 3 <= s.length; k++) g.add(s.slice(k, k + 3)); for (const x of g) { let l = idx.get(x); if (!l) idx.set(x, l = []); l.push(i); } });
  return { L, idx, n: L.length };
}

/** linhas: textos de uma lombada. Devolve os melhores livros com nota de 0 a 1. */
export function procurar(cat, textos, quantos = 6) {
  const P = textos.map(limpar).filter((x) => x.length >= 2), junto = P.join(''); if (junto.length < 3 || !cat?.n) return [];
  const pts = new Map(), vis = new Set();
  for (const s of P) for (let k = 0; k + 3 <= s.length; k++) { const g = s.slice(k, k + 3); if (vis.has(g)) continue; vis.add(g); const l = cat.idx.get(g); if (!l) continue; const w = Math.log(1 + cat.n / l.length); for (const i of l) pts.set(i, (pts.get(i) || 0) + w); }
  const cand = [...pts].map(([i, p]) => [i, p / Math.sqrt(12 + cat.L[i].t.length + cat.L[i].a.length)]).sort((a, b) => b[1] - a[1]).slice(0, 150);
  const inv = [...P].reverse().join(''), base = [junto, ...(P.length > 1 ? [inv] : [])];
  const res = cand.map(([i]) => {
    const r = cat.L[i]; let sT = 0;
    for (const b of base) sT = Math.max(sT, cabe(r.t, b), r.c !== r.t ? cabe(r.c, b) - (r.c.length < 7 ? .15 : .03) : 0);
    // cadastro cortado ou subtítulo que não está na lombada: a linha lida cabe dentro do título
    for (const p of P) if (p.length >= 9) sT = Math.max(sT, cabe(p, r.t) * Math.min(1, .55 + .45 * p.length / Math.min(r.t.length, 20)) - .04);
    // só o começo do título saiu legível
    if (r.t.length >= 16) for (const b of base) { const x = cabe(r.t.slice(0, 11), b); if (x > .85) sT = Math.max(sT, x * .8); }
    let sA = null; if (r.a.length >= 4) { sA = Math.max(...base.map((b) => cabe(r.a, b)), r.s.length >= 5 ? Math.max(...base.map((b) => cabe(r.s, b))) - .08 : 0); }
    // quanto do que foi lido o livro explica
    const alvo = r.t + '|' + r.a + '|' + limpar(r.editora); let ex = 0; for (const p of P) ex += Math.max(0, cabe(p, alvo)) * p.length; ex /= junto.length;
    const curto = Math.max(0, (9 - r.c.length) * .035);
    const aj = (s) => Math.max(0, (s - .45) / .55); // abaixo de ~45% é acaso
    let nota = sA == null ? .82 * aj(sT) + .18 * aj(ex) - curto : .74 * aj(sT) + .16 * aj(sA) + .1 * aj(ex) - (aj(sA) > .6 ? 0 : curto);
    // título ilegível, autor claro: mostra os livros do autor como sugestão
    if (sA >= .85 && r.a.length >= 8 && nota < .34) nota = Math.min(.34, .3 + .1 * sT);
    nota += .1 * sT * Math.min(1, r.t.length / 40); // entre dois que servem, vale o título mais completo
    return { r, nota, sT, sA };
  }).filter((x) => x.nota > .12).sort((a, b) => b.nota - a.nota || (b.r.estoque || 0) - (a.r.estoque || 0));
  return res.slice(0, quantos);
}

export const mesmoTitulo = (a, b) => { const x = a.t.slice(0, 26), y = b.t.slice(0, 26); return Math.min(x.length, y.length) >= .7 * Math.max(x.length, y.length) && (x.startsWith(y) || y.startsWith(x)); };
/** outras edições do mesmo título, com ISBN diferente */
export const edicoes = (cands) => (cands.length ? cands.filter((x) => x !== cands[0] && x.r.isbn !== cands[0].r.isbn && ((mesmoTitulo(x.r, cands[0].r) && x.nota > cands[0].nota - .12) || (x.r.t.includes(cands[0].r.t) && x.sT > .6))).length : 0);
/** ok = pode confiar; conferir = há palpite; sem = nada parecido */
export function julgar(cands) {
  const a = cands[0]; if (!a) return 'sem';
  // título mais curto que cabe dentro do escolhido ("MENTE" em "MENTE ABERTA") não é concorrente
  const b = cands.find((x) => !mesmoTitulo(x.r, a.r) && !(a.sT >= .8 && x.r.t.length < a.r.t.length - 3)), folga = a.nota - (b ? b.nota : 0);
  if (a.sT >= .74 && a.nota >= .55 && folga >= .1) return 'ok';
  return a.nota >= .4 ? 'conferir' : 'sem';
}

// ---------- linhas -> lombadas de um quadro ----------
const med = (v) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const eixo = (l, y) => l.x + (Math.abs(l.uy) > .3 ? l.ux / l.uy : 0) * (y - l.y);

export function lombadas(linhas, W, H, cat) {
  let ls = linhas.filter((l) => Math.abs(l.uy) > .75 && letrasDe(l.txt) >= 2 && !(l.conf < .6 && letrasDe(l.txt) < 4));
  const longas = ls.filter((l) => l.L > H * .12); if (!longas.length) return [];
  // fica só com a prateleira principal do quadro (a de baixo e a de cima aparecem cortadas)
  const topo = Math.min(...longas.map((l) => l.y - l.L / 2)), pes = longas.map((l) => l.y + l.L / 2).sort((a, b) => a - b), base = pes[Math.floor((pes.length - 1) * .9)];
  ls = ls.filter((l) => l.y > topo - H * .05 && l.y < base + H * .03);
  const yr = med(longas.map((l) => l.y)), alt = med(longas.map((l) => l.A));
  // mesma lombada = mesma reta, uma depois da outra
  const G = ls.sort((a, b) => b.L - a.L).map((l) => [l]);
  const dist = (a, b) => { const y = (a.y + b.y) / 2; return Math.abs(eixo(a, y) - eixo(b, y)); };
  const sobre = (a, b) => (Math.min(a.y + a.L / 2, b.y + b.L / 2) - Math.max(a.y - a.L / 2, b.y - b.L / 2)) / Math.min(a.L, b.L);
  for (;;) {
    let m = null;
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
      const lim = .5 * Math.max(alt * .8, Math.min(alt * 1.3, Math.max(G[i][0].A, G[j][0].A))); let d = 1e9, ok = true;
      for (const a of G[i]) for (const b of G[j]) { d = Math.min(d, dist(a, b)); if (sobre(a, b) > .25) ok = false; }
      if (ok && d < lim && (!m || d < m.d)) m = { i, j, d };
    }
    if (!m) break; G[m.i].push(...G[m.j]); G.splice(m.j, 1);
  }
  const faz = (g) => {
    g.sort((a, b) => a.y - b.y); const p = g.reduce((s, l) => s + l.L, 0); const c = procurar(cat, g.map((l) => l.txt));
    return { linhas: g, x: g.reduce((s, l) => s + eixo(l, yr) * l.L, 0) / p, y0: Math.min(...g.map((l) => l.y - l.L / 2)), y1: Math.max(...g.map((l) => l.y + l.L / 2)), A: Math.max(...g.map((l) => l.A)), txt: g.map((l) => l.txt).join(' | '), cands: c, st: julgar(c), forca: p };
  };
  let S = G.map(faz).sort((a, b) => a.x - b.x);
  // título em duas linhas na mesma lombada: junta se o livro fica mais certo com as duas
  for (let i = 0; i + 1 < S.length;) {
    const a = S[i], b = S[i + 1], perto = b.x - a.x < 1.05 * Math.max(a.A, b.A, alt); let u = null;
    if (perto && !(a.st === 'ok' && b.st === 'ok')) {
      u = faz([...a.linhas, ...b.linhas]); const n = Math.max(a.cands[0]?.nota || 0, b.cands[0]?.nota || 0), mesmo = a.cands[0] && b.cands[0] && a.cands[0].r === b.cands[0].r;
      const lixo = (s) => s.st !== 'ok' && (s.forca < H * .16 && b.x - a.x < .8 * alt);
      if (!(u.cands[0] && (u.cands[0].nota > n + .04 || (mesmo && parecido(a.txt, b.txt) < .6))) && !(lixo(a) || lixo(b))) u = null;
      else if (u && u.cands[0] && u.cands[0].nota < n) { const m = a.cands[0]?.nota >= (b.cands[0]?.nota || 0) ? a : b; u.cands = m.cands; u.st = m.st; }
    }
    if (u) { S.splice(i, 2, u); if (i) i--; } else i++;
  }
  // rabisco sem livro parecido: logotipo, etiqueta ou reflexo
  const bom = (s) => s.st === 'ok' || s.forca > H * .13 || (s.cands[0]?.nota || 0) > .45, B = S.filter(bom);
  // ...a não ser que esteja num vão largo entre dois livros: aí é uma lombada que não deu para ler
  const vao = med(B.slice(1).map((s, i) => s.x - B[i].x)) || alt * 1.4;
  for (const s of S) { if (bom(s)) continue; const e = B.filter((b) => b.x < s.x).pop(), d = B.find((b) => b.x > s.x); if (e && d && d.x - e.x > 1.45 * vao && s.x - e.x > .5 * vao && d.x - s.x > .5 * vao) { s.st = 'sem'; s.ilegivel = true; B.splice(B.indexOf(d), 0, s); } }
  return B;
}

// ---------- emendar quadros ----------
const mesmoLivro = (a, b) => (a.st === 'ok' && b.st === 'ok' && a.cands[0].r === b.cands[0].r ? 1 : parecido(a.txt.replace(/\|/g, ''), b.txt.replace(/\|/g, '')));

/** quadros: [{S, W, desloc}] ; desloc = quanto a cena andou desde o quadro anterior (px, + = câmera foi para a direita), ou null */
export function emendar(quadros) {
  let G = [], W0 = 0, limite = 0; const falhas = [];
  for (const [k, q] of quadros.entries()) {
    if (!q.S.length) { if (q.desloc != null) for (const g of G) g.x -= q.desloc; continue; }
    const passo = med(q.S.slice(1).map((s, i) => s.x - q.S[i].x)) || q.W / 14;
    if (G.length) {
      const pares = []; const viz = G.filter((g) => k - g.k <= 2);
      for (const g of viz) for (const s of q.S) { const p = mesmoLivro(g, s); if (p > .62) pares.push([g.x, s.x, p * Math.min(1, letrasDe(s.txt) / 14)]); }
      // o deslocamento que mais pares confirmam, perto do que o vídeo mostrou
      let m = null; const tol = passo * .45;
      for (const c of pares) { const d = c[0] - c[1]; if (q.desloc != null && Math.abs(d - q.desloc) > q.W * .22) continue; let n = 0; const us = []; for (const p of pares) if (Math.abs(p[0] - p[1] - d) < tol) { n += p[2]; us.push(p); } if (q.desloc != null) n *= 1.15 - Math.abs(d - q.desloc) / q.W; if (!m || n > m.n) m = { n, us }; }
      let f;
      if (m && m.n > .8) {
        const mx = m.us.reduce((s, p) => s + p[0], 0) / m.us.length, my = m.us.reduce((s, p) => s + p[1], 0) / m.us.length; let a = 0, b = 0; for (const p of m.us) { a += (p[0] - mx) * (p[1] - my); b += (p[0] - mx) ** 2; }
        const e = m.us.length >= 3 && b > (q.W * .15) ** 2 ? Math.max(.85, Math.min(1.18, a / b)) : 1; f = (x) => my + (x - mx) * e;
      } else if (q.desloc != null && Math.abs(q.desloc) < q.W * .8) { f = (x) => x - q.desloc; falhas.push(k); }
      else { const fim = Math.max(...G.map((g) => g.x)), ini = q.S[0].x; f = (x) => x - fim + ini - passo; falhas.push(k); }
      for (const g of G) g.x = f(g.x);
    }
    const livres = new Set(q.S), us = [];
    for (const g of G) for (const s of q.S) { const d = Math.abs(g.x - s.x); if (d < passo * .75) us.push([d / passo - .45 * mesmoLivro(g, s), g, s]); }
    us.sort((a, b) => a[0] - b[0]); const feito = new Set();
    for (const [c, g, s] of us) {
      if (feito.has(g) || !livres.has(s) || c > .32) continue; feito.add(g); livres.delete(s);
      g.x = s.x; g.k = k; g.vistas.push({ k, s });
      const na = g.cands[0]?.nota || 0, nb = s.cands[0]?.nota || 0, borda = Math.min(s.x, q.W - s.x) < passo * .7;
      if ((s.st === 'ok') > (g.st === 'ok') || ((s.st === 'ok') === (g.st === 'ok') && nb > na + (borda ? .15 : 0))) Object.assign(g, { txt: s.txt, cands: s.cands, st: s.st, melhor: { k, s }, forca: s.forca, A: s.A });
    }
    for (const s of livres) G.push({ x: s.x, k, txt: s.txt, cands: s.cands, st: s.st, A: s.A, forca: s.forca, melhor: { k, s }, vistas: [{ k, s }] });
    G.sort((a, b) => a.x - b.x);
  }
  // cada lombada aparece em vários quadros: vale o livro que soma mais nas vistas
  for (const g of G) {
    const V = g.vistas.map((v) => v.s), M = new Map(), F = Math.max(...V.map((s) => s.forca)); let tot = 0;
    for (const s of V) { const p = (s.forca / F) ** 2; tot += p; for (const c of s.cands) { const m = M.get(c.r) || { r: c.r, soma: 0, nota: 0, sT: 0 }; m.soma += c.nota * p; if (c.nota > m.nota) Object.assign(m, { nota: c.nota, sT: c.sT, sA: c.sA, v: s }); M.set(c.r, m); } }
    const L = [...M.values()].map((m) => ({ ...m, pt: .5 * m.nota + .5 * m.soma / tot })).sort((a, b) => b.pt - a.pt); if (!L.length) continue;
    g.cands = L.slice(0, 5); g.txt = L[0].v.txt; g.melhor = { s: L[0].v }; g.st = V.some((s) => s.st === 'ok' && s.cands[0].r === L[0].r) ? 'ok' : julgar(L) === 'sem' ? 'sem' : 'conferir';
    if (g.st === 'sem') { const m = V.reduce((a, b) => (a.forca >= b.forca ? a : b)); g.txt = m.txt; g.melhor = { s: m }; }
  }
  const passoG = med(G.slice(1).map((g, i) => g.x - G[i].x)), noVao = (g) => { const i = G.indexOf(g); return g.vistas.some((v) => v.s.ilegivel) && G[i - 1] && G[i + 1] && G[i + 1].x - G[i - 1].x > 1.45 * passoG; };
  // visto uma vez só, sem livro reconhecido, colado em outro: ruído
  const n = quadros.length; G = G.filter((g) => g.st === 'ok' || noVao(g) || n < 3 || g.vistas.length > 1 || (g.cands[0]?.nota || 0) > .4 || g.forca > 400);
  // vão bem maior que os vizinhos: pode ter livro que não apareceu
  for (let i = 1; i < G.length; i++) { const v = []; for (let j = Math.max(1, i - 3); j <= Math.min(G.length - 1, i + 3); j++) if (j !== i) v.push(G[j].x - G[j - 1].x); if (v.length > 2 && G[i].x - G[i - 1].x > 1.6 * med(v)) G[i].vao = true; }
  return { G, falhas };
}

/** Próximo nome: P.AUTOAJUDA 09 -> P.AUTOAJUDA 10 */
export const proximo = (n) => { const m = /^(.*?)(\d+)(\D*)$/.exec(n || ''); return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, '0') + m[3] : n || ''; };

/** Linhas do Excel: exemplares iguais e seguidos viram uma linha só ("2 a 4") */
export function linhasExcel(nome, livros) {
  const out = []; let pos = 0;
  for (const l of livros) {
    const n = l.n || 1, ini = pos + 1; pos += n; const u = out[out.length - 1];
    if (u && l.isbn && u.isbn === l.isbn && u.st === l.st) { u.fim = pos; u.q += n; continue; }
    out.push({ ini, fim: pos, q: n, ...l });
  }
  return out.map((u) => [nome, u.ini === u.fim ? String(u.ini) : `${u.ini} a ${u.fim}`, u.titulo || '', u.autor || '', u.editora || '', u.q, u.isbn || '', { ok: u.ed ? 'Reconhecido, conferir a edição' : 'Reconhecido', certo: 'Conferido', conferir: 'A conferir', sem: 'Não identificado' }[u.st], u.txt || '']);
}
