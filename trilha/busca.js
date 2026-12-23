/* Busca por tema: aulas, frases ditas e páginas dos livros. As páginas vêm de indice.js, que só guarda números. */
const Busca = (() => {
  const dob = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const LI = ['p1', 'p2', 'cu', 't1', 't2', 'mi', 'ni'], SEP = /[^a-z0-9]+/;
  /* palavras que andam juntas: digitar uma também acha as outras, com peso menor */
  const PARES = ['prosperidade dinheiro riqueza abundancia financeiro', 'negocio negocios empresa venda vendas cliente', 'relacionamento relacionamentos casamento namoro parceiro', 'amor amar paixao coracao', 'medo medos ansiedade panico inseguranca', 'ego orgulho vaidade', 'perdao perdoar magoa culpa', 'crenca crencas paradigma paradigmas', 'autossabotagem sabotagem procrastinacao', 'consciencia despertar expansao', 'deus todo criador vacuo divino', 'centelha divina', 'espiritualidade espiritual espirito', 'mediunidade medium canalizacao', 'reencarnacao vidas passadas', 'soltar desapego apego controle', 'matrix ilusao holograma', 'quantica quantico fisica onda particula', 'ressonancia harmonica', 'frequencia vibracao energia', 'arquetipo arquetipos', 'escolha escolhas decisao', 'trabalho profissao carreira emprego', 'familia filhos pais mae pai', 'gratidao agradecer', 'felicidade alegria feliz', 'inveja ciume', 'cocriacao criar cocriador criacao', 'realidade materia', 'emocao emocoes sentimento sentimentos', 'mente pensamento pensamentos', 'inconsciente subconsciente', 'intuicao sexto sentido', 'evolucao crescimento degrau', 'zona conforto', 'paz calma serenidade'].map((x) => x.split(' '));
  const TEMAS = [['Prosperidade', 'moeda'], ['Amor', 'rosa'], ['Medo', ''], ['Ego', ''], ['Soltar', ''], ['Crenças', ''], ['Centelha Divina', ''], ['Perdão', ''], ['Escolhas', ''], ['Intuição', '']].map(([t, s]) => { const i = TEMA.findIndex((x) => (' ' + dob(x[1])).includes(' ' + dob(t))); return { t, ic: SIMB[s || (i >= 0 ? TEMA[i][0] : { Medo: 'chama', Ego: 'olhoRaios' }[t] || 'sol')] || SIMB.sol }; });
  const VAZIAS = new Set('a o as os um uma de do da dos das e em no na nos nas para por com que se ao aos sobre como meu minha quero'.split(' '));
  const raiz = (w) => w.length > 5 ? w.replace(/(oes|aes|ais|eis)$/, '').replace(/s$/, '') : w.replace(/s$/, '');
  let ind = null, pal = null, aul = null;
  const abre = () => { if (ind) return; ind = {}; (typeof INDICE === 'string' ? INDICE : '').split('|').forEach((x) => { const i = x.indexOf('='); ind[x.slice(0, i)] = x.slice(i + 1); }); pal = Object.keys(ind); };
  /* cada aula vira campos com peso: o que está no título vale mais do que o que aparece numa resposta */
  const campos = () => aul || (aul = OR.map((a, j) => { const A = AULAS[j] || { f: [], r: [], m: [], q: [], o: [], c: [] }; return [[12, a.t], [8, TEMA[j][1]], [6, a.sec.join(' ')], ...A.m.map((m) => [4, m[0]]), ...A.f.map((f) => [4, f[0]]), ...A.m.map((m) => [2, m.slice(1).join(' ')]), ...A.r.map((t) => [2, t]), ...A.q.map((q) => [1.5, q[0] + ' ' + q[2]]), ...A.o.map((o) => [1, o[0] + ' ' + o[1]])].map(([p, t]) => [p, ' ' + dob(t).split(SEP).join(' '), t]); }));
  const casa = (t, w) => t.includes(' ' + w);
  /* termos digitados com peso 1; os que andam juntos, 0,45 */
  function termos(q) {
    const ws = dob(q).split(SEP).filter((w) => w.length > 1 && !VAZIAS.has(w)), so = new Map();
    ws.forEach((w) => { const r = raiz(w); if (r.length > 2) PARES.forEach((g) => { if (g.some((x) => raiz(x) === r || (r.length > 4 && x.startsWith(r)))) g.forEach((x) => { const y = raiz(x); if (!so.has(y)) so.set(y, 0.45); }); }); });
    ws.forEach((w) => { const r = raiz(w); [...so.keys()].forEach((k) => { if (k === r) so.delete(k); }); so.set(r, 1); }); return [ws.map(raiz), [...so]];
  }
  const caps = {}; L.forEach((b) => { caps[b[0]] = b[2].map((c, i) => { const [x, y] = c[1].split('–').map(Number); return { i, t: c[0], x, y: y || x, aula: c[2] || 0 }; }); });
  function acha(q) {
    const [dig, ts] = termos(q); if (!dig.length) return null; abre();
    const nc = {};
    ts.forEach(([w, f]) => { const ks = w.length > 3 ? pal.filter((k) => k.startsWith(w) && k.length <= w.length + 4) : pal.filter((k) => k === w); ks.forEach((k) => ind[k].split(';').forEach((b) => { const [bi, ps] = b.split(':'), id = LI[bi]; ps.split(',').forEach((p) => { const [pg, n] = p.split('.').map(Number), c = caps[id].find((z) => pg >= z.x && pg <= z.y); if (!c) return; const e = nc[id + c.i] || (nc[id + c.i] = { id, c, s: 0, p: {} }); e.s += f * (n || 2) * (casa(' ' + dob(c.t), w) ? 2 : 1); e.p[pg] = (e.p[pg] || 0) + f * (n || 2); }); })); });
    const livros = Object.values(nc).map((e) => ({ id: e.id, i: e.c.i, cap: e.c.t, aula: e.c.aula, s: e.s, pg: Object.keys(e.p).map(Number).sort((a, b) => e.p[b] - e.p[a]).slice(0, 4).sort((a, b) => a - b) })).sort((a, b) => b.s - a.s);
    /* o capítulo que transcreve a aula também conta para ela */
    const doCap = {}; livros.forEach((l) => { if (l.aula && !doCap[l.aula]) doCap[l.aula] = l; });
    const aulas = campos().map((c, j) => {
      const v = {}; let s = 0, mel = null, mp = 0;
      c.forEach(([p, t, o]) => { let x = 0; ts.forEach(([w, f]) => { if (casa(t, w)) { x += p * f; if (f === 1) v[w] = 1; } }); s += x; });
      (AULAS[j] ? AULAS[j].f : []).forEach(([t, pg]) => { const d = ' ' + dob(t).split(SEP).join(' '), x = ts.reduce((z, [w, f]) => z + (casa(d, w) ? f : 0), 0); if (x > mp) { mp = x; mel = [t, pg]; } });
      /* com mais de uma palavra, a aula que tem todas vem na frente */
      const cp = doCap[OR[j].id]; return { j, s: s * (0.3 + 0.7 * Math.min(1, Object.keys(v).length / dig.length)) + (cp ? Math.min(14, cp.s * 0.45) : 0), f: mel, cap: cp || null };
    }).filter((x) => x.s >= 2.5).sort((a, b) => b.s - a.s);
    return { aulas, livros };
  }
  return { acha, TEMAS };
})();
