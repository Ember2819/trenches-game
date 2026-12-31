// Exercise the live camera rig without a particular loadout menu or mission.
// All distances below the gun roots are millimetres.
window.checkArsenal=()=>{
  const check=(ok,reason)=>{if(!ok)throw Error('Arsenal / '+reason)};
  const previous={state,seed:_seed,muted:_muted,step:_inStep};
  const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4;
  const get=name=>weapons.getObjectByName(name),hand=get('Support glove'),sleeve=get('Left sleeve root');
  const guns=['Service carbine','Viper 9','Kestrel 7.62'].map(get);
  let frames=0,peak=0,slip=0,error=0;
  try{
    state='playing';_muted=_inStep=true;releaseButtons();
    for(const primary of [1,2,0]){
      reset();draw(.016,1);
      const gun=guns[primary],lens=gun.getObjectByName('Coated lens');
      const mag=gun.getObjectByName('Rifle magazine'),bolt=gun.getObjectByName('Rifle action');
      const s={...player,primary,weapon:0,time:1,mag:[30,32,20][primary],auto:primary!==2};
      const pose=(fields={},dt=1/120)=>{
        Object.assign(s,fields);s.time+=dt;
        rifle.update(dt,s);weapons.updateMatrixWorld(true);frames++;
        check(gun.visible&&guns.every(a=>a===gun||!a.visible),'primary selection');
      };
      pose();
      if(primary){
        const action=new THREE.Box3().setFromObject(bolt.clone(),true);
        check(action.min.x>0&&action.max.y<12&&action.max.z<-47,'stationary housing on moving action');
      }
      check(lens.material.uniforms.kind.value===primary,'optic');
      const save=gun.position.clone(),seated=mag.position.clone(),copy=rifle.preview(primary);
      const bounds=new THREE.Box3().setFromObject(copy,true);
      check(copy!==gun&&copy.visible&&save.equals(gun.position)&&copy.position.length()===0,'independent preview');
      check(bounds.min.z<[-530,-409,-683][primary]&&bounds.max.z>[264,206,293][primary],'complete profile');
      const q=new Q(),a=new V(),b=new V(),axis=new V(0,0,1);
      for(let i=0;i<=216;i++){
        pose({inspect:i/216},1/60);
        const bend=a.copy(axis).applyQuaternion(sleeve.quaternion).angleTo(b.copy(axis).applyQuaternion(hand.quaternion));
        peak=Math.max(peak,bend);
        if(i)check(q.angleTo(sleeve.quaternion)<.4,'elbow flipped');
        q.copy(sleeve.quaternion);
      }
      check(peak<1.06,'inspection wrist limit');
      pose({inspect:-1,ads:1,aiming:true});
      weaponCam.rotation.z=-.07;weaponCam.updateMatrixWorld();
      const ray=lens.getWorldPosition(a).project(weaponCam);
      error=Math.max(error,Math.hypot(ray.x,ray.y));
      check(error<.001&&lens.material.uniforms.brightness.value>.99,'sight zero');
      const cases=scene.getObjectByName(primary===1?'Spent pistol cases':'Spent rifle cases');
      const delay=[.015,.0111,.0192][primary];
      rifle.fire(0,primary);
      pose({kick:1},delay-.001);
      check(!cases.count&&bolt.position.z>32,'extraction');
      pose({},.0011);ejected.update(0);
      const m=new M();cases.getMatrixAt(0,m);
      check(cases.count===1&&Math.abs(m.determinant()-(primary===2?1.83:1))<.01,'brass size');
      pose({mag:0,empty:true,kick:0,ads:0,aiming:false},.18);
      check(bolt.position.z>40,'empty action');
      // Withdrawing the magazine, crossing to the pouch and raising the
      // replacement must leave the hand in a constant magazine-space pose.
      // An empty one is thrown out of the well instead, and the hand takes
      // hold of the next at the belt.
      const at=new V();
      for(const empty of [true,false]){
        ejected.clear();
        pose({reload:-1,mag:empty?0:7,empty},.18);
        const from=empty?86:46;
        for(let i=0;i<=265;i++){
          pose({reload:i/265},.01);
          if(i>=from&&i<=155){
            mag.worldToLocal(hand.getWorldPosition(a));
            if(i===from)at.copy(a);
            slip=Math.max(slip,a.distanceTo(at));
          }
          const out=scene.children.filter(o=>o.visible&&o.name==='Dropped magazine').length;
          if(i===28)check(mag.visible&&!out&&mag.position.equals(seated),'early release');
          if(i===34)check(mag.visible!==empty&&out===+empty,'spent magazine');
          if(i===82)check(mag.visible&&mag.position.distanceTo(seated)>450,'withdrawal');
          if(i===156)check(mag.position.distanceTo(seated)<.01,'insertion');
          if(i===202)check(bolt.position.z>40===empty,'premature release');
          if(i===214)check(!bolt.position.z,'catch');
        }
      }
      check(slip<.1,'magazine grip '+slip);
      ejected.clear();
      pose({reload:-1,mag:7,empty:false});
      for(const tick of [130,154,156,170])pose({reload:tick/440,fumble:true});
      ejected.update(.016);
      const drops=scene.children.filter(o=>o.visible&&o.name==='Dropped magazine');
      check(!mag.visible&&drops.length===1,'fumble handoff');
      check(drops[0].children.some(o=>o.isMesh&&mag.children.some(c=>c.geometry===o.geometry)),'wrong loose magazine');
      pose({reload:435/440});
      check(mag.visible&&mag.position.equals(seated),'replacement');
    }
    return {frames,maxWristDegrees:Math.round(peak*180/Math.PI),slip,error};
  }finally{
    releaseButtons();reset();state=previous.state;_seed=previous.seed;_muted=previous.muted;_inStep=previous.step;
  }
};
