// Dessins vectoriels locaux : aucune police, image ou donnée personnelle distante.
const PATHS={
 clap:['M4 7h16v13H4z','M4 7V3h16v4','M8 3l3 4m3-4l3 4'],
 bolt:['M13 2L3 14h8l-1 8 11-13h-8z'],
 pillar:['M3 9l9-6 9 6z','M5 11v8m5-8v8m4-8v8m5-8v8M3 21h18'],
 chip:['M6 6h12v12H6z','M9 9h6v6H9z','M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4'],
 hat:['M4 9h16l-3 11H7z','M2 9h20','M9 2l1 3m5-3l-1 3M4 3l2 2m14-2l-2 2'],
 menu:['M5 3v6q0 3 3 3t3-3V3M8 3v19M19 3q-5 5-3 10h3m0-10v19'],
 target:['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20','M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12','M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4'],
 double:['M6 3h12v6a6 6 0 0 1-12 0z','M6 5H2v3q0 4 5 4m11-7h4v3q0 4-5 4M12 15v5m-4 1h8'],
 triple:['M6 3h12v6a6 6 0 0 1-12 0z','M6 5H2v3q0 4 5 4m11-7h4v3q0 4-5 4M12 15v5m-4 1h8'],
 gauge:['M12 2q2 6 5 7l1-4q7 11-1 16-6 4-11-1T12 2z','M12 12q-5 6 0 8 5-2 0-8z'],
 swiss:['M20 3l-4 4 1 3 3 1 3-4q2 8-7 9L8 23l-4-4 8-8Q8 2 16 1'],
 turtle:['M7 8h10l3 7H4z','M9 8l-2-4m8 4l2-4M6 15l-2 5m14-5l2 5M20 11h3v4h-3M9 8l3 7 3-7'],
};
export const METAL_COLORS={gold:{base:[.83,.66,.34],light:'#fff0c7',mid:'#c9a25a',dark:'#59401d'},silver:{base:[.75,.79,.83],light:'#f6fafc',mid:'#a7b3bf',dark:'#39434e'},bronze:{base:[.76,.47,.30],light:'#ffe2c5',mid:'#be865d',dark:'#58351f'}};
export function medalDate(award){
 const at=new Date(award.obtainedAt),valid=Number.isFinite(at.getTime());
 return {date:valid?at.toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'long',year:'numeric'}):'Date indisponible',time:valid?at.toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit',second:'2-digit'}):''};
}
export function wrapMedalText(ctx,text,width){
 const words=String(text||'').trim().split(/\s+/),lines=[];let line='';
 for(const word of words){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}else line=next;}
 if(line)lines.push(line);return lines;
}
function fit(ctx,text,width,size,weight=600){
 do{ctx.font=`${weight} ${size}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;if(ctx.measureText(text).width<=width)break;size-=1;}while(size>8);
}
export function paintEmblem(ctx,badge,cx,cy,size){
 ctx.save();ctx.translate(cx-size/2,cy-size/2);ctx.scale(size/24,size/24);ctx.lineWidth=.9;ctx.lineCap='round';ctx.lineJoin='round';
 if(PATHS[badge.icon])for(const d of PATHS[badge.icon])ctx.stroke(new Path2D(d));
 else{ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 16px sans-serif';ctx.fillText(badge.icon,12,13);}
 ctx.restore();
}
export function engravingCanvas(badge,award,back=false,size=1024){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d');if(!c)throw Error('Dessin du médaillon indisponible.');
 c.fillStyle='#000';c.fillRect(0,0,size,size);c.scale(size/1024,size/1024);c.fillStyle=c.strokeStyle='#fff';c.textAlign='center';c.textBaseline='middle';
 const label=(text,y,width,font,weight=600)=>{fit(c,String(text),width,font,weight);c.fillText(String(text),512,y);};
 label('FNAC PULSE',220,500,38,600);
 if(!back){
  paintEmblem(c,badge,512,438,290);
  c.font='600 64px sans-serif';const lines=wrapMedalText(c,badge.name,580);
  lines.forEach((line,i)=>label(line,650+(i-(lines.length-1)/2)*70,600,64));
  label('RÉUSSITE',805,340,27,500);
 }else{
  const {date,time}=medalDate(award);
  label(award.sellerName||'Votre réussite',394,590,92,600);
  let storeSize=44,lines;do{c.font=`500 ${storeSize}px sans-serif`;lines=wrapMedalText(c,award.storeName||'Votre magasin',560);if(lines.length<=2)break;storeSize-=2;}while(storeSize>22);
  lines.forEach((line,i)=>label(line,505+(i-(lines.length-1)/2)*(storeSize+8),570,storeSize,500));
  c.lineWidth=1.8;c.beginPath();c.moveTo(430,590);c.lineTo(594,590);c.stroke();
  label(date,651,600,43,500);label(time,715,460,41,500);label('HEURE DE PARIS',805,400,25,500);
 }
 return canvas;
}
