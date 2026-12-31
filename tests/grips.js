// Check the animated bones in weapon space. A correct pose at the origin can
// still come apart once the chest, barrel and support shoulder start moving.
window.checkGrips=()=>{
  const check=(value,msg)=>{if(!value)throw Error('grip / '+msg)};
  state='playing';_muted=true;_inStep=true;reset();
  const V=THREE.Vector3;
  const triggers=[[1,-69,-344],[4,-58,-330],[3,-61,-332],[2,-51,-310],[3,-56,-325]];
  let frames=0,slip=0,reach=0;
  for(const [i,a] of [allies[0],...foes.slice(0,4)].entries()){
    const {model:m}=a,{root}=m;
    const s={...a,x:0,y:0,z:7.5,yaw:0,pitch:0,phase:0,time:8,aim:1,walk:0,reload:-1,crouch:0};
    root.visible=root.matrixWorldAutoUpdate=true;root.position.set(0,0,s.z);root.rotation.y=0;
    camera.position.set(0,1.5,9);
    m.resetPose(s);
    let gun;
    root.traverse(o=>{if(o.isSprite&&o.position.z<-.6)gun=o.parent});
    const local=name=>gun.worldToLocal(root.getObjectByName(name).getWorldPosition(new V()));
    function pose(p){
      Object.assign(s,p);s.time+=.025;
      m.update(.025,s);root.updateMatrixWorld(true);frames++;
    }
    pose({aim:1});
    const right=local('RightHand'),left=local('LeftHand'),tips=local('LeftTips');
    const tip=local('RightTip'),trigger=new V(...triggers[i]).multiplyScalar(.001);
    reach=Math.max(reach,tip.distanceTo(trigger));
    check(tip.distanceTo(trigger)<.018,'trigger '+i);
    let travel=0,prev=tip;
    for(let j=0;j<=24;j++){
      pose({aim:1-.18*j/24,pitch:.25*Math.sin(j*.26),crouch:j/24});
      const pos=local('RightTip');
      slip=Math.max(slip,right.distanceTo(local('RightHand')),left.distanceTo(local('LeftHand')),tips.distanceTo(local('LeftTips')));
      travel+=prev.distanceTo(pos);prev=pos;
    }
    check(prev.x>tip.x+.006&&prev.y>tip.y+.009&&travel<.085,'lift clear '+i);
    if(i===4){
      const body=gun.children.find(o=>o.isMesh);
      const length=()=>Math.min(body.geometry.index.count,body.geometry.drawRange.count);
      let drawn=length();
      for(let rounds=7;rounds>=0;rounds--){
        pose({rounds});
        check(length()<drawn,'belt at '+rounds);drawn=length();
      }
      const reload=root.getObjectByName('Reload');
      pose({reload:.19});
      const empty=reload.geometry.index.count;
      check(reload.visible,'empty drum');
      pose({reload:.58});
      check(reload.visible&&reload.geometry.index.count>empty,'spare with belt');
      pose({reload:.73});
      check(!reload.visible&&length()>drawn,'refilled drum');
    }
  }
  check(slip<.003,'palm contact '+slip);
  // The entire magazine has to follow the hand. The two thin
  // inserts are disconnected from the shell and easy to strand in midair.
  const {detail:[gun],loose}=squadWeapon();
  for(const [full,open] of [[gun.near,gun.open],[gun.far,gun.farOpen]]){
    const v=full.attributes.position,p=new V(),n=open.drawRange.count;
    check(n>0&&n<full.index.count,'magazine partition');
    for(let k=0;k<full.index.count;k++){
      p.fromBufferAttribute(v,full.index.getX(k));
      if(p.z<-.37&&p.z>-.475&&p.y<-.099)check(k>=n,'material under open well');
      if(k>=n){
        check(p.z<-.37&&p.z>-.475&&p.y<-.016,'receiver torn out');
        if(full===gun.near)check(loose.geometry.index.getX(k-n)===full.index.getX(k),'detached face');
      }
    }
  }
  reset();_inStep=false;state='over';
  return {frames,slip,reach};
};
