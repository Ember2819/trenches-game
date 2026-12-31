// A fixed set of vents, plumes and chunks, local to the last few seconds
// of Rescue. All motion comes from one clock. Only two uniforms change per
// frame. The noise field already belongs to the district sky.
function clinicEffects(root){
  const T=THREE,clock={value:-1},heat={value:0},plumes=[],chunks=[];
  const uniforms={clock,heat,afterDark,field:sky.material.uniforms.stratus};
  let seed=6737;
  function rand(a=0,b=1){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return a+(b-a)*seed/4294967296;
  }
  // Centre and start, initial travel and size, heat, rise and curl.
  function puff(x,y,z,start,dx,dy,dz,r,hot,rise=1,kind=0){
    plumes.push([x,y,z,start,dx,dy,dz,r,hot,rise,rand(0,8),kind]);
  }
  function jet(x,y,z,at,size,roof){
    // The leading tongue has momentum out of the opening. Successive
    // lobes roll up into colder, blackened smoke and drift downwind.
    const count=roof?12:6;
    for(let j=0;j<count;j++){
      const a=j*2.4,q=rand(.35,1);
      const dx=Math.sin(a)*q*size,dy=Math.cos(a)*q*size;
      const speed=rand(.77,1.48)*size;
      puff(x+dx*.38,y+(roof?.3:dy*.24),z+(roof?dy*.45:0),at+rand(0,.138),
        dx*.99,roof?speed*1.17:dy*.78,roof?dy*.76:speed,rand(.56,1.08)*size,
        rand(.92,1.39),rand(1.1,2.32));
    }
    // Pressure-driven white vapour in front of a hot pocket.
    puff(x,y,z,at,0,roof?size:0,roof?0:size,size*2.78,1,0,2);
    for(let j=0;j<(roof?9:4);j++){
      const u=rand(-1,1);
      // Cooler soot rolls over the top of the leading fire, with the
      // fastest, hottest gas still visible through the bottom of the jet.
      puff(x+size*1.07*u,y+size*.39,z+size*rand(-.46,.21),at+rand(.11,.51),
        size*u,roof?size*rand(.8,2.06):size*rand(.44,1.04),roof?rand(-1,1)*size:rand(.38,.84)*size,
        size*rand(.46,.95),rand(.12,.64),rand(1.04,2.07));
    }
    // Slabs, broken frames, and smaller incandescent chips. These have
    // their own angular momentum and can fall back behind the parapet.
    for(let j=0;j<(roof?99:51);j++){
      const a=rand(0,6.28),speed=rand(4,16),dx=Math.sin(a)*speed;
      const dy=(roof?rand(6,17):rand(2,9))+Math.cos(a)*2;
      const dz=roof?Math.cos(a)*speed*.81:rand(4,17);
      const chip=j%4===0,scale=chip?rand(.027,.071):.033+rand()**4*.354;
      chunks.push([x+rand(-1.61,1.61),y+rand(-.31,.45),z+rand(-.4,.44),at+rand(0,.23),
        dx,dy,dz,scale,rand(2.8,11),rand(0,6.28),j%15===1?4.37:rand(.72,1.81),chip?2:rand(.23,.87)]);
      if(roof&&j<5){
        // Fine dust follows a few large fragments along the initial arc.
        for(let k=0;k<7;k++){
          const t=.054*k+.15;
          puff(x,y,z,at+t*.55,dx*t,dy*t-4.905*t*t,dz*t,.13+.129*(6-k),.16,1,3);
        }
      }
    }
  }
  jet(-8.9,-5.98,13.49,0,2.82,false);
  jet(-1.77,-3.16,12.17,.12,3.45,false);
  jet(1.91,-.41,4.67,.31,5.43,true);
  jet(8.51,-2.29,13.55,.39,2.87,false);
  jet(-6.92,-.11,-2.65,.83,4.26,true);
  jet(6.77,-9.49,13.79,.99,2.53,false);
  // Dust squeezed horizontally out of each failing slab. The street end
  // catches up to the expanding fire only after the first storey drops.
  for(let j=0;j<43;j++){
    const x=rand(-13.68,13.68),y=rand(-14.28,-11.52);
    puff(x,y,13.83,.81+rand(0,1.3)+.017*x,.27*x,rand(.44,2.36),
      rand(1.4,8.24),rand(2.1,4.43),0,rand(.11,.58),1);
  }
  for(let j=0;j<22;j++){
    const x=rand(-13,13),z=rand(-10,11);
    puff(x,-1,z,.64+rand(0,.53),.26*x,rand(1,4.17),z*.32,rand(2,4.11),0,.82,1);
  }
  // Bright pockets in the settling floors. Individual short tongues of
  // fire emerge at staggered times below the old roof line.
  for(let j=0;j<36;j++){
    const x=[-9,-4,7][j%3]+rand(-1.74,1.74),start=1.28+j*.071;
    puff(x,-8.93-3.14*smoothStep(start,1.41,2.09),14.58,start,
      rand(-.75,.78),rand(1.18,3.5),rand(.69,2.32),rand(1.41,2.61),1.14,1.46);
  }
  // Very small hot particles leave narrow trails in the camera exposure.
  // Work in metres, including the tail, to keep the lower windows and
  // roof in scale with each other as the aircraft pulls clear.
  for(let i=0;i<157;i++){
    const [x,y,z,at,dx,dy,dz]=chunks[Math.floor(rand(0,chunks.length))];
    plumes.push([x,y,z+1.35,at+rand(-.017,.29),dx*1.55,dy*1.44,dz*1.42,rand(.012,.037),
      rand(.62,1.6),rand(.008,.028),rand(.79,1.39),4]);
  }
  // The aircraft stays on the avenue side of the roof. Group by projected
  // depth in that direction. Keeping the order constant avoids popping.
  plumes.sort((a,b)=>(a[2]+a[6]+.47*(a[1]+a[5]))-(b[2]+b[6]+.47*(b[1]+b[5])));
  function instances(mesh,items){
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',mesh.attributes.position);
    if(mesh.attributes.normal)g.setAttribute('normal',mesh.attributes.normal);
    if(mesh.index)g.setIndex(mesh.index);
    const packed=new T.InstancedInterleavedBuffer(new Float32Array(items.flat()),12);
    for(const [i,key] of ['origin','travel','profile'].entries())
      g.setAttribute(key,new T.InterleavedBufferAttribute(packed,4,i*4));
    g.instanceCount=items.length;
    return g;
  }
  const header=`
    attribute vec4 origin,travel,profile;
    uniform float clock,heat,afterDark;`;
  // All sprite profiles fit inside a unit circle. A circumscribed octagon
  // skips the square's empty corners before they reach the fragment stage.
  const rim=new T.CircleGeometry(1/Math.cos(Math.PI/8),8,Math.PI/8);
  const cloud=new T.Mesh(instances(rim,plumes),new T.ShaderMaterial({
    transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms,
    vertexShader:header+`
      varying vec2 p;varying vec4 stage;varying vec3 drift;
      void main(){
        float t=clock-origin.w,kind=profile.w;
        if(t<0.||(kind==2.&&t>1.58)||(kind==3.&&t>1.65)){
          gl_Position=vec4(0.,0.,2.,1.);return;
        }
        if(kind==4.){
          if(t>profile.x){gl_Position=vec4(0.,0.,2.,1.);return;}
          float drag=1.12,tail=profile.y,speed=exp(-drag*t),age=(1.-speed)/drag;
          vec3 at=origin.xyz+travel.xyz*age;
          at.y-=9.81*(t-age)/drag;
          vec3 velocity=travel.xyz*speed;velocity.y-=9.81*age;
          vec4 eye=viewMatrix*vec4(at,1.);
          vec2 wind=mat3(viewMatrix)[0].xy*velocity.x+mat3(viewMatrix)[1].xy*velocity.y+mat3(viewMatrix)[2].xy*velocity.z;
          // Align the quad's +Y with velocity, keeping its front toward
          // the camera even when a falling chip reverses direction.
          vec2 crosswise=vec2(wind.y,-wind.x)/max(.0001,length(wind));
          eye.xy-=wind*tail*(1.-position.y);
          eye.xy+=crosswise*travel.w*position.x;
          gl_Position=projectionMatrix*eye;
          stage=vec4(t,profile.x,kind,profile.z);p=position.xy;drift=vec3(0.);
          return;
        }
        float dust=step(.5,kind),rise=profile.y;
        float spread=1.-exp(-t*mix(4.67,1.49,dust)),lift=t*rise;
        if(kind==3.)spread=1.-exp(-t*11.);
        vec3 delta=travel.xyz*spread+vec3(.41*t*t,lift*(.54+.63*spread),-.24*t);
        float size=travel.w*(.09+spread*.97+t*.16);
        if(kind==2.)size=travel.w*(.37+.76*(1.-exp(-t*15.)));
        vec4 eye=viewMatrix*vec4(origin.xyz+delta,1.);
        // Tighten a jet in the direction across its initial flow.
        eye.xy+=position.xy*size*vec2(1.,.98-.22*dust+.16*rise*spread);
        p=position.xy;
        float curl=profile.z+(t*.28+spread*.38)*sin(profile.z*4.);
        drift=vec3(cos(curl),sin(curl),profile.z);
        stage=vec4(t,profile.x,kind,lift);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform sampler2D field;
      uniform float heat,afterDark;
      varying vec2 p;varying vec4 stage;varying vec3 drift;
      void main(){
        float d=dot(p,p),t=stage.x;
        if(d>1.)discard;
        if(stage.z==4.){
          float glow=(.62+.34*p.y)*(1.-d*d)*(1.-smoothstep(.24,1.,t/stage.y));
          gl_FragColor=vec4(vec3(1.88,.51,.081)*glow*stage.w,0.);return;
        }
        if(stage.z==2.){
          float halo=(.044+afterDark*.156)*(1.-smoothstep(.18,1.58,t))*(1.+.09*sin(19.*t));
          vec3 light=vec3(2.,.82,.231)*exp(-8.4*t)+vec3(1.,.19,.028)*halo;
          gl_FragColor=vec4(light*(1.-d)*(1.-d),0.);return;
        }
        // Advection of two independent frequencies around the lobe.
        // The open sky lights the top and the fire spills up from below.
        vec2 q=mat2(drift.x,drift.y,-drift.y,drift.x)*p;
        vec2 uv=q*.31+drift.z+vec2(.013,-.062)*t;
        float a=texture2D(field,uv).r;
        float b=texture2D(field,uv*2.29+a*.23+vec2(-.073,.05)*t).r;
        float c=texture2D(field,q*1.87+vec2(a,b)*.28+vec2(.06,-.23)*t).r;
        float grain=clamp(a*.48+b*.32+c*.2,0.,1.);
        vec2 rim=p+vec2(a-.5,b-.5)*.55;
        float shape=1.-dot(rim,rim)+1.84*(grain-.5);
        float alpha=smoothstep(.19,.68,shape)*smoothstep(0.,.086,t)*(1.-smoothstep(.62,1.,d));
        if(alpha<.002)discard;
        float sky=clamp(.41+p.y*.44+p.x*.24+1.93*(grain-.5),0.,1.);
        float light=mix(1.,.19,afterDark);
        float base=clamp(1.-.78*p.y,0.,1.4);
        vec3 smoke=mix(vec3(.019,.016,.015),vec3(.222,.201,.183),sky*sky)*light;
        if(stage.z==1.){
          smoke=mix(vec3(.151,.119,.081),vec3(.62,.51,.39),sky)*light;
          alpha*=.75*(1.-smoothstep(2.7,4.1,t));
        }else if(stage.z==3.){
          smoke=vec3(.061,.05,.039)*light;
          alpha*=.91*(1.-smoothstep(.61,1.65,t));
        }
        float level=stage.y*(1.-smoothstep(.12,1.79,t));
        float fire=clamp(level*(.99+.43*shape-1.68*abs(grain-.59)-.33*p.y+.83*(c-b))-.36,0.,1.51);
        vec3 hot=vec3(1.92,.393*fire*fire,.038*pow(fire,5.))*fire*fire;
        float bounce=(.053+.49*heat)*base*(.17+grain)*(.31+level);
        vec3 col=smoke+hot+vec3(1.,.212,.035)*bounce;
        alpha*=1.-smoothstep(1.94,4.36,t);
        gl_FragColor=vec4(col*alpha,alpha);
      }`
  }));
  const pieces=new T.Mesh(instances(new T.DodecahedronGeometry(1,0),chunks),new T.ShaderMaterial({
    uniforms,
    vertexShader:header+`
      varying vec3 tint;
      void main(){
        float t=clock-origin.w;
        if(t<0.||t>4.1){gl_Position=vec4(0.,0.,2.,1.);return;}
        vec3 pos=origin.xyz;
        float chip=step(1.,profile.w);
        // Gravity and a little drag. Fine fragments lose speed faster.
        float drag=mix(.22,.74,chip);
        float age=(1.-exp(-drag*t))/drag;
        pos+=travel.xyz*age;pos.y-=9.81*(t-age)/drag;
        if(pos.y< -15.37){gl_Position=vec4(0.,0.,2.,1.);return;}
        float a=profile.y+t*profile.x;
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 v=position*travel.w*vec3(profile.z,.43,.78);
        v.xz=turn*v.xz;v.xy=turn*v.xy;
        vec3 n=normal;
        n.xz=turn*n.xz;n.xy=turn*n.xy;
        float l=max(0.,dot(n,vec3(.69,.44,.57)));
        tint=vec3(.61,.53,.42)*profile.w*(.17+.85*l)*mix(1.,.21,afterDark);
        tint+=heat*vec3(.43,.094,.016)*(.41-.39*n.y);
        tint=mix(tint,vec3(1.7,.55,.08)*exp(-.92*t),chip);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos+v,1.);
      }`,
    fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`
  }));
  cloud.name='Al Noor / rolling smoke';pieces.name='Al Noor / fragments';
  cloud.renderOrder=8;cloud.frustumCulled=pieces.frustumCulled=false;
  cloud.visible=pieces.visible=false;root.add(cloud,pieces);
  return (t,power)=>{
    clock.value=t;heat.value=power;
    cloud.visible=pieces.visible=t>=0;
  };
}
