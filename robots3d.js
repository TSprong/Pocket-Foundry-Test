(() => {
  'use strict';
  const TAU=Math.PI*2, cache=new Map();
  const metal='#5d7280', dark='#253545', seam='#182433', light='#aebdbe';
  const models={};
  const add=(m,poly,color,glow=false)=>m.push({poly,color,glow});
  const at=(m,verts,faces,color,glow)=>faces.forEach(ids=>add(m,ids.map(i=>verts[i]),color,glow));
  // Robot parts are real 3D meshes. A small perspective renderer projects their
  // vertices and lights the visible faces; no separate image per camera angle.
  function box(m,x,y,z,w,h,d,color,k=0,glow=false){
    const a=w/2,b=h/2,c=d/2;
    k=Math.min(k,a*.8,c*.8,b*.65);
    const ring=k? [[-a+k,-c],[-a,-c+k],[-a,c-k],[-a+k,c],[a-k,c],[a,c-k],[a,-c+k],[a-k,-c]]:[[-a,-c],[-a,c],[a,c],[a,-c]];
    const n=ring.length,v=[...ring.map(([u,t])=>[x+u,y-b,z+t]),...ring.map(([u,t])=>[x+u,y+b,z+t])];
    const faces=[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i)];
    for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,n+j,n+i]);}
    at(m,v,faces,color,glow);
  }
  function cylinder(m,x,y,z,r,len,axis,color,glow=false,n=12){
    const v=[];
    for(const k of [-1,1])for(let i=0;i<n;i++){
      const a=TAU*i/n,p=r*Math.cos(a),q=r*Math.sin(a),t=k*len/2;
      v.push(axis==='z'?[x+p,y+q,z+t]:axis==='x'?[x+t,y+p,z+q]:[x+q,y+t,z+p]);
    }
    const faces=[Array.from({length:n},(_,i)=>n-1-i),Array.from({length:n},(_,i)=>n+i)];
    for(let i=0;i<n;i++){const j=(i+1)%n;faces.push([i,j,n+j,n+i]);}
    at(m,v,faces,color,glow);
  }
  function make(id,c,enemy){
    const model=[];let part='body';const mark=(f,args)=>{const i=model.length;f(model,...args);for(let j=i;j<model.length;j++)model[j].part=part;};
    const b=(...x)=>mark(box,x),cy=(...x)=>mark(cylinder,x);
    const led=enemy?'#ffd589':'#a9ffef', armor=enemy?'#e7844c':c;
    const heavy=['guard','anchor','ram'].includes(id), broad=heavy?38:31, height=id==='hop'?25:23;
    if(id==='hop'){
      b(0,12,0,34,8,23,dark,3); cy(-22,11,0,8,5,'y',armor);cy(22,11,0,8,5,'y',armor);
      cy(-22,8,0,5,2,'y',led,true);cy(22,8,0,5,2,'y',led,true);
    }else if(id==='volt'||id==='anchor'){
      for(const x of [-14,14]){part=x<0?'leftLeg':'rightLeg'; b(x,8,0,15,15,36,dark,4);for(const z of [-12,0,12])cy(x+(x<0?-7:7),8,z,5,2,'x',metal); }
    }else{
      for(const x of [-11,11]){part=x<0?'leftLeg':'rightLeg';b(x,12,-1,9,17,11,metal,1);b(x,5,3,14,9,20,dark,2);b(x,7,10,13,4,7,armor,1);}
    }
    part='body';b(0,29,-1,broad,height,24,armor,4);b(0,29,12,broad-7,16,4,seam,2);
    b(0,44,-1,13,8,13,metal,1);
    const headY=id==='fix'?55:57, headW=id==='scope'?24:heavy?34:30;
    part='head';b(0,headY,0,headW,20,23,armor,4);b(0,headY,12,headW-7,12,3,seam,2);
    if(id==='scope'){cy(0,headY,14,6,5,'z',metal);cy(0,headY,17,4,2,'z',led,true);}
    else for(const x of [-5,5])b(x,headY,14,4,5,1.5,led,.35,true);
    b(-8,68,-4,2.5,8,2.5,metal,0);cy(-8,73,-4,3,3,'y',led,true,8);
    if(id==='hop'){b(10,67,-2,3,11,4,metal,.6);b(10,73,-2,5,2,6,led,.3,true);}
    for(const x of [-broad/2-4,broad/2+4]){
      part=x<0?'leftArm':'rightArm';cy(x,34,0,6,7,'x',metal);b(x,26,0,9,18,12,armor,2);
      b(x,20,3,9,8,10,dark,1);
    }
    part='rightArm';if(id==='guard'){
      b(23,31,18,17,28,5,'#397988',4);b(23,31,21,13,22,2,'#74e9e5',3);b(23,31,23,9,16,2,'#3d889b',2);
      b(23,31,24.5,2,11,1,led,.3,true);b(23,31,24.5,7,2,1,led,.3,true);
    }else if(id==='fix'){
      part='leftArm';b(-21,29,14,11,11,14,'#d5e2ce',2);cy(-21,29,22,4,3,'z','#a5ff97',true);part='body';b(0,29,15,3,10,1,'#a5ff97',0,true);b(0,29,15,10,3,1,'#a5ff97',0,true);
    }else if(id==='scope'){
      part='cannon';b(18,53,-3,9,12,15,dark,1);cy(19,54,9,6.5,28,'z',armor);cy(19,54,24,7,5,'z',metal);cy(19,54,27.5,3.6,1.5,'z','#f5b4ff',true);
    }else if(id==='ram'){
      b(22,24,12,14,16,21,armor,2);b(22,24,24,11,11,3,metal,1);b(22,24,26,6,6,2,led,.5,true);
    }else if(id==='coil'){
      part='head';for(const x of [-17,17]){cy(x,55,-4,3,20,'y',metal);for(const y of [51,56,61,66])cy(x,y,-4,5,2,'y','#f7acff',true);}
    }else if(id==='anchor'){
      part='body';b(0,31,16,28,14,7,metal,2);for(const x of [-9,0,9])b(x,31,20,2,9,1,led,.2,true);
      part='head';b(0,63,0,30,6,19,metal,1);
    }else if(id==='volt'){
      cy(21,26,11,6,20,'z',metal);cy(21,26,22,6.5,4,'z',armor);cy(21,26,25,3,2,'z','#fff191',true);
    }
    part='body';if(id!=='fix'&&id!=='anchor')b(0,29,15,9,3,1.2,led,.4,true);
    for(const x of [-11,11])cy(x,38,11,2,3,'z',light,false,8);
    return model;
  }
  const rgb=c=>c.length===4?[...c.slice(1)].map(x=>parseInt(x+x,16)):c.slice(1).match(/../g).map(x=>parseInt(x,16));
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function render(id,color,enemy=false,yaw=enemy?-.55:.55,size=100){
    const key=[id,color,enemy,yaw.toFixed(3),size].join('|');if(cache.has(key))return cache.get(key);
    const mk=[id,color,enemy].join('|');const mesh=models[mk]??(models[mk]=make(id,color,enemy));
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(.21),cp=Math.cos(.21), dist=230;
    const transform=([x,y,z])=>{y-=36;const X=x*cy+z*sy,Z=z*cy-x*sy;return [X,y*cp-Z*sp,y*sp+Z*cp];};
    const project=([x,y,z])=>{const k=dist/(dist-z);return [(50+x*.99*k).toFixed(2),(47-y*.95*k).toFixed(2)].join(',');};
    const faces=[];
    for(const {poly,color,glow} of mesh){
      const v=poly.map(transform), n=cross(sub(v[1],v[0]),sub(v[2],v[0]));
      const V=v.map(p=>p[2]).reduce((a,b)=>a+b)/v.length;
      const center=v[0].map((_,i)=>v.reduce((s,p)=>s+p[i],0)/v.length);
      if(dot(n,sub([0,0,dist],center))<=0)continue;
      const mag=Math.hypot(...n), diffuse=dot(n,[-.37,.62,.69])/mag;
      const lum=glow?1.18:.65+.48*Math.max(0,diffuse);
      const fill='rgb('+rgb(color).map(v=>Math.min(255,Math.round(v*lum))).join(',')+')';
      faces.push([V,'<polygon points="'+v.map(project).join(' ')+'" fill="'+fill+'" stroke="'+(glow?fill:'#192836')+'" stroke-width="'+(glow?.26:.58)+'" stroke-linejoin="round"/>']);
    }
    faces.sort((a,b)=>a[0]-b[0]);
    const svg='<svg aria-hidden="true" class="botart" viewBox="0 0 100 88" data-render="mesh3d"><ellipse cx="50" cy="80" rx="34" ry="5" fill="#0b1017" opacity=".55"/>'+faces.map(x=>x[1]).join('')+'</svg>';
    if(cache.size>130)cache.clear();cache.set(key,svg);return svg;
  }
  window.FoundryArt={render,mesh(id,color,enemy=false){const k=[id,color,enemy].join("|");return models[k]??(models[k]=make(id,color,enemy));}};
})();
