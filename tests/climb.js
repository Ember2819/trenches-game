// Check the handoff from the weapon camera to a real surface during a vault.
window.checkClimb=()=>{
  const check=(ok,text)=>{if(!ok)throw Error('Climb / '+text)};
  const seed=_seed,muted=_muted,stepping=_inStep;
  const ledges=[[0,3.9,19.3,.96],[0,3.82,10.9,1.4],[0,2.1,6,.99],
    [0,-5.7,19.75,1.539],[1,8.5,2.08,.88],[3,-2.5,-1.4,.68],[4,6,2.84,1.598]];
  const sleeve=weapons.getObjectByName('Left sleeve root'),palm=weapons.getObjectByName('Support glove');
  const shadow=scene.getObjectByName('Palm contact');
  const v=new THREE.Vector3(),w=new THREE.Vector3(),axis=new THREE.Vector3();
  let frames=0,landings=0,bend=0;
  for(const [floor,x,z,height] of ledges)for(const yaw of [-.66,0,.72])for(const pistol of [0,1]){
    _seed=2;_muted=_inStep=true;releaseButtons();_stepPressed.clear();state='playing';
    reset();enter(floor);
    for(const a of actors)a.active=a.model.root.visible=false;
    const p=player;
    Object.assign(p,{x,z,yaw,pitch:-.18});rememberPose(p);
    if(pistol){stow(p);p.returning=false}
    p.mag--;
    _held.set('KeyW','w');_stepPressed.add('Space');
    let contacts=0,n=0;
    do{
      if(n===5){_held.clear();_stepPressed.add('r');_stepPressed.add('f')}
      update(STEP);_stepPressed.clear();update(STEP);
      draw(2*STEP,1);frames++;
      check(plan.fits(p.x,p.z,p.y,.238,1.72),'entered obstacle');
      check(p.inspect<0&&p.reload<0,'occupied hand');
      v.set(0,0,1).applyQuaternion(sleeve.quaternion);w.set(0,0,1).applyQuaternion(palm.quaternion);
      bend=Math.max(bend,v.angleTo(w)*180/Math.PI);
      if(p.mantle){
        const m=p.mantle,t=m.time/m.duration;
        check(m.hand&&p.weapon===pistol,'no handhold');
        if(t>.3&&t<.475){
          contacts++;
          check(shadow.visible&&Math.abs(shadow.position.y-height)<.011,'missing contact');
          check(plan.support(m.hand.x,m.hand.z,height+.01,0)===m.hand.y-.002,'air under palm');
          check(weaponCam.near===camera.near,'depth pass');
          axis.set(0,1,0).applyQuaternion(palm.quaternion).applyQuaternion(weaponCam.quaternion.clone().invert()).applyQuaternion(camera.quaternion);
          check(axis.y<-.84,'palm rotated off surface');
        }
      }
    }while(p.mantle&&n++<80);
    check(contacts>3&&p.ground&&Math.abs(p.y-height)<.002&&!shadow.visible&&!p.fold,'landing');
    landings++;
  }
  check(bend<65,'wrist angle');
  reset();releaseButtons();_seed=seed;_muted=muted;_inStep=stepping;
  return {landings,frames,maxBend:+bend.toFixed(1)};
};
