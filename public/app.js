const $=id=>document.getElementById(id),d=$('d'),o=$('o'),n=$('n'),t=$('t'),g=$('g');
// Somma mesi e giorni di calendario in ora locale; 31 gennaio + 1 mese = fine febbraio
function somma(x,mesi,giorni){
  const r=new Date(x);r.setDate(1);r.setMonth(r.getMonth()+mesi);
  const u=new Date(r);u.setMonth(u.getMonth()+1,0);
  r.setDate(Math.min(x.getDate(),u.getDate())+giorni);
  return r;
}
function differenza(a,b){
  if(a>b)[a,b]=[b,a];
  let m=(b.getFullYear()-a.getFullYear())*12+b.getMonth()-a.getMonth();
  if(somma(a,m,0)>b)m--;
  let gg=0;while(somma(a,m,gg+1)<=b)gg++;
  return [Math.floor(m/12),m%12,gg,Math.floor((b-somma(a,m,gg))/36e5)];
}
function leggi(data,ora){
  const [y,m,gg]=data.split('-').map(Number),[h,min]=(ora||'00:00').split(':').map(Number);
  const x=new Date(2000,0,1,h,min);x.setFullYear(y,m-1,gg);return x;
}
const nomi=[['anno','anni'],['mese','mesi'],['giorno','giorni'],['ora','ore']];
const testo=(v,i)=>v+' '+nomi[i][v===1?0:1];
function mostra(){
  if(!d.value){n.textContent='–';t.textContent=g.textContent='';return}
  const x=leggi(d.value,o.value),ora=new Date(),p=differenza(ora,x),futuro=x>ora;
  n.textContent=p.map((v,i)=>v?testo(v,i):'').filter(Boolean).join(', ')||'Meno di un\'ora';
  const coda=futuro?'al momento scelto':'dal momento scelto';
  t.textContent=(futuro?'Tempo mancante ':'Tempo trascorso ')+coda;
  // Totale in giorni di calendario (UTC: nessun errore con l'ora legale)
  const utc=v=>{const r=new Date(0);r.setUTCFullYear(v.getFullYear(),v.getMonth(),v.getDate());r.setUTCHours(0,0,0,0);return r};
  const k=Math.abs(Math.round((utc(x)-utc(ora))/864e5));
  g.textContent=k?'Giorni di calendario: '+k:'La data è oggi';
}
try{d.value=localStorage.getItem('data')||'';o.value=localStorage.getItem('ora')||''}catch{}
for(const e of [d,o])e.addEventListener('input',()=>{try{localStorage.setItem('data',d.value);localStorage.setItem('ora',o.value)}catch{}mostra()});
document.addEventListener('visibilitychange',mostra);
setInterval(mostra,1000);
mostra();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
