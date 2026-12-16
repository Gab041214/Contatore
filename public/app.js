const $=id=>document.getElementById(id);
const nuovoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const colori={petrolio:'#0B3C45',ciano:'#0E6F7C',arancione:'#A8481A',viola:'#534AB7',verde:'#3B6D11',rosso:'#A32D2D',
  blu:'#185FA5',rosa:'#993556',ambra:'#854F0B',marrone:'#6B4535',grigio:'#55555C',indaco:'#2D2F6E'};
for(const [n,c] of Object.entries(colori)){
  const l=document.createElement('label'),r=document.createElement('input'),s=document.createElement('span');
  l.className='pallino';l.title=n;r.type='radio';r.name='colore';r.value=n;r.ariaLabel=n;s.style.background=c;
  l.append(r,s);$('colori').append(l);
}
const pulisci=v=>({colore:Object.hasOwn(colori,v.colore)?v.colore:'petrolio',id:String(v.id||nuovoId()),nome:v.nome,data:v.data,ora:v.ora||'',annuale:!!v.annuale,mod:Number.isFinite(v.mod)?v.mod:0});
let voci=[],canc=[],versione=0,ordine='vicine',corrente=null;
try{
  ordine=localStorage.getItem('ordine')||ordine;
  canc=JSON.parse(localStorage.getItem('canc')||'[]').filter(c=>c&&typeof c.id==='string'&&Number.isFinite(c.mod));
  const s=localStorage.getItem('voci');
  if(s)voci=JSON.parse(s).filter(valida).map(pulisci);
  else{ // recupera la data salvata dalla prima versione
    const v={nome:'La mia data',data:localStorage.getItem('data')||'',ora:localStorage.getItem('ora')||''};
    if(valida(v)){voci=[pulisci(v)];salva()}
  }
}catch{}
function salva(){
  versione++;
  try{localStorage.setItem('voci',JSON.stringify(voci));localStorage.setItem('canc',JSON.stringify(canc));localStorage.setItem('ordine',ordine)}
  catch{avvisa('Impossibile salvare su questo dispositivo.')}
  window.programmaSync?.();
}
function avvisa(m){$('avviso').textContent=m}
function crea(tag,classe,testo){const e=document.createElement(tag);if(classe)e.className=classe;if(testo!=null)e.textContent=testo;return e}
const nomi=[['anno','anni'],['mese','mesi'],['giorno','giorni'],['ora','ore']];
function descrivi(v,adesso){
  const {x,n}=bersaglio(v,adesso),k=giorniTra(adesso,x);
  // senza orario si contano solo giorni di calendario: si parte dalla mezzanotte di oggi
  const da=v.ora?adesso:new Date(adesso.getFullYear(),adesso.getMonth(),adesso.getDate());
  const parti=differenza(da,x).slice(0,v.ora?4:3).map((q,i)=>q?q+' '+nomi[i][q===1?0:1]:'').filter(Boolean).join(', ')||'meno di un\'ora';
  const futuro=x>da;
  const grande=k===0&&!v.ora?'Oggi!':(futuro?'Tra ':'')+parti+(futuro?'':' fa');
  const quando=x.toLocaleDateString('it-IT',{day:'numeric',month:'long',year:'numeric'})+(v.ora?' alle '+v.ora:'');
  const totale=k===0?'oggi':Math.abs(k)+(Math.abs(k)===1?(k>0?' giorno mancante':' giorno trascorso'):(k>0?' giorni mancanti':' giorni trascorsi'));
  const verso=k===0&&!v.ora?'oggi':futuro?'destra':'sinistra';
  return {x,n,verso,grande:grande[0].toUpperCase()+grande.slice(1),sotto:quando+' · '+totale};
}
// freccia a destra: data futura; a sinistra: passata; punto: oggi
function freccia(verso,colore){
  const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','verso '+verso);s.setAttribute('aria-hidden','true');s.style.setProperty('--c',colore);
  p.setAttribute('d',{destra:'M4 12h16M13 5l7 7-7 7',sinistra:'M20 12H4M11 5l-7 7 7 7',oggi:'M12 12h.01'}[verso]);
  s.append(p);return s;
}
function ordinate(adesso){
  const l=voci.map(v=>({v,d:descrivi(v,adesso)}));
  if(ordine==='nome')l.sort((a,b)=>a.v.nome.localeCompare(b.v.nome,'it'));
  // prima le date da oggi in poi (la più vicina in alto), poi le passate (la più recente in alto)
  if(ordine==='vicine')l.sort((a,b)=>{
    const p=giorniTra(adesso,a.d.x),q=giorniTra(adesso,b.d.x);
    if((p<0)!==(q<0))return p<0?1:-1;
    return p<0?b.d.x-a.d.x:a.d.x-b.d.x;
  });
  return l;
}
function mostra(){
  const adesso=new Date(),lista=$('lista'),l=ordinate(adesso);
  const fuoco=document.activeElement?.dataset?.k;
  lista.replaceChildren();
  $('vuoto').hidden=voci.length>0;
  l.forEach(({v,d},i)=>{
    const s=crea('li','scheda vetro'),b=crea('button','apri');
    b.dataset.k=v.id;
    const testa=crea('span','testa');testa.style.background=colori[v.colore];testa.append(crea('span','nome',v.nome));
    if(v.annuale)testa.append(crea('span','badge',d.n?'↻ '+d.n+'º anniversario':'↻ Ogni anno'));
    const corpo=crea('span','corpo');corpo.append(crea('span','grande',d.grande),freccia(d.verso,colori[v.colore]),crea('span','sotto',d.sotto));
    b.append(testa,corpo);
    b.onclick=()=>apri(v);s.append(b);
    if(ordine==='manuale'&&l.length>1){
      const f=crea('div','frecce');
      for(const [passo,segno,et] of [[-1,'↑','Sposta su'],[1,'↓','Sposta giù']]){
        const q=crea('button','vetro tondo',segno);q.ariaLabel=et+': '+v.nome;q.dataset.k=v.id+passo;
        q.disabled=i+passo<0||i+passo>=voci.length;
        q.onclick=()=>{[voci[i],voci[i+passo]]=[voci[i+passo],voci[i]];salva();mostra()};
        f.append(q);
      }
      s.append(f);
    }
    lista.append(s);
  });
  if(fuoco)lista.querySelector('[data-k="'+CSS.escape(fuoco)+'"]')?.focus({preventScroll:true});
  for(const b of $('ordine').children)b.ariaPressed=String(b.dataset.o===ordine);
}
function apri(v){
  corrente=v;
  $('titolo').textContent=v?'Modifica data':'Nuova data';
  $('nome').value=v?.nome||'';$('data').value=v?.data||'';$('ora').value=v?.ora||'';$('annuale').checked=!!v?.annuale;
  document.querySelector('[name=colore][value='+(v?.colore||'petrolio')+']').checked=true;
  $('elimina').hidden=!v;$('elimina').textContent='Elimina';$('errore').textContent='';
  controlla();
  $('scheda').showModal();
  $('titolo').focus({preventScroll:true}); // evita il cerchio di selezione sulla X
}
// "Salva" si attiva solo con nome e data validi
function controlla(){$('conferma').disabled=!($('nome').value.trim()&&valida({nome:'',data:$('data').value}))}
for(const t of ['input','change'])$('modulo').addEventListener(t,controlla);
// la finestra occupa tutto lo schermo: un tocco fuori dal pannello arriva al dialog
// (su iPhone i tocchi sullo sfondo nativo ::backdrop non sono affidabili)
let partito=false;
for(const d of document.querySelectorAll('dialog')){
  d.addEventListener('pointerdown',e=>partito=e.target===d);
  d.addEventListener('click',e=>{if(partito&&e.target===d)d.close();partito=false});
}
$('nuova').onclick=()=>apri(null);
$('annulla').onclick=()=>$('scheda').close();
$('modulo').onsubmit=e=>{
  e.preventDefault();
  const v={id:corrente?.id,nome:$('nome').value.trim(),data:$('data').value,ora:$('ora').value.slice(0,5),annuale:$('annuale').checked,colore:document.querySelector('[name=colore]:checked')?.value};
  if(!v.nome){$('errore').textContent='Scrivi un nome.';return}
  if(!valida(v)){$('errore').textContent='Scegli una data.';return}
  const nuova=pulisci({...v,mod:Date.now()}),i=voci.findIndex(x=>x.id===corrente?.id);
  if(i>=0)voci[i]=nuova;else voci.push(nuova);
  salva();$('scheda').close();mostra();
};
$('elimina').onclick=()=>{ // due tocchi per confermare
  if($('elimina').textContent==='Elimina'){$('elimina').textContent='Conferma eliminazione';return}
  voci=voci.filter(v=>v.id!==corrente.id);canc.push({id:corrente.id,mod:Date.now()});salva();$('scheda').close();mostra();
};
for(const b of $('ordine').children)b.onclick=()=>{
  // passando a "manuale" si parte dall'ordine visibile
  if(b.dataset.o==='manuale'&&ordine!=='manuale')voci=ordinate(new Date()).map(e=>e.v);
  ordine=b.dataset.o;salva();mostra();chiudiMenu();$('impostazioni').focus();
};
function chiudiMenu(){$('menu').hidden=true;$('impostazioni').ariaExpanded='false'}
$('impostazioni').onclick=()=>{
  if(!$('menu').hidden)return chiudiMenu();
  $('menu').hidden=false;$('impostazioni').ariaExpanded='true';
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu,#impostazioni'))chiudiMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('menu').hidden){chiudiMenu();$('impostazioni').focus()}});
$('esporta').onclick=async()=>{
  chiudiMenu();
  const nome='contatore-backup.json';
  const file=new File([JSON.stringify({app:'contatore',voci},null,2)],nome,{type:'application/json'});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=crea('a');a.href=URL.createObjectURL(file);a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('importa').onclick=()=>{chiudiMenu();avvisa('');$('file').click()};
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value='';if(!f)return;
  try{
    const j=JSON.parse(await f.text());
    if(j.app!=='contatore'||!Array.isArray(j.voci)||!j.voci.every(valida))throw 0;
    // aggiunge alle date presenti, saltando quelle identiche
    const chiave=v=>JSON.stringify([v.nome,v.data,v.ora,v.annuale]);
    const viste=new Set(voci.map(chiave)),usati=new Set(voci.map(v=>v.id));
    let n=0;
    for(const v of j.voci.map(x=>pulisci({...x,mod:Date.now()}))){
      if(viste.has(chiave(v)))continue;
      if(usati.has(v.id))v.id=nuovoId();
      viste.add(chiave(v));usati.add(v.id);voci.push(v);n++;
    }
    salva();mostra();
    avvisa(n===0?'Nessuna data nuova nel backup.':n===1?'Aggiunta 1 data.':'Aggiunte '+n+' date.');
  }catch{avvisa('Questo file non è un backup valido.')}
};
document.addEventListener('visibilitychange',mostra);
setInterval(mostra,30000);
mostra();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
