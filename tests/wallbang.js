// Fire every gun through monitors, desk lamps, doors and partitions, at real
// people on the far side, and make sure that nothing leaves the building, the
// stairwell or the ground.
window.checkWallbang=()=>{
  const V=THREE.Vector3,seed=_seed,muted=_muted,before={...selection},prior=state;
  const check=(ok,why)=>{if(!ok)throw Error('Wallbang / '+why)};
  const guns=ladder.filter(g=>!g.arrow),heavy=guns.filter(g=>g.pierce>.32),light=guns.filter(g=>g.pierce<=.32);
  const F={kind:null,normal:new V()};
  let s=5521;
  const unit=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const result={monitors:0,lamps:0,doors:0,partitions:0,spots:0,inside:0};
  // Fly one round to its end, or for `range` metres, and report where that was.
  function fly(x,y,z,dx,dy,dz,spec,range=56,most){
    for(const r of rounds)r.life=0;
    const r=launchKit(player,x,y,z,dx,dy,dz,{...spec,pellets:0},most);
    r.life=range;
    for(let i=0;i<40&&r.life>0;i++)advanceRounds(STEP);
    return {d:(r.x-x)*r.dx+(r.y-y)*r.dy+(r.z-z)*r.dz,r};
  }
  function alone(){
    for(const a of actors){a.active=false;a.hp=0}
    Object.assign(player,{x:0,y:0,z:60,hp:100});
  }
  try{
    _muted=true;
    check(heavy.length===5&&light.length===8,'which guns cross a wall');
    // The middle of the shade on each free-standing desk lamp.
    const lamps={0:[[-.98,4.76,0]],1:[[-3,5.5,0]],3:[[-3.62,-7.6,0],[5.8,2.18,0]]};
    for(let j=0;j<5;j++){
      if(!j){chooseOperation(RESCUE,DISTRICT);reset()}
      state='playing';if(j)enter(j);alone();
      const floor=map.floors[j];
      for(const b of floor.walls)if(b.y===1.095&&b.w===.83&&b.d===.101){
        result.monitors++;
        for(const spec of guns)for(const side of [1,-1]){
          breakables.reset(j);
          const x=b.x+.2,y=1.36,{d,r}=fly(x,y,b.z+side*.45,0,0,-side,spec,.65);
          check(d>.62,spec.title+' stopped by a computer on floor '+j+' at '+d.toFixed(3));
          check(r.damage<spec.damage&&r.damage>.5*spec.damage,'a computer costs a little '+r.damage);
        }
      }
      for(const [x,z] of lamps[j]||[]){
        const y=.991+.392,t=plan.shot(x+.15,y,z+.5,0,0,-1,1,false,F);
        check(t>.4&&t<.56,'no lamp at '+[j,x,z,t]);
        result.lamps++;
        for(const spec of guns)check(fly(x+.15,y,z+.5,0,0,-1,spec,.65).d>.6,spec.title+' stopped by a lamp');
      }
      for(const d of wardDoors.leaves){
        result.doors++;
        for(const spec of guns)for(const side of [1,-1]){
          wardDoors.reset(j);
          const u=.3*d.w,x=d.x+d.dx*u+side*.12*d.fx,z=d.z+d.dz*u+side*.12*d.fz;
          if(plan.shot(x,1.1,z,-side*d.fx,0,-side*d.fz,.3)>.1)continue;
          check(fly(x,1.1,z,-side*d.fx,0,-side*d.fz,spec,.2).d>.16,spec.title+' stopped by a door');
          check(Math.abs(d.omega)>.01,'a round through the door still shoves it');
        }
      }
      wardDoors.reset(j);
      // At the T junction the perpendicular return extends behind the
      // plaster. Its buried end must not be mistaken for a clear exit.
      if(j===1)check(fly(3.6,1.565,5.495,1,0,0,primaries[0],.6).d<.26,'round crossed T junction');
      // Partitions, away from their ends and from anything hung on them.
      for(const b of floor.walls){
        if(b.navOnly||b.h<3||Math.abs(Math.min(b.w,b.d)-.31)>.001||Math.max(b.w,b.d)<1.4)continue;
        const nx=+(b.w<b.d),nz=1-nx;
        for(let i=0;i<6;i++){
          const side=i&1?1:-1,u=(unit()-.5)*(Math.max(b.w,b.d)-1),y=.75+unit();
          const x=b.x+nz*u-nx*side*.4,z=b.z+nx*u-nz*side*.4;
          // A reverse ray starting inside a one-sided wall can see the
          // far face of a different wall. Require air at both endpoints.
          if(!plan.fits(x,z,y,.005,.005)||!plan.fits(x+.8*nx*side,z+.8*nz*side,y,.005,.005))continue;
          if(Math.abs(plan.shot(x,y,z,nx*side,0,nz*side,2)-.245)>.002)continue;
          if(Math.abs(plan.shot(x+.8*nx*side,y,z+.8*nz*side,-nx*side,0,-nz*side,2)-.245)>.002)continue;
          result.spots++;
          for(const spec of heavy){
            const {d,r}=fly(x,y,z,nx*side,0,nz*side,spec,.6);
            check(d>.56,spec.title+' stopped by a partition at '+[j,x,y,z,d].map(v=>+v.toFixed(2)));
            check(r.damage<.72*spec.damage&&r.damage>.2*spec.damage,'a partition takes half '+spec.title+' '+r.damage);
          }
          for(const spec of light)check(fly(x,y,z,nx*side,0,nz*side,spec).d<.26,spec.title+' crossed a partition');
          check(fly(x,y,z,nx*side,0,nz*side,primaries[0],56,.15).d<.26,'a bot shot through a wall');
        }
      }
      // Whatever a round does come out of, it is never part of the building.
      const real=plan.pierce,[x0,x1,z0,z1]=floor.bounds;
      plan.pierce=(x,y,z,dx,dy,dz,power)=>{
        const way=real(x,y,z,dx,dy,dz,power);
        if(way){
          result.inside++;
          for(const b of floor.walls){
            const w=Math.min(b.w,b.d);
            if(b.navOnly||w<.35||b.h<2.5&&w>=.45)continue;
            let held=0;
            for(let k=.5;k<20;k++){
              const t=way.through*k/20,X=x+dx*t,Y=y+dy*t,Z=z+dz*t;
              if(Math.abs(X-b.x)<b.w/2-.01&&Math.abs(Z-b.z)<b.d/2-.01&&Y>(b.y||0)+.01&&Y<(b.y||0)+b.h-.01)held+=way.through/20;
            }
            check(held<.33,'round crossed '+held.toFixed(2)+' m of the building on floor '+j+' '+[x,y,z,dx,dy,dz].map(v=>+v.toFixed(2)));
          }
          check(way.kind!=='tile'&&way.kind!=='road','round through the floor');
        }
        return way;
      };
      try{
        for(let n=0;n<700;n++){
          const x=mix(x0,x1,unit()),z=mix(z0,z1,unit());
          if(!plan.pass(x,z,.3))continue;
          const a=unit()*Math.PI*2;
          fly(x,.7+unit()*.9,z,Math.sin(a),.4*unit()-.2,Math.cos(a),primaries[7]);
        }
      }finally{plan.pierce=real}
    }
    // A defender behind a wall. The carbine hurts, the pistol does nothing.
    chooseOperation(RESCUE,DISTRICT);reset();enter(1);state='playing';alone();
    const a=foes[1],root=a.model.root;
    const wall=map.floors[1].walls.find(b=>!b.navOnly&&b.h>3&&Math.abs(b.w-.31)<.001&&b.d>3);
    const victim=(spec,shots=1)=>{
      Object.assign(a,{active:true,x:wall.x+.75,y:0,z:wall.z,hp:100,crouch:0,yaw:0,safeUntil:0,aim:1});
      root.position.set(a.x,0,a.z);root.rotation.y=0;a.model.resetPose(a);a.model.update(1/60,a);
      for(let i=0;i<shots;i++)fly(wall.x-1.4,1.22,wall.z,1,0,0,spec);
      result.partitions++;return 100-a.hp;
    };
    const m4=victim(primaries[0]),longbow=victim(primaries[7]),m17=victim(sidearms[0],4);
    check(m4>10&&m4<56&&longbow>m4,'damage through a wall '+[m4,longbow]);
    check(m17===0,'pistol through a wall '+m17);
    result.damage=[m4,longbow];
    // The trenches: boards give way, the earth behind them never does.
    chooseOperation(BREAKTHROUGH,ASHLINE);reset();state='playing';alone();
    const real=plan.pierce,kinds={},[x0,x1,z0,z1]=map.floors[level].bounds;
    const banks=map.floors[level].walls.filter(b=>Math.min(b.w,b.d)>1.5&&b.h>1.8);
    check(banks.length>20,'no banks');
    plan.pierce=(x,y,z,dx,dy,dz,power)=>{
      const way=real(x,y,z,dx,dy,dz,power);
      if(way){
        kinds[way.kind]=(kinds[way.kind]||0)+1;
        const X=x+dx*way.through,Y=y+dy*way.through,Z=z+dz*way.through;
        for(const b of banks)check(Math.abs(X-b.x)>b.w/2-.35||Math.abs(Z-b.z)>b.d/2-.35||Y>(b.y||0)+b.h-.35,'round inside a bank '+[X,Y,Z].map(v=>+v.toFixed(2)));
      }
      return way;
    };
    try{
      for(let n=0;n<6000;n++){
        const x=mix(x0,x1,unit()),z=mix(z0,z1,unit());
        if(!plan.pass(x,z,.3))continue;
        const t=unit()*Math.PI*2;
        fly(x,.7+unit()*.9,z,Math.sin(t),.3*unit()-.1,Math.cos(t),primaries[7]);
      }
    }finally{plan.pierce=real}
    check(!kinds.earth&&!kinds.mud&&kinds.timber>20,'what gives way in a trench '+JSON.stringify(kinds));
    result.trench=kinds;
    check(result.monitors>5&&result.lamps>2&&result.doors>10&&result.spots>60&&result.inside>400,'too little tested '+JSON.stringify(result));
    return result;
  }finally{
    for(const r of rounds)r.life=0;
    Object.assign(selection,before);reset();state=prior;_muted=muted;_seed=seed;
  }
};
