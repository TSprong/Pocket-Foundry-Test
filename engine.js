(function(root){
const R={
 guard:{name:'Bulwark',role:'Tank',hp:44,dmg:3,c:'#66dddf',ability:'Reduces damage to the ally directly behind it by 2.'},
 fix:{name:'Patch',role:'Healer',hp:31,dmg:3,c:'#a3ed8c',ability:'Every third beat, repairs its most damaged living ally for 7 instead of attacking.'},
 volt:{name:'Volt',role:'Striker',hp:34,dmg:5,c:'#ffdb71',ability:'Deals 3 extra damage to the front bot while it is below half health.'},
 ram:{name:'Bumper',role:'Disruptor',hp:38,dmg:4,c:'#ef997e',ability:'Every third beat, hits and pushes the opposing front bot back one slot.'},
 scope:{name:'Longshot',role:'Cannon',hp:33,dmg:4,c:'#cba7fa',ability:'Every four beats, charges a 20-damage cannon shot at the front bot next beat, in addition to its regular attack.'},
 hop:{name:'Skip',role:'Flanker',hp:30,dmg:4,c:'#8bb8ff',ability:'On odd beats, jumps behind the line and strikes the enemy rear for 5.'},
 coil:{name:'Coil',role:'Splash',hp:33,dmg:4,c:'#e5a7df',ability:'Every other beat, also zaps the second living enemy for 3.'},
 anchor:{name:'Anvil',role:'Brawler',hp:42,dmg:4,c:'#e0aa75',ability:'Takes 1 less damage from each incoming hit.'}
};
const drills=[
 {name:'Cannon Crew',team:['ram','scope','fix'],tip:'Longshot winds up a heavy shot. Keep your tank in front and watch the warning.'},
 {name:'Backline Raiders',team:['anchor','volt','hop'],tip:'Skip leaps at your rear bot. Put a sturdy bot in that slot to protect your support.'},
 {name:'Workshop Wall',team:['guard','fix','scope'],tip:'Consider Skip to hit the rear directly, or Bumper to break their formation.'},
 {name:'Spark Line',team:['ram','coil','volt'],tip:'Disruption and splash damage make this a fast match. Keep an eye on the whole squad.'}
];
const unit=(id,side,i)=>({id,key:side+i,hp:R[id].hp,shield:0,until:0});
const live=team=>team.filter(u=>u.hp>0);
const label=u=>R[u.id].name;
function start(a,b){return {a:a.map((id,i)=>unit(id,'a',i)),b:b.map((id,i)=>unit(id,'b',i)),beat:0,energy:2,shots:[],log:[],fx:{},visuals:[],result:null,used:[],absorbed:0};}
function note(s,t){s.log.unshift(t);s.log=s.log.slice(0,12);}
function visual(s,type,from,to,value=0){s.visuals.push({type,from:from?.key,to:to?.key,value});}
function hit(s,from,team,to,d,why){
 if(!to||to.hp<=0)return;
 const order=live(team),pos=order.indexOf(to);let actual=Math.max(1,d-(to.id==='anchor'?1:0)-(pos>0&&order[pos-1].id==='guard'?2:0));
 const kind=why==='blasted'?'cannon':why==='arced to'?'chain':why==='flanked'?'leap':from.id;
 if(to.shield&&to.until>=s.beat){const block=Math.min(to.shield,actual);to.shield-=block;actual-=block;visual(s,'block',to,to,block);if(team===s.a)s.absorbed+=block;if(why||block>=5)note(s,label(to)+'’s shield absorbed '+block+' damage.');}
 to.hp=Math.max(0,to.hp-actual);visual(s,kind,from,to,actual);s.fx[from.key]='act';s.fx[to.key]='hit';
 if(why)note(s,label(from)+' '+why+' '+label(to)+' for '+actual+'.');
 if(!to.hp){visual(s,'down',to,to);note(s,label(to)+' was knocked out.');}
}
function hp(s,side){return s[side].reduce((sum,u)=>sum+u.hp,0);}
function step(s){
 if(s.result)return;s.beat++;s.fx={};
 for(const u of [...s.a,...s.b])if(u.until<s.beat)u.shield=0;
 // Cannon shots resolve before regular attacks. All living bots then choose an action simultaneously.
 const due=s.shots.filter(x=>x.due===s.beat);s.shots=s.shots.filter(x=>x.due>s.beat);
 for(const shot of due){const u=s[shot.side].find(u=>u.key===shot.key);const target=s[shot.side==='a'?'b':'a'];if(u&&u.hp>0)hit(s,u,target,live(target)[0],20,'blasted');}
 const actions=[];
 for(const side of ['a','b']){
  const own=s[side],op=s[side==='a'?'b':'a'],foes=live(op);
  for(const u of live(own)){
   if(!foes.length)continue;
   if(u.id==='fix'&&s.beat%3===0){
    const target=live(own).filter(x=>x!==u&&x.hp<R[x.id].hp).sort((a,b)=>(R[b.id].hp-b.hp)-(R[a.id].hp-a.hp))[0];
    if(target){actions.push(()=>{if(target.hp>0){const healed=Math.min(7,R[target.id].hp-target.hp);target.hp+=healed;s.fx[target.key]='healed';if(healed){visual(s,'heal',u,target,healed);note(s,label(u)+' repaired '+label(target)+' for '+healed+'.');}}});continue;}
   }
   let target=foes[0],damage=R[u.id].dmg,why='';
   if(u.id==='hop'&&s.beat%2===1){target=foes.at(-1);damage=5;if(target!==foes[0])why='flanked';}
   if(u.id==='volt'&&target.hp<R[target.id].hp/2)damage+=3;
   actions.push(()=>hit(s,u,op,target,damage,why));
   if(u.id==='coil'&&foes[1]&&s.beat%2===0)actions.push(()=>hit(s,u,op,foes[1],3,'arced to'));
   if(u.id==='ram'&&foes[1]&&s.beat%3===0)actions.push(()=>{if(target.hp>0&&foes[1].hp>0){const i=op.indexOf(target),j=op.indexOf(foes[1]);[op[i],op[j]]=[op[j],op[i]];visual(s,'push',target,foes[1]);note(s,label(u)+' pushed '+label(target)+' back.');}});
   if(u.id==='scope'&&s.beat%4===0)actions.push(()=>{if(u.hp>0){s.shots.push({side,key:u.key,due:s.beat+1});visual(s,'charge',u,u);note(s,(side==='b'?'Enemy ':'Your ')+label(u)+' is charging.');}});
  }
 }
 for(const act of actions)act();
 s.shots=s.shots.filter(x=>s[x.side].some(u=>u.key===x.key&&u.hp>0)&&live(s[x.side==='a'?'b':'a']).length);
 if(!hp(s,'a')||!hp(s,'b')||s.beat>=20){const a=hp(s,'a'),b=hp(s,'b');s.result=a>b?'win':b>a?'loss':'draw';}
}
function command(s,kind,i,j){
 if(s.result)return false;
 const cost=kind==='jam'?2:1;
 if(s.energy<cost)return false;
 const front=live(s.a)[0];
 if(kind==='shield'&&front&&front.shield===0){front.shield=15;front.until=s.beat+2;visual(s,'bubble',front,front);note(s,'You shielded '+label(front)+'.');}
 else if(kind==='jam'&&s.shots.some(x=>x.side==='b')){for(const shot of s.shots.filter(x=>x.side==='b')){const source=s.b.find(u=>u.key===shot.key);if(source)visual(s,'jam',source,source);}s.shots=s.shots.filter(x=>x.side!=='b');note(s,'You jammed the enemy cannon. Its shot was canceled.');}
 else if(kind==='swap'&&i!==j&&s.a[i]?.hp>0&&s.a[j]?.hp>0){const [x,y]=[s.a[i],s.a[j]];[s.a[i],s.a[j]]=[y,x];visual(s,'swap',x,y);note(s,'You swapped '+label(x)+' and '+label(y)+'.');}
 else return false;
 s.energy-=cost;s.used.push(kind);return true;
}
const api={R,drills,start,step,command,hp,live};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Foundry=api;
})(typeof window==='undefined'?globalThis:window);
