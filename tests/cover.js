// Compare the in-game acceleration structure to Three's ordinary triangle
// raycaster. Use a separate draw range: the camera is free to cull meshes,
// while a shot from another player can arrive from any direction.
window.checkCover=(samples=80)=>{
  const T=THREE,V=T.Vector3,ray=new T.Raycaster(),answer=[];
  const before={selection:{...selection},seed:_seed,state,muted:_muted};
  // Judge every face as it is drawn: from the back a one-sided one is not there.
  const coating=new Map([T.FrontSide,T.DoubleSide].map(side=>[side,new T.MeshBasicMaterial({side})]));
  const check=(ok,why)=>{if(!ok)throw Error('Cover / '+why)};
  let s=791574,compared=0,bytes=0,errors=0,blocked=0,opened=0,timing=0;
  const unit=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const contact={kind:null,normal:new V()};
  try{
    _muted=true;state='playing';
    for(const forest of [true,false]){
      chooseOperation(forest?BREAKTHROUGH:RESCUE,forest?ASHLINE:DISTRICT);
      reset();
      for(let j=0;j<(forest?1:5);j++){
        if(j)enter(j);
        const {cover,bounds:[x0,x1,z0,z1]}=map.floors[j],tests=[];
        // Compare only permanent cover. Moving doors and relay placement
        // have separate tests and aren't part of the static raycaster.
        plan.setRelay(null);
        const floor=map.floors[j],doors=floor.doors;
        floor.doors=null;
        const first=opened;
        const groups=forest?[scene.getObjectByName('Ashline')]:
          j?[map.storeys[j]]:[map.storeys[j],map.district];
        // The visible equipment swaps between two levels of detail. Shots
        // always use its complete, unculled triangle list.
        if(floor.scenery)groups.push(floor.scenery.cover);
        const meshes=[];
        for(const group of groups)for(const m of group.children){
          if(!m.isMesh||m.material.transparent)continue;
          if(m.name!=='bodywork fittings'&&!(forest?/^(mud|earth|sack|timber|Pines) /:/^(wall|solid|tile|bodywork|road|street)$/).test(m.name))continue;
          const v=m.geometry,p=v.attributes.position,g=new T.BufferGeometry();
          g.setAttribute('position',p);
          g.setIndex(m.userData.paper?v.index.clone():v.index);
          const paper=m.userData.paper;
          if(paper)for(let i=0;i<paper.length;i+=2)g.index.array.fill(0,paper[i],paper[i+1]);
          // Both the canvas bags and the earthen infill have an optional
          // distant index span following the canonical near geometry.
          const range=forest?v.drawRange.start||v.drawRange.count:Infinity;
          g.setDrawRange(0,Math.min(range,m.userData.fixedCount??Infinity));
          meshes.push(new T.Mesh(g,coating.get(m.material.side)));
        }
        bytes+=cover.bytes;
        for(let n=0;n<samples;n++){
          let x,z;
          do{x=mix(x0,x1,unit());z=mix(z0,z1,unit())}while(!plan.pass(x,z,.29));
          const y=.20+unit()*1.78;
          const h=unit()*Math.PI*2,tilt=n%7?unit()*.28-.14:unit()*2-1;
          const dx=n%13?Math.sin(h):0,dy=n%3?tilt:0,dz=dx?Math.cos(h):1;
          const d=ray.ray.direction.set(dx,dy,dz);
          if(n%15===0)d.set(0,n%30===0?-1:1,0);
          d.normalize();
          ray.ray.origin.set(x,y,z);ray.far=12+8*unit();
          const ref=ray.intersectObjects(meshes,false)[0];
          const expected=ref?.distance??ray.far;
          // Avoid comparing geometry beyond the indexed play volume.
          const ex=x+d.x*expected,ez=z+d.z*expected,ey=y+d.y*expected;
          if(ex<x0||ex>x1||ez<z0||ez>z1||ey< -3.6||ey>(forest?19:9.5))continue;
          const args=[x,y,z,d.x,d.y,d.z,ray.far];
          tests.push(args);
          const t=cover.cast(...args,false,contact);
          check(Math.abs(t-expected)<.00001,[forest,j,...args,t,expected,contact.kind].join(', '));
          check((cover.cast(...args,true)<ray.far)===!!ref,'any-hit test');
          const u=cover.cast(x,y,z,d.x*ray.far,d.y*ray.far,d.z*ray.far,1);
          check(Math.abs(u*ray.far-t)<.00001,'unit segment');
          if(ref){
            check(contact.normal.dot(d)<=1e-5&&Math.abs(contact.normal.length()-1)<.00001,'bad contact normal');
            blocked++;
          }
          const old=plan.trace(...args);
          if(old+.3<t)opened++;
          if(t+.3<old)errors++;
          compared++;
        }
        check(tests.length>samples*.40,'insufficient coverage at '+j);
        const start=performance.now();
        for(let k=0;k<20;k++)for(let n=0;n<tests.length;n++)cover.cast(...tests[n]);
        timing+=performance.now()-start;
        floor.doors=doors;
        answer.push([forest?'Ash':j,tests.length,opened-first]);
      }
    }
    check(opened>0&&blocked>samples,'expected openings and solid impacts');
    return {compared,blocked,opened,previouslyMissed:errors,bytes,micros:Math.round(timing*50/compared),samples:answer};
  }finally{
    Object.assign(selection,before.selection);_seed=before.seed;_muted=before.muted;
    reset();state=before.state;
  }
};
