// Inspect the two existing instance buffers in a quiet room. A low strike
// supplies a patch of dust and grit to disturb again on the next pass.
window.checkWeather=()=>{
  const check=(ok,why)=>{if(!ok)throw Error('weather / '+why)};
  const muted=_muted;
  _muted=true;state='playing';
  try{
    reset();enter(1);camera.position.set(0,1.5,0);weather.reset(level);
    const seed=_seed,batches=scene.children.filter(m=>m.name==='Weather');
    check(batches.length===2,'two batches');
    const [litter,haze]=batches.map(m=>m.geometry),p=litter.attributes.place,h=haze.attributes.place;
    const sheets=litter.instanceCount;
    let i=0;
    while(i<sheets&&(Math.hypot(p.getX(i),p.getZ(i))>4||!plan.pass(p.getX(i),p.getZ(i),.65)))i++;
    check(i<sheets,'room for a loose sheet');
    const x=p.getX(i),z=p.getZ(i);
    const advance=(t,hz=60)=>{for(let j=0;j<Math.round(t*hz);j++)weather.update(1/hz)};
    function fresh(){
      Object.assign(player,{x:x-.2,z:z+.66,yaw:0,pitch:0,phase:0,vx:2.4});
      burstStart=-1;weather.reset(level);
      check(p.getX(i)===x&&p.getZ(i)===z&&litter.instanceCount===sheets&&!haze.instanceCount,'clean reset');
    }
    const bootAt=(at,y=0)=>agentStep({x:at,y,z,fx:at-.8,fz:z},1);
    const hit=()=>weather.disturb(x-.25,0,z);
    function paper(event,hz){
      fresh();
      if(event==='impact')hit();
      if(event==='muzzle')fireLight(player);
      if(event==='boot')bootAt(x-.17);
      if(event==='player')Object.assign(player,{x:x-.28,z,phase:Math.PI});
      advance(.15,hz);
      const dx=p.getX(i)-x,lift=p.getY(i)-.03;
      check(dx>.02&&dx<.35&&lift>.025&&lift<.3,event+' motion');
      if(event!=='impact'){
        check(litter.instanceCount===sheets,'no extra grit');
        for(let j=0;j<haze.instanceCount;j++)check(haze.attributes.form.getZ(j)===1,'only contact shadows');
      }
      advance(.85,hz);
      check(p.getY(i)<.04,event+' settled');
      return dx;
    }
    const cm={};
    for(const event of ['muzzle','impact','boot','player']){
      const dx=paper(event,120);
      check(Math.abs(dx-paper(event,20))<.02,event+' frame rates');
      cm[event]=Math.round(dx*100);
    }
    fresh();fireLight(player);advance(.15);
    const single=p.getX(i);
    fresh();fireLight(player);advance(.1);score+=.1;fireLight(player);advance(.05);
    check(p.getX(i)===single,'no second impulse in the same burst');
    fresh();bootAt(x-.17,1);bootAt(x+2);weather.disturb(x,3.58,z);
    advance(.15);
    check(p.getX(i)===x&&p.getY(i)<.031&&!haze.instanceCount,'outside reach');
    function wake(event){
      fresh();
      for(let j=0;j<12;j++)hit();
      advance(.5);
      check(litter.instanceCount===sheets+2,'one secondary scatter per burst');
      if(event==='boot')bootAt(x-.39);
      if(event==='muzzle'){player.x=x-.48;fireLight(player)}
      if(event==='impact')weather.disturb(x-.48,0,z);
      advance(.15);
      const dust=[];
      for(let j=0;j<haze.instanceCount;j++)if(!haze.attributes.form.getZ(j))dust.push(h.getX(j));
      check(dust.length===(event==='impact'?2:1),'bounded dust');
      return [p.getX(sheets),dust[0]];
    }
    const base=wake();
    for(const event of ['boot','muzzle','impact']){
      const moved=wake(event);
      check(moved.every((v,j)=>v>base[j]+.01&&v<base[j]+.24),event+' carried grit and dust');
    }
    fresh();weather.disturb(0,camera.position.y,0);advance(.05);
    check(litter.instanceCount===sheets&&!haze.instanceCount,'clear lens');
    check(_seed===seed,'gameplay RNG');
    return {paperTravelCM:cm};
  }finally{
    reset();_muted=muted;state='over';
  }
};
