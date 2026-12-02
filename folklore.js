/* Original low-poly character art for the fantasy skin. +Z faces forward. */
const Folklore=(()=>{
'use strict';
const cache=new Map(),TAU=Math.PI*2;
const pivots={
 anchor:{leftArm:[43,0],rightArm:[43,0],leftLeg:[23,0],rightLeg:[23,0],head:[47,0]},
 scope:{leftArm:[43,0],rightArm:[43,0],leftLeg:[24,0],rightLeg:[24,0],head:[47,0]},
 hop:{leftArm:[41,0],rightArm:[41,0],leftLeg:[24,0],rightLeg:[24,0],head:[45,0],cape:[44,-6]}
};
pivots.frost={leftArm:[30,0],rightArm:[30,0],leftLeg:[16,0],rightLeg:[16,0],head:[36,0]};
pivots.bell={...pivots.anchor};
pivots.sunpaw={leftArm:[18,14],rightArm:[18,14],leftLeg:[18,-13],rightLeg:[18,-13],head:[26,17],cape:[25,-15]};
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function make(id,foe,variant){
 const m=[];let part='body';
 const face=(p,c,ctr,glow=false)=>{
  if(ctr&&dot(cross(sub(p[1],p[0]),sub(p[2],p[0])),sub(p[0],ctr))<0)p.reverse();
  m.push({poly:p,color:c,part,glow});
 };
 function shell(rings,c,ctr){
  const n=rings[0].length;
  face([...rings[0]],c,ctr);face([...rings.at(-1)],c,ctr);
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)face([rings[j-1][i],rings[j-1][(i+1)%n],rings[j][(i+1)%n],rings[j][i]],c,ctr);
 }
 function blob(x,y,z,a,b,d,c,n=8){
  const rings=[-.92,-.45,.47,.92].map(h=>Array.from({length:n},(_,i)=>{const t=(i+.5)*TAU/n,f=Math.sqrt(1-h*h);return [x+a*f*Math.cos(t),y+h*b,z+d*f*Math.sin(t)];}));shell(rings,c,[x,y,z]);
 }
 function box(x,y,z,a,b,d,c){
  shell([-1,1].map(j=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>[x+u*a/2,y+j*b/2,z+v*d/2])),c,[x,y,z]);
 }
 function stick(a,b,r1,r2,c,n=6){
  const ab=sub(b,a),mag=Math.hypot(...ab),dir=ab.map(x=>x/mag);
  const raw=cross(dir,Math.abs(dir[1])>.8?[1,0,0]:[0,1,0]),mag2=Math.hypot(...raw),u=raw.map(x=>x/mag2),v=cross(dir,u);
  const rings=[a,b].map((p,j)=>Array.from({length:n},(_,i)=>{const t=(i+.5)*TAU/n,r=j?r2:r1;return p.map((x,k)=>x+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));}));
  shell(rings,c,a.map((x,i)=>(x+b[i])/2));
 }
 function badge(x,y,z,r,c){face([[x-r,y,z],[x,y-r,z],[x+r,y,z],[x,y+r,z]],c,null,true);}
 function sheet(poly,c){face([...poly],c);face([...poly].reverse(),c);}
 const team=foe?'#ed4b67':'#46bf68',gold='#ffd457',umber='#443038',leather='#775040';
 if(variant==='frost'){
  const coat=foe?'#684aa1':'#2462a0',trim='#c3f2ff',skin='#e9af91',ice='#54e9f7';
  for(const k of [-1,1]){
   part=k<0?'leftLeg':'rightLeg';const x=k*8;
   stick([x,5,2],[x,18,0],5,6,coat);blob(x,4,5,6,4,8,'#233350');
   part=k<0?'leftArm':'rightArm';
   stick([k*13,32,0],[k*15,19,4],5,4,coat);blob(k*15,19,4,4.7,4.6,5,trim);
  }
  part='body';blob(0,25,0,15,15,10,coat);
  stick([0,30,0],[0,34,0],15,14,trim,8);
  box(0,21,9,19,3,3,'#284356');badge(0,24,11,3,ice);
  part='head';blob(0,39,2,10,9,9,skin);blob(0,34,9,11,9,6,'#e9faff');blob(0,40,12,4,3.5,4.4,skin);
  for(const k of [-1,1])box(k*4.1,42,9.5,3,2.3,1,'#1a385a');
  stick([0,44,0],[0,47,0],14,13,'#c9f8ff',8);
  stick([0,45,0],[-5,63,-4],11,.6,coat,7);
  part='rightArm';stick([15,7,9],[15,46,9],2,2.3,'#7bb8cf');
  blob(15,48,9,5,8,5,ice,6);stick([15,49,9],[15,61,9],4,.05,'#b0ffff',4);
 }else if(variant==='bell'){
  const armor=foe?'#a8573b':'#35556e',shine=foe?'#f49863':'#81a7b4',brass='#ffc753';
  for(const k of [-1,1]){
   part=k<0?'leftLeg':'rightLeg';const x=k*9;
   stick([x,5,2],[x,25,-1],5.5,6.6,armor);blob(x,4,6,7,4,8,'#362d40');
   part=k<0?'leftArm':'rightArm';const a=k*18;
   blob(a,40,-1,8.3,7,9,shine);
   stick([a,34,1],[a,20,6],5.8,5.6,armor);
  }
  part='body';blob(0,33,0,17,16,11,armor);blob(0,37,7,13,11,6,shine);badge(0,38,13.1,4.8,brass);
  box(0,24,0,25,4.5,19,'#514052');box(0,24,10,6,5,3,brass);
  part='leftArm';blob(-19,30,12,10.5,13.5,3.4,armor);blob(-19,31,15,8.6,11,2.3,brass);badge(-19,30,18,5,shine);
  part='rightArm';stick([18,19,7],[18,37,12],2,2.6,'#694b47');
  stick([18,30,12],[18,42,12],9,4,brass,8);stick([18,28,12],[18,31,12],9.4,9.4,'#a85d3e',8);blob(18,27,12,2.5,2.5,2.5,'#fff1a7');
  part='head';blob(0,54,0,12,12,9,shine);stick([0,50,0],[0,59,0],11,10,armor,8);
  box(0,54,8.3,14,3.2,1.5,'#241c39');box(0,51,9,3,11,2,brass);
  stick([0,61,0],[0,71,-5],4,.3,brass,6);
 }else if(variant==='sunpaw'){
  const warm=foe?'#f26750':'#ef8b27',shade=foe?'#a74058':'#a74830',cream='#fff0b8';
  for(const k of [-1,1]){
   part=k<0?'leftLeg':'rightLeg';
   stick([k*8,18,-11],[k*10,4,-13],4.8,3.3,shade);blob(k*10,3,-9,4.1,3.8,5.8,shade);
   part=k<0?'leftArm':'rightArm';
   stick([k*8,19,12],[k*9,4,12],4.2,2.9,warm);blob(k*9,3,15,4.1,3.8,5.8,shade);
  }
  part='body';blob(0,19,0,10.8,11.6,21,warm);blob(0,18,13,9.8,11.5,9.3,cream);
  part='head';blob(0,30,17,12.8,12,12,warm);blob(0,25,25,9.5,7,9,cream);blob(0,27,33,4.4,3,3.2,'#49273c');
  for(const k of [-1,1]){
   stick([k*8,35,16],[k*14,55,15],5.6,.2,warm,4);
   stick([k*9,38,18],[k*13.2,50,16.8],3.2,.07,cream,4);
   box(k*5.8,33,27,3.3,2.3,1.3,'#402435');
  }
  part='cape';stick([0,24,-15],[1,30,-28],4.6,6.5,warm,7);stick([1,30,-28],[-2,44,-40],6.5,7.9,warm,7);stick([-2,44,-40],[-7,49,-48],7.9,.3,cream,7);
 }else if(id==='anchor'){
  const skin=foe?'#e98b70':'#84be4b',shade=foe?'#b65053':'#4f873c',hair=foe?'#622e48':'#35462c',ivory='#fff1c8';
  for(const x of [-10,10]){
   part=x<0?'leftLeg':'rightLeg';
   stick([x,9,0],[x,24,-1],6.4,7.2,shade);blob(x,5,5,8,5.2,10,skin);box(x,10,8,12,3,5,leather);
  }
  part='body';blob(0,31,0,20,17,12,shade);blob(0,38,2,20,13,13,skin);
  box(0,26,0,32,6,21,leather);box(0,26,11,8,6,3,gold);box(0,21,9,12,9,3,team);
  stick([-12,45,11],[12,26,11],2.3,2.3,leather);
  part='head';blob(0,53,3,15,13,12,skin);blob(0,50,9,12,7,8,shade);
  blob(0,55,12,5,4,6,skin);
  for(const x of [-1,1]){
   stick([x*11,54,0],[x*20,56,-1],4,.65,skin,5);
   stick([x*7,48,14],[x*8,54,17],2,0.15,ivory,5);
   box(x*5.5,56.3,13.1,5,2.4,2.6,ivory);box(x*5.5,56.3,14.5,1.6,2.1,.8,umber);
   stick([x*2.1,58.2,13],[x*10.1,60.2,10],1.8,1.3,hair);
  }
  for(let i=0;i<3;i++)stick([0,62,5-i*6],[0,71-i,3-i*6],3.5,.65,hair,5);
  for(const x of [-22,22]){
   part=x<0?'leftArm':'rightArm';
   blob(x,40,0,9,9,9,shade);
   stick([x,39,1],[x,23,4],8,6,skin);
   blob(x,21,5,6.3,5,6.2,skin);
   box(x,25,4,12.6,4,12,leather);
  }
  part='rightArm';stick([22,12,13],[22,51,13],2.5,4,'#925634');
  blob(22,47,14,8.7,12.5,8.7,'#a56846');
  stick([22,40,14],[22,48,14],8.9,8.9,'#694751',8);
  for(const x of [16,28])blob(x,45,19,2.6,2.5,2.6,'#c5b8c0',6);
 }else if(id==='scope'){
  const skin=foe?'#ffd0ab':'#e9ad81',silk=foe?'#ab395e':'#238354',light=foe?'#f17e62':'#79c847',hair=foe?'#fc9d43':'#eecb68';
  for(const x of [-7,7]){
   part=x<0?'leftLeg':'rightLeg';
   stick([x,3,2],[x,14,-1],3.9,4.2,leather);
   blob(x,3.5,4,4.2,4,7,umber);
   stick([x,13,-1],[x,25,-1],4.1,5.4,'#5f525b');
  }
  part='body';stick([0,24,0],[0,40,0],12,14,silk,8);
  blob(0,40,0,15,7,9,light);
  box(0,26,0,23,4.5,15,leather);
  box(0,26,8.3,5,5,2.1,gold);
  stick([-9,42,7],[7,26,8],1.6,1.5,leather);
  stick([10,23,-9],[3,56,-10],3,4,leather,8);
  for(let i=0;i<3;i++){const x=i*2.5;stick([x,48,-10],[x-2,61+i,-10],.7,.7,'#c88446');box(x-2.1,59+i,-10,3.2,4,1.1,foe?'#ff788f':'#8df079');}
  part='head';blob(0,53,0,10,11,8,skin);blob(0,58,-2,11,9,8,hair);
  box(0,59,5,17,4,4,silk);badge(0,59,7.1,2.8,gold);
  for(const k of [-1,1]){
   stick([k*8,54,-1],[k*17,61,0],3.0,.2,skin,5);
   stick([k*7.3,61,1],[k*8.2,49,-1],2.8,1.5,hair);
   box(k*4,54.2,7,3,1.6,1,'#273846');
  }
  for(const k of [-1,1]){
   part=k<0?'leftArm':'rightArm';
   const x=k*14;
   blob(x,39,0,5.6,5.7,5.9,light);
   stick([x,39,0],[x,30,4],4.4,3.7,silk);
   stick([x,30,4],[k*12,27,12],3.5,2.65,skin);
   stick([x,30,4],[k*12.5,28,9],4,3.8,leather);
  }
  part='leftArm';
  const frame=[[-12,10,3],[-13,15,12],[-13,24,18],[-13,31,19],[-13,39,16],[-13,46,8],[-12,49,0]];
  for(let i=1;i<frame.length;i++)stick(frame[i-1],frame[i],i===1?.9:1.75,i===6?.9:1.75,i%2?'#aa5e39':'#d6884b');
  part='string';const nock=[-12,29,1.5];
  stick(frame[0],nock,.58,.58,'#f9ecbe',5);
  stick(nock,frame.at(-1),.58,.58,'#f9ecbe',5);
 }else{
  const skin=foe?'#ffe0c8':'#ddd4f5',cloth=foe?'#712441':'#372853',lining=foe?'#f34458':'#9d47d4',hair='#292234';
  part='cape';
  sheet([[-10,44,-7],[-17,31,-16],[-23,8,-23],[-7,15,-18],[0,28,-12],[7,15,-18],[23,8,-23],[17,31,-16],[10,44,-7]],lining);
  sheet([[-10,44,-8],[-20,30,-19],[-23,8,-25],[-7,15,-21],[0,28,-13],[7,15,-21],[23,8,-25],[20,30,-19],[10,44,-8]],cloth);
  for(const x of [-7,7]){
   part=x<0?'leftLeg':'rightLeg';
   stick([x,4,4],[x,25,-1],3.7,5.2,hair);
   blob(x,4,5,4.5,4.5,7,'#492d55');
  }
  part='body';stick([0,22,0],[0,41,0],10,14,cloth,8);
  box(0,35,7,6,17,2.7,'#ede2e9');
  stick([-9,43,5],[0,36,9],2.5,1.5,lining);stick([9,43,5],[0,36,9],2.5,1.5,lining);
  badge(0,37,10,3.1,gold);
  for(const k of [-1,1]){
   sheet([[k*3,40,-5],[k*12,54,-7],[k*15,45,-5],[k*12,38,1]],lining);
   part=k<0?'leftArm':'rightArm';const x=k*14;
   stick([x,40,0],[x+k*2,23,3],4.6,3.5,cloth);
   stick([x+k*2,24,3],[x+k*2,20,4],4,3.6,lining);
   blob(x+k*2,17,6,3.5,4.4,3,skin);
   part='body';
  }
  part='head';blob(0,52,0,10,11,8,skin);blob(0,58,-2,11,9,8,hair);
  sheet([[-8,59,6],[8,59,6],[0,53,8.3]],hair);
  for(const k of [-1,1]){
    stick([k*8,53,-1],[k*14,56,-1],2.7,.13,skin,5);
    box(k*4.3,54,7.7,3.8,1.8,1.3,'#e73170');
    stick([k*3,49,8.3],[k*3,46.1,8.6],1.15,.1,'#fff5e5',5);
  }
 }
 return m;
}
return {pivots,mesh(id,foe,variant){const k=[id,foe,variant].join(":");return cache.get(k)??(cache.set(k,make(id,foe,variant)),cache.get(k));}};
})();
