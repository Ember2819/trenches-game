// Run inside a disposable build. The host simulation and the renderer are
// stepped separately, so no background frame loop competes with the test.
window.dropTest=(()=>{
  const assert=(yes,why)=>{if(!yes)throw Error('Dead Drop / '+why)};
  function start(site,seed=402,active=false,dark=false){
    _muted=_inStep=true;releaseButtons();
    chooseOperation(DEAD_DROP,site);selection.primary=0;selection.secondary=0;
    selection.bots=true;afterDark.value=+dark;_seed=seed;
    reset();show('playing');
    if(!active)for(const a of allies)a.active=a.model.root.visible=false;
    assert(mode===DEAD_DROP&&theatre===site&&level===0,'deployment');
    assert(battle.goal&&battle.ranking().length===5,'radio and four opponents');
    return battle.drop;
  }
  function move(p){
    Object.assign(player,{x:p.x,z:p.z,y:0,hp:100,walk:0,sprint:0,crouch:0,pitch:0});
    rememberPose(player);mountCamera(player);
  }
  function clock(sec){
    for(let i=0;i<Math.round(sec/STEP)&&state==='playing';i++){
      score+=STEP;elapsed+=STEP;player.time+=STEP;
      battle.step(STEP);
    }
  }
  function link(subject=player){
    const goal=battle.goal;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=goal.x+1.42*Math.sin(a),z=goal.z+1.42*Math.cos(a);
      if(plan.pass(x,z,.31)&&plan.sees({x,z},goal,1.2,1.03)){
        if(subject===player)move({x,z});
        else Object.assign(subject,{x,z,y:0});
        return;
      }
    }
    throw Error('No open face on radio');
  }
  function test(site){
    const drop=start(site),name=locations[site].name;
    const fixtures=suppression.units.map(b=>[b.x,b.z,b.nx,b.nz].map(n=>+n.toFixed(3)));
    assert(fixtures.length>=3,name+' fire protection');
    for(let n=1;n<=3;n++){
      move(drop.site);clock(.63);assert(drop.carrying,name+' pickup '+n);
      assert(!fpv.ready(player),name+' carrier cannot fly');
      link();clock(.55);assert(battle.phase>.3&&battle.phase<.5,name+' upload');
      if(n===1){
        const snap=battle.pack();
        battle.receive(JSON.parse(JSON.stringify(snap)));
        assert(drop.carrying&&battle.phase>.3,'network snapshot');
        move(battle.spawns.find(p=>dist(p,battle.goal)>4));
        clock(.05);assert(battle.phase===0,'stepping off radio');
        link();
      }
      clock(1.51);
      assert(battle.ranking()[0].uploads===n,name+' scored '+n);
      if(n!==3){assert(drop.transfer,'scoring lock');clock(2.68)}
    }
    assert(state==='won'&&battle.winner===0&&!kills,name+' win without eliminations');
    assert($('rank-rows').textContent.includes(' 3 '),'scoreboard');
    assert($('rank-rows').querySelector('.own-place')?.textContent.includes(' 3 ')&&
      $('rank-head').textContent.includes('UPLOADS'),'local result and column title');
    assert(/3 carries.*Fastest delivery/.test($('over-best').textContent),'personal recap');
    start(site,121);
    score=missionTime()-.01;clock(.1);
    assert(state==='playing'&&battle.pack()[1]===1,name+' overtime tie');
    move(drop.site);clock(.6);link();clock(1.55);
    assert(state==='won'&&battle.winner===0&&battle.ranking()[0].uploads===1,'overtime delivery');
    return {name,fixtures};
  }
  function chase(site,solo=false){
    const drop=start(site,761,true);
    // Follow an unopposed courier separately from a complete firefight.
    // A case must be reachable without test code moving the bot.
    if(solo)for(const a of allies.slice(1))a.active=a.model.root.visible=false;
    player.safeUntil=500;
    const swaps=[];
    let who=-1;
    for(let i=0;i<(solo?32:24)/STEP&&state==='playing';i++){
      update(STEP);
      if(who!==drop.carrier){who=drop.carrier;swaps.push([+score.toFixed(2),who])}
      if(battle.ranking()[0].uploads)break;
    }
    const deliveries=battle.ranking()[0].uploads;
    assert(swaps.length||deliveries,locations[site].name+' bot pickup');
    if(solo)assert(deliveries,locations[site].name+' unopposed courier');
    return {map:locations[site].name,solo,swaps,deliveries};
  }
  // Run the real room handlers twice in one page. Only the socket is
  // replaced. The guest plays back the lead's actual JSON world messages.
  function room(){
    const Native=window.WebSocket;
    const roster={names:['Lead','Runner',null,null,null],picks:[0,1,0,0,0],
      backups:[0,1,0,0,0],mode:DEAD_DROP,site:METRO,bots:false,night:false,seed:918,round:7};
    let socket;
    class Cable {
      static OPEN=1;
      constructor(){socket=this;this.readyState=1;this.out=[]}
      send(data){this.out.push(JSON.parse(data))}
      accept(packet){this.onmessage({data:JSON.stringify(packet)})}
      close(){this.readyState=3}
    }
    function join(id){
      show('title');$('join-lan').click();socket.onopen();
      socket.accept({...roster,t:'roster',id,invite:'in-memory'});
      socket.accept({...roster,t:'start'});
      assert(lan.live&&lan.seat===id&&battle.ranking().length===2,'seats');
      _muted=_inStep=true;
    }
    const results={};
    try{
      window.WebSocket=Cable;
      join(0);
      const drop=battle.drop,runner=lan.participant(1);
      const take=()=>{
        Object.assign(runner,drop.site,{y:0});
        clock(.63);lan.publish(true);assert(drop.carrier===1,'runner picked up');
      };
      move(drop.site);clock(.64);lan.publish(true);
      assert(drop.carrying,'lead has case');
      link();clock(.58);lan.publish(true);
      drop.release(0);
      move(battle.spawns.find(p=>dist(p,drop.site)>6));lan.publish(true);
      take();
      const b=suppression.units[0];
      suppression.hit({x:b.cx,y:b.y,z:b.cz,dx:-b.nx,dy:0,dz:-b.nz},1.8);
      for(let i=0;i<3;i++){
        if(i){clock(2.71);lan.publish(true);take()}
        link(runner);clock(.66);lan.publish(true);
        clock(.86);lan.publish(true);
      }
      assert(state==='over'&&battle.winner===1&&$('next-map').hidden,'host saw loss');
      const stream=socket.out.filter(m=>m.t==='world'||m.t==='end');
      lan.disconnect();
      join(1);
      let lead=false,steal=false,stopped=false,upload=false,canister=false;
      for(const packet of stream){
        socket.accept(packet);
        if(packet.t!=='world')continue;
        const [index,phase,carrier]=packet.match[7];
        assert(battle.pack()[7][0]===index,'serial');
        if(phase===1&&carrier===0){
          lead=drop.holder(lan.participant(0))&&!drop.carrying;
          if(battle.phase>0){battle.hud(false);stopped=$('zone-text').textContent.includes('STOP UPLOAD')}
        }
        if(phase===1&&carrier===1){
          steal=drop.carrying&&drop.holder(player)&&!fpv.ready(player);
          if(battle.phase>0){battle.hud(false);upload||=$('zone-text').textContent.includes('UPLOADING')}
        }
        canister||=suppression.units[0].at>=0;
      }
      Object.assign(results,{worlds:stream.length-1,lead,stopped,steal,upload,canister,
        win:state==='won'&&battle.winner===1&&$('next-map').hidden,points:$('end-rescue').textContent});
      assert(lead&&stopped&&steal&&upload&&canister&&results.win&&results.points==='3',JSON.stringify(results));
      return results;
    }finally{
      if(lan.connected())lan.disconnect();
      window.WebSocket=Native;
    }
  }
  function tour(){
    const order=[],kit=()=>[selection.primary,selection.secondary,selection.knife,selection.bots,afterDark.value].join(',');
    start(METRO,573,false,true);
    const expected=kit(),button=$('next-map');
    for(let i=0;i<4;i++){
      order.push(theatre);
      const next=fieldSites[(fieldSites.indexOf(theatre)+1)%fieldSites.length];
      finish(false,'Test complete');
      assert(!button.hidden&&button.textContent.endsWith(locations[next].name.toUpperCase()),'next map caption');
      button.click();
      assert(state==='playing'&&theatre===next&&mode===DEAD_DROP,'quick replay');
      assert(kit()===expected,'retain kit and light');
      assert(!battle.ranking().some(s=>s.uploads||s.deaths||s.kills),'score reset');
      assert(!battle.drop.carrying&&score===0,'new objective');
    }
    assert(new Set(order).size===4&&theatre===METRO,'one round per field site');
    chooseOperation(RESCUE,DISTRICT);reset();show('playing');finish(false,'Test complete');
    assert(button.hidden,'no change on fixed operation');
    return order;
  }
  function full(site,seed=761){
    const drop=start(site,seed,true);
    player.safeUntil=999;
    let handoffs=0,last=-1,points=0,goals=[];
    for(let i=0;i<380/STEP&&state==='playing';i++){
      update(STEP);
      if(last!==drop.carrier){
        last=drop.carrier;
        if(last>0)handoffs++;
      }
      if(i%24===0||state!=='playing'){
        const n=battle.ranking().reduce((count,x)=>count+x.uploads,0);
        if(n>points)goals.push(Math.round(score));
        points=n;
      }
    }
    const stats=battle.ranking().map(({id,uploads,kills,deaths})=>[id,uploads,kills,deaths]);
    const result={map:locations[site].name,seed,handOffs:handoffs,goals,time:+score.toFixed(2),stats,winner:battle.winner};
    assert(state!=='playing'&&battle.winner>0&&points>0,JSON.stringify(result));
    return result;
  }
  function face(p,y=1.1,range=2,preferred=.15){
    let best=-Infinity,spot=null;
    for(let i=0;i<24;i++){
      const a=preferred+i*Math.PI/12,x=p.x+range*Math.sin(a),z=p.z+range*Math.cos(a);
      if(!plan.pass(x,z,.305)||!plan.sees({x,z},p,1.46,y))continue;
      const m=Math.cos(a-preferred);
      if(m>best){spot={x,z};best=m}
    }
    assert(spot,'visible approach');
    move(spot);player.yaw=angle(spot,p);player.pitch=Math.atan2(y-1.49,range)-.023;
    rememberPose(player);mountCamera(player);
  }
  function shot(which,site=METRO){
    const dark=which.startsWith('night-');
    if(dark)which=which.slice(6);
    const drop=start(site,402,false,dark);
    clock(1.8);
    const bag=scene.getObjectByName('Flight recorder'),box={...drop.site};
    if(which==='case')face(box,.22,1.83);
    if(which==='grab'||which==='deliver'){
      move(box);clock(.36);player.pitch=-.12;player.yaw=angle(box,battle.goal);
      if(which==='deliver'){link();player.pitch=-.31;player.yaw=angle(player,battle.goal);clock(.86)}
      rememberPose(player);mountCamera(player);
    }
    if(which==='carry'){
      const a=allies[0];Object.assign(a,box,{active:true,yaw:0,walk:0,aim:.82,hp:100});rememberPose(a);
      clock(.48);face(box,1.18,2.13);
      a.yaw=angle(player,box);rememberPose(a);a.model.resetPose(a);
      assert(drop.carrier===1,'rival pickup');
    }
    if(which==='bottle'||which==='fog'){
      const b=suppression.units[0];
      face(b,b.y,2.55,Math.atan2(b.nx,b.nz));
      assert(suppression.hint(player),'aim at canister');
      if(which==='fog'){
        suppression.hit({x:b.cx,y:b.y,z:b.cz,dx:-b.nx,dy:0,dz:-b.nz},1.8);clock(.8);
        assert(b.at>=0,'fog released');
        face(b,1.2,3.47,Math.atan2(b.nx,b.nz));
      }
    }
    if(which==='dial'){
      clock(22.4);
      face({x:0,z:20.666},4.56,4.5,Math.PI);
    }
    if(which==='departures'){
      clock(4.6);
      // The collision box is 7 mm deeper than the printed panel.
      face({x:3.14,z:7.17},2.997,2.85,0);
    }
    if(which==='train'){
      move({x:0,z:4.99});player.yaw=0;player.pitch=.023;
      arenas.active.jostle(.14,1.68,3.15,7);rememberPose(player);mountCamera(player);
    }
    for(let i=0;i<3;i++)draw(1/30,1);
    hud();renderLayers(1/30);
    assert(!weapons.getObjectByName('Field dressing')?.visible,'no phantom dressing');
    if(which==='grab')assert(weapons.getObjectByName('Flight recorder')?.visible,'pickup on camera');
    if(which==='carry')assert(bag.visible&&Math.abs(bag.position.y-1.25)<.45,'pack fit');
    if(which==='dial'||which==='departures'){
      const u=arenas.active.slices[0].material.uniforms;
      if(which==='dial'){
        const local=localTimes()[afterDark.value].seconds+Math.floor(score);
        for(const [i,period] of [43200,3600,60].entries()){
          const hand=u.hands.value[i],angle=local*Math.PI*2/period;
          assert(Math.abs(hand.x-Math.sin(angle))+Math.abs(hand.y-Math.cos(angle))<.001,'clock hand '+i);
        }
      }else assert(u.boardShift.value===60,'next board message');
    }
    assert(!renderer.getContext().getError(),'WebGL');
    assert(Number.isFinite(camera.fov+lens.exposure.value),'valid lens');
    return renderer.domElement.toDataURL('image/jpeg',.925).split(',')[1];
  }
  function view(key){
    const [type,site,yaw,pitch,x,z,at]={
      convoy:[AMBUSH,PASS,0,0,0,0,3.78],
      clinic:[DEAD_DROP,DISTRICT,.06,.16,0,19.5],
      ashline:[DEAD_DROP,ASHLINE,.09,.17,0,17.7],
      storm:[DEAD_DROP,RIG,-.66,.15,9,8.2],
      freighter:[BOARDING,COAST,0,0,0,0,1.5]
    }[key];
    if(type===DEAD_DROP){
      start(site);clock(2.25);move({x,z});
      player.yaw=yaw; player.pitch=pitch;rememberPose(player);mountCamera(player);
    }else{
      releaseButtons();chooseOperation(type,site);afterDark.value=+(type===AMBUSH);
      reset();show('playing');_muted=_inStep=true;
      for(let i=0;i<at/STEP;i++)update(STEP);
      assert(!suppression.units.length,'cases and canisters reset');
    }
    for(let i=0;i<3;i++)draw(1/30,1);
    hud();renderLayers(1/30);
    const objects=new Set();
    scene.traverseVisible(mesh=>objects.add(mesh.name));
    if(type!==DEAD_DROP){
      for(const name of ['Flight recorder','Wall suppression units','Fire suppression fog'])
        assert(!objects.has(name),'lingering '+name);
      assert(!weapons.getObjectByName('Flight recorder')?.visible,'lingering case in hand');
    }
    const expected={clinic:'Clinic awning',ashline:'Signal wire ties',storm:'Marine radar',freighter:'Marine radar'}[key];
    if(expected)assert(objects.has(expected),'missing '+expected);
    assert(!renderer.getContext().getError(),'WebGL on '+key);
    return renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1];
  }
  return {start,test,chase,shot,view,full,tour,room};
})();
