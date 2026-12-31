// Keep the shoreline test, baked reflection and occlusion of the original
// puddles. Perturb the reflected ray in their existing pass. Each impulse
// produces a leading crest and weaker, increasingly close trailing waves.
const waves=Array.from({length:12},()=>({x:0,z:0,time:0,power:0}));
const count={value:0},crests={value:new Float32Array(4*waves.length)};
let waveAt=0,ringAt=0;
function bindWater(material){
  const base=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    shader.uniforms.wakeCount=count;
    shader.uniforms.crests=crests;
    shader.fragmentShader=`uniform int wakeCount;uniform vec4 crests[${waves.length}];\n`+
      shader.fragmentShader.replace('vec2 dir=',`
        vec2 tilt=vec2(0.);
        for(int i=0;i<wakeCount;i++){
          vec4 w=crests[i];
          vec2 p=mirrorAt.xz-w.xy;
          float r2=dot(p,p);
          float inner=max(0.,w.z-.22);
          if(r2>(w.z+.09)*(w.z+.09)||r2<inner*inner)continue;
          float d=sqrt(r2+.00001),t=d-w.z+.012*ripple.x;
          float strength=(1.-smoothstep(.012,.085,t))*smoothstep(-.21,-.014,t);
          tilt+=(p/d)*(strength*w.w*sin(t*(71.-112.*t)));
        }
        float front=dot(tilt,ray.xz/dist);
        ray=reflect(vec3(ray.x,-ray.y,ray.z),normalize(vec3(tilt.x*.054,1.,tilt.y*.054)));
        dist=max(.01,length(ray.xz));
        ray.y=max(0.,ray.y);
        vec2 dir=`).replace('#include <opaque_fragment>',`
        // Alternate dark troughs and a thin glint on the windward lip.
        outgoingLight*=1.+.32*clamp(front,-1.,1.);
        outgoingLight+=ashLight*vec3(.079,.101,.13)*max(0.,front-.06)*(.39+.61*soilShade);
        #include <opaque_fragment>`);
  };
  material.needsUpdate=true;
}
// Reserve three slots for falling drops so they cannot evict a fresh wake.
function wake(x,z,power,drop=false){
  const w=waves[drop?9+ringAt++%3:waveAt++%9];
  w.x=x;w.z=z;w.power=power;w.time=clock.value;
}
function waterStep(){
  const a=crests.value;
  let i=0;
  for(let j=0;j<waves.length;j++){
    const w=waves[j];
    if(!w.power)continue;
    const t=clock.value-w.time,life=j<9?1.36:.48;
    if(t>=life){w.power=0;continue}
    a[i++]=w.x;a[i++]=w.z;
    a[i++]=j<9?.048+t*(.83-.17*t):.012+.54*t;
    a[i++]=w.power*(1-smooth(t,0,life))/(1+1.24*t);
  }
  count.value=i/4;
}
