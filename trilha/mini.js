/* Motor de tela da Trilha: lê o molde (#molde), troca {{campos}} pelos valores e atualiza só o que mudou.
   Entende <sc-if value>, <sc-for list as>, onClick, onChange e ref. */
class DCLogic {
  constructor(props) { this.props = props || {}; }
  setState(o, cb) {
    Object.assign(this.state, typeof o === 'function' ? o(this.state) : o);
    if (cb) (this._cb || (this._cb = [])).push(cb);
    if (this._espera || !this._pinta) return;
    this._espera = true;
    Promise.resolve().then(() => { this._espera = false; this._pinta(); });
  }
}
const Mini = (() => {
  const RE = /\{\{([\w.]+)\}\}/g;
  let conta = 0;
  const valor = (c, esc) => c.split('.').reduce((v, k) => (v == null ? undefined : v[k]), esc);
  const texto = (partes, esc) => (partes.length === 1 && partes[0].c ? valor(partes[0].c, esc) : partes.map((p) => (p.c ? valor(p.c, esc) : p)).join(''));
  const corta = (s) => { const r = []; let i = 0; s.replace(RE, (m, c, j) => { if (j > i) r.push(s.slice(i, j)); r.push({ c }); i = j + m.length; }); if (i < s.length) r.push(s.slice(i)); return r; };
  function le(no) {
    const id = ++conta;
    if (no.nodeType === 3) return no.data.trim() ? { id, tx: corta(no.data) } : null;
    if (no.nodeType !== 1) return null;
    const t = no.localName, filhos = [...no.childNodes].map(le).filter(Boolean), campo = (n) => no.getAttribute(n).slice(2, -2);
    if (t === 'sc-if') return { id, se: campo('value'), filhos };
    if (t === 'sc-for') return { id, lista: campo('list'), nome: no.getAttribute('as'), filhos };
    const fixo = [], vivo = [], ev = {}; let ref = null;
    [...no.attributes].forEach((a) => {
      const n = a.name.toLowerCase();
      if (n === 'ref') ref = campo(a.name);
      else if (n === 'onclick') ev.click = campo(a.name);
      else if (n === 'onchange') ev.input = campo(a.name);
      else if (a.value.includes('{{')) vivo.push([a.name, corta(a.value)]);
      else fixo.push([a.name, a.value]);
    });
    return { id, no, fixo, vivo, ev, ref, filhos };
  }
  const abre = (lista, esc, ch, r) => {
    for (const m of lista) {
      if (m.se) { if (valor(m.se, esc)) abre(m.filhos, esc, ch, r); }
      else if (m.lista) (valor(m.lista, esc) || []).forEach((it, i) => { const e = Object.create(esc); e[m.nome] = it; abre(m.filhos, e, ch + '.' + i, r); });
      else r.push([m.id + ch, m, esc]);
    }
    return r;
  };
  function cria(m) {
    if (m.tx) return { m, el: document.createTextNode(''), ant: null };
    const el = m.no.cloneNode(false), v = { m, el, ant: {}, fil: new Map(), h: {} };
    ['ref', 'onclick', 'onchange', ...m.vivo.map((x) => x[0])].forEach((n) => el.removeAttribute(n));
    Object.keys(m.ev).forEach((e) => el.addEventListener(e, (x) => v.h[e] && v.h[e](x)));
    return v;
  }
  function tira(v) { if (v.fil) v.fil.forEach(tira); if (v.rf) { v.rf(null); v.rf = null; } }
  function pinta(v, esc, ch, refs) {
    const { m, el } = v;
    if (m.tx) { const t = texto(m.tx, esc), s = t == null ? '' : String(t); if (s !== v.ant) { v.ant = s; el.data = s; } return; }
    for (const [n, p] of m.vivo) {
      const x = texto(p, esc);
      if (n === 'value') { if (el.value !== String(x == null ? '' : x)) el.value = x == null ? '' : x; continue; }
      if (n === 'disabled') { el.disabled = !!x; continue; }
      const s = x == null ? '' : String(x); if (v.ant[n] !== s) { v.ant[n] = s; el.setAttribute(n, s); }
    }
    for (const e in m.ev) v.h[e] = valor(m.ev[e], esc);
    if (m.filhos.length) junta(el, v.fil, m.filhos, esc, ch, refs);
    if (m.ref) { const f = valor(m.ref, esc); if (f && !v.rf) { v.rf = f; refs.push([f, el]); } }
  }
  function junta(pai, atual, moldes, esc, ch, refs) {
    const novos = abre(moldes, esc, ch, []), vivos = new Set(novos.map((n) => n[0]));
    atual.forEach((v, k) => { if (!vivos.has(k)) { tira(v); v.el.remove(); atual.delete(k); } });
    let ant = null;
    for (const [k, m, e] of novos) {
      let v = atual.get(k); if (!v) { v = cria(m); atual.set(k, v); }
      const lugar = ant ? ant.nextSibling : pai.firstChild; if (v.el !== lugar) pai.insertBefore(v.el, lugar);
      pinta(v, e, k.slice(String(m.id).length), refs); ant = v.el;
    }
  }
  return {
    monta(comp, molde, pai) {
      const moldes = [...molde.content.childNodes].map(le).filter(Boolean), atual = new Map(); let ja = false;
      comp._pinta = () => {
        const refs = []; junta(pai, atual, moldes, comp.renderVals(), '', refs); refs.forEach(([f, el]) => f(el));
        const cb = comp._cb || []; comp._cb = [];
        if (ja) comp.componentDidUpdate && comp.componentDidUpdate(); else { ja = true; comp.componentDidMount && comp.componentDidMount(); }
        cb.forEach((f) => f());
      };
      comp._pinta(); return comp;
    }
  };
})();
