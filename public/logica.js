// Calcoli sulle date (ora locale)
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
  let g=0;while(somma(a,m,g+1)<=b)g++;
  return [Math.floor(m/12),m%12,g,Math.floor((b-somma(a,m,g))/36e5)];
}
function leggi(data,ora){
  const [y,m,g]=data.split('-').map(Number),[h,min]=(ora||'00:00').split(':').map(Number);
  const x=new Date(2000,0,1,h,min);x.setFullYear(y,m-1,g);return x;
}
function giorniTra(a,b){
  const u=v=>{const r=new Date(0);r.setUTCFullYear(v.getFullYear(),v.getMonth(),v.getDate());r.setUTCHours(0,0,0,0);return r};
  return Math.round((u(b)-u(a))/864e5);
}
// Data a cui contare: per le ricorrenze annuali è la prossima (oggi compreso)
function bersaglio(v,adesso){
  const origine=leggi(v.data,v.ora);
  if(!v.annuale||giorniTra(adesso,origine)>=0)return {x:origine,n:0};
  let n=adesso.getFullYear()-origine.getFullYear(),x=somma(origine,12*n,0);
  if(giorniTra(adesso,x)<0)x=somma(origine,12*++n,0);
  return {x,n};
}
function valida(v){
  if(!v||typeof v.nome!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.data))return false;
  const x=leggi(v.data);
  return x.getDate()===Number(v.data.slice(8))&&(!v.ora||/^([01]\d|2[0-3]):[0-5]\d$/.test(v.ora));
}
