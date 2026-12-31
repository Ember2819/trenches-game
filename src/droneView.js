  /*@@include(droneCamera.js)*/
  const read=$('fpv'),horizon=$('fpv-roll');
  function displayFeed(d){
    if(read.hidden===!!d){
      read.hidden=!d;
      document.body.classList.toggle('airborne',!!d);
    }
    if(!d)return;
    const volts=(19.5+5.7*Math.max(0,d.battery)/endurance).toFixed(1);
    readout('fpv-power',volts+'V   '+Math.max(0,Math.ceil(d.battery))+'s');
    readout('fpv-signal',(chase?'CHASE':'FPV  '+Math.round((1-noise)*100)+'%')+'   ·   CASES '+left(lan.watching?squad.find(a=>a.drone===d):player));
    readout('fpv-range','H '+(d.alt||0).toFixed(1)+'m   '+Math.round(hypot(d.vx,d.vy,d.vz)*3.6)+' km/h   '+Math.round(hypot(d.x-d.cx,d.z-d.cz))+'m OUT');
    readout('fpv-mode',diving(d)?'DIVE ARMED':d.t-d.tap<.42?'BUMP':'KITE / 04');
    read.classList.toggle('low',d.battery<5);
  }
  function view(p,dt,alpha){
    const d=p.drone;
    if(dropout>0)dropout=Math.max(0,dropout-dt);
    lens.radio.value=dropout*4;
    if(!flying(d)&&!read.hidden){displayFeed(null);weapons.visible=true}
    if(!d)return;
    const t=d.t;
    if(!flying(d)){
      const set=u(t,.3,1.121)-u(t,2.51,3.45),lift=u(t,2.92,3.79);
      d.eye=Math.min(mix(d.low?1:1.48,.591,set)+.009*sin(6*t),d.headroom??=plan.shot(p.x,d.base+.31,p.z,0,1,0,1.3)+.14);
      d.viewPitch=mix(camera.rotation.x,-.63-.16*set+.238*lift,u(t,.03,.61));
      const b=u(t,.02,.31);
      camera.position.y=mix(camera.position.y,d.base+d.eye,b);
      camera.rotation.set(d.viewPitch,p.yaw,.021*sin(7*t)*(1-lift),'YXZ');
      weaponCam.rotation.set(0,0,0);weaponCam.position.y=0;
      return;
    }
    weapons.visible=false;
    const lag=(1-alpha)*STEP;
    eye.set(d.x-lag*d.vx,d.y-lag*d.vy,d.z-lag*d.vz);
    camera.position.copy(eye);
    const shake=(.0016+.002*abs(d.up))*prefs.motion,k=bump(d)*prefs.motion;
    if(chase){
      camera.rotation.set(d.pitch-.047+.022*k,d.yaw,.067*d.roll,'YXZ');
      follow(d,dt);
    }else{
      camera.rotation.set(d.pitch+d.tilt*.14+shake*cos(91*t),d.yaw,d.roll*.47+shake*sin(109*t)+.14*k,'YXZ');
    }
    if(signalAt<=score){
      const x=p.x-d.x,y=chest(p)-d.y,z=p.z-d.z;
      const wall=plan.shot(d.x,d.y,d.z,x,y,z,1,true)<1;
      noise=clamp(.036+.47*u(hypot(x,y,z),5,48)+(wall?.325:0),.03,.91);
      signalAt=score+.094;
      d.alt=plan.shot(d.x,d.y,d.z,0,-1,0,15);
    }
    lens.radio.value=chase?0:clamp(noise+2.2*Math.max(0,launchAt+.24-t),.03,.96);
    displayFeed(d);
  }
  function world(){
    for(let i=0;i<squad.length;i++){
      const a=squad[i],d=a.drone;
      if(!d)continue;
      let v=tracks.get(i);
      if(!v){
        v=rifle.droneKit.copy();
        v.root.traverse(m=>{
          if(m.material?.isMeshPhongMaterial&&m.material.vertexColors){
            m.layers.enable(1);m.receiveShadow=true;lightSurface(m);
          }
        });
        tracks.set(i,v);scene.add(v.root);
      }
      d.controller=v.tx;d.case=v.base;
      const local=a===player||lan.observing(a),live=flying(d);
      v.root.visible=!local||live;
      // The clone starts with the tilt of the chest lens from launch.
      v.root.position.set(d.cx,d.base,d.cz);v.root.rotation.set(0,d.heading,0);
      rifle.droneKit.animate(v,d);
      v.tx.visible=(!local||live)&&d.t>=2.63;
      if(live){
        if(local)sight(d);
        const at=local?eye:d;
        v.quad.visible=!local||chase&&d.arm>.26;
        const x=(at.x-d.cx)*1000,z=(at.z-d.cz)*1000,s=sin(d.heading),c=cos(d.heading);
        v.quad.position.set(c*x-s*z,(at.y-d.base)*1000,c*z+s*x);
        v.quad.rotation.set(d.tilt+.16*bump(d),d.yaw-d.heading,d.roll+.28*bump(d),'YXZ');
        // The world otherwise refreshes only every other shadow pass.
        v.root.updateMatrixWorld();
      }
    }
  }
  function pilot(d,frame){
    if(!d?.controller||d.t<.28)return false;
    const tx=d.controller;
    if(tx.parent!==frame){frame.add(tx);tx.scale.setScalar(.001)}
    const up=u(d.t,2.56,3.4);
    tx.position.set(0,.035+.215*up,-.33);
    tx.rotation.set(.4,0,0);
    return true;
  }
  function poseHand(s,k,p,q,body,frame){

    const d=s.drone,t=d.t,touch=u(t,1.23,1.64),lift=u(t,1.98,2.28),up=u(t,2.3,2.76);
    p.set(k*(299-175*touch),155+34*touch+219*lift,31+218*touch-110*lift)
      .applyQuaternion(d.case.quaternion).add(d.case.position).multiplyScalar(.001);
    p.z-=.53;p.y+=d.base-s.y;
    // The targets above are relative to the boots. Both arm solvers take
    // points in the moving chest frame, including the lean over the lid.
    p.sub(body.position).applyQuaternion(q.copy(body.quaternion).invert())
      .sub(frame.position).applyQuaternion(q.copy(frame.quaternion).invert());
    p.lerp(holdAt.copy(d.controller.position).add(offset.set(k*.13,.024,.066)),up);
    q.setFromEuler(turn.set(-.42+.31*touch-.42*up,-.18*k,-.17*k));
  }
  const holdAt=new T.Vector3(),offset=new T.Vector3(),turn=new T.Euler();
