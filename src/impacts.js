// Shared world-space pools. Static chips in masonry, moving dust and fragments,
// and additive streaks each take one draw regardless of the number of shooters.
let shotFX;
function buildEffects(){
  const T=THREE,V=T.Vector3,tau=Math.PI*2;
  // Keep the unsigned generator state in a reusable numeric field.
  const rng={seed:73183};
  const rnd=()=>((rng.seed=Math.imul(rng.seed,1664525)+1013904223>>>0)/4294967296);
  const signed=()=>2*rnd()-1;
  function paint(w,h,fn){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'));
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  function halo(c,x,y,size,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,'rgba(255,255,255,'+alpha+')');
    g.addColorStop(.42,'rgba(255,255,255,'+alpha*.53+')');
    g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.fillRect(x-size,y-size,2*size,2*size);
  }
  // Separate impact dust from the muzzle wisps. Fray the boundary with
  // overlapping lobes and small pockets of clear air.
  const debris=paint(384,128,c=>{
    c.save();c.beginPath();c.rect(0,0,128,128);c.clip();
    halo(c,64,64,63,.53);
    for(let i=0;i<92;i++){
      const a=rnd()*tau,r=rnd()*43;
      halo(c,61+r*Math.sin(a),65+r*Math.cos(a),6+rnd()*17,.058+.2*rnd());
    }
    c.restore();c.translate(128,0);
    c.fillStyle='#f1eee9';c.fill(new Path2D('M8 41L36 16L99 22L121 54L95 116L25 93Z'));
    c.fillStyle='#888175';c.fill(new Path2D('M8 41L59 66L121 54L95 116L25 93Z'));
    c.fillStyle='#b2a692';c.fill(new Path2D('M8 41L36 16L63 66L25 93Z'));
    c.translate(192,64);
    for(let i=0;i<15;i++){
      const a=rnd()*tau,r=8+rnd()*31,x=r*Math.sin(a),y=r*Math.cos(a);
      halo(c,x,y,20+rnd()*5,.44);
      for(let j=0;j<11;j++)halo(c,x+signed()*12,y+signed()*12,4+rnd()*9,.3);
    }
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<105;i++)halo(c,signed()*53,signed()*53,3+rnd()*12,.45);
  });
  // Two fractures in plaster, a torn steel lip and exposed wood fibres.
  // Leave room around each tile for rotating the UVs on a clipped quad.
  const crater=paint(640,128,c=>{
    function edge(r,roughness,ink,x=0,y=0){
      c.fillStyle=ink;c.beginPath();
      for(let j=0;j<23;j++){
        const a=j*tau/23,v=r*(1+signed()*roughness);
        c.lineTo(x+v*Math.cos(a),y+v*Math.sin(a));
      }
      c.closePath();c.fill();
    }
    for(let i=0;i<4;i++){
      c.save();c.translate(64+128*i,64);
      const metal=i===2,wood=i===3;
      if(wood)c.scale(1.15,.87);
      const radius=wood?14:metal?18:22;
      for(let j=0;j<3;j++)edge(radius+5-j*4,.29,'#18140f43');
      if(!metal)for(let j=0;j<(wood?28:8);j++){
        c.save();c.rotate(wood?(j%2)*Math.PI:rnd()*tau);
        if(wood)c.translate(0,signed()*10);
        const length=wood?12+rnd()*24:22+rnd()*18;
        c.beginPath();c.moveTo(4,-1);c.lineTo(15,-1.6);
        c.lineTo(length*.72,0);c.lineTo(length,wood?signed()*2:signed()*6);
        c.lineTo(length*.72,1);c.lineTo(15,.3);c.lineTo(4,1);
        c.fillStyle=wood&&j%3?'#f0b77ece':'#211c17d9';c.fill();c.restore();
      }
      edge(radius,.34,metal?'#74695a':wood?'#a47042':'#827667');
      edge(.86*radius,.45,metal?'#f0ede7':wood?'#e3b574':'#d7c8ae',1,3);
      edge(.73*radius,.38,metal?'#252126':wood?'#604123':'#776d5f',-1,-1);
      if(!metal)for(let j=0;j<105;j++){
        const a=rnd()*tau,r=radius*(.54+rnd()*(wood?.9:1.09));
        c.fillStyle=j%4?'#fff1d996':'#40352ac4';
        c.fillRect(Math.sin(a)*r,Math.cos(a)*r,1+rnd()*(wood?3:1.5),.6+rnd()*1.8);
      }
      edge(.53*radius,.39,'#433d36',-1,-2);
      edge(.37*radius,.32,'#1b1817');
      edge(.27*radius,.23,'#050404',0,-1);
      c.restore();
    }
    // The fifth tile shares the fixed pool of marks with the four
    // surface materials. A few tails separate from each main droplet.
    c.translate(576,64);
    for(let i=0;i<155;i++){
      const angle=rnd()*tau,rad=rnd()**1.52*54;
      const x=rad*Math.cos(angle),y=rad*Math.sin(angle);
      const size=.38+(.46+2.74*(1-rad/54))*rnd()**2;
      c.fillStyle=i%5?'#67130eea':'#420c09f2';
      c.beginPath();c.ellipse(x,y,size*(1.29+rad*.02),size,angle,0,tau);c.fill();
      if(i%4===1)c.fillRect(x*1.08,y*1.08,.85,1.14);
    }
  });
  const flare=paint(64,128,c=>{
    c.translate(32,64);c.scale(.49,1);
    halo(c,0,0,63,.48);c.scale(.29,1);halo(c,0,0,61,1);
  });
  // Keep the small quads in their existing batches. Shade the four corners
  // at draw time, after the final muzzle and lamp poses are known. A mark
  // can then catch a passing beam without another upload of its vertices.
  const room={value:null},span={value:0};
  function nightLight(shader){
    lamp.bind(shader);
    Object.assign(shader.uniforms,{afterDark,burstLight,room,span,
      sunDepth:{value:sun.shadow.map.depthTexture},sunMatrix:{value:sun.shadow.matrix}});
    shader.vertexShader=lamp.shader+`
      uniform float afterDark,span;
      uniform vec4 burstLight;
      uniform highp sampler3D room;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunMatrix;
      vec3 fill(vec3 p){
        vec3 sky=vec3(.032,.043,.068);
        if(span==0.)return sky;
        vec3 cell=(p.xzy+vec3(15.,14.05,.15))/vec3(30.,span,4.2);
        float inside=clamp(min(15.-abs(p.x),p.z+14.05)*2.1,0.,1.)*
          clamp((span-14.05-p.z)*(span>30.?.42:2.2),0.,1.);
        if(inside==0.)return sky;
        cell.z=clamp(cell.z,.0358,.9642);
        // The room texture stacks six irradiances along its height. Take
        // one facing for a surface, or the mean for tumbling debris and gas.
        #ifdef STRIKE
          float face=abs(normal.x)>.707?step(normal.x,0.):normal.y!=0.?2.+step(normal.y,0.):4.+step(normal.z,0.);
          vec3 light=textureLod(room,vec3(cell.xy,(cell.z+face)/6.),0.).rgb;
        #else
          vec3 light=vec3(0.);
          for(int i=0;i<6;i++)light+=textureLod(room,vec3(cell.xy,(cell.z+float(i))/6.),0.).rgb;
          light/=6.;
        #endif
        return mix(sky,light*(3.2/3.14159),inside);
      }
    `+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      if(afterDark>.5){
        #ifdef STRIKE
          vec3 n=normalMatrix*normal;
          vec3 light=fill(position+.15*normal);
          float moon=max(0.,dot(normal,vec3(.565,.678,.468)));
          float scatter=1.;
        #else
          // The middle atlas tile is solid debris. Suspended powder and
          // muzzle gas scatter less of a narrow beam back to the camera.
          vec3 n=vec3(0.,0.,1.);
          vec3 light=1.42*fill(position);
          float moon=.28;
          float scatter=uv.x>1./3.&&uv.x<2./3.?.72:.34;
        #endif
        vec3 coord=(sunMatrix*vec4(position,1.)).xyz;
        light+=vec3(.137,.197,.32)*moon*textureLod(sunDepth,coord-vec3(0.,0.,.0004),0.);
        if(lampAxis.w>.001)light+=scatter*lambertBeam(mvPosition.xyz,n);
        if(burstLight.w>.001){
          vec3 d=burstLight.xyz-mvPosition.xyz;
          float d2=dot(d,d)+.18;
          #ifdef STRIKE
            scatter=max(0.,dot(n,d))*inversesqrt(d2);
          #endif
          light+=vec3(1.,.56,.225)*scatter*burstLight.w*max(0.,1.-.035*d2)/(.46+d2);
        }
        #ifdef STRIKE
          // The pale lip painted around the hole represents rough, torn
          // material. Keep its texture visible in the hot spot of the lamp.
          light/=1.+2.*max(light.r,max(light.g,light.b));
        #endif
        vColor.rgb*=light;
      }
    `);
  }
  function batch(limit,map,add,order,name){
    const g=new T.BufferGeometry(),index=[];
    const p=new T.BufferAttribute(new Float32Array(limit*12),3).setUsage(T.DynamicDrawUsage);
    const uv=new T.BufferAttribute(new Float32Array(limit*8),2).setUsage(T.DynamicDrawUsage);
    const tint=new T.BufferAttribute(new Float32Array(limit*16),4).setUsage(T.DynamicDrawUsage);
    for(let i=0;i<limit*4;i+=4)index.push(i,i+1,i+2,i+2,i+3,i);
    g.setIndex(index);g.setAttribute('position',p);g.setAttribute('uv',uv);g.setAttribute('color',tint);
    const material=new T.MeshBasicMaterial({map,transparent:true,vertexColors:true,depthWrite:false,
      side:T.DoubleSide,forceSinglePass:true,blending:add?T.AdditiveBlending:T.NormalBlending});
    const mesh=new T.Mesh(g,material);
    mesh.name=name;
    if(!add)material.onBeforeCompile=nightLight;
    const attributes=[p,uv,tint];
    // Small depth bias keeps the mark flush with the actual face.
    if(map===crater){
      material.defines={STRIKE:1};
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(limit*12),3,true).setUsage(T.DynamicDrawUsage));
      attributes.push(g.attributes.normal);
      material.side=T.FrontSide;material.polygonOffset=true;
      material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-2;
    }
    mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=order;
    mesh.matrixAutoUpdate=false;scene.add(mesh);
    // Write the float attributes directly so the four corners don't
    // create boxed arguments for every position, UV and colour.
    function quad(i,at,u,v,c,alpha,tile=0){
      const x=at.x,y=at.y,z=at.z;
      const points=p.array,coords=uv.array,colors=tint.array;
      let j=i*12;
      points[j++]=x-u.x-v.x;points[j++]=y-u.y-v.y;points[j++]=z-u.z-v.z;
      points[j++]=x+u.x-v.x;points[j++]=y+u.y-v.y;points[j++]=z+u.z-v.z;
      points[j++]=x+u.x+v.x;points[j++]=y+u.y+v.y;points[j++]=z+u.z+v.z;
      points[j++]=x-u.x+v.x;points[j++]=y-u.y+v.y;points[j]=z-u.z+v.z;
      const l=map===debris?(tile+.015)/3:0,r=map===debris?l+.97/3:1;
      j=i*8;
      coords[j++]=l;coords[j++]=0;coords[j++]=r;coords[j++]=0;
      coords[j++]=r;coords[j++]=1;coords[j++]=l;coords[j]=1;
      for(let k=i*16;k<i*16+16;k+=4){
        colors[k]=c.r;colors[k+1]=c.g;colors[k+2]=c.b;colors[k+3]=alpha;
      }
    }
    // Three clears the list after upload. Reuse one range per attribute.
    const ranges=attributes.map(()=>({start:0,count:0}));
    function upload(n,first=0,end=n){
      mesh.visible=!!n;g.setDrawRange(0,n*6);
      if(n)for(let i=0;i<attributes.length;i++){
        const a=attributes[i];
        const start=4*first*a.itemSize,stop=4*end*a.itemSize;
        // Multiple impacts can precede one render. Merge their dirty span.
        const range=a.updateRanges[0];
        if(range){
          const limit=Math.max(range.start+range.count,stop);
          range.start=Math.min(range.start,start);range.count=limit-range.start;
        }else{
          const r=ranges[i];r.start=start;r.count=stop-start;a.updateRanges.push(r);
        }
        a.needsUpdate=true;
      }
    }
    return {quad,upload,uv,material,normal:g.attributes.normal};
  }
  const maxMarks=176;
  const marks=batch(maxMarks,crater,false,2,'Strike marks');
  const dust=batch(148,debris,false,3,'Dust and chips'),streaks=batch(72,flare,true,4,'Sparks and tracers');
  const pool=n=>Array.from({length:n},()=>({p:new V(),v:new V(),color:new T.Color(),age:0,life:0}));
  const wisps=pool(60),chips=pool(88),rays=pool(72);
  let wispsAt=0,chipsAt=0,raysAt=0,holesAt=0;
  const spin=new V(),up=new V(),right=new V(),u=new V(),v=new V(),at=new V(),from=new V(),normal=new V(),dir=new V();
  const pale=new T.Color(),Y=new V(0,1,0),X=new V(1,0,0);
  // Bore centres on the muzzle faces, then the length of the hot jet.
  // The rig's sprite is out in front of the barrel. Use its random size,
  // but draw the flash in the existing streak batch after the rig is posed.
  const bores=[[.001,-.918,.21],[.004,-.655,.135],[.013,-1.0012,.29],
    [.011,-1.06,.24],[0,-.871,.098]];
  const tips=new WeakMap(),bolts=[];
  function register(a,type=a.kind==='ally'?4:a.variant){a.model.root.traverse(tip=>{
    if(!tip.isSprite||tip.position.z>=-.4)return;
    const gun=tip.parent;
    const [y,z,jet]=bores[type];
    // The shotgun adds its moving fore-end after the sprite and receiver.
    const action={a,tip,gun,type,jet,bore:new V(0,y,z),origin:new V(),point:new V(),
      slide:type===2?gun.children[2]:null,age:Infinity,lit:false,pending:false,round:null};
    bolts.push(action);tips.set(a,action);
  })}
  for(const a of actors)if(a.kind!=='hostage')register(a);
  function light(a,out){
    const action=tips.get(a);
    if(!action?.lit)return false;
    out.copy(action.point);return true;
  }
  function puff(x,y,z,vx,vy,vz,size,spread,life,color,opacity){
    const b=wisps[wispsAt++%wisps.length];
    b.p.set(x,y,z);b.v.set(vx,vy,vz);b.size=size;b.spread=spread;
    b.life=life;b.age=0;b.spin=rnd()*tau;b.drift=signed()*1.7;
    b.color.setHex(color);b.alpha=opacity;b.tile=0;b.gas=false;
    return b;
  }
  function disperse(origin,rotation,short,port){
    const ads=player.ads,shade=player.light;
    // A short hot jet, with a slower wisp curling off the open action.
    if(port){
      dir.set(.49,.43,-.075).applyQuaternion(rotation);
      puff(origin.x,origin.y,origin.z,dir.x,dir.y,dir.z,.013,.045,.24,0xacaeaa,.19*shade);
    }else{
      dir.set(signed()*.065,.11,short?-1.32:-1.89).applyQuaternion(rotation);
      puff(origin.x,origin.y,origin.z,dir.x,dir.y,dir.z,.021,short?.079:.115,
        .39+signed()*.055,0xc3c4c0,(short?.26:.34)*(1-.45*ads)*(.6+.4*shade));
    }
  }
  // Physics can run several steps before the draw. Keep a reference to
  // the actual first round, including its final position on impact.
  function muzzle(a){
    const action=tips.get(a);
    if(!action)return;
    action.age=0;action.fresh=action.pending=true;action.rack=0;action.round=null;
  }
  function trail(a,round){
    const action=tips.get(a);
    if(action&&round&&action.type!==2&&rnd()<.21)action.round=round;
  }
  function gas(p,d,size,spread,life,alpha){
    const b=puff(p.x,p.y,p.z,d.x,d.y,d.z,size,spread,life,0xbcbab3,alpha);
    b.tile=2;b.gas=true;
  }
  function vent(p,q){
    dir.set(.48,.35,-.07).applyQuaternion(q);
    gas(p,dir,.013,.052,.23,.21);
  }
  function smoke(action){
    const {origin,jet}=action;
    // A small fast puff and a slower, rising remnant. Detach both from
    // the barrel before the shooter takes another step or recovers aim.
    for(let j=0;j<2;j++){
      spin.copy(dir).multiplyScalar((j?.61:3.27)*(.59+2*jet));
      spin.x+=signed()*.16;spin.y+=.16+rnd()*.18;spin.z+=signed()*.16;
      gas(origin,spin,.024,jet*(j?.84:1.13),.32+rnd()*.19,j?.26:.39);
    }
  }
  function ray(x,y,z,vx,vy,vz,life,size,length,color){
    const s=rays[raysAt++%rays.length];
    s.p.set(x,y,z);s.v.set(vx,vy,vz);s.life=life;s.age=0;
    s.size=size;s.length=length;s.color.setHex(color);
  }
  // The camera sees the incandescent throat even looking straight down
  // the bore. In profile the narrow jet follows the recoiling barrel.
  function flash(action,n){
    const {gun,bore,origin,point,tip,age}=action;
    if(gun.userData.firearm){
      bore.fromArray(gun.userData.firearm.bore);
      action.jet=gun.userData.firearm.jet;
    }
    gun.updateWorldMatrix(true,false);
    from.copy(bore).applyMatrix4(gun.matrixWorld);
    dir.set(0,0,-1).transformDirection(gun.matrixWorld);
    const shoulder=action.a.model.root.position;
    at.setFromMatrixPosition(gun.matrixWorld);
    // A carried gun can poke through a thin wall. Check both the stock
    // and the full barrel before emitting anything on the far side.
    if(plan.trace(shoulder.x,at.y,shoulder.z,at.x-shoulder.x,0,at.z-shoulder.z,1)<1||
       plan.trace(at.x,at.y,at.z,from.x-at.x,from.y-at.y,from.z-at.z,1)<1){
      action.round=null;return n;
    }
    const burn=clamp(1-age/.038,0,1),size=action.jet*tip.scale.x*2;
    const reach=plan.trace(from.x,from.y,from.z,dir.x,dir.y,dir.z,size);
    if(reach<.025){action.round=null;return n}
    point.copy(from).addScaledVector(dir,Math.min(.028,.24*reach));
    if(action.fresh){origin.copy(from);smoke(action);action.fresh=false}
    spin.subVectors(camera.position,point);
    if(plan.trace(point.x,point.y,point.z,spin.x,spin.y,spin.z,1)<1)return n;
    action.lit=true;
    const gain=burn*clamp((spin.lengthSq()-.04)*6,0,1);
    if(!gain||n+2>rays.length)return n;
    const length=reach*(.45+.55*burn);
    const roll=tip.scale.x*29,c=Math.cos(roll),s=Math.sin(roll);
    u.copy(right).multiplyScalar(c).addScaledVector(up,s).multiplyScalar(.54*length);
    v.copy(up).multiplyScalar(c).addScaledVector(right,-s).multiplyScalar(.25*length);
    streaks.quad(n++,point,u,v,pale.setHex(0xffaf55),1.52*gain);
    u.crossVectors(spin,dir).normalize().multiplyScalar(.34*length);
    v.copy(dir).multiplyScalar(.46*length);
    at.copy(from).add(v);
    streaks.quad(n++,at,u,v,pale.setHex(0xffc56b),2*gain);
    // Shorter tongues peel away from the jet. Roll with the gun, and
    // leave only the small central flash on the squad's suppressor.
    if(action.type!==4){
      for(let j=0;j<2&&n<rays.length;j++){
        const side=j?-.57:.72;
        v.set(side*c,side*s,j?-.51:-.81).transformDirection(gun.matrixWorld);
        u.crossVectors(spin,v).normalize().multiplyScalar(.11*length);
        const reach=plan.trace(point.x,point.y,point.z,v.x,v.y,v.z,(j?.32:.46)*length);
        v.multiplyScalar(reach*.5);
        at.copy(point).add(v);
        streaks.quad(n++,at,u,v,pale.setHex(0xff953a),gain*(j?.63:1.05));
      }
    }
    return n;
  }
  function glint(action,n){
    const {round:r,origin}=action;
    if(!r||r.source!==action.a||n>=rays.length)return n;
    if(!r.life)action.round=null;
    dir.set(r.x,r.y,r.z).sub(origin);
    const distance=dir.length();
    if(distance<1.6)return n;
    dir.divideScalar(distance);
    // Stop at whichever comes first: the real hit or intervening cover
    // between the posed muzzle and the simulated projectile.
    const end=plan.shot(origin.x,origin.y,origin.z,dir.x,dir.y,dir.z,distance);
    if(end<distance)action.round=null;
    if(end<1.6)return n;
    const half=Math.min(end*.056,r.speed*.00046);
    at.copy(origin).addScaledVector(dir,end-half-.025);
    spin.subVectors(camera.position,at);
    if(spin.lengthSq()<(1+half)**2)return n;
    u.crossVectors(spin,dir).normalize().multiplyScalar(Math.min(.022,.006+.00086*spin.length()));
    v.copy(dir).multiplyScalar(half);
    streaks.quad(n++,at,u,v,pale.setHex(0xffce90),(afterDark.value?.43:.77)*(1-action.age/.053));
    return n;
  }
  function firearms(dt){
    let n=0;
    for(let i=0;i<bolts.length;i++){
      const action=bolts[i];
      const {a,tip,gun,age,slide}=action;
      tip.visible=action.lit=false;
      if(age>=.053&&!action.pending)continue;
      if(!a.active||!a.hp||!a.model.root.visible){
        action.age=Infinity;action.pending=false;action.round=null;continue;
      }
      if(age<.053){
        n=flash(action,n);
        n=glint(action,n);
      }
      action.age+=dt;
      if(!action.pending)continue;
      // A hull can clear the port only after its own length of travel.
      // On the last shell this happens during the reload's pump stroke.
      let late=action.age-(action.type===1?.014:.017);
      if(slide){
        const rack=slide.position.z;
        if(rack<.062){action.rack=rack;continue}
        late=dt*(rack-.062)/(rack-action.rack);
      }
      if(late>=0){ejected.carried(gun,a,late);action.pending=false}
    }
    return n;
  }
  // A gameplay box can span an empty bed frame, wreckage, or a punched-out
  // facade. Cache the actual flat receivers once, grouped by face normal.
  // Ignore decorative triangles, slanted rubble and detachable prop batches.
  function receivers(group,ship=false){
    const sides=Array.from({length:6},()=>[]);
    for(const m of group.children){
      if(ship?!/^(wall|tile|bodywork|solid) /.test(m.name):
        m.name!=='wall'&&m.name!=='tile'&&m.name!=='road'&&m.name!=='street')continue;
      const idx=m.geometry.index.array,{normal:n,position:p}=m.geometry.attributes;
      for(let k=0;k<idx.length;k+=3){
        const a=idx[k];
        if(idx[k+5]!==a)continue;
        const b=idx[k+1],c=idx[k+2],d=idx[k+4];k+=3;
        const axis=Math.abs(n.getX(a))===1?0:Math.abs(n.getY(a))===1?1:2;
        const sign=n.getComponent(a,axis);
        if(Math.abs(sign)!==1)continue;
        const s=axis===0?2:0,t=axis===1?2:1;
        const x=p.getComponent(a,s),y=p.getComponent(a,t),X=p.getComponent(c,s),Y=p.getComponent(c,t);
        if(Math.abs(x-X)<.04||Math.abs(y-Y)<.04)continue;
        const h=p.getComponent(a,axis);
        if(p.getComponent(b,axis)!==h||p.getComponent(c,axis)!==h||p.getComponent(d,axis)!==h)continue;
        const u=p.getComponent(b,s),v=p.getComponent(b,t);
        if(!(u===x&&v===Y||u===X&&v===y))continue;
        if(p.getComponent(d,s)!==(u===x?X:x)||p.getComponent(d,t)!==(v===y?Y:y))continue;
        sides[2*axis+(sign<0)].push(h,Math.min(x,X),Math.max(x,X),Math.min(y,Y),Math.max(y,Y));
      }
    }
    return sides.map(a=>new Float32Array(a));
  }
  const faces=map.floors.map((_,i)=>receivers(scene.getObjectByName('Storey '+(i+1))));
  function material(b,x,y){
    if(b.gate)return 'wood';
    const w=b.r-b.l,d=b.b-b.f,h=b.h-b.y;
    // Dimensions come from the map's desk, supply, locker, vehicle and
    // air handler builders. Monitor fractures belong to breakables.
    if(Math.abs(d-.101)<.001&&b.y===1.095&&Math.abs(x-(b.l+b.r)/2)<=.37&&
       Math.abs(y-(b.y+b.h)/2)<=.205)return 'screen';
    if(h===.99&&Math.abs(d-.88)<.001||Math.abs(d-1.08)<.001)return 'wood';
    if(Math.min(w,d)<.13||h===2.11||h===1.598||h===2.71||
      (level===0&&b.f>15&&(h===.92||b.y===1.445||b.y===.92)))return 'metal';
    if(h===.88||h===.68||b.y===.46)return 'cloth';
    return 'stone';
  }
  /*@@include(propStrikes.js)*/
  function surface(x,y,z,dx,dy,dz,face){
    if(face?.prop){normal.copy(face.normal);return face.prop.surface}
    if(face?.kind&&inArena()){
      normal.copy(face.normal);
      if(face.kind==='timber')return 'wood';
      return isRig()||face.kind==='bodywork'||face.kind==='solid'?'metal':'stone';
    }
    if(atSea()&&face?.kind){normal.copy(face.normal);return z>45?'stone':'metal'}
    const eps=.00001,still=!(dx||dy||dz);
    if(Math.abs(y)<eps&&dy<=0){normal.set(0,1,0);return 'stone'}
    for(const b of plan.boxes){
      if(x<b.l-eps||x>b.r+eps||y<b.y-eps||y>b.h+eps||z<b.f-eps||z>b.b+eps)continue;
      if((dx>0||still)&&Math.abs(x-b.l)<eps)normal.set(-1,0,0);
      else if((dx<0||still)&&Math.abs(x-b.r)<eps)normal.set(1,0,0);
      else if((dz>0||still)&&Math.abs(z-b.f)<eps)normal.set(0,0,-1);
      else if((dz<0||still)&&Math.abs(z-b.b)<eps)normal.set(0,0,1);
      else if((dy<0||still)&&Math.abs(y-b.h)<eps)normal.set(0,1,0);
      else if((dy>0||still)&&Math.abs(y-b.y)<eps)normal.set(0,-1,0);
      else continue;
      return material(b,x,y);
    }
    if(face?.kind){
      // Trim, door skins, wheels and damaged slab edges often sit just
      // outside the old proxy. Use its material, never its orientation.
      normal.copy(face.normal);
      if(face.kind==='bodywork')return 'metal';
      if(face.kind==='tile'||face.kind==='road'||face.kind==='street')return 'stone';
      let type=face.kind==='solid'?'metal':'stone',nearest=.12**2;
      for(const b of plan.boxes){
        const d=Math.max(0,b.l-x,x-b.r)**2+Math.max(0,b.y-y,y-b.h)**2+Math.max(0,b.f-z,z-b.b)**2;
        if(d<nearest){nearest=d;type=material(b,x,y)}
      }
      return type;
    }
    if(dy<0&&Math.abs(y-floorY(x,z))<.06){normal.set(0,1,0);return 'stone'}
    if(Math.abs(y-3.58)<eps&&dy>0&&level<4){normal.set(0,-1,0);return 'stone'}
    return null;
  }
  // The return flight descends with increasing |z|. Round its height down
  // and the first flight up to match the eleven visible slabs.
  function tread(x,z){
    const w=wellAt(x,z);
    if(!w)return 0;
    const h=stairHeight(w,x,z)*11/1.91;
    return ((x-w.x)*w.side<.86?Math.ceil(h-.0001):Math.floor(h+.0001))*1.91/11;
  }
  // Sample the baked light just outside the wall, once per hit. Both
  // decals and the fine dust pick up the difference between sun and shade.
  function daylight(){
    if(theatre!==DISTRICT||level===4||at.z>17.8)return 1;
    const i=clamp(Math.floor((at.x+.22*normal.x+16)*5),0,159);
    const j=clamp(Math.floor((at.z+.22*normal.z+15)*5),0,209);
    const k=clamp(Math.floor((at.y+.22*normal.y+.4)*5),0,23);
    const sun=radiance[level].shelter.image.data[2*(i+160*(j+210*k))+1]/255;
    return .22+.64*sun;
  }
  const centre=new V();
  // Slots still recycle in firing order. Only the holes in a door that
  // has swung since last draw are rewritten in the shared strike buffer.
  const mobile=new Map();
  function swingMark(m,slot){
    const {door:d,u:along,y,sign,depth,size}=m;
    if(m.angle===d.a)return;
    m.angle=d.a;
    const width=sign*d.side*size;
    centre.set(d.x+d.dx*along+d.fx*depth,y,d.z+d.dz*along+d.fz*depth);
    u.set(d.dx*width,0,d.dz*width);v.set(0,size,0);
    marks.quad(slot,centre,u,v,pale.setScalar(m.light),.98);
    const tile=m.steel?2:3;
    for(let i=0;i<4;i++){
      marks.normal.setXYZ(4*slot+i,d.fx*sign,0,d.fz*sign);
      marks.uv.setXY(4*slot+i,(tile+(i===1||i===2?.84:.16))*.2,i<2?.16:.84);
    }
    marks.upload(Math.min(maxMarks,holesAt),slot,slot+1);
  }
  function stamp(type,light){
    const axis=normal.x?0:normal.y?1:2,sign=normal.getComponent(axis);
    const s=axis===0?2:0,t=axis===1?2:1;
    const list=(map.floors[level].receivers??faces[level])[2*axis+(sign<0)];
    const h=at.getComponent(axis),x=at.getComponent(s),y=at.getComponent(t);
    const dx=dir.getComponent(s),dy=dir.getComponent(t),incidence=dir.dot(normal);
    // Follow the incoming ray back onto paint, door skins and desk trim.
    let best=-.018,index=-1,cx,cy;
    for(let j=0;j<list.length;j+=5){
      const offset=sign*(list[j]-h);
      if(offset<best||offset>.102)continue;
      const along=incidence?offset/incidence:0;
      if(Math.abs(along)>.21)continue;
      const a=x+along*dx,b=y+along*dy;
      if(a<list[j+1]||a>list[j+2]||b<list[j+3]||b>list[j+4])continue;
      index=j;best=offset;cx=a;cy=b;
    }
    if(index<0)return false;
    at.setComponent(axis,list[index]).setComponent(s,cx).setComponent(t,cy);
    const metal=type==='metal',wood=type==='wood';
    const size=(metal?.059:wood?.09:.085)*(.78+rnd()*.45);
    const w=size*(1+.65*dx*dx),d=size*(1+.65*dy*dy);
    let l=list[index+1],r=list[index+2],f=list[index+3],b=list[index+4];
    // Extend across subdivision seams only if a neighbouring face covers
    // the full shared edge. It must be coplanar and touch the rectangle.
    if(cx-w<l||cx+w>r||cy-d<f||cy+d>b)for(let j=0;j<list.length;j+=5){
      if(list[j]!==list[index])continue;
      const L=list[j+1],R=list[j+2],F=list[j+3],B=list[j+4];
      if(L>r||R<l||F>b||B<f)continue;
      if(L<=l&&R>=r){f=Math.min(f,F);b=Math.max(b,B)}
      else if(F<=f&&B>=b){l=Math.min(l,L);r=Math.max(r,R)}
    }
    // Clip the rectangle and its UVs together. Never shrink or move the
    // puncture to fit a thin jamb, and never bridge an open edge.
    l=Math.max(l,cx-w);r=Math.min(r,cx+w);
    f=Math.max(f,cy-d);b=Math.min(b,cy+d);
    centre.copy(at).setComponent(s,(l+r)*.5).setComponent(t,(f+b)*.5);
    const handed=(axis===2?sign:-sign);
    u.set(0,0,0).setComponent(s,(r-l)*.5*handed);
    v.set(0,0,0).setComponent(t,(b-f)*.5);
    const slot=holesAt++%maxMarks,tile=metal?2:wood?3:rnd()<.5?0:1;
    mobile.delete(slot);
    marks.quad(slot,centre,u,v,pale.setScalar(light),.98);
    const angle=wood?(rnd()<.5?0:Math.PI)+signed()*.18:rnd()*tau;
    const cs=Math.cos(angle)*.335,sn=Math.sin(angle)*.335;
    for(let i=0;i<4;i++){
      const a=(((i===1||i===2)===(handed>0)?r:l)-cx)/w,c=((i<2?f:b)-cy)/d;
      marks.normal.setXYZ(4*slot+i,normal.x,normal.y,normal.z);
      marks.uv.setXY(4*slot+i,(tile+.5+cs*a-sn*c)/5,.5+sn*a+cs*c);
    }
    marks.upload(Math.min(maxMarks,holesAt),slot,slot+1);
    return true;
  }
  // Random spread is tangent to the face, so no fragment starts inside it.
  // A shallow incoming shot carries a larger fraction of its speed along it.
  function spray(k,fan,along){
    const a=rnd()*tau;
    spin.copy(normal).multiplyScalar(k).addScaledVector(dir,along);
    spin.addScaledVector(u,fan*Math.cos(a)).addScaledVector(v,fan*Math.sin(a));
  }
  const remoteFace={kind:null,normal:new V()};
  /*@@include(impactSpray.js)*/
  function hit(x,y,z,flesh,mark,dx,dy,dz,face,force=0){
    if(!flesh&&mark&&!face&&map.floors[level]?.cover){
      // Recover a remote face from the exact transmitted hit position.
      remoteFace.kind=remoteFace.prop=null;
      map.floors[level].cover.cast(x-.001*dx,y-.001*dy,z-.001*dz,dx,dy,dz,.002,false,remoteFace);
      face=remoteFace;
    }
    if(!flesh&&mark&&atSea()&&face?.kind==='sea'){
      for(let j=0;j<5;j++)puff(x,y+.09,z,signed()*.79,1+rnd()*3.2,signed()*.79,.09,.52,.35,0xeefaf7,.73);
      return;
    }
    if(!flesh&&mark&&Math.abs(y)<.015&&dy<-.02&&map.floors[0].wetness)
      fieldEffects.splash(x,z,1.36);
    if(!flesh&&mark&&isAshline()&&!face?.prop){
      strikeAudio(x,y,z,false,false);
      fieldEffects.strike(x,y,z,dx,dy,dz,face);
      return;
    }
    if(!flesh&&!mark){
      puff(x,y,z,signed()*2,.66+rnd(),signed()*2,.21,.94,.81,0xcab698,.42);
      return;
    }
    const attached=!flesh&&wardDoors.strike(x,y,z,dx,dy,dz,normal);
    let type=flesh?null:attached?attached.steel?'metal':'wood':surface(x,y,z,dx,dy,dz,face);
    // Only the front of a monitor is glass. The housing is a tin box.
    if(type==='screen'&&normal.z<.5)type='metal';
    if(!flesh&&(!type||type==='screen'))return;
    const metal=type==='metal',wood=type==='wood',stone=type==='stone';
    strikeAudio(x,y,z,flesh,metal,face?.prop?.surface);
    if(flesh){
      sprayHit(x,y,z,dx,dy,dz,force);
      return;
    }
    if(!face?.kind&&normal.y===1&&Math.abs(y-floorY(x,z))<.06)y=tread(x,z);
    at.set(x,y,z);dir.set(dx,dy,dz).normalize();
    const dark=afterDark.value,light=dark?1:face?.prop?.illumination??daylight();
    if(attached){
      if(attached.size>.009){
        const slot=holesAt++%maxMarks;
        attached.light=light;mobile.set(slot,attached);
        swingMark(attached,slot);
      }
    }else if(face?.prop){
      equipmentHits.stamp(face.prop,type,light,face.offset);
      equipmentHits.rupture(face.prop,light);
    }else if(stone||wood||metal){
      // Cut rectangular decals only on cardinal faces. A mark on an
      // inclined return must never be projected onto an adjacent wall.
      const marked=(!atSea()||z<31)&&Math.max(Math.abs(normal.x),Math.abs(normal.y),Math.abs(normal.z))>.999999&&stamp(type,light);
      // The gameplay floor and ceiling tests can extend outside the shell.
      if(!marked&&normal.y&&(y===3.58||y===0))return;
    }
    at.addScaledVector(normal,.009);
    const incidence=-normal.dot(dir);
    dir.addScaledVector(normal,incidence);
    u.crossVectors(normal,Math.abs(normal.y)>.8?X:Y).normalize();
    v.crossVectors(normal,u);
    // A fast cone of powder separates from a softer, rising tail. The
    // weather pass also lifts settled dust from the floor below the hit.
    const ink=metal?0x999fa0:wood?0xd6b28b:type==='rubber'?0x403d38:type==='paper'?0xe1d9c9:0xc6beae;
    for(let j=0;j<(stone?4:wood?3:2);j++){
      const tail=j===0;
      spray(tail?.6:1.4+rnd()*1.8,tail?.21:.62+rnd()*1.34,tail?.4:2.2);
      const b=puff(at.x,at.y,at.z,spin.x,spin.y+.27,spin.z,.056,
        (stone?.38:wood?.29:.14)*(tail?1.19:.59+rnd()*.36),
        tail?.73+rnd()*.26:.23+rnd()*.26,ink,tail?.56:.74);
      b.tile=2;
      if(!dark)b.color.multiplyScalar(.18+.64*light);
    }
    if(stone||wood||type==='paper')for(let j=0;j<6;j++){
      const q=chips[chipsAt++%chips.length];
      spray(.53+(.58+1.7*incidence)*rnd(),.68+2.19*rnd(),1.35+rnd()*2.47);
      q.p.copy(at);q.v.copy(spin);q.v.y+=.34;
      q.age=0;q.life=.49+rnd()*.4;q.size=(wood?.032:.02)*(.48+.84*rnd());
      q.spin=rnd()*tau;q.drift=signed()*24;q.wood=wood;q.drop=false;
      q.color.setHex(wood?(j%2?0x9c5e34:0xf8cf96):(j%2?0x786953:0xefe4cc));
      if(type==='paper'){
        q.size*=1.23;q.v.multiplyScalar(.61);q.color.setHex(j%2?0x9c856d:0xe9e3d4);
      }
      if(!dark)q.color.multiplyScalar(light+.24);
    }
    if(metal){
      for(let j=0;j<10;j++){
        spray(.34+(1.12+2.84*incidence)*rnd(),.95+rnd()*4.32,3+rnd()*4.5);
        ray(at.x,at.y,at.z,spin.x,spin.y,spin.z,.082+rnd()*.13,
          .012+rnd()*.005,.039+rnd()*.075,j%3?0xffad52:0xffdf99);
      }
    }
  }
  function billboard(b,size,aspect){
    const x=Math.cos(b.spin)*size,y=Math.sin(b.spin)*size;
    u.copy(right).multiplyScalar(x).addScaledVector(up,y);
    v.copy(up).multiplyScalar(x).addScaledVector(right,-y).multiplyScalar(aspect);
  }
  // A chip travels a few metres. Look up only the solids in its current
  // two-metre cell instead of retesting the whole storey each frame.
  const cells=plans.map(({boxes})=>{
    const grid=new Map();
    for(const b of boxes)for(let x=Math.floor(b.l/2);x<=Math.floor(b.r/2);x++)
      for(let z=Math.floor(b.f/2);z<=Math.floor(b.b/2);z++){
        const key=x+64*z;
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(b);
      }
    return grid;
  });
  function tumble(b,dt){
    const {p,v}=b,{x,y,z}=p;
    if(b.drop){
      // Stop at the actual face, just like a projectile. A spray cannot
      // follow a target round a corner or bounce like a piece of plaster.
      if(plan.shot(x,y,z,v.x,v.y,v.z,dt,true)<dt){b.life=0;return}
      p.addScaledVector(v,dt);v.y-=dt*9.81;
      b.age+=dt;return;
    }
    p.addScaledVector(v,dt);v.y-=dt*9.81;
    let floor=atSea()&&p.z>40?-4.15:tread(p.x,p.z);
    const near=theatre!==DISTRICT?null:cells[level].get(Math.floor(p.x/2)+64*Math.floor(p.z/2));
    if(near)for(let i=0;i<near.length;i++){
      const box=near[i];
      if(p.x<box.l||p.x>box.r||p.z<box.f||p.z>box.b||p.y<box.y||p.y>box.h)continue;
      if(y>=box.h){floor=Math.max(floor,box.h);continue}
      if(x<=box.l){p.x=box.l-.002;v.x*=-.34}
      else if(x>=box.r){p.x=box.r+.002;v.x*=-.34}
      else if(z<=box.f){p.z=box.f-.002;v.z*=-.34}
      else if(z>=box.b){p.z=box.b+.002;v.z*=-.34}
      else if(y<=box.y){p.y=box.y-.002;v.y*=-.25}
    }
    if(v.y<0&&p.y<floor+.004){
      p.y=floor+.004;v.multiplyScalar(.49);v.y*=-.54;b.drift*=-.5;
    }
    b.age+=dt;b.spin+=dt*b.drift;
  }
  function step(dt){
    if(mobile.size)mobile.forEach(swingMark);
    equipmentHits.step(dt);
    right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
    // Chips follow wisps in the dust batch, rays follow muzzle flashes.
    const flashes=firearms(dt),powder=stepWisps(dt);
    stepChips(dt,powder);
    stepRays(dt,flashes);
  }
  function stepWisps(dt){
    const drag=Math.exp(-dt*7);
    let n=0;
    for(let i=0;i<wisps.length;i++){
      const b=wisps[i];
      if(b.life<=b.age)continue;
      const t=b.age/b.life;
      const travel=b.tile?(1-drag)/7:dt;
      if(b.gas&&plan.trace(b.p.x,b.p.y,b.p.z,b.v.x,b.v.y,b.v.z,travel)<travel){b.life=0;continue}
      b.p.addScaledVector(b.v,travel);b.v.multiplyScalar(drag);b.v.y+=dt*1.56;
      b.spin+=dt*b.drift;b.age+=dt;
      // Keep a point-blank strike from filling the lens with smoke quads.
      const fade=b.tile?clamp((b.p.distanceToSquared(camera.position)-.036)*8,0,1):1;
      if(!fade)continue;
      if(b.gas){
        // Depth handles distant walls. Check nearby faces where a
        // widening billboard could reach through thin cover.
        spin.subVectors(camera.position,b.p);
        const limit=Math.min(1,(b.size+b.spread)*1.2/spin.length());
        if(plan.trace(b.p.x,b.p.y,b.p.z,spin.x,spin.y,spin.z,limit)<limit)continue;
      }
      billboard(b,b.size+b.spread*Math.sqrt(t),1.17);
      dust.quad(n++,b.p,u,v,b.color,fade*b.alpha*(1-t)*(1-.53*t),b.tile);
    }
    return n;
  }
  function stepChips(dt,n){
    for(let i=0;i<chips.length;i++){
      const b=chips[i];
      if(b.life<=b.age)continue;
      tumble(b,dt);
      if(!b.life||b.p.distanceToSquared(camera.position)<.022)continue;
      if(b.drop){
        u.copy(right).multiplyScalar(b.size);
        v.copy(up).multiplyScalar(b.size).addScaledVector(b.v,.0037);
      }else billboard(b,b.size,(b.wood?.18:.59)*(1+.58*Math.sin(b.spin*1.6)));
      dust.quad(n++,b.p,u,v,b.color,Math.max(0,Math.min(1,(b.life-b.age)*7)),1);
    }
    dust.upload(n);
  }
  function stepRays(dt,n){
    for(let i=0;i<rays.length;i++){
      const s=rays[i];
      if(s.life<=s.age)continue;
      const t=s.age/s.life;
      const h=Math.min(dt,s.life-s.age);
      s.p.addScaledVector(s.v,h);
      s.v.y-=h*13;
      v.copy(s.v).normalize().multiplyScalar(s.length*(1-.61*t));
      spin.subVectors(camera.position,s.p);
      if(spin.lengthSq()<.022){s.life=0;continue}
      u.crossVectors(spin,v).normalize().multiplyScalar(s.size*Math.min(3,.65+spin.length()*.104));
      if(n<rays.length)streaks.quad(n++,s.p,u,v,s.color,(afterDark.value?.91:1.85)*(1-t));
      s.age+=dt;
    }
    streaks.upload(n);
  }
  const initialSeed=rng.seed;
  function clear(){
    room.value=radiance[level].room;
    span.value=theatre!==DISTRICT||level===4?0:level?28.2:32.1;
    rng.seed=initialSeed;
    for(const group of [wisps,chips,rays])for(const b of group)b.life=0;
    mobile.clear();equipmentHits.clear();
    holesAt=wispsAt=chipsAt=raysAt=0;
    for(const action of bolts){
      action.age=Infinity;action.pending=action.lit=action.tip.visible=false;action.round=null;
    }
    dust.upload(0);streaks.upload(0);marks.upload(0);
  }
  shotFX={register,receivers,step,equipmentHits,hit,puddle,trail,muzzle,light,vent,disperse,clear,surface};
}
function resetEffects(){shotFX.clear()}
function effects(dt){shotFX.step(dt)}
function tracer(a,round){shotFX.trail(a,round)}
function impact(x,y,z,flesh=false,mark=true,dirX=0,dirY=0,dirZ=0,face,force=0){
  shotFX.hit(x,y,z,flesh,mark,dirX,dirY,dirZ,face,force);
}
