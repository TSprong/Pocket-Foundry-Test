(function(root){
'use strict';
const units={
 anchor:{name:'Anvil',role:'Brawler',hp:67,speed:54,range:51,wind:.47,recover:.66,damage:13},
 scope:{name:'Longshot',role:'Cannon',hp:42,speed:57,range:148,wind:.82,recover:.9,damage:18},
 hop:{name:'Skip',role:'Flanker',hp:40,speed:88,range:57,wind:.35,recover:.72,damage:10}
};
const roster={
 anvil:{id:'anchor',name:'Anvil',origin:'Robot',role:'Brawler',perk:'Sturdy frontliner with quick punches.'},
 longshot:{id:'scope',name:'Longshot',origin:'Robot',role:'Ranged',perk:'Heavy cannon hits, longer windup.'},
 skip:{id:'hop',name:'Skip',origin:'Robot',role:'Flanker',perk:'Fastest at reaching the backline.'},
 troll:{id:'anchor',name:'Troll',origin:'Fantasy',role:'Brawler',perk:'Harder club hits, slower swings.',hp:70,speed:48,wind:.62,damage:16},
 elf:{id:'scope',name:'Elf Archer',origin:'Fantasy',role:'Ranged',perk:'Fires arrows faster but hits for less.',hp:39,wind:.6,recover:.73,damage:14},
 vampire:{id:'hop',name:'Vampire',origin:'Fantasy',role:'Flanker',perk:'Slower approach, stronger leap.',speed:77,wind:.42,damage:13},
 frost:{id:'scope',name:'Frostburrow',origin:'Fantasy',role:'Control',perk:'Ice bolts slow movement for 2 seconds.',hp:40,range:135,wind:.65,damage:12,power:'ice'},
 sunpaw:{id:'hop',name:'Sunpaw',origin:'Fantasy',role:'Flanker',perk:'A fire pounce splashes nearby enemies.',hp:36,speed:81,range:56,wind:.46,recover:.85,damage:12,power:'fire'},
 bell:{id:'anchor',name:'Bellwarden',origin:'Fantasy',role:'Guardian',perk:'A bell strike briefly shields nearby allies.',hp:64,speed:53,wind:.53,damage:11,power:'ward'}
};
for(const [key,f] of Object.entries(roster))roster[key]={...units[f.id],...f,key};
const original=['anvil','longshot','skip'], starter=['anvil','elf','vampire'];
const rivals=[
 {name:'Rune Breakers',team:['troll','longshot','vampire']},
 {name:'Night Shift',team:['anvil','elf','skip']},
 {name:'Crossfire',team:['troll','longshot','elf']},
 {name:'Ember Guard',team:['bell','frost','sunpaw']}
];
const LIMIT=32, BODY=43, EDGE=145;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const alive=u=>!!u&&u.hp>0;
const by=(arr,score)=>arr.reduce((a,b)=>!a||score(b)<score(a)?b:a,null);
function formation(team){
 if(!Array.isArray(team)||team.length!==3||new Set(team).size!==3||team.some(k=>!Object.hasOwn(roster,k)))throw new RangeError('Choose three distinct fighters.');
 const slots=[null,null,null],extra=[];
 for(const key of team){
  const n=['anchor','scope','hop'].indexOf(roster[key].id);
  if(slots[n]===null)slots[n]=key;else extra.push(key);
 }
 return slots.map(k=>k??extra.shift());
}
function focus(units){
 return units.find(v=>v.id==='scope'&&alive(v))||by(units.filter(alive),v=>v.hp);
}
function defense(s){
 const own=s.bots.filter(u=>u.side==='a'),ward=focus(own);
 const guard=own.find(u=>u.id==='anchor'&&u!==ward&&alive(u));
 return {ward,guard};
}
const tiles=Object.freeze([-40,-88,-136].flatMap((x,col)=>[-96,-48,0,48,96].filter(z=>Math.hypot(x,z)<=142).map(z=>Object.freeze({key:'p'+col+'z'+z,x,z,col,row:z/48+2}))));
function validPlacement(team,placement){
 return !!placement&&Object.keys(placement).length===3&&team.every(k=>tiles.some(t=>t.key===placement[k]))&&new Set(team.map(k=>placement[k])).size===3;
}
function boot(a=original,b=original,placement=null){
 if(placement&&!validPlacement(a,placement))throw new RangeError('Place all three fighters on different tiles on your half.');
 const squads={a:formation(a),b:formation(b)};
 const bots=['a','b'].flatMap(side=>squads[side].map((fighter,i)=>{
   const d=roster[fighter],id=d.id,p=side==='a'?-1:1;
   const tile=side==='a'&&placement?tiles.find(t=>t.key===placement[fighter]):null;
   return {fighter,id,key:side+i,side,i,x:tile?.x??(side==='a'?[-81,-126,-6]:[81,114,6])[i],z:tile?.z??(side==='a'?[-16,-40,58]:[4,38,-45])[i],angle:p<0?1.5:-1.5,hp:d.hp,shield:0,slowUntil:0,powerAt:0,kickX:0,kickZ:0,
     speed:0,walk:0,cooldown:i===1?.2:0,attack:null,hitAt:-10,fallAt:null};
 }));
 return {t:0,bots,shots:[],events:[],energy:2,protectUntil:0,protectBy:null,protectTo:null,coachThreat:null,cpuShield:false,result:null,finishAt:null,paused:false,coached:false,sequence:0};
}
function act(s,kind){
 if(s.result||s.finishAt!==null||s.energy<1)return false;
 const {ward:cannon,guard:tank}=defense(s);
 if(!alive(cannon))return false;
 if(kind==='shield'&&cannon.shield<=0){cannon.shield=27;cannon.shieldUntil=s.t+4;s.events.push({type:'bubble',to:cannon.key,t:s.t});}
 else if(kind==='protect'&&alive(tank)&&s.t>=s.protectUntil){tank.attack=null;s.protectUntil=s.t+4;s.protectBy=tank.key;s.protectTo=cannon.key;s.events.push({type:'protect',to:tank.key,t:s.t});}
 else return false;
 s.energy--;return true;
}
function hit(s,u,dmg,dx,dz,type){
 if(!alive(u))return;
 if(u.shield){
   const block=Math.min(dmg,u.shield);u.shield-=block;dmg-=block;s.events.push({type:'block',to:u.key,t:s.t});
 }
 if(!dmg)return;
 u.hp=Math.max(0,u.hp-dmg);
 const d=Math.hypot(dx,dz)||1,force=type==='cannon'?72:type==='anchor'?57:35;
 u.kickX=dx/d*force;u.kickZ=dz/d*force;u.hitAt=s.t;u.hitType=type;
 s.events.push({type,to:u.key,t:s.t});
 if(!alive(u)){u.fallAt=s.t;u.attack=null;s.events.push({type:'down',to:u.key,t:s.t});}
}
function edge(u){const d=Math.hypot(u.x,u.z);if(d>EDGE){u.x*=EDGE/d;u.z*=EDGE/d;}}
function space(bots){
 for(let pass=0;pass<10;pass++)for(let i=0;i<bots.length;i++)for(let j=i+1;j<bots.length;j++){
   const a=bots[i],b=bots[j],d=gap(a,b);
   if(d>=BODY)continue;
   const x=d>.00001?(b.x-a.x)/d:1,z=d>.00001?(b.z-a.z)/d:0,n=(BODY-d)*.505;
   a.x-=x*n;a.z-=z*n;b.x+=x*n;b.z+=z*n;edge(a);edge(b);
 }
}
function move(u,dx,dz,speed,bots,dt,angle){
 const n=Math.hypot(dx,dz);
 if(n<1){u.speed=0;return;}
 let x=dx/n,z=dz/n;
 for(const v of bots){
   if(u===v)continue;
   const d=gap(u,v);if(d>65||d<.001)continue;
   const a=(v.x-u.x)/d,b=(v.z-u.z)/d,front=x*a+z*b;
   if(front>.35){
     const turn=Math.abs(x*b-z*a)>.08?Math.sign(x*b-z*a):(u.i%2?1:-1);
     const steer=(1-d/67)*1.6*front;x+=b*steer*turn;z-=a*steer*turn;
   }
 }
 const len=Math.hypot(x,z)||1;
 speed=Math.min(speed*(u.slowUntil>u.simTime?.52:1),n/dt);
 u.x+=x/len*speed*dt;u.z+=z/len*speed*dt;u.speed=speed;u.walk+=speed*dt*.125;
 u.angle=angle??Math.atan2(x,z);
}
function segment(p,q,u,r){
 const dx=q.x-p.x,dz=q.z-p.z,vx=p.x-u.x,vz=p.z-u.z;
 const a=dx*dx+dz*dz,b=2*(vx*dx+vz*dz),c=vx*vx+vz*vz-r*r;
 if(c<=0)return 0;
 const delta=b*b-4*a*c;if(a===0||delta<0)return null;
 const t=(-b-Math.sqrt(delta))/(2*a);return t>=0&&t<=1?t:null;
}
function fire(s,u,v){
 const a=face(u,v),dx=Math.sin(a),dz=Math.cos(a),x=u.x+dx*19,z=u.z+dz*19;
 s.shots.push({key:++s.sequence,x,z,dx,dz,side:u.side,from:u.key,arrow:u.fighter==='elf',ice:u.fighter==='frost',damage:roster[u.fighter].damage,expires:s.t+.67});
 s.events.push({type:'fire',to:u.key,t:s.t});
}
function step(s,dt,{coach=false}={}){
 if(s.result||s.paused)return;
 s.t+=dt;
 if(s.finishAt!==null){if(s.t>=s.finishAt)s.result=s.outcome;return;}
 const bots=s.bots.filter(alive);
 const tank=bots.find(u=>u.key===s.protectBy),cannon=bots.find(u=>u.key===s.protectTo);
 const protecting=!!tank&&!!cannon&&s.t<s.protectUntil;
 for(const u of bots){
  u.simTime=s.t;
  if(u.shield&&s.t>=u.shieldUntil)u.shield=0;
  u.x+=u.kickX*dt;u.z+=u.kickZ*dt;const drag=Math.exp(-10*dt);u.kickX*=drag;u.kickZ*=drag;edge(u);
 }
 for(const u of bots){
  if(!alive(u))continue;
  const d=roster[u.fighter],enemies=bots.filter(v=>v.side!==u.side&&alive(v));
  const nearest=by(enemies,v=>gap(u,v));
  if(!nearest)continue;
  let target=nearest;
  const guarding=protecting&&u===tank;
  if(u.id==='hop'){
   const marksman=focus(enemies);
   if(marksman)target=marksman;
   if(u.side==='b'&&protecting&&target===cannon&&gap(u,tank)<68&&gap(tank,cannon)<81)target=tank;
  }
  if(guarding)target=by(enemies,v=>gap(cannon,v));
  const dist=gap(u,target);
  u.speed=0;
  if(u.attack){
   const a=u.attack,mark=bots.find(v=>v.key===a.target&&alive(v));
   if(!a.fired&&mark)u.angle=face(u,mark);
   if(!a.fired&&s.t>=a.impact){
    a.fired=true;
    if(mark&&gap(u,mark)<=d.range+(u.id==='scope'?6:3)){
     if(u.id==='scope')fire(s,u,mark);
     else {
      hit(s,mark,d.damage,mark.x-u.x,mark.z-u.z,u.id);
      if(d.power==='fire'){
       s.events.push({type:'sunburst',to:mark.key,t:s.t});
       for(const f of enemies)if(f!==mark&&alive(f)&&gap(f,mark)<=64)hit(s,f,7,f.x-mark.x,f.z-mark.z,'sunfire');
      }
      if(d.power==='ward'&&s.t>=u.powerAt){
       const nearby=bots.filter(v=>v!==u&&v.side===u.side&&alive(v)&&gap(v,u)<=86&&v.shield<8);
       if(nearby.length){
        u.powerAt=s.t+3.2;s.events.push({type:'bell',to:u.key,t:s.t});
        for(const f of nearby){f.shield=8;f.shieldUntil=s.t+2.1;s.events.push({type:'bubble',to:f.key,t:s.t});}
       }
      }
     }
    }else s.events.push({type:'miss',to:u.key,t:s.t});
   }
   if(s.t>=a.end)u.attack=null;
   continue;
  }
  if(dist<=d.range&&s.t>=u.cooldown&&(!guarding||gap(u,cannon)<82)){
   u.angle=face(u,target);
   u.attack={target:target.key,start:s.t,impact:s.t+d.wind,end:s.t+d.wind+.36,fired:false};
   u.cooldown=u.attack.end+d.recover+(u.key==='b1'?.09:0);
   const hasFlanker=bots.some(v=>v.side==='b'&&v.id==='hop');
   if(coach&&!s.coached&&u.side==='b'&&(u.id==='hop'||!hasFlanker&&u.id==='scope')){
    s.paused=true;s.coached=true;s.coachThreat={from:u.key,to:target.key};
   }
  }else if(guarding){
   const d=gap(cannon,target)||1,f=Math.min(.87,45/d),x=cannon.x+(target.x-cannon.x)*f,z=cannon.z+(target.z-cannon.z)*f;
   move(u,x-u.x,z-u.z,142,bots,dt,face(u,target));
  }else if(u.id==='scope'&&dist<90){
   move(u,u.x-target.x,u.z-target.z,d.speed*.78,bots,dt,face(u,target));
  }else if(dist>d.range-3){
   let dx=target.x-u.x,dz=target.z-u.z;
   if(u.id==='hop'&&dist>78){const turn=(u.side==='a'?-1:1)*.56,cos=Math.cos(turn),sin=Math.sin(turn);[dx,dz]=[dx*cos-dz*sin,dz*cos+dx*sin];}
   move(u,dx,dz,d.speed,bots,dt);
  }else u.angle=face(u,target);
 }
 for(const shot of s.shots){
   const next={x:shot.x+shot.dx*295*dt,z:shot.z+shot.dz*295*dt};
   let first=null,fraction=Infinity;
   for(const u of bots){if(u.side===shot.side||!alive(u))continue;const t=segment(shot,next,u,19);if(t!==null&&t<fraction){first=u;fraction=t;}}
   if(first){
    hit(s,first,shot.damage??units.scope.damage,shot.dx,shot.dz,shot.ice?'frost':shot.arrow?'arrow':'cannon');
    if(shot.ice&&alive(first)){first.slowUntil=s.t+2;s.events.push({type:'chill',to:first.key,t:s.t});}
    shot.expires=0;
   }
   else{shot.x=next.x;shot.z=next.z;}
 }
 s.shots=s.shots.filter(o=>o.expires>s.t&&Math.hypot(o.x,o.z)<173);
 space(bots.filter(alive));
 const c=s.bots.find(u=>u.side==='b'&&u.id==='scope'&&alive(u));
 if(!s.cpuShield&&c&&c.hp<=25){s.cpuShield=true;c.shield=8;c.shieldUntil=s.t+3;s.events.push({type:'bubble',to:c.key,t:s.t});}
 const A=s.bots.slice(0,3).reduce((n,u)=>n+u.hp,0),B=s.bots.slice(3).reduce((n,u)=>n+u.hp,0);
 if(!A||!B||s.t>=LIMIT){s.outcome=A>B?'win':A<B?'loss':'draw';s.finishAt=s.t+.75;}
 s.events=s.events.filter(e=>s.t-e.t<.7);
}
const api={boot,step,act,units,roster,starter,rivals,defense,tiles,validPlacement,gap,BODY,LIMIT};
if(typeof module==='object')module.exports=api;else root.Scrap=api;
})(globalThis);
