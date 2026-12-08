"use strict";
const pilotZero = () => ({revenue:0,bodas:0,stays:0,variable:0,commission:0,fees:0,bonus:0,reserve:0,fixed:0,marketing:0,rent:0,capex:0,reinvestment:0,central:0,receipts:0,heritage:0,blocked:0,ins:0,principal:0,tax:0,net:0});
const clonePilot = x => JSON.parse(JSON.stringify(x));
const pilotAdd = (rows,field) => rows.reduce((s,row)=>s+row[field],0);
const pilotYear = d => Math.floor(d/12);
const pilotMonth = d => (d%12+12)%12;
const pilotMonthKey = d => pilotYear(d)+"-"+String(pilotMonth(d)+1).padStart(2,"0");
const pilotMonthNum = s => /^20\d{2}-(0[1-9]|1[0-2])$/.test(s)?Number(s.slice(0,4))*12+Number(s.slice(5))-1:null;
const pilotDays = m => new Date(Date.UTC(pilotYear(m),pilotMonth(m)+1,0)).getUTCDate();
const pilotSeason = (id,m) => pilotMonth(m)>=10||pilotMonth(m)<(id==="sac-chich"?5:4)?"high":"low";
const pilotParts = (total,n) => Array.from({length:n},(_,i)=>Math.round((i+1)*total/n)-Math.round(i*total/n));
function pilotBooked(q) {
  const ids=new Set();
  return q.commitments.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>{
    const [ref="",date="",gross="",prev="",handover="",direct="",extra] = l.split("|").map(part=>part.trim());
    const month=pilotMonthNum(date.slice(0,7)), day=Number(date.slice(-2));
    const numbers=[gross,prev,handover,direct].map(Number);
    const [price,collected,transfer,cost]=numbers;
    if(!ref||ids.has(ref)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||month===null||day<1||day>pilotDays(month)||extra!==undefined||[gross,prev,handover,direct].some(x=>!x)||numbers.some(x=>!present(x)||x<0)||price===0||collected>price||transfer>collected) throw Error("Revisar el contrato "+(ref||"sin referencia")+".");
    ids.add(ref);
    return {ref,date,month,day,price,collected,transfer,cost};
  });
}
const $=id=>document.getElementById(id);
const cat=window.ATAL_CATALOGO, props=Object.fromEntries(cat.map(p=>[p.id,p])), initial=window.ATAL_ESCENARIOS;
const present=Number.isFinite, copy=clonePilot, sum=(arr,fn=x=>x)=>arr.reduce((n,x)=>n+fn(x),0);
const storageKey='atal21-'+initial.uid;
let db=copy(initial);
try{const saved=JSON.parse(localStorage.getItem(storageKey)); if(saved?.version===21)db=saved}catch{}
const markets={conservador:"Conservador",base:"Base",expansion:"Expansión"};
const seasons={high:"Alta",low:"Baja"}, seasonKeys=Object.keys(seasons);
const property=(id,market=db.market)=>db.markets[market][id], currency=id=>props[id].currency||'MXN';
const fx=id=>currency(id)==='USD'?db.fx:1;
const monthName=m=>new Date(Date.UTC(pilotYear(m),pilotMonth(m),1)).toLocaleDateString('es-MX',{month:'short',year:'2-digit',timeZone:'UTC'});
const bedroomCount=(q,p)=>p.exclusive?props[q].rooms:(p.units||1);
const breakfastCount=(id,key)=>props[id].serviceBenchmark?.menus[key]?.[0]===2 ? props[id].serviceBenchmark.menus[key][1].breakfast : 0;
function unit(id,q,key,s,scale=1){
  const wedding=key==='wedding', p=q.products[key], w=q.wedding[s];
  let price, cost, food=0, trip=0, nights, rooms, direct, extraCost=0;
  const delta=sum(q.breakfast)-400;
  if(wedding){
    price=sum(w.roomRates)*w.nights+w.event+w.extra;
    nights=Math.max(w.block,w.nights); rooms=props[id].rooms;
    food=w.mealPrice*w.mealAdoption/100; trip=w.tourPrice*w.tourAdoption/100;
    direct=q.terms.weddingCost;
    extraCost=(w.mealCost*w.mealAdoption+w.tourCost*w.tourAdoption)/100;
  }else{
    const z=p.seasons[s];
    price=z.price+z.foodPrice+z.experiencePrice;
    direct=sum(Object.values(p.costs))+breakfastCount(id,key)*delta;
    nights=p.nights; rooms=bedroomCount(id,p);
    for(const e of p.extras){
      const take=e[s==='high'?'adoptionHigh':'adoptionLow']/100;
      if(e.category==='food')food+=e[s]*take;else trip+=e[s]*take;
      extraCost+=take*(e.cost+(e.service==='breakfast'&&e.guests===2?delta*e.servings:0));
    }
  }
  cost=direct+extraCost;
  const revenue=(price+food+trip)*scale,commission=revenue*q.terms.commission/100;
  return {key,price:price*scale,food:food*scale,trip:trip*scale,revenue,cost,direct,extraCost,commission,contribution:revenue-cost-commission,nights,rooms};
}
const zero=()=>({...pilotZero(),refs:0,refSales:0,event:0,lodging:0,food:0,trip:0,other:0,interest:0,gop:0,earned:0,rooms:0,stayRooms:0,wedRooms:0});
const keys=Object.keys(zero());
function aggregate(rows){
  const out=zero();
  for(const row of rows)for(const k of keys)out[k]+=row[k];
  return out;
}
const advancePlan=(q,start)=>start-Math.max(q.timing.pre,...q.pre.map(r=>r[2]),-q.lease.start);
const cashCost=r=>r.fixed+r.variable+r.commission+r.marketing+r.fees+r.bonus+r.reserve+r.rent+r.central+r.principal+r.tax;
function settle(rows,q){
  const t=q.terms, period=aggregate(rows);
  const adjusted=period.revenue-period.fixed-period.marketing-period.variable-period.commission-period.revenue*t.baseFee/100;
  const excess=Math.max(0,adjusted-period.revenue*t.gopHurdle/100);
  const available=adjusted-period.rent-period.reserve-t.cashFloor*rows.length/12-period.central;
  rows.at(-1).bonus=Math.min(excess*t.incentive/100,Math.max(0,available));
}
function siteModel(id,q,start,last,share,shock={},secondary=false,source=null){
  const rate=fx(id), prep=advancePlan(q,start), rows=new Map(), issues=new Set(), p=props[id];
  const row=m=>{if(!rows.has(m))rows.set(m,zero());return rows.get(m)};
  const booked=pilotBooked(q), t=q.terms, rentStart=start+q.lease.start+q.lease.grace;
  const openingCost=sum(q.pre,item=>item[1])*(1+(shock.capex||0)/100)+q.lease.deposit;
  for(const [,amount,lead] of q.pre)row(start-lead).capex+=amount*(1+(shock.capex||0)/100);
  row(start-Math.max(0,-q.lease.start)).capex+=q.lease.deposit;
  const fixed=sum(Object.values(q.fixed))+q.extraFixed+q.fixed.payroll*(shock.staff||0)/100+q.fixed.maintenance*(shock.maintenance||0)/100;
  for(let m=prep;m<=last;m++){
    const r=row(m);r.central=share(m)/rate;
    if(m>=rentStart)r.rent=q.lease.rent;
  }
  const dates=new Map();
  function reserve(date,nights,rooms){
    const first=Date.parse(date+'T00:00:00Z');
    if(!present(first)||new Date(first).toISOString().slice(0,10)!==date)throw Error('Revisa la fecha '+date);
    for(let i=0;i<nights;i++){
      const day=first+i*86400000;
      dates.set(day,(dates.get(day)||0)+rooms);
      if(dates.get(day)>p.rooms)issues.add('Cruce de reservas el '+new Date(day).toISOString().slice(0,10));
    }
  }
  const fixedDates=q.dates.split(/\n/).filter(x=>x.trim()).map(line=>{
    const [date,key]=line.trim().split(/\s+/),month=pilotMonthNum(date.slice(0,7));
    if(!q.products[key]?.active||month===null)throw Error('Revisa la fecha y el producto de la reserva.');
    reserve(date,q.products[key].nights,bedroomCount(id,q.products[key]));return {key,month};
  });
  for(const b of booked)reserve(b.date,unit(id,q,'wedding',pilotSeason(id,b.month)).nights,p.rooms);
  if([...booked,...fixedDates].some(b=>b.month<start||b.month>=start+120))issues.add('Reservas fuera de los diez años de operación.');
  
  const details=[];
  for(const [year,plan] of q.years.entries()){
    const begin=start+year*12;
    if(begin>last)break;
    const months=Array.from({length:12},(_,i)=>begin+i), detail={};
    details.push(detail);
    for(const m of months){
      const r=row(m);
      r.rooms=pilotDays(m)*p.rooms;r.fixed=fixed*(1+plan.fixed/100)/12;
      r.marketing=t.marketing/12;r.interest=plan.interest/12;r.principal=plan.principal/12;r.tax=plan.tax/12;
      r.other=r.revenue=r.receipts=q.otherRevenue/12;r.commission=r.other*t.commission/100;
      r.reinvestment=plan.reinvestment/12;r.capex+=r.reinvestment;
    }
    let remove=shock.weddings||0;
    const referrals=new Map();
    if(source&&q.referral>0&&q.products.justus?.active){
      let bookedCount=0,assigned=0;
      for(const m of months){
        if(m>last)break;
        bookedCount+=source.rows.get(m)?.bodas||0;
        const next=Math.floor(bookedCount*q.referral/100*(1-(shock.stays||0)/100)+1e-7);
        referrals.set(m,next-assigned);assigned=next;
      }
    }
    for(const key of q.lines){
      const wedding=key==='wedding';
      if(!wedding&&!q.products[key].active)continue;
      const entry=detail[key]={revenue:0,cost:0,commission:0,count:0};
      for(const season of seasonKeys){
        const pool=months.filter(m=>pilotSeason(id,m)===season);
        const u=unit(id,q,key,season,(1+plan.price/100)*(1-(shock.price||0)/100));
        const confirmed=(wedding?booked:fixedDates).filter(b=>pool.includes(b.month)&&(wedding||b.key===key));
        let count=plan.counts[key][season];
        if(count<confirmed.length)issues.add('Reservas fechadas exceden el volumen de '+(wedding?'bodas':q.products[key].name));
        if(wedding){const cut=Math.min(remove,Math.max(0,count-confirmed.length));count-=cut;remove-=cut}
        else count=Math.round(count*(1-(shock.stays||0)/100)*(secondary?1-db.overlap/100:1));
        count=Math.max(count,confirmed.length);
        if(count&&(!(u.price>0)||u.cost<0))issues.add('Revisa precio y costo de '+(wedding?'bodas':q.products[key].name));
        entry[season]={...u,count};
        function post(m,n,b){
          if(!n)return;
          const r=row(m),revenue=b?b.price:n*u.revenue,cost=b?b.cost:n*u.cost;
          r.revenue+=revenue;r.variable+=cost;r.commission+=revenue*t.commission/100;
          entry.count+=n;entry.revenue+=revenue;entry.cost+=cost;entry.commission+=revenue*t.commission/100;
          r[wedding?'bodas':'stays']+=n;r[wedding?'event':'lodging']+=b?b.price:n*u.price;
          r.food+=b?0:n*u.food;r.trip+=b?0:n*u.trip;
          if(wedding||q.products[key].exclusive)r.full=(r.full||0)+n*u.nights;
          else if(key==='maquinas'||key==='sisal')r[key]=(r[key]||0)+n*u.nights;
          r.blocked+=n*u.rooms*u.nights;r[wedding?'wedRooms':'stayRooms']+=n*u.rooms*u.nights;
          const received=b?b.collected:revenue*q.timing.advance/100, adv=b?b.transfer:received;
          const payment=b?prep:Math.max(prep,m-q.timing.lead);
          r.receipts+=revenue-received;r.heritage+=received-adv;row(payment).receipts+=adv;
          for(let x=payment;x<m;x++)row(x).ins+=adv;
        }
        for(const b of confirmed)post(b.month,1,wedding?b:null);
        if(id==='sac-chich'&&['maquinas','sisal'].includes(key)){
          for(let c=confirmed.length;c<count;c++){
            const free=m=>pilotDays(m)-(row(m).full||0)-(row(m)[key]||0);
            const pick=pool.reduce((a,b)=>free(a)>=free(b)?a:b);
            post(pick,1);
          }
        }else pilotParts(count-confirmed.length,pool.length).forEach((n,i)=>post(pool[i],n));
        if(key==='justus')for(const m of pool){
          const n=referrals.get(m)||0;
          if(n){post(m,n);row(m).refs+=n;row(m).refSales+=n*u.revenue;entry[season].count+=n}
        }
      }
    }
    const operating=months.filter(m=>m<=last).map(row);
    for(const r of operating){
      r.fees=r.revenue*t.baseFee/100+r.interest;
      r.reserve=r.revenue*t.reserve/100;
    }
    settle(operating,q);
  }
  const series=[];
  let held=0;
  for(let m=prep;m<=last;m++){
    const r=row(m);r.m=m;
    if((r.full||0)+Math.max(r.maquinas||0,r.sisal||0)>pilotDays(m))issues.add('Exclusivas y casas exceden el mes '+monthName(m));
    if(r.blocked>r.rooms)issues.add('Capacidad excedida en '+monthName(m));
    r.gop=r.revenue-r.variable-r.commission-r.marketing-r.fixed;
    r.earned=r.revenue-cashCost(r)-r.reinvestment;
    r.net=r.receipts-r.ins+held-cashCost(r)-r.capex;held=r.ins;
    series.push(r);
  }
  return {id,start,prep,rate,rows,series,details,openingCost,issues:[...issues]};
}
function run(sites=db.sites,market=db.market,shock={},override=null,horizon=120){
  const first=pilotMonthNum(db.opening),last=first+horizon-1;
  const picks=Object.entries(sites).sort((a,b)=>a[1]-b[1]).map(([id,m])=>{
    const q=override?.[id]||property(id,market), planned=first+m-1,start=planned+(shock.delay||0);
    return {id,q,start,planned,prep:advancePlan(q,planned)};
  });
  const central=db.central;
  const base=central.team+central.sales+central.systems+central.admin,second=central.team2+central.sales2+central.systems2+central.admin2;
  const overhead=n=>n<=1?base:base+second+(n-2)*(db.central8-base-second)/6;
  const active=m=>picks.filter(p=>p.prep<=m).length;
  const share=m=>overhead(active(m))/Math.max(1,active(m));
  const tIndex=picks.findIndex(x=>x.id==='tamchen');
  const origin=tIndex<0?null:siteModel('tamchen',picks[tIndex].q,picks[tIndex].start,last,share,shock,tIndex>0);
  const models=picks.map(({id,q,start,planned,prep},i)=>{
    const local=i===tIndex?origin:siteModel(id,q,start,last,share,shock,i>0,origin);
    if(start!==planned){
      for(let m=prep;m<=last;m++){
        if(m>=start)break;
        const r=local.rows.get(m)||zero(), charge=m<local.prep?share(m)/local.rate:0;
        const rent=m>=planned+q.lease.start+q.lease.grace&&m<start+q.lease.start+q.lease.grace?q.lease.rent:0;
        const fixed=m>=planned?(sum(Object.values(q.fixed))+q.terms.marketing)/12:0;
        r.rent+=rent;r.fixed+=fixed;r.central+=charge;r.gop-=fixed;r.net-=charge+rent+fixed;r.earned-=charge+rent+fixed;
        local.rows.set(m,r);
      }
    }
    return local;
  });
  const initialMonth=Math.min(...picks.map(p=>p.prep),first);
  let total=0,funding=0,peak=initialMonth,negative=initialMonth-1;
  const rows=[],issues=models.flatMap(x=>x.issues.map(t=>props[x.id].short+' · '+t));
  for(let m=initialMonth;m<=last;m++){
    const r=zero();r.m=m;let floor=0;
    models.forEach(({rows:site,rate},i)=>{
      const a=site.get(m);
      if(a)for(const k of keys)r[k]+=a[k]*(['refs','bodas','stays','blocked','rooms','wedRooms','stayRooms'].includes(k)?1:rate);
      if(m>=picks[i].prep)floor+=picks[i].q.timing.floor*rate;
    });
    if(m===initialMonth){r.net-=db.setup;r.capex+=db.setup}
    total+=r.net;r.total=total;r.need=Math.max(0,floor-total);
    if(total<-.005)negative=m;
    if(floor-total>funding){funding=floor-total;peak=m}
    rows.push(r);
  }
  const byYear=list=>Array.from({length:horizon/12},(_,y)=>aggregate(list.filter(r=>r.m>=first+y*12&&r.m<first+(y+1)*12)));
  for(const m of models)m.years=byYear([...m.rows.values()]);
  return {first,rows,models,years:byYear(rows),total,funding,peak,issues,recovery:negative>=last?null:Math.max(1,negative-first+2),activation:sum(models,m=>m.openingCost*m.rate)+db.setup};
}
const thresholds=new Map();
function solve(id,year=db.year,highDelta=0,lowDelta=0){
  const key=[id,year,db.market,db.target,highDelta,lowDelta].join('/');
  if(thresholds.has(key))return thresholds.get(key);
  const q=copy(property(id)), first=pilotMonthNum(db.opening)+12*year, rate=fx(id);
  const overhead=db.central.team+db.central.sales+db.central.systems+db.central.admin;
  const startOffset=q.lease.start+q.lease.grace-12*year;
  q.lease.start=Math.max(0,startOffset);q.lease.grace=0;
  q.commitments=q.commitments.split('\n').filter(l=>{
    const m=pilotMonthNum(l.split('|')[1]?.trim().slice(0,7)||'');return m>=first&&m<first+12;
  }).join('\n');
  const mins={};
  q.dates=q.dates.split('\n').filter(l=>{
    const [d,k]=l.trim().split(/\s+/),m=pilotMonthNum(d.slice(0,7));
    if(m<first||m>=first+12)return false;
    const code=k+pilotSeason(id,m);mins[code]=(mins[code]||0)+1;return true;
  }).join('\n');
  q.years=[q.years[year]];
  const counts=q.years[0].counts;
  counts.wedding.high=Math.max(0,counts.wedding.high+highDelta);
  counts.wedding.low=Math.max(0,counts.wedding.low+lowDelta);
  const parts=Object.keys(q.products).filter(k=>q.products[k].active).flatMap(k=>seasonKeys.map(s=>({k,s,n:counts[k][s],min:mins[k+s]||0})));
  const min=sum(parts,x=>x.min), weight=sum(parts,x=>Math.max(0,x.n-x.min));
  const trial=()=>{
    const a=siteModel(id,q,first,first+11,()=>overhead);
    if(a.issues.length)return null;
    const r=aggregate(a.series.filter(x=>x.m>=first));
    return {cash:r.earned*rate,sales:r.revenue*rate};
  };
  const original=trial();
  function cap(goal){
    if(!original||q.lease.start>11)return null;
    const rent=q.lease.rent;
    try{
      q.lease.rent=0;
      if(trial().cash<goal)return null;
      let lo=0,hi=original.sales/rate+1;
      for(let c=0;c<37;c++){
        q.lease.rent=(lo+hi)/2;
        if(trial().cash>=goal)lo=q.lease.rent;else hi=q.lease.rent;
      }
      return Math.floor(lo*100)/100;
    }finally{q.lease.rent=rent}
  }
  const result={zero:cap(0),limit:cap(db.target),original,counts:copy(counts),planned:sum(parts,x=>x.n)};
  const roomNights=sum(parts,x=>x.n*q.products[x.k].nights*bedroomCount(id,q.products[x.k]));
  const max=weight?Math.ceil(366*props[id].rooms*result.planned/Math.max(roomNights,1))+parts.length:min;
  for(let n=min;n<=max;n++){
    let left=n-min;
    for(const x of parts){
      const quota=weight?(n-min)*Math.max(0,x.n-x.min)/weight:0;
      counts[x.k][x.s]=Math.floor(quota)+x.min;
      left-=Math.floor(quota);x.rest=quota-Math.floor(quota);
    }
    for(const x of [...parts].sort((a,b)=>b.rest-a.rest).slice(0,left))counts[x.k][x.s]++;
    const r=trial();
    if(!r)continue;
    if(!result.even&&r.cash>=0)result.even={n,...r,counts:copy(counts)};
    if(r.cash>=db.target){result.goal={n,...r,counts:copy(counts)};break}
  }
  thresholds.set(key,result);return result;
}

const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=(v,d=0)=>present(v)?v.toLocaleString('es-MX',{maximumFractionDigits:d}):'—';
const money=(v,d=0)=>present(v)?(v<-.005?'−':'')+'$'+num(Math.abs(v),d):'—';
const brief=v=>Math.abs(v)>=1e6?money(v/1e6,2)+' M':money(v);
const signed=v=>`<span class="${v<0?'bad':'good'}">${v>0?'+':''}${money(v)}</span>`;
const pct=v=>present(v)?num(v*100,1)+'%':'—';
const months=v=>v===null?'Más de 120':v+' meses';
const btn=(label,act,arg='',cls='quiet')=>`<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const link=(name,r)=>`<a href="#${r}">${name}</a>`;
const sel=(key,options,v)=>`<select aria-label="${key}" data-control="${key}">${Object.entries(options).map(([k,t])=>`<option value="${esc(k)}" ${k===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
const table=(cols,rows)=>`<div class="scroll"><table><thead><tr>${cols.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>`<tr class="${row[0]?.toString().startsWith('*')?'em':''}">${row.map((c,i)=>`<td>${i?c:String(c).replace(/^\*/,'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const metrics=rows=>`<div class="metrics">${rows.map(([label,value,hint,key])=>`<div class="metric${key?' principal':''}"><small>${label}</small><strong>${value}</strong>${hint?'<small>'+hint+'</small>':''}</div>`).join('')}</div>`;
const detail=(label,body,tag='',open=false)=>`<details ${open?'open':''}><summary>${label}${tag?'<span>'+tag+'</span>':''}</summary>${body}</details>`;
const panel=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`;
const note=text=>`<p class="note">${text}</p>`;
const warn=r=>r.issues.length?`<div class="call bad">Proyección por revisar · ${r.issues.map(esc).join(' · ')}</div>`:'';
const names=Object.fromEntries(cat.map(p=>[p.id,p.short]));
const presets={
 'Tamchén sola':{tamchen:1},'Sac Chich sola':{'sac-chich':1},'Primeras dos propiedades':{tamchen:1,'sac-chich':7},
 'Corredor Catherwood':{tamchen:1,tixnuc:1,cuzumal:1},'Corredor ampliado':{tamchen:1,tixnuc:1,cuzumal:1,tacubaya:1},
 'Catherwood escalonado':{tamchen:1,tixnuc:7,cuzumal:13},'Ampliado escalonado':{tamchen:1,tixnuc:7,cuzumal:13,tacubaya:19},
 'Izamal':{azul:1,madera:1,artistas:1},'Collection completa':Object.fromEntries(cat.map(p=>[p.id,1]))
};
const preset=()=>Object.keys(presets).find(k=>JSON.stringify(Object.entries(db.sites).sort())===JSON.stringify(Object.entries(presets[k]).sort()))||'Personalizada';
let editing=false,page,id,tab,sortKey='cash',ascending=false,focus='tamchen',stress={},decisionTab='prioridad';
const sisters=['tixnuc','cuzumal','tacubaya'];
const app=$('app'),drawer=$('drawer');
const sections={resumen:'Resumen',propiedades:'Propiedades',plataforma:'Plataforma',decisiones:'Decisiones'};
let lastView='';
// Recuerda qué desplegables estaban abiertos y qué control tenía el foco, para no perderlos al redibujar.
function snapshot(){
  const folds=new Map([...app.querySelectorAll('details>summary')].map(x=>[x.firstChild?.textContent,x.parentElement.open]));
  const el=document.activeElement,d=el?.dataset;
  const q=!el||el===document.body||drawer.contains(el)?'':d.control?`[data-control="${d.control}"]`:d.site?`[data-site="${d.site}"]`:d.month?`[data-month="${d.month}"]`:d.act?`[data-act="${d.act}"][data-arg="${CSS.escape(d.arg||'')}"]`:el.matches('a[href^="#"]')?`a[href="${CSS.escape(el.getAttribute('href'))}"]`:'';
  return {folds,q,view:lastView};
}
function restore(state){
  if(state.view===lastView)for(const x of app.querySelectorAll('details>summary')){const was=state.folds.get(x.firstChild?.textContent);if(was!==undefined)x.parentElement.open=was}
  if(state.q)try{document.querySelector(state.q)?.focus({preventScroll:true})}catch{}
}
function render(){
  const state=snapshot();
  const parts=location.hash.slice(1).split('/');
  page=parts[0]||'resumen';id=Object.hasOwn(props,parts[1])?parts[1]:'';tab=parts[2]||'general';
  if(!Object.hasOwn(sections,page))page='resumen';
  $('nav').innerHTML=Object.entries(sections).map(([k,v])=>`<a class="${page===k?'on':''}" ${page===k?'aria-current="page"':''} href="#${k}">${v}</a>`).join('');
  $('mode').textContent=editing?'Salir de edición':'Editar supuestos';
  $('mode').setAttribute('aria-pressed',editing);
  document.body.classList.toggle('editando',editing);
  document.title=(id?names[id]+' · ':'')+sections[page]+' · ATÅL Collection';
  $('filters').innerHTML=`<div class="row"><div class="seg">${Object.entries(markets).map(([k,v])=>btn(v,'market',k,k===db.market?'on':'')).join('')}</div>
  ${sel('year',Object.fromEntries(Array.from({length:10},(_,i)=>[i,'Año '+(i+1)])),db.year)}</div><div class="row">${editing?'<span class="tag aviso">Modo edición · los cambios se guardan en este navegador</span>':''}<small>Configuración</small>${sel('preset',Object.fromEntries([...Object.keys(presets),'Personalizada'].map(x=>[x,x])),preset())}</div>`;
  app.innerHTML=page==='propiedades'?(id?propertyView():catalogView()):page==='plataforma'?platform():page==='decisiones'?decisions():summary();
  lastView=location.hash.slice(1)||'resumen';
  restore(state);
}
const photo=(key,i=0)=>`<button class="photo" data-act="photo" data-arg="${key}"><img alt="${esc(props[key].photos[i].alt)}" src="${props[key].photos[i].src}"><span>${names[key]} &nbsp; ↗</span></button>`;
function kpis(r){
 const a=r.years[db.year];
 return metrics([['Ventas anuales',brief(a.revenue)],['GOP',brief(a.gop)],['Margen GOP',pct(a.gop/a.revenue)],['Fondeo máximo',brief(r.funding),monthName(r.peak)],['Caja anual ATÅL',brief(a.earned),'',true],['Recuperación',months(r.recovery),'desde el primer mes']])+note('Horizonte de 10 años en moneda constante. Se supone renovación en iguales condiciones al vencer los plazos modelados.');
}
function comparison(a,b,delay,market=db.market){
 const solo=run({[a]:1},market),pair=run({[a]:1,[b]:delay+1},market);
 return {solo,pair,delta:pair.total-solo.total,need:pair.funding-solo.funding};
}
function sequence(a,b){
 return [...new Set([0,3,6,9,12,18,24,36,48,60,84,db.delay])].sort((x,y)=>x-y).map(d=>({d,...comparison(a,b,d)}));
}
function timingText(a,b){
 const rows=sequence(a,b).filter(t=>!t.pair.issues.length&&!t.solo.issues.length).sort((x,y)=>y.delta-x.delta);
 const best=rows[0];
 if(!best)return 'Revisa las alertas de inventario o contrato antes de elegir fecha.';
 if(best.delta<=0)return `En las fechas probadas, operar solo ${names[a]} deja más caja a 120 meses que sumar ${names[b]}.`;
 const low=comparison(a,b,best.d,'conservador');
 return `Sumar ${names[b]} en el mes ${best.d+1} da el mayor aumento de caja a 120 meses entre las fechas probadas, ${money(best.delta)}. Exige ${money(best.need)} de fondeo adicional. ${db.market!=='conservador'?'En conservador, el cambio en caja sería '+signed(low.delta)+'.':''}`;
}
function summary(){
 const r=run(),y=db.year,a=r.years[y],low=run(db.sites,'conservador'),first=r.models[0].id,second=r.models[1]?.id||(first===db.second?db.anchor:db.second);
 const lag=r.models.length>1?db.sites[second]-db.sites[first]:db.delay;const compare=comparison(first,second,lag);
 const lead=solve(first,y),gap=lead.planned-lead.even?.n;
 const selected=r.models.map(m=>names[m.id]).join(' + ');
 return `<section class="hero"><div class="story"><div class="eyebrow">ATÅL Collection &nbsp; / &nbsp; Río Capital</div>
 <h1>Haciendas y villas privadas en Yucatán</h1><p>ATÅL propone arrendar y operar propiedades existentes para vender estancias privadas, experiencias y bodas de destino.</p>
 <p><b>${selected}</b> · ${markets[db.market]} · Año ${y+1}</p>
 <div class="bar"><a class="btn" href="#plataforma">Simular aperturas</a>${link('Ver propiedades','propiedades')}</div></div>${photo(first)}</section>
 ${warn(r)}${kpis(r)}
 <div class="grid"><section class="panel"><div class="eyebrow">Riesgo de demanda · MXN</div><h2>¿Qué pasa si vendemos menos?</h2>
 ${table(['Escenario','Caja del año '+(y+1),'Fondeo máximo'],Object.entries(markets).map(([k,v])=>{const z=run(db.sites,k);return [(k===db.market?'*':'')+v,z.issues.length?'Revisar':money(z.years[y].earned),money(z.funding)]}))}
 ${note('La caja anual descuenta la estructura central. El fondeo cubre la mayor necesidad de liquidez, incluida la preapertura y la reserva mínima de caja.')}</section>
 <section class="panel"><div class="eyebrow">Segunda apertura · ${names[first]} → ${names[second]}</div><h2>¿Cuándo conviene sumar otra sede?</h2>
 <p>${timingText(first,second)}</p><p>Al abrir en el mes ${lag+1}, el cambio en caja acumulada sería <b>${signed(compare.delta)}</b>.</p>
 ${btn('Comparar fechas y riesgos →','pair',first+'/'+second+'/'+lag,'link')}</section></div>
 <div class="split"><h2>Lectura del escenario</h2>${note('MXN · Año '+(y+1)+' de plataforma · '+monthName(r.first+12*y)+' a '+monthName(r.first+12*y+11))}</div>
 ${table(['Propiedad','Apertura','Bodas','Propias','De Tamchén','Estancias','Ventas','Caja tras centrales','Estado'],r.models.map(m=>{const t=m.years[y];return [link(names[m.id],'propiedades/'+m.id),monthName(m.start),...volume(t),t.rooms?money(t.revenue*m.rate):'—',signed(t.earned*m.rate),m.issues.length?'Revisar':!t.rooms?(m.prep>r.first+12*y+11?'Apertura futura':'Preapertura'):t.earned<0?'Déficit':'Positiva']}))}
 ${detail('Evolución a diez años',decade(r,false),'Ventas · ocupación · caja')}
 <p>${present(gap)?'En operación independiente, '+names[first]+' requiere '+lead.even.n+' estancias con '+(lead.counts.wedding.high+lead.counts.wedding.low)+' bodas. '+(gap>=0?'Holgura de '+gap:'Faltan '+(-gap))+' reservas en el año '+(y+1)+'.':''}</p>
 ${note('Proyecciones de trabajo. Las propiedades están en evaluación. La caja incluye los impuestos y pagos de capital capturados, inicialmente en cero. Los meses de recuperación se estiman sobre el flujo acumulado de 120 meses.')}`;
}
function catalogView(){
 return `<div class="eyebrow">Cinco haciendas y tres villas</div><h1>Propiedades</h1><p>Elige una sede para revisar las tarifas, la operación y la caja si abre por su cuenta.</p><div class="cards">${cat.map(p=>`<a class="card" href="#propiedades/${p.id}"><img src="${p.photos[0].src}" alt="${esc(p.photos[0].alt)}"><div><h2>${p.short}</h2><small>${p.place} · ${p.rooms} hab.</small></div></a>`).join('')}</div>`;
}
function propertyView(){
 const p=props[id],q=property(id),r=run({[id]:1}),m=r.models[0],a=r.years[db.year];
 const tabs={general:'Vista general',comercial:'Comercial',operacion:'Operación',resultados:'Resultados'};
 const intro=`<div class="split"><div>${link('← Catálogo','propiedades')}<h1 style="margin-top:10px">${p.name}</h1></div>${sel('property',names,id)}</div>
 <div class="tabs">${Object.entries(tabs).map(([k,t])=>`<a class="${tab===k?'on':''}" href="#propiedades/${id}/${k}">${t}</a>`).join('')}</div>
 ${note('Operación independiente · Año '+(db.year+1)+' desde su apertura · '+markets[db.market]+(tab==='comercial'||tab==='operacion'?' · '+currency(id):' · MXN'))}${warn(r)}`;
 if(tab==='comercial')return intro+commercial(q,m);
 if(tab==='operacion')return intro+operations(q,m);
 if(tab==='resultados')return intro+results(r,id);
 const cap=p.guests||Math.max(...Object.values(q.products).map(x=>x.guests));
 return intro+`<section class="hero">${photo(id)}<div class="story"><div class="eyebrow">${p.place}</div><h2>${p.rooms} ${p.rooms===1?'habitación':'habitaciones'} · ${cap} huéspedes${p.guests?'':' de referencia'}</h2><p>${p.intro}</p><p>${p.events}</p><small>${p.features.join(' · ')}</small></div></section>
 ${kpis(r)}
 <h2>Oportunidad en evaluación</h2><p>${p.idea}</p><p>${esc(q.note)}</p>
 ${detail('Tarifas de referencia y antecedentes',p.rates.map(([v,k])=>'<p>'+esc(k)+' · '+money(v)+' '+currency(id)+'</p>').join('')+note(p.rateNote||p.mealDetail||'')+'<a target="_blank" rel="noopener" href="'+p.catalog+'">Fuente comercial ↗</a>'+(id==='sac-chich'?$('history').innerHTML:''))}
 ${detail('Fuentes, referencias y validaciones',sources(p,q))}
 ${editing?btn('Editar nota del expediente','editor','note'):''}`;
}
function sources(p,q){
 const refs=p.serviceBenchmark?.sources??[];
 return `<p>${p.weddingInventoryNote||p.events}</p>${refs.map(([l,u,t])=>`<p><a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a> · ${esc(t)}</p>`).join('')}
 ${note('ATÅL Origen · Just Us para dos, tres noches. Discover para dos, cuatro noches. Together en exclusiva, tres noches. Las tarifas se modelan en cada sede.')}
 ${Object.entries(q.meta).filter(([k,v])=>v.source).map(([k,v])=>note(esc(labels[k]||k)+' · '+esc(v.source))).join('')}`;
}
function commercial(q,m){
 const a=m.years[db.year],detailRows=m.details[db.year],scale=1+q.years[db.year].price/100;
 const rows=q.lines.filter(k=>k!=='wedding'||props[id].kind!=='Villa'||a.bodas>0).map(k=>{
   const d=detailRows[k],label=k==='wedding'?'Bodas':q.products[k].name;
   return [btn(esc(label),'editor',k,'link'),...seasonKeys.map(s=>money(unit(id,q,k,s,scale).price,2)),d?d.count:'Inactivo',money(d?.revenue||0),money(d?d.revenue-d.cost-d.commission:0)];
 });
 rows.push(['*Total comercial','','',a.bodas+a.stays,money(a.revenue-a.other),money(a.revenue-a.variable-a.commission-a.other*(1-q.terms.commission/100))]);
 return `<div class="split"><h2>Productos y bodas</h2>${btn(editing?'Editando supuestos':'Activar edición','mode')}</div>
 ${table(['Oferta','Alta','Baja','Reservas','Ventas','Contribución'],rows)}
 ${note('Selecciona un producto para ver el costeo. Precios por reserva antes de IVA. Las ventas incluyen opcionales esperados y la contribución descuenta costos directos y comisión.')}
 ${sisters.includes(id)?note('La ficha muestra demanda propia. Plataforma suma las reservas de Just Us derivadas de Tamchén al operar juntas. Tasa actual por boda · '+q.referral+'%.'):''}
 <div class="bar">${props[id].serviceBenchmark?btn('Costo del desayuno para dos','editor','breakfast'):''}${btn('Fechas y anticipos','editor','contracts')}${props[id].kind==='Villa'?btn('Ver eventos','editor','wedding'):''}</div>
 ${panel('Uso del inventario',calendar(m)+note('Habitaciones-noche de uso exclusivo por bodas en café y de hospedaje en arena. Las demás fechas se distribuyen por temporada.'))}`;
}
function calendar(m){
 return `<div class="months">${Array.from({length:12},(_,i)=>{
 const month=m.start+12*db.year+i,r=m.rows.get(month);
 return `<div title="${r.blocked} de ${r.rooms} habitaciones-noche">${monthName(month)}<i><b style="height:${100*r.wedRooms/r.rooms}%"></b><em style="height:${100*r.stayRooms/r.rooms}%"></em></i>${pct(r.blocked/r.rooms)}</div>`;
 }).join('')}</div>`;
}
const labels={payroll:'Nómina y prestaciones',maintenance:'Mantenimiento',utilities:'Servicios',insurance:'Seguros',admin:'Administración',otherFixed:'Otros fijos',commission:'Comisión sobre ventas (%)',marketing:'Marketing anual',weddingCost:'Costo directo por boda',baseFee:'Honorario base (%)',reserve:'Reserva de reposición (%)',gopHurdle:'Margen mínimo de GOP ajustado (%)',incentive:'Bono del operador (%)',cashFloor:'Caja protegida para el bono',rent:'Renta',deposit:'Depósito',start:'Inicio de renta relativo a apertura',grace:'Meses de gracia',term:'Plazo en meses',floor:'Saldo mínimo de caja',advance:'Anticipo de ventas nuevas (%)',lead:'Meses de anticipación',pre:'Meses de preapertura',price:'Ajuste de tarifas (%)',fixed:'Ajuste de costos fijos (%)',interest:'Intereses',principal:'Devolución de capital',tax:'Impuestos pagados',reinvestment:'Reinversión y variación de capital de trabajo',countHigh:'Bodas de alta',countLow:'Bodas de baja',blockedHigh:'Bloqueo de alta',blockedLow:'Bloqueo de baja',openingCapex:'Adecuaciones',openingWorking:'Capital de trabajo',otherRevenue:'Otros ingresos'};
function operations(q,m){
 const a=m.years[db.year];
 return '<h2>Presupuesto de operación</h2>'+[
 ['Operación fija',a.fixed,'fixed',Object.entries(q.fixed).map(([k,v])=>[labels[k],money(v)])],
 ['Comercialización',a.marketing+a.commission,'marketing',[['Marketing',money(a.marketing)],['Comisiones',money(a.commission)],['Tasa',q.terms.commission+'%']]],
 ['Operador y reservas',a.fees-a.interest+a.bonus+a.reserve,'operator',[['Honorario',money(a.fees-a.interest)],['Bono sobre GOP',money(a.bonus)],['Reposición',money(a.reserve)]]],
 ['Propietario',a.rent,'lease',[['Renta mensual',money(q.lease.rent,2)],['Gracia',q.lease.grace+' meses'],['Plazo',q.lease.term+' meses'],['Depósito inicial',money(q.lease.deposit)]]],
 ['Reactivación y garantía',m.openingCost,'pre',q.pre.map(([k,v])=>[esc(k),money(v)]).concat([['Garantía',money(q.lease.deposit)]])]
 ].map(([t,v,k,lines])=>detail(t,table(['Partida','Presupuesto'],lines)+(k==='lease'?note(esc(q.lease.owner)):'')+btn(editing?'Editar detalle':'Ver supuestos','editor',k),money(v))).join('')+
 '<div class="bar">'+btn('Ajustes por año y capital','editor','years')+btn('Ventas y validación','editor','channels')+'</div>'+note('Los gastos anuales usan el año operativo seleccionado. La reactivación es un desembolso inicial.');
}
const lines=[['Bodas y hospedaje de boda','event'],['Estancias y paquetes','lodging'],['Alimentos adicionales','food'],['Experiencias adicionales','trip'],['Otros ingresos','other'],['*Ventas','revenue'],['Costos directos','variable'],['Operación fija','fixed'],['Marketing','marketing'],['Comisiones','commission'],['*GOP','gop'],['Honorarios',x=>x.fees-x.interest],['Bono','bonus'],['Renta','rent'],['Reserva','reserve'],['Intereses e impuestos',x=>x.interest+x.tax],['Principal y reinversión',x=>x.principal+x.reinvestment],['*Caja antes de centrales',x=>x.earned+x.central],['Estructura central','central'],['*Caja para ATÅL','earned'],['Flujo con apertura y cobros','net']];
function statement(r){
 return table(['Concepto · MXN',...r.years.map((_,i)=>'Año '+(i+1))],lines.map(([label,k])=>[label,...r.years.map(y=>money(typeof k==='function'?k(y):y[k]))]))+note('El flujo del primer año inicia al abrir. Los pagos previos se incluyen en el fondeo y en la caja acumulada. El ingreso de paquetes ya contiene las inclusiones.');
}
function results(r,key){
 const x=solve(key),gap=x.planned-x.even?.n;
 return kpis(r)+decade(r)+detail('Estado de resultados · diez años',statement(r), '',true)+panel('Equilibrio del año '+(db.year+1),metrics([['Estancias para cubrir costos',x.even?.n??'Sin solución'],['Holgura de reservas',num(gap)],['Renta mensual para la meta · '+currency(key),present(x.limit)?money(x.limit):'Insuficiente']])+btn('Evaluar condiciones →','rent',key,'link'));
}
function plot(r){
 const a=r.rows,lo=Math.min(...a.map(x=>x.total),0),hi=Math.max(...a.map(x=>x.total),1),y=n=>130-(n-lo)/(hi-lo)*115;
 return `<svg class="plot" viewBox="0 0 870 150" role="img" aria-label="Caja mensual acumulada"><path d="M0 ${y(0)}H870" stroke="#b7a391" stroke-dasharray="5 5"/><polyline fill="none" stroke="#834b2a" stroke-width="2.6" points="${a.map((x,i)=>i*860/(a.length-1)+','+y(x.total)).join(' ')}"/>${a.map((x,i)=>`<circle cx="${i*860/(a.length-1)}" cy="${y(x.total)}" r="3" fill="#834b2a"><title>${monthName(x.m)} · ${money(x.total)}</title></circle>`).join('')}</svg>
 <div class="split"><small>${monthName(a[0].m)} · Preapertura</small><small>Mínimo ${money(lo)}</small><small>${monthName(a.at(-1).m)} · ${money(r.total)}</small></div>`;
}
function platform(){
 const r=run(),a=r.years[db.year],base=db.central.team+db.central.sales+db.central.systems+db.central.admin;
 const separate=sum(r.models,m=>m.series.filter(x=>x.m>=r.first+db.year*12&&x.m<r.first+12*(db.year+1)).length*base);
 return `<div class="split"><h1>Plataforma</h1>${btn('Estructura central','editor','central')}</div>
 <p>El mes 1 corresponde a ${monthName(r.first)}. Los corredores abren juntos en el mes 1. Elige la versión escalonada o cambia cada mes de apertura del 1 al 120.</p>
 <div class="picks">${cat.map(p=>`<div class="pick"><label><input type="checkbox" data-site="${p.id}" ${db.sites[p.id]?'checked':''}>${p.short}</label><label class="mes">Mes<input type="number" min="1" max="120" step="1" aria-label="Mes de apertura de ${p.short}" data-month="${p.id}" value="${db.sites[p.id]||1}" ${db.sites[p.id]?'':'disabled'}></label></div>`).join('')}</div>
 ${warn(r)}${kpis(r)}
 ${decade(r)}<section class="panel"><div class="split"><h2>Caja acumulada</h2><h2>${signed(r.total)}</h2></div>${plot(r)}
 ${note('Reactivación y garantías por '+money(r.activation)+'. Ahorro central estimado frente a estructuras independientes en el año '+(db.year+1)+' de '+money(separate-a.central)+'.')}</section>
 ${panel('Aportación por sede · año '+(db.year+1),table(['Sede','Mes inicial','Bodas','Propias','De Tamchén','Estancias','Ventas','Costos directos','Fijos','GOP','Central','Caja ATÅL'],r.models.map(m=>[link(names[m.id],'propiedades/'+m.id+'/resultados'),monthName(m.start),...volume(m.years[db.year]),...['revenue','variable','fixed','gop','central','earned'].map(k=>money(m.years[db.year][k]*m.rate))]))+note('MXN · Las estancias suman propias y derivadas. Un guion indica que la sede aún no abre. Puede haber pagos de preapertura. En Propiedades se ven años completos de cada sede por separado.'))}
 ${detail('Resultados consolidados por año',statement(r))}
 ${detail('Flujo mensual y anticipos',table(['Mes','Ventas','Cobrado','Anticipos retenidos','Inversión','Central','Flujo neto','Acumulado'],r.rows.map(x=>[monthName(x.m),...['revenue','receipts','ins','capex','central','net','total'].map(k=>money(x[k]))])))}
 ${detail('Demanda compartida y corredor',note('Las reservas adicionales de Just Us se atribuyen a la sede que hospeda. Se calculan con las bodas efectivas de Tamchén durante los meses comunes y se redondean hacia abajo por año operativo. La ficha independiente excluye estas ventas.')+table(['Destino','Tasa','Propias','Referidas','Ventas referidas · MXN'],r.models.filter(m=>sisters.includes(m.id)).map(m=>{const t=m.years[db.year];return [names[m.id],property(m.id).referral+'%',t.stays-t.refs,t.refs,money(t.refSales*m.rate)]}))+btn('Editar porcentajes','editor','central'))}
 <div class="bar">${link('Comparar una segunda apertura →','decisiones/segunda')}</div>`;
}
function decisions(){
 const section=location.hash.split('/')[1]||'prioridad';
 const tabs={prioridad:'Prioridad',renta:'Renta y equilibrio',segunda:'Segunda sede',riesgo:'Sensibilidad'};
 return `<h1>Decisiones</h1><div class="tabs">${Object.entries(tabs).map(([k,t])=>`<a href="#decisiones/${k}" class="${k===section?'on':''}">${t}</a>`).join('')}</div>`+
 (section==='renta'?rentView():section==='segunda'?pairView():section==='riesgo'?stressView():priority());
}
function priority(){
 const rows=cat.map(p=>{
  const r=run({[p.id]:1}),y=r.years[db.year],x=solve(p.id),gap=x.planned-x.even?.n;
  const risk=r.issues.length?'Revisar':y.earned<0?'Déficit':y.earned<db.target?'Bajo meta':'Cumple meta';
  return {id:p.id,name:p.short,cash:y.earned,capital:r.funding,recovery:r.recovery??999,even:x.even?.n??Infinity,risk,gap};
 }).sort((a,b)=>(ascending?1:-1)*(typeof a[sortKey]==='string'?a[sortKey].localeCompare(b[sortKey]):a[sortKey]-b[sortKey]));
 return note('Sedes independientes · año '+(db.year+1)+' · MXN. Selecciona un encabezado para ordenar. Meta anual por sede de '+money(db.target)+'.')+
 table(Object.entries({name:'Sede',capital:'Fondeo',cash:'Caja anual',even:'Estancias mín.',gap:'Holgura',recovery:'Recuperación',risk:'Estado'}).map(([k,l])=>btn(l+(k===sortKey?(ascending?' ↑':' ↓'):''),'sort',k,'link')),rows.map(x=>[btn(x.name,'rent',x.id,'link'),money(x.capital),signed(x.cash),num(x.even),num(x.gap),x.recovery===999?'> 120 meses':months(x.recovery),x.risk]))+
 note('Las sedes adicionales presuponen demanda propia desde su primer año. El orden financiero depende de que se materialice esa demanda. La holgura mide estancias previstas menos las necesarias para cubrir costos.');
}
function rentView(){
 const key=focus,q=property(key),x=solve(key),r=run({[key]:1}),w=x.counts.wedding;
 const cap=present(x.limit)?money(x.limit,2):'Sin margen',offer=q.lease.asked??q.lease.rent;
 const flows=r.rows.filter(z=>z.m>=r.first+db.months-1);
 const maximum=Math.max(0,r.activation+Math.min(...flows.map(z=>z.total)));
 const mixRows=q.lines.filter(k=>k!=='wedding'&&q.products[k].active).map(k=>[esc(q.products[k].name),...[x,x.even,x.goal].map(v=>v?v.counts[k].high+' / '+v.counts[k].low:'—')]);
 return `<div class="row">${sel('focus',names,key)}${btn('Ajustar meta y plazo','goal')}</div>${warn(r)}
 <p>${w.high} bodas de alta y ${w.low} de baja · Meta anual de ${money(db.target)} MXN · Año ${db.year+1}</p>
 ${metrics([['Renta mensual · '+currency(key),money(q.lease.rent,2)],['Techo para equilibrio',present(x.zero)?money(x.zero,2):'Sin margen'],['Techo para la meta',cap],['Diferencia vs. '+(q.lease.asked===null?'presupuesto':'solicitud'),present(x.limit)?signed(x.limit-offer):'—']])}
 ${panel('Mezcla mínima de ventas',table(['Producto · alta / baja','Previsto','Equilibrio','Meta ATÅL'],mixRows.concat([['*Estancias',x.planned,x.even?.n??'—',x.goal?.n??'—']]))+
 note('La búsqueda conserva las proporciones de producto y temporada con reservas enteras. Un guion indica que la mezcla no alcanza el umbral dentro de la capacidad modelada.')+
 (x.goal&&x.original?'<p>Para la meta se requieren '+Math.max(0,x.goal.n-x.planned)+' estancias adicionales, equivalentes a '+money(Math.max(0,x.goal.sales-x.original.sales))+' MXN de ventas adicionales.</p>':'')+
 (props[key].kind==='Villa'?'':detail('Sensibilidad a una boda',table(['Prueba','Equilibrio','Meta'],[['Una menos en alta',-1,0],['Una más en alta',1,0],['Una más en baja',0,1]].filter(a=>a[1]>=0||w.high).map(([label,a,b])=>{const z=solve(key,db.year,a,b);return [label,z.even?.n??'—',z.goal?.n??'—']})))))}
 ${panel('Límite de inversión inicial',`<h2>${money(maximum)} MXN</h2><p>Desembolso inicial recuperable al mes ${db.months}, manteniendo caja acumulada no negativa desde ese mes hasta el cierre. El presupuesto actual de activación es de ${money(r.activation)} MXN.</p>`+note('Se reemplaza el desembolso de apertura y garantía por el máximo recuperable, sin rentabilidad financiera exigida. El fondeo también cubre saldo de seguridad y desfases de cobro.'))}
 ${link('Revisar condiciones del propietario','propiedades/'+key+'/operacion')}`;
}
function pairView(){
 const a=db.anchor,b=db.second,c=comparison(a,b,db.delay),y=db.year;
 const summaryRows=[['Ventas del año',r=>r.years[y].revenue],['Fondeo máximo',r=>r.funding],['Estructura central del año',r=>r.years[y].central],['Caja anual',r=>r.years[y].earned],['Caja acumulada a 36 meses',r=>r.rows.find(x=>x.m===r.first+35).total],['*Caja acumulada a 120 meses',r=>r.total]];
 return `<div class="row"><label>Primera ${sel('anchor',names,a)}</label><label>Segunda ${sel('second',Object.fromEntries(Object.entries(names).filter(([k])=>k!==a)),b)}</label><label>Segunda apertura ${sel('delay',Object.fromEntries(Array.from({length:120},(_,i)=>[i,'Mes '+(i+1)])),db.delay)}</label></div>
 ${warn(c.pair)}<div class="call">${timingText(a,b)}</div>
 ${table(['MXN · año '+(y+1),names[a],names[a]+' + '+names[b],'Cambio'],summaryRows.map(([l,f])=>[l,money(f(c.solo)),money(f(c.pair)),signed(f(c.pair)-f(c.solo))]))}
 ${panel('Momento de incorporación',table(['Mes de apertura','Fondeo conjunto','Cambio de fondeo','Cambio de caja a 120 meses','Estado'],sequence(a,b).map(t=>[(t.d===db.delay?'*':'')+'Mes '+(t.d+1),money(t.pair.funding),signed(t.need),signed(t.delta),t.pair.issues.length?'Revisar':'Calculado'])))}
 ${btn('Usar esta combinación en Plataforma','applyPair','','')}`;
}
const sliders={stays:['Menos estancias',60,20],weddings:['Bodas menos por sede y año',8,2],price:['Reducción de tarifas',30,10],staff:['Aumento de nómina',40,15],maintenance:['Aumento de mantenimiento',50,20],capex:['Sobrecosto de reactivación',60,30],delay:['Meses de retraso',12,3]};
function stressResult(){
 const a=run(),b=run(db.sites,db.market,stress),y=db.year;
 return warn(b)+table(['MXN','Actual','Con cambios','Diferencia'],[['Ventas',z=>z.years[y].revenue],['Caja anual',z=>z.years[y].earned],['Fondeo',z=>z.funding],['Caja a 120 meses',z=>z.total]].map(([label,f])=>[label,money(f(a)),money(f(b)),signed(f(b)-f(a))]))+plot(b);
}
function stressView(){
 return `<p>${preset()} · Año ${db.year+1} · Prueba temporal</p><div class="grid"><section class="panel"><div class="bar">${btn('Aplicar los siete cambios','stress','all')}${btn('Restablecer','stress','clear')}</div>
 ${Object.entries(sliders).map(([k,[name,max]])=>`<label class="split">${name}<b id="val-${k}">${stress[k]||0}${['weddings','delay'].includes(k)?'':'%'}</b><input aria-label="${name}" type="range" data-stress="${k}" min="0" max="${max}" value="${stress[k]||0}"></label>`).join('')}</section>
 <section class="panel" id="impact">${stressResult()}</section></div>
 ${note('Se recortan bodas de alta primero. Las reservas fechadas marcan el mínimo. El retraso desplaza la operación dentro del horizonte, cobrando renta según lo planeado y gastos fijos durante la espera.')}`;
}

function volume(t){return t.rooms?[t.bodas,t.stays-t.refs,t.refs,t.stays]:['—','—','—','—']}
function decade(r,box=true){
 const all=aggregate(r.years),top=Math.max(...r.years.map(t=>Math.max(t.revenue,Math.abs(t.earned))),1);
 let sales=0,cash=0,need=0;
 const lines=r.years.map((t,i)=>{
  sales+=t.revenue;cash+=t.earned;
  const closing=r.first+12*(i+1)-1, end=r.rows.find(x=>x.m===closing);
  need=Math.max(need,...r.rows.filter(x=>x.m<=closing).map(x=>x.need));
  return [(i===db.year?'*':'')+btn('Año '+(i+1),'jump',i,'link'),t.bodas,t.stays,pct(t.blocked/t.rooms),money(t.revenue),money(t.gop),pct(t.gop/t.revenue),money(t.earned),signed(end.total)];
 });
 const trend=`<div class="trend">${r.years.map((t,i)=>`<button type="button" data-act="jump" data-arg="${i}" class="${i===db.year?'picked':''}" title="Año ${i+1} · Ventas ${money(t.revenue)} · Caja ${money(t.earned)}"><span>${brief(t.revenue)}</span><i><b style="height:${100*t.revenue/top}%"></b><em class="${t.earned<0?'loss':''}" style="height:${100*Math.abs(t.earned)/top}%"></em></i>A${i+1}</button>`).join('')}</div>`;
 const body=`<div class="split"><span class="eyebrow">MXN · Año 1 al 10</span><span class="key"><i></i>Ventas<i class="k-cash"></i>Caja anual<i class="k-loss"></i>Déficit</span></div>${trend}
 ${table(['Periodo','Bodas','Estancias','Ocupación¹','Ventas','GOP','Margen','Caja ATÅL','Saldo acumulado'],lines.concat([['*10 años',all.bodas,all.stays,pct(all.blocked/all.rooms),money(sales),money(all.gop),pct(all.gop/sales),money(cash),signed(r.total)]]))}
 ${note('Selecciona un año para actualizar el portal. ¹ Habitaciones-noche bloqueadas sobre las disponibles, incluidas exclusivas. El saldo acumula flujos desde la preapertura, después de inversión y anticipos retenidos. La caja ATÅL excluye la inversión inicial.')}
 ${detail('Acumulados y necesidad de fondeo',table(['Cierre','Bodas','Estancias','Ventas','GOP','Caja operativa ATÅL','Fondeo máximo a la fecha'],r.years.map((t,i)=>{
 const y=aggregate(r.years.slice(0,i+1)),last=r.first+(i+1)*12-1;
 return [monthName(last),y.bodas,y.stays,money(y.revenue),money(y.gop),money(y.earned),money(Math.max(0,...r.rows.filter(x=>x.m<=last).map(x=>x.need)))];
 })))}
 ${note('Plazo presupuestado desde la apertura · '+r.models.map(m=>names[m.id]+' '+property(m.id).lease.term+' meses').join(' · ')+'. El desempeño posterior depende de la renovación.')}`;
 return box?panel('Evolución a diez años',body):body;
}


let editingKey='',editingId='',timer;
function message(text){
 $('toast').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4800);
}
function save(){
 thresholds.clear();
 try{localStorage.setItem(storageKey,JSON.stringify(db));return true}
 catch{message('Guarda una copia desde Datos para conservar esta sesión.');return false}
}
function modal(title,body,foot=''){
 drawer.innerHTML=`<div class="drawerhead split"><h2>${esc(title)}</h2>${btn('Cerrar ×','close')}</div>${body}${foot}`;
 if(!drawer.open)drawer.showModal();drawer.scrollTop=0;
}
const field=(path,title,v,opts='')=>`<label>${esc(title)}<input type="number" name="${path}" value="${v??''}" ${opts.includes('min=')?'':'min="0"'} ${opts.includes('step=')?'':'step="any"'} ${opts.includes('optional')?'':'required'} ${opts}></label>`;
const stringField=(key,title,v)=>`<label class="wide">${esc(title)}<textarea name="${key}">${esc(v)}</textarea></label>`;
const fields=(...items)=>'<div class="fields">'+items.flat().join('')+'</div>';
const yes=(key,label,value)=>`<label class="checks"><input type="checkbox" name="${key}" ${value?'checked':''}>${label}</label>`;
const moneyNames={price:'Hospedaje',foodPrice:'Alimentos incluidos',experiencePrice:'Experiencia o producción',cleaning:'Limpieza y blancos',staff:'Personal incremental',food:'Alimentos',experience:'Experiencia',other:'Otros directos',option:'Opción incluida'};
const integer='step="1"', percent='max="100"';
function countsForm(q,k){
 const c=q.years[db.year].counts[k];
 return fields(seasonKeys.map(s=>field('years.'+db.year+'.counts.'+k+'.'+s,'Reservas en '+seasons[s].toLowerCase()+' · año '+(db.year+1),c[s],integer+' max="2200"')));
}
function productForm(q,k){
 const p=q.products[k],base='products.'+k+'.',n=breakfastCount(editingId,k);
 return (p.units?note(p.units+" habitaciones por reserva de la casa. La exclusiva bloquea las ocho."):"")+countsForm(q,k)+fields(yes(base+'active','Integrar en Economía',p.active),yes(base+'exclusive','Uso exclusivo',p.exclusive),
 field(base+'nights','Noches por reserva',p.nights,'min="1" max="365" step="1"'),field(base+'guests','Huéspedes',p.guests,'min="1" step="1"'),
 stringField(base+'inclusions','Incluye',p.inclusions))+
 '<h3>Precio por reserva antes de IVA</h3>'+
 fields(['price','foodPrice','experiencePrice'].flatMap(t=>seasonKeys.map(s=>field(base+'seasons.'+s+'.'+t,moneyNames[t]+' · '+seasons[s],p.seasons[s][t]))))+
 '<h3>Costos directos por reserva</h3>'+
 fields(Object.entries(p.costs).filter(([t])=>t!=='option'||p.optionIncluded).map(([t,v])=>field(base+'costs.'+t,t==='food'&&n?'Alimentos sin desayunos':moneyNames[t],t==='food'?v-400*n:v)))+
 (n?note(n+' desayunos para dos × '+money(sum(q.breakfast))+' por servicio. Cambia su costo en Comercial → Costo del desayuno para dos.'):'')+
 field('terms.commission','Comisión de la sede (%)',q.terms.commission,percent)+
 p.extras.map((e,i)=>{
   const linked=e.service==='breakfast'&&e.guests===2;
   const prefix=base+'extras.'+i+'.';
   return detail(esc(e.label),fields(...['high','low'].map(s=>field(prefix+s,'Precio · '+seasons[s],e[s])),
   ...['High','Low'].map(s=>field(prefix+'adoption'+s,'Contratación (%) · '+seasons[s.toLowerCase()],e['adoption'+s],percent)),
   linked?note('Costo vinculado al desayuno para dos · '+money(sum(q.breakfast)*e.servings)):field(prefix+'cost','Costo por venta',e.cost)));
 }).join('')+detail('Fuente e hipótesis',stringField(base+'source','Referencia',p.source));
}
function weddingForm(q){
 return countsForm(q,'wedding')+fields(field('terms.weddingCost','Costo directo por boda',q.terms.weddingCost),field('terms.commission','Comisión de la sede (%)',q.terms.commission,percent))+
 seasonKeys.map(s=>{
  const w=q.wedding[s],path='wedding.'+s+'.';
  const input=(key,label,opts='')=>field(path+key,label,w[key],opts);
  return detail('Temporada '+seasons[s].toLowerCase(),fields(input('nights','Noches vendidas','min="1" step="1" max="365"'),input('block','Noches bloqueadas','min="1" step="1" max="365"'),
  ...w.roomRates.map((v,i)=>field(path+'roomRates.'+i,(editingId==='sac-chich'?(i<5?'Máquinas':i<7?'Cisál':'Caliza'):'Habitación')+' · '+(i+1)+' / noche',v)),
  input('event','Cuota del evento'),input('extra','Otros ingresos propios'),input('service','Servicio cobrado'),input('taxes','Impuestos'),input('deposit','Depósito reembolsable'))+
  detail('Alimentos y recorrido opcionales',fields(...['meal','tour'].flatMap(k=>['Price','Cost','Adoption'].map((suffix,i)=>input(k+suffix,(k==='meal'?'Alimentos':'Ruta')+' · '+['venta','costo','contratación %'][i],i===2?percent:'')))))+
  stringField(path+'source','Referencia',w.source),'',true);
 }).join('');
}
function formContent(q,k){
 const bundle=(obj,path,keys)=>fields(keys.map(key=>field(path+key,labels[key]||key,obj[key],['baseFee','reserve','gopHurdle','incentive','commission','advance'].includes(key)?percent:'')));
 if(q?.products[k])return productForm(q,k);
 if(k==='wedding')return weddingForm(q);
 if(k==='breakfast')return '<p>Un desayuno servido para dos personas. Incluye plato caliente, fruta, pan, café y jugo.</p>'+fields(q.breakfast.map((v,i)=>field('breakfast.'+i,['Ingredientes y merma','Cocina y servicio incremental','Consumibles y lavado'][i],v)))+note('Just Us incluye tres servicios y Discover cuatro. Retail vende dos mañanas con la probabilidad de contratación capturada.');
 if(k==='fixed')return bundle(q.fixed,'fixed.',Object.keys(q.fixed))+fields(field('extraFixed','Otros costos anuales',q.extraFixed),field('otherRevenue','Otros ingresos anuales',q.otherRevenue))+(q.staffing?detail('Personal según la ocupación',q.staffing.map((s,i)=>stringField('staffing.'+i,['Guardia','Una pareja','Casa llena','Boda'][i],s)).join('')):'');
 if(k==='marketing')return bundle(q.terms,'terms.',['commission','marketing','weddingCost']);
 if(k==='operator')return bundle(q.terms,'terms.',['baseFee','reserve','gopHurdle','incentive','cashFloor'])+note('El operador cobra el incentivo sobre el excedente del GOP ajustado. El límite protege renta, reposición, central y caja mínima.');
 if(k==='lease')return fields(field('lease.rent','Renta presupuestada al mes',q.lease.rent),field('lease.asked','Renta solicitada, si se conoce',q.lease.asked,'optional'),field('lease.deposit','Garantía inicial',q.lease.deposit),...['start','grace','term'].map(t=>field('lease.'+t,labels[t],q.lease[t],t==='start'?'min="-12" max="120" step="1"':'step="1" max="360"')),stringField('lease.owner','Responsabilidades y negociación',q.lease.owner));
 if(k==='pre')return fields(...q.pre.flatMap(([name,cost,m],i)=>[field('pre.'+i+'.1',name,cost),field('pre.'+i+'.2','Meses antes de abrir',m,'max="24" step="1"')]),...['pre','floor','advance','lead'].map(t=>field('timing.'+t,labels[t],q.timing[t],t==='advance'?percent:t==='floor'?'':'step="1" max="24"')))+note('El saldo mínimo se suma al déficit mensual para calcular el fondeo. La provisión inicial de referencia de '+money(q.timing.initialWorking)+' se conserva como antecedente.');
 if(k==='note')return stringField('note','Situación del activo y evidencia disponible',q.note);
 if(k==='contracts')return stringField('commitments','Bodas heredadas · una línea por contrato',q.commitments)+note('Referencia | AAAA-MM-DD | venta propia | ya cobrado | anticipo transferido | costo directo. Cada contrato sustituye una boda del volumen previsto.')+
 stringField('dates','Llegadas de productos · una por línea',q.dates)+note('Usa AAAA-MM-DD seguido de un espacio y el código del producto. '+Object.entries(q.products).map(([key,v])=>esc(v.name)+' = '+key).join(' · '));
 if(k==='years')return q.years.map((y,i)=>detail('Año '+(i+1),fields(['price','fixed','interest','principal','tax','reinvestment'].map(t=>field('years.'+i+'.'+t,labels[t],y[t],['price','fixed'].includes(t)?'min="-99" max="500"':''))), '',i===db.year)).join('');
 if(k==='channels')return stringField('note','Hipótesis comerciales y evidencia',q.note)+stringField('evidence','Seguimiento comercial',q.evidence||'')+(q.channels||[]).map((ch,i)=>detail(esc(ch.channel),fields(stringField('channels.'+i+'.product','Producto',ch.product),...['goal','quotes','confirmed','cost'].map((t,j)=>field('channels.'+i+'.'+t,['Meta','Cotizaciones','Confirmadas','Inversión incluida en marketing'][j],ch[t]))))).join('');
 if(k==='central')return fields(`<label>Inicio del plan<input name="opening" type="month" value="${db.opening}" min="2027-01" max="2090-12" required></label>`,field('fx','MXN por USD',db.fx,'min="0.01"'),field('setup','Inversión central de arranque',db.setup),field('overlap','Demanda compartida (%)',db.overlap,percent))+
 ['','2'].map(s=>'<h3>'+(s?'Refuerzo para la segunda sede':'Primera sede')+'</h3>'+fields(['team','sales','systems','admin'].map((k,i)=>field('central.'+k+s,['Equipo','Comercialización','Sistemas','Administración'][i]+' / mes',db.central[k+s])))).join('')+
 fields(field('central8','Central con ocho sedes / mes',db.central8),...['tixnuc','cuzumal','tacubaya'].map(k=>field('markets.'+db.market+'.'+k+'.referral','Referencias a '+names[k]+' (%)',property(k).referral,percent)))+note('La estructura se activa desde la preapertura. Entre dos y ocho sedes el costo mensual aumenta linealmente hasta el presupuesto completo. La demanda compartida recorta el alojamiento propio desde la segunda sede. Cada porcentaje de referencia representa reservas Just Us adicionales por cada 100 bodas de Tamchén, por destino y año operativo.');
 if(k==='goal')return fields(field('target','Caja anual para ATÅL · MXN',db.target),field('months','Recuperación deseada en meses',db.months,'step="1" min="1" max="120"'));
 return '';
}
const formNames={breakfast:'Desayuno para dos',wedding:'Bodas',fixed:'Operación fija',marketing:'Comercialización',operator:'Operador y reservas',lease:'Propietario',pre:'Reactivación',years:'Plan financiero',central:'Estructura central',note:'Expediente',contracts:'Reservas y anticipos',channels:'Validación de demanda',goal:'Meta y recuperación'};
function openEdit(k){
 editingId=id||focus;editingKey=k;
 const q=property(editingId),can=editing||k==='goal',global=['central','goal'].includes(k);
 modal(formNames[k]||q.products[k].name,`<form id="editForm"><div class="drawerbody">
 <p class="eyebrow">${global?'ATÅL Collection · MXN':names[editingId]+' · '+currency(editingId)+' · '+markets[db.market]}</p>
 ${global?'':note('Las reservas se editan por año. Tarifas y costos unitarios se comparten entre los diez años del escenario.')}
 <fieldset style="border:0;padding:0;margin:0;min-width:0" ${can?'':'disabled'}>${formContent(q,k)}</fieldset>
 <div id="preview"></div></div><div class="drawerfoot split">${can?'<button type="submit">Guardar y volver</button>':btn('Activar edición','enable',k,'')}${btn('Cancelar','close')}</div></form>`);
 preview();
}
function changeDraft(form){
 const global=['central','goal'].includes(editingKey);
 const obj=copy(global?db:property(editingId));
 for(const input of form.elements){
   if(!input.name)continue;
   const path=input.name.split('.'),k=path.pop(),target=path.reduce((p,x)=>p[x],obj);
   let value=input.type==='checkbox'?input.checked:input.type==='number'?(input.value===''?null:Number(input.value)):input.value;
   if(input.name.endsWith('.costs.food'))value+=400*breakfastCount(editingId,editingKey);
   target[k]=value;
 }
 if(!global){
  pilotBooked(obj);
  for(const w of Object.values(obj.wedding))w.block=Math.max(w.block,w.nights);
 }
 return obj;
}
function preview(){
 const f=$('editForm');if(!f)return;
 const k=editingKey,key=editingId;
 try{
 const q=changeDraft(f);
 if(['central','goal'].includes(k)){ $('preview').innerHTML='';return }
 const old=run(),next=run(db.sites,db.market,{}, {[key]:q}),site=run({[key]:1},db.market,{}, {[key]:q}),a=site.years[db.year],before=run({[key]:1}).years[db.year];
 let html='';
 if(k==='breakfast'){
  const y=q.years[db.year].counts,tot=k=>q.products[k].active?y[k].high+y[k].low:0;
  const e=q.products.pareja.extras[0],retail=q.products.pareja.active?(y.pareja.high*e.adoptionHigh+y.pareja.low*e.adoptionLow)*e.servings/100:0;
  html=`<h3>Un servicio para dos · ${money(sum(q.breakfast),2)}</h3>`+table(['Incluido u opcional','Servicios','Costo anual'],[['Just Us',3*tot('justus')],['Discover',4*tot('discover')],['Retail',retail]].map(([l,n])=>[l,num(n,2),money(n*sum(q.breakfast),2)]));
 }
 if(k==='wedding'||q.products[k]){
 const us=seasonKeys.map(s=>unit(key,q,k,s,1+q.years[db.year].price/100));
 const rows=[['Precio del paquete','price'],['Alimentos opcionales','food'],['Rutas opcionales','trip'],['Venta esperada','revenue'],['Costo directo con extras','cost'],['Comisión','commission'],['*Contribución','contribution']];
 if(k==='wedding')rows.unshift(['Habitaciones × noches',(_,s)=>sum(q.wedding[s].roomRates)*q.wedding[s].nights],['Cuota de evento',(_,s)=>q.wedding[s].event],['*Total que paga el cliente',(u,s)=>u.price+q.wedding[s].taxes+q.wedding[s].service+q.wedding[s].deposit]);
 html+=table(['Por reserva','Alta','Baja'],rows.map(([l,t])=>[l,...us.map((u,i)=>money(typeof t==='function'?t(u,seasonKeys[i]):u[t],2))]).concat([['Margen',...us.map(u=>pct(u.contribution/u.revenue))]]));
 if(k==='wedding')html+=note('El total del cliente incluye servicio, impuestos y garantía. La venta operativa excluye estos cargos. El bloqueo cubre como mínimo las noches vendidas.');
 }
 $('preview').innerHTML=html+warn(site)+warn(next)+panel('Impacto en caja · año '+(db.year+1),table(['MXN','Proyección','Cambio'],[['Sede independiente',money(a.earned,2),signed(a.earned-before.earned)],['Plataforma',money(next.years[db.year].earned,2),signed(next.years[db.year].earned-old.years[db.year].earned)]]))+(!db.sites[key]?note('Para ver el efecto consolidado, agrega esta propiedad a Plataforma.'):'');
 }catch(e){$('preview').innerHTML='<p class="call bad">'+esc(e.message)+'</p>'}
}

function dataMenu(){
 modal('Administrar datos',`<div class="drawerbody"><h3>Compartir con Río Capital</h3><p>Descarga una copia HTML con los escenarios, la selección y los cambios guardados. La copia abre en modo ejecutivo.</p>
 ${btn('Descargar copia HTML','download','','')}<h3 class="sub">Respaldo de supuestos</h3>
 <div class="bar">${btn('Exportar JSON','export')}${editing?btn('Importar JSON v21','import'):''}</div>
 <p>Los cambios se guardan en este navegador. Cada archivo descargado conserva una instantánea independiente. El modo ejecutivo evita cambios accidentales. Quien reciba el archivo podrá consultar y editar sus datos.</p>
 <h3 class="sub">Volver al punto de partida</h3><p>Recupera los supuestos originales de la v21 y borra los cambios guardados en este navegador. Exporta antes un JSON si quieres conservarlos.</p>
 ${btn('Restablecer supuestos originales','reset')}
 <div class="bar">${btn('Método y supuestos','method')}</div></div>`);
}
function methods(){
 modal('Método y supuestos',`<div class="drawerbody">
 <h3>Qué se está evaluando</h3><p>Arrendamiento y operación de ocho activos potenciales. Todas las cifras son proyecciones de trabajo. En las fichas, Sac Chich se costea en USD y las demás sedes en MXN. El consolidado convierte a ${num(db.fx,2)} MXN por USD.</p>
 <h3>Una sola previsión por año</h3><p>Las fichas muestran los doce meses desde la apertura individual. Resumen y Plataforma usan años comunes a partir de ${monthName(pilotMonthNum(db.opening))}. Una sede que entra en el mes 7 aporta seis meses el primer año. La columna de caja por sede descuenta la central compartida entre sedes en preparación y operación.</p>
 <h3>Demanda y maduración</h3><p>Una estancia es una reserva, independientemente de su duración. Las bodas se cuentan aparte. El escenario base inicia con 12 bodas y 120 estancias en Tamchén. Las 10 bodas de referencia sustentan el arranque conservador. En Sac Chich, las 120 estancias base suponen 56 reservas de Casa de Máquinas, 57 de Casa Sisal y 7 exclusivas de las tres casas. Se valida la capacidad de cada casa por mes. La venta simultánea a grupos distintos, el precio y los gastos de cada casa quedan por confirmar.</p>
 <p>Tixnuc, Cuzumal y Tacubaya tienen el mismo plan propio inicial de 6 bodas y 80 estancias base. Cada una puede recibir reservas adicionales de Just Us en el mes de la boda de Tamchén. Se cuentan únicamente bodas coincidentes con la operación de ambas sedes. La tasa por destino se aplica acumulando fracciones dentro de cada año operativo y tomando reservas enteras. Solo el destino registra esta venta. Supuesto editable de 20%, 30% y 40% según escenario, sujeto a confirmar traslados y demanda, especialmente en Tacubaya.</p>
 <p>Los primeros tres años son metas comerciales. Del cuarto al décimo se propone un crecimiento cada vez menor hasta una meta de madurez, con redondeo a reservas enteras. Sac Chich se limita inicialmente a 48 bodas en expansión. Se pueden editar los volúmenes de cada año en Comercial. Importes en moneda constante, sin alzas automáticas de tarifas, costos ni renta. La continuidad posterior al plazo de cada contrato supone su renovación en los mismos términos. No se incluye valor de salida.</p>
 <h3>Caja y fondeo</h3><p>Ventas propias menos costos directos, comisiones, marketing y gastos fijos dan el GOP. El honorario base reduce el GOP. El bono grava el excedente sobre el umbral y queda limitado por la caja restante después de renta, central, reserva y protección mínima. La caja anual descuenta además intereses, principal, impuestos y reinversión capturados.</p>
 <p>El flujo de efectivo depende del mes de cobro y de los pagos de apertura. Los anticipos quedan apartados hasta la prestación. El fondeo máximo cubre el peor déficit mensual más los saldos mínimos de sedes activas. Se supone que ATÅL puede compartir la liquidez disponible. La recuperación es el primer mes tras el último saldo acumulado negativo. La garantía se desembolsa al inicio sin recuperación presupuestada al cierre.</p>
 <h3>Inventario y contratos</h3><p>Alta de noviembre a abril, hasta mayo en Sac Chich. Las bodas y exclusivas bloquean la propiedad. Se revisan cruces de reservas fechadas y capacidad agregada mensual. La demanda sin fecha se reparte por temporada. Confirma fechas reales, accesos y proveedores antes de comprometer el calendario.</p>
 <h3>Equilibrio y renta</h3><p>El cálculo conserva bodas y distribución de estancias por producto y temporada. Prueba cantidades enteras y recalcula la caja y el bono del operador. La renta límite usa la demanda actual. El plazo deseado se aplica a la recuperación simple del desembolso inicial. Los techos son referencias para negociar.</p>
 <p>La prueba de segunda sede compara un horizonte común de 120 meses. Da prioridad al mayor aumento de caja entre fechas ensayadas, sujeto a revisar el fondeo adicional. Las hipótesis de ahorro se contrastan con el costo de una central completa por sede.</p></div>`);
}
function download(html){
 const data=copy(db);data.uid='atal-'+Date.now()+'-'+Math.random().toString(36).slice(2);
 let content=JSON.stringify(data);
 if(html){
  const doc=document.documentElement.cloneNode(true);
  for(const key of ['app','nav','filters','drawer','toast'])doc.querySelector('#'+key).replaceChildren();
  doc.querySelector('#drawer').removeAttribute('open');
  // La copia conserva los supuestos guardados; estilos, fotos y código se cargan desde el sitio publicado.
  const store=doc.querySelector('#store');store.removeAttribute('src');store.textContent='window.ATAL_ESCENARIOS='+content.replace(/</g,'\\u003c');
  const base=document.createElement('base');base.href=location.href.split('#')[0];doc.querySelector('head').prepend(base);
  content='<!doctype html>\n'+doc.outerHTML;
 }
 const url=URL.createObjectURL(new Blob([content],{type:html?'text/html;charset=utf-8':'application/json'}));
 const a=document.createElement('a');a.download='ATAL_Collection_v21_'+(html?'copia.html':'datos.json');a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function validData(candidate){
 if(candidate?.version!==21||!Object.hasOwn(markets,candidate.market)||!Number.isInteger(candidate.year)||candidate.year<0||candidate.year>9||!Object.keys(candidate.sites||{}).length)return false;
 function check(v,ref){
  if(ref===null)return v===null||present(v)&&v>=0;
  if(typeof ref==='number')return present(v);
  if(typeof ref!=='object')return typeof v===typeof ref;
  if(!v||typeof v!=='object')return false;
  if(Array.isArray(ref)&&(!Array.isArray(v)||ref.length!==v.length))return false;
  return Object.keys(ref).every(k=>Object.hasOwn(v,k)&&check(v[k],ref[k]));
 }
 if(!check({...candidate,sites:initial.sites},initial)||!Object.hasOwn(props,candidate.anchor)||!Object.hasOwn(props,candidate.second)||candidate.anchor===candidate.second)return false;
 if(!Object.entries(candidate.sites).every(([k,v])=>Object.hasOwn(props,k)&&Number.isInteger(v)&&v>=1&&v<=120)||candidate.fx<=0||!pilotMonthNum(candidate.opening))return false;
 for(const m of Object.keys(markets))for(const k of Object.keys(props)){
   const q=candidate.markets[m][k];
   if(q.timing.pre>24||q.lease.start< -12||q.pre.some(a=>a[2]>24)||q.lines.join()!==initial.markets[m][k].lines.join())return false;
   if(Object.keys(q.products).join()!==Object.keys(initial.markets[m][k].products).join())return false;
   if(Object.values(q.wedding).some(w=>w.nights>365||w.block>365))return false;
   if(q.years.some(y=>Object.values(y.counts).some(c=>[c.high,c.low].some(n=>!Number.isInteger(n)||n<0||n>2200))))return false;
   pilotBooked(q);
 }
 return true;
}
$('import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const previous=db;
 try{
  const candidate=JSON.parse(await file.text());
  if(!validData(candidate))throw Error('Usa una exportación JSON completa de la v21.');
  if(!confirm('¿Sustituir los escenarios guardados en esta copia por los del archivo?'))return;
  db=candidate;thresholds.clear();for(const m in markets)run(Object.fromEntries(cat.map(p=>[p.id,1])),m);
  render();save();drawer.close();message('Datos importados.');
 }catch(error){db=previous;thresholds.clear();render();alert(error.message)}
 finally{e.target.value=''}
};
document.addEventListener('submit',e=>{
 if(e.target.id!=='editForm')return;
 e.preventDefault();
 if(!editing&&editingKey!=='goal')return;
 const previous=db;
 try{
  const draft=changeDraft(e.target);
  if(['central','goal'].includes(editingKey))db=draft;
  else db={...db,markets:{...db.markets,[db.market]:{...db.markets[db.market],[editingId]:draft}}};
  if(db.central8<sum(Object.values(db.central)))throw Error('La central de ocho sedes debe cubrir el costo de las primeras dos.');
  const r=run({[editingId]:1});
  if(r.issues.some(x=>!x.includes('renovación')))throw Error(r.issues.join(' · '));
  thresholds.clear();render();drawer.close();if(save())message('Cambios guardados. Proyección actualizada.');
 }catch(error){db=previous;thresholds.clear();$('preview').innerHTML='<p class="call bad">'+esc(error.message)+'</p>'}
});
document.addEventListener('input',e=>{
 if(e.target.form?.id==='editForm')preview();
 const k=e.target.dataset.stress;
 if(k){stress[k]=Number(e.target.value);$('val-'+k).textContent=stress[k]+(['weddings','delay'].includes(k)?'':'%');$('impact').innerHTML=stressResult()}
});
function go(path){if(location.hash==='#'+path)render();else location.hash=path}
document.addEventListener('change',e=>{
 const el=e.target,{control,site,month}=el.dataset,v=el.value;
 if(!control&&!site&&!month)return;
 if(site){
  if(el.checked)db.sites[site]=1;
  else if(Object.keys(db.sites).length>1)delete db.sites[site];
  else message('La simulación requiere al menos una sede.');
 }
 if(month){if(el.checkValidity()&&v!=='')db.sites[month]=Number(v);else message('Elige un mes del 1 al 120.')}
 if(control==='preset'){
   if(v==='Personalizada'){go('plataforma');return}
   db.sites=copy(presets[v]);
 }
 if(control==='property'){go('propiedades/'+v+'/'+tab);return}
 if(control==='year'||control==='delay')db[control]=Number(v);
 if(control==='focus')focus=v;
 if(control==='anchor'||control==='second'){
   if(control==='anchor'&&v===db.second)db.second=db.anchor;
   db[control]=v;
 }
 save();render();
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,arg}=b.dataset;
 switch(act){
  case 'jump':db.year=Number(arg);save();render();break;
  case 'market':db.market=arg;save();render();break;
  case 'mode':editing=!editing;render();break;
  case 'close':drawer.close();break;
  case 'enable':editing=true;render();openEdit(arg);break;
  case 'editor':openEdit(arg);break;
  case 'goal':openEdit('goal');break;
  case 'photo':modal(names[arg],'<div class="drawerbody">'+props[arg].photos.map(p=>`<img src="${p.src}" alt="${esc(p.alt)}"><p>${esc(p.alt)} · <a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.credit)}</a></p>`).join('')+'</div>');break;
  case 'data':dataMenu();break;
  case 'method':methods();break;
  case 'download':download(true);break;
  case 'export':download(false);break;
  case 'import':$('import').click();break;
  case 'skip':e.preventDefault();app.focus();break;
  case 'reset':
   if(arg!=='ok'){b.dataset.arg='ok';b.textContent='Confirmar: borrar mis cambios';b.classList.remove('quiet');break}
   db=copy(initial);thresholds.clear();try{localStorage.removeItem(storageKey)}catch{}
   render();drawer.close();message('Supuestos originales restablecidos.');break;
  case 'sort':ascending=sortKey===arg?!ascending:arg!=='cash';sortKey=arg;render();break;
  case 'rent':focus=arg;go('decisiones/renta');break;
  case 'pair':[db.anchor,db.second]=arg.split('/');db.delay=Number(arg.split('/')[2]||0);save();go('decisiones/segunda');break;
  case 'applyPair':db.sites={[db.anchor]:1,[db.second]:db.delay+1};save();go('plataforma');break;
  case 'stress':stress=arg==='clear'?{}:Object.fromEntries(Object.entries(sliders).map(([key,a])=>[key,a[2]]));render();break;
 }
});
drawer.addEventListener('click',e=>{if(e.target===drawer)drawer.close()});
window.addEventListener('hashchange',()=>{drawer.close();window.scrollTo(0,0);render()});
render();
