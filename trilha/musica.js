/* Música da subida: só o começo instrumental, em volta contínua, pelo player oficial do YouTube. */
const Musica = (() => {
  const M = { id: 'e181cCI3VW4', ini: 0, fim: 29 };
  let yt = null, ok = false, quer = false, falhou = false, ouve = () => {}, tm = 0, tv = 0;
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
    const cria = () => { try { yt = new YT.Player('ytPl', { width: 280, height: 200, videoId: M.id, playerVars: { start: M.ini, controls: 0, playsinline: 1, rel: 0, disablekb: 1, origin: location.origin }, events: {
      onReady: () => { ok = true; if (quer) toca(); }, onError: falha,
      onStateChange: (e) => { if (e.data === 1) { if (!quer && !el('musica').classList.contains('ver')) { yt.pauseVideo(); return; } quer = true; clearTimeout(tm); cartao(false); ouve(true); } else if (e.data === 0 && quer) { yt.seekTo(M.ini, true); yt.playVideo(); } } } }); } catch (e) { falha(); } };
    if (window.YT && YT.Player) { cria(); return; }
    window.onYouTubeIframeAPIReady = cria; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = falha; document.head.appendChild(s);
  }
  function toca() {
    quer = true; if (falhou) { ouve(false); return; }
    clearTimeout(tm); clearInterval(tv); tv = setInterval(volta, 200);
    if (!ok) { tm = setTimeout(falha, 8000); return; }
    try { yt.unMute(); yt.playVideo(); } catch (e) { falha(); return; }
    /* o iPhone às vezes só libera o som com um toque no próprio vídeo */
    tm = setTimeout(() => { const s = est(); if (quer && s !== 1 && s !== 3) { cartao(true); tm = setTimeout(desiste, 20000); } }, 2500);
  }
  function para() { quer = false; clearTimeout(tm); clearInterval(tv); cartao(false); try { if (ok) yt.pauseVideo(); } catch (e) { /* nada a parar */ } }
  return { prepara, toca, para };
})();
