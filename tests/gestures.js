// Read the final sleeve and glove transforms. A beautiful keyframe can hide
// a wrist that folds backwards between two otherwise plausible grasps.
window.checkGestures=()=>{
  const check=(condition,error)=>{if(!condition)throw Error('gestures / '+error)};
  _inStep=true;_muted=true;state='playing';releaseButtons();reset();
  const rig=name=>weapons.getObjectByName(name);
  const left=rig('Left sleeve root'),right=rig('Right sleeve root');
  const glove=rig('Support glove'),grip=rig('Grip glove');
  const dressing=rig('Field dressing'),rifleRoot=rig('Service carbine');
  const a=new THREE.Vector3(),b=new THREE.Vector3();
  const bend=(s,g)=>a.set(0,0,1).applyQuaternion(s.quaternion).angleTo(b.set(0,0,1).applyQuaternion(g.quaternion))*180/Math.PI;
  let supportBend=0,frames=0,peak=0,minSpace=1000,portView=0;
  function step(n,button,inspect=false){
    if(button)_stepPressed.add(button);
    for(let i=0;i<n;i++){
      score+=STEP;
      rememberPose(player);updatePlayer(STEP);
      _stepPressed.clear();_stepClicks.clear();
      if(i%2===0||i===n-1){
        draw(STEP*(i===0||i===n-1?1:2),1);
        frames++;
        if(inspect){
          if(!player.weapon){
            minSpace=Math.min(minSpace,right.position.x-left.position.x);
            if(player.inspect>.62&&player.inspect<.84){
              const ray=a.set(14.6,2.1,-131).applyQuaternion(rifleRoot.quaternion).add(rifleRoot.position);
              const port=b.set(1,0,0).applyQuaternion(rifleRoot.quaternion);
              portView=Math.max(portView,-ray.normalize().dot(port));
            }
          }
          peak=Math.max(peak,bend(left,glove),bend(right,grip));
        }
      }
    }
  }
  for(let i=0;i<2;i++){
    reset();if(i){stow(player);player.returning=false}
    step(48);
    if(!i){
      // Local millimetres from the camera. Keep the elbow back and down
      // as the web of the glove wraps around the near end of the rail.
      const w=left.position,forearm=a.set(0,0,1).applyQuaternion(left.quaternion);
      check(w.x<-3&&w.y>-136&&w.z>-425,'support hand close to chest');
      check(forearm.z>.5&&forearm.y<-.24,'elbow tucked below wrist');
      supportBend=bend(left,glove);
      check(supportBend<40&&bend(right,grip)<27,'resting wrist strain');
    }
    step(Math.ceil(showOf(player).length/STEP)+2,'f',true);
    check(player.inspect<0,'inspect completed');
    if(!i){
      check(peak<62&&minSpace>40,'comfortable rifle check '+peak+' / '+minSpace);
      check(portView>.6,'port turns toward the camera');
    }
    step(153,'f');
    rightDown=true;step(84);
    check(player.inspect<0&&player.ads>.98,'return to sight');
    rightDown=false;step(48);
  }
  check(peak<69&&minSpace>20,'wrist limits and hand order');
  reset();step(32);check(!dressing.visible,'bare sleeve');
  player.hp=33;
  _held.set('KeyH','h');step(165);
  check(dressing.visible&&player.med===2&&!rifleRoot.visible,'apply and lower rifle');
  wound(player,3,foes[0]);_held.clear();step(48);
  check(!player.heal&&player.med===2&&!dressing.visible&&rifleRoot.visible,'interrupt on hit');
  _held.set('KeyH','h');step(201);_held.clear();step(42);
  check(player.med===2&&player.hp===30&&!dressing.visible,'release early');
  _held.set('KeyH','h');step(262);_held.clear();step(43);
  check(player.hp===88&&player.med===1&&dressing.visible&&rifleRoot.visible,'dressed');
  step(140,'Digit2');
  check(player.weapon===1&&dressing.visible,'persist with sidearm');
  reset();step(4);
  check(!dressing.visible&&player.med===2,'fresh sleeve');
  _inStep=false;
  return {frames,portView:+portView.toFixed(2),supportBend:+supportBend.toFixed(1),maxBend:+peak.toFixed(1),minWristSeparation:+minSpace.toFixed(1)};
};
