// Lê a lista de produtos (CSV ou Excel do SimpleSet) e gera o Excel das prateleiras. Tudo no aparelho.
import { unzipSync, zipSync, strFromU8, strToU8 } from './vendor/fflate.js';
const xml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const nCol = (r) => { let n = 0; for (const c of r.replace(/\d+/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
const textos = (s) => xml([...s.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((x) => x[1]).join(''));

export function lerXlsx(buf) {
  const z = unzipSync(buf, { filter: (f) => /\.(xml|rels)$/.test(f.name) }), t = (p) => (z[p] ? strFromU8(z[p]) : '');
  const ss = [...t('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textos(m[1]));
  return Object.keys(z).filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).map((n) => [...t(n).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) => {
    const l = []; for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([A-Z]+\d+)"/.exec(c[1])?.[1], tp = /\bt="([^"]+)"/.exec(c[1])?.[1], b = c[2] || '', v = /<v>([\s\S]*?)<\/v>/.exec(b)?.[1] ?? '';
      l[ref ? nCol(ref) : l.length] = tp === 's' ? ss[+v] ?? '' : tp === 'inlineStr' ? textos(b) : xml(v);
    } return Array.from(l, (x) => x ?? '');
  }));
}
function lerCsv(buf) {
  let s; try { s = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { s = new TextDecoder('windows-1252').decode(buf); }
  s = s.replace(/^\ufeff/, ''); const cab = s.slice(0, s.indexOf('\n') + 1 || undefined), sep = [';', '\t', ','].sort((a, b) => cab.split(b).length - cab.split(a).length)[0];
  const L = []; let l = [], c = '', q = false;
  for (let i = 0; i < s.length; i++) { const x = s[i]; if (q) { if (x === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { l.push(c); c = ''; } else if (x === '\n') { l.push(c.replace(/\r$/, '')); L.push(l); l = []; c = ''; } else c += x; }
  if (c || l.length) { l.push(c); L.push(l); } return L;
}
const sem = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
const isbnTxt = (v) => { let s = String(v ?? '').trim(); if (/^\d(\.\d+)?E\+?\d+$/i.test(s)) s = Number(s).toFixed(0); return s.replace(/\.0+$/, '').replace(/\D/g, ''); };

/** Devolve [{isbn,titulo,autor,editora,estoque}] ou lança uma mensagem para a pessoa. */
export function lerProdutos(buf) {
  let abas; try { abas = buf[0] === 0x50 && buf[1] === 0x4b ? lerXlsx(buf) : [lerCsv(buf)]; } catch { throw new Error('Não consegui abrir este arquivo. Envie o CSV ou o Excel do SimpleSet.'); }
  let m = [];
  for (const L of abas) for (let i = 0; i < Math.min(12, L.length); i++) {
    const h = L[i].map(sem), ach = (...rs) => { for (const r of rs) { const k = h.findIndex((x) => r.test(x)); if (k >= 0) return k; } return -1; };
    const cI = ach(/^ISBN/, /EAN|COD.*BARRA/, /^CODIGO/), cT = ach(/^TITULO/, /^DESCRI/, /^PRODUTO/, /^LIVRO/), cA = ach(/^AUTOR/), cE = ach(/^EDITORA/, /^FORNECEDOR/), cQ = ach(/^ESTOQUE PROPRIO/, /^ESTOQUE/), cC = ach(/CONSIGNAD/);
    if (cI < 0 || cT < 0) continue;
    const o = L.slice(i + 1).map((r) => ({ isbn: isbnTxt(r[cI]), titulo: String(r[cT] ?? '').trim(), autor: cA < 0 ? '' : String(r[cA] ?? '').trim(), editora: cE < 0 ? '' : String(r[cE] ?? '').trim(), estoque: cQ < 0 ? null : (+String(r[cQ]).replace(',', '.') || 0) + (cC < 0 ? 0 : +String(r[cC]).replace(',', '.') || 0) })).filter((x) => x.titulo && x.isbn.length >= 8);
    if (o.length > m.length) m = o; break;
  }
  if (!m.length) throw new Error('Não achei as colunas de ISBN e título. Use o Relatório de Estoque do SimpleSet em CSV, ou um Excel com essas colunas.');
  return m;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
/** abas: [{nome, linhas, cor?:(linha)=>nº do estilo}] */
export function gerarXlsx(abas) {
  const C = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', S = 'http://schemas.openxmlformats.org/', f = {};
  f['[Content_Types].xml'] = `${C}<Types xmlns="${S}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  f['_rels/.rels'] = `${C}<Relationships xmlns="${S}package/2006/relationships"><Relationship Id="rId1" Type="${S}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  f['xl/workbook.xml'] = `${C}<workbook xmlns="${S}spreadsheetml/2006/main" xmlns:r="${S}officeDocument/2006/relationships"><sheets>${abas.map((a, i) => `<sheet name="${esc(a.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`;
  f['xl/_rels/workbook.xml.rels'] = `${C}<Relationships xmlns="${S}package/2006/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${S}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${abas.length + 1}" Type="${S}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const fill = (c) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/></patternFill></fill>`;
  f['xl/styles.xml'] = `${C}<styleSheet xmlns="${S}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('E3E8F0')}${fill('FFF1C9')}${fill('FBD9D3')}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf numFmtId="49" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf numFmtId="49" fillId="3" applyFill="1" applyNumberFormat="1"/><xf numFmtId="49" fillId="4" applyFill="1" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  abas.forEach((a, i) => {
    const w = []; for (const l of a.linhas) l.forEach((v, j) => { w[j] = Math.max(w[j] || 8, Math.min(55, String(v ?? '').length + 2)); });
    const rows = a.linhas.map((l, r) => { const s = r ? a.cor?.(l) || 0 : 1; return `<row r="${r + 1}">${l.map((v, c) => (v === '' || v == null ? '' : typeof v === 'number' ? `<c r="${col(c)}${r + 1}" s="${s}"><v>${v}</v></c>` : `<c r="${col(c)}${r + 1}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`)).join('')}</row>`; }).join('');
    f[`xl/worksheets/sheet${i + 1}.xml`] = `${C}<worksheet xmlns="${S}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x, j) => `<col min="${j + 1}" max="${j + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${a.linhas.length > 1 ? `<autoFilter ref="A1:${col(a.linhas[0].length - 1)}${a.linhas.length}"/>` : ''}</worksheet>`;
  });
  return zipSync(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
