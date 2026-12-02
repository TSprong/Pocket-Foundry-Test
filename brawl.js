'use strict';
const Brawl=(()=>{
 const TAU=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
 const R=()=>Foundry.R, smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
 const rgb={}; const shades=new Map();
 let spatial=null, canvas,ctx,units=new Map(),fx=[],frame=0,activeState=null,view=.20,goalView=.20,angleIndex=0,motionOverride=null,hudVisible=true,T=0,w=800,h=420,sc=1,dpr=1;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const angles=[.20,-.31,.52];const reduced=()=>motionOverride===null?media.matches:!motionOverride;
 const colors={guard:'#08dc72',fix:'#17bf9c',volt:'#ffcf1d',ram:'#ff641e',scope:'#ab4dff',hop:'#177dff',coil:'#fa36ae',anchor:'#fb9b24',leap:'#177dff',chain:'#fa36ae',cannon:'#ff491c',heal:'#10c853',charge:'#ff751a',block:'#21d9a8',bubble:'#20de9a',swap:'#3580ff',push:'#ff7f24',jam:'#a721d6',down:'#ed385b'};
 const txt={leap:'FLANK',cannon:'CANNON',heal:'REPAIR',charge:'CHARGING',block:'BLOCK',bubble:'SHIELD',swap:'SWAP',push:'PUSH',jam:'JAMMED',down:'K.O.'};
 const attack=new Set(['guard','fix','volt','ram','scope','hop','coil','anchor','leap','chain','cannon','heal']);
 const tint=(c,k)=>{
  if(!rgb[c])rgb[c]=c.slice(1).match(/../g).map(x=>parseInt(x,16));
  const v=Math.round(k*20),key=c+':'+v;if(!shades.has(key))shades.set(key,'rgb('+rgb[c].map(x=>Math.min(255,Math.round(x*v/20))).join(',')+')');return shades.get(key);
 };
 function camera(){
  const cy=Math.cos(view),sy=Math.sin(view),pitch=spatial?.86:.66,cp=Math.cos(pitch),sp=Math.sin(pitch);
  const viewer=([x,y,z])=>{const a=x*cy-z*sy,b=x*sy+z*cy;return [a,y*cp-b*sp,y*sp+b*cp];};
  const project=([x,y,z])=>{const f=530/(530-z);return [w/2+x*f*sc,h*(spatial?.455:.49)-y*f*sc];};
  return {viewer,project,p:(x,y,z)=>project(viewer([x,y,z]))};
 }
 function polygon(pts,color,stroke=null,l=1){
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=l;ctx.stroke();}
 }
 function line(pts,color,width){
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 function disk(p,r,y=0,ox=0,oz=0,n=48){return Array.from({length:n},(_,i)=>{const t=i*TAU/n;return p(ox+Math.cos(t)*r,y,oz+Math.sin(t)*r);});}
 function floor(p){
  if(spatial){glade(p);return;}
  // Extruded ring, drawn bottom first, with colored wedges and engraved rings.
  polygon(disk(p,184,-12),'#262038');
  polygon(disk(p,184,0),'#352742','#251d34',2);
  for(let i=0;i<16;i++){
   const start=i*TAU/16+.024,end=(i+1)*TAU/16-.024,pts=[];
   for(let j=0;j<=5;j++){const a=mix(start,end,j/5);pts.push(p(Math.cos(a)*179,.5,Math.sin(a)*179));}
   for(let j=5;j>=0;j--){const a=mix(start,end,j/5);pts.push(p(Math.cos(a)*163,.5,Math.sin(a)*163));}
   polygon(pts,Math.cos((start+end)/2)>0?(i%2?'#fa3870':'#ff6c40'):(i%2?'#19c969':'#9efb27'));
  }
  polygon(disk(p,158,.7),'#fff9e9','#5a435b',2);
  polygon(disk(p,107,.8),'#efe5d5','#cbafab',1.2);
  polygon(disk(p,48,.9),'#fff6d6','#c1a9a2',1.1);
  line([p(-145,1,0),p(145,1,0)],'#dac8bc',1);line([p(0,1,-145),p(0,1,145)],'#dac8bc',1);
  polygon([p(-13,1,-16),p(10,1,-16),p(3,1,-2),p(14,1,-2),p(-10,1,19),p(-4,1,3),p(-16,1,3)],'#f57532');
 }
 function glade(p){
  polygon(disk(p,184,-12),'#4c423e','#3b302e',2);
  polygon(disk(p,184,0),'#5b5247','#332839',2);
  for(let i=0;i<20;i++){
   const a=i*TAU/20+.021,b=(i+1)*TAU/20-.021,pts=[];
   for(let j=0;j<=4;j++){const t=mix(a,b,j/4);pts.push(p(Math.cos(t)*180,1,Math.sin(t)*180));}
   for(let j=4;j>=0;j--){const t=mix(a,b,j/4);pts.push(p(Math.cos(t)*163,1,Math.sin(t)*163));}
   polygon(pts,Math.cos((a+b)/2)>0?(i%2?'#f76178':'#eaa149'):(i%2?'#6aac39':'#bbdb51'));
  }
  polygon(disk(p,158,.7),'#fff0c6','#563d43',2);
  polygon(disk(p,115,.8),'#f2dfb3','#d9b68b',1.4);
  polygon(disk(p,49,.95),'#fff2c8','#d5a478',1.1);
  for(let i=0;i<12;i++){
   const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a),t=(r,j)=>p(c*r-s*j,1.1,s*r+c*j);
   if(i%2===0)polygon([t(127,0),t(136,-5),t(145,0),t(136,5)],'#d2a47d');
   else line([t(114,0),t(144,0)],'#dfc295',1);
  }
  const leaf=(x,z,k)=>polygon([p(x,1.1,z-21*k),p(x+11*k,1.1,z-8*k),p(x+6*k,1.1,z+9*k),p(x,1.1,z+12*k),p(x-6*k,1.1,z+9*k),p(x-11*k,1.1,z-8*k)],'#8aa546');
  leaf(0,0,1.35);line([p(0,1.2,-19),p(0,1.2,21)],'#587b3f',2.1);
  line([p(-8,1.2,-8),p(0,1.2,4),p(9,1.2,-6)],'#d4d87d',1.6);
 }
 const pulse=(t,a,b,c)=>t<a?0:t<b?smooth((t-a)/(b-a)):1-smooth((t-b)/(c-b));
 function pos(u,t){
  const q=clamp((t-u.move)/(u.duration||860)),p=smooth(q);
  return {x:mix(u.sx,u.tx,p)+Math.sin(Math.PI*p)*(u.curveX||0),z:mix(u.sz,u.tz,p)+Math.sin(Math.PI*p)*(u.curveZ||0)};
 }
 const melee=new Set(['guard','anchor','ram','hop']);
 function waypoint(u,side,rank,beat){
  const sign=side==='a'?-1:1, front=rank===0, phase=(beat+rank*2+(sign===1?1:0))%4;
  const dx=[-12,11,18,-16][phase], dz=[-22,20,34,-25][phase];
  // Every beat has a route, even for ranged bots: front pressure, support
  // strafing and a wide flank. Slots still determine the tactical targets.
  if(front)return [sign*(58+dx),sign*dz];
  if(rank===1)return [sign*((melee.has(u.id)?87:103)+dx),sign*(-68+dz*.83)];
  return [sign*((u.id==='hop'?74:104)+dx),sign*(79+dz*.70)];
 }
 function setRoute(u,x,z,t,beat,rank){
  const a=pos(u,t);u.sx=a.x;u.sz=a.z;u.tx=x;u.tz=z;u.move=t;
  u.duration=beat===0?1180:930+(rank*95);u.curveX=(rank%2?1:-1)*(u.side==='a'?-1:1)*(beat===0?13:9);
  u.curveZ=(rank===2?1:-1)*(u.side==='a'?-1:1)*(beat===0?12:8);
 }
 function pose(u,t){
  const o=pos(u,t),row=u.side==='a'?1:-1;
  let x=o.x,z=o.z,y=0,tilt=0,turn=row*1.04,hit=false,down=u.hp<=0&&(!u.fall||t>=u.fall);
  const rig={leftArm:0,rightArm:0,leftLeg:0,rightLeg:0,head:0,cannon:0};
  const age=t-u.move, speed=Math.hypot(u.tx-u.sx,u.tz-u.sz), stride=age>=0&&age<(u.duration||860)&&u.hp>0;
  const wave=Math.sin(age*.025+u.i*1.9);
  const walk=stride?Math.min(1.15,speed/32):.13;rig.leftLeg=wave*walk;rig.rightLeg=-wave*walk;rig.leftArm=-wave*walk*.75;rig.rightArm=wave*walk*.75;rig.head=Math.sin(t*.005+u.i)*.14;
  let expressive=stride;
  if(!reduced()){
   y=down?0:stride?Math.abs(wave)*(u.id==='hop'?18:8):Math.max(0,Math.sin(t*.009+u.i*1.4))*(u.id==='hop'?8:4);
   if(stride){const next=pos(u,t+32),dx=next.x-o.x,dz=next.z-o.z; if(Math.hypot(dx,dz)>.35){const goal=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(goal-turn),Math.cos(goal-turn));turn+=delta*.72*Math.min(1,speed/20);tilt+=wave*.08;}}
   const f=u.action, fT=f?t-f.start:-1;
   if(f&&fT>=0&&fT<970){
    expressive=true;
    const to=f.target||o,dx=to.x-o.x,dz=to.z-o.z;
    const wind=pulse(fT,0,150,320),strike=pulse(fT,140,415,880);
    const aim=Math.atan2(dx,dz),correction=Math.atan2(Math.sin(aim-turn),Math.cos(aim-turn));
    turn+=correction*Math.max(wind*.85,strike*.98);
    if(['guard','ram','anchor','hop','leap'].includes(f.type)){
     const leaping=f.type==='leap'||f.type==='hop',d=Math.hypot(dx,dz);
     const travel=Math.max(0,d-52)/Math.max(1,d),kick=strike*travel*(f.type==='anchor'?.87:1);
     x+=dx*kick;z+=dz*kick;
     y+=(f.type==='leap'?73:f.type==='anchor'?35:f.type==='hop'?45:f.type==='ram'?10:17)*pulse(fT,90,335,565);
     tilt+=row*(wind*.17-strike*(f.type==='ram'?.30:.21));turn+=row*.55*strike;
     rig.rightArm+=wind*.94-strike*1.54;rig.leftArm+=f.type==='anchor'?wind*.94-strike*1.54:-strike*.66;
     rig.leftLeg+=leaping?strike*.91:-strike*.36;rig.rightLeg-=leaping?strike*.94:-strike*.36;
    }else{
     const kick=pulse(fT,230,400,720),recoil=f.type==='cannon'?25:f.type==='scope'?15:8;
     x-=row*recoil*kick;tilt+=row*(f.type==='heal'?.11:.30)*kick;y+=(f.type==='heal'?16:5)*kick;
     turn+=row*.43*kick;rig.head-=kick*.40;rig.cannon-=kick*.42;
     rig.rightArm-=wind*.58+strike*(f.type==='cannon'?1.21:.86);rig.leftArm+=f.type==='coil'?-strike*.85:strike*.28;
    }
   }
   const strike=u.hits?.filter(e=>t>=e.time&&t-e.time<480).at(-1);
   const dt=t-(strike?.time??-1e9);
   if(dt>=0&&dt<590){
    const k=pulse(dt,0,134,575);
    x-=row*(strike.big?34:21)*k;z+=strike.dir*10*k;y+=16*k;tilt+=row*.50*k;rig.rightArm+=k*1.0;rig.leftArm+=k*.78;rig.head+=k*.54;
    hit=dt<145;
   }
   if(down&&u.fall){const q=smooth((t-u.fall)/460);tilt+=row*q*1.35;x-=row*q*12;y+=2*(1-q);}
  }else hit=!!u.hits?.some(e=>t>=e.time&&t<e.time+380);
  if(!reduced()){
   const stance=u.stance,age=stance?t-stance.start:-1;
   if(stance&&age>=0&&age<760){
    const k=pulse(age,0,240,750);expressive=true;
    if(stance.type==='bubble'||stance.type==='block'){rig.rightArm-=k*1.55;rig.leftArm-=k*.8;tilt-=row*k*.16;}
    if(stance.type==='charge'){rig.cannon+=k*.4;rig.head-=k*.23;tilt+=row*k*.14;}
    if(stance.type==='jam'){rig.cannon-=k*.72;rig.head+=k*.48;y+=k*9;}
   }
  }else for(const k in rig)rig[k]=0;
  return {x,y,z,tilt,turn,hit,down,rig,expressive};
 }
 const normal=(a,b,c)=>{let x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]);return [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];};
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 function robot(cam,u,o,faces){
  const fantasy=u.fighter&&Scrap.roster[u.fighter].origin==='Fantasy';
  const model=fantasy?Folklore.mesh(u.id,u.side==='b',u.fighter):FoundryArt.mesh(u.id,R()[u.id].c,u.side==='b');
  const cy=Math.cos(o.turn),sy=Math.sin(o.turn),cr=Math.cos(o.tilt),sr=Math.sin(o.tilt),sz=.80;
  const pivots=fantasy?(Folklore.pivots[u.fighter]??Folklore.pivots[u.id]):{leftArm:[34,0],rightArm:[34,0],leftLeg:[23,-2],rightLeg:[23,-2],head:[46,0],cannon:[53,2]};
  const joints={};for(const [id,[y,z]] of Object.entries(pivots)){const a=o.rig[id]||0;joints[id]=[Math.cos(a),Math.sin(a),y,z];}
  const transform=(part,joint)=>([x,y,z])=>{
   if(fantasy&&part==='string')z-=Math.max(0,1-Math.abs(y-29)/19)*(o.rig.draw||0);
   if(fantasy&&part==='rightArm'&&u.id==='anchor'&&u.fighter!=='bell'){
    const p=o.rig.swing||0,c=Math.cos(p),s=Math.sin(p),dx=x-22;x=22+c*dx+z*s;z=z*c-dx*s;
   }
   if(fantasy&&part==='rightArm'&&u.fighter==='elf')z-=Math.min(1,Math.max(0,(42-y)/15))*(o.rig.draw||0);
   if(joint){const [c,s,py,pz]=joint,dy=y-py,dz=z-pz;y=py+dy*c-dz*s;z=pz+dy*s+dz*c;}
   x*=sz;y*=sz;z*=sz;const X=x*cy+z*sy,Z=z*cy-x*sy;
   return cam.viewer([o.x+X*cr-y*sr,o.y+X*sr+y*cr,o.z+Z]);
  };
  for(const face of model){
   const v=face.poly.map(transform(face.part,joints[face.part==='string'?'leftArm':face.part])),n=normal(v[0],v[1],v[2]),eye=[-v[0][0],-v[0][1],530-v[0][2]];
   if(dot(n,eye)<=0)continue;
   const k=face.glow?1.12:(fantasy?.80:.70)+(fantasy?.34:.43)*Math.max(0,dot(n,[-.42,.62,.61])/Math.hypot(...n));
   const color=o.hit?'#ff633f':o.down?'#a7a1a8':face.color;
   faces.push({z:v.reduce((a,p)=>a+p[2],0)/v.length,pts:v.map(cam.project),color:tint(color,k),glow:face.glow,fantasy});
  }
 }
 function effect(cam,f,t,visibleByKey){
  const age=t-f.impact;if(age< -280||age>980)return;
  const a=units.get(f.from),b=units.get(f.to)||a;if(!a||!b)return;
  const x=visibleByKey.get(a.key)||pos(a,t),y=visibleByKey.get(b.key)||pos(b,t),p=cam.p,Q=p(y.x,28,y.z),A=p(x.x,28,x.z),C=colors[f.type]||'#ff590e',q=Math.max(0,age/980);
  if(age<0){
   if(!reduced()&&['volt','scope','cannon','coil','chain','fix','heal'].includes(f.type)){
    const progress=clamp((age+280)/280),cx=mix(A[0],Q[0],progress),cy=mix(A[1],Q[1],progress),sx=mix(A[0],Q[0],Math.max(0,progress-.2)),sy=mix(A[1],Q[1],Math.max(0,progress-.2)); 
    line([[sx,sy],[cx,cy]],'#342139',Math.max(3,9*sc));line([[sx,sy],[cx,cy]],C,Math.max(2,5*sc));
    const d=Math.max(3,5*sc);polygon([[cx-d,cy],[cx,cy-d],[cx+d,cy],[cx,cy+d]],'#fff4a4',C);
   }
   return;
  }
  const short=age>495;
  if(!reduced()){
   if(['cannon','scope','volt','coil','chain','fix','heal','jam'].includes(f.type)&&!short){
    const isBolt=f.type==='volt'||f.type==='chain'||f.type==='coil';
    const points=isBolt?[A,[mix(A[0],Q[0],.28),mix(A[1],Q[1],.28)-9*sc],[mix(A[0],Q[0],.60),mix(A[1],Q[1],.60)+10*sc],Q]:[A,Q];
    if(f.type!=='jam'){line(points,'#2b1932',f.type==='cannon'?12*sc:7*sc);line(points,C,f.type==='cannon'?8*sc:4*sc);}
   }
   if(['bubble','block','charge','heal','swap','push','anchor','jam','cannon','leap'].includes(f.type)){
    const s=12+q*(f.type==='anchor'?41:29),pts=disk(p,s,3,y.x,y.z,16);
    line([...pts,pts[0]],C,Math.max(2,4*sc));
   }
   const pieces=f.type==='cannon'?14:f.type==='down'?12:8;
   for(let j=0;j<pieces;j++){const m=j*TAU/pieces+(f.impact%13),d=(8+q*34)*sc,cx=Q[0]+Math.cos(m)*d,cy=Q[1]+Math.sin(m)*d*.7-q*12*sc,k=4*sc;polygon([[cx-k,cy],[cx,cy-k],[cx+k,cy],[cx,cy+k]],j%3===0?'#fff0ac':C);}
  }
  if(hudVisible&&(txt[f.type]||f.value>0)&&age<680){
   const message=txt[f.type]?(txt[f.type]+(f.type==='heal'?' +'+f.value:'')):'−'+f.value,size=Math.max(11,Math.round(13*sc));
   ctx.font='900 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   const xx=Q[0]+(f.slot%3-1)*18*sc,yy=Q[1]-24*sc-(f.slot%2)*12*sc-(reduced()?0:Math.min(19,age*.04)),ww=ctx.measureText(message).width+10;
   ctx.fillStyle='#2d2134';ctx.fillRect(xx-ww/2,yy-size/2-3,ww,size+6);ctx.fillStyle='#fff';ctx.fillText(message,xx,yy);
  }
 }
 function hud(cam,u,o,labels,maxHP=R()[u.id].hp){
  const [tx,ty]=cam.p(o.x,61+o.y,o.z);let x=tx,y=ty;
  const wide=Math.max(30,47*sc), hh=Math.max(5,6*sc), size=Math.max(10,Math.round(12*sc));
  for(let tries=0;tries<5&&labels.some(l=>Math.abs(l.x-x)<wide*.85&&Math.abs(l.y-y)<22);tries++)y-=18;
  labels.push({x,y});if(y!==ty)line([[tx,ty],[x,y+hh]],'#796477',1);
  ctx.fillStyle='#30243a';ctx.fillRect(x-wide/2-1,y-1,wide+2,hh+2);ctx.fillStyle='#ffe9df';ctx.fillRect(x-wide/2,y,wide,hh);
  ctx.fillStyle=u.side==='a'?'#19d965':'#ff4a6d';ctx.fillRect(x-wide/2,y,wide*u.hp/maxHP,hh);
  ctx.font='850 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#2b2036';ctx.fillText(u.fighter?Scrap.roster[u.fighter].name:R()[u.id].name,x,y-3);
 }
 // Separate actual model footprints first, then protect their screen silhouettes.
 // Testing all three approved camera angles avoids a side-on view that hides a team.
 function separate(cam,poses){
  const alive=poses.filter(([,o])=>!o.down);
  const n=alive.length;
  for(let pass=0;pass<10;pass++){
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const a=alive[i][1],b=alive[j][1],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),physical=54;
    const shift=(o,x,z)=>{o.x+=x;o.z+=z;const m=Math.hypot(o.x,o.z);if(m>147){o.x*=147/m;o.z*=147/m;}};
    if(d<physical){const ux=d>.01?dx/d:1,uz=d>.01?dz/d:0,q=(physical-d)*.5;shift(a,-ux*q,-uz*q);shift(b,ux*q,uz*q);}
    const A=cam.p(a.x,27+a.y,a.z),B=cam.p(b.x,27+b.y,b.z),sx=B[0]-A[0],sy=B[1]-A[1];
    const wx=54*sc,wy=57*sc;
    if(Math.abs(sx)<wx&&Math.abs(sy)<wy){
      const q=(wx-Math.abs(sx))/(2*sc),sgn=sx>=0?1:-1;
      const vx=Math.cos(view)*q*sgn,vz=-Math.sin(view)*q*sgn;
      shift(a,-vx,-vz);shift(b,vx,vz);
    }
   }
  }
  return {physical:Math.min(Infinity,...alive.flatMap(([,a],i)=>alive.slice(i+1).map(([,b])=>Math.hypot(a.x-b.x,a.z-b.z)))),
     screen:alive.flatMap(([,a],i)=>alive.slice(i+1).map(([,b])=>{const A=cam.p(a.x,27+a.y,a.z),B=cam.p(b.x,27+b.y,b.z);return Math.abs(A[0]-B[0])<49*sc&&Math.abs(A[1]-B[1])<52*sc;})).filter(Boolean).length};
 }
 function spatialPose(u,s){
  const t=s.t,fantasy=Scrap.roster[u.fighter].origin==='Fantasy',walk=reduced()?0:Math.sin(u.walk)*Math.min(1,u.speed/46),sided=u.side==='a'?1:-1;
  const stomp=fantasy&&u.id==='anchor';
  const rig={leftArm:-walk*.82,rightArm:walk*.82,leftLeg:walk,rightLeg:-walk,head:0,cannon:0,cape:0,draw:0,swing:0};
  let y=u.id==='hop'?Math.abs(walk)*9:Math.abs(walk)*4,tilt=walk*.07,turn=u.angle,hit=t-u.hitAt<.13,down=u.hp<=0;
  if(!reduced()){
   const idle=Math.sin(t*5+u.i);
   if(fantasy){
    if(u.fighter==='sunpaw'){rig.cape=.24*walk+.12*idle;y=Math.abs(walk)*5;}
    else if(stomp){y=Math.abs(walk)*3;rig.leftArm*=.45;rig.rightArm*=.27;tilt*=1.7;}
    else if(u.id==='scope'){rig.leftArm-=.26;rig.rightArm*=.64;}
    else if(u.id==='hop'){rig.cape=-.12-Math.abs(walk)*.34+.07*idle;}
   }
   if(u.speed===0){rig.head=.13*idle;y+=1.4*(1+idle);}
   if(u.attack&&!down){
    const a=u.attack,q=clamp((t-a.start)/(a.impact-a.start)),k=a.fired?pulse(t-a.impact,-.02,.07,.36):0;
    if(u.fighter==='sunpaw'){const le=a.fired?Math.max(0,1-(t-a.impact)/.26):Math.sin(q*Math.PI*.62);y+=29*le;rig.cape=-.42*le;rig.leftArm=-.75*le;rig.rightArm=-.82*le;rig.leftLeg=.88*le;rig.rightLeg=.98*le;tilt=sided*.19*le;}
    else if(u.fighter==='bell'){rig.rightArm=-1.64*q+1.11*k;rig.leftArm=-.74*q;tilt=.18*sided*k;}
    else if(u.fighter==='frost'){rig.rightArm=-1.35*q-1.16*k;rig.leftArm=-.57*q;y+=5*k;}
    else if(fantasy&&u.id==='anchor'){rig.rightArm=-2.02*q+2.72*k;rig.swing=-.62*q+1.25*k;rig.leftArm=-.48*q-1.18*k;y+=5*q;tilt=sided*(.23*q-.32*k);}
    else if(fantasy&&u.id==='scope'){const hold=a.fired?Math.max(0,1-(t-a.impact)/.3):q;rig.leftArm=-.35-1.06*hold;rig.rightArm=-1.48*hold;rig.draw=a.fired?0:12*q;turn+=.14*hold;}
    else if(fantasy&&u.id==='hop'){const leap=a.fired?Math.max(0,1-(t-a.impact)/.26):Math.sin(q*Math.PI*.62);y+=29*leap;rig.cape=-.87*leap;rig.leftArm=.44*q-1.82*k;rig.rightArm=-.6*q-1.64*k;rig.leftLeg=-.7*leap;rig.rightLeg=.73*leap;tilt=-sided*.31*k;}
    else if(u.id==='anchor'){rig.rightArm=.85*q-2.3*k;rig.leftArm=-.3*q-1.3*k;tilt=sided*(.14*q-.33*k);y+=3*k;}
    if(u.id==='hop'){rig.leftLeg=-q*.70+k;rig.rightLeg=q*.9-k;rig.rightArm=-1.65*k;rig.leftArm=.62*q-1.55*k;y+=Math.sin(q*Math.PI*.88)*24+12*k;tilt=-sided*.30*k;}
    if(u.id==='scope'){rig.cannon=.27*q-.75*k;rig.leftArm=-.5*q-.75*k;rig.rightArm=-.7*q-.82*k;tilt=sided*(.12*q-.34*k);y+=6*k;}
   }
   if(t-u.hitAt<.4){const k=pulse(t-u.hitAt,-.03,.07,.4);tilt+=sided*.57*k;rig.rightArm+=k*.95;rig.leftArm+=k*.8;rig.head+=k*.45;y+=11*k;}
   if(down){const d=smooth((t-u.fallAt)/.44);tilt=sided*1.53*d;y=4*(1-d);}
  }
  return {x:u.x,z:u.z,y,turn,tilt,hit,down,rig};
 }
 function spatialDraw(cam,s){
  const faces=[],labels=[],live=s.bots.filter(u=>u.hp>0),visible=s.bots.filter(u=>u.hp>0||s.t-u.fallAt<.55),poses=visible.map(u=>[u,spatialPose(u,s)]);
  const ring=(x,z,r,color,width=3)=>{const pts=disk(cam.p,r,2,x,z,32);line([...pts,pts[0]],color,width*sc);};
  for(const [u,o] of poses){
   polygon(disk(cam.p,18,1.8,u.x,u.z,20),'#ad8f85');
   if(u.hp>0)ring(u.x,u.z,21,u.side==='a'?'#0eaa52':'#f43b64',2.7);
   if(u.slowUntil>s.t)ring(u.x,u.z,26,'#179dca',2.6);
   if(u.shield){ring(u.x,u.z,26,'#009ed0',3.8);if(!reduced())ring(u.x,u.z,29,'#68dbfd',2.5);}
   if(s.protectUntil>s.t&&u.key===s.protectBy)ring(u.x,u.z,29,'#ffae16',4);
   const a=u.attack;
   if(!a||a.fired||!u.hp)continue;
   const v=s.bots.find(v=>v.key===a.target);
   if(!v?.hp)continue;
   const color=u.id==='scope'?'#ff7617':u.id==='hop'?'#e62a91':'#ab42ec';
   if(u.id==='scope'){
    for(let i=0;i<6;i++)line([cam.p(mix(u.x,v.x,i/6),2.5,mix(u.z,v.z,i/6)),cam.p(mix(u.x,v.x,(i+.48)/6),2.5,mix(u.z,v.z,(i+.48)/6))],color,2.8*sc);
   }
   if((u.side==='b'&&v.side==='a'&&u.id==='hop')||u.id==='scope')ring(v.x,v.z,23,color,3.4);
   const p=cam.p(u.x,62+o.y,u.z),k=Math.max(5,8*sc);
   polygon([[p[0]-k,p[1]-k],[p[0]+k,p[1]-k],[p[0],p[1]+k*.45]],color,'#38243b',1);
  }
  for(const [u,o] of poses)robot(cam,u,o,faces);
  faces.sort((a,b)=>a.z-b.z);
  for(const f of faces)polygon(f.pts,f.color,f.fantasy?f.color:(f.glow?null:'#342739'),f.fantasy?.68:Math.max(.45,.68*sc));
  for(const shot of s.shots){
   if(shot.ice){
    const x=shot.x,z=shot.z,A=cam.p(x,35,z),B=cam.p(x-shot.dx*24,35,z-shot.dz*24),k=6*sc;
    line([A,B],'#1674ac',6*sc);line([A,B],'#76dff4',3*sc);
    polygon([[A[0]-k,A[1]],[A[0],A[1]-k],[A[0]+k,A[1]],[A[0],A[1]+k]],'#b5f7ff','#187db7',1.5);
    continue;
   }
   if(shot.arrow){
    const p=cam.p,x=shot.x,z=shot.z,dx=shot.dx,dz=shot.dz,y=32;
    const a=p(x+dx*5,y,z+dz*5),b=p(x-dx*24,y,z-dz*24);
    line([b,a],'#391c2d',Math.max(3,4.3*sc));line([b,a],'#ffc86d',Math.max(1.7,2.6*sc));
    const n=p(x-dx*4+dz*3.8,y,z-dz*4-dx*3.8),o=p(x-dx*4-dz*3.8,y,z-dz*4+dx*3.8);
    polygon([a,n,o],'#fff3ac','#864631',1);
    const f=p(x-dx*25,y+4,z-dz*25),g=p(x-dx*16,y,z-dz*16);
    polygon([b,f,g],'#fff0cf','#8a5e4d',.8);
    continue;
   }
   const a=cam.p(shot.x,30,shot.z),b=cam.p(shot.x-shot.dx*22,30,shot.z-shot.dz*22);
   line([a,b],'#4f1e30',9*sc);line([a,b],'#ff7b1c',6*sc);
   const k=5*sc;polygon([[a[0]-k,a[1]],[a[0],a[1]-k],[a[0]+k,a[1]],[a[0],a[1]+k]],'#fff68c','#ff4f22',2);
  }
  if(!reduced())for(const e of s.events){
   const age=s.t-e.t,u=s.bots.find(u=>u.key===e.to);
   if(age>.43||!u)continue;
   const k=clamp(age/.43),p=cam.p(u.x,e.type==='fire'?47:30,u.z);
   const color={anchor:'#9e42ec',hop:'#f9269a',cannon:'#ff5e16',arrow:'#ec9b31',frost:'#3fd3f7',chill:'#3fd3f7',sunburst:'#ff8b23',sunfire:'#fc5520',bell:'#ffc542',fire:'#ff8c18',down:'#f03c60',block:'#24c3ee',bubble:'#24c3ee',protect:'#ffba22',miss:'#f8f1e8'}[e.type]||'#ff671d';
   if(e.type==='anchor'||['miss','bubble','protect','down','chill','sunburst','bell'].includes(e.type))ring(u.x,u.z,22+k*(e.type==='sunburst'?42:e.type==='bell'?64:24),color,2.8);
   if(['anchor','hop','cannon','arrow','frost','sunfire','fire','block','down'].includes(e.type))for(let j=0;j<(e.type==='fire'?5:8);j++){
    const a=j*TAU/(e.type==='fire'?5:8),d=(8+32*k)*sc,x=p[0]+Math.cos(a)*d,y=p[1]+Math.sin(a)*d*.77-9*k*sc,l=3.6*sc;
    polygon([[x-l,y],[x,y-l*1.5],[x+l,y],[x,y+l*1.5]],j%3===0?'#fff284':color);
   }
  }
  if(hudVisible)for(const [u,o] of poses)if(u.hp>0)hud(cam,u,o,labels,Scrap.roster[u.fighter].hp);
  canvas.dataset.rendered=String(visible.length);canvas.dataset.activeMoves=String(live.filter(u=>u.speed>0||u.attack||s.t-u.hitAt<.35).length);
  canvas.dataset.world=live.map(u=>u.key+':'+Math.round(u.x)+','+Math.round(u.z)).join(';');
  canvas.dataset.simTime=s.t.toFixed(2);canvas.dataset.fighters=s.bots.map(u=>u.fighter).join(',');
 }
 function portrait(key){
  const f=Scrap.roster[key],faces=[];
  const cam={
   viewer:([x,y,z])=>[x,(y-30)*.95-z*.27,(y-30)*.27+z*.95],
   project:([x,y,z])=>{const d=530/(530-z);return [48+x*1.36*d,46-y*1.36*d];}
  };
  robot(cam,{id:f.id,fighter:key,side:'a'},{x:0,z:0,y:0,tilt:0,turn:-.37,rig:{}},faces);
  faces.sort((a,b)=>a.z-b.z);
  const polys=faces.map(a=>'<polygon points="'+a.pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')+'" fill="'+a.color+'" stroke="'+(a.fantasy?a.color:'#352942')+'" stroke-width=".54"/>').join('');
  return '<svg viewBox="0 0 96 91" aria-hidden="true" class="draftPortrait"><ellipse cx="48" cy="80" rx="30" ry="5" fill="#d3c9bd"/>'+polys+'</svg>';
 }
 function useSpatial(node,s){stop();spatial=s;canvas=node;ctx=node.getContext('2d');frame=requestAnimationFrame(render);}
 function render(t){
  if(!canvas?.isConnected){frame=0;return;}
  const r=canvas.getBoundingClientRect();w=r.width;h=r.height;if(w<2||h<2){frame=requestAnimationFrame(render);return;}
  dpr=Math.min(devicePixelRatio||1,2);sc=spatial?Math.min(w/397,h/345):Math.min(w/423,h/330);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=spatial?'#fbf7ec':'#fff7eb';ctx.fillRect(0,0,w,h);
  if(reduced())view=goalView;else view+=(goalView-view)*.09;T=t;
  const cam=camera(),faces=[];
  floor(cam.p);
  if(spatial){spatialDraw(cam,spatial);frame=requestAnimationFrame(render);return;}
  const poses=[...units.values()].map(u=>[u,pose(u,t)]).sort((a,b)=>cam.viewer([a[1].x,0,a[1].z])[2]-cam.viewer([b[1].x,0,b[1].z])[2]);
  const gaps=separate(cam,poses);
  const visible=poses.filter(([u,o])=>!o.down||u.fall&&t-u.fall<460);
  for(const [u,o] of visible)polygon(disk(cam.p,u.hp?18:15,1.1,o.x,o.z,20),'#ad8f85');
  for(const [u,o] of visible)robot(cam,u,o,faces);
  faces.sort((a,b)=>a.z-b.z);
  for(const f of faces)polygon(f.pts,f.color,f.glow?null:'#342739',Math.max(.45,.68*sc));
  fx=fx.filter(f=>t-f.impact<1000);
  const visibleByKey=new Map(visible.map(([u,o])=>[u.key,o]));
  for(const f of fx)effect(cam,f,t,visibleByKey);
  const labels=[];
  for(const [u,o] of poses)if(u.hp>0||u.fall&&t<u.fall){if(hudVisible)hud(cam,u,o,labels);
   if(u.shield){const pts=disk(cam.p,24,5,o.x,o.z,20);line([...pts,pts[0]],'#09ae79',3*sc);}
  }
  canvas.dataset.beat=String(activeState.beat);
  canvas.dataset.rendered=String(visible.length);
  canvas.dataset.crowding=String(gaps.screen);canvas.dataset.activeMoves=String(visible.filter(([,o])=>o.expressive||o.hit).length);
  canvas.dataset.world=visible.map(([u,o])=>u.key+':'+Math.round(o.x)+','+Math.round(o.z)).sort().join(';');
  canvas.dataset.effects=fx.map(e=>e.type).join(',');
  frame=requestAnimationFrame(render);
 }
 function sync(node,state,events){
  const now=performance.now();
  if(!activeState||activeState!==state){units.clear();fx=[];activeState=state;}
  const boardChanged=canvas!==node;
  canvas=node;if(boardChanged)ctx=node.getContext('2d');
  for(const side of ['a','b']){
   const sign=side==='a'?-1:1;const alive=state[side].filter(u=>u.hp>0);
   /* Spread out in the circle; the front advances while flankers circle wide. */
   state[side].forEach((v,i)=>{
    let u=units.get(v.key);
    const rank=alive.indexOf(v),slot=Math.max(0,rank);
    const [x,z]=waypoint(v,side,slot,state.beat);
    if(!u){
      const sx=sign*[129,133,125][slot],sz=sign*[0,-61,64][slot];
      u={key:v.key,id:v.id,side,i,hp:v.hp,sx,sz,tx:sx,tz:sz,move:now,plan:''};
      units.set(v.key,u);
    }
    const plan=state.beat+':'+slot;
    if(v.hp>0&&u.plan!==plan){
      if(reduced()){u.sx=u.tx=x;u.sz=u.tz=z;u.move=now;u.curveX=u.curveZ=0;}
      else setRoute(u,x,z,now,state.beat,slot);
      u.plan=plan;
    }
    u.hp=v.hp;u.shield=v.shield;u.i=i;u.hits=(u.hits||[]).filter(e=>now-e.time<620);
   });
  }
  const actionCount={};const groups={};const firstHit={};let slot=0;
  for(const e of events){
   const from=units.get(e.from),to=units.get(e.to)||from;if(!from||!to)continue;
   if(attack.has(e.type)){
    const n=actionCount[e.from]??0;actionCount[e.from]=n+1;
    const stagger=from.i*126+(from.side==='b'?124:0)+n*105;
    const delay=e.type==='cannon'?400:e.type==='leap'?425:e.type==='anchor'?460:416;
    const start=now+stagger,impact=start+delay;
    const record={...e,impact,slot:slot++};
    if(!groups[e.from]||['cannon','leap','heal'].includes(e.type))groups[e.from]={...record,start,target:pos(to,now)};
    if(e.type!=='heal'&&e.value>0){to.hits.push({time:impact,big:e.type==='cannon'||e.type==='ram'||e.type==='anchor',dir:from.i%2?1:-1});firstHit[e.to]=impact;}
    fx.push(record);
   }else{
    let impact=now+60;if(['bubble','block','charge','jam'].includes(e.type))to.stance={type:e.type,start:impact};if(e.type==='down'){impact=(firstHit[e.to]??now)+45;to.fall=impact;}
    fx.push({...e,impact,slot:slot++});
   }
  }
  for(const [key,g] of Object.entries(groups))units.get(key).action=g;
  if(!frame&&ctx)frame=requestAnimationFrame(render);
 }
 function stop(){cancelAnimationFrame(frame);frame=0;canvas=null;activeState=null;spatial=null;units.clear();fx=[];view=goalView=angles[0];angleIndex=0;}
 function orbit(){angleIndex=(angleIndex+1)%angles.length;goalView=angles[angleIndex];}
 function setMotion(active){motionOverride=active;}
 return {sync,useSpatial,portrait,stop,orbit,setMotion,isMotion:()=>!reduced(),isHud:()=>hudVisible,toggleHud:()=>{hudVisible=!hudVisible;}};
})();
