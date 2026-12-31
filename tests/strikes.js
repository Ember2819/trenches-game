// Run in the same temporary game page as checkBreakables().
window.checkStrikes=()=>{
  const check=(ok,why)=>{if(!ok)throw Error(why)};
  const marks=scene.getObjectByName('Strike marks'),dust=scene.getObjectByName('Dust and chips');
  const sparks=scene.getObjectByName('Sparks and tracers'),pools=[marks,dust,sparks];
  const count=m=>m.geometry.drawRange.count/6;
  const position=m=>m.geometry.attributes.position;
  const coord=(m,i,axis)=>position(m).getComponent(i,axis);
  const center=(m,i,axis)=>(coord(m,4*i,axis)+coord(m,4*i+2,axis))*.5;
  const tile=()=>Math.floor(5*marks.geometry.attributes.uv.getX(0));
  const tick=n=>{for(let i=0;i<n;i++)effects(1/60)};
  const fire=(x,y,z,dx=0,dy=0,dz=-1)=>{
    launch(player,x,y,z,dx,dy,dz,720,10);advanceRounds(STEP);tick(1);
  };
  const close=(a,b)=>Math.abs(a-b)<.0001;
  _muted=true;state='playing';reset();cameraPose(player);camera.updateMatrixWorld();
  for(const a of actors)a.active=false;
  const seed=_seed;
  // The shot is 3 mm inside the front of the reception pillar.
  fire(-1.718,1.46,9.85);
  check(count(marks)===1&&tile()<2&&dust.visible&&!sparks.visible,'plaster');
  for(let i=0;i<4;i++){
    check(coord(marks,i,0)<=-1.71499&&close(coord(marks,i,2),8.805),'clip at pillar edge');
  }
  const version=position(marks).version;
  tick(80);
  check(marks.visible&&position(marks).version===version&&!dust.visible,'static mark after dust clears');
  resetEffects();
  fire(3.65,1.04,11.24);
  check(count(marks)===1&&tile()===3&&dust.visible&&!sparks.visible,'wood');
  resetEffects();
  // An oblique shot on the locker should hit its projecting door skin.
  fire(8.64,1.31,-.95,2,0,-1);
  check(count(marks)===1&&tile()===2&&sparks.visible&&dust.visible,'metal');
  const z=center(marks,0,2),x=center(marks,0,0);
  check(close(z,-1.1385)&&close(x,8.64+2*(-.95-z)),'mark follows incoming ray');
  let sum=0;
  for(let i=0;i<count(sparks);i++){
    check(center(sparks,i,2)>z,'spark starts outside locker');
    sum+=center(sparks,i,0)-x;
  }
  check(sum>0,'shallow sparks continue along panel');
  const initial=position(sparks).array.slice(0,12);
  tick(17);
  check(!sparks.visible&&dust.visible,'dust outlasts sparks');
  tick(55);
  check(!dust.visible&&count(marks)===1,'smoke dissipates');
  resetEffects();
  fire(8.64,1.31,-.95,2,0,-1);
  check(initial.every((n,i)=>n===position(sparks).array[i]),'repeatable effect seed');
  resetEffects();
  fire(.64,1.34,6);
  check(scene.getObjectByName('Broken glass').visible&&pools.every(m=>!m.visible),'monitor handled once');
  impact(0,3.58,0,false,true,0,1,0);
  impact(8.61,.29,7.585,false,true,0,0,-1);
  impact(18,0,0,false,true,0,-1,0);
  impact(0,1.55,0,false,true,0,0,-1);
  tick(1);
  check(!marks.visible,'no mark over skylight, bed gap, void or air');
  resetEffects();
  impact(0,1,0,false,false);tick(1);
  check(dust.visible&&!marks.visible&&!sparks.visible,'unmarked world smoke');
  resetEffects();
  for(const x of [9,7.28]){
    const z=-10.04;
    impact(x,floorY(x,z),z,false,true,0,-1,0);
  }
  check(count(marks)===2&&close(center(marks,0,1),6*1.91/11+.005)&&
    close(center(marks,1,1),16*1.91/11+.005),'discrete heights of both flights');
  resetEffects();
  for(let i=0;i<240;i++){
    impact(-1.91,1.53,8.805,false,true,0,0,-1);
    impact(8.9,1.4,-1.165,false,true,0,0,-1);
  }
  tick(1);
  const peak=pools.map(count);
  for(const m of pools){
    check(m.visible&&count(m)*4===position(m).count,'fixed pool capacity');
    for(const a of Object.values(m.geometry.attributes))check(a.array.every(Number.isFinite),'finite buffers');
  }
  check(_seed===seed,'encounter RNG unchanged');
  enter(1);
  tick(1);
  check(pools.every(m=>!m.visible&&!count(m)),'storey transition clears all effects');
  reset();state='over';
  return {peak};
};
