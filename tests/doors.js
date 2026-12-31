// Push every working leaf from both sides, then check the observation
// window and a moving bullet scar with the same rays used in combat.
window.checkDoors=()=>{
  const check=(ok,label)=>{if(!ok)throw Error('Doors / '+label)};
  const orig={seed:_seed,muted:_muted,state};
  const panels=scene.getObjectByName('Swing doors'),windows=scene.getObjectByName('Door glazing');
  const ray=new THREE.Raycaster(),origin=new THREE.Vector3(),direction=new THREE.Vector3();
  const marks=scene.getObjectByName('Strike marks'),shards=scene.getObjectByName('Broken glass');
  let pushes=0,frames=0,apertures=0,clearance=1,fastest=0;
  try{
    _muted=true;_seed=1;state='playing';reset();
    for(let i=0;i<4;i++){
      enter(i);panels.updateMatrixWorld();
      for(const d of wardDoors.leaves){
        wardDoors.reset(i);panels.computeBoundingSphere();
        for(const side of [-1,1]){
          const q=d.w*.54,X=d.x+d.dx*q,Z=d.z+d.dz*q;
          for(const y of [1.567,1.2]){
            origin.set(X+side*.33*d.fx,y,Z+side*.33*d.fz);direction.set(-d.fx*side,0,-d.fz*side);
            const hit=plan.trace(origin.x,y,origin.z,direction.x,0,direction.z,.6);
            ray.set(origin,direction);ray.far=.6;
            const mesh=ray.intersectObject(panels,false)[0];
            check(Math.abs(hit-(mesh?.distance||.6))<.002,'sight line disagrees with geometry');
            check((hit>.58)===(y>1.4),'observation pane or door skin');
            apertures++;
          }
        }
        for(const side of [-1,1])for(const offset of [.41,.62,.78])for(const speed of [1.54,3.08,5.35]){
          wardDoors.reset(i);
          // Isolate the body and one doorway from furniture in the room.
          const a={x:d.x+d.ux*d.w*offset-1.72*d.nx*side,z:d.z+d.uz*d.w*offset-1.72*d.nz*side};
          for(let j=0;j<4.2/speed/STEP;j++){
            const before=d.a;
            wardDoors.step(STEP);
            const x=a.x+d.nx*speed*side*STEP,z=a.z+d.nz*speed*side*STEP;
            if(wardDoors.push(a,x,z,.266)){a.x=x;a.z=z}
            const X=a.x-d.x,Z=a.z-d.z,t=clamp(X*d.dx+Z*d.dz,0,d.w);
            clearance=Math.min(clearance,Math.hypot(X-d.dx*t,Z-d.dz*t)-.026);
            fastest=Math.max(fastest,Math.abs(d.a-before)/STEP);frames++;
          }
          const past=((a.x-d.x)*d.nx+(a.z-d.z)*d.nz)*side;
          check(past>1.55,'crossing blocked');
          pushes++;
        }
      }
    }
    check(clearance>.264&&fastest<9.11,'hinge discontinuity');
    enter(1);for(const a of actors)a.active=false;
    const d=wardDoors.leaves.find(leaf=>!leaf.rest),U=d.w*.54;
    const fire=(y,limit=720)=>{
      const r=launch(player,d.x+d.dx*U+.57*d.fx,y,d.z+d.dz*U+.57*d.fz,-d.fx,0,-d.fz,limit,1);
      advanceRounds(STEP);
      wardDoors.sync();effects(1/60);
      r.life=0;
      return r;
    };
    const pos=marks.geometry.attributes.position;
    const distance=r=>Math.hypot(r.x-d.x-d.dx*U,r.z-d.z-d.dz*U);
    check(!d.pane.broken,'starts intact');
    fire(1.567,24);
    check(!d.pane.broken,'stopped before pane');
    fire(1.567);
    check(d.pane.broken&&shards.visible&&windows.instanceColor.getX(d.slot)===0,'glass breaks');
    check(distance(fire(1.155))<.03&&marks.geometry.drawRange.count===6,'panel stops second shot');
    const old=d.a;
    for(let i=0;i<64;i++){wardDoors.step(STEP);wardDoors.sync();effects(STEP)}
    check(Math.abs(d.a-old)>.05,'angular impulse');
    const X=(pos.getX(0)+pos.getX(2))*.5-d.x,Z=(pos.getZ(0)+pos.getZ(2))*.5-d.z;
    check(Math.abs(X*d.dx+Z*d.dz-U)<.001&&Math.abs(X*d.fx+Z*d.fz-.027)<.001,'bullet scar left door');
    enter(4);check(!panels.visible&&!windows.visible&&!marks.visible&&!shards.visible,'clears on roof');
    enter(1);check(!d.pane.broken&&d.a===d.rest&&windows.instanceColor.getX(d.slot)===1,'reset intact');
    return {pushes,frames,apertures,clearance,fastest};
  }finally{
    reset();_muted=orig.muted;state=orig.state;_seed=orig.seed;
  }
};
