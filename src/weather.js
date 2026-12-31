// One wind field moves loose paper, grit and low haze. Two instanced draws:
// opaque scraps lit from the baked sun map, then soft smoke, dust and shadows.
// Uses its own random sequence and never writes to gameplay state.
function createWeather(scene){
  const T=THREE,tau=Math.PI*2,ease=T.MathUtils.smoothstep;
  let seed=40961;
  const rnd=()=>{
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return (seed>>>0)/4294967296;
  };
  const signed=()=>2*rnd()-1,span=(a,b)=>a+rnd()*(b-a);
  const PAPERS=40,GRIT=130,SMOKE=26,DUST=48;

  function batch(limit,shape,layout,material,order){
    let stride=0;
    for(const [,n] of layout)stride+=n;
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(shape.points,3));
    g.setIndex(shape.index);
    const data=new Float32Array(limit*stride);
    const buffer=new T.InstancedInterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage);
    let offset=0;
    for(const [name,n] of layout){
      g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,offset));offset+=n;
    }
    g.instanceCount=0;
    const mesh=new T.Mesh(g,material);
    mesh.name='Weather';mesh.visible=mesh.frustumCulled=false;mesh.renderOrder=order;
    mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false;
    scene.add(mesh);
    return {
      data,
      upload(at){
        const n=at/stride;
        g.instanceCount=n;mesh.visible=n>0;
        if(n)buffer.needsUpdate=true;
      }
    };
  }

  // A sheet with one torn corner and a crease, five triangles. Grit reuses it.
  const sheet={
    points:[-.5,0,-.5, -.1,0,-.5, .5,0,-.42, .5,0,.34, .34,0,.5, -.08,0,.47, -.5,0,.5],
    index:[0,5,1, 0,6,5, 1,5,4, 1,4,3, 1,3,2]
  };
  const sunMap={value:null};
  const litter=batch(PAPERS+GRIT,sheet,[['place',4],['turn',4],['tint',4],['form',3]],new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{sunDepth:sunMap,sunMatrix:{value:sun.shadow.matrix},afterDark,
      lampAxis:lamp.axis,lampOrigin:lamp.origin,lampPower:lamp.power},
    // Light and the shadow lookup run per vertex. Pixels only add faint print.
    vertexShader:lamp.shader+`
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunMatrix;
      uniform float afterDark;
      attribute vec4 place,turn,tint;
      attribute vec3 form;
      varying vec3 light;varying vec3 print;
      vec3 rotate(vec3 p){return p+2.*cross(turn.xyz,cross(turn.xyz,p)+turn.w*p);}
      void main(){
        float x=position.x;
        vec3 p=vec3(x*form.x,tint.w*(2.*x*x+.7*x*position.z),position.z)*place.w;
        vec3 world=place.xyz+rotate(p);
        vec3 n=rotate(normalize(vec3(-4.*tint.w*x/form.x,1.,-.7*tint.w*x)));
        vec3 eye=cameraPosition-world;
        if(dot(n,eye)<0.)n=-n;
        vec3 at=(sunMatrix*vec4(world+vec3(.02,.035,.02),1.)).xyz;
        float open=textureLod(sunDepth,vec3(at.xy,at.z-.0004),0.);
        float facing=dot(n,vec3(.565,.678,.468));
        vec3 sky=mix(vec3(.36,.27,.2),vec3(.275,.33,.42),.5+.5*n.y);
        light=tint.rgb*form.z*(sky+vec3(2.13,1.83,1.37)*open*(max(facing,0.)+.27*max(-facing,0.)));
        light*=mix(vec3(1.),vec3(.066,.115,.219),afterDark);
        if(lampAxis.w>.001)light+=tint.rgb*lambertBeam(-mat3(viewMatrix)*eye,mat3(viewMatrix)*n);
        print=vec3(position.xz,form.y*(1.-smoothstep(2.,5.,length(eye))));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 light;varying vec3 print;
      void main(){
        float row=step(.56,fract(print.y*12.))*step(abs(print.x),.35)*step(abs(print.y),.39);
        gl_FragColor=vec4(light*(1.-.42*row*print.z),1.);
      }`
  }),0);

  // Wispy density in one 64 px channel, faded to zero at the border.
  function density(){
    const n=64,data=new Uint8Array(n*n),grid=Float32Array.from({length:1024},rnd);
    const noise=(x,y,s)=>{
      const X=Math.floor(x),Y=Math.floor(y),u=ease(x-X,0,1),v=ease(y-Y,0,1);
      const g=(i,j)=>grid[(i*37+j*131+s*251)&1023];
      return (g(X,Y)*(1-u)+g(X+1,Y)*u)*(1-v)+(g(X,Y+1)*(1-u)+g(X+1,Y+1)*u)*v;
    };
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=(x+.5)/32-1,b=(y+.5)/32-1;
      const f=.52*noise(x/13,y/13,1)+.3*noise(x/6,y/6,2)+.18*noise(x/3,y/3,3);
      const r=Math.hypot(a,b)+(f-.5)*.42;
      data[x+y*n]=255*(1-ease(r,.1,.86))*(1-ease(Math.hypot(a,b),.7,.98))*(.3+1.15*f);
    }
    const map=new T.DataTexture(data,n,n,T.RedFormat);
    map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return map;
  }
  const haze=batch(PAPERS+SMOKE+DUST,{points:[-1,-1,0,1,-1,0,1,1,0,-1,1,0],index:[0,1,2,2,3,0]},
    [['place',4],['tint',4],['form',4]],new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{map:{value:density()},afterDark},
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 place,tint,form;
      uniform float afterDark;
      varying vec4 ink;varying vec3 at;
      void main(){
        float c=cos(form.x),s=sin(form.x);
        vec2 q=mat2(c,s,-s,c)*position.xy*place.w;
        q.y*=form.y;
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec3 p=place.xyz+(form.z>.5?vec3(q.x,0.,q.y):right*q.x+up*q.y);
        ink=tint;
        ink.rgb*=mix(vec3(1.),vec3(.063,.089,.158),afterDark);
        // Clear the air around the player before it can cover the sights.
        if(form.z<.5)ink.a*=smoothstep(1.4,4.6,length(cameraPosition-place.xyz)-.4*place.w);
        at=vec3(.5+.5*position.x*form.w,.5+.5*position.y,form.z>.5?1.:p.y);
        gl_Position=ink.a<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D map;
      varying vec4 ink;varying vec3 at;
      void main(){
        gl_FragColor=vec4(ink.rgb,ink.a*texture2D(map,at.xy).r*smoothstep(-.02,.2,at.z));
      }`
  }),3);

  // Keep positions and velocities in each slot from the start. Separate
  // walks over these pools keep the hot property reads predictable.
  const papers=Array.from({length:PAPERS},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,on:false,
    wait:0,rest:true,size:0,aspect:0,yaw:0,pitch:0,roll:0,spin:0,phase:0,hold:0,stir:0,
    curl:0,flex:0,age:0,idle:0,stuck:0,gone:0,floor:0,r:0,g:0,b:0,ink:0}));
  const grit=Array.from({length:GRIT},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,age:0,
    size:0,spin:0,turn:0,hold:0,r:0,g:0,b:0,aspect:0}));
  const wisps=n=>Array.from({length:n},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,age:0,
    size:0,grow:0,spin:0,turn:0,alpha:0,squash:0,r:0,g:0,b:0,flip:1}));
  const smoke=wisps(SMOKE),dust=wisps(DUST);
  const initialSeed=seed;
  let lastStride=0,lastShot=-1;
  // Burnt engine bays and one smouldering bank. The street wind blows west,
  // carrying smoke away from the line between deployment and the entrance.
  const fires=[[-4.25,1.02,18.42,1.9,6.2,.66],[12.35,1.02,16.95,1.5,4.1,.48],[-10.5,1.45,14.6,1.1,4.8,.4]];
  // The forest's own smoke rises beyond the playable ground.
  const embers=[[-24.5,.6,-9.4,1.1,6.4,.5],[23.6,.5,-3.2,.9,6.2,.44],[-3.4,.4,-24.6,1,6,.46],[8.24,.7,.91,.55,4.3,.24],[-13.9,1.2,.84,.6,4.6,.27]];
  const owed=[0,0,0,0,0];
  let floor=null,clock=0,tick=0,wash=0,hubX=0,hubZ=0,smokeAt=0,dustAt=0,gritAt=0,lastImpact=-1,gustDebt=0,washDebt=0;

  // Scale by the larger component as in the two-argument Math.hypot.
  // These inputs are finite. Avoid boxing three numbers per sample.
  function length2D(x,z){
    const hi=Math.max(Math.abs(x),Math.abs(z));
    if(hi===0)return 0;
    const lo=Math.min(Math.abs(x),Math.abs(z))/hi;
    return Math.sqrt(1+lo*lo)*hi;
  }
  // Uneven gusts with long lulls. Position delays make each front travel.
  function gust(t){
    const a=.5+.5*Math.sin(t*.43+1.3*Math.sin(t*.13)),b=.5+.5*Math.sin(t*1.07+2*Math.sin(t*.23));
    return (a*.66+b*.34)**3;
  }
  // Read positions in place and reuse a single wind sample. Each caller
  // takes the components it needs before sampling the next particle.
  const flow={wx:0,wz:0,lift:0};
  const dustOrigin={x:0,y:.1,z:0};
  // No wind and nothing for it to carry in the galleries under Ashline.
  const buried=p=>(p.y||0)<2.2&&map.floors[0].under(p.x,p.z)>0;
  function wind(p){
    const {x,z}=p;
    const swirl=Math.sin(x*.7+clock*.63)*Math.cos(z*.8-clock*.47);
    flow.lift=0;
    if(isAshline()){
      const speed=.58+1.65*gust(clock-x*.1);
      flow.wx=speed;flow.wz=.18*speed+.29*swirl;flow.lift=.11*speed*Math.max(0,swirl);
      if(buried(p)){flow.wx*=.05;flow.wz*=.05;flow.lift*=.05}
    }else if(level===0){
      const g=gust(clock+x*.11),open=ease(z,12.1,15),s=open*(.85+2.9*g);
      const door=Math.exp(-x*x/6-(z-12.8)**2/(z<12.8?17:5));
      flow.wx=-s*(1-.55*door)+.16*swirl;
      flow.wz=.48*s*swirl-door*(.38+1.9*g);
      flow.lift=.22*s*Math.max(0,swirl);
    }else if(level<4){
      // Weak draughts around the open facades. The central rooms stay still.
      const edge=ease(Math.max(Math.abs(x)/14,Math.abs(z)/13),.7,1);
      const s=.1+edge*(.3+1.15*gust(clock+z*.1)),a=.3*x+.47*z+clock*.21;
      flow.wx=s*Math.sin(a);flow.wz=s*Math.cos(a);
    }else{
      const s=1+2*gust(clock-x*.1);
      flow.wx=.91*s;flow.wz=.34*s+.4*swirl;flow.lift=.12*s*Math.max(0,swirl);
      if(wash>.01){
        // The downwash turns into a shallow radial jet along the roof.
        const dx=x-hubX,dz=z-hubZ,r=length2D(dx,dz)+.001;
        const pulse=.8+.2*Math.sin(r*1.9-clock*11+2*Math.sin(Math.atan2(dz,dx)*3));
        const v=9.2*wash*(r/3.8)*Math.exp(1-r/3.8)*pulse*Math.exp(-Math.max(0,p.y)*.7);
        flow.wx=flow.wx*(1-.7*wash)+(dx-.17*dz)*v/r;
        flow.wz=flow.wz*(1-.7*wash)+(dz+.17*dx)*v/r;
        flow.lift+=.13*v*ease(r,2.6,5.5);
      }
    }
    return flow;
  }
  // Matches the diffuse falloff baked into the surrounding floor.
  function shade(x,z){
    if(isAshline()||level===4||level===0&&z>=13.6)return 1;
    const side=clamp((Math.abs(x)-7.5)/6.6,0,1),front=clamp((Math.abs(z)-6.6)/6.6,0,1);
    const hole=1-((x+.31)**2+(z+.51)**2)/32;
    const entrance=level===0?.96-(14-z)*.116-Math.abs(x)*.076:0;
    return Math.min(1,.315+.79*Math.max(side*side,front*front,hole,entrance,0));
  }

  function launch(p,vx,vy,vz){
    p.rest=false;p.vx+=vx;p.vy=Math.max(p.vy,vy);p.vz+=vz;p.stuck=0;
  }
  function place(p,fresh){
    p.on=false;p.wait=.4+rnd();
    for(let i=0;i<9;i++){
      let x,z;
      if(level===0){
        if(!fresh){x=span(2,12.5);z=span(13.8,24.5)}
        else if(rnd()<.62){x=signed()*3.7;z=span(9.8,17.6)}
        else{x=signed()*12.4;z=span(13.8,24.8)}
      }else{x=signed()*13;z=signed()*12}
      if(!floor.pass(x,z,.17)||wellAt(x,z))continue;
      if(!fresh&&(x-camera.position.x)**2+(z-camera.position.z)**2<80)continue;
      const tone=span(.68,1.12),warm=span(.72,.92);
      Object.assign(p,{on:true,rest:true,x,y:0,z,vx:0,vy:0,vz:0,size:span(.13,.27),aspect:span(.58,.86),
        yaw:rnd()*tau,pitch:0,roll:0,spin:signed(),phase:rnd()*tau,hold:span(1.05,2.7),stir:0,
        curl:span(.03,.13),flex:0,age:fresh?1:0,idle:0,stuck:0,gone:0,floor:0,
        r:.55*tone,g:.52*tone,b:.53*tone*warm,ink:rnd()<.7?1:0});
      return;
    }
  }
  // Every particle advances with the same delta. Share exponential
  // responses, keeping the same interpolation as MathUtils.damp.
  const response={stir:0,settle:0,slide:0,roll:0,grip:0,fall:0,drag:0,hop:0};
  function settle(p,dt,speed){
    const {wx,wz}=flow;
    p.idle+=dt;
    p.stir=mix(p.stir,clamp((speed-p.hold*.72)*.8,0,1),response.stir);
    p.flex=p.stir*(.13+.1*Math.sin(p.phase*1.7));
    // A sheet settles flat on whichever face is closest to the floor.
    p.pitch=mix(p.pitch,Math.round(p.pitch/Math.PI)*Math.PI,response.settle);
    p.roll=mix(p.roll,.11*p.stir*Math.sin(p.phase),response.settle);
    // Friction bites and releases, so scraps scuttle along the ground.
    const slip=Math.max(0,p.stir-.42)*(.5+.5*Math.sin(p.phase*.31));
    p.vx=mix(p.vx,wx*slip*.55,response.slide);p.vz=mix(p.vz,wz*slip*.55,response.slide);p.vy=0;
    if(p.vx*p.vx+p.vz*p.vz<.0009)p.vx=p.vz=0;
    if(speed>p.hold&&rnd()<dt*(speed-p.hold)*.8)launch(p,wx*.24,.45+.23*Math.min(speed,5)*rnd(),wz*.24);
    // Replace scraps that have come to rest out of sight.
    if(level===0&&p.idle>16&&p.x<-6&&(p.x-camera.position.x)**2+(p.z-camera.position.z)**2>90&&!p.gone)p.gone=.6;
  }
  function stepPaper(p,dt){
    if(!p.on){if((p.wait-=dt)<=0)place(p,false);return}
    p.age+=dt;
    if(p.gone>0){if((p.gone-=dt)<=0){place(p,false);return}}
    const {wx,wz,lift}=wind(p);
    const speed=length2D(wx,wz),vx=p.vx,vy=p.vy,vz=p.vz;
    p.phase+=dt*(p.rest?7+3*speed:5.2+1.2*speed);
    if(p.rest)settle(p,dt,speed);
    else{
      const {grip,fall}=response;
      p.vx+=(wx+Math.cos(p.yaw)*Math.cos(p.phase)*.52-p.vx)*grip;
      p.vz+=(wz+Math.sin(p.yaw)*Math.cos(p.phase)*.52-p.vz)*grip;
      p.vy+=(-.78+lift+.36*Math.sin(p.phase*1.3)-p.vy)*fall;
      p.yaw+=dt*p.spin*2.6;p.flex=.09+.07*Math.sin(p.phase*1.6);
      p.pitch+=dt*(Math.sign(p.spin)*1.45*Math.min(4.5,length2D(p.vx,p.vz)));
      p.roll=mix(p.roll,.58*Math.sin(p.phase),response.roll);
    }
    if(p.vx||p.vz||!p.rest){
      // Integrate both ends of the step so a brief hop still clears the
      // ground at low frame rates and settles in time for the next hit.
      const x=p.x+(vx+p.vx)*dt*.5,z=p.z+(vz+p.vz)*dt*.5,y=Math.max(p.floor,p.y+(vy+p.vy)*dt*.5);
      if(floor.fits(x,z,y+.03,.05,.03)&&!wellAt(x,z)){p.x=x;p.z=z}
      else{p.vx*=-.16;p.vz*=-.16;p.stuck+=dt}
      p.y=Math.min(y,3.3);
      if(!p.rest){
        p.floor=floor.support(p.x,p.z,p.y+.12,.01);
        if(p.vy<=0&&p.y<=p.floor+.004){
          p.y=p.floor;
          if(p.floor<.02){p.rest=true;p.idle=0;p.stuck=0;p.hold=span(1.05,2.7);p.vx*=.3;p.vz*=.3}
          // Hulls, crates and banks shed paper instead of holding a stiff sheet.
          else{p.vy=.34;p.stuck+=.12}
        }
        if(p.stuck>2&&!p.gone)p.gone=.6;
      }
    }
    if((level===0&&p.x<-13)&&!p.gone)p.gone=.6;
  }

  function dropGrit(b,x,y,z,vx,vy,vz,life,size){
    const tone=span(.55,1.35);
    b.x=x;b.y=y;b.z=z;b.vx=vx;b.vy=vy;b.vz=vz;b.life=life;b.size=size;b.age=0;
    b.hold=span(.9,2.8);b.spin=rnd()*tau;b.turn=signed()*15;
    b.r=.36*tone;b.g=.3*tone;b.b=.225*tone;b.aspect=span(.55,1.1);
  }
  function seedGrit(b){
    let x,z;
    if(wash>.08&&rnd()<.8){
      const a=rnd()*tau,r=span(2,6.8);x=hubX+Math.cos(a)*r;z=hubZ+Math.sin(a)*r;
    }else{
      const a=rnd()*tau,r=1.1+7.4*Math.sqrt(rnd());
      x=camera.position.x+Math.cos(a)*r;z=camera.position.z+Math.sin(a)*r;
    }
    if(!isAshline()&&level===0&&z<11.2&&rnd()<.9||!floor.pass(x,z,.06)||wellAt(x,z)||isAshline()&&map.floors[0].under(x,z))return;
    dropGrit(b,x,0,z,0,0,0,span(2.6,7),span(.011,.026));
  }
  function stepGrit(b,i,dt){
    if(b.age>=b.life){
      if((isAshline()||level===0&&camera.position.z>7||level===4)&&(i+tick)%9===0)seedGrit(b);
      return;
    }
    b.age+=dt;
    const flying=b.y>0||b.vy>0;
    const {wx,wz}=wind(b);
    if(flying){
      const k=response.hop;
      b.vx+=(wx-b.vx)*k;b.vz+=(wz-b.vz)*k;b.y+=(b.vy-4.4*dt)*dt;b.vy-=8.8*dt;
      b.spin+=b.turn*dt;
      if(b.y<=0){
        b.y=0;b.vy=b.vy<-1.1?-.28*b.vy:0;b.vx*=.45;b.vz*=.45;
      }
    }else{
      const drag=response.drag,speed=length2D(wx,wz);
      b.vx*=drag;b.vz*=drag;
      // Low saltation hops keep grit in contact with the street.
      if(speed>b.hold&&rnd()<dt*2.6*(speed-b.hold)){
        b.vx=wx*span(.25,.6);b.vz=wz*span(.25,.6);b.vy=span(.35,.72)+.1*Math.min(speed,7);
      }
    }
    if(b.vx*b.vx+b.vz*b.vz>.0004){
      b.x+=b.vx*dt;b.z+=b.vz*dt;
      if(!((i+tick)&1)&&!floor.fits(b.x,b.z,b.y+.01,.015,.02))b.life=Math.min(b.life,b.age+.05);
    }
  }

  function puff(pool,at,x,y,z,vx,vy,vz,size,grow,life,alpha,squash,r,g,b){
    const p=pool[at%pool.length];
    p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.size=size;p.grow=grow;p.life=life;
    p.alpha=alpha;p.squash=squash;p.r=r;p.g=g;p.b=b;p.age=0;
    p.spin=squash<1?signed()*.12:rnd()*tau;p.turn=squash<1?signed()*.07:signed()*.34;p.flip=rnd()<.5?-1:1;
  }
  function stepSmoke(dt){
    const beds=isAshline()?embers:level===0?fires:null;
    if(beds)for(let i=0;i<beds.length;i++){
      const fire=beds[i];
      owed[i]+=dt*fire[3]*(.8+.4*Math.sin(clock*.7+i*2));
      if(owed[i]<1)continue;
      owed[i]--;
      const [x,y,z,,life,alpha]=fire;
      const c=span(.19,.31);
      puff(smoke,smokeAt++,x+signed()*.24,y,z+signed()*.24,0,.45,0,.13,span(.85,1.3),life*span(.85,1.15),alpha*span(.75,1.1),1,c,c*.94,c*.86);
    }
    for(let slot=0;slot<SMOKE;slot++){
      const b=smoke[slot];
      if(b.age>=b.life)continue;
      const {wx,wz}=wind(b);
      const k=1-Math.exp(-dt*(.35+1.1*b.age/b.life)),t=b.age/b.life;
      b.vx+=(wx*.58-b.vx)*k;b.vz+=(wz*.5+.2*Math.sin(clock*1.3+b.y*2)-b.vz)*k;
      b.vy+=(.95-.45*t-b.vy)*k;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.age+=dt;b.spin+=b.turn*dt;
    }
  }
  function stepDust(dt){
    if(isAshline()||level===0&&camera.position.z>9||level===4){
      const g=gust(clock+(level===0?1:-1)*camera.position.x*.11);
      gustDebt=Math.min(2,gustDebt+dt*Math.max(0,g-.3)*9*(1-wash));
      if(gustDebt>=1){
        gustDebt--;
        const x=camera.position.x+signed()*10,z=camera.position.z+signed()*10;
        if((isAshline()?!map.floors[0].under(x,z):level===4||z>14)&&floor.pass(x,z,.25)){
          dustOrigin.x=x;dustOrigin.z=z;
          const {wx,wz}=wind(dustOrigin);
          if(isAshline())puff(dust,dustAt++,x,.22,z,wx*.8,.06,wz*.7,.52,span(1.4,2.4),span(2.2,3.2),span(.08,.14),.35,.56,.62,.68);
          else puff(dust,dustAt++,x,.14,z,wx*.4,.12,wz*.4,.24,span(.65,1.15),span(1.3,2.2),span(.15,.24),.42,.72,.6,.45);
        }
      }
      washDebt=Math.min(2,washDebt+dt*wash*24);
      if(washDebt>=1){
        washDebt--;
        const a=rnd()*tau,r=span(2.2,4.3),x=hubX+Math.cos(a)*r,z=hubZ+Math.sin(a)*r;
        if(floor.pass(x,z,.1)){
          dustOrigin.x=x;dustOrigin.z=z;
          const {wx,wz}=wind(dustOrigin);
          puff(dust,dustAt++,x,.12,z,wx*.35,.18,wz*.35,.38,span(1.05,1.8),span(1.1,1.75),span(.46,.68)*wash,.5,.78,.66,.5);
        }
      }
    }
    for(let slot=0;slot<DUST;slot++){
      const b=dust[slot];
      if(b.age>=b.life)continue;
      const {wx,wz,lift}=wind(b);
      const k=1-Math.exp(-dt*1.9);
      b.vx+=(wx*.68-b.vx)*k;b.vz+=(wz*.68-b.vz)*k;b.vy+=(.07+lift*.4-b.vy)*k;
      const x=b.x+b.vx*dt,z=b.z+b.vz*dt;
      // Curl up and thin out against a parapet instead of passing through it.
      if(Math.abs(x)>13.4||level===4&&Math.abs(z)>12.4){b.vy+=dt*1.8;b.age+=dt}
      else{b.x=x;b.z=z}
      b.y+=b.vy*dt;b.age+=dt;b.spin+=b.turn*dt;
    }
  }

  const euler=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion();
  // Each pool fits its batch even with a shadow per paper. Write one
  // attribute per line directly into the two interleaved buffers.
  function write(){
    const eye=camera.position,scraps=litter.data,mist=haze.data;
    let i=0,j=0;
    for(let slot=0;slot<PAPERS;slot++){
      const p=papers[slot];
      if(!p.on)continue;
      if((p.x-eye.x)**2+(p.z-eye.z)**2>24*24)continue;
      const size=p.size*Math.min(1,p.age*2.2)*(p.gone>0?Math.min(1,p.gone/.6):1);
      const lean=Math.max(Math.abs(Math.sin(p.pitch)),p.aspect*Math.abs(Math.sin(p.roll)));
      euler.set(p.pitch,p.yaw,p.roll);turn.setFromEuler(euler);
      const l=shade(p.x,p.z),y=p.y+.03+.5*size*lean;
      scraps[i++]=p.x;scraps[i++]=y;scraps[i++]=p.z;scraps[i++]=size;
      scraps[i++]=turn.x;scraps[i++]=turn.y;scraps[i++]=turn.z;scraps[i++]=turn.w;
      scraps[i++]=p.r;scraps[i++]=p.g;scraps[i++]=p.b;scraps[i++]=p.curl+p.flex;
      scraps[i++]=p.aspect;scraps[i++]=p.ink;scraps[i++]=l;
      const height=y-p.floor;
      if(height>.045&&height<1.5){
        // Slide the contact down the sun direction when outside.
        const out=l===1?height:0,fade=1-height/1.5;
        mist[j++]=p.x-.833*out;mist[j++]=p.floor+.027;mist[j++]=p.z-.69*out;mist[j++]=size*(.72+.35*height);
        mist[j++]=.025;mist[j++]=.022;mist[j++]=.02;mist[j++]=.8*fade*fade*(l===1?1:.55);
        mist[j++]=p.yaw;mist[j++]=1;mist[j++]=1;mist[j++]=1;
      }
    }
    for(let slot=0;slot<GRIT;slot++){
      const b=grit[slot];
      if(b.age>=b.life)continue;
      const d=(b.x-eye.x)**2+(b.z-eye.z)**2;
      if(d>196||d+(b.y-eye.y)**2<.16)continue;
      const size=b.size*Math.min(1,b.age*6,(b.life-b.age)*4);
      const s=Math.sin(b.spin*.5),c=Math.cos(b.spin*.5);
      scraps[i++]=b.x;scraps[i++]=b.y+.014+size*.2;scraps[i++]=b.z;scraps[i++]=size;
      scraps[i++]=s*.6;scraps[i++]=s*.64;scraps[i++]=s*.48;scraps[i++]=c;
      scraps[i++]=b.r;scraps[i++]=b.g;scraps[i++]=b.b;scraps[i++]=.46;
      scraps[i++]=b.aspect;scraps[i++]=0;scraps[i++]=shade(b.x,b.z);
    }
    for(let slot=0;slot<SMOKE;slot++){
      const b=smoke[slot];
      if(b.age>=b.life)continue;
      const t=b.age/b.life,k=1+.55*t;
      mist[j++]=b.x;mist[j++]=b.y;mist[j++]=b.z;mist[j++]=b.size+b.grow*t**.8;
      mist[j++]=b.r*k;mist[j++]=b.g*k;mist[j++]=b.b*k;mist[j++]=b.alpha*ease(t,0,.13)*(1-t)**1.35;
      mist[j++]=b.spin;mist[j++]=1;mist[j++]=0;mist[j++]=b.flip;
    }
    for(let slot=0;slot<DUST;slot++){
      const b=dust[slot];
      if(b.age>=b.life)continue;
      const t=b.age/b.life;
      mist[j++]=b.x;mist[j++]=b.y;mist[j++]=b.z;mist[j++]=b.size+b.grow*Math.sqrt(t);
      mist[j++]=b.r;mist[j++]=b.g;mist[j++]=b.b;mist[j++]=b.alpha*ease(t,0,.12)*(1-t);
      mist[j++]=b.spin;mist[j++]=b.squash;mist[j++]=0;mist[j++]=b.flip;
    }
    litter.upload(i);haze.upload(j);
  }

  /*@@include(weatherCloth.js)*/
  function reset(i){
    floor=plans[i];
    seed=initialSeed^i;owed.fill(0);tick=smokeAt=dustAt=gritAt=0;
    lastStride=Math.floor(player.phase/Math.PI);lastShot=burstStart;
    sunMap.value=sun.shadow.map?.depthTexture??null;
    wash=gustDebt=washDebt=0;lastImpact=-1;clock=20;
    for(const pool of [grit,smoke,dust])for(const b of pool)b.life=b.age=0;
    const count=theatre!==DISTRICT?0:i===0?PAPERS:i===4?15:24;
    papers.forEach((p,j)=>{p.on=false;p.wait=j<count?0:Infinity;if(j<count)place(p,true)});
    // Start with smoke already travelling, including after a restart.
    if(atSea()||inArena())floor=null;
    hangings.reset(i);
    if(floor&&i===0)for(let j=0;j<65;j++){clock+=.1;stepSmoke(.1)}
    write();
  }
  function update(dt){
    if(!floor)return;
    // The original surface no longer supports loose paper or rotor dust.
    // The descending slabs carry their own smoke and fragments instead.
    if(flight.rubble){litter.upload(0);haze.upload(0);return}
    dt=Math.min(dt,.05);
    clock+=dt;tick++;
    hangings.update();
    if(level===4){
      const at=bird.root.position;
      hubX=at.x;hubZ=at.z;
      wash=landing>0||evacuation>0?1-ease(at.y,1.4,10.5):0;
    }else wash=0;
    // Sample the nearest visible muzzle once per short burst. Let its
    // height and cover attenuate the pressure before it reaches the floor.
    if(burstStart-lastShot>.18){
      lastShot=burstStart;
      scatter(burstPoint.x,burstPoint.y,burstPoint.z,2.24,.76);
    }
    // Match the operator's boot sound, which advances with actual travel.
    const stride=Math.floor(player.phase/Math.PI);
    if(stride!==lastStride){
      lastStride=stride;
      if(player.ground&&!player.stair&&player.y<.04&&!evacuation&&downTime<0){
        const side=stride%2?.11:-.11;
        scuff(player.x+side*Math.cos(player.yaw),player.z-side*Math.sin(player.yaw),
          player.vx,player.vz,.9-.41*player.crouch);
      }
    }
    response.stir=1-Math.exp(-6*dt);response.settle=1-Math.exp(-13*dt);
    response.slide=1-Math.exp(-9*dt);response.roll=1-Math.exp(-21*dt);
    response.grip=1-Math.exp(-dt*2.7);response.fall=1-Math.exp(-dt*4.4);
    response.drag=Math.exp(-dt*8);response.hop=1-Math.exp(-dt*1.7);
    for(let i=0;i<PAPERS;i++)stepPaper(papers[i],dt);
    for(let i=0;i<GRIT;i++)stepGrit(grit[i],i,dt);
    stepSmoke(dt);stepDust(dt);write();
  }
  // Only touch live particles inside the impulse. Trace the short path to
  // each candidate so a boot or shot beyond a thin wall leaves it still.
  const push={x:0,z:0};
  function impulse(x,y,z,dx,dy,dz,reach,power,carryX,carryZ){
    const d=dx*dx+dy*dy+dz*dz;
    if(d>=reach||floor.trace(x,y+.03,z,dx,dy,dz,1)<1)return 0;
    const k=power*(1-d/reach),out=1/Math.sqrt(dx*dx+dz*dz+.025);
    push.x=k*(dx*out+carryX);push.z=k*(dz*out+carryZ);
    return k;
  }
  function scatter(x,y,z,radius,power,carryX=0,carryZ=0){
    if((x-camera.position.x)**2+(z-camera.position.z)**2>196)return;
    const reach=radius*radius;
    for(const p of papers)if(p.on){
      const k=impulse(x,y,z,p.x-x,p.y-y,p.z-z,reach,power,carryX,carryZ);
      if(!k)continue;
      // At the edge, just curl the corner and let friction slow the slide.
      p.stir=Math.max(p.stir,Math.min(1,1.9*k));
      if(p.rest&&k>.23)launch(p,push.x*1.55,.24+k*(1.53-.18*p.hold),push.z*1.55);
      else{p.vx+=push.x*.55;p.vz+=push.z*.55}
    }
    for(const b of grit)if(b.age<b.life){
      const k=impulse(x,y,z,b.x-x,b.y-y,b.z-z,reach,power,carryX,carryZ);
      if(!k)continue;
      b.vx+=push.x;b.vz+=push.z;
      if(b.y<.03)b.vy=Math.max(b.vy,k*(1.52-.16*b.hold));
    }
    // Roll the dust already in the air sideways, without adding opacity.
    for(const b of dust)if(b.age<b.life){
      const k=impulse(x,y,z,b.x-x,b.y-y,b.z-z,reach,power,carryX,carryZ);
      if(!k)continue;
      b.vx+=push.x*.86;b.vz+=push.z*.86;b.vy=Math.max(b.vy,k*.46);
    }
  }
  function scuff(x,z,dx,dz,power){
    const d=Math.sqrt(dx*dx+dz*dz);
    if(d>.09&&power>.4)scatter(x,0,z,.56,.73*power,.76*dx/d,.76*dz/d);
  }
  function plant(foot,power){
    if(!floor||Math.abs(foot.y)>.04||wellAt(foot.x,foot.z))return;
    scuff(foot.x,foot.z,foot.x-foot.fx,foot.z-foot.fz,power);
  }
  function disturb(x,y,z){
    hangings.kick(x,y,z,1);
    // Group shotgun pellets and close automatic hits. The strike pass
    // already handles fast chips and powder up at the bullet hole.
    if(!floor||clock-lastImpact<.14||y<-.02||y>2.2||wellAt(x,z)||
       (x-camera.position.x)**2+(z-camera.position.z)**2>196)return;
    lastImpact=clock;
    // Move just off the surface before checking what the hit can reach.
    const nx=floor.fits(x+.1,z,y+.01,.02,.02)-floor.fits(x-.1,z,y+.01,.02,.02);
    const nz=floor.fits(x,z+.1,y+.01,.02,.02)-floor.fits(x,z-.1,y+.01,.02,.02);
    x+=nx*.08;z+=nz*.08;
    scatter(x,y,z,1.55,1.06,nx*.3,nz*.3);
    if(y<.66){
      const l=shade(x,z);
      puff(dust,dustAt++,x,y+.07,z,nx*.55,.16,nz*.55,.1,span(.36,.54),span(1.1,1.6),.21,.59,.58*l,.49*l,.38*l);
    }
    for(let j=0;j<2;j++)dropGrit(grit[gritAt++%GRIT],x,Math.max(.01,y),z,
      nx*span(.4,1.2)+signed()*.6,span(.4,1.45),nz*span(.4,1.2)+signed()*.6,span(4,7),span(.013,.026));
  }
  return {reset,update,disturb,plant,blast:hangings.kick};
}
