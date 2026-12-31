// The optics and exposed metal mirror the current map. The cubemaps are
// captured offline and folded onto one texture, with mirrored gutters.
// Each site spans 112 texels inside a 128-texel pitch. Levels 0..3 stay
// inside its border even when the reflection crosses the back seam.
// Rows run south to north between the actual banks. Used by the
// offline cube capture and the runtime interpolator.
const ashProbes=[
  [-4.6,8.8],[.2,16],[3,9.7],[7.2,6.8],
  [-10,6.6],[-.4,.6],[5.8,2],[12.4,0],
  [-12.4,.4],[-7,-3.2],[0,-4.8],[10.4,-5.8],
  [-6.8,-7],[-3,-9.7],[-.2,-16.2],[4.6,-8.8]
];
const cityMirror=new THREE.Texture(),ashMirror=new THREE.Texture();
const reflectionAtlas={value:cityMirror};
async function loadMirror(t,source){
  t.image=await decodeWebp(source,false,t);t.flipY=false;t.needsUpdate=true;
}
const mirrorReady=Promise.all([
  loadMirror(cityMirror,'@@asset(reflections.webp)'),
  loadMirror(ashMirror,'@@asset(ash-reflections.webp)')
]);
const opticalField={
  reflectionAtlas,
  worldAxes:{value:camera.matrixWorld},
  sites:{value:new THREE.Vector4()},bankSites:{value:new THREE.Vector4()},
  bankBlend:{value:new THREE.Vector2()},
  siteFade:{value:0},
  // The capture holds the open sky and nothing that burns. Its strength
  // falls away underground, and a flame or the lit wall ahead is added on
  // the side that it is on.
  mirrorSky:{value:1},
  flameSide:{value:new THREE.Vector3(0,1,0)},flameGlow:{value:new THREE.Color(0,0,0)},roomGlow:{value:new THREE.Color(0,0,0)}
};
// Each row crosses the trench at a different angle. Interpolate along the
// two surrounding rows, then between them. Matching the actual coordinates
// avoids a pop when two equally close sites swap order while turning.
function forestRow(x,i){
  const a=i+(x>ashProbes[i+2][0]?2:x>ashProbes[i+1][0]?1:0);
  return a+smoothStep(x,ashProbes[a][0],ashProbes[a+1][0]);
}
function rowDepth(u){
  const i=Math.floor(u);
  return mix(ashProbes[i][1],ashProbes[Math.min(i+1,15)][1],u-i);
}
function mirrorRow(u,pair){
  const i=Math.floor(u),x=(.5+(i&3))*.25,y=(.5+(i>>2))*.125+afterDark.value*.5;
  pair.set(x,y,Math.min(.875,x+.25),y);
  return u-i;
}
// Equipment uses one fixed probe per model. The camera keeps its smooth
// interpolation when the player walks between the same rooms.
function sampleReflections(x,z,stationary=false){
  // Cross-fade through the street, the shade of the entrance and the
  // interior. On each floor the central hall connects the two wings.
  let a,b,w;
  if(isAshline()){
    let p=forestRow(x,0),q=forestRow(x,4);
    if(z<rowDepth(q)){
      p=q;q=forestRow(x,8);
      if(z<rowDepth(q)){p=q;q=forestRow(x,12)}
    }
    if(stationary)return Math.round(z<(rowDepth(q)+rowDepth(p))*.5?q:p);
    reflectionAtlas.value=ashMirror;
    opticalField.siteFade.value=mirrorRow(p,opticalField.sites.value);
    opticalField.bankBlend.value.set(mirrorRow(q,opticalField.bankSites.value),
      1-smoothStep(z,rowDepth(q),rowDepth(p)));
    return;
  }
  if(inArena()||atSea()){
    // The atlas is split into rows by location, each with four light probes.
    // Smooth transitions through the entrance, landing pad and cargo lanes.
    if(inMetro()){
      a=x<0?0:1;
      const lane=Math.abs(x);
      b=z>7?2:3;w=z>7?smoothStep(z,7,11):1-smoothStep(lane,1.19,1.81);
    }else if(isRig()){
      a=5;
      if(z< -8&&Math.abs(x)<7.9){b=6;w=smoothStep(-z,8.9,11)}
      else if(x>6.5){b=7;w=smoothStep(x,6.5,10)}
      else{b=4;w=smoothStep(z,6,13)}
    }else if(onPass()){
      a=8;
      if(z>16.2){b=9;w=smoothStep(z,16.2,18.4)}
      else if(x< -6.5){b=11;w=smoothStep(-x,6.5,11)}
      else{b=10;w=1-smoothStep(z,-9,5)}
    }else{
      a=13;
      if(z>28){a=12;b=15;w=smoothStep(z,28,47)}
      else if(z< -7){b=14;w=coast.inside(x,z)?1:0}
      else{b=12;w=smoothStep(z,9,22)}
    }
  }else if(!level&&z>5){
    a=z>16.5?0:z>10?1:2;b=a===2?4:a+1;
    w=1-(a===0?smoothStep(z,16.5,22):a===1?smoothStep(z,10,16.5):smoothStep(z,5,10));
  }else if(level===4){
    a=b=15;w=0;
  }else{
    a=4+3*level;b=a+Math.sign(x);
    w=smoothStep(Math.abs(x),1,7);
    if(!level)w*=1-smoothStep(z,1,5);
  }
  if(stationary)return w>.5?b:a;
  reflectionAtlas.value=inArena()||atSea()?scenery.mirrors:cityMirror;
  opticalField.bankBlend.value.set(0,0);
  const y=afterDark.value*.5;
  opticalField.sites.value.set(((a&3)+.5)*.25,((a>>2)+.5)*.125+y,
                               ((b&3)+.5)*.25,((b>>2)+.5)*.125+y);
  opticalField.siteFade.value=w;
}
const mirroredLight=`
  uniform mat4 worldAxes;
  uniform sampler2D reflectionAtlas;
  uniform vec4 sites,bankSites;
  uniform vec2 bankBlend;
  uniform float siteFade,mirrorSky;
  uniform vec3 flameSide,flameGlow,roomGlow;
  vec3 sampleMirror(vec3 ray,float lod){
    vec3 r=mat3(worldAxes)*ray;
    float toward=max(0.,dot(r,flameSide)*inversesqrt(max(.0001,dot(r,r)))*.62+.38);
    vec3 near=roomGlow+flameGlow*toward*toward*toward*toward;
    r/=dot(abs(r),vec3(1.));
    vec2 oct=r.z<0.?(1.-abs(r.yx))*(step(vec2(0.),r.xy)*2.-1.):r.xy;
    vec2 uv=oct*vec2(56./512.,56./1024.);
    vec3 a=textureLod(reflectionAtlas,sites.xy+uv,lod).rgb;
    vec3 b=textureLod(reflectionAtlas,sites.zw+uv,lod).rgb;
    // Reverse the square root and highlight compression used by the bake.
    vec3 energy=mix(a*a,b*b,siteFade);
    if(bankBlend.y>0.){
      vec3 c=textureLod(reflectionAtlas,bankSites.xy+uv,lod).rgb;
      vec3 d=textureLod(reflectionAtlas,bankSites.zw+uv,lod).rgb;
      energy=mix(energy,mix(c*c,d*d,bankBlend.x),bankBlend.y);
    }
    return .6*mirrorSky*energy/max(vec3(.17),1.-energy)+near;
  }
`;
