// The same clock drives the pilot's hands, the world
// model, lift-off, power draw and the point where control changes hands.
const fpv=(()=>{
  const T=THREE,{sin,cos,abs,hypot}=Math,launchAt=3.82,endurance=50;
  const enabled=n=>n!==ALONE&&!issuedMode(n);
  const left=a=>(a.secondary===CASES?4:1)-(a.usedCases||0);
  const ready=a=>enabled(mode)&&!a.drone&&left(a)>0&&(mode!==DEAD_DROP||!battle.drop.holder(a));
  function refill(a){a.usedCases=+!!a.drone}
  function recover(a){a.usedCases--;end(a,'FPV  /  RECOVERED')}
  const flying=d=>d&&d.t>=launchAt;
  const tracks=new Map();
  let blast,dropout=0,noise=0,signalAt=0;
  const u=(t,l,h)=>smoothStep(t,l,h);
  function clear(fresh){
    for(const a of squad){
      if(a.drone)end(a);
      if(fresh)refill(a);
    }
    for(const v of tracks.values())v.root.visible=v.tx.visible=false;
    blast=null;dropout=noise=signalAt=lens.radio.value=0;
    displayFeed(null);
  }
  let blocked;
  function site(a){
    blocked='HANDS BUSY';
    if(!ready(a)||!a.hp||coast.inbound()||atSea()&&(a.onboard||a.ashore)||a.active===false||evacuation||a.swap||a.reload>=0||
      a.heal||a.healing||a.cutDue||a.selectReach>0||score-a.strikeAt<.55)return;
    blocked='STAND ON SOLID GROUND';
    if(!a.ground||a.stair||hanging(a)||wellAt(a.x,a.z))return;
    const sn=sin(a.yaw),cs=cos(a.yaw),x=a.x-.53*sn,z=a.z-.53*cs,y=a.y;
    blocked='CLEAR SPACE IN FRONT';
    if(wellAt(x,z)||!plan.fits(x,z,y+.22,.21,.48)||plan.shot(a.x,y+.42,a.z,-sn,0,-cs,.81)<.81)return;
    // Rest the shell on the high spots, bridging cracks in the boards.
    const bed=(x,z)=>y+.49-plan.shot(x,y+.49,z,0,-1,0,1);
    let base=bed(x,z),low=base;
    for(const s of [-1,1])for(const k of [-1,1]){
      const h=bed(x+cs*s*.202+sn*k*.16,z-sn*s*.202+cs*k*.16);
      base=Math.max(base,h);low=Math.min(low,h);
    }
    blocked='MOVE AWAY FROM THE EDGE';
    if(base-y>.26||low-y<-.24||base-low>.25)return;
    blocked='LOW CEILING';
    let lift=1.07;
    for(const [i,j] of [[0,0],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const h=plan.shot(x+.15*i,base+.12,z+.15*j,0,1,0,1.28);
      lift=Math.min(lift,h-.14);
    }
    if(lift<.53)return;
    return {x,z,base,lift};
  }
  function begin(a,where){
    const {x,z,base,lift}=where;
    const d=a.drone={x,y:base+.09,z,cx:x,cz:z,base,lift,tap:-1,knock:0,heading:a.yaw,t:0,pitch:-.12,yaw:a.yaw,nv:!!afterDark.value||!!a.nv,
      vx:0,vy:0,vz:0,roll:0,tilt:0,forward:0,side:0,up:0,battery:endurance,previous:0};
    d.look=a.pitch;d.low=a.duck||a.crouch>.7;d.life=a.lifeId||0;a.usedCases=(a.usedCases||0)+1;
    a.draw=0;a.heldAt=-1;
    Object.assign(a,{inspect:-1,inspectQueued:false,safeUntil:0,lamp:false,vx:0,vz:0,walk:0,netPose:null,peekX:0,peekZ:0,lean:0});
    if(a===player){lamp.off();task=null;hold=0;rescue.cancel();a.triggerGuard=true;uiTime=0}
    return d;
  }
  function end(a,reason=''){
    if(!a.drone)return;
    const lost=a.drone,live=flying(lost);
    a.drone=null;a.sling=0;
    if(a.hp)a.pitch=lost.look;
    const v=tracks.get(squad.indexOf(a));
    if(v)v.tx.visible=v.root.visible=false;
    for(const b of actors)if(b.hunt?.target===lost)b.hunt=null;
    if(a===player){
      lookX=lookY=afterX=afterY=0;
      a.cooldown=.36;a.triggerGuard=true;
      weapons.visible=true;displayFeed(null);lens.radio.value=0;uiTime=0;
      if(live)cameraPose(a);
      if(a.hp){
        dropout=live&&!chase?.22:0;
        if(a.knife){a.knifeAt=score;a.swap={time:0,away:0,blade:true,draw:KNIFE.ready}}
        else{a.sling=1;a.swap={time:0,away:0,draw:.36};a.returning=true}
      }
      if(reason&&a.hp)showNote(reason,1.5);
    }
  }
  function request(){
    if(!enabled(mode))return false;
    if(mode===DEAD_DROP&&battle.drop.carrying){showNote('UPLOAD THE CASE BEFORE LAUNCH',1.35);return false}
    if(!ready(player)){showNote('FPV  /  CASE EMPTY',1.35);return false}
    if(coast.flying()||atSea()&&player.ashore){showNote('FPV  /  WAIT FOR THE DECK',1.5);return false}
    const p=site(player);
    if(!p||rescue.focus||battle.held){
      showNote('FPV  /  '+(p?'HANDS BUSY':blocked),1.7);return false;
    }
    if(player.draw)cancelDraw(player);
    if(lan.guest)lan.doAction(5);
    else begin(player,p);
    return !!player.drone;
  }
  function control(a,dt){
    const d=a.drone;
    a.ads=damp(a.ads,0,18,dt);a.kick=damp(a.kick,0,22,dt);
    a.jolt=damp(a.jolt||0,0,7,dt);a.hit=damp(a.hit,0,8,dt);a.shock=damp(a.shock,0,6,dt);
    a.swayX=a.swayY=a.rollKick=a.recoil=a.drift=0;
    const speed=.00184*prefs.sensitivity;
    if(wasPressed('night')){
      if(flying(d))d.nv=!d.nv;
      else a.nv=d.nv=!a.nv;
    }
    if(flying(d)){
      if(wasPressed('camera'))saved.set('chase',chase=!chase);
      const trim=1-Math.exp(-26*dt);
      d.dx=(d.dx||0)+(lookX+afterX)*speed;d.dy=(d.dy||0)+(lookY+afterY)*speed*.85;
      d.yaw=wrap(d.yaw-d.dx*trim);d.pitch=clamp(d.pitch-d.dy*trim,-1.32,1.08);
      d.dx*=1-trim;d.dy*=1-trim;
      d.forward=+isHeld('up')-isHeld('down');d.side=+isHeld('right')-isHeld('left');
      d.up=+isHeld('jump')-isHeld('stance');
    }
    lookX=lookY=afterX=afterY=0;
    const abort=wasPressed('drone')&&d.t>0,fire=flying(d)&&wasClicked(0);
    if(abort||fire){
      if(lan.guest)lan.doAction(abort?6:7);
      else if(abort)recover(a);
      else detonate(a);
    }
  }
  function pose(a,d){
    const t=d.t;
    a.sling=u(t,0,.29);a.crouch=d.low?1:u(t,.32,1.12)-u(t,2.56,3.49);
    a.pitch=mix(a.pitch,-.46-.54*a.crouch,u(t,.02,.59));
  }
  /*@@include(droneFlight.js)*/
  function step(dt){
    if(evacuation){for(const a of squad)if(a.drone)end(a);return}
    for(const a of squad){
      const d=a.drone;
      if(!d)continue;
      if(!a.hp||a.active===false||d.life!==(a.lifeId||0)||a!==player&&!lan.guest&&!a.human){end(a);continue}
      d.previous=d.t;d.t+=dt;
      pose(a,d);
      if(d.t<3.1)radio.caseSound(d);
      if(!flying(d)){
        d.y=d.base+.09+d.lift*u(d.t,2.98,3.79);
        continue;
      }
      if(a.human&&!lan.guest&&score-d.inputAt>.32)d.forward=d.up=d.side=0;
      integrate(d,dt);
      if(!lan.guest&&d.battery<=0){recover(a);continue}
      const hit=move(a,d,dt);
      if(!lan.guest&&(hit||touches(a,d)))detonate(a);
    }
  }
  /*@@include(droneCombat.js)*/
  /*@@include(droneLink.js)*/
  /*@@include(droneView.js)*/
  /*@@include(audioDrone.js)*/
  return {clear,left,refill,request,control,step,end,flying,ready,enabled,react,burst,command,pack,receive,input,view,world,flash,pilot,poseHand,radio,
    get chase(){return chase},haste(d){return Math.min(1,hypot(d.vx,d.vy,d.vz)/9)},
    get active(){return !!flying(player?.drone)||!read.hidden},get blast(){return blast}};
})();
