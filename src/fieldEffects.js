/*@@include(decalClipper.js)*/
// Ashline contact effects. Two small draws (impressions, then spray) and
// a few wave sources in the existing water pass. No gameplay RNG or state.
function createFieldEffects(scene){
  const T=THREE,V=T.Vector3,{min,max,sin,cos,abs,sqrt}=Math,tau=Math.PI*2,smooth=T.MathUtils.smoothstep;
  let seed=37521,floor=null;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*random();
  const MIST=0,DROP=1,CLOD=2,CHIP=3,BOOT=4,PIT=6,SPLIT=7;
  /*@@include(fieldFxArt.js)*/
  const clock={value:0},uniforms={atlas:{value:paintFieldAtlas()},afterDark,burstLight,
    lampOrigin:lamp.origin,lampPower:lamp.power,lampAxis:lamp.axis};
  const light=lamp.shader+`
    uniform float afterDark;
    uniform vec4 burstLight;
    vec3 illumination(vec3 p){
      vec3 lit=mix(vec3(.81,.87,1.),vec3(.062,.094,.154),afterDark);
      if(lampAxis.w>.001)lit+=.72*lambertBeam(p,vec3(0.,0.,1.));
      if(burstLight.w>.001){
        vec3 d=burstLight.xyz-p;
        lit+=vec3(.88,.51,.26)*burstLight.w/(.7+dot(d,d));
      }
      return lit;
    }`;
  function batch(name,g,material,order){
    const mesh=new T.Mesh(g,material);
    mesh.name=name;mesh.renderOrder=order;
    mesh.frustumCulled=mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=mesh.visible=false;
    scene.add(mesh);
    return mesh;
  }
  function upload(buffer,n){
    const r=buffer.fieldRange;
    r.count=n;
    if(!buffer.updateRanges.length)buffer.updateRanges.push(r);
    buffer.needsUpdate=true;
  }
  /*@@include(fieldFxWater.js)*/
  /*@@include(fieldFxSurfaces.js)*/
  tracks.fieldRange={start:0,count:0};
  // Drone bursts use this pool on every map. Bind the trench receivers
  // and puddles when that terrain is actually constructed.
  function attach(root){
    indexSurfaces(root);
    bindWater(root.getObjectByName('Standing water').material);
  }
  const root=scene.getObjectByName('Ashline');
  if(root)attach(root);

  // Mist and solids use separate pools so a rapid burst cannot displace
  // every suspended plume. The same quads stretch along a drop's projected
  // velocity and tumble independently for chips and fragments of earth.
  const particles=n=>Array.from({length:n},()=>({p:new V(),v:new V(),age:0,life:0,size:0,grow:0,
    aspect:0,spin:0,rate:0,alpha:0,tile:0,r:0,g:0,b:0,bounce:false,ring:false}));
  const clouds=particles(44),bits=particles(192);
  /*@@include(fieldFxWet.js)*/
  let cloudAt=0,bitAt=0;
  const quads=new T.InstancedBufferGeometry();
  quads.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
  quads.setIndex([0,1,2,2,3,0]);
  const stream=new T.InstancedInterleavedBuffer(new Float32Array((clouds.length+bits.length+traces.length)*16),16).setUsage(T.DynamicDrawUsage);
  stream.fieldRange={start:0,count:0};
  for(const [i,key] of ['place','motion','form','tint'].entries())
    quads.setAttribute(key,new T.InterleavedBufferAttribute(stream,4,i*4));
  const spray=batch('Ashline spray',quads,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:light+`
      attribute vec4 place,motion,form,tint;
      varying vec2 at;
      flat varying float ripple;
      varying vec4 ink;
      varying vec3 sky;
      void main(){
        vec3 p=(viewMatrix*vec4(place.xyz,1.)).xyz;
        vec2 axis=vec2(sin(form.x),cos(form.x));
        float width=place.w,height=width*form.y;
        float tile=form.z;
        ripple=0.;
        if(tile>=4.){
          // Wet treads and concentric crests lie on the horizontal deck.
          vec3 point=place.xyz;
          point.xz+=vec2(axis.y,-axis.x)*position.x*width-axis*position.y*height;
          vec4 mv=viewMatrix*vec4(point,1.);
          vec3 lit=illumination(mv.xyz);
          ripple=step(7.5,tile);
          at=ripple>.5?position.xy:vec2(.25*(tile-3.5+.5*motion.x*position.x),.75+.25*position.y);
          ink=vec4(lit*tint.rgb,tint.a*(1.-smoothstep(6.,11.,length(mv.xyz))));
          sky=lit*.125;
          gl_Position=projectionMatrix*mv;
          return;
        }
        if(tile==1.||motion.w>.0){
          vec2 speed=(mat3(viewMatrix)*motion.xyz).xy;
          float k=length(speed);
          if(k>.01)axis=speed/k;
          // A few short jets neck down and part into free-flying beads.
          float tail=min(.071,k*motion.w);
          p.xy-=axis*tail;
          height+=tail+min(2.2*width,k*.0036);
        }
        vec3 lit=illumination(p);
        float distanceFade=smoothstep(.12,.53,length(p));
        ink=vec4(lit*tint.rgb,tint.a*distanceFade);
        sky=lit*(tile==1.?form.w:.084);
        at=vec2(.25*(tile+.5+.5*position.x),.25+.25*position.y);
        p.xy+=vec2(axis.y,-axis.x)*width*position.x+axis*height*position.y;
        gl_Position=projectionMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      varying vec2 at;
      flat varying float ripple;
      varying vec4 ink;
      varying vec3 sky;
      void main(){
        if(ripple>.5){
          // The wet film breaks over grout and the raised deck pattern.
          // Only the crest pitched towards the light catches a sharp glint.
          float rough=texture2D(atlas,vec2(.125,.25)+at*vec2(.119,.237)).r;
          float d=length(at)+.057*(rough-.75);
          float w=clamp(fwidth(d),.021,.115);
          float crest=1.-smoothstep(.008,.019+w,abs(d-.79));
          float trough=1.-smoothstep(.019,.055+w,abs(d-.65));
          float trail=1.-smoothstep(.005,.015+w,abs(d-.46));
          float glint=smoothstep(.25,.83,abs(at.x-.5*at.y)+.52*(rough-.78));
          float k=crest+.42*trail;
          gl_FragColor=vec4(ink.rgb*(.008+k*glint*.53),ink.a*(.71+.26*rough)*max(k,.91*trough));
          return;
        }
        vec4 texel=texture2D(atlas,at);
        gl_FragColor=vec4(ink.rgb*texel.r+sky*texel.g,ink.a*texel.a);
      }`
  }),3);
  function fragment(tile,x,y,z,vx,vy,vz,size,tone,ring=false){
    const b=bits[bitAt++%bits.length];
    b.p.set(x,y,z);b.v.set(vx,vy,vz);b.tile=tile;b.age=0;
    b.alpha=tile===DROP?.92:1;b.size=size;b.grow=0;b.life=range(.54,.96);
    b.spin=random()*tau;b.rate=range(-24,24);
    b.aspect=tile===CHIP?range(2.9,5.4):range(.74,1.32);
    b.bounce=tile!==DROP;b.ring=ring;
    b.r=tone;b.g=tone*(tile===CHIP?.64:.88);b.b=tone*(tile===CHIP?.34:.8);
    return b;
  }
  function mist(x,y,z,vx,vy,vz,kind,size,grow,life,opacity){
    const p=clouds[cloudAt++%clouds.length];
    const water=kind==='water',bark=kind===wood;
    p.p.set(x,y,z);p.v.set(vx,vy,vz);p.age=0;p.tile=MIST;
    p.size=size;p.grow=grow;p.life=life;p.alpha=opacity;
    p.spin=random()*tau;p.rate=range(-1.2,1.2);p.aspect=range(.73,1.31);
    const tone=water?.55:kind===ground?.097:kind==='sack'?.29:bark?.26:.205;
    p.r=tone;p.g=tone*(water?1:bark?.72:.88);p.b=tone*(water?.99:bark?.48:.78);
    return p;
  }

  // Recent wet contacts carry a little water onto the next few steps.
  // Infer proximity and heading because contacts include no actor IDs.
  const wetSteps=Array.from({length:12},()=>({x:0,z:0,yaw:0,time:-10}));
  let wetAt=0;
  function foot(x,z,yaw=0,side=0,power=1){
    if(!floor||max(abs(x),abs(z))>22.5)return;
    const distance=(camera.position.x-x)**2+(camera.position.z-z)**2;
    if(distance>14**2)return;
    const kind=floor.surface(x,z),water=kind==='water',board=kind===wood,stone=kind==='gravel';
    const footSide=side||(random()<.5?-1:1),angle=yaw-.072*footSide+range(-.05,.05);
    const s=sin(angle),c=cos(angle);
    if(water){
      const w=wetSteps[wetAt++%wetSteps.length];
      w.x=x;w.z=z;w.yaw=yaw;w.time=clock.value;
      wake(x-.036*s,z-.036*c,.99*power);
    }else{
      let wet=0;
      for(let i=0;i<wetSteps.length;i++){
        const w=wetSteps[i],age=clock.value-w.time;
        if(age>2.4)continue;
        const dx=x-w.x,dz=z-w.z,d=dx*dx+dz*dz;
        if(d>min(11,(.62+5.7*age)**2)||cos(w.yaw-yaw)<.1)continue;
        wet=max(wet,(1-age/2.4)*(1-d/11));
      }
      hit.set(x,board?.092:.018,z);normal.copy(up);
      across.set(c*footSide,0,-s*footSide);along.set(-s,0,-c);
      const tile=BOOT+(random()<.5?1:0),w=range(.108,.127),h=range(.183,.21);
      const strength=(board?.68:stone?.65:.87)+.37*wet;
      const ink=min(.97,strength*(.76+.24*power)),shine=.08+.86*wet;
      // The timber sound also covers the ends of fallen logs. Their
      // collision bounds can leave a sliver of exposed earth underfoot.
      if(!board||!stamp(wood,tile,w,h,.04,ink,shine)){
        hit.y=.018;
        stamp(ground,tile,w,h,.069,ink,shine);
      }
      if(board||distance>81)return;
    }
    // A low, forward-biased fan leaves both sides of the sole.
    const amount=Math.round((water?17:stone?4:3)*power);
    for(let i=0;i<amount;i++){
      const a=random()*tau,l=cos(a),f=sin(a),speed=range(.29,water?1.46:.86)*power;
      const launch=(water?range(.54,2.04):range(.24,1.04))*power;
      const dx=l*c-f*s,dz=-l*s-f*c;
      fragment(water?DROP:CLOD,x+.071*dx,water?.016:.042,z+.089*dz,
        speed*(dx-.29*s),launch,speed*(dz-.29*c),range(.004,water?.011:.016),
        water?.35:stone?range(.055,.21):range(.026,.062),water&&i===0);
    }
    if(water)mist(x,.066,z,-s*.52,.66*power,-c*.52,kind,.113,.19,.39,.27*power);
    else if(stone&&power>.82)mist(x,.051,z,-s*.41,.23,-c*.41,kind,.083,.19,.57,.22*power);
  }

  // A broad, low fan from a collapsing body. Unlike a step there is
  // no boot print, and a second splash follows the loose weapon.
  function land(x,z,gun,power){
    if(!floor||max(abs(x),abs(z))>22.5)return;
    const kind=floor.surface(x,z),water=kind==='water';
    if(kind===wood)return;
    const reach=gun?.06:.205,k=(gun?.57:1)*(.4+.6*power);
    if(water)wake(x,z,1.54*k);
    const count=Math.round((water?24:11)*k);
    for(let i=0;i<count;i++){
      const angle=random()*tau,dx=sin(angle),dz=cos(angle),r=reach*range(.55,1.12);
      const speed=range(.44,water?2.2:1.45)*k;
      fragment(water?DROP:CLOD,x+dx*r,.043,z+dz*r,
        dx*speed,range(.32,water?1.85:1.23)*k,dz*speed,range(.006,water?.014:.021),
        water?.32:kind==='gravel'?range(.067,.2):range(.027,.07),water&&i%8===0);
    }
    if(!gun||water)for(let i=0;i<3;i++){
      const a=i*2.094+random(),dx=sin(a),dz=cos(a);
      mist(x+dx*reach,.058,z+dz*reach,dx*k*.58,.41*k,dz*k*.58,kind,.112,.19*k,
        water?.44:.63,k*(water?.39:kind==='gravel'?.26:.15));
    }
  }
  // A crest hit throws wet, heavy clumps over a fast fan of grit.
  // Reuse the contact stream and save its RNG so both sides of a room
  // see the same sheaves of earth regardless of previous footsteps.
  let blasting=false;
  function purge(b){
    blasting=true;
    for(let i=0;i<12;i++){
      const v=range(2,10);
      mist(b.x+.18*b.nx,b.y,b.z+.18*b.nz,b.nx*v+range(-1,1),range(-3,3),b.nz*v+range(-1,1),
        'water',.17,.83,range(.51,.91),.86);
    }
  }
  function erupt(x,y,z,id,charge=false){
    blasting=true;
    const old=seed;
    seed=337293+413*id;
    const offset=random()*tau;
    for(let i=0;i<7;i++){
      const angle=offset+tau*(i+range(-.28,.28))/7,dx=cos(angle),dz=sin(angle);
      const high=i%2===0,side=high?range(6.2,15.5):range(12,20),rise=high?range(13,23):range(3,10);
      for(let h=0;h<4;h++){
        const t=.15+h*.29,w=range(.63,1.06);
        const b=mist(x+t*dx*.24,y+.082+t*.32,z+t*dz*.24,dx*side*t,rise*t,dz*side*t,
          ground,.18+w*t*.52,w*(1.75-.31*t),range(1.92,3.61),1.18-.32*t);
        const tint=(.017+.063*t)*range(.61,1.22);
        b.r=tint;b.g=tint*.91;b.b=tint*.86;b.rate*=.68;
      }
      const skirt=mist(x+dx*.32,y+.25,z+dz*.32,dx*18,range(1.8,4.7),dz*18,ground,
        range(.39,.64),1.38,range(1,1.86),.71);
      skirt.aspect=.69;
      for(let k=0;k<15;k++){
        const lift=range(3.1,high?11.3:7.7),spray=range(.37,2.12);
        const v=range(1.7,high?6.55:9.33),size=.006+.061*random()**2.6;
        const b=fragment(k===0?CHIP:CLOD,x+dx*.29,y+range(.1,.45),z+dz*.29,
          dx*v+range(-spray,spray),lift,dz*v+range(-spray,spray),size,range(.012,.09));
        b.life=min(2.38,.67+.18*lift);b.bounce=false;
      }
    }
    // A short hot core under the collapsing dust. These use the same
    // soft atlas and particle stream as the seven jets, including at night.
    if(charge)for(let i=0;i<7;i++){
      const a=offset+i*tau/7,v=range(2,6);
      const b=mist(x,y+.12,z,cos(a)*v,range(1,5),sin(a)*v,ground,
        range(.12,.27),range(.39,.87),range(.115,.235),1.6);
      b.r=1.6;b.g=range(.24,.56);b.b=.048;
    }
    seed=old;
  }
  const tangent=new V(),velocity=new V(),lastHit=new V();
  let lastTime=-1;
  function strike(x,y,z,dx,dy,dz,surface){
    if(!floor||max(abs(x),abs(z))>22.5||y>20||y<-.04)return;
    const distance=(camera.position.x-x)**2+(camera.position.z-z)**2;
    if(distance>35**2)return;
    const kind=contact(x,y,z,dx,dy,dz,surface),water=kind==='water',bark=kind===wood;
    const clustered=clock.value-lastTime<.048&&lastHit.distanceToSquared(hit)<.45**2;
    lastHit.copy(hit);lastTime=clock.value;
    if(water&&!clustered)wake(hit.x,hit.z,1.67);
    hit.addScaledVector(normal,.018);
    // Project the incoming velocity onto the face. At a glancing angle
    // the cone carries downrange, at normal incidence it opens radially.
    tangent.set(dx,dy,dz);
    const headOn=max(0,-tangent.dot(normal));
    tangent.addScaledVector(normal,headOn);
    across.crossVectors(normal,abs(normal.y)>.9?right:up).normalize();
    along.crossVectors(normal,across);
    const count=clustered||distance>20**2?5:water?37:kind==='sack'?9:14;
    for(let i=0;i<count;i++){
      const a=tau*random(),speed=range(.49,water?2.5:2.94),lift=range(.83,water?4.73:3.18);
      velocity.copy(normal).multiplyScalar(lift*(.62+.47*headOn))
        .addScaledVector(across,speed*cos(a)).addScaledVector(along,speed*sin(a))
        .addScaledVector(tangent,range(.32,water?2.8:3.9));
      const tile=bark?CHIP:water&&i%7?DROP:CLOD;
      const tone=bark?(i%3?range(.18,.58):.052):water?(tile===DROP?.32:.06):kind==='gravel'?range(.062,.24):
        kind==='sack'?range(.09,.29):range(.025,.093);
      const r=range(.004,tile===CHIP?.012:water?.014:.032);
      fragment(tile,hit.x,hit.y,hit.z,velocity.x,velocity.y+.39,velocity.z,r,tone,water&&(i===1||i===5));
    }
    if(clustered)return;
    for(let i=0;i<(water?5:3);i++){
      const a=tau*random(),fast=i!==0,k=fast?range(.66,1.83):.16;
      velocity.copy(normal).multiplyScalar(fast?range(1.7,water?4.8:3.4):.58)
        .addScaledVector(tangent,fast?2:.53)
        .addScaledVector(across,k*cos(a)).addScaledVector(along,k*sin(a));
      mist(hit.x,hit.y,hit.z,velocity.x,.38+velocity.y,velocity.z,kind,fast?.075:.118,
        fast?.215:.39,fast?range(.26,.54):range(.65,1.15),water?.33:fast?.59:.44);
    }
  }
  let used=0;
  function write(b){
    const p=b.p,v=b.v,t=b.age/b.life;
    const isMist=b.tile===MIST,ink=stream.array;
    const size=b.size+b.grow*sqrt(t),fade=isMist?(1-t)**2:min(1,(b.life-b.age)*7);
    ink[used++]=p.x;ink[used++]=p.y;ink[used++]=p.z;ink[used++]=size;
    ink[used++]=v.x;ink[used++]=v.y;ink[used++]=v.z;
    ink[used++]=b.tile===DROP&&b.size>.008?.23*b.age*(1-smooth(b.age,.034,.139)):
      b.tile===CLOD&&b.life>1?.0048*(1-smooth(b.age,.16,.33)):0;
    ink[used++]=b.spin;ink[used++]=b.aspect*(isMist?1:.87+.33*sin(b.spin*1.62));
    ink[used++]=b.tile;ink[used++]=.49+.34*sin(b.spin);
    ink[used++]=b.r;ink[used++]=b.g;ink[used++]=b.b;ink[used++]=b.alpha*fade;
  }
  function step(dt){
    if(!floor&&!blasting&&(!wetness||clock.value>=traceUntil)){
      if(wetness)clock.value+=dt;
      return;
    }
    clock.value+=dt;
    if(floor)trackStep();
    used=0;
    const drag=Math.exp(-5.6*dt),travel=(1-drag)/5.6;
    for(let i=0;i<clouds.length;i++){
      const b=clouds[i];
      if(b.age>=b.life||(b.age+=dt)>=b.life)continue;
      const p=b.p,v=b.v;
      // Lose the initial momentum quickly, then drift with the prevailing
      // wind toward +X. Integrate the exponential at the actual frame rate.
      p.addScaledVector(v,travel);p.x+=.46*(dt-travel);p.y+=.074*(dt-travel);
      v.multiplyScalar(drag);v.x+=.46*(1-drag);v.y+=.074*(1-drag);
      b.spin+=b.rate*dt;
      if(p.y>-.03)write(b);
    }
    for(let i=0;i<bits.length;i++){
      const b=bits[i];
      if(b.age>=b.life||(b.age+=dt)>=b.life)continue;
      const p=b.p,v=b.v;
      p.addScaledVector(v,dt);p.y-=4.905*dt*dt;v.y-=9.81*dt;b.spin+=b.rate*dt;
      if(p.y<.019&&v.y<0){
        if(b.ring&&floor&&floor.surface(p.x,p.z)==='water')wake(p.x,p.z,.33,true);
        if(!b.bounce||v.y>-.84){b.life=0;continue}
        p.y=.022;b.bounce=false;v.multiplyScalar(.41);v.y*=-.68;
      }
      if(b.age>.105&&!plan.fits(p.x,p.z,p.y,.004,.006)){b.life=0;continue}
      write(b);
    }
    if(floor)waterStep();
    else{
      blasting=used>0;
      if(wetness)writeFilm();
    }
    spray.visible=used>0;quads.instanceCount=used/16;
    if(used)upload(stream,used);
  }
  function reset(){
    blasting=false;floor=isAshline()?map.floors[0]:null;
    resetFilm();
    seed=197317;clock.value=0;lastTime=-1;
    cloudAt=bitAt=markAt=waveAt=ringAt=wetAt=count.value=0;
    for(const b of bits)b.life=0;
    for(const b of clouds)b.life=0;
    for(const m of marks)m.end=0;
    for(const w of waves)w.power=0;
    for(const w of wetSteps)w.time=-10;
    dirty=prints.visible=spray.visible=false;
    decals.setDrawRange(0,0);quads.instanceCount=0;
  }
  return {attach,reset,step,foot,land,erupt,strike,splash,purge};
}
