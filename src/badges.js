import {goalTargets,normalizeWorkdays} from './goals.js';
import {saleDepartmentId} from './departments.js';
export const BADGES=[
 {id:'first',name:'Clap de départ',rule:'Votre première vente de service confirmée.',icon:'clap',metal:'gold'},
 {id:'speed',name:'Vitesse Lumière',rule:'Deux ventes confirmées en moins de 10 secondes.',icon:'bolt',metal:'silver'},
 {id:'pillar',name:'Pilier du Rayon',rule:'Une saisie sur cinq jours travaillés consécutifs.',icon:'pillar',metal:'bronze'},
 {id:'overclock',name:'Overclocking',rule:'Plus de 120 % de la cible quotidienne d’un service.',icon:'chip',metal:'silver'},
 {id:'hat',name:'Tour de passe-passe',rule:'Trois services différents vendus dans une journée.',icon:'hat',metal:'bronze'},
 {id:'menu',name:'Menu dégustation',rule:'Cinq services différents vendus dans une journée.',icon:'menu',metal:'gold'},
 {id:'bullseye',name:'Dans le mille',rule:'Atteindre exactement une cible quotidienne positive.',icon:'target',metal:'silver'},
 {id:'double',name:'Double dose',rule:'Atteindre les cibles quotidiennes de deux services le même jour.',icon:'double',metal:'bronze'},
 {id:'triple',name:'Triplé gagnant',rule:'Atteindre les cibles quotidiennes de trois services le même jour.',icon:'triple',metal:'gold'},
 {id:'smoke',name:'Le compteur a fumé',rule:'Atteindre 200 % de la cible quotidienne d’un service.',icon:'gauge',metal:'gold'},
 {id:'swiss',name:'Couteau suisse',rule:'Vendre chacun des services actifs du magasin dans un même mois.',icon:'swiss',metal:'silver'},
 {id:'steady',name:'La force tranquille',rule:'Atteindre une cible sur trois jours travaillés consécutifs.',icon:'turtle',metal:'bronze'},
 {id:'fifty',name:'Demi-centurion',rule:'Cumuler 50 ventes de services confirmées.',icon:'50',metal:'silver'},
 {id:'hundred',name:'Un centime de légende',rule:'Cumuler 100 ventes de services confirmées.',icon:'100',metal:'gold'},
];
export const RANKS=[[0,'Nouvelle recrue du rayon'],[2,'Apprenti du bip'],[4,'Agent très spécial'],[6,'Architecte du service'],[9,'Légende du rayon'],[BADGES.length,'Boss de fin de magasin']];
export function badgeRank(count){return [...RANKS].reverse().find(([n])=>count>=n)?.[1]||RANKS[0][1];}
export function consecutiveDays(days,date,workdays,predicate){
 const schedule=normalizeWorkdays(workdays);let streak=0;
 const cursor=new Date(date+'T12:00:00Z');
 for(let i=0;i<370;i++){
  const key=cursor.toISOString().slice(0,10);
  if(schedule.includes(cursor.getUTCDay())){if(!predicate(days[key]))break;streak++;}
  cursor.setUTCDate(cursor.getUTCDate()-1);
 }
 return streak;
}
export function badgeDay(sales,{date,goals,workdays,departmentId}){
 const rows=sales.filter(s=>!s.deletedAt&&s.source==='sale'&&s.businessDate===date&&saleDepartmentId(s)===departmentId).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)||String(a.id).localeCompare(String(b.id)));
 const counts={},events={},serviceFirstAt={},reached=new Set();let reachedAt=null;let speed=false,exact=false,overclock=false,smoke=false;
 for(let i=0;i<rows.length;i++){
  const sale=rows[i],service=Number(sale.serviceId),count=counts[service]=(counts[service]||0)+1;
  const at=Date.parse(sale.createdAt),target=goalTargets(goals?.[`s${service}`],date,workdays)?.day;
  if(serviceFirstAt[service]===undefined)serviceFirstAt[service]=at;
  const unlock=id=>{if(!events[id])events[id]=at};
  if(i===0)unlock('first');
  if(i>0&&at-Date.parse(rows[i-1].createdAt)<10000){speed=true;unlock('speed');}
  const distinct=Object.keys(counts).length;
  if(distinct>=3)unlock('hat');if(distinct>=5)unlock('menu');
  if(target>0){
   if(count===target){exact=true;unlock('bullseye');}
   if(count>=target){reached.add(service);if(reachedAt===null)reachedAt=at;}
   if(count>1.2*target){overclock=true;unlock('overclock');}
   if(count>=2*target){smoke=true;unlock('smoke');}
   if(reached.size>=2)unlock('double');if(reached.size>=3)unlock('triple');
  }
 }
 return {date,count:rows.length,services:Object.keys(counts).map(Number),reached:reached.size,speed,exact,overclock,smoke,events,serviceFirstAt,reachedAt,lastAt:rows.length?Date.parse(rows.at(-1).createdAt):null,firstAt:rows.length?Date.parse(rows[0].createdAt):null};
}
export function updateBadgeProgress(previous,{sales,date,goals,workdays,departmentId,serviceIds,startedAt,now,sellerName,storeName,storeId,sellerId}){
 const state=previous||{},days={...(state.days||{})},awards={...(state.awards||{})};
 const valid=sales.filter(s=>Number(s.sellerId)===Number(sellerId)&&Number.isFinite(Date.parse(s.createdAt))&&Date.parse(s.createdAt)>=startedAt&&Date.parse(s.createdAt)<=now-6000);
 const dates=[...new Set([...valid.map(s=>s.businessDate),date,...Object.keys(days).filter(d=>d>= (state.through||date))])].filter(d=>d<=date&&/^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
 let total=state.total||0;
 const grant=(id,at)=>{if(awards[id]||!Number.isFinite(at))return;awards[id]={id,obtainedAt:new Date(at).toISOString(),validatedAt:new Date(now).toISOString(),sellerName:String(sellerName||'').split(/\s+/)[0],storeName,storeId,sellerId};};
 for(const d of dates){
  const before=total,prior=days[d]?.count||0;
  const current=badgeDay(valid,{date:d,goals,workdays,departmentId});total+=current.count-prior;days[d]=current;
  for(const [id,at] of Object.entries(current.events))grant(id,at);
  const rows=valid.filter(s=>s.businessDate===d&&!s.deletedAt&&s.source==='sale'&&saleDepartmentId(s)===departmentId).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
  for(const [threshold,id] of [[50,'fifty'],[100,'hundred']])if(total>=threshold&&rows.length)grant(id,Date.parse(rows[Math.max(0,Math.min(rows.length-1,threshold-(before-prior)-1))].createdAt));
  if(consecutiveDays(days,d,workdays,x=>x?.count>0)>=5)grant('pillar',current.firstAt);
  if(consecutiveDays(days,d,workdays,x=>x?.reached>0)>=3)grant('steady',current.reachedAt);
  const month=Object.values(days).filter(x=>x.date<=d&&x.date.slice(0,7)===d.slice(0,7));
  const firstService=id=>Math.min(...month.filter(x=>x.services.includes(Number(id))).map(x=>x.serviceFirstAt?.[id]??x.lastAt));
  if(serviceIds.length&&serviceIds.every(id=>month.some(x=>x.services.includes(Number(id)))))grant('swiss',Math.max(...serviceIds.map(firstService)));
 }
 // Les agrégats des 45 derniers jours suffisent aux mois et séries ; total à vie conservé.
 const cutoff=new Date(date+'T12:00:00Z');cutoff.setUTCDate(cutoff.getUTCDate()-45);
 for(const d of Object.keys(days))if(d<cutoff.toISOString().slice(0,10))delete days[d];
 return {days,total:Math.max(0,total),awards,through:date,startedAt};
}
