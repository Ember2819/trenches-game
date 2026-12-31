// Play the lead's real world stream into the second seat without creating
// a room on the public lobby. Use opposite doors and a different local
// queue length. The guest sends the final E action while the lead watches.
window.checkEvacRoom=()=>{
  const assert=(ok,label)=>{if(!ok)throw Error('Rescue room / '+label)};
  const Native=window.WebSocket,originalPlay=play,night=afterDark.value;
  let socket;
  class Cable{
    static OPEN=1;
    constructor(){this.readyState=1;this.out=[];socket=this}
    send(s){this.out.push(JSON.parse(s))}
    feed(m){this.onmessage({data:JSON.stringify(m)})}
    close(){this.readyState=3}
  }
  const roster={mode:RESCUE,site:DISTRICT,round:31,seed:917,night:true,
    names:['Lead','Medic',null,null,null],picks:[0,1,0,0,0],backups:[0,1,0,0,0]};
  function join(id){
    show('title');$('join-lan').click();socket.onopen();
    socket.feed({...roster,id,t:'roster',invite:'test'});
    socket.feed({...roster,t:'start'});
    assert(lan.live&&lan.seat===id&&mode===RESCUE,'join seat '+id);
    _muted=_inStep=true;
  }
  let sounds=0;
  const assertRiding=()=>{
    draw(.016,1);
    assert(!lan.watching&&!fpv.flying(player.drone)&&!weapons.visible,'cabin controls');
    assert(flight.rubble&&flight.flash>0&&civilians.every(c=>c.seated===1&&c.hp>0),'passengers safe');
    assert(civilians.some(c=>c.flinchSeat>.4),'passengers braced');
    assert(Math.abs(Math.cos(camera.rotation.y))>.94&&camera.rotation.x<-.24,'camera faces clinic');
    assert(bird.root.position.z>32&&bird.root.position.y>11,'flight clear');
  };
  try{
    window.WebSocket=Cable;
    play=name=>{if(name==='shell')sounds++};
    join(0);evacSetup(1);_inStep=true;
    const pilot=lan.participant(1);
    Object.assign(pilot,{x:exit.x-3.32,z:exit.z-1.2,y:0,yaw:-1.13});
    rememberPose(pilot);
    assert(canBoard(pilot)&&pilot.human,'guest at port door');
    wound(player,200,pilot);
    assert(!player.hp&&downTime>=0,'lead down');
    lan.publish(true);
    const last=socket.out.at(-1),s=last.poses[1];
    socket.feed({t:'input',round:roster.round,from:1,data:[4,s.slice(0,16),[[3]],[],0,null,0,0,1,1,1]});
    assert(evacuation&&downTime<0&&wing===1,'guest called aircraft');
    const at=flight.boarding;
    lan.publish(true);
    let checked=false;
    for(let i=0;i<3000&&lan.live;i++){
      update(STEP);
      if(i%27===0)lan.publish(true);
      if(!checked&&evacuation-at>7.43){assertRiding();checked=true}
    }
    const stream=socket.out.filter(p=>p.t==='world'||p.t==='end');
    assert(checked&&state==='won'&&sounds===3,'lead saw blast once '+sounds);
    assert(stream.some(p=>p.lift===at)&&stream.at(-1).t==='end','shared timeline');
    lan.disconnect();join(1);checked=false;sounds=0;
    let previous=0,missed=0,skipped=0,lag=0;
    for(const p of stream){
      if(p.t!=='world'||!p.evacuation){socket.feed(p);continue}
      const dt=p.evacuation-previous;previous=p.evacuation;
      // Lose simulation time before takeoff and deep into the climb.
      // Omit snapshots during the pressure wave. Playback must coast
      // through the flash without another cue when the link catches up.
      if(p.evacuation>2.6&&p.evacuation<3.2||p.evacuation-at>4.5&&p.evacuation-at<4.97)missed+=dt;
      else if(evacuation)for(let i=0;i<Math.round(dt/STEP);i++)update(STEP);
      if(p.evacuation-at>6.66&&p.evacuation-at<7.63)skipped++;
      else socket.feed(p);
      assert(flight.boarding===at&&wing===-1,'same lift through opposite door');
      if(!checked&&evacuation-at>=7.37){
        lag=Math.abs(p.evacuation-evacuation);
        assert(lag<.07&&missed>.8&&skipped>2,'synchronised after lag '+[lag,missed,skipped]);
        assertRiding();checked=true;
      }
    }
    assert(checked&&state==='won'&&!lan.live&&sounds===3,'guest saw blast once '+sounds);
    return {updates:stream.length-1,lift:at,guestSounds:sounds,skipped,
      stallMs:Math.round(missed*1000),driftMs:Math.round(lag*1000)};
  }finally{
    if(lan.connected())lan.disconnect();
    window.WebSocket=Native;play=originalPlay;_inStep=false;
    chooseOperation(RESCUE,DISTRICT);setDeployment(night);state='playing';reset();
  }
};
