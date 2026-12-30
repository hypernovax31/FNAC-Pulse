import {presenceArtwork} from './geo-presence.js';
import {allocateBadgeRewards} from './badge-rewards.js';
import {goalTargets,normalizeWorkdays} from './goals.js';
import {updateExpandedBadges} from './badges-expanded.js';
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
 {id:'smoke',name:'Le compteur surchauffe',rule:'Atteindre 200 % de la cible quotidienne d’un service.',icon:'gauge',metal:'gold'},
 {id:'swiss',name:'Couteau suisse',rule:'Vendre chacun des services actifs du magasin dans un même mois.',icon:'swiss',metal:'silver'},
 {id:'steady',name:'La force tranquille',rule:'Atteindre une cible sur trois jours travaillés consécutifs.',icon:'turtle',metal:'bronze'},
 {id:'fifty',name:'Demi-centurion',rule:'Cumuler 50 ventes de services confirmées.',icon:'50',metal:'silver'},
 {id:'hundred',name:'Un centime de légende',rule:'Cumuler 100 ventes de services confirmées.',icon:'100',metal:'gold'},
 {id:'weekly-piece',name:'La médaille de la semaine',rule:'Une semaine au rendez-vous : ouvre la PWA chaque jour prévu au planning, à moins de 200 mètres du magasin, et décroche le platine !',short:'ÉDITION HEBDOMADAIRE',icon:'compass',metal:'platinum',repeat:'week'},
 {id:'weekly-ritual',name:'Le petit rituel',rule:'Enregistrer au moins une vente de service dans la semaine.',short:'1 VENTE · 1 SEMAINE',icon:'coffee',metal:'copper',repeat:'week'},
 {id:'weekly-contract',name:'Contrat rempli',rule:'Atteindre une cible hebdomadaire positive sur un service.',short:'OBJECTIF HEBDOMADAIRE',icon:'check',metal:'emerald',repeat:'week'},
 {id:'seven',name:'Sept à la maison',rule:'Réaliser 7 ventes de services dans une journée.',short:'7 VENTES · 1 JOUR',icon:'seven',metal:'rose'},
 {id:'ten-week',name:'La dizaine qui fait plaisir',rule:'Réaliser 10 ventes de services dans une semaine.',short:'10 VENTES · 1 SEMAINE',icon:'ten',metal:'cobalt'},
 {id:'three-days',name:'Jamais deux sans trois',rule:'Une vente sur trois jours travaillés consécutifs.',short:'3 JOURS TRAVAILLÉS',icon:'steps',metal:'copper'},
 {id:'balanced',name:'Sans favori',rule:'Vendre au moins 3 unités de chacun de 3 services différents dans la semaine.',short:'3 SERVICES × 3 VENTES',icon:'balance',metal:'titanium'},
 {id:'comeback',name:'Le retour du héros',rule:'Après un jour travaillé sans vente, atteindre une cible le jour travaillé suivant.',short:'REBONDIR · OBJECTIF ATTEINT',icon:'phoenix',metal:'rose'},
 {id:'metronome',name:'Le métronome',rule:'Atteindre la cible hebdomadaire du même service sur 3 semaines consécutives.',short:'3 SEMAINES · MÊME SERVICE',icon:'pendulum',metal:'emerald'},
 {id:'four-weeks',name:'Pas un feu de paille',rule:'Réaliser au moins une vente dans chacune de 4 semaines consécutives.',short:'4 SEMAINES CONSÉCUTIVES',icon:'lantern',metal:'copper'},
 {id:'quarter-thousand',name:'Quart de millier',rule:'Cumuler 250 ventes de services confirmées.',short:'250 VENTES CONFIRMÉES',icon:'250',metal:'titanium'},
 {id:'half-thousand',name:'Le demi-millénaire',rule:'Cumuler 500 ventes de services confirmées.',short:'500 VENTES CONFIRMÉES',icon:'500',metal:'obsidian'},
 {id:'attendance-fortnight',name:'Le Badge de la quinzaine',rule:'Ouvrir la PWA chaque jour travaillé du 1 au 15, ou du 16 à la fin du mois.',short:'PRÉSENCE · QUINZAINE',icon:'calendar-half',metal:'rose',repeat:'fortnight'},
 {id:'attendance-month',name:'Le médaillon du Mois',rule:'Ouvrir la PWA chaque jour travaillé d’un mois civil entier.',short:'PRÉSENCE · MOIS COMPLET',icon:'moon',metal:'gold',repeat:'month'},
 {id:'attendance-quarter',name:'La médaille du Trimestre',rule:'Ouvrir la PWA chaque jour travaillé des 3 mois d’un trimestre civil.',short:'PRÉSENCE · TRIMESTRE',icon:'orbit',metal:'titanium',repeat:'quarter'},
 {id:'hour-sprinter',name:'Sprinteur de l’heure',rule:'Réaliser 5 ventes de services dans une fenêtre glissante de 60 minutes.',short:'5 VENTES · 60 MIN',icon:'stopwatch',metal:'cobalt'},
 {id:'hour-champion',name:'Champion de l’heure',rule:'Réaliser 10 ventes de services dans une fenêtre glissante de 60 minutes.',short:'10 VENTES · 60 MIN',icon:'crown-clock',metal:'obsidian'},
 {id:'podium-1',name:'L’or du podium',rule:'Ta semaine brille au sommet : termine 1er en services de ton département sur l’ensemble de la semaine.',short:'1ER · PODIUM HEBDOMADAIRE',icon:'podium-gold',metal:'gold',repeat:'podium'},
 {id:'podium-2',name:'L’argent du podium',rule:'Une semaine qui vaut de l’argent : termine 2ème en services de ton département sur l’ensemble de la semaine.',short:'2E · PODIUM HEBDOMADAIRE',icon:'podium-silver',metal:'silver',repeat:'podium'},
 {id:'podium-3',name:'Le bronze du podium',rule:'Une place sur le podium, ça se collectionne : termine 3ème en services de ton département sur l’ensemble de la semaine.',short:'3E · PODIUM HEBDOMADAIRE',icon:'podium-bronze',metal:'bronze',repeat:'podium'},
 {id:'attendance-year',name:'La médaille de l’année',rule:'Une année qui se grave : ouvre la PWA en magasin chaque jour prévu au planning pour gagner ta médaille sertie de pierres précieuses !',short:'PRÉSENCE · ANNÉE COMPLÈTE',icon:'gem',metal:'heirloom',repeat:'year'},
];
export const CUMUL_BADGE_IDS=['fifty','hundred','quarter-thousand','half-thousand'];
const DESCRIPTIONS={
 first:'Ta première vente de service, et voilà ta collection lancée. Le début d’une belle histoire !',
 speed:'Deux ventes en moins de 10 secondes : même FnacShop a dû reprendre son souffle !',
 pillar:'Une vente ou plus sur chacun de tes 5 jours travaillés consécutifs : le rayon peut compter sur toi !',
 overclock:'Dépasse 120 % de la cible du jour sur un service : tu viens de débloquer le mode turbo !',
 hat:'Vends 3 services différents dans la journée : tu as plus d’un tour dans ton rayon !',
 menu:'5 services différents dans la même journée : aujourd’hui, tu proposes la carte complète !',
 bullseye:'Atteins pile une cible quotidienne de service : ni trop tôt, ni à côté, en plein dans le mille !',
 double:'Atteins les cibles de 2 services dans la même journée : une réussite, c’est bien. Deux, c’est encore mieux !',
 triple:'Atteins les cibles de 3 services dans la journée : jamais deux sans un superbe troisième !',
 smoke:'Atteins 200 % de la cible du jour sur un service : le compteur a fumé !',
 swiss:'Vends chacun des services dans le même mois : à chaque besoin, tu as une solution !',
 steady:'Atteins une cible quotidienne sur chacun de tes 3 jours travaillés consécutifs : sans faire de bruit, tu fais du chemin !',
 fifty:'Cumule 50 ventes de services : cinquante bonnes raisons d’être fier de ton parcours !',
 hundred:'Cumule 100 ventes de services : le compte est rond, et ta collection prend du galon !',
 'weekly-piece':'Une semaine au rendez-vous : ouvre la PWA chaque jour prévu au planning, à moins de 200 mètres du magasin, et décroche le platine !',
 'weekly-ritual':'Une vente de service dans la semaine suffit : un petit geste pour le compteur, une nouvelle médaille pour ta collection !',
 'weekly-contract':'Atteins une cible hebdomadaire de service : ta mission de la semaine se transforme en médaille de collection !',
 seven:'Réalise 7 ventes de services dans la journée : le chiffre porte-bonheur vient de trouver sa place dans ta collection !',
 'ten-week':'Réunis 10 ventes de services dans la semaine : dix petits pas, une belle médaille à l’arrivée !',
 'three-days':'Enregistre une vente ou plus sur chacun de tes 3 jours travaillés consécutifs : tu prends le rythme, la collection suit !',
 balanced:'Vends au moins 3 unités de chacun de 3 services différents dans la semaine : chez toi, tout le monde a sa chance !',
 comeback:'Un jour travaillé sans vente ? Atteins une cible quotidienne au prochain jour travaillé : les plus beaux retours méritent une médaille !',
 'four-weeks':'Réalise une vente ou plus chaque semaine pendant 4 semaines consécutives : chez toi, la flamme ne fait pas que passer !',
 'quarter-thousand':'Cumule 250 ventes de services : petit à petit, tu construis une sacrée légende !',
 'half-thousand':'Cumule 500 ventes de services : à ce niveau-là, ton compteur mérite son propre tapis rouge !',
 'attendance-fortnight':'Du 1er au 15, ou du 16 à la fin du mois, ouvre la PWA chaque jour travaillé : une quinzaine au calendrier, un nouveau souvenir à collectionner !',
 'attendance-month':'Un mois qui vaut de l’or : ouvre la PWA en magasin chaque jour prévu au planning, dans un rayon de 200 mètres, et complète ta collection !',
 'attendance-quarter':'Ouvre la PWA chaque jour travaillé d’un trimestre civil : trois mois dans le rythme, une fidélité qui mérite d’être gravée !',
 'hour-sprinter':'Réalise 5 ventes de services en 60 minutes : une belle accélération, une médaille à la clé !',
 'hour-champion':'Réalise 10 ventes de services en 60 minutes : quelle heure de gloire pour ta collection !',
};
for(const badge of BADGES){badge.condition=badge.rule;badge.rule=DESCRIPTIONS[badge.id]||badge.rule;if(badge.id==='metronome')badge.retired=true;}
export const LEGACY_BADGE_IDS=BADGES.slice(0,14).map(b=>b.id);
const SHORTS={first:'PREMIÈRE VENTE',speed:'2 VENTES · MOINS DE 10 S',pillar:'5 JOURS TRAVAILLÉS',overclock:'PLUS DE 120 %',hat:'3 SERVICES · 1 JOUR',menu:'5 SERVICES · 1 JOUR',bullseye:'CIBLE EXACTE',double:'2 OBJECTIFS · 1 JOUR',triple:'3 OBJECTIFS · 1 JOUR',smoke:'200 % DE LA CIBLE',swiss:'TOUS LES SERVICES · 1 MOIS',steady:'3 JOURS · OBJECTIF ATTEINT',fifty:'50 VENTES CONFIRMÉES',hundred:'100 VENTES CONFIRMÉES'};
for(const badge of BADGES)if(!badge.short)badge.short=SHORTS[badge.id];
export const RANKS=[[0,'Nouvelle recrue du rayon'],[2,'Apprenti du bip'],[4,'Agent très spécial'],[6,'Architecte du service'],[9,'Légende du rayon'],[14,'Boss de fin de magasin']];
export function badgeRank(count){return [...RANKS].reverse().find(([n])=>count>=n)?.[1]||RANKS[0][1];}
// Les rangs historiques restent stables ; chaque édition gagnée vaut une médaille.
export function medalCount(awards){return new Set((awards||[]).map(a=>a.id)).size;}
export function nextBadgeRank(count){return RANKS.find(([n])=>n>count)||null;}
export function badgeForAward(award){
 const model=BADGES.find(b=>b.id===(award.badgeId||award.id.split(':')[0]));if(!model)return null;
 const historical=!award.geoPresence&&['weekly-piece','attendance-month'].includes(model.id);
 const artwork=historical?null:presenceArtwork({...model,modelId:model.id},award);
 const variant=Number(award.variant)||0,metals=['cobalt','rose','emerald','titanium','copper','obsidian','gold','silver'],icons=['compass','sparkle','gem','sun','leaf','orbit','star','mountain'];
 return {...model,id:award.id,modelId:model.id,edition:award.edition||'',historical,...(historical?{metal:model.id==='weekly-piece'?metals[variant%metals.length]:'emerald',...(model.id==='weekly-piece'?{icon:icons[variant%icons.length]}:{})}:{}),...(artwork?{artwork,metal:artwork.metal}:{}),...(!award.geoPresence&&['weekly-piece','attendance-month'].includes(model.id)?{rule:'Édition historique obtenue avant la nouvelle règle de présence géolocalisée. Ta médaille reste dans ta collection.'}:{}),...(model.repeat==='podium'?{short:`${award.rank===1?'1ER':`${award.rank}E`}${award.tied?' EX ÆQUO':''} · ${award.score} VENTES`,podium:true,tied:award.tied,departmentName:award.departmentName}:{})};
}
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
export function updateBadgeProgress(previous,{sales,date,goals,workdays,departmentId,serviceIds,startedAt,now,sellerName,storeName,storeId,sellerId,expandedAt=Infinity,presence=false,workdaysHistory=[],rewardPolicyAt=Infinity,geoRequired=false}){
 const state=previous||{},days={...(state.days||{})},awards={...(state.awards||{})};
 const valid=sales.filter(s=>Number(s.sellerId)===Number(sellerId)&&Number.isFinite(Date.parse(s.createdAt))&&Date.parse(s.createdAt)>=startedAt&&Date.parse(s.createdAt)<=now-6000);
 const dates=[...new Set([...valid.map(s=>s.businessDate),date,...Object.keys(days).filter(d=>d>= (state.through||date))])].filter(d=>d<=date&&/^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
 let total=state.total||0;
 const candidates={};
 const makeAward=(id,at,extra={})=>({id,obtainedAt:new Date(at).toISOString(),validatedAt:new Date(now).toISOString(),sellerName:String(sellerName||'').split(/\s+/)[0],storeName,storeId,sellerId,...extra});
 const grant=(id,at,extra={})=>{
  if(id==='metronome'||awards[id]||!Number.isFinite(at))return;
  const passive=id.startsWith('weekly-piece:')||id.startsWith('attendance-');
  if(Number.isFinite(rewardPolicyAt)&&!passive){if(!candidates[id])candidates[id]={at,extra};return;}
  awards[id]=makeAward(id,at,extra);
 };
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
 const expanded=Number.isFinite(expandedAt)?updateExpandedBadges(state,{sales:valid,date,goals,workdays,workdaysHistory,departmentId,expandedAt,now,presence,grant,total,geoRequired}):{};
 const allocation=Number.isFinite(rewardPolicyAt)?allocateBadgeRewards(state,candidates,valid.filter(s=>!s.deletedAt&&s.source==='sale'&&saleDepartmentId(s)===departmentId),{now,policyAt:rewardPolicyAt,makeAward}):{};
 Object.assign(awards,allocation.awarded||{});delete allocation.awarded;
 return {...expanded,...allocation,days,total:Math.max(0,total),awards,through:date,startedAt};
}
