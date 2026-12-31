// The weapon camera draws the gun in millimetres. Once brass leaves the
// action it has to stay in the room, even when the player spins or leans.
function createEjected(scene,view,mount){
  const T=THREE,Q=T.Quaternion,V=T.Vector3,scale=new V(1,1,1);
  const axis=new V(),turn=new Q(),matrix=new T.Matrix4(),offset=new V(),local=new V();
  const upright=new V(0,1,0),X=new V(1,0,0),Z=new V(0,0,1),inverse=new Q();
  let seed=538197;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const metal=new T.MeshPhongMaterial({vertexColors:true,specular:0x846e4b,shininess:43});
  const steel=new T.MeshPhongMaterial({vertexColors:true,specular:0x44474a,shininess:27});
  // The carried-material hook runs after the room has supplied irradiance.
  // A narrow sky reflection follows the tumbling case. Close flashes light
  // the curved wall for their actual duration, even on a night deployment.
  metal.defines={CASE_METAL:1};
  metal.figureLight=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 reflected=reflect(-geometryViewDir,geometryNormal);
      float sky=max(0.,inverseTransformDirection(reflected,viewMatrix).y);
      vec3 foil=vec3(1.,.79,.48)*smoothstep(.018,.13,diffuseColor.g);
      reflectedLight.indirectSpecular+=foil*irradiance*(.009+.135*pow(sky,5.));
      if(burstLight.w>.001){
        vec3 source=burstLight.xyz-geometryPosition;
        float facing=max(0.,dot(normalize(source),reflected));
        reflectedLight.directSpecular+=foil*vec3(1.,.71,.37)*burstLight.w*
          (.024+.16*pow(sky,7.)+.065*pow(facing,3.)+.58*pow(facing,15.))/(.46+dot(source,source));
      }
    `);
  };
  // Each shell has an annular rim, dark extraction groove, primer, worn
  // shoulder and hollow mouth. The long axis points down the bore (-Z).
  function shell(type){
    const rifle=type===0,hull=type===2;
    const hot=0x9d7e41,scuff=0xc6ac70,dark=0x604427,inside=0x241910;
    const end=rifle?21:9;
    // The hull has fired. Dimple the primer and turn the red lip back
    // into the dark, open tube, well past the folds of the spent crimp.
    const profile=hull?[[0,30.4,inside],[.76,31,0x8f806b],[2.68,31,0xb5a68f],[2.94,30.8,dark],
      [3.27,31,scuff],[10.1,31,hot],[10.6,30.6,scuff],[10.6,29.4,hot],[9.5,28.7,dark],
      [9.54,28,hot],[9.54,17,scuff],[9.3,16.7,dark],[9.3,16.5,0xae2116],[9.3,-24,0xbc2317],
      [9.41,-29,0x962015],[9.4,-31,0xd13d20],[8.58,-31,0x891d12],[8.55,-26,0x42150e],
      [8.55,12,inside],[0,12,inside]]:
      [[0,end-.36,inside],[.48,end-.16,dark],[.79,end,0x91826c],[1.9,end,0xab9775],[2.12,end-.14,inside],
       [2.38,end,hot],[4.5,end,hot],[4.8,end-.3,scuff],[4.8,end-1.3,hot],
       [3.9,end-1.55,dark],[3.9,end-3,dark],[4.75,end-3.9,scuff],[4.74,end-4.6,hot],
       ...(rifle?[[4.54,-9,hot],[4.5,-13,0xa28a55],[4.48,-13.6,scuff],[3.1,-16.9,0x715438],
        [3.06,-21.7,0x665343],[2.98,-22,scuff],[2.64,-22,dark],[2.58,-15,inside],[0,-14.5,inside]]:
        [[4.57,-9.2,hot],[4.47,-9.5,scuff],[4.05,-9.5,dark],[4,-4,inside],[0,-4,inside]])];
    const sides=hull?16:rifle?14:10;
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r*.001,-z*.001)),sides);
    g.rotateX(-Math.PI/2);
    const colors=[],c=new T.Color();
    for(let i=0;i<=sides;i++)for(const p of profile){
      const phi=i*2*Math.PI/sides;
      const rib=hull&&p[1]<16.7&&i%2?.19:0;
      // Leave eight shallow folds on both edges of the opened lip.
      if(rib&&p[1]===-31)g.attributes.position.setZ(colors.length/3,-.0296);
      c.setHex(p[2]).multiplyScalar(1+.12*Math.cos(phi)+.05*Math.sin(5*phi+p[1]*.24)-rib);
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return g;
  }
  const body=()=>({p:new V(),v:new V(),q:new Q(),omega:new V(),rest:new Q(),extent:new V(),t:0,bounces:0,quiet:false});
  const pools=[36,18,8].map((n,i)=>{
    const mesh=new T.InstancedMesh(shell(i),metal,n);
    mesh.name=['Spent rifle cases','Spent pistol cases','Spent shells'][i];
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;mesh.visible=false;
    scene.add(mesh);
    const entries=Array.from({length:n},()=>({...body(),hull:i===2}));
    if(i===0)for(const a of entries){a.impulse=new V();a.tumble=new V()}
    return {mesh,entries,next:0,dirty:false,half:[.022,.0095,.031][i],radius:i===2?.0106:.0048};
  });
  // The rifles share a bottleneck profile. Scale the individual
  // instance and its contact shape together, even in a mixed pile of brass.
  const largeCase=new V(1.24,1.24,1.19);
  // By sidearm: 9 mm, .50, .45, 9 mm again and the long .357.
  const pistolCases=[scale,new V(1.39,1.39,1.71),new V(1.22,1.22,1.2),scale,new V(1.04,1.04,1.74)];
  const jackalCase=new V(1.18,1.18,39/43),breakerHull=new V(1.04,1.04,70/62);
  const magazines=[],racks=new Map();
  // The world shadow map is much coarser than a case. Batch a soft
  // contact under each landing and clip it to the actual supporting face.
  const footprints=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  const shadow=new T.Mesh(footprints,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 foot,edges,reach;
      varying vec4 clip;
      varying vec3 fade;
      void main(){
        vec2 p=foot.xz+reach.xy*position.x*reach.z+vec2(reach.y,-reach.x)*position.y*reach.w;
        clip=vec4(p-edges.xy,edges.zw-p);
        fade=vec3(position.xy,foot.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,foot.y,p.y,1.);
      }`,
    fragmentShader:`
      varying vec4 clip;
      varying vec3 fade;
      void main(){
        if(any(lessThan(clip,vec4(0.))))discard;
        vec2 d=fade.xy*fade.xy;
        gl_FragColor=vec4(0.,0.,0.,fade.z*(1.-smoothstep(.05,1.,dot(d,d))));
      }`
  }));
  shadow.name='Loose equipment contact';shadow.frustumCulled=shadow.visible=false;scene.add(shadow);
  function groundContact(a){
    const {p,q,ledge,floor}=a,gap=p.y-a.extent.y-floor;
    if(!a.t||gap>.035)return;
    const i=footprints.instanceCount++,{foot,edges,reach}=footprints.attributes;
    axis.copy(a.long||Z).applyQuaternion(q);axis.y=0;
    const length=axis.length(),blur=.54*Math.max(0,gap);
    axis.divideScalar(length||1);
    const width=a.size?a.size.z:a.radius*1.72;
    const depth=Math.max(width,length*(a.size?a.size.y:a.half)*1.22);
    foot.setXYZW(i,p.x,floor+.00035,p.z,.81*(1-gap/.035));
    reach.setXYZW(i,axis.x,axis.z,depth+blur,width+blur);
    if(ledge)edges.setXYZW(i,ledge.l,ledge.f,ledge.r,ledge.b);
    else edges.setXYZW(i,-100,-100,100,100);
  }
  function shadows(){
    footprints.instanceCount=0;
    for(const {mesh,entries} of pools)for(let i=0;i<mesh.count;i++)groundContact(entries[i]);
    for(const a of magazines)if(a.model.visible)groundContact(a);
    shadow.visible=footprints.instanceCount>0;
    if(shadow.visible)for(const k of ['foot','edges','reach'])footprints.attributes[k].needsUpdate=true;
  }
  // Debris can land on the projecting desk edge, keyboard, shelves and
  // individual stair treads that are not part of player collision.
  const storeys=new Map(),noBoxes=[];
  const nearby=p=>cells.get(Math.floor(p.x/2)+64*Math.floor(p.z/2))||noBoxes;
  let cells;
  function contacts(){
    if(storeys.has(plan))return storeys.get(plan);
    const grid=new Map(),group=scene.getObjectByName('Storey '+(level+1));
    const fragile=theatre!==DISTRICT?null:group.userData.fragile;
    const stairs=map.floors[level].rayOnly.map(({x,y,z,w,h,d})=>
      ({l:x-w/2,r:x+w/2,f:z-d/2,b:z+d/2,y,h:y+h}));
    const boxes=plan.boxes.concat(fragile?.shelves||noBoxes,stairs);
    // Measure the turned pieces once, from the intact index ranges. A
    // bottle's cap can support a case but is narrower than its shoulders.
    for(const item of fragile?.items||noBoxes){
      if(!item.ranges)continue;
      const {p,h}=item,top=p.y+h/2;
      let rim=0,width=0;
      for(const {position,saved} of item.ranges)for(const i of saved){
        local.fromBufferAttribute(position,i);
        const r=Math.max(Math.abs(local.x-p.x),Math.abs(local.z-p.z));
        if(local.y>=top-.001)rim=Math.max(rim,r);
        width=Math.max(width,r);
      }
      const add=(r,height)=>boxes.push({l:p.x-r,r:p.x+r,f:p.z-r,b:p.z+r,y:p.y-h/2,h:height,item});
      add(rim,top);
      if(h>.1)add(width,p.y+h*.2);
    }
    // Pad for the longest magazine plus one substep of travel.
    for(const b of boxes){
      for(let x=Math.floor((b.l-.2)/2);x<=Math.floor((b.r+.2)/2);x++)
        for(let z=Math.floor((b.f-.2)/2);z<=Math.floor((b.b+.2)/2);z++){
          const key=x+64*z;
          if(!grid.has(key))grid.set(key,[]);
          grid.get(key).push(b);
        }
    }
    storeys.set(plan,grid);return grid;
  }

  function clear(){
    cells=contacts();
    if(!footprints.attributes.foot){
      const n=pools.reduce((sum,p)=>sum+p.entries.length,magazines.length);
      for(const k of ['foot','edges','reach'])
        footprints.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(4*n),4).setUsage(T.DynamicDrawUsage));
    }
    footprints.instanceCount=0;shadow.visible=false;
    for(const pool of pools){
      pool.next=pool.mesh.count=0;pool.dirty=pool.mesh.visible=false;
    }
    for(const a of magazines)a.model.visible=false;
    for(const rack of racks.values())rack.next=0;
    seed=538197;
  }
  function use(kind,large,primary){
    if(kind===0&&(primary===4||primary===6))kind=2;
    const pool=pools[kind];
    let size=scale;
    if(kind===2)size=primary===4||primary===6?breakerHull:scale;
    else if(kind===1)size=pistolCases[+large]||scale;
    else size=primary===3?jackalCase:large?largeCase:scale;
    const i=pool.next++%pool.entries.length,a=pool.entries[i];
    a.bounces=a.t=0;a.quiet=a.settling=a.deflect=false;
    a.scale=size;a.radius=pool.radius*size.x;a.half=pool.half*size.z;
    pool.mesh.count=Math.max(pool.mesh.count,i+1);
    pool.mesh.visible=pool.dirty=true;return a;
  }
  function fromHand(a,part,point){
    part.updateWorldMatrix(true,false);
    a.p.copy(point).applyMatrix4(part.matrixWorld).sub(mount.position);
    inverse.copy(mount.quaternion).invert();
    a.p.applyQuaternion(inverse);
    // Carry the same projected point across the two lens focal lengths.
    a.p.z*=view.projectionMatrix.elements[5]/mount.projectionMatrix.elements[5];
    a.p.applyQuaternion(view.quaternion);
    const f=plan.trace(view.position.x,view.position.y,view.position.z,a.p.x,a.p.y,a.p.z,1);
    if(f<1)a.p.multiplyScalar(Math.max(0,f-.08));
    a.p.add(view.position);
    part.getWorldQuaternion(a.q);
    a.q.premultiply(inverse).premultiply(view.quaternion);
  }
  // Smoke and brass use one handoff into the world, so looking away
  // immediately after a shot leaves both behind at the correct location.
  const outlet={p:new V(),q:new Q()};
  function gas(part,point,short){
    fromHand(outlet,part,point);
    shotFX.disperse(outlet.p,outlet.q,short,false);
  }
  // These receivers throw straight off the ejector. The longer plastic
  // tube clears the port more slowly and shows its mouth as it turns.
  function fieldThrow(a){
    const hull=a.hull;
    a.v.set((hull?2.19:3.84)+.51*rng(),(hull?1.19:1.71)+.46*rng(),.24+.47*rng()).applyQuaternion(a.q);
    a.omega.set(-12-9*rng(),-51-13*rng(),10-25*rng()).applyQuaternion(a.q);
    if(hull)a.omega.multiplyScalar(.64);
    a.q.multiply(turn.setFromAxisAngle(upright,hull?-.24:-.39));
  }
  function eject(part,point,kind,age,large=false,primary=0){
    const short=kind===1,a=use(kind,large,primary);
    fromHand(a,part,point);
    shotFX.disperse(a.p,a.q,short,true);
    if(a.hull||!short&&primary===3)fieldThrow(a);
    else if(short){
      a.v.set(2.75+.69*rng(),1.35+.42*rng(),1.05+.45*rng()).applyQuaternion(a.q);
      a.omega.set(24+rng()*12,-29-rng()*19,(rng()-.5)*26).applyQuaternion(a.q);
      if(large===1){
        a.v.multiplyScalar(.91);a.omega.multiplyScalar(.72);
      }
      a.q.multiply(turn.setFromAxisAngle(upright,-.56));
    }else{
      // The rim trails the mouth past the rear lip of the opening. At
      // 5 ms it meets the bevel at (16, 4, -99) mm in receiver space.
      // Resolve that impulse even if the entire stroke falls in one draw.
      a.v.set(2.76,.12,2.77).applyQuaternion(a.q);
      a.omega.set(-14,-47,-5).applyQuaternion(a.q);
      a.deflect=true;
      a.impulse.set(1+.45*rng(),1.31+.42*rng(),-3.17-.55*rng()).applyQuaternion(a.q);
      a.tumble.set(-12-8*rng(),-52-12*rng(),-15-9*rng()).applyQuaternion(a.q);
      a.q.multiply(turn.setFromAxisAngle(upright,-.35));
    }
    inherit(a,delta.set(player.vx,player.vy,player.vz),age);
    release(a,view.position,age);
  }
  // Six at once, straight out of the chambers and down past the wrist.
  function spill(part,points,caliber){
    for(const point of points){
      const a=use(1,caliber);
      fromHand(a,part,point);
      a.v.set((rng()-.5)*.5,(rng()-.5)*.4,1.15+.7*rng()).applyQuaternion(a.q);
      a.omega.set((rng()-.5)*16,(rng()-.5)*13,(rng()-.5)*9).applyQuaternion(a.q);
      inherit(a,delta.set(player.vx,player.vy,player.vz),0);
      release(a,view.position,0);
    }
  }
  function inherit(a,velocity,age){
    // The port already moved with the shooter this frame. Back out just
    // that translation before advancing the free case through the residual.
    if(coast.flying()&&!velocity.lengthSq())velocity.set(player.x-player.previousX,player.y-player.previousY,player.z-player.previousZ).divideScalar(STEP);
    a.v.add(velocity);
    if(age>0&&velocity.lengthSq()&&plan.trace(a.p.x,a.p.y,a.p.z,-velocity.x,-velocity.y,-velocity.z,age)===age)
      a.p.addScaledVector(velocity,-age);
  }
  // Receiver coordinates are in the local frame of each carried mesh,
  // measured from its butt. The last entry is the squad's carbine.
  const ports=[[.02,.017,-.355],[.023,.017,-.335],[.021,.009,-.36],
    [.025,-.005,-.36],[.0164,.003,-.414]];
  function carried(gun,shooter,age){
    const type=shooter.kind==='ally'?4:atSea()?0:shooter.variant;
    const pump=type===2,short=gun.userData.firearm?.short??(type===1);
    if(!shooter.model.root.visible||!shooter.active||dist(shooter,player)>13)return;
    gun.updateWorldMatrix(true,false);
    if(shooter.weapon&&secondarySpec(shooter).wheel)return;
    const root=shooter.model.root.position;
    offset.fromArray(gun.userData.firearm?.port??ports[type]).applyMatrix4(gun.matrixWorld);
    if(plan.trace(root.x,offset.y,root.z,offset.x-root.x,0,offset.z-root.z,1)<1)return;
    const primary=shooter.weapon?0:shooter.primary;
    const a=use(pump?2:short?1:0,shooter.weapon?shooter.secondary||0:primary===2||primary===7,primary);
    a.p.copy(offset);gun.getWorldQuaternion(a.q);
    shotFX.vent(a.p,a.q);
    if(!pump&&!short&&(primary===3||primary===4||primary===6))fieldThrow(a);
    else{
      const speed=pump?1.62:short?2.65:3.25;
      a.v.set(speed+.45*rng(),(pump?.56:1.18)+.54*rng(),(pump?.69:.12)+rng()*.46).applyQuaternion(a.q);
      a.omega.set(12+rng()*15,-21-rng()*27,19*rng()-11).applyQuaternion(a.q);
      a.q.multiply(turn.setFromAxisAngle(upright,-.25-.32*rng()));
    }
    delta.set(shooter.x-shooter.previousX,shooter.y-shooter.previousY,shooter.z-shooter.previousZ);
    if(delta.lengthSq()<((coast.flying()?19:5)*STEP)**2)inherit(a,delta.divideScalar(STEP),age);
    release(a,root,age);
  }
  // Pre-build the world props so a missed reload doesn't compile a weapon
  // shader in the middle of a firefight. Keep the source geometry, dimensions
  // and follower. Omit the tiny transparent text once the operator lets go.
  function prepare(part,center,half,radius=.013){
    const rack={next:0,slots:[]};
    const long=part.userData.axis?part.userData.axis.clone().negate().normalize():upright;
    racks.set(part,rack);
    for(let i=0;i<4;i++){
      const model=part.clone(),remove=[],visibility=[];
      model.name='Dropped magazine';
      model.traverse(m=>{
        if(m.isMesh){
          if(m.material.transparent)remove.push(m);
          else{m.receiveShadow=true;m.material=steel}
        }
      });
      for(const m of remove)m.removeFromParent();
      for(const child of part.children){
        if(!child.name)continue;
        const other=model.getObjectByName(child.name);
        if(other)visibility.push([child,other]);
      }
      // Measure the long and deep edges in the magazine frame, including
      // the curved floor plate. The pistol well has a raked insertion axis.
      if(!i){
        model.position.setScalar(0);model.quaternion.setFromUnitVectors(long,upright);
        const bounds=new T.Box3().setFromObject(model,true);
        bounds.translate(local.copy(center).applyQuaternion(model.quaternion).negate());
        const {min,max}=bounds;
        rack.size=new V(radius,Math.max(half,-.001*min.y,.001*max.y),.001*Math.max(-min.z,max.z));
      }
      model.visible=false;scene.add(model);model.scale.setScalar(.001);
      const item={...body(),model,visibility,center:center.clone().multiplyScalar(-.001),long,size:rack.size};
      rack.slots.push(item);magazines.push(item);
    }
  }
  function lose(part,center,toss,spin){
    const rack=racks.get(part),a=rack.slots[rack.next++%rack.slots.length];
    for(const [source,target] of a.visibility)target.visible=source.visible;
    a.t=a.bounces=0;a.quiet=a.settling=false;a.model.visible=true;
    // This is the hand pose at the end of the draw. Advancing another
    // frame here would visibly jump the magazine away from the palm.
    fromHand(a,part,center);
    release(a,view.position,0);
    a.inWell=!!part.userData.axis&&player.empty&&player.loading<.73*secondarySpec(player).timing;
    if(a.inWell)a.v.copy(a.long).applyQuaternion(a.q).multiplyScalar(-1.42);
    else a.v.set(...toss||[-.35,.105,-.53]).applyQuaternion(view.quaternion);
    a.v.x+=player.vx;a.v.z+=player.vz;a.v.y+=player.vy;
    a.omega.set(...spin||[4,5,-3]).applyQuaternion(view.quaternion);
  }
  function collide(a,n,mag,surface=0){
    const speed=surface-n.dot(a.v);
    if(speed<=0)return;
    // Tiny corrections in a tight gap must not damp the fall every tick.
    if(speed<.01){a.v.addScaledVector(n,speed);return}
    const bounce=mag?.18:a.hull?.24:.34;
    a.v.addScaledVector(n,speed-surface).multiplyScalar(mag?.56:.72).addScaledVector(n,surface+bounce*speed);
    a.omega.multiplyScalar(.59);
    if(speed>.7&&a.bounces<3){
      const d=dist(a.p,player),gain=Math.min(1,.23*speed)/(1+.55*d);
      if(mag)play('foley',.51*gain,.83+.28*rng(),.38,.24,stereo(a.p));
      else if(a.hull)play('hull',.42*gain,.88+.25*rng(),0,undefined,stereo(a.p));
      else play('brass',.26*gain,1+.38*rng(),0,undefined,stereo(a.p));
    }
    a.bounces++;
  }
  const wallN=new V(),delta=new V(),before=new V(),extent=new V();
  // Project the same spinning shape onto walls and angled door faces.
  function support(a,n){
    const length=Math.abs(axis.dot(n));
    if(a.size)return Math.abs(local.dot(n))*a.size.x+length*a.size.y+Math.abs(delta.dot(n))*a.size.z;
    return length*a.half+a.radius*Math.sqrt(Math.max(0,1-length*length));
  }
  function measure(a,mag){
    axis.copy(mag?a.long:Z).applyQuaternion(a.q);
    if(mag){
      local.copy(X).applyQuaternion(a.q);
      delta.crossVectors(local,axis);
    }
    extent.set(support(a,X),support(a,upright),support(a,Z));
  }
  function release(a,eye,age){
    a.arrival=age;
    measure(a,!!a.model);a.extent.copy(extent);
    // The centre can clear a close wall while the rim or the magazine
    // base still straddles it. Retreat along the original projection ray.
    const {p}=a;
    delta.subVectors(p,eye);
    let reach=1;
    for(const b of nearby(p)){
      if(b.item?.broken)continue;
      if(p.x<=b.l-extent.x||p.x>=b.r+extent.x||p.z<=b.f-extent.z||p.z>=b.b+extent.z||
          p.y<=b.y-extent.y||p.y>=b.h+extent.y)continue;
      const entry=Math.max(
        ((delta.x>0?b.l-extent.x:b.r+extent.x)-eye.x)/(delta.x||-1e-9),
        ((delta.y>0?b.y-extent.y:b.h+extent.y)-eye.y)/(delta.y||-1e-9),
        ((delta.z>0?b.f-extent.z:b.b+extent.z)-eye.z)/(delta.z||-1e-9));
      if(entry>0)reach=Math.min(reach,entry);
    }
    if(reach<1)p.copy(eye).addScaledVector(delta,reach);
  }
  function settle(a,mag){
    // Roll onto the nearest broad face over several frames. Keep tracking
    // contact as the centre descends, instead of snapping the rotation.
    local.copy(mag?X:Z).applyQuaternion(a.q);
    if(mag){
      if(local.y<0)local.negate();
      delta.copy(upright);
    }else{
      delta.copy(local);delta.y=0;
      if(delta.lengthSq()<.0001)delta.copy(X);
    }
    a.rest.copy(a.q).premultiply(turn.setFromUnitVectors(local,delta.normalize()));
    a.settling=true;a.v.y=0;a.omega.setScalar(0);
  }
  // Several hinge steps can pass between draws. Interpolate the face
  // normal across those steps so a fast leaf can't sweep through a case.
  const faces=[];
  function panels(a,mag,start,end){
    const {p}=a;
    if(p.y+extent.y<=.027||p.y-extent.y>=2.447)return;
    for(const d of wardDoors.leaves){
      const x=p.x-d.x,z=p.z-d.z;
      if(x*x+z*z>(d.w+.15)**2)continue;
      const last=faces[d.slot]||d,rx=last.fx-d.fx,rz=last.fz-d.fz;
      const side=(before.x-d.x)*(d.fx+rx*start)+(before.z-d.z)*(d.fz+rz*start)>=0?1:-1;
      wallN.set(d.fx+rx*end,0,d.fz+rz*end).normalize();
      const fx=wallN.x,fz=wallN.z,depth=x*fx+z*fz;
      let reach=support(a,wallN)+.026;
      if(side*depth>=reach)continue;
      const u=(x*fz-z*fx)*d.side,width=support(a,wallN.set(fz,0,-fx));
      if(u< -width||u>d.w+width)continue;
      // Match the rounded opening in doors.js. Only the frame remains
      // after a round takes out the glass.
      const du=Math.max(0,Math.abs(u/d.w-.54)+width/d.w-.154);
      const dy=Math.max(0,Math.abs(p.y-1.567)+extent.y-.237);
      if(du*du+dy*dy<.039*.039){
        reach-=.026;
        if(d.pane.broken||side*depth>=reach)continue;
      }
      wallN.set(side*fx,0,side*fz);
      p.addScaledVector(wallN,reach-side*depth);
      collide(a,wallN,mag,side*u*d.omega);
    }
  }
  function step(a,h,mag,start,end){
    const {p,v,q,omega}=a;
    a.t+=h;before.copy(p);
    if(a.settling){
      q.rotateTowards(a.rest,(mag?10:24)*h);
      v.multiplyScalar(Math.exp(-h*(mag?30:18)));
    }else if(!a.inWell||a.t>.065){
      const spin=omega.length();
      if(spin>.02)q.premultiply(turn.setFromAxisAngle(axis.copy(omega).divideScalar(spin),spin*h));
    }
    measure(a,mag);
    p.addScaledVector(v,h);p.y-=4.905*h*h;v.y-=9.81*h;
    panels(a,mag,start,end);
    const well=wellAt(p.x,p.z);
    let floor=atSea()&&p.z>41?-4.15:well&&well.from!==level?-3.82:0,ledge;
    for(const b of nearby(p)){
      if(b.item?.broken)continue;
      if(p.x<b.l-extent.x||p.x>b.r+extent.x||p.z<b.f-extent.z||p.z>b.b+extent.z)continue;
      // Test the previous support point, including when a fast drop
      // crosses a shelf thinner than one frame of travel.
      if(before.y-a.extent.y>=b.h-.0005||
          before.y>=b.h&&before.x>b.l&&before.x<b.r&&before.z>b.f&&before.z<b.b){
        if(b.h>floor||b.h===floor&&ledge&&p.x>=b.l&&p.x<=b.r&&p.z>=b.f&&p.z<=b.b){
          floor=b.h;ledge=b;
        }
        continue;
      }
      if(before.y+a.extent.y<=b.y+.0005){
        if(p.y+extent.y>b.y){p.y=b.y-extent.y;collide(a,wallN.set(0,-1,0),mag)}
        continue;
      }
      if(p.y-extent.y>=b.h||p.y+extent.y<=b.y)continue;
      // At a corner choose the face that was clear last step. Always
      // preferring X can wedge a spinning case in the fire-door jamb.
      const dx=Math.max(b.l-before.x,before.x-b.r),dz=Math.max(b.f-before.z,before.z-b.b);
      if(dx<0&&dz<0)continue;
      if(dz<0||dx>=0&&dx-a.extent.x>dz-a.extent.z){
        const sign=before.x<=b.l?-1:1;
        p.x=(sign<0?b.l:b.r)+sign*extent.x;wallN.set(sign,0,0);
      }else{
        const sign=before.z<=b.f?-1:1;
        p.z=(sign<0?b.f:b.b)+sign*extent.z;wallN.set(0,0,sign);
      }
      collide(a,wallN,mag);
    }
    if(a.settling&&before.y-floor>a.extent.y+.002)a.settling=false;
    a.extent.copy(extent);a.floor=floor;a.ledge=ledge;
    if(a.settling){
      p.y=floor+extent.y+.0004;v.y=0;
      a.quiet=q.angleTo(a.rest)<.0001&&v.lengthSq()<.0004;
    }else if(p.y<=floor+extent.y){
      p.y=floor+extent.y;collide(a,upright,mag);
      if(a.bounces>4||v.y<.225||a.t>2)settle(a,mag);
    }
    // Roll off the lip when the centre passes it. Limit the extra spin
    // if wedged across two lips, but never put a falling object to sleep.
    if(a.settling&&ledge&&a.t<3){
      delta.set(p.x-clamp(p.x,ledge.l,ledge.r),0,p.z-clamp(p.z,ledge.f,ledge.b));
      if(delta.lengthSq()>1e-8){
        delta.normalize();a.quiet=a.settling=false;
        v.addScaledVector(delta,(mag?.31:.19)-v.dot(delta));
        omega.crossVectors(upright,delta).multiplyScalar(mag?5:20);
      }
    }
  }
  function sleeping(a){
    if(a.quiet&&a.ledge?.item?.broken)a.quiet=a.settling=false;
    return a.quiet;
  }
  function advance(a,dt,mag=false){
    let left=Math.min(.1,a.arrival??dt);
    // A new release already uses the current hand and door poses.
    const duration=a.arrival==null?left:Infinity;
    a.arrival=null;
    while(left>1e-6&&!a.quiet){
      const h=Math.min(left,STEP,a.deflect ? .005-a.t : Infinity);
      step(a,h,mag,left/duration,(left-h)/duration);left-=h;
      if(a.deflect&&a.t>=.005-1e-8){
        if(!a.bounces){a.v.add(a.impulse);a.omega.copy(a.tumble)}
        a.deflect=false;
      }
    }
  }
  function update(dt){
    let moving=false;
    for(const pool of pools){
      const {mesh,entries}=pool;
      if(!mesh.visible)continue;
      for(let i=0;i<mesh.count;i++){
        const a=entries[i];
        if(sleeping(a))continue;
        moving=true;advance(a,dt);
        mesh.setMatrixAt(i,matrix.compose(a.p,a.q,a.scale||scale));pool.dirty=true;
      }
      if(pool.dirty){mesh.instanceMatrix.needsUpdate=true;pool.dirty=false}
    }
    for(const a of magazines)if(a.model.visible&&!sleeping(a)){
      moving=true;advance(a,dt,true);
      a.model.position.copy(offset.copy(a.center).applyQuaternion(a.q).add(a.p));
      a.model.quaternion.copy(a.q);
    }
    // A piece can wake after a long pause when its support shatters.
    for(const d of wardDoors.leaves){
      const face=faces[d.slot]??={};
      face.fx=d.fx;face.fz=d.fz;
    }
    if(moving)shadows();
  }
  return {eject,carried,gas,prepare,lose,spill,update,clear};
}
