// Verify the combined particle stream on a live map. Check for the two
// distinct boot tiles and the ring, as well as delivery to the framebuffer.
window.checkFilm=()=>{
  const [x,z,dx,dz]=inMetro()?[-6.067,-2.34,0,5]:[-3,15,1,-13];
  const floor=map.floors[0],fx=fieldEffects;
  const check=(v,reason)=>{if(!v)throw Error(floor.name+' wet surface: '+reason)};
  const air=scene.getObjectByName('Ashline spray');
  const g=air.geometry;
  const tiles=()=>Array.from({length:g.instanceCount},(_,i)=>g.attributes.form.getZ(i));
  const boot=k=>k===4||k===5;
  const render=dt=>{draw(dt,1);weapons.visible=false;renderLayers(dt)};
  const capture=()=>renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1];
  composeView([x,z+1.2,0,-.91],false);
  fx.reset();
  check(!floor.wetness(dx,dz)&&floor.wetness(x,z)>.85,'leaks and cover');
  fx.splash(dx,dz,1,0,1,player);render(.016);
  check(!air.visible&&!g.instanceCount,'dry boot');
  check(Number.isFinite(lens.exposure.value),'camera pointing down');
  const clean=capture();
  const seed=_seed;
  fx.splash(x-.18,z+.1,.9,.08,1,player);
  fx.splash(x+.16,z-.27,1.2,.08,-1,player);
  render(.101);
  const sample=tiles(),wet=capture();
  check(sample.filter(boot).length===2&&sample.filter(t=>t===8).length===2&&sample.includes(1),'wet boot');
  check(_seed===seed,'gameplay random stream');
  for(let i=0;i<15;i++)fx.step(.045);
  check(tiles().length===2&&tiles().every(boot),'treads outlast droplets');
  for(let i=0;i<80;i++)fx.step(.05);
  check(!air.visible&&!g.instanceCount,'expiry');
  impact(x,0,z,false,true,0,-1,0);
  render(.118);
  check(tiles().includes(8)&&!tiles().some(boot),'round striking floor');
  check(renderer.getContext().getError()===0,'WebGL');
  reset();state='playing';
  check(!air.visible&&!g.instanceCount,'reset');
  return [clean,wet];
};
true
