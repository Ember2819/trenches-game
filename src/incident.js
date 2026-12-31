// The hands are rendered by a second camera, but the light on them comes
// from the room in front of the player. Read the six baked irradiances at
// chest height. Their differences give the direction of the nearest opening.
const incident=(()=>{
  const T=THREE,dir=new T.Vector3(),where=new T.Vector3(),look=new T.Vector3();
  const source=sun.position.clone().normalize(),key=source.clone(),tint=new T.Color();
  const inverse=new T.Quaternion(),basis=new T.Quaternion();
  const view=new T.Vector3(),up=new T.Vector3(),vertical=new T.Vector3(0,1,0),localKey=new T.Vector3();
  const values=new Float32Array(6),sky=new T.Color(.91,.95,1),moon=new T.Color(.6,.81,1.22);
  const linear=roomLinear;
  let direct=1,fill=1,bounce=0;
  // Oil light on the hands and the gun: how much, and from which side.
  const flame=new T.Color(1,.5,.17),oilDir=new T.Vector3(0,1,0),oilView=new T.Vector3(),toward=new T.Vector3(),mixed=new T.Color();
  let oil=0,cover=0;
  function lanterns(x,y,z,out){
    out.set(0,0,0);
    const floor=map.floors[0];
    let sum=0;
    if(isAshline())for(let i=0;i<floor.lamps.length;i++){
      const [X,Y,Z]=floor.lamps[i].at,dx=X-x,dy=Y-y,dz=Z-z,d2=dx*dx+dy*dy+dz*dz;
      if(d2>52||floor.flames[i]<.01)continue;
      const d=Math.sqrt(d2);
      if(plan.trace(x,y,z,dx/d,dy/d,dz/d,d)<d-.12)continue;
      const e=floor.flames[i]/(.55+d2);
      sum+=e;out.x+=dx/d*e;out.y+=dy/d*e;out.z+=dz/d*e;
    }
    if(sum)out.normalize();
    return sum;
  }
  function sample(x,y,z,fixed=false){
    const dark=afterDark.value;
    if(inArena())return map.floors[0].incident(x,y,z,tint,dir,fixed);
    if(isAshline()){
      const open=ashLight.sample(x,y,z,dir);
      tint.copy(dark?moon:sky);
      return (dark?.19:.78)*(.13+.87*open*open);
    }
    if(coast.inside(x,z)){tint.setRGB(.94,1,.92);dir.set(0,1,0);return dark?.14:.28}
    if(atSea()||level===4||y>3.9&&z>13||z>17.9||Math.abs(x)>14.98||z< -14){
      tint.copy(dark?moon:sky);dir.copy(source);return dark?.185:1;
    }
    const {room}=radiance[level],{data,width,height}=room.image;
    const i=clamp(Math.floor((x+15)/.30),0,width-1);
    const j=clamp(Math.floor((z+14.05)/.30),0,height-1);
    const k=clamp(Math.floor((y+.15)/.30),0,13);
    let r=0,g=0,b=0;
    for(let face=0;face<6;face++){
      const base=3*(i+width*(j+height*(k+14*face)));
      const R=linear[data[base]],G=linear[data[base+1]],B=linear[data[base+2]];
      values[face]=.26*R+.66*G+.08*B;
      r+=R;g+=G;b+=B;
    }
    const ambient=(.26*r+.66*g+.08*b)/6;
    if(ambient>.03)tint.setRGB(r,g,b).multiplyScalar(1/(6*ambient)).lerp(dark?moon:sky,dark?.21:.49);
    else tint.copy(dark?moon:sky);
    dir.set(values[0]-values[1],values[2]-values[3],values[4]-values[5]);
    if(dir.lengthSq()<(dark?.00048:.04))dir.copy(source);
    else dir.normalize();
    return clamp(ambient,dark?.048:.19,1.17);
  }
  // Sample both the centre and the penumbra of a sun patch. The shelter
  // texture's second channel is the conservative sun visibility mask.
  function reaches(x,y,z){
    if(isAshline())return .043+.48*dir.sun;
    if(atSea())return coast.inside(x,z)||coast.flying()?0:1;
    if(inMetro())return 0;
    if(isRig()||onPass())return .21*map.floors[0].open(x,y,z);
    if(level===4||z>17.8)return 1;
    const i=clamp(Math.floor((x+16)*5),1,158);
    const j=clamp(Math.floor((z+15)*5),1,208);
    const k=clamp(Math.floor((y+.4)*5),1,22);
    const p=2*(i+160*(j+210*k))+1,a=radiance[level].shelter.image.data;
    return (a[p]*4+a[p-2]+a[p+2]+a[p-320]+a[p+320]+a[p-67200]+a[p+67200])/2550;
  }
  const lightColor=new T.Color();
  function update(p,dt){
    where.copy(camera.position);
    look.set(0,0,-1).applyQuaternion(camera.quaternion);
    where.addScaledVector(look,.42);where.y-=.18;
    const {x,y,z}=where;
    sampleReflections(x,z);
    const local=sample(x,y,z),sunlit=reaches(x,y,z);
    // Arena navigation rays test walls and cover, not the walkable plane.
    // Stop the meter on the deck when the wearer looks down.
    const reach=inArena()&&look.y<-.001?clamp((y-.02)/-look.y,0,5.25):5.25;
    const range=plan.trace(x,y,z,look.x,look.y,look.z,reach);
    const blend=p.time<.08?1:1-Math.exp(-dt*9);
    const near=lanterns(x,y,z,toward);
    oil+=(near-oil)*(p.time<.08?1:1-Math.exp(-dt*16));
    if(near>.004)oilDir.lerp(toward,p.time<.08?1:1-Math.exp(-dt*11)).normalize();
    cover+=((isAshline()?map.floors[0].under(p.x,p.z,p.y):0)-cover)*blend;
    direct+=(sunlit-direct)*blend;
    // White light returned from a nearby surface reaches the hands and
    // closes the iris. A lamp facing away during inspection contributes
    // almost nothing. Use the preceding pose for a little sensor lag.
    const beam=lamp.axis.value;
    const energy=p.lamp?beam.w*clamp((-beam.z-.69)*3.25,0,1)*(.027+(isAshline()?.46:.32)/(1+.56*range*range)):0;
    bounce+=(energy-bounce)*blend;
    fill+=(local+bounce-fill)*blend;
    if(bounce>.001)tint.lerp(sky,Math.min(.65,bounce*2.75));
    lightColor.lerp(tint,blend);
    // Automatic white balance chases the colour of the light around the
    // camera. It settles seconds late and stops half way, so a lit ward
    // looks green on the way in and the street looks blue on the way out.
    const wb=lens.balance.value,mean=.245*lightColor.r+.68*lightColor.g+.075*lightColor.b;
    const settle=p.time<.08?1:1-Math.exp(-dt*.72);
    wb.x+=(clamp(1+.55*(mean/lightColor.r-1),.84,1.2)-wb.x)*settle;
    wb.y+=(clamp(1+.55*(mean/lightColor.g-1),.9,1.1)-wb.y)*settle;
    wb.z+=(clamp(1+.55*(mean/lightColor.b-1),.8,1.24)-wb.z)*settle;
    wb.w=inMetro()?.83:isRig()?.79:isAshline()?.66:.54;
    // Keep the light direction smooth when crossing two opposing windows.
    dir.addScaledVector(source,2.4*direct+.12);dir.y+=.09;
    if(p.time<.08)key.copy(source);
    key.lerp(dir.normalize(),blend);
    if(key.lengthSq()<.01)key.copy(source);
    if(!fpv.flying(p.drone))p.light=afterDark.value?clamp(fill*.83+direct*.065,.084,.64):clamp(fill*.71+direct*.31,.22,1.08);
    basis.copy(weaponCam.quaternion).multiply(inverse.copy(camera.quaternion).invert());
    view.copy(key).normalize().applyQuaternion(basis);
    up.set(0,1,0).applyQuaternion(basis);
    vertical.set(0,1,0).applyQuaternion(inverse);
    localKey.copy(key).normalize().applyQuaternion(inverse);
    oilView.copy(oilDir).applyQuaternion(basis);
    const field=opticalField,shine=Math.min(1.6,oil);
    field.mirrorSky.value=(1-.93*cover)*(isAshline()?afterDark.value?1.25:1.4:1);
    field.flameSide.value.copy(oilDir);
    field.flameGlow.value.copy(flame).multiplyScalar(2.1*shine);
    field.roomGlow.value.copy(flame).multiplyScalar(.1*shine).lerp(mixed.setRGB(.95,.93,.88).multiplyScalar(.9*bounce),bounce>.001?.5:0);
    // The meter accounts for bright exits within the view. Occluding walls
    // limit its range and the iris closes faster than it opens.
    where.addScaledVector(look,Math.max(0,range-.17));
    const ahead=sample(where.x,where.y,where.z);
    const ev=clamp(1.84-.60*(fill+.35*Math.min(1,oil))-.26*ahead-.10*direct-.93*bounce,.93,1.67);
    const e=lens.exposure;
    // A white overcast sky stays in frame even in the deepest trench.
    const meter=isAshline()&&!afterDark.value?1+(.41+.45*cover)*(ev-1):ev;
    // A bad sample must never carry over to the next frame or camera.
    if(Number.isFinite(meter))e.value=damp(e.value,meter,e.value>meter?6.7:2.95,dt);
  }
  function apply(hemi,light,rim,day){
    const dark=afterDark.value,f=clamp(fill,dark?.049:.18,1.1);
    hemi.intensity=(dark?.046:.26)+1.32*f-.32*direct*(1-dark);
    hemi.position.copy(up);
    hemi.color.copy(lightColor).multiplyScalar(.98);
    hemi.groundColor.copy(lightColor).multiplyScalar(.66);
    light.position.copy(light.target.position).addScaledVector(view,2.2);
    const diffuse=(dark?.052:.43)+1.33*f,bright=dark?.68:isAshline()?3.62:5.45;
    light.intensity=diffuse*(1-direct)+bright*direct;
    // Keep the existing light at the sampled mean, split into the light
    // from the room and the part which follows the two depth maps.
    const effect=(bright-diffuse)*smoothStep(direct,.006,.21)/light.intensity;
    kitSun.dayShade.value.set(1-direct*effect,effect);
    light.color.copy(lightColor).lerp(sun.color,.38+.62*direct);
    if(isRig()){
      // The flash also lights the rifle. Never feed a render-time
      // lightning pulse back into the AI's sight test.
      const pulse=arenas.active.flash.value*direct;
      hemi.intensity+=1.86*pulse;
      light.intensity+=3.55*pulse;
    }
    // The trenches are dim, not black. Bare edges and worn flats still
    // pick up the strip of sky, and a flame at arm's length is a key light.
    if(isAshline()){
      const lift=(dark?1.5:1.3)*(1-.8*cover);
      hemi.intensity*=Math.max(lift,.3);
      const lit=Math.min(3.4,3.1*oil),was=light.intensity*(1-.75*cover)*(dark?1.25:1.12),sum=lit+was;
      const share=sum>.0001?lit/sum:0;
      hemi.intensity+=.42*Math.min(1,oil);
      hemi.color.lerp(flame,Math.min(.8,1.6*oil));hemi.groundColor.lerp(flame,Math.min(.6,1.2*oil));
      toward.copy(view).normalize().multiplyScalar(1-share).addScaledVector(oilView,share);
      if(toward.lengthSq()<.04)toward.copy(oilView);
      light.position.copy(light.target.position).addScaledVector(toward.normalize(),2.2);
      light.color.multiplyScalar(1-share).add(mixed.copy(flame).multiplyScalar(share));
      light.intensity=sum;
    }
    rim.position.set(-view.x*.8,.64,-.6-view.z*.48);
    rim.intensity=((dark?.036:.26)+.68*day-.52*direct*(1-dark))*(isAshline()?(dark?1.7:1.35)*(1-.85*cover):1);
    kitSky.value.set(vertical.x,vertical.y,vertical.z,direct);
    kitLight.value.set(localKey.x,localKey.y,localKey.z,day);
  }
  // A rifle is also built once before the first scene sample.
  view.copy(source);localKey.copy(source);up.set(0,1,0);lightColor.copy(sky);
  // Use the same room probe as the operator for stationary props. This
  // runs once per deployment, before the hands take their first sample.
  function surface(x,y,z,out,normal){
    const f=sample(x,y,z,true);
    out.copy(tint).multiplyScalar(f);
    normal.copy(dir);
    if(isAshline()){
      // The last sky cell can be inside a berm. Fallen timber above
      // the cut sees the full sky, with local shadows from the sun map.
      if(y>=2.35){
        out.copy(tint).multiplyScalar(afterDark.value?.191:1.04);
        normal.copy(source);
      }else out.multiplyScalar(1-.917*map.floors[0].under(x,z,y));
    }
  }
  return {update,apply,surface};
})();
