// Run in the same disposable page as checkMechanics().
window.checkBreakables=()=>{
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  const store=i=>scene.getObjectByName('Storey '+(i+1)).userData.fragile;
  const mesh=scene.getObjectByName('Broken glass'),geometry=mesh.geometry;
  const positions=geometry.attributes.position;
  _muted=true;state='playing';reset();
  for(const a of actors)a.active=false;
  const pair=store(0).items.filter(b=>b.kind==='glass'&&Math.abs(b.p.x-4.3)<.01);
  check(pair.length===2,'reception bottles');
  const fire=(x,z,dx,dz)=>{
    launch(player,x,1.46,z,dx,0,dz,720,20);advanceRounds(STEP);
  };
  fire(6.1,9.95,-1,0);
  check(!mesh.visible,'ward partition stops shot');
  const foe=foes[0];
  Object.assign(foe,{active:true,x:4.3,z:10.75,yaw:Math.PI,hp:86});
  fire(4.3,11.7,0,-1);
  check(foe.hp===66&&!mesh.visible,'victim ahead of glass');
  foe.z=8.52;
  fire(4.3,11.7,0,-1);
  check(foe.hp===46&&pair.every(b=>b.broken)&&mesh.visible,'round crosses both bottles before victim');
  const intact=(r)=>r.saved.every((n,i)=>r.index.array[r.start+i]===n);
  check(pair.every(b=>b.ranges.every(r=>!intact(r))),'bottles gone from map');
  const version=()=>positions.data.version,stamp=version();
  fire(4.3,11.7,0,-1);
  check(version()===stamp,'no duplicate burst');
  // Use the visible base triangle to recover a shard's centre, without
  // reaching into the physics pool. Check all four corners during rebounds.
  const pivot=new THREE.Vector3(),corner=new THREE.Vector3();
  const centre=j=>pivot.fromBufferAttribute(positions,j)
    .add(corner.fromBufferAttribute(positions,j+1))
    .add(corner.fromBufferAttribute(positions,j+2)).multiplyScalar(1/3);
  const {start,count}=geometry.drawRange,first=start+count;
  const box=plan.boxes.find(b=>b.h===1.4&&b.l<4.3&&b.r>4.3&&b.f<9.95&&b.b>9.95);
  for(let t=0;t<=300;t++){
    if(t)breakables.update(STEP);
    for(let j=start;j<first;j+=12){
      const p=centre(j);
      const floor=p.x>box.l&&p.x<box.r&&p.z>box.f&&p.z<box.b?box.h:0;
      for(const i of [j,j+1,j+2,j+5])check(positions.getY(i)>=floor-.0001,'tumbling tip in cover');
    }
  }
  const settled=version();
  check(settled>stamp,'shards move');
  breakables.update(STEP);
  check(version()===settled,'shards sleep');
  let crate=0,ground=0;
  for(let j=start;j<first;j+=12){
    const y=positions.getY(j);
    if(Math.abs(y-1.402)<.004)crate++;
    if(Math.abs(y-.002)<.004)ground++;
    check(Math.abs(y-positions.getY(j+1))<.0001,'resting shard lies flat');
  }
  check(crate&&ground,'glass lands on crate and floor');
  reset();
  check(!mesh.visible&&pair.every(b=>b.ranges.every(intact)),'restart restores exact indices');
  // A shot into the picture above the return flight drops glass down
  // the stairwell. Measure against the actual slabs, including the landing.
  enter(3);
  const picture=store(3).items.find(b=>b.kind==='picture'&&wellAt(b.p.x,b.p.z));
  const {p,n}=picture,x=p.x+n.x*.5,z=p.z+n.z*.5;
  breakables.hit({x,y:p.y,z,dx:-n.x,dy:0,dz:-n.z},plan.trace(x,p.y,z,-n.x,0,-n.z,.51));
  check(picture.broken&&geometry.drawRange.start<first,'stairwell glass');
  for(let t=0;t<300;t++)breakables.update(STEP);
  let stairs=0;
  for(let j=geometry.drawRange.start;j<first;j+=12){
    const p=centre(j);
    let top=-Infinity;
    for(const b of map.floors[3].rayOnly){
      if(Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2&&p.y>=b.y)top=Math.max(top,b.y+b.h);
    }
    check(Math.abs(p.y-top-.002)<.001,'shard floating above a tread');
    if(top<-.1&&top>-1.9)stairs++;
  }
  check(stairs,'shards reach the descending steps');

  // Fire obliquely from each side of the same observation window. The
  // spray should follow the shot both across and through the moving leaf.
  for(const side of [-1,1]){
    enter(1);
    const d=wardDoors.leaves.find(d=>!d.rest);
    d.omega=1;wardDoors.step(STEP);
    const dx=side*(.8*d.dx+.6*d.fx),dz=side*(.8*d.dz+.6*d.fz);
    const x=d.x+.54*d.w*d.dx-.4*dx,z=d.z+.54*d.w*d.dz-.4*dz;
    breakables.hit({x,y:1.567,z,dx,dy:0,dz},plan.trace(x,1.567,z,dx,0,dz,.45));
    const {start,count}=geometry.drawRange;
    check(d.pane.broken&&count&&start+count===first,'door kept a stationary fracture');
    const normal=geometry.attributes.normal;
    for(let j=start;j<first;j+=12){
      const dot=normal.getX(j)*d.fx+normal.getZ(j)*d.fz;
      check(Math.abs(dot)>.999,'splinter started outside the plane of the window');
    }
    const mean=()=>{
      const p=new THREE.Vector3();
      for(let j=start;j<first;j+=12)p.add(centre(j));
      return p.multiplyScalar(12/count);
    };
    const before=mean();
    for(let t=0;t<8;t++)breakables.update(STEP);
    const delta=mean().sub(before);
    check(side*(delta.x*d.fx+delta.z*d.fz)>.03,'window glass ejected backwards');
    check(side*(delta.x*d.dx+delta.z*d.dz)>.03,'glancing shot lost sideways motion');
  }
  const totals=[];
  for(let i=0;i<4;i++){
    enter(i);
    const {items}=store(i),seed=_seed;
    check(!mesh.visible&&items.some(b=>b.kind==='screen'),'floor reset');
    for(const b of items){
      // Approach from an exposed side. A centre buried in architecture
      // must fail, even if a raw ray against the prop alone would hit.
      for(let k=0;k<12&&!b.broken;k++){
        const a=k*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a);
        if(b.n&&dx*b.n.x+dz*b.n.z>-.3)continue;
        const x=b.p.x-dx,y=b.p.y,z=b.p.z-dz;
        breakables.hit({x,y,z,dx,dy:0,dz},plan.trace(x,y,z,dx,0,dz,1.001));
      }
      check(b.broken,'hit '+b.kind+' on floor '+i);
    }
    const {start,count}=geometry.drawRange;
    check(start+count<=positions.count&&mesh.visible,'bounded debris');
    check(_seed===seed,'encounter RNG unchanged');
    totals.push(items.length);
  }
  enter(4);
  check(!mesh.visible,'rooftop clear');
  reset();state='over';
  return {totals,crate,ground};
};
