const d=document.getElementById('d'),n=document.getElementById('n'),t=document.getElementById('t');
// Differenza in giorni di calendario (UTC: nessun errore con l'ora legale)
function giorni(v){
  const [y,m,g]=v.split('-').map(Number),o=new Date();
  const x=new Date(0);x.setUTCFullYear(y,m-1,g);x.setUTCHours(0,0,0,0);
  return Math.round((x-Date.UTC(o.getFullYear(),o.getMonth(),o.getDate()))/864e5);
}
function mostra(){
  if(!d.value){n.textContent='–';t.textContent='';return}
  const k=giorni(d.value),a=Math.abs(k);
  n.textContent=a;
  t.textContent=k===0?'È oggi!':k>0?(a===1?'giorno mancante':'giorni mancanti'):(a===1?'giorno trascorso':'giorni trascorsi');
}
try{d.value=localStorage.getItem('data')||''}catch{}
d.addEventListener('input',()=>{try{localStorage.setItem('data',d.value)}catch{}mostra()});
document.addEventListener('visibilitychange',mostra);
setInterval(mostra,60000);
mostra();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
