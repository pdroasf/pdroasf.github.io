/* Música da subida, em volta contínua. Ordem: o começo do arquivo escolhido neste aparelho,
   a música cifrada, que toca em toda conta com a chave, e, só sem conta ou sem chave, o player oficial do YouTube. */
const Musica = (() => {
  const M = { id: 'e181cCI3VW4', ini: 0, fim: 29, versao: 4 };
  let yt = null, ok = false, quer = false, falhou = false, ouve = () => {}, tm = 0, tv = 0, tem = false, propria = false, pronto = false, url = '', aviso = '', lugar = null, criou = false;
  /* um tocador só, do começo ao fim: o iPhone libera o som por elemento, no primeiro toque */
  const som = new Audio(), MUDO = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  som.loop = true; som.preload = 'auto'; som.onplaying = () => { if (!tem) return; if (quer) { ouve(true); pinta(); } else som.pause(); }; som.onpause = () => { if (tem) pinta(); };
  const lembra = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } return null; };
  const convite = /^#m=([\w-]{20,})$/.exec(location.hash); if (convite) { lembra('trilha-convite', convite[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { /* só enfeite */ } }
  const el = (i) => document.getElementById(i), cartao = (v) => el('musica').classList.toggle('ver', v);
  const est = () => { try { return yt.getPlayerState(); } catch (e) { return -1; } };
  function falha() { if (falhou) return; falhou = true; clearTimeout(tm); clearInterval(tv); cartao(false); ouve(false); }
  /* fechou ou ignorou o cartão: fica o som da própria Trilha, e o botão de som tenta a música de novo */
  function desiste() { cartao(false); quer = false; clearTimeout(tm); clearInterval(tv); ouve(false); }
  function volta() {
    let t = 0; try { t = yt.getCurrentTime(); } catch (e) { return; }
    if (!quer || est() !== 1) return;
    if (t >= M.fim - 0.3) { yt.seekTo(M.ini, true); return; }
    /* entra e sai suave onde o aparelho deixa mudar o volume */
    try { yt.setVolume(Math.round(5 * Math.max(0.05, Math.min(1, (t - M.ini + 0.3) / 1.5, (M.fim - t) / 2.5)))); } catch (e) { /* o iPhone não deixa */ }
  }
  function prepara(f) {
    ouve = f; el('musicaX').onclick = desiste;
    /* se o aparelho recusou o som, o próximo toque na tela resolve */
    document.addEventListener('click', () => { if (quer && tem && som.paused) som.play().catch(() => { /* fica para o próximo toque */ }); }, true);
    abreMusica();
  }
  /* quem tem conta ouve sempre a música da Trilha: se a internet falhar, tenta de novo, sem passar para o YouTube */
  async function abreMusica() {
    const ate = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(new Error('demorou')), ms))]), espera = (ms) => new Promise((x) => setTimeout(x, ms)), id = window.trilhaSync && window.trilhaSync.uid;
    pronto = false; propria = false; lembra('trilha-yt', null);
    const m = lembra('trilha-convite') ? null : await ate(guarda('readonly', (o) => o.get('m')), 2500).catch(() => null);
    if (m) { monta(baixa(m), 'audio/wav'); propria = true; }
    for (let i = 0; id && !tem; i++) {
      aviso = i ? 'Sem conexão com a música. Tentando de novo…' : 'Carregando a música…'; pinta();
      try { const c = await ate(daConta(), 60000); aviso = aviso.startsWith('Esse link') ? aviso : ''; if (c && !tem) monta(c.dados, c.tipo); break; } catch (e) { await espera(Math.min(30000, 3000 * (i + 1))); }
    }
    pronto = true; pinta(); if (!tem && (id || lembra('trilha-semconta'))) youtube(); if (quer) toca();
  }
  /* subida.bin é a música cifrada, inteira e em versão de fundo: só toca para quem tem a chave. Ela chega por um link pessoal e fica na conta
     de quem abriu, para valer também nos outros aparelhos */
  async function daConta() {
    const id = window.trilhaSync && window.trilhaSync.uid; if (!id) return null;
    const link = lembra('trilha-convite'), guardado = await guarda('readonly', (o) => o.get('c')).catch(() => null);
    if (!link && guardado && guardado.id === id && guardado.n === M.versao) return guardado;
    const d = await window.claude.use('db'), doc = d.doc('meta/musica');
    const k = link || await new Promise((sim) => doc.onSnapshot((s) => sim(s.exists ? s.data().k : null))); if (!k) return null;
    const r = await fetch('subida.bin?v=' + M.versao); if (!r.ok) throw new Error('rede'); const b = await r.arrayBuffer();
    let dados; try {
      const chave = await crypto.subtle.importKey('raw', Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
      dados = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, chave, b.slice(12));
    } catch (e) { if (link) { lembra('trilha-convite', null); aviso = 'Esse link de música não é válido.'; } return null; }
    if (link) { doc.set({ k }); lembra('trilha-convite', null); await guarda('readwrite', (o) => o.delete('m')).catch(() => null); }
    const v = { id, n: M.versao, tipo: 'audio/mpeg', dados }; await guarda('readwrite', (o) => o.put(v, 'c')).catch(() => null); return v;
  }
  /* a música da pessoa fica no IndexedDB deste aparelho e nunca é enviada */
  function guarda(modo, faz) {
    return new Promise((sim, nao) => {
      const b = indexedDB.open('trilha-musica', 1); b.onupgradeneeded = () => b.result.createObjectStore('m'); b.onerror = () => nao(b.error);
      b.onsuccess = () => { const t = b.result.transaction('m', modo), q = faz(t.objectStore('m')); t.oncomplete = () => { b.result.close(); sim(q.result); }; t.onerror = t.onabort = () => { b.result.close(); nao(t.error); }; };
    });
  }
  function monta(dados, tipo) { solta(); url = URL.createObjectURL(new Blob([dados], { type: tipo })); som.src = url; tem = true; }
  function solta() { tem = false; som.pause(); if (url) URL.revokeObjectURL(url); url = ''; }
  /* recorta os primeiros segundos, com entrada e saída suaves já gravadas, porque o iPhone não deixa o site mudar o volume */
  function recorta(b) {
    const R = b.sampleRate, n = Math.min(b.length, Math.round(M.fim * R)), v = new DataView(new ArrayBuffer(44 + n * 4)), tx = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    tx(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, R, true); v.setUint32(28, R * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); tx(36, 'data'); v.setUint32(40, n * 4, true);
    const e = b.getChannelData(0), d = b.numberOfChannels > 1 ? b.getChannelData(1) : e;
    for (let i = 0; i < n; i++) { const g = 5200 * Math.min(1, i / R / 1.5, (n - i) / R / 2.5); v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, e[i])) * g, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, d[i])) * g, true); }
    return v.buffer;
  }
  /* deixa qualquer música escolhida no mesmo volume de fundo da música da Trilha */
  function baixa(wav) {
    const v = new Int16Array(wav, 44), teto = 1100; let p = 0; for (let i = 0; i < v.length; i++) p = Math.max(p, Math.abs(v[i]));
    if (p > teto) { const g = teto / p; for (let i = 0; i < v.length; i++) v[i] = Math.round(v[i] * g); } return wav;
  }
  async function usa(arq) {
    aviso = 'Preparando a música…'; pinta();
    try {
      const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, dados = await arq.arrayBuffer();
      const wav = baixa(recorta(await new Promise((s, n) => { const p = new C(2, 1, 44100).decodeAudioData(dados, s, n); if (p && p.catch) p.catch(n); })));
      const tocava = quer; para(); monta(wav, 'audio/wav'); propria = true; aviso = 'A sua música já é a da subida.';
      try { await guarda('readwrite', (o) => o.put(wav, 'm')); } catch (e) { aviso = 'A música toca agora, mas não coube na memória do aparelho. Será preciso escolher de novo na próxima vez.'; }
      if (tocava) toca();
    } catch (e) { aviso = 'Não consegui abrir esse arquivo. Tente um MP3 ou M4A.'; }
    pinta();
  }
  async function larga() {
    const tocava = quer; para(); solta(); aviso = '';
    try { await guarda('readwrite', (o) => o.delete('m')); } catch (e) { /* nada guardado */ }
    abreMusica(); if (tocava) toca();
  }
  function pinta() {
    if (!lugar) return; lugar.textContent = '';
    const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = aviso || (tem ? propria ? 'Tocando a música que você escolheu.' : 'Tocando a música da Trilha.' : 'Hoje toca pelo YouTube, que pode pôr anúncio. Escolha o arquivo da música e ela toca sem anúncio. O arquivo fica só neste aparelho.');
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.wav'; i.id = 'musArq'; i.hidden = true; i.onchange = () => { if (i.files[0]) usa(i.files[0]); };
    const bt = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.onclick = f; return b; };
    lugar.append(p, i, bt(tem ? 'Trocar música' : 'Escolher música', () => i.click())); if (tem && som.paused) lugar.append(bt('Ouvir agora', toca)); if (propria) lugar.append(bt('Voltar à música da Trilha', larga));
  }
  function painel(e) { lugar = e; if (e) pinta(); }
  function youtube() {
    if (criou) return; criou = true;
    const cria = () => { try { yt = new YT.Player('ytPl', { width: 280, height: 200, videoId: M.id, playerVars: { start: M.ini, controls: 0, playsinline: 1, rel: 0, disablekb: 1, origin: location.origin }, events: {
      onReady: () => { ok = true; if (quer) toca(); }, onError: falha,
      onStateChange: (e) => { if (e.data === 1) { if (!quer && !el('musica').classList.contains('ver')) { yt.pauseVideo(); return; } quer = true; clearTimeout(tm); cartao(false); ouve(true); } else if (e.data === 0 && quer) { yt.seekTo(M.ini, true); yt.playVideo(); } } } }); } catch (e) { falha(); } };
    if (window.YT && YT.Player) { cria(); return; }
    window.onYouTubeIframeAPIReady = cria; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = falha; document.head.appendChild(s);
  }
  function toca() {
    quer = true;
    if (!pronto && !tem) { som.src = MUDO; som.play().catch(() => { /* o próximo toque resolve */ }); return; }
    if (tem) { clearTimeout(tm); clearInterval(tv); const a = som.play(); if (a && a.catch) a.catch(() => { if (quer) ouve(false); }); return; }
    som.pause(); if (falhou) { ouve(false); return; }
    clearTimeout(tm); clearInterval(tv); tv = setInterval(volta, 200);
    if (!ok) { tm = setTimeout(falha, 8000); return; }
    try { yt.unMute(); yt.playVideo(); } catch (e) { falha(); return; }
    /* o iPhone às vezes só libera o som com um toque no próprio vídeo */
    tm = setTimeout(() => { const s = est(); if (quer && s !== 1 && s !== 3) { cartao(true); tm = setTimeout(desiste, 20000); } }, 2500);
  }
  function para() { quer = false; clearTimeout(tm); clearInterval(tv); cartao(false); som.pause(); try { if (ok) yt.pauseVideo(); } catch (e) { /* nada a parar */ } }
  return { prepara, toca, para, painel };
})();
