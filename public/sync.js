// Sincronizzazione con il Worker (/api/sync). Funziona solo se c'è un codice salvato su questo dispositivo.
const leggiCodice=()=>{try{return localStorage.getItem('codice')||''}catch{return ''}};
const A32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const nuovoCodice=()=>Array.from(crypto.getRandomValues(new Uint8Array(25)),b=>A32[b%32]).join('').replace(/(.{5})(?=.)/g,'$1-');
const pulito=s=>s.replace(/[-\s]/g,'').toUpperCase();
let inSync=false,inCorso=false,ripeti=false,ritardo;
function stato(t){$('stato-sync').textContent=t}
function programmaSync(){
  if(inSync||!leggiCodice())return;
  clearTimeout(ritardo);ritardo=setTimeout(()=>sincronizza(),800);
}
function applica(j){
  const remote=new Map((Array.isArray(j.voci)?j.voci:[]).filter(valida).map(pulisci).map(v=>[v.id,v]));
  const ordinate=voci.filter(v=>remote.has(v.id)).map(v=>remote.get(v.id));
  const visti=new Set(ordinate.map(v=>v.id));
  for(const v of remote.values())if(!visti.has(v.id))ordinate.push(v); // le nuove arrivano in fondo
  voci=ordinate;
  canc=(Array.isArray(j.canc)?j.canc:[]).filter(c=>c&&typeof c.id==='string'&&Number.isFinite(c.mod));
}
// collega: true = il codice deve esistere già (per un altro dispositivo)
async function sincronizza(collega=false){
  const codice=pulito(leggiCodice());
  if(!codice)return {ok:false};
  if(inCorso){ripeti=true;return {ok:false}}
  inCorso=true;
  const letta=versione;
  try{
    const r=await fetch('/api/sync'+(collega?'?collega=1':''),{method:'POST',headers:{'Authorization':'Bearer '+codice,'Content-Type':'application/json'},body:JSON.stringify({voci,canc})});
    if(r.status===404||r.status===401)return {ok:false,rifiutato:true};
    if(!r.ok)throw new Error(r.status);
    const j=await r.json();
    if(versione!==letta)ripeti=true; // nel frattempo è cambiato qualcosa: si riprova con i dati nuovi
    else{
      inSync=true;applica(j);salva();inSync=false;mostra();
      stato('Sincronizzato alle '+new Date().toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}));
    }
    return {ok:true};
  }catch{stato('Non sincronizzato: controlla la connessione.');return {ok:false}}
  finally{inSync=false;inCorso=false;if(ripeti){ripeti=false;programmaSync()}}
}
function aggiornaSync(){
  const c=leggiCodice();
  $('sync-senza').hidden=!!c;$('sync-con').hidden=!c;
  $('sync-mostra').textContent=c;$('feed-box').hidden=true;$('sync-errore').textContent='';
  $('sync-scollega').textContent='Scollega questo dispositivo';
}
$('apri-sync').onclick=()=>{chiudiMenu();aggiornaSync();$('sync').showModal();$('titolo-sync').focus({preventScroll:true});if(leggiCodice())sincronizza()};
$('chiudi-sync').onclick=()=>$('sync').close();
$('sync-crea').onclick=async()=>{
  try{localStorage.setItem('codice',nuovoCodice())}catch{$('sync-errore').textContent='Impossibile salvare il codice su questo dispositivo.';return}
  aggiornaSync();stato('Sincronizzazione in corso…');
  await sincronizza();
};
$('sync-collega').onclick=async()=>{
  const c=pulito($('sync-codice').value);
  if(!/^[A-Z2-7]{25}$/.test(c)){$('sync-errore').textContent='Il codice ha 25 caratteri: lettere e cifre da 2 a 7.';return}
  const prima=leggiCodice();
  try{localStorage.setItem('codice',c)}catch{$('sync-errore').textContent='Impossibile salvare il codice su questo dispositivo.';return}
  const r=await sincronizza(true);
  if(r.rifiutato||!r.ok){
    try{prima?localStorage.setItem('codice',prima):localStorage.removeItem('codice')}catch{}
    $('sync-errore').textContent=r.rifiutato?'Codice non trovato. Controlla di averlo scritto bene.':'Non riesco a collegarmi: controlla la connessione.';
    return;
  }
  $('sync-codice').value='';aggiornaSync();
};
async function feed(nuovo){
  const codice=pulito(leggiCodice());
  try{
    const r=await fetch('/api/feed'+(nuovo?'?nuovo=1':''),{method:'POST',headers:{'Authorization':'Bearer '+codice}});
    if(r.status===404){await sincronizza();return feed(nuovo)}
    if(!r.ok)throw 0;
    $('feed-url').textContent=location.origin+'/api/feed/'+(await r.json()).id;
    $('feed-box').hidden=false;$('feed-nuovo').textContent='Genera un nuovo indirizzo';$('sync-errore').textContent='';
  }catch{$('sync-errore').textContent='Non riesco a creare l\'indirizzo: controlla la connessione.'}
}
$('feed-crea').onclick=()=>feed(false);
$('feed-nuovo').onclick=()=>{
  if($('feed-nuovo').textContent==='Genera un nuovo indirizzo'){$('feed-nuovo').textContent='Conferma: il vecchio smette di funzionare';return}
  feed(true);
};
$('sync-ora').onclick=()=>{stato('Sincronizzazione in corso…');sincronizza()};
$('sync-scollega').onclick=()=>{ // due tocchi per confermare; le date restano su questo dispositivo
  if($('sync-scollega').textContent==='Scollega questo dispositivo'){$('sync-scollega').textContent='Conferma: scollega';return}
  try{localStorage.removeItem('codice')}catch{}
  aggiornaSync();
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)programmaSync()});
addEventListener('online',programmaSync);
setInterval(()=>{if(!document.hidden)programmaSync()},60000);
programmaSync();
