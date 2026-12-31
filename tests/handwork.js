// Every gun, turned over in idle hands and reloaded with rounds left, from
// empty and after a missed insertion. Follow the wrists, the hands and the
// magazine through all of it, one drawn frame at a time.
window.checkHandwork=()=>{
  const V=THREE.Vector3;
  const get=name=>weapons.getObjectByName(name);
  const sleeves=['Left sleeve root','Right sleeve root'].map(get),gloves=['Support glove','Grip glove'].map(get);
  const a=new V(),b=new V(),seat=new V(),old=[new V(),new V()],turn=[0,1].map(()=>new THREE.Quaternion());
  const names=['Service carbine','Viper 9','Kestrel 7.62','Jackal 7.62','Breaker 12','Hornet 9','Warden 12','Longbow .308','sidearm','Desert Eagle','M1911','G18C','Marshal .357'];
  const result={frames:0,wrist:0,support:0,hand:0,gun:0,nod:0};
  let label='';
  // Report the first fault of each kind, so that one bad gun hides no other.
  const faults=new Map();
  const check=(ok,message)=>{const key=label+message.replace(/[\d.\/ ]+/g,'');if(!ok&&!faults.has(key))faults.set(key,label+' / '+message)};
  const bend=i=>THREE.MathUtils.radToDeg(a.set(0,0,1).applyQuaternion(sleeves[i].quaternion).angleTo(b.set(0,0,1).applyQuaternion(gloves[i].quaternion)));
  const loose=()=>scene.children.filter(o=>o.visible&&o.name==='Dropped magazine').length;
  const prior={state,seed:_seed,muted:_muted,step:_inStep};
  let root,last,lastTurn;
  function begin(i){
    releaseButtons();reset();
    const p=player,short=i>=BOW_SLOT;
    Object.assign(p,{x:0,z:8,yaw:0,pitch:0,time:2});p.y=floorY(p.x,p.z);
    for(const o of [...allies,...foes]){o.active=false;o.hp=0;o.model.root.visible=false}
    equipPlayer(p,short?0:i,short?i-BOW_SLOT:0);
    if(short){stow(p);p.returning=false}
    rememberPose(p);last=null;
  }
  // Two ticks to a frame, as the game draws at 60 Hz.
  function frame(key){
    if(key)_stepPressed.add(key);
    for(let k=0;k<2;k++){score+=STEP;rememberPose(player);updatePlayer(STEP);_stepPressed.clear();_stepClicks.clear()}
    draw(2*STEP,1);weapons.updateMatrixWorld(true);result.frames++;
    result.nod=Math.max(result.nod,Math.abs(player.pitchPunch));
    if(root){
      if(last){
        const slide=root.position.distanceTo(last),spin=root.quaternion.angleTo(lastTurn);
        result.gun=Math.max(result.gun,slide);
        // The twirls go round quickly on purpose. Everything else has weight.
        check(slide<34&&(spin<.3||player.inspect>=0),'gun jumped '+slide.toFixed(1)+' / '+spin.toFixed(2));
        gloves.forEach((g,i)=>{
          const moved=g.position.distanceTo(old[i]);
          if(moved>result.hand)result.hand=moved;
          check(moved<92,(i?'grip':'support')+' hand jumped '+moved.toFixed(1)+' at '+(player.loading||player.inspect).toFixed(3));
        });
      }
      last=(last||new V()).copy(root.position);lastTurn=(lastTurn||new THREE.Quaternion()).copy(root.quaternion);
      gloves.forEach((g,i)=>old[i].copy(g.position));
      const [l,r]=[bend(0),bend(1)];
      // A support hand at the belt is out of the frame and may bend further.
      const seen=gloves[0].position.y>-190;
      if(seen)result.support=Math.max(result.support,l);result.wrist=Math.max(result.wrist,r);
      check(l<(seen?86:102)&&r<72,'wrists '+l.toFixed(0)+' / '+r.toFixed(0)+' at '+(player.loading||player.inspect).toFixed(3));
    }
  }
  try{
    state='playing';_muted=_inStep=true;
    for(const [i,spec] of ladder.filter(g=>!g.arrow).entries()){
      const tube=!!spec.tube,wheel=!!spec.wheel;
      begin(i);root=null;for(let k=0;k<30;k++)frame();
      root=get(names[i]);label=spec.name;check(root&&root.visible,'not in hand');
      const mag=root.getObjectByName('Rifle magazine')||root.getObjectByName('magazine');
      const action=root.getObjectByName('Rifle action');
      seat.copy(mag.position);
      const home=what=>{if(!wheel&&!tube)check(mag.visible&&mag.position.distanceTo(seat)<.02,'magazine not home after '+what);if(action)check(Math.abs(action.position.z)<.02,'action open after '+what)};

      // Look it over from end to end. The magazine that leaves comes back.
      label=spec.name+' inspection';
      const rest=gloves[0].position.clone(),length=showOf(player).length;
      let far=0,drawn=0;
      frame('f');check(player.inspect>=0,'did not start');
      for(let k=0;k<length*60+4&&player.inspect>=0;k++){
        frame();far=Math.max(far,mag.position.distanceTo(seat));
        drawn=Math.max(drawn,action?Math.abs(action.position.z):0);
      }
      check(player.inspect<0,'did not end');
      for(let k=0;k<30;k++)frame();
      check([0,3,8,10,11].includes(i)?far>50:wheel||far<.02,'magazine moved '+far.toFixed(0));
      check([3,4,5,6,7].includes(i)?drawn>35:drawn<.02,'action drawn '+drawn.toFixed(0));
      check(gloves[0].position.distanceTo(rest)<14,'hands not back '+gloves[0].position.distanceTo(rest).toFixed(1));home('inspection');
      // Break it off half way through each part and go straight to a reload.
      for(const at of [.22,.45,.7]){
        label=spec.name+' broken off at '+at;player.mag=Math.max(1,spec.capacity>>1);
        frame('f');while(player.inspect>=0&&player.inspect<at)frame();
        _seed=5;frame('r');check(player.inspect<0&&player.reload>=0,'reload ignored');player.fumble=false;
        for(let k=0;k<700&&player.reload>=0;k++)frame();
        check(player.mag===spec.capacity,'not full');for(let k=0;k<24;k++)frame();home('broken inspection');
        player.reserve=spec.spares*spec.capacity;player.mags=tube?[]:Array(spec.spares).fill(spec.capacity);
      }
      for(const kind of ['partial','empty','missed'])if(!(kind==='missed'&&(tube||wheel))){
        label=spec.name+' '+kind;begin(i);for(let k=0;k<20;k++)frame();
        player.mag=kind==='empty'?0:Math.max(1,spec.capacity>>1);
        for(let k=0;k<4;k++)frame();
        frame('r');player.fumble=kind==='missed';
        const due=reloadLength(player);let time=0,dropped=0,stroke=0;
        for(;player.reload>=0&&time<9;time+=1/60){
          frame();dropped=Math.max(dropped,loose());
          if(wheel&&!root.getObjectByName('Spent cases').visible){
            // The brass departs while the extractor is still extended.
            // Check visibility through its parents, including the crane.
            let extractor;
            root.traverseVisible(o=>{if(o.name==='Extractor')extractor=o});
            check(extractor,'extractor vanished with the brass');
            if(extractor)stroke=Math.max(stroke,extractor.position.z);
          }
        }
        if(wheel)check(stroke>22&&root.getObjectByName('Extractor').position.z===0,'extractor stroke');
        if(!tube)check(Math.abs(time-due)<.05,'took '+time.toFixed(2)+' of '+due.toFixed(2));
        check(player.mag===spec.capacity,'loaded '+player.mag);
        // Spent ones fall. A magazine with rounds in it is kept.
        if(!wheel&&!tube)check(dropped===(kind==='partial'?0:1),'dropped '+dropped);
        for(let k=0;k<24;k++)frame();home(kind+' reload');
      }
    }
    if(faults.size)throw Error('Handwork: '+[...faults.values()].slice(0,24).join('; '));
    for(const k in result)result[k]=+result[k].toFixed(2);
    return result;
  }finally{
    releaseButtons();reset();state=prior.state;_seed=prior.seed;_muted=prior.muted;_inStep=prior.step;
  }
};
