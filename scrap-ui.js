'use strict';
const $=id=>document.getElementById(id),arena=$('ring').parentElement;
const {roster,rivals}=Scrap, picks=new Set();
const name=u=>u?roster[u.fighter].name:'';
const list=keys=>[...keys].map(k=>roster[k].name).join(' · ');
let game=null,coaching=true,last=null,carry=0,uiKey='',pending=null,placement={},tileButtons={};
const selectors={},portraits={};
for(const [id,f] of Object.entries(roster)){
 const b=document.createElement('button');b.type='button';b.className='draftCard '+f.origin.toLowerCase();b.setAttribute('aria-pressed','false');
 portraits[id]=Brawl.portrait(id);
 b.innerHTML='<span class="draftOrigin">'+f.origin+'</span>'+portraits[id]+'<strong>'+f.name+'</strong><span class="draftRole">'+f.role+'</span><small>'+f.perk+'</small><span class="draftFlag" aria-hidden="true">+</span>';
 b.onclick=()=>{
  if(picks.has(id)){picks.delete(id);delete placement[id];}
  else if(picks.size<3)picks.add(id);
  else{$('draftSelection').textContent='Squad full. Remove a fighter before adding '+f.name+'.';return;}
  renderDraft();
 };
 selectors[id]=b;$('draftCards').append(b);
}
rivals.forEach((r,i)=>$('rival').add(new Option(r.name,i)));
const rival=()=>rivals[Number($('rival').value)];
function renderDraft(){
 for(const [id,b] of Object.entries(selectors)){
  const on=picks.has(id);b.setAttribute('aria-pressed',String(on));b.querySelector('.draftFlag').textContent=on?'✓':'+';
 }
 $('draftCount').textContent=picks.size+' / 3 PICKED';
 $('draftSelection').textContent=picks.size?list(picks):'No fighters picked.';
 $('rivalTeam').textContent=list(rival().team);
 $('start').disabled=picks.size!==3;
}
$('starter').onclick=()=>{picks.clear();placement={};Scrap.starter.forEach(k=>picks.add(k));renderDraft();};
$('rival').onchange=renderDraft;
const pct=(v)=>50+v/3.16;
const markAt=(el,p)=>{el.style.left=pct(p.x)+'%';el.style.top=pct(p.z)+'%';};
const tileLabel=t=>['Front','Middle','Back'][t.col]+' '+['upper edge','upper lane','center lane','lower lane','lower edge'][t.row];
for(const tile of Scrap.tiles){
 const b=document.createElement('button');b.className='deployTile';b.type='button';markAt(b,tile);
 b.onclick=()=>{
  const owner=[...picks].find(id=>placement[id]===tile.key);
  if(owner&&owner!==pending){pending=owner;}
  else if(pending&&!owner){
   placement[pending]=tile.key;
   pending=[...picks].find(id=>!placement[id])??pending;
  }else if(owner===pending&&owner){$('deployMsg').textContent=roster[owner].name+' is selected. Choose an empty spot to move them.';return;}
  renderDeployment();
 };
 tileButtons[tile.key]=b;$('arenaMap').append(b);
}
function renderDeployment(){
 const squad=[...picks],count=squad.filter(id=>placement[id]).length;
 const rivalList=Scrap.boot(squad,rival().team).bots.filter(u=>u.side==='b');
 $('mapCpu').innerHTML='';
 rivalList.forEach((u,i)=>{const el=document.createElement('span');el.className='cpuPin';el.textContent=String(i+1);markAt(el,u);$('mapCpu').append(el);});
 $('depRival').textContent=rivalList.map((u,i)=>(i+1)+' '+name(u)).join(' · ');
 const oldFocus=document.activeElement?.dataset?.deployFighter;
 $('deployRoster').innerHTML='';
 squad.forEach((id,i)=>{
  const b=document.createElement('button');b.type='button';b.className='deployFighter';b.dataset.deployFighter=id;b.setAttribute('aria-pressed',String(id===pending));
  b.innerHTML='<span class="deployNo">'+(i+1)+'</span>'+portraits[id]+'<span><strong>'+roster[id].name+'</strong><small>'+(placement[id]?'Placed':'Not placed')+'</small></span>';
  b.onclick=()=>{pending=id;renderDeployment();};$('deployRoster').append(b);
 });
 if(oldFocus)$('deployRoster').querySelector('[data-deploy-fighter="'+oldFocus+'"]')?.focus({preventScroll:true});
 $('deployCount').textContent=count+' / 3 PLACED';
 $('deployMsg').textContent=count===3?'All set. You can still move a fighter.':'Placing '+roster[pending].name+'. Choose an empty spot on your half.';
 for(const tile of Scrap.tiles){
  const b=tileButtons[tile.key],owner=squad.find(id=>placement[id]===tile.key);
  b.textContent=owner?String(squad.indexOf(owner)+1):'+';
  b.classList.toggle('occupied',!!owner);b.classList.toggle('current',!!owner&&owner===pending);
  b.setAttribute('aria-label',tileLabel(tile)+(owner?', '+roster[owner].name:''));
 }
 $('fightStart').disabled=!Scrap.validPlacement(squad,placement);
}
function openDeploy(){
 if(picks.size!==3)return;
 game=null;last=null;carry=0;Brawl.stop();
 pending=[...picks].find(id=>!placement[id])??[...picks][0];
 $('draft').hidden=true;$('fightView').hidden=true;$('deploy').hidden=false;
 renderDeployment();$('deployTitle').focus();
}
$('start').onclick=openDeploy;
$('fightStart').onclick=()=>start($('coach').checked);
$('clearTiles').onclick=()=>{placement={};pending=[...picks][0];renderDeployment();};
$('draftBack').onclick=()=>{$('deploy').hidden=true;$('draft').hidden=false;renderDraft();$('draftTitle').focus();};
function update(){
 if(!game)return;
 const t=Math.max(0,Math.ceil(Scrap.LIMIT-game.t)),{ward,guard}=Scrap.defense(game);
 const threat=game.paused?game.bots.find(u=>u.key===game.coachThreat?.from):game.bots.find(o=>o.side==='b'&&o.hp>0&&o.id==='hop'&&o.attack?.target===ward?.key&&!o.attack?.fired);
 const target=game.bots.find(u=>u.key===(game.paused?game.coachThreat?.to:threat?.attack?.target));
 const active=!game.result&&game.finishAt===null, guarded=game.t<game.protectUntil;
 const key=[t,threat?.key,active,guarded,game.result,game.paused,game.energy,!!ward?.shield,ward?.key,guard?.key].join(':');
 if(key===uiKey)return;
 uiKey=key;arena.dataset.threat=String(!!threat&&active);
 $('roundState').textContent=game.result?'COMPLETE':game.paused?'TACTICAL PAUSE':'LIVE';
 $('clock').textContent='0:'+String(t).padStart(2,'0');
 $('power').textContent='◆'.repeat(game.energy)+'◇'.repeat(2-game.energy)+' '+game.energy;
 $('power').setAttribute('aria-label',game.energy+' energy');
 $('protect').disabled=!active||!game.energy||!guard||guarded;
 $('shield').disabled=!active||!game.energy||!ward||!!ward.shield;
 $('protectTitle').textContent=ward?'Protect '+name(ward):'Protect ally';
 $('protectText').textContent=guard?name(guard)+' moves to cover '+name(ward)+'.':'Requires a living brawler and an ally to cover.';
 $('shieldTitle').textContent=ward?'Shield '+name(ward):'Shield ally';
 $('shieldText').textContent='Blocks damage for up to 4 sec.';
 $('go').hidden=active&&!game.paused||game.finishAt!==null&&!game.result;
 let title,body,go;
 if(game.result){title={win:'Victory!',loss:'Defeat',draw:'Draw'}[game.result];body='Rematch with this squad, or edit your lineup and try a different matchup.';go='Rematch live';}
 else if(game.paused){
  title=(name(threat)||'The enemy')+(threat?.id==='scope'?' is lining up a shot':' is about to leap');
  body=guarded?'Your brawler is ready to move. Resume and watch the positioning.':ward?.shield?'Your shield is up. Resume to see what happens.':name(target)+' is in danger. '+(ward===target?'Try '+(guard?'Protect ':'Shield ')+name(ward)+', then resume.':'Watch the windup, then resume.');
  go='Resume fight';
 }else if(game.finishAt!==null){title='Last hit';body='';}
 else if(threat&&!guarded){title='Flank incoming';body=name(target)+' is in danger. Time your commands to keep your backline alive.';}
 else if(guarded){title='Your brawler is covering an ally';body='Watch the brawler move between your ally and the threat.';}
 else{title='Fight in progress';body='Watch the windups, projectiles and which fighters make it into range.';}
 $('go').textContent=go||'';$('callTitle').textContent=title;$('callBody').textContent=body;
}
function start(coach){
 if(!Scrap.validPlacement([...picks],placement))return;
 game=Scrap.boot([...picks],rival().team,placement);coaching=coach;last=null;carry=0;uiKey='';
 $('draft').hidden=true;$('deploy').hidden=true;$('fightView').hidden=false;
 $('roles').textContent='Your squad: '+list(picks)+' · CPU: '+rival().name;
 Brawl.useSpatial($('ring'),game);update();$('callTitle').focus({preventScroll:true});
}
$('go').onclick=()=>{
 if(!game)return;
 if(game.result)start(false);
 else if(game.paused){game.paused=false;carry=0;last=null;update();}
};
$('reset').onclick=openDeploy;
for(const kind of ['protect','shield'])$(kind).onclick=()=>{if(game)Scrap.act(game,kind);update();};
Brawl.toggleHud();
$('hud').onclick=()=>{Brawl.toggleHud();$('hud').textContent=Brawl.isHud()?'Hide stats':'Show stats';$('hud').setAttribute('aria-pressed',Brawl.isHud());};
$('orbit').onclick=()=>Brawl.orbit();
function motionUI(){$('motion').textContent='Motion: '+(Brawl.isMotion()?'on':'off');$('motion').setAttribute('aria-pressed',Brawl.isMotion());}
$('motion').onclick=()=>{Brawl.setMotion(!Brawl.isMotion());motionUI();};
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',motionUI);
document.addEventListener('keydown',e=>{if(game&&(e.key==='1'||e.key==='2')&&!e.repeat)$(e.key==='1'?'protect':'shield').click();});
function tick(now){
 if(last!==null&&game&&!game.paused&&!game.result){
  carry+=Math.min(.1,(now-last)/1000);
  const dt=1/60;
  while(carry>=dt&&!game.paused){Scrap.step(game,dt,{coach:coaching});carry-=dt;}
 }
 last=now;update();requestAnimationFrame(tick);
}
motionUI();renderDraft();requestAnimationFrame(tick);
