// A tile of slopes with a separate noise channel for whitecaps. Both
// trains of ripples move in world space, including during the hover.
function waves(){
  const N=256,noise=Float32Array.from({length:N*N},rnd),height=new Float32Array(N*N);
  const cell=(x,y)=>((y&255)<<8)+(x&255);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let n=0;
    for(let k=2;k<=64;k*=2){
      const mask=256/k-1,a=x/k,b=y/k,X=a|0,Y=b|0,u=smoothStep(a-X,0,1),v=smoothStep(b-Y,0,1);
      const get=(i,j)=>noise[cell(i&mask,j&mask)];
      n+=Math.pow(k,.71)*mix(mix(get(X,Y),get(X+1,Y),u),mix(get(X,Y+1),get(X+1,Y+1),u),v);
    }
    height[cell(x,y)]=n;
  }
  const data=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const j=cell(x,y),a=height[cell(x+1,y)]-height[cell(x-1,y)],b=height[cell(x,y+1)]-height[cell(x,y-1)];
    data.set([clamp(128+44*a,0,255),clamp(128+44*b,0,255),clamp(11*height[j]-51,0,255),255],4*j);
  }
  const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t;
}
// Soft waterline distance field around just the exposed scanned rocks.
// Compute it at load time. The existing wave slopes animate the edges.
function foamMask(){
  const w=64,h=1024,field=new Uint8Array(w*h);
  for(const {mesh,items} of deck.scenery.batches){
    const pos=mesh.geometry.attributes.position.array;
    for(const it of items){
      if(it.name!=='reef'||it.x<8)continue;
      for(let j=it.vertex;j<it.vertex+it.model.nv;j+=2){
        if(pos[3*j+1]<sea-.09)continue;
        const X=Math.round((pos[3*j]-7)*4),Z=Math.round((pos[3*j+2]-80)*4);
        for(let z=Math.max(0,Z-6);z<=Math.min(h-1,Z+6);z++)for(let x=Math.max(0,X-6);x<=Math.min(w-1,X+6);x++){
          const at=z*w+x,value=255-7*((x-X)**2+(z-Z)**2);
          if(value>field[at])field[at]=value;
        }
      }
    }
  }
  const texture=new T.DataTexture(field,w,h,T.RedFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}
const normalMap=waves();
// Return the displacement and its two horizontal derivatives. Concentrate
// the grid near the eye and stretch the outer rings beyond the fog.
const waveShape=`
  uniform float t;
  vec3 swell(vec2 p){
    vec3 s=vec3(0.);
    ${swellBands.map(([a,k,l,w])=>`{
      vec2 v=vec2(${k},${l});
      float u=dot(p,v)+${w}*t;
      s+=${a}*vec3(sin(u),cos(u)*v);
    }`).join('')}
    return s;
  }`;
// A few centimetres of aerated water cover the sand on either side of
// the mesh intersection. Sample identical noise on the two surfaces.
const breakers=`
  vec3 shallow(vec3 light,sampler2D field,vec2 p,float depth,float clock,float dark){
    vec3 beads=texture2D(field,p*1.147+vec2(.12,.026)*clock).rgb;
    float drift=texture2D(field,p*vec2(.416,.73)+.23*beads.rb+vec2(.26,-.031)*clock).r;
    float d=depth+.057*(drift-.47)+.032*(beads.r-.49);
    float lace=.18+.68*smoothstep(.29,.82,beads.g+.61*(drift-.44));
    lace+=.22*(1.-smoothstep(.0,.013,abs(d+.01)));
    vec3 wash=mix(vec3(.13,.19,.19),vec3(.86,.91,.94),lace)*mix(vec3(1.),vec3(.049,.079,.15),dark);
    return mix(light,wash,smoothstep(-.057,-.012,d)*(1.-smoothstep(.017,.082,d)));
  }
`;
const ocean=new T.Mesh(new T.PlaneGeometry(80,80,80,80),new T.ShaderMaterial({
  uniforms:{wave:{value:normalMap},rocks:{value:foamMask()},t:clock,night,air:{value:scene.fog.color},search},
  vertexShader:`${waveShape}
    varying vec3 at;varying vec2 tilt;
    void main(){
      vec2 u=position.xy*vec2(1.,-1.),q=u*u;
      vec2 p=cameraPosition.xz+u*(.695+q*(.00056+.00000135*q));
      vec3 s=swell(p);
      tilt=s.yz;
      at=vec3(p.x,${sea}+s.x,p.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
  fragmentShader:`
    varying vec3 at;varying vec2 tilt;
    uniform sampler2D wave,rocks;
    uniform float t,night;
    uniform vec3 air,search;
    ${breakers}
    void main(){
      vec3 ray=cameraPosition-at;
      float d=length(ray);
      ray/=d;
      vec2 p=at.xz;
      vec3 a=texture2D(wave,p*vec2(.051,.118)+t*vec2(.049,.012)).rgb;
      vec3 b=texture2D(wave,p.yx*vec2(.125,.233)+t*vec2(-.018,.091)).rgb;
      vec3 fine=texture2D(wave,p*vec2(.21,.46)+t*vec2(.09,-.11)).rgb;
      vec2 slope=-tilt+.47*(a.xy-.5)+.23*(b.yx-.5)+.1*(fine.xy-.5);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 mirrored=reflect(-ray,n);
      float shore=14.+1.23*sin(p.y*.113)+.65*cos(p.y*.24)-78.*(1.-smoothstep(6.,90.,p.y));
      float x=p.x-shore,depth=smoothstep(.1,19.,x+2.8*a.b);
      vec3 base=mix(vec3(.123,.394,.355),vec3(.009,.071,.102),depth);
      float fresnel=pow(1.-max(dot(ray,n),0.),3.);
      vec3 c=mix(base*(.45+.84*a.b+.4*b.b),vec3(.38,.56,.67),.085+.83*fresnel);
      float sun=max(dot(mirrored,vec3(.565,.676,.469)),0.);
      c+=vec3(1.,.91,.74)*(pow(sun,370.)*3.2+pow(sun,34.)*.21);
      // Beach gradient is 49 mm per metre. Transport foam with each
      // breaker and leave a discontinuous lace at the actual cut line.
      float wash=x+20.41*(at.y-(${sea}))+.67*(a.b-.5)+.42*(fine.g-.5);
      float crest=smoothstep(.025,.091,at.y-(${sea})+.056*(b.b-.5));
      float beach=1.-smoothstep(.22,6.4,x);
      float surf=(1.-smoothstep(.09,1.07,wash))+.41*(1.-smoothstep(.3,2.74,wash));
      surf+=beach*(.14+.88*crest+.36*smoothstep(.71,.96,b.r));
      if(p.y>80.&&p.x<23.){
        vec2 uv=(p+1.14*slope-vec2(7.,80.))/vec2(16.,256.);
        float rock=texture2D(rocks,uv).r;
        float ring=1.-smoothstep(.09,.52,abs(rock-.55-.24*sin(3.3*t+1.2*p.y)));
        surf+=rock*(.14+.46*b.r)+ring*smoothstep(.01,.17,rock)*.76;
        c*=1.-.53*rock;
      }
      float lace=texture2D(wave,p*.81-.18*slope+vec2(.18*t,0.)).r;
      surf*=.11+.85*smoothstep(.16,.87,fine.r)+.39*smoothstep(.18,.85,lace);
      float rotor=length(p-search.xz);
      float blow=(1.-smoothstep(1.,17.,search.y-at.y))*(1.-smoothstep(5.,14.,rotor));
      surf+=blow*(.55+.45*sin(3.*rotor-12.*t+a.b*6.))*(.42+1.4*fine.b);
      float hull=max(abs(p.x)-9.93,abs(p.y)-28.2);
      surf+=.72*(1.-smoothstep(.0,1.3,hull));
      c=mix(c,vec3(.93,.98,1.),clamp(surf*(.29+.67*b.b),0.,1.));
      vec2 q=(p-search.xz+vec2(20.,6.))/vec2(16.,13.);
      c*=mix(vec3(1.),vec3(.044,.069,.135)+.2*(1.-smoothstep(.05,1.2,dot(q,q))),night);
      if(abs(x)<4.5)c=shallow(c,wave,p,.049*x+at.y-(${sea}),t,night);
      c=mix(c,air,smoothstep(31.,141.,d));
      gl_FragColor=vec4(c,1.);
    }`
}));
ocean.frustumCulled=false;ocean.renderOrder=3;root.add(ocean);
/*@@include(coastSkiff.js)*/
const boats=Array.from({length:6},(_,i)=>skiff(i));
// A small patch following each hull casts the contact shadow, churns
// along the chines and spreads astern. Sample the same swell as the sea.
const foam=new T.PlaneGeometry(11,24,10,19);
const wash=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{wave:{value:normalMap},t:clock,night,engine:{value:0}},
  vertexShader:`${waveShape}
    varying vec2 v;
    void main(){
      v=position.xy*vec2(1.,-1.)+vec2(0.,6.2);
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      p.y=${sea}+.054+swell(p.xz).x;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying vec2 v;uniform sampler2D wave;uniform float t,night,engine;
    void main(){
      vec3 a=texture2D(wave,v*vec2(.31,.21)-vec2(0.,t*(.23+.64*engine))).rgb;
      vec2 q=v+.42*(a.rg-.5);
      float w=.814-.071*q.y-.906*(1.-smoothstep(-3.6,-1.,q.y));
      float edge=max(abs(q.x)-w,max(-3.49-q.y,q.y-2.76));
      float shade=.91*(1.-smoothstep(.0,.94,edge));
      float froth=(1.-smoothstep(.042,.39,abs(edge-.14)))*(.16+.57*engine);
      vec2 p=vec2(abs(v.x)*.196,(v.y-2.16)/max(.4,15.*engine));
      float wakes=1.-smoothstep(.005,.12,abs(p.x-.135-.73*p.y+.19*(a.b-.5)));
      float churn=(1.-smoothstep(.03,.4,p.x))*(1.-smoothstep(.14,.67,p.y));
      froth+=engine*(wakes+churn)*smoothstep(0.,.056,p.y)*(1.-smoothstep(.3,1.,p.y));
      float k=clamp(froth*(.16+1.18*a.r),0.,1.);
      vec3 water=mix(vec3(.89,.99,1.),vec3(.06,.1,.17),night);
      gl_FragColor=vec4(mix(vec3(.009,.037,.041),water,k),max(shade,k));
    }`
});
for(const boat of boats){
  const wake=new T.Mesh(foam,wash);
  wake.rotation.x=-PI/2;wake.position.z=6.2;
  wake.onBeforeRender=()=>{
    wash.uniforms.engine.value=boat.userData.speed;
    wash.uniformsNeedUpdate=true;
  };
  boat.add(wake);
}
// Outboard firing step and anchor points. Keep the entire box of the
// cabin, pilots, seats, moving rotor and running lights from the rescue.
const skid=new T.Group();root.add(skid);
box(-1.52,.816,0,.736,.087,4.28,steel,'steel');
for(const s of sides){
  pipe([-1.83,.84,2.08*s],[-1.26,2.46,1.83*s],.037,black);
  pipe([-1.34,2.37,1.91*s],[-2.28,2.37,1.91*s],.053,steel);
  pipe([-1.4,2.41,1.95*s],[-1.4,2.41,-1.95*s],.062,steel);
}
pipe([-2.24,2.37,-1.94],[-2.24,2.37,1.94],.053,black);
for(const s of stations){
  const z=s*gap;
  pipe([-1.38,2.33,z],[-2.24,2.33,z],.045,steel);
  // Shackle for the rope. It hangs right at eye level, so keep it slight.
  box(-2.235,2.325,z,.088,.05,.062,black);ring(-2.235,2.268,z,.031,.0085,grey,true,'solid',8);
  for(let i=-1;i<=1;i++)box(-1.56,.865,z+i*.217,.55,.016,.068,black);
}
finish(skid,false);
const ropes=stations.map(s=>{
  const r=new T.Mesh(new T.CylinderGeometry(.027,.025,1,6),materials.plain.clone());
  r.material.vertexColors=false;r.material.color.setHex(0x403729);r.position.z=s*gap+.235;root.add(r);return r;
});
// Re-use the wave noise for drifting grit in the downwash.
const spray=new T.Mesh(new T.PlaneGeometry(21,21),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{wave:{value:normalMap},t:clock,night,weight:{value:0}},
  vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform sampler2D wave;uniform float t,night,weight;
    void main(){
      float r=length(p),d=texture2D(wave,normalize(p)*.17+vec2(1.,.6)*(r*1.4-t*.63)).r;
      float a=smoothstep(.075,.21,r)*(1.-smoothstep(.23,.5,r))*smoothstep(.34,.8,d);
      gl_FragColor=vec4(mix(vec3(.85,.66,.4),vec3(.18,.17,.135),night),weight*a*.49);
    }`
}));
root.add(spray);spray.rotation.x=-PI/2;
function sail(t,h,stage){
  spray.visible=bird.root.visible&&h.z>183&&h.z<230&&h.x<19&&h.y<8;
  if(spray.visible){
    spray.position.set(h.x,-3.38+.12*sin(t*3),h.z);
    spray.material.uniforms.weight.value=(1-smoothStep(h.y,-3,8))*(1-smoothStep(h.x,11,19));
  }
  skid.visible=bird.root.visible;skid.position.copy(h);skid.quaternion.copy(bird.root.quaternion);
  // The rope is paid out before the first boot goes over the edge.
  for(const r of ropes){
    r.visible=t>21.85&&t<27.7;
    if(!r.visible)continue;
    const length=(h.y+2.37)*smoothStep(t,21.85,22.48)*(1-smoothStep(t,25.12,27.7));
    r.scale.y=length;r.position.set(h.x-r.userData.lane,h.y+2.34-length*.5,h.z-2.12);
  }
  for(let i=0;i<boats.length;i++){
    const b=boats[i],side=i===4?-1:1;
    const p=i>=4?coast.relief(side,t):run(skiffs[i],t);
    const speed=i>=4?smoothStep(p.age,0,1.5)*(1-smoothStep(p.age,3.7,5.4)):1-smoothStep(t,21,25);
    b.userData.speed=speed;
    b.visible=dist(camera.position,p)<scene.fog.far+24;
    b.position.set(p.x,p.y,p.z);
    if(!b.visible)continue;
    // The long keel averages the swell across the bow and transom.
    const {x,z}=p,u=sin(p.yaw),v=cos(p.yaw);
    const trim=.21*(swell(x-2*u,z-2*v,t)-swell(x+2*u,z+2*v,t));
    const roll=.47*(swell(x+v,z-u,t)-swell(x-v,z+u,t));
    b.rotation.set(trim,p.yaw,roll+.014*cos(t*1.92+i),'YXZ');
  }
}
for(const r of ropes)r.userData.lane=r.position.z;
