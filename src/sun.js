// The level keeps a static shadow map. Moving bodies use their own lighter
// depth pass in the same projection, so their shadows also fall on rubble,
// seats, walls and one another. Both samplers use hardware depth comparison.
let drawMovingShadows,lightCharacters,lightSurface,shadowTurn=0;
/*@@include(illuminator.js)*/
// One short local light, shared by the existing world materials. Choose
// the shooter's muzzle or the closest visible flash in a simultaneous burst.
const burstLight={value:new THREE.Vector4(0,0,0,0)},burstPoint=new THREE.Vector3();
let burstStart=-1,burstRange=Infinity,burstOwner,burstPower=1;
function fireLight(a){
  if(isSuppressed(a))return;
  arenas.active?.jostle?.(a.x,a.y+1.35,a.z,1.84);
  const mine=a===player||lan.observing(a),d=mine?0:dist(player,a);
  if(d>17||score-burstStart<.045&&burstRange<d)return;
  if(!mine&&!plan.sees(player,a,player.y+1.45-.48*player.crouch,1.4-.32*a.crouch))return;
  burstStart=score;burstRange=d;burstOwner=mine?player:a;
  const heavy=a.weapon===1&&(a.secondary===1||a.secondary===4);
  burstPower=heavy?1.72:a.weapon?.74:[1.06,1.06,1.38,1.46,1.94,.98,2.06,1.92][a.primary]??1.06;
  const offset=mine?(a.weapon?heavy?.60:.52:.66):.79;
  burstPoint.set(a.x+(a.peekX||0)-offset*Math.sin(a.yaw),
    (a.y||0)+(mine?1.39-.47*a.crouch:1.41-.32*a.crouch)+offset*Math.sin(a.pitch),
    a.z+(a.peekZ||0)-offset*Math.cos(a.yaw));
}
function updateFlashLight(){
  const weight=Math.max(0,1-(score+evacuation-burstStart)*19);
  const c=burstLight.value;
  if(flight.flash){
    // The nearest bounce comes through the open cabin door. All of the
    // occupants and airframe fittings see the same light in camera space.
    const door=wing*2.31,body=bird.root;
    c.set(body.position.x+door*Math.cos(body.rotation.y),body.position.y+1.14,
      body.position.z-door*Math.sin(body.rotation.y),1).applyMatrix4(camera.matrixWorldInverse);
    c.w=4.18*flight.flash;
    return;
  }
  if(fpv.flash(c))return;
  if(isAshline()&&outdoors.counterfire?.flash(c))return;
  if(weight&&burstOwner!==player&&!shotFX.light(burstOwner,burstPoint)){c.w=0;return}
  if(weight)c.set(burstPoint.x,burstPoint.y,burstPoint.z,1).applyMatrix4(camera.matrixWorldInverse);
  c.w=weight*burstPower;
}
function bakeSunlight(){
  function shadowTarget(size){
    const depth=new THREE.DepthTexture(size,size,THREE.UnsignedIntType);
    depth.compareFunction=THREE.LessEqualCompare;
    depth.minFilter=depth.magFilter=THREE.LinearFilter;
    return new THREE.WebGLRenderTarget(size,size,{
      depthTexture:depth,format:THREE.RedFormat,
      minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
    });
  }
  const baked=sun.shadow.map=shadowTarget(sun.shadow.mapSize.x);
  const mobile=shadowTarget(softwareRenderer?512:1280);
  scenery.shadows(sun,baked.depthTexture,mobile.depthTexture);
  kitSun.kitFixed.value=baked.depthTexture;kitSun.kitMobile.value=mobile.depthTexture;
  const view=sun.shadow.camera.clone();
  view.position.copy(sun.position);view.lookAt(sun.target.position);view.layers.set(1);
  // Both cameras render the same scene. Keep the light list stable so
  // Three can reuse its material programs between the two passes. The
  // depth material is unlit and shadow map updates remain off here.
  sun.layers.enable(1);hemi.layers.enable(1);
  const depthOnly=new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.BackSide});
  renderer.initRenderTarget(mobile);
  drawMovingShadows=fresh=>{
    const floor=radiance[level];
    field.value=floor.shelter;
    room.value=isAshline()?ashLight.volume:floor.room;
    // Negative Z selects the outdoor sky grid in the same texture unit.
    indoors.value.set(level<4&&theatre===DISTRICT?1:0,level?28.2:32.1,isAshline()?-1:atSea()?4:level?2.2:.42);
    // The sun's projection never moves. Bodies and the carried weapon take
    // turns to refresh their depth maps, and a shadow one frame late is
    // invisible. Neither pass then lands on the same frame as the other.
    if(!fresh){
      // The colour pass reuses this pass's world matrices. Keep both
      // skeletons and rigid attachments moving at the camera's frame rate
      // even on the frames that reuse the previous shadow texture.
      scene.updateMatrixWorld();
      return;
    }
    view.projectionMatrix.copy(sun.shadow.camera.projectionMatrix);
    const background=scene.background,refresh=renderer.shadowMap.needsUpdate;
    scene.background=null;
    scene.overrideMaterial=depthOnly;
    renderer.shadowMap.needsUpdate=false;
    renderer.setRenderTarget(mobile);
    renderer.clear(false,true,false);
    renderer.render(scene,view);
    renderer.shadowMap.needsUpdate=refresh;
    scene.overrideMaterial=null;
    scene.background=background;
  };
  for(const {shelter,room} of radiance){renderer.initTexture(shelter);renderer.initTexture(room)}
  const field={value:radiance[0].shelter},room={value:radiance[0].room},indoors={value:new THREE.Vector3(1,32.1,.42)};
  const detail=aggregateTexture();
  // Six directions of light are stacked in one volume. Positions, the choice
  // of face and the fade to open sky beyond the shell are worked out at the
  // vertices. A wall square to the building then costs a single lookup.
  const roomVolume=`
    uniform highp sampler3D roomLight;uniform vec3 indoors;
    // Position inside the volume, and how far within the shell it stands.
    vec4 roomPlace(vec3 at){
      vec2 low=clamp((at.xz+vec2(15.,14.05))*2.1,0.,1.);
      vec2 high=clamp((vec2(15.,indoors.y-14.05)-at.xz)*vec2(2.1,indoors.z),0.,1.);
      // The stairs run on above and below their storey. Over the entrance
      // stands the open facade.
      float top=indoors.y>30.&&at.z>-8.6?clamp((4.02-at.y)*3.7,0.,1.):1.;
      return vec4((at.xzy+vec3(15.,14.05,.15))/vec3(30.,indoors.y,4.2),
        indoors.x*low.x*low.y*high.x*high.y*top);
    }
    vec3 roomFace(vec3 c,float face){
      return 3.2*textureLod(roomLight,vec3(c.xy,(clamp(c.z,.0358,.9642)+face)*.1666667),0.).rgb;
    }
    vec3 roomToward(vec3 c,vec3 n){
      return n.x*n.x*roomFace(c,n.x>0.?0.:1.)+n.y*n.y*roomFace(c,n.y>0.?2.:3.)+n.z*n.z*roomFace(c,n.z>0.?4.:5.);
    }
  `;
  function contact(shader,polished,smoothMetal=false){
    sunlight(shader);
    shader.uniforms.enclosure=field;
    shader.uniforms.aggregate={value:detail};
    const sheen=polished?'varying vec3 sheen;\n':'';
    shader.vertexShader='varying vec2 grainUV; varying vec3 shelter; varying vec4 place; flat varying vec4 facing;\n'+sheen+roomVolume+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      vec3 pos=(modelMatrix*vec4(position,1.)).xyz;
      vec3 n=abs(normal);
      vec2 faceUV=n.y>max(n.x,n.z)?position.xz:n.x>n.z?position.zy:position.xy;
      grainUV=vec2(.55*faceUV.x+.17*faceUV.y,-.17*faceUV.x+.55*faceUV.y);
      shelter=(pos.xzy+.28*normal.xzy+vec3(16.,15.,.4))/vec3(32.,42.,4.8);
      place=roomPlace(pos+.15*normal);
      facing=vec4(normal,n.x>.998?step(normal.x,0.):n.y>.998?2.+step(normal.y,0.):n.z>.998?4.+step(normal.z,0.):-1.);
    `+(polished?`
      // Worn tile returns a dull, stretched image of the openings beyond it.
      vec3 view=normalize(cameraPosition-pos);
      float graze=1.-clamp(view.y,0.,1.),square=graze*graze;
      vec3 along=normalize(vec3(-view.x,.12,-view.z));
      vec4 ahead=roomPlace(pos+along*.4+vec3(0.,.15,0.));
      sheen=normal.y>.9?.19*square*square*graze*ahead.w*roomToward(ahead.xyz,along):vec3(0.);
    `:''));
    shader.fragmentShader='varying vec2 grainUV; uniform sampler2D aggregate; varying vec3 shelter; varying vec4 place; flat varying vec4 facing; uniform highp sampler3D enclosure;\n'+sheen+roomVolume+shader.fragmentShader.replace('sunReach*=',`
      vec2 near=texture(enclosure,shelter).rg;
      float block=smoothstep(.14,.58,near.r);
      sunReach=smoothstep(.1,.6,near.g);
      sunReach*=`).replace('#include <lights_fragment_end>',`
      if(place.w>.002)irradiance=mix(irradiance,facing.w>=0.?roomFace(place.xyz,facing.w):roomToward(place.xyz,facing.xyz),place.w);
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse*=1.-.62*block;
      reflectedLight.directDiffuse*=1.-.13*block;
      #ifdef USE_MAP
        vec2 bed=${smoothMetal?'vec2(0.)':'texture2D(aggregate,grainUV).rg-vec2(.502)'};
        reflectedLight.indirectDiffuse*=1.+.49*bed.r;
        reflectedLight.directDiffuse*=1.+dot(vec2(.68,.58),bed);
      #endif
    `+(polished?`
      reflectedLight.indirectDiffuse+=sheen*smoothstep(.05,.34,diffuseColor.g)*(.62+1.3*bed.r)*(1.-.8*block);
    `:''));
  }
  // Three keys its programs by these functions' source, so name all three forms.
  const plain=shader=>contact(shader,false),tiled=shader=>contact(shader,true),paint=shader=>contact(shader,false,true);
  function sunlight(shader){
    lamp.bind(shader);
    shader.uniforms.burstLight=burstLight;
    shader.uniforms.roomLight=room;shader.uniforms.indoors=indoors;
    shader.fragmentShader=lamp.shader+'uniform vec4 burstLight;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      if(lampAxis.w>.001){
        vec3 caught=diffuseColor.rgb*lambertBeam(geometryPosition,geometryNormal);
        // The hard lamp of the trenches meets pale cloth as well as black
        // earth. Roll the top off so a face in the beam is still a face.
        if(lampPower.z>.05)caught/=1.+1.7*max(0.,max(caught.r,max(caught.g,caught.b))-.16);
        reflectedLight.directDiffuse+=caught;
      }
      if(burstLight.w>.001){
        vec3 lightVec=burstLight.xyz-geometryPosition;
        float d2=dot(lightVec,lightVec)+.18;
        float incidence=max(0.,dot(geometryNormal,lightVec))*inversesqrt(d2);
        reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.56,.225)*incidence*
          burstLight.w*max(0.,1.-.035*d2)/(.46+d2);
      }
    `);
    shader.uniforms.sunDepth={value:baked.depthTexture};
    shader.uniforms.movingDepth={value:mobile.depthTexture};
    // Skip both shadow maps on faces turned from the sun and in the parts of
    // the building that direct sun cannot reach.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',`
      sunReach*=step(0.,dot(normal,directionalLights[0].direction));
      #include <lights_fragment_begin>
    `).replace('#include <shadowmap_pars_fragment>',`
      #include <shadowmap_pars_fragment>
      uniform highp sampler2DShadow sunDepth, movingDepth;
      float sunReach=1.;
      float sunlight(vec4 at, float bias) {
        if(sunReach<.004) return 0.;
        // The directional light has an orthographic projection (w = 1).
        if(any(greaterThan(abs(at.xyz - .5), vec3(.5)))) return sunReach;
        vec3 hit=vec3(at.xy, at.z+bias);
        return sunReach*min(texture(sunDepth,hit),texture(movingDepth,hit));
      }
      #define getShadow(map,sz,intensity,bias,radius,coord) sunlight(coord,bias)
    `);
  }
  // People and loose equipment take the light of the room they stand in.
  // Their meshes are fine enough to gather it at the vertices.
  function carried(shader){
    sunlight(shader);
    shader.vertexShader='varying vec4 roomShade;varying float airOpen;\n'+roomVolume+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      vec3 turned=normalize(inverseTransformDirection(transformedNormal,viewMatrix));
      vec3 probe=worldPosition.xyz+.085*turned;
      airOpen=1.;
      if(indoors.z>3.&&abs(probe.x)<7.47&&probe.z< -9.&&probe.z> -26.49&&probe.y<3.08){
        vec2 q=vec2(probe.x-4.75*clamp(floor(probe.x/4.75+.5),-1.,1.),mod(probe.z+13.,4.7)-2.35);
        vec3 tube=abs(probe.x)<2.1&&probe.z> -19.3&&probe.z< -12.?vec3(1.75,.4,.17):vec3(.85,1.22,1.12);
        roomShade=vec4(vec3(.14,.17,.18)+tube*(.56+.25*turned.y)/(1.+.23*dot(q,q)),1.);
      }else if(indoors.z<0.){
        vec4 sky=textureLod(roomLight,probe.xzy/vec3(46.,46.,3.)+vec3(.5,.5,0.),0.);
        float open=clamp(.18+.82*sky.r+.42*dot(sky.gb-.5,turned.xz),.16,1.);
        airOpen=smoothstep(.17,.62,sky.r);
        roomShade=vec4(open*mix(.22,1.,airOpen)*vec3(.96,.98,1.),-1.);
      }else{
        vec4 place=roomPlace(probe+.035*turned);
        roomShade=vec4(place.w>0.?1.2*roomToward(place.xyz,turned):vec3(0.),place.w);
      }
    `);
    // Cloth and skin are three times as pale as wet earth, and the lens is
    // stopped for the earth.
    shader.fragmentShader='varying vec4 roomShade;varying float airOpen;\n'+shader.fragmentShader
      .replace('caught=diffuseColor.rgb*','caught=(lampPower.z>.05?.34:1.)*diffuseColor.rgb*').replace('#include <fog_fragment>',darkAir('airOpen')).replace('#include <lights_fragment_end>',`
      irradiance=roomShade.a<0.?irradiance*roomShade.rgb:mix(irradiance,roomShade.rgb,roomShade.a);
      #include <lights_fragment_end>
    `);
    bird?.cabinLight?.(shader);
    this.figureLight?.(shader);
  }
  lightSurface=m=>{
    if(!m.receiveShadow)return;
    if(m.userData.ashline)m.material.userData.sunlight=sunlight;
    else m.material.onBeforeCompile=m.userData.openAir&&!m.userData.below?sunlight:carried;
  };
  coast.sunlight=sunlight;
  scene.traverse(lightSurface);
  for(const g of scene.children)if(g.name.startsWith('Storey '))for(const m of g.children){
    // Stains are part of the wall behind them. Glass has no grain.
    if(m.name==='sleeve')m.material.onBeforeCompile=shader=>{plain(shader);map.sleeveShader(shader)};
    else if(m.receiveShadow&&(!m.material.transparent||m.name==='stain'||m.name==='tags'))m.material.onBeforeCompile=m.name==='tile'?tiled:m.name==='bodywork'?paint:plain;
  }
  // Kick off the district and storey shaders while the CPU builds
  // the animated cast. The warm pass joins both sets of jobs.
  renderer.setRenderTarget(target);
  renderer.compile(scene,camera);
  renderer.setRenderTarget(null);
  const moving=scene.children.length;
  lightCharacters=()=>{
    for(let i=moving;i<scene.children.length;i++)scene.children[i].traverse(lightSurface);
    for(const {model} of actors)model.root.traverse(m=>{
      if(m.isMesh&&!m.material.transparent)m.layers.enable(1);
    });
    bird.root.traverse(m=>{
      if(m.isMesh&&m.material.colorWrite&&!m.material.transparent)m.layers.enable(1);
    });
  };
}
