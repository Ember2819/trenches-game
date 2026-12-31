// Arrows anybody can see. Every machine flies its own copy of each one along
// the path the host resolves the hit on, and leaves it where it ends up: in a
// plank, a bank of earth, or whoever was in the way.
const arrows=(()=>{
  const T=THREE,V=T.Vector3,Q=T.Quaternion,MAX=48,LONG=.746,OFF=0,FLY=1,STUCK=2,BODY=3,FALL=4;
  const all=Array.from({length:MAX},()=>({state:OFF,p:new V(),d:new V(),q:new Q(),spin:new V(),local:new T.Matrix4(),bone:null,body:null,source:null,
    speed:0,life:0,flown:0,power:0,age:0,shake:0,lives:0,near:false,moving:false}));
  const m=new T.Matrix4(),turn=new Q(),v=new V(),at=new V(),axis=new V(),one=new V(1,1,1),none=new T.Matrix4().makeScale(0,0,0),AHEAD=new V(0,0,-1);
  const face={kind:null,normal:new V()};
  let mesh,next=0,count=0;
  // Two metres away it is a few pixels wide, so it needs very little.
  function shape(){
    const p=[],n=[],c=[],index=[],tint=new T.Color();
    const tube=(a,b,r,R,hex,sides=6)=>{
      tint.setHex(hex);const base=p.length/3;
      for(let i=0;i<=sides;i++){const t=i/sides*2*Math.PI,x=Math.cos(t),y=Math.sin(t);for(const [z,w] of [[a,r],[b,R]]){p.push(x*w,y*w,z);n.push(x,y,0);c.push(tint.r,tint.g,tint.b)}}
      for(let i=0;i<sides;i++){const k=base+2*i;index.push(k,k+2,k+1,k+1,k+2,k+3)}
    };
    const fin=(t,rows,hex)=>{
      tint.setHex(hex);const x=Math.cos(t),y=Math.sin(t);
      for(const s of [1,-1]){
        const base=p.length/3;
        for(const [z,r,R] of rows)for(const w of [r,R]){p.push(x*w,y*w,z);n.push(-y*s,x*s,0);c.push(tint.r,tint.g,tint.b)}
        for(let i=0;i<rows.length-1;i++){const k=base+2*i;if(s>0)index.push(k,k+1,k+2,k+1,k+3,k+2);else index.push(k,k+2,k+1,k+1,k+2,k+3)}
      }
    };
    tube(-.008,-LONG+.04,.0036,.0036,0x25282c);tube(.006,-.012,.0032,.0037,0xd8452a);
    tube(-.108,-.12,.0039,.0039,0xb9ae96);tube(-LONG+.045,-LONG,.0042,.0004,0xa9aaa8);
    [Math.PI,Math.PI/3,-Math.PI/3].forEach((t,i)=>fin(t,[[-.024,.003,.0045],[-.034,.003,.0115],[-.05,.003,.0112],[-.075,.003,.004]],i?0x94968d:0xc45621));
    for(let i=0;i<3;i++)fin(Math.PI/2+i*2*Math.PI/3,[[-LONG+.046,.003,.004],[-LONG+.044,.003,.015],[-LONG+.004,.0008,.0016]],0xb6b7b4);
    const g=new T.BufferGeometry();g.setIndex(index);
    for(const [k,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(data,3));
    return g;
  }
  // The one on somebody's string is the same arrow.
  let form,paint;
  const single=()=>new T.Mesh(form??=shape(),paint??=new T.MeshPhongMaterial({vertexColors:true,specular:0x3a3d40,shininess:30}));
  function build(scene){
    single();mesh=new T.InstancedMesh(form,paint.clone(),MAX);
    mesh.name='Arrows';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.receiveShadow=true;
    for(let i=0;i<MAX;i++)mesh.setMatrixAt(i,none);
    mesh.count=0;mesh.visible=false;scene.add(mesh);
  }
  function clear(){for(const a of all){a.state=OFF;a.bone=a.body=a.source=null}next=count=0;if(mesh){mesh.count=0;mesh.visible=false}}
  function loose(source,x,y,z,dx,dy,dz,speed){
    const a=all[next++%MAX],s=1/Math.hypot(dx,dy,dz);
    a.state=FLY;a.source=source;a.p.set(x,y,z);a.d.set(dx*s,dy*s,dz*s);a.speed=speed;a.life=56;a.flown=0;a.power=BOW.pierce;a.near=false;
    a.door=a.bone=a.body=null;a.age=a.shake=0;a.moving=true;count=Math.max(count,(next-1)%MAX+1);
    mesh.count=count;mesh.visible=true;
    return a;
  }
  const facing=a=>{v.copy(a.d).normalize();a.q.setFromUnitVectors(AHEAD,v)};
  // How far in the point goes, and what it sounds like.
  const deep={earth:.15,wood:.055,stone:.04,water:.4,metal:0};
  function material(a,f){
    const {x,y,z}=a.p;
    if(f.kind==='sea')return 'water';
    if(!f.kind&&theatre===DISTRICT){
      const hit=wardDoors.strike(x,y,z,a.d.x,a.d.y,a.d.z,f.normal);
      if(hit){if(!hit.steel)a.door=hit.door;return hit.steel?'metal':'wood'}
    }
    if(isAshline()){
      const kind=ashImpact(x,y,z);
      return kind==='splash'?'water':kind==='splinter'?'wood':'earth';
    }
    if(f.kind==='timber')return 'wood';
    if(f.kind==='tile'||f.kind==='road'||f.kind==='street'||!f.kind&&y<.05)return 'floor';
    const s=shotFX.surface(x,y,z,a.d.x,a.d.y,a.d.z,f);
    return s==='metal'||s==='screen'?'metal':s==='wood'?'wood':'stone';
  }
  function land(a,f){
    const type=material(a,f),{x,y,z}=a.p,slant=f.normal.lengthSq()?Math.abs(v.copy(a.d).normalize().dot(f.normal)):1;
    if(type==='water'){
      splashdown(x,y,z);a.state=OFF;return;
    }
    facing(a);
    // Steel, tiles and anything met at a shallow angle turn the point away.
    if(type==='metal'||type==='floor'||slant<.2&&type!=='earth'){
      arrowThud('metal'===type?'metal':'stone',x,y,z);
      a.door=null;a.state=FALL;a.age=0;
      const n=f.normal.lengthSq()?f.normal:axis.set(0,1,0),into=a.d.dot(n);
      a.d.addScaledVector(n,-1.7*into).normalize().multiplyScalar(2.4+1.6*Math.random());a.d.y+=.8;
      a.p.addScaledVector(n,.03);
      a.spin.set(Math.random()*12-6,Math.random()*8-4,Math.random()*12-6);
      return;
    }
    arrowThud(type,x,y,z);
    if(type==='earth')puff(a,f);else if(!a.door)impact(x,y,z,false,false,a.d.x,a.d.y,a.d.z);
    v.copy(a.d).normalize();a.p.addScaledVector(v,deep[type]*(.75+.5*Math.random()));
    if(a.door){
      const d=a.door;
      a.hinge=new V(a.p.x-d.x,a.p.y,a.p.z-d.z);a.angle=d.a;
    }
    a.state=STUCK;a.age=0;a.shake=type==='earth'?.5:1;
    axis.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(v).normalize();a.spin.copy(axis);
  }
  function puff(a,f){fieldEffects?.strike(a.p.x,a.p.y,a.p.z,a.d.x*.3,a.d.y*.3,a.d.z*.3,f)}
  function splashdown(x,y,z){strikeAudio(x,y,z,false,false);if(isAshline())fieldEffects.strike(x,y,z,0,-1,0,{kind:null,normal:axis.set(0,1,0)})}
  function pass(a,stop){
    if(a.near||a.source===player||!player.hp)return;
    const b=player,ox=b.x+(b.peekX||0)-a.p.x,oz=b.z+(b.peekZ||0)-a.p.z;
    const t=(ox*a.d.x+oz*a.d.z)/(a.d.x**2+a.d.z**2||1);
    if(t<0||t>=stop)return;
    const px=a.d.x*t-ox,pz=a.d.z*t-oz,miss=px*px+pz*pz,y=a.p.y+a.d.y*t-b.y;
    if(miss<1.5&&y>-.3&&y<2.6){
      a.near=true;
      arrowWhiz(clamp((px*Math.cos(b.yaw)-pz*Math.sin(b.yaw))*2.6,-1,1),1-Math.sqrt(miss)*.66);
    }
  }
  // Only the host decides who was hit. A shaft travels at most 56 m,
  // and a second shot cannot leave before the first one has landed.
  function contact(source,victim,bone,x,y,z,dx,dy,dz){
    let a;
    for(let k=0;k<count;k++){
      const item=all[(next-1-k)%MAX];
      if(item.source===source){a=item;break}
    }
    if(!a)return;
    a.state=OFF;a.moving=true;
    if(!victim||victim===player)return;
    a.p.set(x,y,z);a.d.set(dx,dy,dz);
    const joint=victim.model.root.getObjectByName(bone);
    if(!joint)return;
    facing(a);v.copy(a.d).normalize();a.p.addScaledVector(v,.16+.12*Math.random());
    // Turned with the figure as it was last drawn.
    const root=victim.model.root,yaw=root.rotation.y-victim.yaw;
    at.set(a.p.x-victim.x,a.p.y-(victim.y||0),a.p.z-victim.z).applyAxisAngle(axis.set(0,1,0),yaw).add(root.position);
    turn.setFromAxisAngle(axis,yaw).multiply(a.q);
    tail(at,turn,at);
    a.local.compose(at,turn,one).premultiply(m.copy(joint.matrixWorld).invert());
    a.bone=joint;a.body=victim;a.lives=victim.lifeId||0;a.state=BODY;
  }
  // The place is told by the point, and the mesh hangs on the nock.
  const tail=(p,q,out)=>out.copy(p).add(axis.set(0,0,LONG).applyQuaternion(q));
  function step(dt){
    if(!count)return;
    for(let i=0;i<count;i++){
      const a=all[i];
      if(!a.state)continue;
      a.age+=dt;
      if(a.state===FLY){
        let left=Math.min(a.life,dt*a.speed);
        for(let leg=0;leg<6&&left>0&&a.state===FLY;leg++){
          let stop=plan.shot(a.p.x,a.p.y,a.p.z,a.d.x,a.d.y,a.d.z,left,false,face);
          pass(a,stop);
          a.p.addScaledVector(a.d,stop);a.life-=stop;a.flown+=stop;left-=stop;
          if(left<=1e-6)break;
          const way=plan.pierce(a.p.x,a.p.y,a.p.z,a.d.x,a.d.y,a.d.z,a.power);
          if(way){a.power-=way.cost;a.p.addScaledVector(a.d,way.through);left-=way.through;a.life-=way.through;continue}
          land(a,face);
        }
        if(a.state===FLY){a.d.y-=9.81*dt/a.speed;facing(a);if(a.life<=0)a.state=OFF}
      }else if(a.state===FALL){
        a.d.y-=9.81*dt;const l=a.d.length()*dt;
        v.copy(a.d).normalize();
        const stop=l>1e-6?plan.shot(a.p.x,a.p.y,a.p.z,v.x,v.y,v.z,l,false,face):l;
        a.p.addScaledVector(v,stop);
        a.q.premultiply(turn.setFromAxisAngle(axis.copy(a.spin).normalize(),a.spin.length()*dt));
        if(stop<l||a.age>2.5){
          // It comes to rest flat, pointing whichever way it was turning.
          v.copy(AHEAD).applyQuaternion(a.q);v.y=0;if(v.lengthSq()<.01)v.set(1,0,0);v.normalize();
          a.q.setFromUnitVectors(AHEAD,v);a.p.y+=.006;a.state=STUCK;a.shake=0;a.age=9;a.moving=true;
        }
      }
    }
  }
  function draw(){
    if(!count)return;
    let changed=false;
    for(let i=0;i<count;i++){
      const a=all[i];
      if(a.state===STUCK&&!a.door&&a.age>.6&&!a.moving)continue;
      if(!a.state){if(a.moving){a.moving=false;mesh.setMatrixAt(i,none);changed=true}continue}
      if(a.state===BODY){
        const b=a.body;
        if(b.active===false||(b.lifeId||0)!==a.lives||!b.model.root.visible&&b.hp>0&&a.age>40){a.state=OFF;a.moving=true;continue}
        if(!b.model.root.visible)m.copy(none);
        else{a.bone.updateWorldMatrix(true,false);m.multiplyMatrices(a.bone.matrixWorld,a.local)}
        mesh.setMatrixAt(i,m);a.moving=changed=true;continue;
      }
      // Nobody sees the first arm's length: that part is still at the bow.
      if(a.state===FLY&&a.flown<.9){mesh.setMatrixAt(i,none);changed=true;continue}
      turn.copy(a.q);
      if(a.door){
        const d=a.door;
        turn.setFromAxisAngle(axis.set(0,1,0),(a.angle-d.a)*d.side);
        a.p.copy(a.hinge).applyQuaternion(turn);a.p.x+=d.x;a.p.z+=d.z;turn.multiply(a.q);
      }
      if(a.state===STUCK&&a.shake){
        const s=a.shake*.05*Math.exp(-9*a.age)*Math.sin(a.age*150);
        turn.premultiply(new Q().setFromAxisAngle(a.spin,s));
      }
      mesh.setMatrixAt(i,m.compose(tail(a.p,turn,at),turn,one));changed=true;
      a.moving=!(a.state===STUCK&&a.age>.6);
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true;
  }
  return {build,single,clear,loose,contact,step,draw,all,states:{OFF,FLY,STUCK,BODY,FALL}};
})();
