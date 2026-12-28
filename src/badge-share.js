import {createMedalRenderer} from './medal-renderer.js';
import {METAL_COLORS,medalDate,paintEmblem,wrapMedalText} from './medal-art.js';
function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function metalGradient(c,x,y,r,palette){const g=c.createLinearGradient(x-r,y-r,x+r,y+r);[[0,palette.dark],[.20,palette.mid],[.30,palette.light],[.46,palette.mid],[.63,palette.dark],[.80,palette.light],[1,palette.mid]].forEach(([n,color])=>g.addColorStop(n,color));return g;}
function centered(c,text,y,size,width=850,color='#f3e7d1',weight=500){
 do{c.font=`${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;if(c.measureText(text).width<=width)break;size-=1;}while(size>10);
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,600,y);
}
export function paintBadgeShield(badge,award){
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1600;const c=canvas.getContext('2d');if(!c)throw Error('La création de l’image est indisponible.');
 const bg=c.createRadialGradient(600,600,0,600,850,1150);bg.addColorStop(0,'#30342f');bg.addColorStop(1,'#101713');c.fillStyle=bg;c.fillRect(0,0,1200,1600);
 centered(c,'FNAC PULSE',91,24,800,'#d8c5a0',600);
 centered(c,badge.name,170,53,1020,'#faf4e8',600);
 centered(c,'UNE RÉUSSITE QUI SE GRAVE.',224,18,800,'#b9b7a9',500);
 // Bouclier cérémoniel, bois sombre et cerclage tourné : silhouette circulaire symétrique.
 const x=600,y=825,r=516,palette=METAL_COLORS[badge.metal];
 c.save();c.shadowColor='#0009';c.shadowBlur=55;c.shadowOffsetY=32;circle(c,x,y,r,metalGradient(c,x,y,r,METAL_COLORS.silver));c.restore();
 circle(c,x,y,r-11,null,'#101b1d',3);circle(c,x,y,r-18,null,'#e4ded17a',2);
 circle(c,x,y,r-39,metalGradient(c,x,y,r,palette));
 const wood=c.createRadialGradient(450,590,20,x,y,490);wood.addColorStop(0,'#554333');wood.addColorStop(.55,'#30281f');wood.addColorStop(1,'#181e19');
 circle(c,x,y,r-48,wood,'#0f1614',5);
 c.save();c.beginPath();c.arc(x,y,r-51,0,Math.PI*2);c.clip();
 for(let i=0;i<80;i++){c.strokeStyle=`rgba(226,190,134,${i%3===0?.035:.012})`;c.lineWidth=1+(i%3);c.beginPath();const px=100+i*13;c.moveTo(px,250);c.bezierCurveTo(px-35,700,px+30,1050,px-10,1400);c.stroke();}c.restore();
 // Les rivets sont en paires miroir, recto centré et cartouche gravé au même axe.
 for(let i=0;i<16;i++){const a=(i+.5)*Math.PI/8,rx=x+Math.sin(a)*(r-25),ry=y+Math.cos(a)*(r-25);circle(c,rx,ry,7,metalGradient(c,rx,ry,8,METAL_COLORS.silver),'#27332d',1);}
 circle(c,600,637,266,null,'#c1a26b66',1);circle(c,600,637,256,null,'#ead5aa33',1);
 const medal=document.createElement('canvas');let renderer=null;
 try{renderer=createMedalRenderer(medal,badge,award,{size:1000});if(renderer){renderer.draw(0,0);c.save();c.shadowColor='#000b';c.shadowBlur=30;c.shadowOffsetY=14;c.drawImage(medal,280,317,640,640);c.restore();}}finally{renderer?.dispose(true);}
 if(!renderer){circle(c,600,637,244,metalGradient(c,600,637,245,palette),palette.light,4);circle(c,600,637,225,null,palette.dark,2);c.strokeStyle=c.fillStyle=palette.dark;paintEmblem(c,badge,600,607,155);centered(c,badge.name,760,29,360,palette.dark,600);}
 const {date,time}=medalDate(award);
 // Cartouche : texte clair fin, liserés et ombres creusées plutôt que relief rapporté.
 c.fillStyle='#c7ac7845';c.fillRect(428,929,344,1);
 c.save();c.shadowColor='#000';c.shadowBlur=1;c.shadowOffsetY=-2;
 centered(c,award.sellerName||'Votre réussite',981,48,740,'#e1cfad',600);
 centered(c,award.storeName||'Votre magasin',1038,27,740,'#cbbd9e',400);
 centered(c,`${date} · ${time}`,1090,24,740,'#b7ac96',400);
 centered(c,'HEURE DE PARIS',1126,13,600,'#9b967f',400);c.restore();
 c.font='400 26px sans-serif';const lines=wrapMedalText(c,badge.rule,660);
 const font=lines.length>3?22:26;const visible=wrapMedalText(Object.assign(c,{font:`400 ${font}px sans-serif`}),badge.rule,660);
 visible.forEach((line,i)=>centered(c,line,1193+(i-(visible.length-1)/2)*34,font,690,'#d8cfb9',400));
 centered(c,'RÉALISATION VALIDÉE',1420,17,800,'#b3ab98',500);
 centered(c,'Le goût du service. La fierté du collectif.',1470,23,1000,'#e1ddce',400);
 return canvas;
}
export async function badgeShareFile(badge,award){
 const canvas=paintBadgeShield(badge,award),blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('L’image n’a pas pu être créée.')),'image/png'));
 return new File([blob],`fnac-pulse-${badge.id}.png`,{type:'image/png'});
}
export async function shareBadgeFile(file,badge,{nav=globalThis.navigator,doc=globalThis.document,url=globalThis.URL}={}){
 const payload={files:[file],title:`${badge.name} · Fnac Pulse`};
 if(typeof nav?.share==='function'&&nav.canShare?.({files:[file]})){
  try{await nav.share(payload);return 'shared';}catch(error){if(error.name==='AbortError')return 'cancelled';throw error;}
 }
 const href=url.createObjectURL(file),link=doc.createElement('a');link.href=href;link.download=file.name;doc.body.appendChild(link);link.click();link.remove();setTimeout(()=>url.revokeObjectURL(href),60000);return 'downloaded';
}
