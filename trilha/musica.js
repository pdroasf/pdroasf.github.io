/* Música da subida: só o começo instrumental, em volta contínua. Toca o arquivo que a pessoa escolheu, guardado
   só no aparelho dela, ou o player oficial do YouTube. */
const Musica = (() => {
  const M = { id: 'e181cCI3VW4', ini: 0, fim: 29 };
  let yt = null, ok = false, quer = false, falhou = false, ouve = () => {}, tm = 0, tv = 0, au = null, url = '', aviso = '', lugar = null, criou = false;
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
    try { yt.setVolume(Math.round(80 * Math.max(0.05, Math.min(1, (t - M.ini + 0.3) / 1.5, (M.fim - t) / 2.5)))); } catch (e) { /* o iPhone não deixa */ }
  }
  function prepara(f) {
    ouve = f; el('musicaX').onclick = desiste;
    Promise.race([guarda('readonly', (o) => o.get('m')), new Promise((x) => setTimeout(x, 2500))]).then((v) => { if (v) monta(v); }).catch(() => { /* sem arquivo: segue o YouTube */ }).then(() => { pinta(); if (!au) youtube(); else if (quer) toca(); });
  }
  /* a música da pessoa fica no IndexedDB deste aparelho e nunca é enviada */
  function guarda(modo, faz) {
    return new Promise((sim, nao) => {
      const b = indexedDB.open('trilha-musica', 1); b.onupgradeneeded = () => b.result.createObjectStore('m'); b.onerror = () => nao(b.error);
      b.onsuccess = () => { const t = b.result.transaction('m', modo), q = faz(t.objectStore('m')); t.oncomplete = () => { b.result.close(); sim(q.result); }; t.onerror = t.onabort = () => { b.result.close(); nao(t.error); }; };
    });
  }
  function monta(wav) {
    solta(); url = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    au = new Audio(url); au.loop = true; au.preload = 'auto'; au.onplaying = () => { if (quer) { ouve(true); pinta(); } else au.pause(); }; au.onpause = pinta;
  }
  function solta() { if (au) { au.onplaying = au.onpause = null; au.pause(); au = null; } if (url) URL.revokeObjectURL(url); url = ''; }
  /* recorta os primeiros segundos, com entrada e saída suaves já gravadas, porque o iPhone não deixa o site mudar o volume */
  function recorta(b) {
    const R = b.sampleRate, n = Math.min(b.length, Math.round(M.fim * R)), v = new DataView(new ArrayBuffer(44 + n * 4)), tx = (p, t) => { for (let i = 0; i < t.length; i++) v.setUint8(p + i, t.charCodeAt(i)); };
    tx(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); tx(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, R, true); v.setUint32(28, R * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); tx(36, 'data'); v.setUint32(40, n * 4, true);
    const e = b.getChannelData(0), d = b.numberOfChannels > 1 ? b.getChannelData(1) : e;
    for (let i = 0; i < n; i++) { const g = 26000 * Math.min(1, i / R / 1.5, (n - i) / R / 2.5); v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, e[i])) * g, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, d[i])) * g, true); }
    return v.buffer;
  }
  async function usa(arq) {
    aviso = 'Preparando a música…'; pinta();
    try {
      const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, dados = await arq.arrayBuffer();
      const wav = recorta(await new Promise((s, n) => { const p = new C(2, 1, 44100).decodeAudioData(dados, s, n); if (p && p.catch) p.catch(n); }));
      const tocava = quer; para(); monta(wav); aviso = 'A sua música já é a da subida.';
      try { await guarda('readwrite', (o) => o.put(wav, 'm')); } catch (e) { aviso = 'A música toca agora, mas não coube na memória do aparelho. Será preciso escolher de novo na próxima vez.'; }
      if (tocava) toca();
    } catch (e) { aviso = 'Não consegui abrir esse arquivo. Tente um MP3 ou M4A.'; }
    pinta();
  }
  async function larga() {
    const tocava = quer; para(); solta(); aviso = '';
    try { await guarda('readwrite', (o) => o.delete('m')); } catch (e) { /* nada guardado */ }
    youtube(); if (tocava) toca(); pinta();
  }
  function pinta() {
    if (!lugar) return; lugar.textContent = '';
    const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = aviso || (au ? 'Tocando a sua música, sem anúncio.' : 'Hoje toca pelo YouTube, que pode pôr anúncio. Escolha o arquivo da música e ela toca sem anúncio. O arquivo fica só neste aparelho.');
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.wav'; i.id = 'musArq'; i.hidden = true; i.onchange = () => { if (i.files[0]) usa(i.files[0]); };
    const bt = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; b.onclick = f; return b; };
    lugar.append(p, i, bt(au ? 'Trocar música' : 'Escolher música', () => i.click())); if (au && au.paused) lugar.append(bt('Ouvir agora', toca)); if (au) lugar.append(bt('Voltar ao YouTube', larga));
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
    if (au) { clearTimeout(tm); clearInterval(tv); const a = au.play(); if (a && a.catch) a.catch(() => { if (quer) ouve(false); }); return; }
    if (falhou) { ouve(false); return; }
    clearTimeout(tm); clearInterval(tv); tv = setInterval(volta, 200);
    if (!ok) { tm = setTimeout(falha, 8000); return; }
    try { yt.unMute(); yt.playVideo(); } catch (e) { falha(); return; }
    /* o iPhone às vezes só libera o som com um toque no próprio vídeo */
    tm = setTimeout(() => { const s = est(); if (quer && s !== 1 && s !== 3) { cartao(true); tm = setTimeout(desiste, 20000); } }, 2500);
  }
  function para() { quer = false; clearTimeout(tm); clearInterval(tv); cartao(false); if (au) au.pause(); try { if (ok) yt.pauseVideo(); } catch (e) { /* nada a parar */ } }
  return { prepara, toca, para, painel };
})();
