// Sample the same skeleton that casts the operator's shadow. The world
// camera should only see the uniform below the carrier's lower edge.
window.checkOperator=()=>{
  const old={state,seed:_seed,muted:_muted,step:_inStep};
  const check=(ok,why)=>{if(!ok)throw Error('Operator / '+why)};
  const root=scene.getObjectByName('Operator'),legs=root.getObjectByName('Lower uniform');
  const band=root.getObjectByName('Belt and lower vest'),pistol=root.getObjectByName('Sidearm shadow');
  const body=legs.parent.children.find(m=>m.isSkinnedMesh&&m.userData.outfit!=null);
  const shoe=legs.skeleton.bones.find(b=>b.name==='LeftFoot'),pos=new THREE.Vector3();
  let frames=0,clearance=10;
  function pose(){
    const seed=_seed;
    draw(1/60,1);root.updateMatrixWorld(true);
    check(_seed===seed,'a visible operator advanced gameplay randomness');
    check(legs.skeleton===body.skeleton&&!body.layers.test(camera.layers),'duplicate upper body');
    check(root.visible&&body.layers.isEnabled(1),'missing operator shadow');
    check(pistol.visible===!!player.weapon&&pistol.layers.isEnabled(1)&&!pistol.layers.isEnabled(0),'sidearm silhouette');
    for(const bone of legs.skeleton.bones)check(bone.matrixWorld.elements.every(Number.isFinite),'invalid '+bone.name);
    if(band.visible){
      const p=band.geometry.attributes.position;
      for(let i=0;i<p.count;i+=8){
        pos.fromBufferAttribute(p,i).applyMatrix4(band.matrixWorld);
        clearance=Math.min(clearance,pos.distanceTo(camera.position));
      }
    }
    frames++;
  }
  function run(n){
    for(let j=0;j<n;j++){
      for(let k=0;k<2;k++){
        update(STEP);_stepPressed.clear();_stepClicks.clear();
      }
      pose();
    }
  }
  const world=o=>o.getWorldPosition(new THREE.Vector3());
  const gun=pistol.parent,head=root.getObjectByName('Head');
  const pair=part=>['Left','Right'].map(side=>root.getObjectByName(side+part));
  const toes=pair('ToeBase'),hands=pair('Hand');
  function peek(key){
    const from=world(head),feet=toes.map(world),grips=hands.map(o=>gun.worldToLocal(world(o)));
    const bore=gun.getWorldDirection(new THREE.Vector3());
    _held.set(key,key);run(15);_held.clear();
    const shift=world(head).sub(from),a=player.yaw;
    check((shift.x*Math.cos(a)-shift.z*Math.sin(a))*(key==='q'?-1:1)>.19,'head did not follow lean');
    check(gun.getWorldDirection(pos).angleTo(bore)<.035,'lean deflected barrel');
    for(let i=0;i<2;i++){
      check(world(toes[i]).distanceTo(feet[i])<.006,'lean moved planted toe');
      check(gun.worldToLocal(world(hands[i])).distanceTo(grips[i])<.012,'lean broke grip');
    }
    run(13);
  }
  function approach(x,z){
    reset();
    for(const a of actors)a.active=a.model.root.visible=false;
    Object.assign(player,{x,z,yaw:0,pitch:-1.36});rememberPose(player);run(4);
    _held.set('w','w');
  }
  try{
    releaseButtons();_stepPressed.clear();state='playing';_muted=_inStep=true;
    reset();
    for(const a of actors)a.active=a.model.root.visible=false;
    run(3);
    check(!legs.visible&&!band.visible,'lower body submitted at the horizon');
    player.pitch=-1.36;run(10);
    check(legs.visible&&band.visible,'no lower body when looking down');
    const rest=shoe.getWorldPosition(pos).y;
    _stepPressed.add('Space');run(12);
    const tuck=shoe.getWorldPosition(pos).y-rest-player.y;
    check(!player.ground&&tuck>.045,'jumping foot stayed flat');
    run(52);check(player.ground,'landing');
    peek('q');peek('e');
    _stepPressed.add('c');run(18);
    for(let j=0;j<65;j++){player.yaw+=.069;run(1)}
    check(clearance>camera.near,'vest entered lens');
    _stepPressed.add('Digit2');run(77);
    check(pistol.visible,'pistol shadow did not draw');
    peek('q');peek('e');
    _stepPressed.add('Digit1');run(77);
    check(!pistol.visible,'pistol shadow remained after stowing');
    _held.set('q','q');run(16);
    const leaning=world(head);
    wound(player,130,foes[0]);run(1);
    check(downTime>0&&world(head).distanceTo(leaning)<.09,'lean snapped on impact');
    run(21);check(!legs.visible&&!band.visible,'vest obscured fall');

    approach(3.9,19.3);_stepPressed.add('Space');run(22);
    check(player.mantle?.hand&&camera.position.y-world(band).y>.38,'knees rose through chest mount');
    _held.clear();
    approach(9,-8.03);remaining=0;
    const last=toes.map(o=>world(o).y);
    let rise=0;
    for(let i=0;i<32;i++){
      run(1);
      toes.forEach((o,j)=>{
        const y=world(o).y;rise=Math.max(rise,Math.abs(y-last[j]));last[j]=y;
      });
    }
    check(player.stair&&player.y>.3&&rise<.19,'first riser snapped a boot '+rise);
    _held.clear();
    evacuation=.3;operator.update(player,1/60,1);
    check(!root.visible,'duplicate figure while boarding');
    return {frames,clearance,tuck,rise};
  }finally{
    releaseButtons();_stepPressed.clear();reset();
    state=old.state;_seed=old.seed;_muted=old.muted;_inStep=old.step;
  }
};
