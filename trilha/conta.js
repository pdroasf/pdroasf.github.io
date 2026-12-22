/* ---------- conta e sincronização (Supabase) ---------- */
(()=>{
const SB_URL='https://ulpeomnrbzbnclfebwmy.supabase.co',SB_KEY='sb_publishable_r8OEWnJ6PdIpkxSkVO3ZZw_CJ-lMRBn',TAB='trilha_docs',LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
/* link pessoal da música: quem abre por ele sempre vê em que conta está */
const CONV=(/^#m=([\w-]{20,})$/.exec(location.hash)||[])[1]||'';
const uid=get('trilha-uid'),email=get('trilha-email')||'';
const clone=v=>JSON.parse(JSON.stringify(v));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const voltar=()=>location.origin+location.pathname;
const recarrega=()=>{try{if(location.hash||location.search)history.replaceState(null,'',voltar())}catch(e){}location.reload()};

/* biblioteca: carrega sob demanda e tenta de novo se a rede falhar */
let sb=null,libP=null;
function loadLib(){
  if(sb)return Promise.resolve(sb);
  if(libP)return libP;
  return libP=new Promise(res=>{
    const s=document.createElement('script');s.src=LIB;s.async=true;
    s.onload=()=>{try{sb=window.supabase.createClient(SB_URL,SB_KEY);ouveAuth()}catch(e){sb=null}libP=null;res(sb)};
    s.onerror=()=>{libP=null;try{s.remove()}catch(e){}res(null)};
    document.head.appendChild(s);
  });
}
let semSessao=false;
async function client(){
  const c=await loadLib();if(!c)return null;
  let r=null;try{r=await c.auth.getSession()}catch(e){}
  const ok=!!(r&&r.data&&r.data.session&&r.data.session.user.id===uid);
  if(ok)semSessao=false;else if(r&&!r.error)semSessao=true; /* erro de rede não é sessão vencida */
  return ok?c:null;
}

/* estado: cópia do que está na conta + fila de envio guardada no aparelho */
const cache=new Map(),stamp=new Map(),mortos=new Set(),colL={},docL={};
const KO='trilha-out-'+uid;let out={};
if(uid){try{out=JSON.parse(get(KO)||'{}')||{}}catch(e){out={}}Object.keys(out).forEach(p=>{const e=out[p];if(e&&e.v!==null)cache.set(p,e.v)})}
const saveOut=()=>{try{localStorage.setItem(KO,JSON.stringify(out))}catch(e){}};
let real=false,offline=false,falhou=false;
const snapCol=n=>{const p=n+'/',docs=[];cache.forEach((v,k)=>{if(k.startsWith(p))docs.push({id:k.slice(p.length),data:()=>clone(v)})});return{docs,metadata:{fromCache:!real}}};
const snapDoc=p=>{const has=cache.has(p),v=cache.get(p);return{exists:has,data:()=>has?clone(v):undefined,metadata:{fromCache:!real}}};
const chama=(l,s)=>(l||[]).forEach(f=>{try{f(s())}catch(e){console.error(e)}});
function emitPath(p){const i=p.indexOf('/');chama(colL[p.slice(0,i)],()=>snapCol(p.slice(0,i)));chama(docL[p],()=>snapDoc(p))}
function emitAll(){Object.keys(colL).forEach(n=>chama(colL[n],()=>snapCol(n)));Object.keys(docL).forEach(p=>chama(docL[p],()=>snapDoc(p)))}
function status(){try{window.sinc&&window.sinc()}catch(e){}}

/* envio: uma alteração por documento, repetida até a conta confirmar */
let enviando=false;
async function flush(){
  if(enviando)return false;enviando=true;let ok=true;
  try{
    const c=await client();if(!c)return false;
    for(const path of Object.keys(out)){
      const e=out[path];if(!e)continue;
      const r=await c.from(TAB).upsert({user_id:uid,path,data:e.v===null?{}:e.v,deleted:e.v===null},{onConflict:'user_id,path'}).select('updated_at').single();
      if(r.error){ok=false;continue}
      if(r.data&&r.data.updated_at)stamp.set(path,r.data.updated_at);
      if(out[path]===e){delete out[path];saveOut()}
    }
    return ok;
  }catch(e){return false}finally{enviando=false}
}
async function pull(){
  const c=await client();if(!c)throw new Error('sem conexão');
  const l=await c.from(TAB).select('path,updated_at,deleted').eq('user_id',uid);if(l.error)throw l.error;
  const mudou=[],quer=[];
  l.data.forEach(r=>{if(r.deleted)mortos.add(r.path);else mortos.delete(r.path);if(stamp.get(r.path)===r.updated_at)return;if(r.deleted){stamp.set(r.path,r.updated_at);if(!out[r.path]&&cache.has(r.path)){cache.delete(r.path);mudou.push(r.path)}}else quer.push(r.path)});
  for(let i=0;i<quer.length;i+=40){
    const d=await c.from(TAB).select('path,data,updated_at,deleted').eq('user_id',uid).in('path',quer.slice(i,i+40));if(d.error)throw d.error;
    d.data.forEach(r=>aplica(r,mudou));
  }
  return mudou;
}
function aplica(r,mudou){
  const t0=Date.parse(stamp.get(r.path)||''),t1=Date.parse(r.updated_at||'');
  if(t0&&t1&&t1<t0)return;
  stamp.set(r.path,r.updated_at);
  if(out[r.path])return;
  if(r.deleted){if(cache.has(r.path)){cache.delete(r.path);mudou.push(r.path)}return}
  if(!cache.has(r.path)||!same(cache.get(r.path),r.data)){cache.set(r.path,r.data);mudou.push(r.path)}
}
/* primeira vez neste aparelho: sobe o que estava guardado só no navegador */
function migra(){
  if(get('trilha-mig-'+uid))return;
  let j=null;try{j=JSON.parse(get('cp1-v1')||'null')}catch(e){}
  const temDados=j&&(Object.values(j.S||{}).some(s=>s&&Object.keys(s).some(k=>s[k]))||Object.keys(j.LIV||{}).length||Object.keys(j.FLM||{}).length||Object.keys((j.LOG&&j.LOG.d)||{}).length);
  if(temDados&&!confirm('Este aparelho já tem progresso da Trilha salvo. Juntar esse progresso à conta '+(nomeConta(email)||'que acabou de entrar')+'?\n\nToque em Cancelar se esse progresso for de outra pessoa.')){
    /* fica guardado à parte, e a conta abre só com o que é dela */
    put('cp1-v1-antes',get('cp1-v1'));put('cp1-v1',null);put('cp1-arv',null);put('cp1-orac',null);put('trilha-mig-'+uid,'1');recarrega();return;
  }
  if(j){
    const add=(p,v)=>{if(!cache.has(p)&&!out[p]&&!mortos.has(p)){cache.set(p,v);out[p]={v}}};
    Object.keys(j.S||{}).forEach(id=>{const s=j.S[id];if(s&&Object.keys(s).some(k=>s[k]))add('aulas/'+id,s)});
    Object.keys(j.LIV||{}).forEach(id=>{if(j.LIV[id])add('livros/'+id,j.LIV[id])});
    if(j.FLM&&Object.keys(j.FLM).length)add('meta/filmes',{f:j.FLM});
    if(j.CFG)add('meta/cfg',j.CFG);
    const L=j.LOG;
    if(L&&['d','p','r'].some(k=>L[k]&&Object.keys(L[k]).length)){
      const R=cache.get('meta/log');
      if(!R)add('meta/log',{d:L.d||{},p:L.p||{},r:L.r||{}});
      else if(!out['meta/log']){
        const M={};['d','p','r'].forEach(k=>{M[k]=Object.assign({},R[k]||{});Object.keys(L[k]||{}).forEach(x=>{M[k][x]=Math.max(Number(M[k][x])||0,Number(L[k][x])||0)})});
        if(!same(M,R)){cache.set('meta/log',M);out['meta/log']={v:M}}
      }
    }
    saveOut();
  }
  put('trilha-mig-'+uid,'1');
}
let ocup=false,denovo=false,tmr=null;
async function sync(){
  if(!uid)return;
  if(ocup){denovo=true;return}
  ocup=true;clearTimeout(tmr);
  try{
    let ok=await flush();
    const mudou=await pull();
    if(!real){migra();real=true;emitAll();if(Object.keys(out).length)ok=await flush()}
    else mudou.forEach(emitPath);
    falhou=!ok;canal();
  }catch(e){falhou=true}
  ocup=false;status();
  if(denovo){denovo=false;sync()}
  else if(falhou||Object.keys(out).length)tmr=setTimeout(sync,navigator.onLine===false?30000:8000);
}
let ch=null;
function canal(){
  if(ch||!sb)return;
  const ev=p=>{const r=p&&p.new;if(!r||r.user_id!==uid||!r.path)return;const m=[];aplica(r,m);m.forEach(emitPath)};
  const f={schema:'public',table:TAB,filter:'user_id=eq.'+uid};
  ch=sb.channel('trilha-'+uid).on('postgres_changes',Object.assign({event:'INSERT'},f),ev).on('postgres_changes',Object.assign({event:'UPDATE'},f),ev)
    .subscribe(st=>{if(st==='CHANNEL_ERROR'||st==='TIMED_OUT')setTimeout(sync,5000)});
}
function write(path,v){
  out[path]={v};saveOut();
  if(v===null)cache.delete(path);else cache.set(path,v);
  clearTimeout(tmr);tmr=setTimeout(sync,150);
  return Promise.resolve();
}
const reg=(mapa,k,cb,snap,agora)=>{(mapa[k]||(mapa[k]=[])).push(cb);if(agora())Promise.resolve().then(()=>{try{cb(snap())}catch(e){console.error(e)}});return()=>{mapa[k]=mapa[k].filter(f=>f!==cb)}};
const db={
  collection:n=>({onSnapshot:cb=>reg(colL,n,cb,()=>snapCol(n),()=>real||(offline&&n==='aulas'))}),
  doc:p=>({onSnapshot:cb=>reg(docL,p,cb,()=>snapDoc(p),()=>real),set:v=>write(p,v),delete:()=>write(p,null)})
};
window.claude={use:n=>{
  if(n!=='db'||!uid)return Promise.resolve(null);
  sync();
  /* sem resposta da conta em 3,5 s: libera o uso com o que está no aparelho */
  setTimeout(()=>{if(!real&&!offline){offline=true;chama(colL.aulas,()=>snapCol('aulas'));status()}},3500);
  return Promise.resolve(db);
}};
window.trilhaSync={msg:()=>{
  if(!uid)return null;
  const pend=Object.keys(out).length;
  if(semSessao&&navigator.onLine!==false&&sb)return 'Sua sessão expirou. Entre de novo para voltar a sincronizar'+(pend?'; as alterações estão guardadas neste aparelho.':'.');
  if((pend&&falhou)||(!real&&offline))return 'Sem conexão com a conta: as alterações ficam guardadas neste aparelho e sobem quando a internet voltar.';
  return null;
}};
window.addEventListener('online',()=>sync());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&real)sync()});

/* ---------- entrar, criar conta, sair ---------- */
function entra(user){put('trilha-dica-inst','1');put('trilha-uid',user.id);put('trilha-email',user.email||'');recarrega()}
let ouvindo=false,recupera=false;
function ouveAuth(){
  if(ouvindo||!sb)return;ouvindo=true;
  sb.auth.onAuthStateChange((ev,s)=>{
    if(ev==='PASSWORD_RECOVERY'){recupera=true;abre('nova');return}
    if(recupera)return;
    if((ev==='SIGNED_IN'||ev==='INITIAL_SESSION')&&s&&s.user&&s.user.id!==uid)setTimeout(()=>entra(s.user),0);
    if(ev==='SIGNED_OUT'&&uid){semSessao=true;status();pinta()}
  });
}
const erro=e=>{const m=String(e&&e.message||e||'');
  if(/invalid login/i.test(m))return 'Usuário ou senha incorretos.';
  if(/not confirmed/i.test(m))return 'Falta confirmar o e-mail: abra o link que enviei para a sua caixa de entrada.';
  if(/rate limit|too many|security purposes/i.test(m))return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.';
  if(/at least|weak|should be/i.test(m))return 'A senha precisa ter pelo menos 6 caracteres.';
  if(/already registered|already been registered/i.test(m))return 'Este e-mail já tem conta. Use “Entrar”.';
  if(/fetch|network|load failed/i.test(m))return 'Sem conexão com a internet. Tente de novo em instantes.';
  return 'Não consegui concluir'+(m?': '+m:'.')};
/* usuário sem e-mail: vira um endereço interno, e a senha ganha um complemento fixo (o servidor exige 6+ caracteres) */
const DOM_U='@pdroasf.github.io',SUF_U='#trilha';
const ehUsu=e=>String(e||'').toLowerCase().endsWith(DOM_U);
const paraEmail=u=>{u=String(u||'').trim().toLowerCase();return u.includes('@')?u:u+DOM_U};
const senhaDe=(e,s)=>ehUsu(e)?s+SUF_U:s;
const nomeConta=e=>ehUsu(e)?String(e).slice(0,-DOM_U.length):e;
const el=id=>document.getElementById(id);
let modo='entrar';
let obrig=false;
function abre(m){
  modo=m||'entrar';const nova=modo==='nova',ja=modo==='ja';el('lgEmailL').style.display=ja||nova?'none':'';el('lgSenha').parentNode.style.display=ja?'none':'';el('lgCriar').hidden=!ja;el('lgCriar').textContent='Entrar com outra conta';obrig=!uid&&!nova&&!get('trilha-semconta');
  el('lgT').textContent=nova?'Definir nova senha':'Sincronizar entre aparelhos';
  el('lgP').textContent=nova?'Escolha a nova senha da sua conta.':'Entre com a mesma conta no computador e no celular e o progresso aparece igual nos dois.';
  el('lgEsq').hidden=nova||ja;
  el('lgEntrar').textContent=nova?'Salvar senha':'Entrar';
  el('lgSenha').autocomplete=nova?'new-password':'current-password';
  if(obrig){el('lgT').textContent='Entre na sua Trilha';el('lgP').textContent='Cada pessoa tem a própria conta. Entre com o seu usuário e senha. Depois é só entrar com a mesma conta no celular e no computador.'}
  if(ja){el('lgT').textContent='Você está na conta '+nomeConta(email);el('lgP').textContent='Este aparelho já entrou com essa conta. Para usar outra, toque em “Entrar com outra conta”. O progresso daqui continua salvo.';el('lgEntrar').textContent='Continuar como '+nomeConta(email)}
  el('lgX').hidden=obrig||ja;
  el('lgMsg').textContent='';el('login').classList.add('on');
  (ja?el('lgEntrar'):nova?el('lgSenha'):el('lgEmail')).focus();
}
const fecha=()=>{if(obrig)return;el('login').classList.remove('on')};
async function acao(tipo){
  const bruto=el('lgEmail').value.trim(),em=modo==='nova'?email:paraEmail(bruto),se0=el('lgSenha').value,se=senhaDe(em,se0),msg=t=>{el('lgMsg').textContent=t};
  if(modo!=='nova'&&(!bruto||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)))return msg('Digite o seu usuário.');
  if(tipo==='esq'&&ehUsu(em))return msg('Para trocar a senha, peça a quem criou o seu usuário. Depois de entrar, use “Trocar senha”.');
  if(tipo!=='esq'&&!se0)return msg('Digite a senha.');
  const bts=[...el('login').querySelectorAll('button')];bts.forEach(b=>b.disabled=true);msg('Um instante…');
  try{
    const c=await loadLib();if(!c)throw new Error('network');
    if(modo==='nova'){const r=await c.auth.updateUser({password:se});if(r.error)throw r.error;recupera=false;entra(r.data.user);return}
    if(tipo==='entrar'){const r=await c.auth.signInWithPassword({email:em,password:se});if(r.error)throw r.error;entra(r.data.user);return}
    if(tipo==='criar'){const r=await c.auth.signUp({email:em,password:se,options:{emailRedirectTo:voltar()}});if(r.error)throw r.error;
      if(r.data.session){entra(r.data.user);return}
      msg('Enviei um link de confirmação para '+em+'. Abra o e-mail, toque no link e depois volte aqui para entrar.')}
    if(tipo==='esq'){const r=await c.auth.resetPasswordForEmail(em,{redirectTo:voltar()});if(r.error)throw r.error;
      msg('Enviei para '+em+' um link para criar uma nova senha.')}
  }catch(e){msg(erro(e))}
  bts.forEach(b=>b.disabled=false);
}
async function sai(b){
  b.disabled=true;b.textContent='Saindo…';
  if(Object.keys(out).length)await Promise.race([flush(),new Promise(r=>setTimeout(r,4000))]);
  try{const c=await loadLib();if(c)await Promise.race([c.auth.signOut({scope:'local'}),new Promise(r=>setTimeout(r,4000))])}catch(e){}
  put('trilha-uid',null);put('trilha-email',null);put('trilha-semconta',null);
  /* já está tudo na conta (ou na fila dela): a próxima pessoa começa com o aparelho limpo */
  if(real){put('cp1-v1',null);put('cp1-arv',null);put('cp1-orac',null)}
  if(CONV)put('trilha-convite',CONV);
  recarrega();
}
function pinta(){
  const c=el('conta');if(!c)return;c.textContent='';
  const bt=(t,id,f)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.id=id;b.textContent=t;b.onclick=f;return b};
  if(uid){const s=document.createElement('span');s.className='mut';s.textContent='Conta: '+(nomeConta(email)||'conectada');c.appendChild(s);
    if(semSessao&&sb)c.appendChild(bt('Entrar de novo','ctEntrar',()=>abre('entrar')));
    else c.appendChild(bt('Trocar senha','ctSenha',()=>abre('nova')));
    c.appendChild(bt('Sair','ctSair',()=>sai(el('ctSair'))))}
  else c.appendChild(bt('Entrar para sincronizar','ctEntrar',()=>abre('entrar')));
  if(typeof Loja==='undefined')return;
  /* backup do progresso: baixar um arquivo e restaurar a partir dele */
  const bx=document.createElement('span');bx.className='backup';bx.style.cssText='margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  const tx=document.createElement('span');tx.className='mut';tx.style.cssText='flex-basis:100%;font-size:13px';tx.textContent='Backup: baixe um arquivo com todo o seu progresso para guardar.';
  const arq=document.createElement('input');arq.type='file';arq.accept='application/json,.json';arq.hidden=true;
  bx.appendChild(tx);
  bx.appendChild(bt('Baixar backup','bkExp',()=>{const nome='trilha-backup-'+(nomeConta(email)||'aparelho').replace(/[^\w.-]+/g,'_')+'-'+new Date().toISOString().slice(0,10)+'.json';
    const u=URL.createObjectURL(new Blob([Loja.backup()],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=nome;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);tx.textContent='Backup baixado: '+nome}));
  bx.appendChild(bt('Restaurar backup','bkImp',()=>arq.click()));
  arq.onchange=()=>{const f=arq.files&&arq.files[0];arq.value='';if(!f)return;const r=new FileReader();
    r.onload=()=>{if(!confirm('Restaurar este backup? O progresso atual desta conta será substituído pelo do arquivo.'))return;
      if(!Loja.restaura(String(r.result))){tx.textContent='Este arquivo não é um backup da Trilha.';return}
      tx.textContent='Backup restaurado. Atualizando…';setTimeout(()=>location.reload(),2000)};r.readAsText(f)};
  bx.appendChild(arq);c.appendChild(bx);
}
function inicia(){
  pinta();
  el('lgEntrar').onclick=()=>modo==='ja'?fecha():acao('entrar');el('lgCriar').onclick=()=>modo==='ja'?sai(el('lgCriar')):acao('criar');el('lgEsq').onclick=()=>acao('esq');el('lgX').onclick=fecha;
  el('lgSenha').addEventListener('keydown',e=>{if(e.key==='Enter')acao('entrar')});
  el('login').addEventListener('click',e=>{if(e.target===el('login')&&!recupera)fecha()});
  if(email)el('lgEmail').value=nomeConta(email);
  el('lgOff').onclick=()=>{put('trilha-semconta','1');obrig=false;el('login').classList.remove('on')};
  if(CONV&&!uid)put('trilha-semconta',null);
  if(CONV&&uid)abre('ja');
  else if(!uid&&!get('trilha-semconta')&&!/type=recovery/.test(location.hash))abre('entrar')
  loadLib().then(c=>{if(!c&&obrig)el('lgOff').hidden=false});
}
window.trilhaSync.pinta=pinta;window.trilhaSync.uid=uid;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
})();

/* logo depois de entrar: como salvar na tela inicial */
(function(){const el=id=>document.getElementById(id);let quer=false;try{quer=localStorage.getItem('trilha-dica-inst')==='1';localStorage.removeItem('trilha-dica-inst')}catch(x){}
  const sa=window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone;if(!quer||sa)return;
  const ua=navigator.userAgent,ios=/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1),and=/android/i.test(ua);let ev=null;
  const P=ios?['Abra este site no <b>Safari</b> (no Chrome do iPhone também funciona).','Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima), na barra de baixo ou ao lado do endereço.','Role as opções e toque em <b>“Adicionar à Tela de Início”</b>.','Toque em <b>Adicionar</b>. O ícone da Trilha aparece na tela inicial.']
    :and?['No <b>Chrome</b>, toque no menu <b>⋮</b> (três pontinhos, no canto de cima).','Toque em <b>“Instalar app”</b> ou <b>“Adicionar à tela inicial”</b>.','Confirme em <b>Instalar</b>. O ícone da Trilha aparece na tela inicial.']
    :['No <b>Chrome</b> ou no <b>Edge</b>, clique no ícone de instalar no fim da barra de endereço (um monitor com seta).','Ou abra o menu <b>⋮</b> e escolha <b>“Instalar Trilha”</b> (no Edge: Aplicativos → Instalar este site como aplicativo).','Pronto: a Trilha abre numa janela própria e ganha atalho no computador.'];
  el('diPassos').innerHTML=P.map(x=>'<li>'+x+'</li>').join('');
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;el('diOk').hidden=false});
  const fecha=()=>el('dicaInst').classList.remove('on');
  el('diX').addEventListener('click',fecha);el('dicaInst').addEventListener('click',e=>{if(e.target.id==='dicaInst')fecha()});
  el('diOk').addEventListener('click',()=>{if(ev){ev.prompt();ev.userChoice.finally(fecha)}});
  setTimeout(()=>el('dicaInst').classList.add('on'),600)})();
