// The sky and the sea share a narrow band of horizon colour. Low, ragged
// scud goes past the slower shelf cloud. A squall hides the distant swell.
// The sky is drawn behind the deck with depth writes off. Project a
// fork onto a small sector of it only while its cloud is lit.
const strikeMask=texture(512,512,c=>{
  const branch=(x,y,dx,dy,length,width)=>{
    c.beginPath();c.moveTo(x,y);
    const forks=[];
    for(let i=0;i<length;i++){
      x+=dx+rand(-7,7)+(i%7===0?rand(-15,15):0);
      y+=dy+rand(-3,3);
      if(width>1.7&&i>6&&i<length-9&&roll()<.13)
        forks.push([x,y,rand(-6,6),rand(1,5),8+roll()*26,width*.41]);
      c.lineTo(x,y);
    }
    c.strokeStyle='#fff';c.lineJoin='round';c.lineWidth=width;
    c.globalAlpha=.25;c.shadowBlur=21;c.shadowColor='#abd8ff';c.stroke();
    c.globalAlpha=.91;c.shadowBlur=4;c.stroke();
    for(const f of forks)branch(...f);
  };
  branch(266,-7,-.21,6.44,89,2.21);
});
const strikeAxis={value:new T.Vector2()};
const uniforms={...shared,gust:{value:0},bolt:{value:strikeMask},strikeAxis,cloud:sky.material.uniforms.stratus,ice:sky.material.uniforms.cirrus,air:{value:scene.fog.color},shelter:{value:shelter}};
function effect(name,geometry,vertexShader,fragmentShader,props={},order=0,params=uniforms){
  const mat=new T.ShaderMaterial({uniforms:params,vertexShader,fragmentShader,...props});
  const m=new T.Mesh(geometry,mat);
  m.name=name;m.renderOrder=order;m.frustumCulled=false;
  root.add(m);
  return m;
}
const veil={transparent:true,depthWrite:false};
// A taut wind cone. Disturbances propagate from the mouth to the narrow
// tail with a short delay. A strong gust lifts the end and flattens it.
const fabric=new T.CylinderGeometry(.184,.36,3.26,16,24,true);
fabric.boundingSphere=new T.Sphere(new T.Vector3(2.14,0,-.71),2.35);
const sock=effect('Windsock',fabric,`
  uniform float deckTime,gust,storm,late;
  varying float height;
  varying vec3 lit;
  void main(){
    float t=deckTime,u=uv.y,lag=t-.31*u;
    float wave=sin(lag*15.1)+.59*sin(lag*19.7+.43);
    float sag=.22-.078*gust;
    float lift=-u*u*sag+.127*wave*u;
    float sway=(.27*sin(lag*2.7)+.085*sin(lag*11.3))*u;
    vec3 wind=vec3(.951,0.,-.309),crossWind=vec3(.309,0.,.951);
    vec3 radial=vec3(0.,position.x,0.)-crossWind*position.z;
    vec3 p=wind*(.64+u*3.26-.14*(sway*sway+lift*lift))+crossWind*sway;
    p.y+=lift;
    p+=radial*(1.+u*(.086*wave+.063*sin(31.416*uv.x+lag*9.4)));
    height=u;
    float shade=.62+.43*normalize(radial).y;
    lit=vec3(.93,.97,1.)*(shade+.19)*mix(1.21,.217,late)+storm*.41;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,`
  varying float height;
  varying vec3 lit;
  void main(){
    float band=height*5.;
    vec3 dye=mix(vec3(.96,.072,.008),vec3(.87,.86,.74),mod(floor(band),2.));
    float seam=1.-.25*smoothstep(.46,.5,abs(fract(band)-.5));
    gl_FragColor=vec4(lit*dye*seam*(gl_FrontFacing?1.:.43),1.);
  }`,{side:T.DoubleSide});
sock.position.fromArray(windPost);
sock.frustumCulled=true;
const skyBox=effect('Squall',new T.BoxGeometry(),`
  varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
  }`,`
  varying vec3 ray;
  uniform float deckTime,late,storm;
  uniform sampler2D cloud,ice,bolt;
  uniform vec2 strikeAxis;
  uniform vec3 air;
  void main(){
    vec3 d=normalize(ray);
    float h=max(0.,d.y);
    vec2 p=d.xz/(.154+h),wind=deckTime*vec2(-.0058,.0017);
    vec2 n=vec2(p.x+.24*p.y,p.y*1.38);
    float mid=texture2D(cloud,n*.128+wind*.47).r;
    float high=texture2D(ice,p*.49+wind*.14).r;
    float bank=texture2D(cloud,p*.216+wind+.15*mid).r;
    float fold=texture2D(cloud,n*.41+wind*1.36).r;
    float front=.51*mid+.42*bank+.23*fold+.15*high;
    float rim=dot(d,vec3(-.633,.306,-.71));
    float gap=max(0.,rim-.52)*1.9;
    float top=smoothstep(.32,.72,front+.14*h-.165*gap);
    float lip=clamp(.49+2.*(mid-fold)+.1*high,0.,1.);
    vec3 clear=vec3(.314,.402,.468)+gap*gap*vec3(.39,.334,.299);
    vec3 base=mix(clear,mix(vec3(.096,.137,.163),vec3(.031,.051,.067),lip),top);
    base*=.92+high*.19;
    base*=mix(vec3(1.),vec3(.048,.081,.133),late);
    vec3 near=mix(air,base,smoothstep(0.,.228,h));
    if(storm>.001){
      float peak=dot(d.xz,strikeAxis)+d.y*.18;
      vec2 uv=vec2(.5+2.37*dot(d.xz,vec2(-strikeAxis.y,strikeAxis.x)),h*2.65);
      vec3 glow=vec3(.36,.52,.71)*smoothstep(.37,1.,peak)*(.32+1.04*(1.-top));
      if(peak>.8&&min(uv.x,1.-uv.x)>0.&&h<.38){
        float core=texture2D(bolt,uv).a*smoothstep(.004,.047,h)*(1.-smoothstep(.22,.365,h));
        glow+=vec3(2.,2.6,3.1)*core;
      }
      near+=storm*glow*smoothstep(.0,.083,h);
    }
    gl_FragColor=vec4(near,1.);
  }`,{side:T.BackSide,depthWrite:false},50);

// Keep most vertices near the legs, where a wave is seen from above.
// Build a ring with no centre below the opaque deck. The last rows
// flatten into the same coloured mist as the storm front.
function waterMesh(){
  const p=[],idx=[],steps=108,rows=44;
  for(let j=0;j<=rows;j++){
    const a=j/rows,reach=12+36*a+93*a*a*a;
    for(let i=0;i<=steps;i++){
      const angle=i*tau/steps;
      p.push(sin(angle)*reach,sea,cos(angle)*reach);
      if(i&&j){
        const n=j*(steps+1)+i,l=n-steps-1;
        idx.push(l-1,n-1,n,l-1,n,l);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  return g;
}
const ocean=effect('North Sea',waterMesh(),`
  uniform float deckTime;
  varying vec3 at,swell;
  void wave(inout vec3 p,inout vec2 slope,vec2 d,float freq,float height,float speed){
    float a=dot(d,position.xz)*freq-deckTime*speed;
    p.y+=sin(a)*height;
    p.xz+=cos(a)*height*.31*d;
    slope+=d*freq*height*cos(a);
  }
  void main(){
    vec3 p=position;vec2 rise=vec2(0.);
    wave(p,rise,vec2(.95,-.31),.305,1.12,1.76);
    wave(p,rise,vec2(.62,-.78),.486,.65,2.19);
    wave(p,rise,vec2(.98,.185),.76,.295,2.75);
    wave(p,rise,vec2(-.26,-.965),1.35,.17,3.35);
    at=p;swell=vec3(rise,p.y+8.6);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  uniform sampler2D wetGrain;
  uniform float deckTime,late,storm;
  uniform vec3 air;
  varying vec3 at,swell;
  void main(){
    vec2 p=at.xz,w=deckTime*vec2(-.042,.014);
    vec4 broad=texture2D(wetGrain,p*vec2(.054,.083)+w);
    vec4 fine=texture2D(wetGrain,p.yx*vec2(.156,.24)-w*1.7);
    vec3 ray=cameraPosition-at;
    float range=length(ray);
    ray/=max(range,.01);
    vec2 wind=swell.xy+.85*(broad.xy-.5)+.48*(fine.yx-.5);
    vec3 n=normalize(vec3(-wind.x,1.,-wind.y));
    vec3 reflection=reflect(-ray,n);
    float fresnel=pow(1.-clamp(dot(ray,n),.0,1.),3.);
    float h=smoothstep(-1.6,2.1,swell.z+1.15*(broad.b-.5));
    vec3 water=mix(vec3(.006,.019,.024),vec3(.027,.127,.142),h);
    vec3 sky=mix(vec3(.28,.39,.48),vec3(.076,.116,.159),smoothstep(.11,.85,reflection.y));
    water=mix(water,sky,.115+.77*fresnel);
    float sun=max(0.,dot(reflection,vec3(-.633,.306,-.71)));
    water+=vec3(.4,.46,.5)*pow(sun,68.);
    float edge=max(abs(p.x)-17.82,abs(p.y)-21.81);
    float crest=smoothstep(.93,1.62,swell.z+1.54*(broad.b-.55)+.65*(fine.b-.52));
    float streak=smoothstep(.63,.96,broad.b+.6*(fine.b-.5));
    float surf=1.-smoothstep(.14,4.21,edge-.75*swell.z+1.7*(broad.b-.6));
    vec2 d=p-vec2(55.,-12.);
    vec2 q=abs(vec2(.984*d.x+.179*d.y,-.179*d.x+.984*d.y));
    float hull=1.-smoothstep(.3,2.9,max(q.x-3.45,q.y-12.)+.7*(broad.b-.36));
    float foam=clamp(crest+.26*streak+.98*surf+.86*hull,0.,1.)*smoothstep(.18,.76,fine.r*.76+fine.b*.46);
    water=mix(water,vec3(.63,.76,.8),foam);
    water*=mix(vec3(1.),vec3(.068,.122,.183),late)+storm*vec3(.45,.63,.82);
    // Fire reflected in a broken strip across the crests to starboard.
    vec2 hot=normalize(vec2(33.51,4.25)-cameraPosition.xz);
    float flare=pow(max(dot(hot,-normalize(ray.xz)),0.),76.);
    water+=vec3(.68,.21,.046)*flare*smoothstep(.37,.8,wind.x+.23*fine.b);
    gl_FragColor=vec4(mix(water,air,smoothstep(19.,110.,range)),1.);
  }`,{side:T.DoubleSide},6);

// Anchor drops to a world-space grid which wraps around the lens. The
// streak runs with the wind even on a fast turn. Clip its tail as it hits
// the plate or the roof instead of carrying it inside a building.
const rainCount=2800,impactCount=264;
const drops=new T.InstancedBufferGeometry();
drops.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
drops.setIndex([0,1,2,2,3,0]);
const wetSeed=Float32Array.from({length:rainCount*4},roll);
for(let j=0;j<impactCount;j++)wetSeed[j*4+3]*=-1;
drops.setAttribute('seed',new T.InstancedBufferAttribute(wetSeed,4));
drops.instanceCount=rainCount;
const rain=effect('Wind-driven rain',drops,`
  attribute vec4 seed;
  uniform float deckTime,storm,gust;
  uniform sampler2D shelter;
  varying float alpha;
  varying vec2 local;
  void main(){
    vec3 p=seed.xyz*vec3(26.,13.,26.);
    float speed=14.+seed.w*6.;
    p+=vec3(6.4*deckTime+gust,-speed*deckTime,-2.08*deckTime);
    vec3 span=vec3(26.,13.,26.);
    p=cameraPosition+mod(p-cameraPosition+span*.5,span)-span*.5;
    local=position.xy;
    bool hit=seed.w<0.;
    if(hit){
      p.xz=cameraPosition.xz+mod(seed.xz*14.-cameraPosition.xz+7.,14.)-7.;
      p.y=.009;
    }
    float reach=length(cameraPosition-p);
    vec2 trajectory=p.xz+p.y*vec2(.375,-.125);
    float floorY=31.875*textureLod(shelter,.5+trajectory/48.,0.).r;
    if(max(abs(p.x)-17.8,abs(p.z)-21.8)>0.)floorY=-8.6;
    if(hit){
      // Crowns of spray break the highlights on the puddles. Modulo
      // world coordinates keep individual hits stationary during a pan.
      float age=fract(deckTime*(1.55-seed.w)+seed.y)*2.86;
      alpha=floorY==0.?(.37+.23*storm)*max(0.,1.-age)*(1.-smoothstep(1.2,7.7,reach)):0.;
      vec4 q=viewMatrix*vec4(p,1.);
      q.x+=position.x*(.022+.039*age);
      q.y+=position.y*(.026-.04*seed.w)*max(.14,1.-age*age);
      local.y=-position.y-.001;
      gl_Position=projectionMatrix*q;
      return;
    }
    alpha=smoothstep(.38,1.65,reach)*(1.-smoothstep(8.5,12.8,reach))*(.09+.235*seed.w+.13*storm);
    alpha*=smoothstep(floorY,floorY+.13,p.y);
    vec3 q=p+vec3(-.36,1.,.11)*position.y*(.135+.23*seed.w);
    vec4 view=viewMatrix*vec4(q,1.);
    view.x+=position.x*(.0025+reach*.00086);
    gl_Position=projectionMatrix*view;
  }`,`
  varying float alpha;
  varying vec2 local;
  uniform float late;
  void main(){
    float f=local.y<0.?alpha*(1.+local.y)*(1.-smoothstep(.06,.31,abs(abs(local.x)+local.y*.69-.13))):
      alpha*(1.-local.y)*(1.-abs(local.x)*.71);
    gl_FragColor=vec4(mix(vec3(.64,.81,.92),vec3(.185,.269,.356),late),f);
  }`,veil,8);

// A flare pushed almost horizontal by the wind, with a bright core,
// irregular flame tongues and a long, thin streamer of soot.
const fire=effect('Flare',new T.PlaneGeometry(1,1),`
  varying vec2 v;
  void main(){
    v=uv;
    vec3 pt=vec3(33.51,10.21,4.25)+vec3(8.,4.5,-1.5)*uv.x;
    vec3 ray=normalize(cameraPosition-pt);
    vec3 side=normalize(cross(ray,vec3(8.,4.5,-1.5)));
    pt+=side*(uv.y-.5)*(3.36+5.*uv.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }`,`
  uniform sampler2D cloud;
  uniform float deckTime;
  varying vec2 v;
  void main(){
    float n=texture2D(cloud,v*vec2(1.6,1.75)-vec2(deckTime*.58,.16*deckTime)).r;
    float f=texture2D(cloud,v*vec2(.85,1.43)-vec2(deckTime*.39,0.)).r;
    float d=abs(v.y-.5+(f-.48)*(.7*v.x+.32));
    float w=1.-smoothstep(.009,.189+.18*v.x,d+(n-.5)*.21);
    w=max(w,(1.-smoothstep(.045,.14,abs(v.y-.5)))*(1.-smoothstep(.11,.36,v.x)));
    float fire=(1.-smoothstep(.23,.66,v.x+.25*(n-.5)))*w;
    vec3 tint=mix(vec3(.057,.063,.07),vec3(1.55,.24,.026),smoothstep(.11,.42,fire));
    tint+=vec3(1.3,.81,.21)*smoothstep(.51,.87,fire);
    float glow=.57*(1.-smoothstep(.03,.49,d))*(1.-smoothstep(.09,.73,v.x));
    gl_FragColor=vec4(tint+glow*vec3(1.,.24,.038),min(1.,max(fire*2.,w*.47)+glow)*(1.-smoothstep(.58,1.,v.x)));
  }`,{...veil,side:T.DoubleSide,forceSinglePass:true},9);
const {start:stormStart,period:stormPeriod}=floor.storm;
function stormTime(t){
  time.value=t;
  const index=Math.floor((t-stormStart)/stormPeriod);
  const yaw=[.85,-1.09,2.43,-.56][index&3];
  floor.storm.yaw=yaw;strikeAxis.value.set(sin(yaw),-cos(yaw));
  uniforms.gust.value=1.1*sin(.61*t)+.37*sin(1.71*t);
  const dt=(t+stormPeriod-stormStart)%stormPeriod;
  const power=flash.value=dt<1.1?Math.exp(-dt*4.95)*smoothStep(dt,0,.064):0;
  hemi.intensity=(night.value?.49:2.05)+power*(night.value?.45:1.18);
  sun.intensity=(night.value?.54:2.35)+power*(night.value?.63:1.27);
}
/*@@include(rigPlumes.js)*/
function updateWater(){
  drops.instanceCount=sharedGraphics&&scaleStep<17?1760:rainCount;
}
