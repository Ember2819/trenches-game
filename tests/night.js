// Check the alternate lighting with actual media, poses and doorways.
// The white lamp belongs to the weapon. The intensifier belongs to the lens.
window.checkNight=()=>{
  const prev={state,muted:_muted,step:_inStep,seed:_seed,shift:afterDark.value};
  const check=(test,why)=>{if(!test)throw Error('Night / '+why)};
  function play(n,key){
    if(key)_stepPressed.add(key);
    for(let i=0;i<n;i++){
      score+=STEP;rememberPose(player);updatePlayer(STEP);_stepPressed.clear();
      if(i%2||i===n-1)draw(2*STEP,1);
    }
  }
  try{
    releaseButtons();_stepPressed.clear();state='playing';_inStep=_muted=true;_seed=1;
    setDeployment(0);reset();
    const noon=sun.intensity,day=bestKey(),rooms=radiance.map(r=>r.room);
    setDeployment(1);reset();
    check(sun.intensity<noon*.3&&day!==bestKey(),'time or best score');
    for(const [i,r] of radiance.entries())
      check(r.room!==rooms[i]&&r.room===r.night&&r.room.image.depth===84,'room '+i);
    play(52);check(!lamp.axis.value.w&&!player.nv,'starts unaided');
    play(10,'l');check(player.lamp&&lamp.axis.value.w>.99,'switch');
    rightDown=true;play(70);
    const beam=lamp.axis.value;
    check(Math.abs(beam.x)<.01&&Math.abs(beam.y)<.01&&beam.z<-.999,'boresight');
    play(38,'n');
    check(lens.night.value>.99&&beam.w>.99,'simultaneous white light and night vision');
    rightDown=false;play(88,'r'); // a full magazine stays seated
    player.mag=14;play(92,'r');
    check(beam.x<-.24&&beam.w>.99,'beam follows rolling receiver');
    play(500);play(146,'Digit2');
    check(player.weapon&&!player.lamp&&!beam.w&&player.nv,'light off with pistol');
    play(140,'Digit1');check(!player.lamp&&!beam.w,'switch stays open after draw');
    // Use a real dark patch and a clear line of sight across reception.
    reset();score=4;
    const b=player,a=foes[0];for(const t of allies)t.active=false;
    let pair=false;
    for(let z=0;z<=9&&!pair;z++)for(let x=-11;x<12;x++){
      Object.assign(b,{x,z,crouch:1,yaw:Math.PI});
      Object.assign(a,{x,z:z+11,yaw:0,remember:0,target:null});
      if(plan.pass(x,z)&&plan.pass(x,a.z)&&plan.sees(a,b,1.44,chest(b))&&
        !nightContact(a,b,11)){pair=true;break}
    }
    check(pair,'dark sight line');
    b.nv=true;think(a);check(!a.target,'night vision emits no white light');
    b.lamp=true;b.yaw=0;think(a);check(!a.target,'lamp facing away');
    b.yaw=Math.PI;think(a);check(a.target===b,'visible lamp');
    b.lamp=false;b.shotAt=score;a.target=null;a.remember=0;
    check(nightContact(a,b,11),'recent muzzle flash');
    const exposure=figureExposure(b);
    enter(2);const scout=foes[1];b.lamp=true;b.yaw=angle(b,scout);scout.yaw=angle(scout,b);
    for(const t of allies)t.active=false;
    check(!plan.sees(scout,b),'opaque wall setup');
    think(scout);check(scout.target==null,'light cannot reveal through wall');
    setDeployment(0);
    check(radiance.every((r,i)=>r.room===rooms[i])&&sun.intensity===noon,'restore day');
    return {rooms:4,exposure:+exposure.toFixed(3),switches:4};
  }finally{
    setDeployment(prev.shift);releaseButtons();_stepPressed.clear();reset();
    state=prev.state;_muted=prev.muted;_inStep=prev.step;_seed=prev.seed;
  }
};
