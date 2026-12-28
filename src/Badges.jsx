import React,{useCallback,useEffect,useId,useRef,useState} from 'react';
import {Award,Zap,Landmark,Cpu,PartyPopper,Utensils,Target,Trophy,Flame,Wrench,Turtle,Clapperboard,RotateCcw,RotateCw,Lock} from 'lucide-react';
import {Modal} from './Admin';
import {api} from './api';
import {BADGES,badgeRank} from './badges.js';
import {animateGoalSpring,reducedCelebrationMotion} from './goal-celebration.js';
const ICONS={bolt:Zap,pillar:Landmark,chip:Cpu,hat:PartyPopper,menu:Utensils,target:Target,double:Trophy,triple:Trophy,gauge:Flame,swiss:Wrench,turtle:Turtle,clap:Clapperboard};
export function MedalEmblem({badge,size=64}){
 const Icon=ICONS[badge.icon];
 return Icon?<Icon size={size} strokeWidth={1.5} aria-hidden="true"/>:<span className="medal-number" aria-hidden="true">{badge.icon}</span>;
}
export function Medal({badge,award}){
 const [rotation,setRotation]=useState(0),drag=useRef(null),[moving,setMoving]=useState(false),hint=useId();
 useEffect(()=>{setRotation(0);setMoving(false);drag.current=null;},[badge.id]);
 const at=new Date(award.obtainedAt),valid=Number.isFinite(at.getTime());
 const date=valid?at.toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'long',year:'numeric'}):'Date indisponible';
 const time=valid?at.toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'';
 const normalized=((rotation%360)+360)%360,back=normalized>90&&normalized<270;
 return <div className="medal-viewer">
   <div className="medal-stage" tabIndex={0} role="group" aria-label={`Médaillon ${badge.name}, ${back?'verso':'recto'}`} aria-describedby={hint}
    onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setRotation(r=>r+(e.key==='ArrowRight'?30:-30));}}}
    onPointerDown={e=>{drag.current={x:e.clientX,angle:rotation};setMoving(true);e.currentTarget.setPointerCapture?.(e.pointerId);}}
    onPointerMove={e=>{if(drag.current)setRotation(drag.current.angle+(e.clientX-drag.current.x)*1.2);}}
    onPointerUp={()=>{drag.current=null;setMoving(false);}} onPointerCancel={()=>{drag.current=null;setMoving(false);}}>
    <div className={`medal-object metal-${badge.metal}${moving?' is-dragging':''}`} style={{transform:`rotateY(${rotation}deg)`, '--glint':`${50+Math.sin(rotation*Math.PI/180)*45}%`}}>
      {Array.from({length:48},(_,i)=><i key={i} className="medal-edge" style={{'--edge':`${i*7.5}deg`}} aria-hidden="true"/>)}
      <div className="medal-face medal-front" aria-hidden={back}>
       <div className="medal-inner"><span className="medal-brand">FNAC PULSE</span><div className="medal-logo"><MedalEmblem badge={badge} size={76}/></div><strong className="medal-title">{badge.name}</strong><span className="medal-stars">✦ ✦ ✦</span></div>
      </div>
      <div className="medal-face medal-back" aria-hidden={!back}>
       <div className="medal-inner medal-engraving"><span className="medal-brand">RÉALISATION VALIDÉE</span><Award size={25} aria-hidden="true"/><strong>{award.sellerName}</strong><span className="medal-store">{award.storeName}</span><div className="medal-divider"/><time dateTime={award.obtainedAt}>{date}<br/>{time}</time><small>Heure de Paris · Europe/Paris</small><span className="medal-stars">✦</span></div>
      </div>
    </div>
   </div>
   <p id={hint} className="medal-instructions">Glissez le médaillon pour le tourner à 360°. Les boutons et les flèches du clavier fonctionnent aussi.</p>
   <div className="medal-controls"><button type="button" className="outline-button" onClick={()=>setRotation(r=>r-90)} aria-label="Tourner le badge à gauche"><RotateCcw size={18}/></button><button type="button" className="outline-button" onClick={()=>setRotation(r=>r+180)}>Voir {back?'le recto':'le verso'}</button><button type="button" className="outline-button" onClick={()=>setRotation(r=>r+90)} aria-label="Tourner le badge à droite"><RotateCw size={18}/></button></div>
   <p className="medal-rule">{badge.rule}</p>
 </div>;
}
export function BadgeDialog({award,onClose,celebrate=false,onPresented}){
 const badge=BADGES.find(x=>x.id===award.id),panel=useRef(null),canvas=useRef(null),presented=useRef(onPresented);presented.current=onPresented;
 useEffect(()=>{presented.current?.(award);},[award.id]);
 useEffect(()=>{
  if(!celebrate||reducedCelebrationMotion())return;
  const stop=animateGoalSpring(panel.current);let cancelled=false,burst;
  if(canvas.current)import('canvas-confetti').then(m=>{if(cancelled||!canvas.current)return;burst=(m.default||m).create(canvas.current,{resize:true,useWorker:false,disableForReducedMotion:true});void burst({particleCount:80,spread:85,origin:{y:.35},disableForReducedMotion:true,colors:['#f4d16a','#dbe7ed','#cd9763']});}).catch(()=>{});
  return ()=>{cancelled=true;stop();burst?.reset();};
 },[award.id,celebrate]);
 if(!badge)return null;
 return <Modal title={celebrate?'Nouveau badge débloqué !':badge.name} subtitle={celebrate?badge.name:'Votre médaillon personnel'} onClose={onClose}>
  {celebrate&&<canvas ref={canvas} className="goal-confetti-canvas" aria-hidden="true"/>}
  <div ref={panel}><Medal badge={badge} award={award}/></div>
  <button type="button" className="primary-button full-button" onClick={onClose}>{celebrate?'Ajouter à ma collection':'Retour à ma collection'}</button>
 </Modal>;
}
export function BadgeCollection({awards,total,startedAt,loading,error,onRetry,onClose}){
 const [selected,setSelected]=useState(null),earned=new Map(awards.map(a=>[a.id,a]));
 if(selected)return <BadgeDialog award={selected} onClose={()=>setSelected(null)}/>;
 return <Modal title="Mes badges" subtitle="Vos réalisations, gravées dans le métal." onClose={onClose} wide>
  <div className="badge-rank"><Award size={25}/><div><strong>{badgeRank(awards.length)}</strong><span>{awards.length} / {BADGES.length} médaillons · {total} vente{total>1?'s':''} comptabilisée{total>1?'s':''}</span></div></div>
  <p className="badge-help">Les réalisations comptent depuis l’activation des badges{startedAt?` le ${new Date(startedAt).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris'})}`:''}. Les ventes annulées pendant le délai de sécurité ne comptent pas. Un badge obtenu reste un souvenir de sa validation.</p>
  {loading&&<p role="status">Actualisation de la collection…</p>}
  {error&&<p role="alert">{error} <button type="button" className="text-button" onClick={onRetry}>Réessayer</button></p>}
  <div className="badge-collection-grid">{BADGES.map(b=>{
   const award=earned.get(b.id);
   return <button type="button" key={b.id} className={`badge-tile${award?' is-earned':''}`} disabled={!award} onClick={()=>setSelected(award)} aria-label={`${b.name} — ${award?'obtenu, examiner le médaillon':'verrouillé'}`}>
    <span className={`badge-mini metal-${b.metal}`}><MedalEmblem badge={b} size={38}/>{!award&&<Lock className="badge-lock" size={15}/>}</span><strong>{b.name}</strong><small>{b.rule}</small><span className="badge-earned-label">{award?'Tourner le médaillon':'À débloquer'}</span>
   </button>;
  })}</div>
 </Modal>;
}
function seenKey(owner,id){return `fnac-pulse-badge-seen:${owner}:${id}`;}
function wasSeen(owner,id){try{return localStorage.getItem(seenKey(owner,id))==='1';}catch{return false;}}
export function useBadges({enabled,owner,signal,goalsSignal,day,canPresent=true}){
 const [state,setState]=useState({owner:'',awards:[],total:0,startedAt:null,error:'',loading:false}),[current,setCurrent]=useState(null),seen=useRef(new Set()),version=useRef(0),flight=useRef(false),ownerRef=useRef(owner);
 ownerRef.current=owner;
 const refresh=useCallback(async()=>{
  if(!enabled||!owner||flight.current||document.visibilityState==='hidden')return;
  const id=version.current;flight.current=true;setState(s=>s.owner===owner?{...s,loading:true}:s);
  try{const data=await api('/api/badges/check',{method:'POST',body:{}});if(id!==version.current||ownerRef.current!==owner)return;
   setState({owner,awards:Array.isArray(data.awards)?data.awards:[],total:data.total||0,startedAt:data.startedAt,error:'',loading:false});
  }catch(e){if(id===version.current)setState(s=>({...s,owner,loading:false,error:e.message||'Badges indisponibles.'}));}
  finally{if(id===version.current)flight.current=false;}
 },[enabled,owner]);
 useEffect(()=>{version.current++;flight.current=false;setCurrent(null);setState({owner,awards:[],total:0,startedAt:null,error:'',loading:false});if(!enabled)return;void refresh();const sync=()=>void refresh();const timer=setInterval(sync,60000);window.addEventListener?.('online',sync);document.addEventListener?.('visibilitychange',sync);return ()=>{version.current++;flight.current=false;clearInterval(timer);window.removeEventListener?.('online',sync);document.removeEventListener?.('visibilitychange',sync)};},[enabled,owner,day,refresh]);
 useEffect(()=>{if(!enabled)return;const timer=setTimeout(()=>void refresh(),6700);return ()=>clearTimeout(timer)},[enabled,signal,goalsSignal,refresh]);
 useEffect(()=>{
  if(!enabled||!canPresent||current||state.owner!==owner)return;
  const next=state.awards.find(a=>!seen.current.has(seenKey(owner,a.id))&&!wasSeen(owner,a.id));if(!next)return;
  setCurrent({owner,award:next});
 },[enabled,canPresent,current,state,owner]);
 const valid=state.owner===owner;
 return {...(valid?state:{awards:[],total:0,startedAt:null,error:'',loading:false}),award:enabled&&canPresent&&current?.owner===owner?current.award:null,close:()=>setCurrent(null),presented:award=>{seen.current.add(seenKey(owner,award.id));try{localStorage.setItem(seenKey(owner,award.id),'1')}catch{}},refresh};
}
