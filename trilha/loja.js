/* Progresso da pessoa. Os nomes e formatos são os mesmos do painel clássico (painel.html), então os dois leem e gravam os mesmos dados:
   aulas/<id>, livros/<id>, meta/filmes, meta/cfg, meta/log. O que é novo aqui (capítulos lidos e ritmo) fica em meta/arvore. */
const Loja = (() => {
  const ORD = [], DUR = {};
  const seg = (s) => { if (!s) return 0; const p = s.split(':').map(Number); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
  F.forEach(([, l]) => l.forEach((a) => { ORD.push(a[0]); DUR[a[0]] = seg(a[1]); }));
  const vazio = () => ({ doneD: '', pos: 0, done: false, sum: false, sumD: '', dur: 0, r0: '', r1: '', r2: '', r3: '', r4: '', rev: 0, revD: '', t: 0 });
  const hoje = (d) => { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const nrm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const S = {}; ORD.forEach((id) => { S[id] = vazio(); });
  let LOG = { d: {}, p: {}, r: {} }, CFG = null, LIV = {}, FLM = {}, ARV = { c: {}, ritmo: 5 };
  const LS = 'cp1-v1', LA = 'cp1-arv', le = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  { const j = le(LS); if (j) { ORD.forEach((id) => { if (j.S && j.S[id]) S[id] = Object.assign(vazio(), j.S[id]); }); if (j.LOG && j.LOG.d) LOG = { d: j.LOG.d, p: j.LOG.p || {}, r: j.LOG.r || {} }; if (j.CFG) CFG = j.CFG; if (j.FLM) FLM = j.FLM; if (j.LIV) LIV = j.LIV; }
    const a = le(LA); if (a) ARV = { c: a.c || {}, ritmo: a.ritmo || 5 }; }
  const local = () => { try { const j = { S, LOG, LIV, FLM }; if (CFG) j.CFG = CFG; localStorage.setItem(LS, JSON.stringify(j)); localStorage.setItem(LA, JSON.stringify(ARV)); } catch (e) { /* sem espaço: a conta continua gravando */ } };

  /* gravação: uma por vez em cada documento */
  let db = null, pronto = false, avisa = () => {}; const fila = {}, tmr = {}, sujo = new Map(), antes = {};
  function grava(k, path, dados) {
    local();
    if (!db) { sujo.set(k, [path, dados]); return; }
    const q = fila[k] || (fila[k] = { busy: false, again: false }); if (q.busy) { q.again = true; return; }
    q.busy = true; const v = dados(), ref = db.doc(path);
    (v === null ? ref.delete() : ref.set(JSON.parse(JSON.stringify(v)))).then(() => { q.err = false; }, () => { q.err = true; }).finally(() => { q.busy = false; if (q.again) { q.again = false; grava(k, path, dados); } });
  }
  const ocupado = (k) => sujo.has(k) || !!tmr[k] || !!(fila[k] && (fila[k].busy || fila[k].again));
  const gAula = (id) => grava(String(id), 'aulas/' + id, () => S[id]), gLog = () => grava('log', 'meta/log', () => LOG), gLiv = (id) => grava('l' + id, 'livros/' + id, () => LIV[id] || null), gFlm = () => grava('flm', 'meta/filmes', () => ({ f: FLM })), gArv = () => grava('arv', 'meta/arvore', () => ARV);

  const dur = (id) => DUR[id] || S[id].dur || 0, visto = (id) => { const s = S[id], d = dur(id); return s.done ? d || s.pos : d ? Math.min(s.pos, d) : s.pos; };
  function mexe(id, fn) { const a = visto(id); fn(S[id]); S[id].t = Date.now(); const dl = visto(id) - a; if (dl) { const k = hoje(); LOG.d[k] = Math.max(0, (LOG.d[k] || 0) + dl); gLog(); } gAula(id); }
  const livDe = (t) => { const k = nrm(t); return Object.entries(LIV).find(([, v]) => v && nrm(v.titulo) === k); };
  const revDue = (id) => { const s = S[id], r = s.rev || 0, b = s.sumD || s.confD; if (!(s.sum || s.conf) || !b || r >= 3) return null; const d = new Date((r === 0 ? b : s.revD || b) + 'T12:00:00'); d.setDate(d.getDate() + [1, 7, 30][r]); return hoje(d); };

  function marca(g, k, on) {
    if (g === 'feita') mexe(k, (s) => {
      if (on) { antes[k] = { pos: s.pos }; s.done = true; s.doneD = hoje(); if (dur(k)) s.pos = dur(k); } else { s.done = false; s.doneD = ''; s.pos = antes[k] ? antes[k].pos : 0; }
    });
    else if (g === 'conf') mexe(k, (s) => { s.conf = !!on; s.confD = on ? hoje() : ''; });
    else if (g === 'res') mexe(k, (s) => { s.sum = !!on; s.sumD = on ? hoje() : ''; if (!on) { s.rev = 0; s.revD = ''; } });
    else if (g === 'cartaF' || g === 'mapaF') mexe(k, (s) => { s[g] = !!on; s[g + 'D'] = on ? hoje() : ''; });
    else if (g === 'rev') mexe(k, (s) => { if (on === false) { s.rev = Math.max(0, (s.rev || 0) - 1); s.revD = s.revA || ''; } else { s.revA = s.revD || ''; s.rev = Math.min(3, (s.rev || 0) + 1); s.revD = hoje(); } });
    else if (g === 'lido') { if (on) ARV.c[k] = 1; else delete ARV.c[k]; gArv(); }
    else if (g === 'ind') {
      const i = +k.slice(1);
      if (k[0] === 'f') { if (on) FLM[i] = hoje(); else delete FLM[i]; gFlm(); return; }
      const e = livDe(HL[i][0]);
      if (e) { e[1].st = on ? 'lido' : 'quero'; gLiv(e[0]); } else if (on) { const id = 'b' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); LIV[id] = { titulo: HL[i][0], autor: HL[i][1] || '', tema: 'Indicação do Hélio', st: 'lido', tot: 0, pg: 0, t: Date.now() }; gLiv(id); }
    }
  }
  /* questionário: guarda a última nota, a melhor e o dia; a primeira vez também conta como parte feita */
  function nota(id, n) { mexe(id, (s) => { s.qz = n; s.qzM = Math.max(n, s.qzM || 0); s.qzD = hoje(); if (!s.conf) { s.conf = true; s.confD = hoje(); } }); }
  function texto(id, campo, v) { S[id][campo] = v; S[id].t = Date.now(); local(); const k = String(id); clearTimeout(tmr[k]); tmr[k] = setTimeout(() => { delete tmr[k]; gAula(id); }, 900); }
  /* ao sair da tela, o que ainda estava sendo digitado vai para a fila de envio */
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Object.keys(tmr).forEach((k) => { clearTimeout(tmr[k]); delete tmr[k]; gAula(k); }); });

  /* retrato do progresso no formato que a tela usa */
  function foto() {
    const o = { feita: {}, conf: {}, res: {}, txt: {}, nota: {}, extra: {}, lido: Object.assign({}, ARV.c), ind: {}, ritmo: ARV.ritmo, revs: 0, outros: 0, rever: [], relem: [], cartaF: {}, mapaF: {} }, hj = hoje(), dias = new Set();
    ORD.forEach((id) => { const s = S[id]; if (s.done) o.feita[id] = 1; if (s.conf) o.conf[id] = 1; if (s.sum) o.res[id] = 1; if (s.cartaF) o.cartaF[id] = 1; if (s.mapaF) o.mapaF[id] = 1; o.txt[id] = s.r1 || ''; if (s.qzD) o.nota[id] = [s.qz, s.qzM]; o.extra[id] = [s.r2, s.r3, s.r4]; o.revs += Math.min(3, s.rev || 0); const r = revDue(id); if (r && r <= hj) o.rever.push(id); else if (s.rev && s.revD === hj) o.relem.push(id); [s.doneD, s.confD, s.qzD, s.sumD, s.revD, s.cartaFD, s.mapaFD].forEach((d) => d && dias.add(d)); });
    [LOG.d, LOG.r].forEach((m) => Object.keys(m || {}).forEach((d) => { if (m[d] > 0) dias.add(d); }));
    const ja = new Set(); HL.forEach((b, i) => { const e = livDe(b[0]); if (e && e[1].st === 'lido') { o.ind['l' + i] = 1; ja.add(e[0]); } }); HF.forEach((m, i) => { if (FLM[i]) o.ind['f' + i] = 1; });
    o.outros = Object.keys(LIV).filter((k) => LIV[k] && LIV[k].st === 'lido' && !ja.has(k)).length;
    const d = new Date(); let n = 0; if (!dias.has(hoje(d))) d.setDate(d.getDate() - 1); while (dias.has(hoje(d))) { n++; d.setDate(d.getDate() - 1); } o.seq = n;
    const g = new Date(); g.setDate(g.getDate() - (g.getDay() + 6) % 7); o.semana = [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = new Date(g); x.setDate(g.getDate() + i); return dias.has(hoje(x)); });
    /* a última feita hoje, para o check de Hoje poder ser desmarcado */
    const ult = (c, d) => ORD.filter((id) => S[id][c] && S[id][d] === hj).sort((a, b) => S[b].t - S[a].t)[0] || 0;
    o.hj = { feita: ult('done', 'doneD'), conf: ult('conf', 'confD'), res: ORD.some((id) => S[id].sum && S[id].sumD === hj) };
    return o;
  }

  function sinc() {
    const erro = Object.values(fila).some((q) => q.err);
    return (window.trilhaSync && window.trilhaSync.msg()) || (!pronto ? 'Carregando seu progresso…' : db ? (erro ? 'Não consegui salvar a última alteração na conta. Ela ficou guardada neste aparelho.' : 'Progresso salvo na sua conta. Abre igual em qualquer aparelho.') : 'Progresso salvo só neste aparelho. Entre com a sua conta para ver o mesmo progresso em outros.');
  }
  window.sinc = () => avisa();
  const libera = () => { if (!pronto) { pronto = true; avisa(); } };
  async function liga(f) {
    avisa = f; const espera = setTimeout(libera, 10000); let d = null;
    try { d = window.claude && await window.claude.use('db'); } catch (e) { /* segue só no aparelho */ }
    if (!d) { clearTimeout(espera); libera(); return; }
    let primeira = true;
    d.collection('aulas').onSnapshot((sn) => {
      sn.docs.forEach((x) => { const v = x.data(); if (S[x.id] && v && !ocupado(x.id)) S[x.id] = Object.assign(vazio(), v); });
      if (primeira) { primeira = false; db = d; const p = [...sujo]; sujo.clear(); p.forEach(([k, [path, dados]]) => grava(k, path, dados)); clearTimeout(espera); pronto = true; }
      local(); avisa();
    });
    const doc = (path, k, usa) => d.doc(path).onSnapshot((s) => { const v = s.exists && !ocupado(k) && s.data(); if (v) { usa(v); local(); } avisa(); });
    doc('meta/filmes', 'flm', (v) => { FLM = Object.assign({}, v.f || {}); });
    doc('meta/cfg', 'cfg', (v) => { CFG = v; });
    doc('meta/log', 'log', (v) => { if (v.d) LOG = { d: Object.assign({}, v.d), p: Object.assign({}, v.p || {}), r: Object.assign({}, v.r || {}) }; });
    doc('meta/arvore', 'arv', (v) => { ARV = { c: Object.assign({}, v.c || {}), ritmo: v.ritmo || 5 }; });
    d.collection('livros').onSnapshot((sn) => { const n = {}; sn.docs.forEach((x) => { const v = x.data(); if (v) n[x.id] = v; }); new Set([...Object.keys(LIV), ...Object.keys(n)]).forEach((id) => { if (ocupado('l' + id)) { if (LIV[id]) n[id] = LIV[id]; else delete n[id]; } }); LIV = n; local(); avisa(); });
  }
  /* a seta que ensina a tocar na luz some depois de três toques neste aparelho */
  let toques = 0; try { toques = +localStorage.getItem('cp1-luz') || 0; } catch (e) { /* sem armazenamento */ }
  const tocouLuz = () => { toques++; try { localStorage.setItem('cp1-luz', toques); } catch (e) { /* sem armazenamento */ } };
  /* o sinal de subir, na raiz, fica até a pessoa subir pelo caminho a primeira vez neste aparelho */
  let subir = true; try { subir = !localStorage.getItem('cp1-subir'); } catch (e) { /* sem armazenamento */ }
  const jaSubiu = () => { subir = false; try { localStorage.setItem('cp1-subir', '1'); } catch (e) { /* sem armazenamento */ } };
  /* backup: um arquivo com todo o progresso, para guardar e restaurar quando quiser */
  const backup = () => JSON.stringify({ app: 'trilha', v: 2, em: new Date().toISOString(), S, LOG, CFG, LIV, FLM, ARV });
  function restaura(txt) {
    let j; try { j = JSON.parse(txt); } catch (e) { return false; }
    if (!j || j.app !== 'trilha' || !j.S) return false;
    ORD.forEach((id) => { S[id] = Object.assign(vazio(), j.S[id] || {}); gAula(id); });
    LOG = j.LOG && j.LOG.d ? { d: j.LOG.d, p: j.LOG.p || {}, r: j.LOG.r || {} } : { d: {}, p: {}, r: {} }; gLog();
    if (j.CFG) { CFG = j.CFG; grava('cfg', 'meta/cfg', () => CFG); }
    Object.keys(LIV).forEach((id) => { if (!(j.LIV || {})[id]) { delete LIV[id]; gLiv(id); } }); LIV = Object.assign({}, j.LIV || {}); Object.keys(LIV).forEach(gLiv);
    FLM = Object.assign({}, j.FLM || {}); gFlm();
    ARV = j.ARV ? { c: j.ARV.c || {}, ritmo: j.ARV.ritmo || 5 } : { c: {}, ritmo: 5 }; gArv();
    local(); return true;
  }
  return { backup, restaura, ensinaSubir: () => subir, jaSubiu, ensina: () => toques < 3, tocouLuz, foto, marca, nota, texto, liga, sinc, pronto: () => pronto, ritmo: (n) => { ARV.ritmo = n; gArv(); } };
})();
