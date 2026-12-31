// World, view model, small light buffers and one lens/exposure pass.
const weapons=new THREE.Scene(),weaponCam=new THREE.PerspectiveCamera(66,1,.012,4);
const display=new THREE.Scene(),screenCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const target=new THREE.WebGLRenderTarget(2,2,{colorSpace:THREE.SRGBColorSpace});
target.depthTexture=new THREE.DepthTexture(2,2,THREE.UnsignedIntType);
/*@@include(lensOptics.js)*/
/*@@include(air.js)*/
const lens={
  radio:{value:0},
  scale:{value:new THREE.Vector2(1,1)},feed:{value:target.texture},
  warp:lensWarp,rounding:lensRound,port:lensPort,
  focalDepth:{value:target.depthTexture},nearFocus:{value:0},
  wound:{value:new THREE.Vector3(.5,.5,0)},shutter:{value:new THREE.Vector3(0,0,1)},tick:{value:0},afterDark,ashline:{value:0},night:{value:0},flash:{value:0},exposure:{value:1},strain:{value:0},blood:{value:0},
  balance:{value:new THREE.Vector4(1,1,1,.5)}
};
/*@@include(sky.js)*/
/*@@include(diffusion.js)*/
// Only the screen coordinates need interpolation. Work out the camera
// settings at the four vertices and pass them through unchanged.
const lensFrame=`
  varying vec2 v;
  flat varying vec2 texel;
  flat varying float aspect,gain,scatterGain,grainShift,grainGain,falloff,amplify;
  flat varying vec4 grade,blur,bounds;
  flat varying vec3 lift,flare;
`;
display.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:lens,
  // Spend less bandwidth at the blurred edge on integrated graphics.
  // The centre, reticle and the four reconstruction taps stay identical.
  defines:{RIM_TAPS:sharedGraphics?4:6},
  vertexShader:`
    ${lensFrame}
    uniform sampler2D meter,feed;
    uniform float afterDark,night,exposure,tick,strain,flash,nearFocus;
    uniform vec2 scale;
    uniform vec3 shutter;
    uniform vec4 balance;
    void main(){
      v=uv;
      vec2 size=vec2(textureSize(feed,0));
      texel=1./size;aspect=size.x/size.y;
      // Tap limits for the centre and rim, then shutter travel in UV,
      // close focus strength and sharpening strength.
      bounds=vec4(scale-1.1*texel,scale-texel);
      blur=vec4(texel*shutter.xy,shutter.z*nearFocus,.62*shutter.z);
      // The iris follows the picture itself, late and never all the way.
      // Stepping out of a dark hall blows out, then settles.
      float seen=max(.002,texelFetch(meter,ivec2(0),0).r);
      gain=exposure*mix(clamp(pow(mix(.155,.034,afterDark)/seen,.54),.52,1.78),1.,night);
      scatterGain=shutter.z*(1.-.8*night);
      grainShift=mod(tick*170.,111.);
      grainGain=1.-.4*night;
      falloff=(.4+.12*afterDark+.2*strain)*shutter.z;
      float saturation=balance.w-strain*.3;
      grade=vec4(balance.rgb*saturation,1.-saturation);
      lift=vec3(.006,.002,-.005)*balance.r+vec3(-.004,0.,.007)*balance.b;
      flare=flash*vec3(.067,.049,.027);
      amplify=mix(20.,100.+64.*smoothstep(1.5,1.66,exposure),afterDark)*(1.-.62*sqrt(flash));
      gl_Position=vec4(position.xy,0.,1.);
    }`,
  fragmentShader:`
  ${lensFrame}
  uniform sampler2D feed,focalDepth,diffusion,grime;
  uniform vec2 scale,rounding;
  uniform vec3 shutter,wound,warp;
  uniform float radio,tick,blood,ashline,night,flash,exposure,port;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
  }
  void main(){
    vec2 q=v*2.-1.;
    float c2=dot(q*q,rounding);
    float optic=shutter.z;
    if(c2>=1.112&&port==1.){gl_FragColor=vec4(.004,.004,.005,1.);return;}
    vec2 at=q*(warp.x+c2*(warp.y+c2*warp.z))+.5;
    float dropout=0.;
    if(radio>0.){
      float sync=hash(vec2(floor(v.y*94.+tick*19.),floor(tick*24.)));
      dropout=radio*smoothstep(.966-.29*radio,1.,sync);
      at.x=clamp(at.x+dropout*(sync-.77)*.17,.002,.998);
    }
    float rim=smoothstep(.3,1.,c2)*optic;
    vec2 uv=min(at*scale,bounds.xy);
    const vec3 weights=vec3(.245,.68,.075);
    vec3 light,box;
    if(c2>.485){
      // Past the sharp zone the mask leaves every other quad empty. Four
      // taps one pixel off centre always gather equal parts of holes and
      // picture. The jittered spokes then smear along the radius, red
      // outwards and blue inwards, and step sideways in turn to match.
      vec4 near=textureLod(feed,uv+texel,0.)+textureLod(feed,uv-texel,0.)
        +textureLod(feed,uv+vec2(1.,-1.)*texel,0.)+textureLod(feed,uv+vec2(-1.,1.)*texel,0.);
      box=near.rgb/max(.2,near.a);
      float reach=rim*rim*.0265+.0015;
      vec2 radius=q*vec2(aspect,1.);
      vec2 spoke=q*(reach*inversesqrt(dot(radius,radius)))*scale;
      vec2 drag=blur.xy*1.15;
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      vec3 sum=near.rgb*.34,weight=vec3(near.a*.34);
      for(int i=0;i<RIM_TAPS;i++){
        float t=(float(i)+.5+jitter)*(2./float(RIM_TAPS))-1.;
        vec4 s=textureLod(feed,min(uv+(spoke+drag)*t+vec2((i&1)==0?texel.x:-texel.x,0.),bounds.zw),0.);
        vec3 tint=1.+max(vec3(-1.),vec3(1.7*t,-.5*abs(t),-1.7*t))*min(1.,1.6*rim);
        sum+=s.rgb*tint;weight+=s.a*tint;
      }
      light=sum/max(weight,vec3(.05));
    }else{
      // At 12 mm near / 4 m far, .938 to .985 spans 19 to 67 cm. A sleeve
      // near the sensor softens naturally while the front sight stays crisp.
      float defocus=0.;
      if(blur.z>0.){
        float depth=textureLod(focalDepth,uv,0.).r*20.;
        defocus=(1.-smoothstep(.938,.985,depth))*step(.02,depth)*blur.z;
      }
      vec2 shutterUV=blur.xy*(.2*optic+.8*rim);
      vec2 stepUV=texel*(.62+.9*(rim+defocus));
      light=textureLod(feed,uv,0.).rgb;
      vec3 tl=textureLod(feed,uv-stepUV-.62*shutterUV,0.).rgb;
      vec3 tr=textureLod(feed,uv+vec2(stepUV.x,-stepUV.y)-.29*shutterUV,0.).rgb;
      vec3 bl=textureLod(feed,uv+vec2(-stepUV.x,stepUV.y)+.29*shutterUV,0.).rgb;
      vec3 br=textureLod(feed,uv+stepUV+.62*shutterUV,0.).rgb;
      box=(tl+tr+bl+br)*.25;
      float a=dot(weights,tl),b=dot(weights,tr),d=dot(weights,bl),e=dot(weights,br);
      float sum=a+b+d+e;
      float u=a-e,w=b-d;
      vec2 along=vec2(u+w,w-u);
      // The larger absolute component is the sum of both magnitudes.
      float span=abs(u)+abs(w);
      along*=.83/(span+.009+.056*sum);
      // In this zone c2 <= .485, so even at full strength rim < .18.
      vec2 offset=texel*mix(along*(1.+.54*defocus),q*(1.55+2.4*rim),1.4*rim)+shutterUV;
      vec3 outer=textureLod(feed,uv+offset,0.).rgb;
      vec3 inner=textureLod(feed,uv-offset,0.).rgb;
      vec3 edge=mix(outer,inner,.5+vec3(-.98,.0,.98)*rim);
      // Softening and sharpening both scale the difference from the box.
      float detail=1.-min(.88,.045+.7*rim+.51*defocus);
      float sharpen=blur.w*(1.-min(1.,3.*rim+1.5*defocus));
      light=max(vec3(0.),mix(box,mix(light,edge,.71),detail*(1.+sharpen)));
    }
    // Bright openings spill over whatever stands in front of them, and
    // light up the dust and finger marks on the cover glass.
    vec4 veil=textureLod(diffusion,at,0.);
    vec3 scatter=veil.rgb;
    vec3 dirt=textureLod(grime,v,0.).rgb;
    float smear=dirt.r;
    light+=scatter*(.105+.12*rim+.62*smear)*scatterGain;
    light*=gain;
    float luma=dot(light,weights);
    // Sensor noise is strongest where the amplifier works hardest.
    float grain=hash(gl_FragCoord.xy+grainShift)-.5;
    // Both curves contribute while the tube switches on or off.
    vec3 c=vec3(0.);
    if(night<1.){
      c=sqrt(max(light*grade.rgb+luma*grade.w,0.))*1.16;
      // The sensor loses deep shadows and clips whites.
      c=c*(.44+c*(1.68-1.12*min(c,1.)))-.034;
      c+=lift*(1.-c);
      c+=flare*(.44+.8*max(0.,1.-c2));
      c=min(max(c,0.),vec3(1.2));
      vec3 shoulder=max(c-.8,0.);
      c-=1.25*shoulder*shoulder;
    }
    if(night>.01){
      // The meter opens the tube further inside dark rooms. After a shot,
      // gain recovers more slowly than the flash fades.
      float signal=luma*amplify;
      // Compress the amplified scene but leave headroom for the dot on the glass.
      float value=.035+.79*signal/(1.+signal)+luma*(.20+.14*luma);
      // Scatter from bright cores into their immediate neighbours.
      float spill=clamp(2.*exposure*dot(weights,box)-2.*luma,0.,.18);
      value+=spill*(1.-value)+flash*(.07+.19*max(0.,1.-c2));
      // Cool white phosphor. Isolated scintillation recedes in bright light.
      vec3 n=value*(vec3(.38,.99,.89)+value*vec3(.57,.05,.12));
      n+=(grain+16.*max(0.,grain-.464))*max(0.,.085-.074*value);
      c=mix(c,n,night);
    }
    // Falloff across the glass, then the hard edge of the housing.
    c*=1.-smoothstep(.22,1.12,c2)*falloff;
    c+=grain*(.016+.05*optic*(1.-smoothstep(.02,.55,luma)))*grainGain;
    // Keep the damage cue in the sensor image. Repainting a full-window
    // CSS gradient while turning after a hit stalls desktop compositors.
    if(blood>.004&&radio<=0.){
      // Drops on the cover glass, thin at the edge and nearly black where
      // they are deep. Each one dries off at its own moment.
      float wet=smoothstep(1.-blood,1.18-blood,dirt.g)*smoothstep(0.,.1,dirt.g);
      vec3 film=mix(c*vec3(.62,.07,.045),vec3(.085,.006,.004),dirt.b);
      c=mix(c,film+.035*smoothstep(.45,.9,dirt.b)*luma,wet*.93);
    }
    if(wound.z>.001){
      vec2 reach=.707107/max(wound.xy,1.-wound.xy);
      float edge=length((v-wound.xy)*reach);
      float mask=clamp((edge-.37)*1.5873,0.,1.);
      vec3 stain=mix(vec3(.315,.023,.016),vec3(.64,.074,.032),wound.z);
      c=mix(c,stain,wound.z*mask*(.69-.45*ashline));
    }
    if(radio>0.){
      c=mix(c,vec3(dot(c,weights)),.22+radio*.52);
      c+=(.068+.34*radio)*grain-.028*mod(floor(gl_FragCoord.y),2.);
      c=mix(c,vec3(.51+grain),dropout);
    }
    // Each colour focuses at its own radius. Only the narrow band at
    // the housing needs the amber ring outside the blue one.
    vec3 housing=vec3(1.);
    if(c2>.948)housing-=smoothstep(vec3(.99,.972,.948),vec3(1.112,1.078,1.045),vec3(c2))*port;
    gl_FragColor=vec4(max(c,0.)*housing+vec3(.004,.004,.005),1.);
  }`
})));
/*@@include(glare.js)*/
// Keep storage allocated at full size. The lens reads only the current scene
// viewport, so dropping or recovering detail never recreates the framebuffer.
let frameCount=0,frameTime=0,lastFps=0;
let scaleStep=20,scaleLimit=20,quietTime=0,recoverTime=0,late=0,observed=0,elapsedFrame=0;
// Detail that a fast turn smears away is not worth drawing. Spend fewer
// pixels while the picture is streaking, when new geometry also arrives.
let haste=0;
function applyViewport(){
  const step=scaleStep-haste;
  const w=Math.round(target.width*step/20),h=Math.round(target.height*step/20);
  target.viewport.set(0,0,w,h);
  lens.scale.value.set(w/target.width,h/target.height);
}
function resized(){
  weaponCam.aspect=camera.aspect; weaponCam.updateProjectionMatrix();
  // The lens and bloom still run at output size when the scene scales
  // down. Budget both passes at 720p on integrated GPUs across all maps.
  const maxHeight=prefs.quality==='auto'?(softwareRenderer?450:sharedGraphics?720:810):Number(prefs.quality);
  const h=Math.max(1,Math.ceil(Math.min(innerHeight*devicePixelRatio,maxHeight,maxHeight*Math.sqrt(1.78/camera.aspect))));
  const w=Math.max(1,Math.ceil(h*camera.aspect));
  if(target.width!==w||target.height!==h){
    renderer.setSize(w,h,false);
    target.setSize(w,h);
    diffusion.size(w,h);
  }
  // Leave headroom for the opening street while the device warms up.
  // Small displays already fit that budget at their native resolution.
  const largeField=sharedGraphics&&innerHeight*devicePixelRatio>800&&h>=675;
  scaleStep=prefs.quality==='auto'&&(h>720||largeField)?18:20;
  scaleLimit=20;haste=0;recoverTime=quietTime=observed=late=elapsedFrame=0;
  applyViewport();
}
function pace(dt){
  const s=lens.shutter.value,rush=prefs.quality==='auto'&&sharedGraphics?Math.min(3,Math.floor((Math.abs(s.x)+Math.abs(s.y))*1.15)):0;
  if(rush>haste||rush<haste-1||!rush&&haste){haste=rush;applyViewport()}
  if(prefs.quality!=='auto'||elapsed<.2||evacuation>0)return;
  // At 60 Hz, 24 callbacks should take 400 ms. A short callback often
  // makes up for a late one. Require sustained pressure before reducing
  // detail, and keep a single long pause from dominating the sample.
  if(dt>.0195)late++;
  observed++;elapsedFrame+=Math.min(.036,dt);
  if(observed<24)return;
  const old=scaleStep;
  const busy=elapsedFrame>.429||elapsedFrame>.411&&late>=5;
  // Preserve fine distant silhouettes. Only trade away the final steps
  // of detail when the frame rate is well below target.
  if(busy&&scaleStep>11&&(target.viewport.w>610||elapsedFrame>.464)){
    scaleStep=Math.max(11,scaleStep-(elapsedFrame>.62?3:elapsedFrame>.51?2:1));
    scaleLimit=scaleStep;recoverTime=6;quietTime=0;
  }else{
    if((recoverTime-=elapsedFrame)<=0)scaleLimit=20;
    if(late<=3&&elapsedFrame<.409)quietTime+=elapsedFrame;
    else quietTime=Math.max(0,quietTime-2*elapsedFrame);
    const threshold=sharedGraphics&&isAshline()?4.2:2.8;
    if(quietTime>=threshold&&scaleStep<scaleLimit){scaleStep++;quietTime=0}
  }
  if(scaleStep!==old)applyViewport();
  observed=late=elapsedFrame=0;
}
renderer.autoClear=false;
renderer.info.autoReset=false;
renderer.setOpaqueSort((a,b)=>{
  // The moving shadow pass only writes depth. Draw rigid objects together
  // so its shared material switches to the skinning program just once.
  if(scene.overrideMaterial)return (a.object.isSkinnedMesh?1:0)-(b.object.isSkinnedMesh?1:0);
  return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id;
});
// The weapon and arms hide about a quarter of the room, so draw them first.
// They own the nearest twentieth of the depth range, which in the room is a
// hand's width of empty air. The depth test then rejects the walls, smoke
// and grass behind the receiver before any of their light is worked out.
// Glass, flashes and engraving have to wait for the picture they cover.
const KIT_SLICE=.05,KIT_SOLID=1,KIT_CLEAR=4;
const kitSlice=(()=>{
  const gl=renderer.getContext();
  // Shadow maps are drawn at the start of the same call. Narrow the range
  // from the first item in the colour pass, after they have finished.
  const marker=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  marker.frustumCulled=false;marker.renderOrder=-1000;marker.layers.mask=KIT_SOLID|KIT_CLEAR;
  marker.onBeforeRender=()=>gl.depthRange(0,weaponCam.near===camera.near?1:KIT_SLICE);
  weapons.add(marker);
  return {sort(){
    weapons.traverse(o=>{
      if(o.isLight)o.layers.enable(2);
      else if(o.material&&(o.material.transparent||!o.material.depthWrite)&&o!==marker&&o.layers.mask===KIT_SOLID)o.layers.mask=KIT_CLEAR;
    });
  },end:()=>gl.depthRange(0,1)};
})();
function drawKit(layers,fresh){
  weaponCam.layers.mask=layers;
  // The clear layer immediately follows the solids in the same pose.
  weapons.matrixWorldAutoUpdate=layers!==KIT_CLEAR;
  renderer.shadowMap.needsUpdate=!softwareRenderer&&fresh;
  renderer.render(weapons,weaponCam);
  weapons.matrixWorldAutoUpdate=true;
  kitSlice.end();weaponCam.layers.mask=KIT_SOLID|KIT_CLEAR;
}
// A scope's eyepiece cuts a hole through the body of the rifle, and a hand
// round a hostage's wrist has to pass behind it. Both need the room first.
const kitFirst=()=>weapons.visible&&weaponCam.near!==camera.near&&!activeSpec(player).scope&&!lan.watching;
function drawWeaponLayer(fresh=true){
  if(!weapons.visible)return;
  if(weaponCam.near!==camera.near){renderer.clearDepth();lensMask.draw(weaponCam)}
  drawKit(KIT_SOLID|KIT_CLEAR,fresh);
}
function renderLayers(dt=0){
  lensMask.fit();
  lens.ashline.value=+isAshline();
  sky.material.uniforms.source.value.subVectors(sun.position,sun.target.position).normalize();
  renderer.info.reset();
  if(isRig())arenas.active.reflect(dt);
  drawMovingShadows(!dt||!!(++shadowTurn&1)||renderer.shadowMap.needsUpdate);
  scene.matrixWorldAutoUpdate=false;
  renderer.setRenderTarget(target);
  // The alpha channel starts empty and counts the pixels that were shaded.
  const background=scene.background;scene.background=null;
  renderer.setClearColor(0,0);renderer.clear();
  lensMask.draw(camera);
  const ahead=kitFirst(),fresh=!dt||!(shadowTurn&1);
  if(weapons.visible)kitSun.toLight.value.multiplyMatrices(sun.shadow.matrix,camera.matrixWorld);
  const cast=renderer.shadowMap.needsUpdate;
  if(ahead){drawKit(KIT_SOLID,fresh);renderer.shadowMap.needsUpdate=cast}
  const field=!renderer.shadowMap.needsUpdate&&(isAshline()?outdoors.visibility:arenas.active?.visibility);
  if(field)field.begin(camera);
  if(flight.flash)flight.lightClinic(true);
  try{
    scenery.update(viewVolume,field?.clear);
    shotFX.equipmentHits.select();
    renderer.render(scene,camera);
  }
  finally{
    if(flight.flash)flight.lightClinic(false);
    if(field)field.end();
    scene.matrixWorldAutoUpdate=true;scene.background=background;
  }
  if(ahead)drawKit(KIT_CLEAR,false);
  else drawWeaponLayer(fresh);
  diffusion.draw(dt);
  renderer.setRenderTarget(null);
  renderer.render(display,screenCam);
}
function renderView(dt){
  mixAudio();
  if(state!=='playing')return;
  pace(dt);
  renderLayers(dt);
  frameCount++;frameTime+=dt;
  if(frameTime>1.1){
    lastFps=frameCount/frameTime;
    if(prefs.counter)$('fps').textContent=Math.round(lastFps)+' FPS  /  '+target.viewport.w+'p';
    frameCount=frameTime=0;
  }
}
