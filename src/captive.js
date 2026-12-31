  // Fitted heads, hands and eyes share a single skin.
  function fitCivilian(mesh,small){
    const geo=mesh.geometry=skinGeometry(mesh.geometry),p=geo.attributes.position.clone();
    geo.setAttribute('position',p);
    return eyeRig(mesh,p,small);
  }

  /*@@include(portrait.js)*/

  // A loosely curled hand straightens in a stagger as weight comes off the
  // wrist. Each local X runs across its knuckle, mirrored for the other hand.
  function civilianFingers(mesh,side,rest){
    const bones=mesh.skeleton.bones,prefix=side===1?'Right':'Left';
    const base=new V(1,0,0),cross=new V(0,0,1);
    const joints=[];
    for(const [finger,name] of ['Index','Middle','Ring','Pinky','Thumb'].entries()){
      const thumb=finger===4;
      for(let k=0;k<3;k++){
        const bone=bones.find(b=>b.name===prefix+name+(k+1));
        const angle=thumb?[.14,.34,.4][k]:[.9,1.33,.8][k]*(.88+.069*finger);
        const spread=thumb?-.39:(1.32-finger)*.047;
        const open=bone.quaternion.clone(),closed=bone.quaternion.clone();
        if(!k){
          open.multiply(new Quat().setFromAxisAngle(cross,spread*side));
          closed.multiply(new Quat().setFromAxisAngle(cross,spread*side*(thumb?1.7:.22)));
        }
        closed.multiply(new Quat().setFromAxisAngle(base,angle));
        joints.push({bone,open,closed});
      }
    }
    // Finger pads reach different parts of the cloth. The index and
    // middle fingers take up the last bit of slack on the climb.
    let last=-1,load=0,tension=0;
    return (pressure,seat,grip)=>{
      if(Math.abs(last-pressure)<.002&&load===seat&&(!seat||Math.abs(tension-grip)<.012))return;
      last=pressure;load=seat;tension=grip;
      for(let j=0;j<joints.length;j++){
        const {bone,open,closed}=joints[j];
        const f=j/3|0,delay=f===4?.082:f*.038;
        const hold=seat?blend(pressure,rest[f]-(f===0?.105:f===1?.048:.014)*(1-grip),seat):pressure;
        const t=bound01((hold-delay)/(1-delay),0,1);
        bone.quaternion.slerpQuaternions(open,closed,t);
        // Let the fan of the fingers narrow against the cloth.
        if(seat&&j%3===0&&f<4)bone.quaternion.multiply(workQ.setFromAxisAngle(cross,side*(1.32-f)*.075*seat));
      }
    };
  }


  // One batch while bound. The two loose strips share its material and
  // start with the same vertices, split where the hook catches the bridge.
  function cuffs(frame,small,span){
    const ivory=0xe7dfc6,pale=0xfff4d5,edge=0xa79d84;
    const width=small?.04:.049,depth=small?.049:.058;
    const joined=batch(),loose=new T.Group(),pieces=[];
    function half(kit,side,bend){
      const q=turned(new Quat(),0,-.19,-side*.55),steps=26;
      const corner=(j,r,h)=>{
        // Unwind from the front bridge, opening the two tips behind the
        // wrist. Increase the radius as the arc shortens to keep its length.
        const t=(j/steps-.5)*tau*bend;
        vec.set((width/bend+r)*Math.sin(t),h,depth+(depth/bend+r)*Math.cos(t)-depth/bend).applyQuaternion(q);
        return [side*span+vec.x,vec.y,vec.z];
      };
      // A continuous rounded outer face keeps the roll of the plastic
      // intact in close-up. Use the same winding and seam for both shapes.
      const section=[[-.004,-.0078,.49],[-.0013,-.0073,.85],[0,-.0061,1.07],
        [0,-.0044,.89],[0,.0045,.95],[0,.0062,1.1],[-.001,.0074,1],[-.004,.0078,.7]];
      const out=new V(0,0,1).applyQuaternion(q).toArray();
      for(const h of [-.008,.008]){
        const arc=section.map(([r,y])=>Array.from({length:steps+1},(_,j)=>corner(j,r,h+y)));
        const first=arc[0],last=arc.at(-1);
        kit.panel(arc,out,ivory,0,(j,i)=>section[j][2]*(.89-.19*Math.max(0,1-Math.abs(i-steps/2)*.23)));
        kit.panel([last,first],out.map(k=>-k),edge,0,()=>.46);
        kit.quad(first[0],arc[2][0],arc[5][0],last[0],pale,0);
        kit.quad(first[steps],last[steps],arc[5][steps],arc[2][steps],pale,0);
      }
      // With the tension gone the bridge springs back into the band plane.
      if(bend<1){
        turned(q,0,-.19,-side*.42);
        vec.set(-side*span,-.003,0).applyQuaternion(q);vec.x+=side*span;
        kit.on(0,new T.Matrix4().makeRotationFromQuaternion(q).setPosition(vec));
      }
      // Cut beside the lock, keeping both ratchet tails on the heavier half.
      const split=.026,end=side*span*.845;
      kit.box((end+split)*.5,.007,depth*.92,Math.abs(end-split),.026,.007,ivory,2);
      if(side>0)return;
      const bezel=[[-.012,.019,.017,0,.48],[-.01,.022,.02,0,.78],[-.005,.022,.02,0,.92],
        [-.004,.021,.019,0,.67],[-.003,.021,.019,0,.91],[.005,.021,.019,0,1.08],[.007,.019,.017,0,1]];
      kit.form(0,.001,depth,bezel,12,ivory,0,Math.PI/2,0,0,.29);
      kit.box(0,.014,depth+.007,.028,.0013,.0008,edge,2);
      for(const s of [-1,1]){
        kit.box(s*.01,0,depth+.009,.0145,.022,.004,0x574e3c,2);
        const d=s===1?.063:.039;
        kit.box(s*(.01+.11*d),-d*.5,depth+.01+.09*d,.011,d,.004,ivory,2,-.18,0,s*.22);
        for(let t=.011;t<d-.004;t+=.004)kit.box(s*(.01+.22*t),-t,depth+.012+.18*t,.009,.0015,.001,edge,2,-.18,0,s*.22);
      }
    }
    let offset=0;
    for(const side of [-1,1]){
      half(joined,side,1);
      const kit=batch(),lock=side<0;
      half(kit,side,lock?.52:.57);
      const mesh=kit.finish(loose),{position,normal}=mesh.geometry.attributes;
      const center=new V(side*span+(lock?.016:0),0,lock?.02:0);
      mesh.geometry.translate(-center.x,0,-center.z);
      mesh.geometry.boundingSphere=new T.Sphere(new V(),.16);
      const axis=lock?new V(1,-.38,-.23):new V(-1,-.48,.32);
      pieces.push({side,mesh,offset,center,start:new V(),axis:axis.normalize(),rest:new Quat(),
        shade:shadow(loose,0,0),open:position.array.slice(),normals:normal.array.slice()});
      offset+=position.count*3;
    }
    const ties=joined.finish(frame),closed=ties.geometry.attributes;
    const origin=new V(),yaw=new Quat(),seat=new Quat(),spin=new Quat(),up=new V(),down=new V(0,-1,0);
    let last=0,cut=0,floor=0;
    function reset(){
      loose.removeFromParent();
      ties.visible=false;
    }
    // Blend the two baked shapes only during the short elastic recoil.
    function flexBand(p,f){
      if(p.flex===f)return;
      p.flex=f;
      const {position,normal}=p.mesh.geometry.attributes;
      for(let i=0;i<p.open.length;i+=3){
        const j=p.offset+i;
        vec.fromArray(closed.position.array,j).sub(p.center).lerp(spot.fromArray(p.open,i),f).toArray(position.array,i);
        vec.fromArray(closed.normal.array,j).lerp(spot.fromArray(p.normals,i),f).normalize().toArray(normal.array,i);
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
    // Support the actual low edge of the bent strip, including its long tail.
    function support(p){
      up.set(0,1,0).applyQuaternion(spin.copy(p.mesh.quaternion).invert());
      let low=0;
      for(let i=0;i<p.open.length;i+=3)low=Math.min(low,vec.fromArray(p.open,i).dot(up));
      return floor-low;
    }
    function orient(p,u){
      return p.mesh.quaternion.copy(seat).multiply(spin.setFromAxisAngle(p.axis,(p.side<0?3.93:2.74)*u));
    }
    function launch(p){
      p.start.copy(p.center).applyQuaternion(seat);
      p.resting=false;
      p.lift=p.side<0?.24:.4;
      // Solve time to contact at the landing attitude. Tip onto the
      // broad rim after impact, leaving the tails facing up.
      const hit=orient(p,1);
      p.land=(p.lift+Math.sqrt(p.lift*p.lift+19.62*(p.start.y-support(p))))/9.81;
      up.set(0,1,0).applyQuaternion(turned(spin,0,-.19,-p.side*.55)).applyQuaternion(hit);
      p.rest.setFromUnitVectors(up,down).multiply(hit).premultiply(turned(spin,-.31));
    }
    function tumble(p,t){
      if(p.resting)return;
      const {side,mesh,shade}=p,u=Math.min(1,t/p.land),slide=bound01(t-p.land,0,.16);
      const flex=t*(side<0?37:39);
      flexBand(p,flex>=2.5*pi?1:1-Math.cos(flex)*Math.exp(-.55*flex));
      const drift=p.land*u+.042*(1-Math.exp(-slide*21)),kick=1-Math.exp(-t*25);
      mesh.position.copy(p.start);
      mesh.position.x+=side*(.031*kick+drift*(side<0?.32:.36));
      mesh.position.z+=side<0?.018*kick+.39*drift:.068*kick+.29*drift;
      orient(p,u);
      if(slide){
        mesh.quaternion.slerp(p.rest,smooth(0,.16,slide));
        const hop=Math.min(.12,slide);
        mesh.position.y=support(p)+4.905*hop*(.12-hop);
        p.resting=slide===.16;
      }else{
        mesh.position.y+=t*(p.lift-4.905*t);
      }
      shade.visible=u>.73;
      if(shade.visible){
        const size=smooth(.73,.96,u);
        shade.scale.set(.25*size,.22*size,1);
        shade.position.set(mesh.position.x,floor+.002,mesh.position.z);
      }
    }
    function update(s,root,time){
      if(s.bound){
        if(loose.parent)reset();
        ties.visible=true;
        // The game clears progress at release. Keep the expected end of
        // this hold so a long frame only advances the part after the cut.
        last=time;
        cut=last+(1-(s.releaseProgress||0))*1.56;
        return;
      }
      if(!ties.visible&&!loose.parent)return;
      if(s.board||s.seated){reset();return}
      if(ties.visible){
        ties.visible=false;
        // Consume only a fresh bound -> free transition, allowing one
        // 100 ms simulation frame. Discard stale poses on return to view.
        if(time<cut||time-last>.11)return;
        root.add(loose);
        ties.getWorldPosition(origin);
        yaw.copy(root.quaternion);
        seat.copy(yaw).invert().multiply(ties.getWorldQuaternion(spin));
        // The suite rug sits 12 mm above the floor.
        floor=root.position.y+.013-origin.y;
        for(const p of pieces)launch(p);
      }
      // Run on the actor clock so returning to view cannot replay the drop.
      const t=time-cut;
      if(t<0||t>1.62){reset();return}
      loose.quaternion.copy(root.quaternion).invert();
      loose.position.subVectors(origin,root.position).applyQuaternion(loose.quaternion);
      loose.quaternion.multiply(yaw);
      for(let i=0;i<pieces.length;i++)tumble(pieces[i],t);
    }
    return {position:ties.position,update,reset};
  }

  // Calibrated against the seated skins. Rotate the open hand into
  // palm-down, fingers-forward axes before applying each resting angle.
  function passengerArm(mesh,side,small){
    const palm=turned(new Quat(),side*pi/2,0,side*(small?1.04:1.07));
    function rest(x,y,z,yaw,pitch,roll,pressure){
      return {beat:0,weight:0,point:new V(x,y,z),rotation:turned(new Quat(),yaw,pitch,roll).multiply(palm),
        curl:civilianFingers(mesh,side,pressure)};
    }
    // Left and right, with pad pressures from the index through the thumb.
    if(small)return side<0
      ?rest(-.138,.0705,-.223,-.291,-.219,.148,[.318,.27,.144,.128,.115])
      :rest(.004,.322,-.198,1.914,.239,-1.092,[.53,.46,.456,.54,.51]);
    return side<0
      ?rest(-.174,.0885,-.228,-.236,-.31,.016,[.174,.123,.085,.18,.085])
      :rest(.163,.0825,-.287,.123,-.536,-.19,[.372,.342,.253,.244,.256]);
  }

  function createCaptive(mesh,frame,limbs,small){
    const span=small?.051:.061,ties=cuffs(frame,small,span),eyes=fitCivilian(mesh,small);
    const ground=new V(),motion=limbs.map(f=>passengerArm(mesh,f.side,small));
    let clench=0,speech=0,settle=0,land=0,grip=0,run=0,follow=1,lastBound=-10,react=0,rub=0;
    const lead=small?1:-1,bodyTurn=small?.22:.29;
    let focus=0,look=0,turn=0,side=lead,flinch=0,close=false,work=0,contact=0;
    let nextBlink=0,blinkAt=-9,blinks=0,lastGlance=0;
    const pose={
      track:small?.119:.135,toeLift:small?.04:.032,kneeHeight:small?.465:.474,
      riseRate:small?1.39:1.21,duckRoll:small?-.05:.06,
      sink:0,brace:0,shelter:0,cover:0,tilt:0,yaw:0,nod:0,roll:0,lift:0,shift:0,pitch:0,chin:0,gaze:0,reach:0,wrist:0,shield:0,
      update,arm,restHand,pivot,reset,restraintPoint,sync(){midpoint(ties.position)}
    };
    function reset(){
      focus=look=turn=flinch=work=contact=0;side=lead;close=false;
      nextBlink=blinks=lastGlance=0;blinkAt=-9;
      lastBound=-10;
      for(const m of motion)m.beat=m.weight=0;
      speech=run=pose.cover=0;ties.reset();
    }
    // Uneven gaps with the odd double blink. Hash a counter rather than
    // drawing from the game's random sequence.
    function blinkNow(time){
      if(time<blinkAt||nextBlink>time+8)nextBlink=time;
      if(time>=nextBlink){
        const h=Math.sin(++blinks*12.99+(small?4.1:1.7))*43758.55,q=h-Math.floor(h);
        blinkAt=time;nextBlink=time+(q<.17?.29:1.7+3.9*q);
      }
      const t=time-blinkAt;
      return smooth(0,.07,t)*(1-smooth(.1,.25,t));
    }
    function update(s,dt,snap,root,bind,inhale,slow,glance){
      const progress=1-bind,time=s.time||0,free=1-(s.board||0);
      // Use actual travel, including slow steps through doorways. Let the
      // forearms follow the step a fraction later than the shoulders.
      const speed=snap?0:Math.hypot(root.position.x-ground.x,root.position.z-ground.z)/dt;
      ground.copy(root.position);
      run+=(smooth(1.86,4.2,speed)-run)*(snap?1:glide(10,dt));
      follow=snap?1:glide(20+8*run,dt);
      // The gesture ends on the actor clock, even if the first stride
      // shortens the rise or the civilian briefly goes out of view.
      if(s.bound)lastBound=time;
      const age=time-lastBound;
      react=smooth(.3,.55,age)*(1-smooth(.81,1.17,age));
      rub=smooth(.54,.74,age)*(1-smooth(.74,.96,age));
      // Tighten the grip on liftoff and again when the shock hits the cabin.
      settle=s.seated||0;
      if(settle){
        const h=root.position.y;
        grip=Math.max(s.flinchSeat||0,smooth(.9,small?1.55:1.23,h)*(1-smooth(small?2.2:1.64,small?6:4.8,h)));
      }else grip=0;
      pose.sink=1-smooth(.18,.93,progress);
      pose.brace=smooth(0,.31,progress)*(1-smooth(.34,.97,progress));
      pose.cover+=(bound01(s.crouch||0,s.low?.5:0,1)-pose.cover)*(snap?1:glide(13,dt));
      pose.shelter=pose.cover*free*(1-pose.sink);
      ties.update(s,root,time);
      // A glance and one small nod as the wrists come free. The teacher
      // speaks on his first breath. His companion answers silently.
      const yes=smooth(.53,.72,age)*(1-smooth(.74,1.09,age));
      const relief=smooth(.13,.47,age)*(1-smooth(.58,.75,age));
      pose.nod=((small?.146:.087)*yes-.059*relief)*(1-pose.shelter);
      const blink=Math.max(blinkNow(time),.89*smooth(.55,.62,age)*(1-smooth(.66,.79,age)));
      const sound=small?0:s.speech||0;
      speech+=(sound-speech)*(snap?1:glide(sound>speech?34:23,dt));
      if(speech<.006)speech=0;
      const worry=bound01(.42+.28*bind+.24*pose.shelter-.29*yes+.08*inhale,0,1);
      // Once free, the eyes arrive before the head does. Wide while ducking.
      const saccade=snap||dt<=0?0:bound01((glance-lastGlance)/dt*.16,-.34,.34);
      lastGlance=glance;
      if(!bind){
        const jolt=s.flinchSeat||0;
        eyes(saccade+.05*slow+.16*(s.turnSeat||0),.07*yes-.05*pose.shelter-.13*jolt,
          Math.max(blink,smooth(.38,.68,jolt)),.55*pose.shelter,Math.min(1,worry+.39*jolt),speech);
        return;
      }
      let bearing=0,elevation=0,interest=0;
      // Keep the chosen shoulder when the player crosses directly behind.
      const target=typeof player==='object'&&player;
      if(s.bound&&target&&Number.isFinite(target.x)&&Number.isFinite(target.z)){
        const dx=target.x-root.position.x,dz=target.z-root.position.z,r=Math.hypot(dx,dz);
        const a=around(Math.atan2(-dx,-dz)-root.rotation.y);
        if(Math.abs(a)<2.68&&Math.abs(a)>.15)side=Math.sign(a);
        bearing=Math.abs(a)>2.68?side*1.56:bound01(a,-1.56,1.56);
        elevation=Math.atan2((target.y||0)+1.6-.48*(target.crouch||0)-root.position.y-(small?1.09:1.18),Math.max(.42,r));
        interest=smooth(small?5.4:4.8,2.15,r);
        if(!close&&r<(small?2.11:1.74)){flinch=1;close=true}
        if(r>3.05)close=false;
      }
      // First contact startles them. Then they lean forward, offer up
      // both wrists, and briefly tense against the last pull on the tie.
      const release=s.bound?bound01(s.releaseProgress||0,0,1):0;
      if(release>.01&&!contact&&flinch<.2)flinch=1;
      contact=release>.01;
      if(s.bound)work+=(release-work)*(snap?1:glide(release?19:9,dt));
      const rate=!s.bound?glide(5.5,dt):snap?1:glide(small?6:4.6,dt);
      focus+=(interest-focus)*rate;
      turn+=bound01(bearing*interest-turn,-.81,.81)*rate;
      look+=(bound01(elevation,-.3,.48)*interest-look)*rate;
      const recoil=flinch*(1-flinch)*4;
      flinch*=Math.exp(-dt*(small?6:8));
      const ready=smooth(.02,.45,work),tug=smooth(.52,.84,work)*(1-smooth(.84,1,work));
      clench=(small?.28:.32)+.034*slow+.13*recoil-.08*ready+.29*tug;
      const attend=focus*(1-.54*ready);
      pose.yaw=bodyTurn*turn*(1-.64*ready)+.046*slow;
      pose.roll=lead*.031*slow+.038*turn-.07*side*recoil;
      pose.tilt=(small?.29:.24)+.024*inhale+.038*slow-.13*attend+.14*recoil+.17*ready+.04*tug;
      pose.gaze=bound01(turn*(1-.35*ready)+(.23*glance+.18*slow)*(1-attend),pose.yaw-1.08,pose.yaw+1.08);
      // Look up mostly with the eyes. A bound captive keeps the chin down.
      pose.chin=bound01(.42*look-.05*focus-.27*(1-focus)-.35*ready-.3*recoil-.11*tug+.046*inhale,-.72,.43);
      pose.shift=.016*slow+.012*turn;
      pose.lift=.02*ready+.012*tug+.004*inhale;
      pose.reach=.024*ready+.011*tug+.003*slow;
      pose.pitch=.14*recoil+.06*ready;
      eyes(bound01(bearing*interest-pose.gaze,-.4,.4)*bind+saccade*(1-attend),bound01(elevation*interest-pose.chin,-.24,.3)*attend*bind,
        Math.max(blink,.8*recoil,.45*tug),bind*(.2*attend*(1-ready)-.3*ready),worry,speech);
    }
    // Both the binding and the first-person reach use the solved wrists.
    function midpoint(out){
      return out.addVectors(limbs[0].tip,limbs[1].tip).multiplyScalar(.5);
    }
    function restraintPoint(out,rotation){
      if(rotation)frame.getWorldQuaternion(rotation);
      return frame.localToWorld(midpoint(out));
    }
    function pivot(f,ankle,turn,bind){
      const weight=smooth(0,.47,bind),x=f.side*ankle.x;
      ankle.x=f.side*blend(x,bound01(x,.092,.259),weight);
      if(f.tucked)ankle.z=blend(ankle.z,bound01(ankle.z,.254,.475),weight);
      else if(!f.down){
        ankle.y-=Math.max(0,ankle.y-.206)*weight;
        ankle.z+=Math.max(0,.26-ankle.z)*(1-smooth(0,.63,f.u))*smooth(.58,.9,bind);
      }
      return blend(turn,bound01(turn,-.74,.74),weight);
    }
    // Share the turn of a palm with the sleeve, about the forearm's
    // own axis. Twisting here preserves the solved wrist position.
    function restHand(f,q){
      if(!land)return;
      q.slerp(f.handQ,land);
      if(small&&f.side===1)return;
      const a=f.arm;
      a.lowerRotation.multiply(workQ.setFromAxisAngle(a.v,-f.side*.65*land));
      poseJoint(a.second,a.lowerRotation,a.upperRotation);
    }
    function support(f,m,inhale){
      const side=f.side,right=side===1;
      spotA.copy(m.point);f.handQ.copy(m.rotation);
      if(small&&right){
        // Catch the opposite lapel in chest space, shoulder drawn forward.
        turned(f.girdle,(.41+.06*grip)*land,0,(.022+.05*grip)*land);
        poleAt.lerp(spotB.set(.4,-.92,-.93),land);
      }else{
        // The lap follows the pelvis. Cancel most of the seat's breathing
        // rise at the knees, and let a glance move only the elbows.
        spotA.y-=.003*inhale;
        relQ.copy(frame.quaternion).invert();
        spotA.sub(frame.position).applyQuaternion(relQ);
        f.handQ.premultiply(relQ);
        poleAt.x=blend(poleAt.x,side*(small?.37:right?.34-.035*grip:.29),land);
      }
      if(land===1)end.copy(spotA);
      else end.lerp(spotA,land);
    }
    function arm(f,bind,stirring,swing,inhale,board){
      const side=f.side,right=side===1,leadArm=side===lead,carry=pose.shelter;
      const m=motion[+right];
      land=settle?smooth(right?.04:.18,right?.94:1,settle):0;
      // Once seated the walking and restraint targets have no weight.
      if(settle===1){
        pose.wrist=1;pose.shield=0;
        poleAt.set(side*.51,-.92,.25);
        f.girdle.identity();m.curl(0,1,right?grip:1);
        return support(f,m,inhale);
      }
      const phaseOut=1-bind-(leadArm?0:.054);
      const open=smooth(0,.7,phaseOut),sweep=open===1?0:Math.sin(open*pi);
      // Swing opposite the planted foot. A little more flex on the side
      // they use to shield themselves breaks the symmetry at a jog.
      const phase=side*swing;
      m.beat+=(phase-m.beat)*follow;
      m.weight+=(stirring-m.weight)*follow;
      const beat=m.beat,stride=smooth(.01,1,m.weight)*(1-react)*(1-carry)*(1-board)*open;
      const freed=.34+.19*stride+.11*carry+(leadArm?.06:-.04)-.19*react;
      m.curl(blend(clench,freed,open)+.035*side-.12*sweep+.027*beat*stride,land,right?grip:1);
      const shrug=small&&leadArm?sweep*.14:0;
      const roll=(pose.pitch-.036)*(1-open)+.13*carry+shrug+.042*stride*phase;
      turned(f.girdle,side*(-.11*(1-open)+.15*carry+.12*stride*phase),0,side*roll);
      pose.wrist=smooth(.36,.68,phaseOut)*(1-.05*stride);

      // Relaxed hands in front of the jacket. On release he rubs his
      // right cuff. She draws one hand up and braces with the other.
      spotB.set(side*(small?.069:.086),(small?.06:.165)+.01*inhale+(right?(small?.039:.063):0),
        (small?-.21:-.255)-(right?(small?.058:.085):0));
      if(react){
        if(small){
          if(leadArm)spotA.set(.061,.249,-.174);
          else spotA.set(-.226,.056,-.292);
        }else if(right)spotA.set(.097,.223+.017*rub,-.321+.014*rub);
        else spotA.set(-.088+.026*rub,.15-.022*rub,-.234+.02*rub);
        spotB.lerp(spotA,react);
      }
      poleAt.set(side*blend(.47,.51,open),blend(-.51,-.92,open),blend(.59,.25,open)-.46*carry);
      if(stride){
        // Trace an arc about the moving shoulder. Set its radius from
        // elbow flex so the arm can lengthen as it swings behind the hip.
        const {l1,l2}=f.arm;
        const arc=.26+.31*beat+run*(.31+.25*beat)+(leadArm?.028:-.028);
        const flex=.51+.21*phase+run*(.9+.1*phase)+(leadArm?.072:-.072);
        const out=(small?.076:.106)-.02*beat-.096*run*Math.max(0,beat);
        const reach=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(flex)-out*out);
        const sin=Math.sin(arc),cos=Math.cos(arc);
        spotA.copy(f.reach).applyQuaternion(f.girdle).add(f.collar.pos);
        spotA.x+=side*out;spotA.y-=reach*cos;spotA.z-=reach*sin;
        // Unfold around the jacket as the hands separate.
        spotB.lerp(spotA,stride);
        spotB.x+=side*.25*stride*(1-stride);
        poleAt.lerp(spotA.set(side*.29,-sin,cos),stride);
      }
      // Keep the original cuff centres until the tie parts. Sweep the
      // wrists outside the hips before allowing either hand across.
      end.set(side*span+.004*inhale,(small?.058:.073)+pose.lift,(small?.198:.249)+pose.reach);
      end.lerp(spotB,open);
      end.x+=side*(small?.228:leadArm?.303:.281)*sweep;
      end.y-=(small&&leadArm?.056:.034)*sweep;
      end.z-=.08*sweep*smooth(.46,.82,open);
      end.lerp(spotA.set(side*(leadArm?(small?.12:.134):small?.156:.187),leadArm?(small?.448:.529):.269,leadArm?-.093:-.28),carry);
      pose.shield=leadArm?smooth(.25,.94,carry):0;
      if(!board)return;
      // Lift over the knee at the sill. The right hand settles first.
      const arc=board*(1-board);
      end.lerp(spotA.set(side*(right?.154:.182),right?.33:.31,right?-.32:-.285),board);
      end.y+=(right?.4:.56)*arc;
      end.x+=side*.21*arc;
      if(land)support(f,m,inhale);
    }
    return pose;
  }
