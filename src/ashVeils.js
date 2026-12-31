// Army blankets nailed over three of the doorways on each side, to keep the
// light in. Nobody can see past one. It gives way to anyone who walks into it,
// and to a round without noticing.
function createVeils(root,floor){
  const T=THREE,N=12,M=9,list=[];
  let seed=0x77a1;
  const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');
  g.fillStyle='#665f50';g.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=2){g.fillStyle=`rgba(${i%4?'255,250,235':'20,16,10'},${.03+.07*roll()})`;g.fillRect(0,i,128,1);g.fillRect(i,0,1,128)}
  for(let i=0;i<60;i++){g.fillStyle=`rgba(24,17,10,${.05+.16*roll()})`;g.beginPath();g.ellipse(roll()*128,roll()*128,3+roll()*16,2+roll()*10,roll()*3,0,7);g.fill()}
  // Sewn hems on all four sides of each half, two faded selvedge
  // stripes and a repair patch on the lower panel. Paint once at load.
  g.fillStyle='#261e1766';
  for(const x of [0,120])g.fillRect(x,0,8,128);
  for(const y of [0,119])g.fillRect(0,y,128,9);
  for(const y of [97,104]){
    g.fillStyle='#bead8266';g.fillRect(0,y,128,y===97?4:1.5);
  }
  g.fillStyle='#473d32b5';g.fillRect(26,73,31,17);
  g.setLineDash([1.25,1.8]);g.strokeStyle='#cebf917d';g.lineWidth=.85;
  for(const x of [3,7]){
    g.strokeRect(x,x,128-2*x,128-2*x);
  }
  g.strokeRect(28,75,27,13);
  g.setLineDash([]);
  for(const x of [7,64,121]){
    g.fillStyle='#a68c5c';g.beginPath();g.arc(x,5,2.5,0,7);g.fill();
    g.fillStyle='#29241d';g.beginPath();g.arc(x,5,1.5,0,7);g.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
  // The gallery lights can go out. Gather the nearest lamp on the
  // moving folds and let a little of the light through the canvas.
  mat.customProgramCacheKey=()=>'ashVeil';
  mat.figureLight=shader=>{
    shader.uniforms.veilFlame={value:floor.flames};
    shader.vertexShader='attribute vec4 hook;varying float spill;uniform float veilFlame['+floor.lamps.length+'];\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 toOil=hook.xyz-position;
        float distance2=max(.15,dot(toOil,toOil));
        float reach=dot(normal,toOil)*inversesqrt(distance2);
        spill=veilFlame[int(hook.w)]*(.64+.97*abs(reach))/(1.+.31*distance2);`);
    shader.fragmentShader='varying float spill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.56,.28,.112)*spill;
      #include <opaque_fragment>`);
  };
  for(const v of floor.veils){
    // Two halves, each hung from nails along the lintel.
    const count=2*(N/2+1)*(M+1),pos=new Float32Array(count*3),uv=[],rgb=[],index=[],rest=[];
    for(let half=0;half<2;half++){
      const first=rest.length;
      for(let j=0;j<=M;j++)for(let i=0;i<=N/2;i++){
        const u=-v.w/2+v.w*(half?.5:0)+v.w*.5*i/(N/2)+(half?-.05:.05)*(half?1-i/(N/2):i/(N/2)),t=j/M;
        const edge=half?1-2*i/N:2*i/N;
        const phase=u*17+half+.49*t*Math.sin(u*9);
        const pleat=Math.sin(phase)*.042*(.35+.65*t)+(half?-.012:.012);
        const loose=t*(.35+.65*t),spread=.46*(.083+.917*edge)*Math.sqrt(t);
        // The rings stay on the lintel. Push the free edge aside and
        // lift its lower corner to take up some of the resulting slack.
        rest.push({u,loose,edge,spread,y:2.05-t*(1.9+.05*Math.sin(u*9)),pleat,half});
        uv.push(.008+1.968*i/N,.992-.984*t);
        const k=.79+.24*Math.cos(phase)-.275*t*t;rgb.push(k,k,k);
        if(i&&j){const a=first+j*(N/2+1)+i;index.push(a-N/2-2,a-N/2-1,a,a-N/2-2,a,a-1)}
      }
    }
    const geo=new T.BufferGeometry();
    let lamp,nearest=Infinity;
    for(const [i,{at,under}] of floor.lamps.entries()){
      if(!under)continue;
      const d=(at[0]-v.x)**2+(at[2]-v.z)**2;
      if(d<nearest){lamp=[...at,i];nearest=d}
    }
    const hook=new T.BufferAttribute(new Float32Array(count*4),4);
    for(let i=0;i<count;i++)hook.setXYZW(i,...lamp);
    geo.setAttribute('hook',hook);
    geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(index);geo.boundingSphere=new T.Sphere(new T.Vector3(v.x,1.05,v.z),1.5);
    const mesh=new T.Mesh(geo,mat);
    mesh.name='Veil';mesh.receiveShadow=true;mesh.userData.below=true;mesh.matrixAutoUpdate=false;root.add(mesh);
    list.push({...v,mesh,geo,pos,rest,open:[0,0],swing:0,speed:0,puff:0,still:false,last:0,inside:new Set()});
  }
  function drape(v,time){
    const {pos,rest}=v,along=v.axis==='z';
    for(let i=0;i<rest.length;i++){
      const p=rest[i],open=v.open[p.half],shift=p.spread*open;
      const a=p.u+(p.half?shift:-shift);
      const b=p.pleat*(1+.84*open*p.loose)+p.loose*(v.swing*(.33+.67*p.edge)+.012*Math.sin(time*.8+p.u*2)
        +(v.puff?v.puff*.12*Math.sin(p.u*5+time*3):0));
      pos[3*i]=v.x+(along?b:a);
      pos[3*i+1]=p.y+p.loose*(Math.abs(v.swing)*.12+shift*shift*.36);
      pos[3*i+2]=v.z+(along?a:b);
    }
    v.last=time;
    v.geo.attributes.position.needsUpdate=true;v.geo.computeVertexNormals();
  }
  let time=0;
  function touch(v,b,dt,push){
    const s=v.axis==='z'?b.x-v.x:b.z-v.z,u=v.axis==='z'?b.z-v.z:b.x-v.x;
    if(b.y>v.h||Math.abs(u)>v.w/2+.2||Math.abs(s)>.62){v.inside.delete(b);return}
    const k=1-smoothStep(Math.abs(s),.12,.6);
    push.open=Math.max(push.open,k);
    push.swing+=k*clamp(v.axis==='z'?b.x-(b.previousX??b.x):b.z-(b.previousZ??b.z),-.05,.05)/Math.max(.004,dt)*.16;
    if(!v.inside.has(b)&&Math.abs(s)<.42){
      v.inside.add(b);
      const at=b===player?(roll()-.5)*.3:soundPath(v.x,1.1,v.z);
      play('cloth'+(roll()*2|0),b===player?.9:.7/(1+.2*at.d),.7+.12*roll(),0,undefined,at);
    }
  }
  function update(dt){
    time+=dt;
    for(const v of list){
      const near=camera.position.distanceToSquared(v.geo.boundingSphere.center)<12*12;
      if(!near){
        if(!v.still){
          v.open.fill(0);v.inside.clear();v.swing=v.speed=v.puff=0;v.still=true;
          drape(v,time);
        }
        continue;
      }
      v.still=false;
      const push={open:0,swing:0};
      if(downTime<0)touch(v,player,dt,push);
      for(const a of actors)if(a.active&&a.hp>0)touch(v,a,dt,push);
      for(let h=0;h<2;h++)v.open[h]=damp(v.open[h],push.open,push.open>v.open[h]?13:4.2,dt);
      v.puff=Math.max(0,v.puff-dt*.7);
      v.speed+=((push.swing-v.swing)*26-v.speed*4.4)*Math.min(dt,.05);v.swing=clamp(v.swing+v.speed*Math.min(dt,.05),-.5,.5);
      // Idle cloth moves about a centimetre. Skip redundant normal
      // rebuilds and uploads until a person or a gust touches the panel.
      if(v.open[0]>.002||Math.abs(v.swing)+Math.abs(v.speed)+v.puff>.003||time-v.last>.066)drape(v,time);
    }
  }
  floor.stirVeil=(x,z,k)=>{
    let best=null,d=7;
    for(const v of list){const q=Math.hypot(v.x-x,v.z-z);if(q>1.4&&q<d){d=q;best=v}}
    if(best){best.speed+=k;best.puff=1}
    return best;
  };
  floor.resetVeils=()=>{
    time=0;
    for(const v of list){
      v.still=false;v.inside.clear();v.open.fill(0);
      v.puff=v.speed=v.swing=0;drape(v,0);
    }
  };
  floor.updateVeils=update;
  for(const v of list)drape(v,0);
}
