// Textures stay local to this deployment. A single layout image carries
// painted lanes and contact shadows. The repeating finish supplies the
// centimetre-scale grain, seams and chipped edges seen through the sight.
const lights=[],uploads=[],deckWidth=2*W+.4,deckDepth=2*D+.4;
const texture=(w,h,fn,wrap=false)=>{
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  fn?.(canvas.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(canvas);
  uploads.push(tex);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  if(wrap)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
};
// Store two bands of wave slope, wind foam and patchy water coverage.
// Filter them once here instead of evaluating noise at every fragment.
function weatherMap(){
  const size=256,len=size*size;
  const rnd=Float32Array.from({length:len},roll),wave=new Float32Array(len);
  const at=(x,z)=>(x&255)+((z&255)<<8);
  for(let step=1;step<=64;step*=2){
    const m=256/step-1,weight=Math.pow(step,.64);
    for(let j=0;j<size;j++){
      const z=j/step|0,b=z*size,d=((z+1)&m)*size;
      let v=j/step-z;v*=v*(3-2*v);
      for(let i=0;i<size;i++){
        const x=i/step|0,a=(x+1)&m;
        let u=i/step-x;u*=u*(3-2*u);
        wave[i+j*size]+=weight*(mix(mix(rnd[x+b],rnd[a+b],u),mix(rnd[x+d],rnd[a+d],u),v)-.5);
      }
    }
  }
  const bytes=new Uint8ClampedArray(len*4);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=at(i,j),p=k*4;
    bytes[p]=128+51*(wave[at(i+1,j)]-wave[at(i-1,j)]);
    bytes[p+1]=128+51*(wave[at(i,j+1)]-wave[at(i,j-1)]);
    bytes[p+2]=120+10*wave[k];bytes[p+3]=rnd[k]*255;
  }
  const tex=new T.DataTexture(new Uint8Array(bytes.buffer),size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=tex.needsUpdate=true;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  return tex;
}
const sprayMap=weatherMap();
const plating=texture(512,512,(c,w,h)=>{
  // A mottled zinc base with runoff under each fastener and burnished
  // edges on the high points of the chequer plate.
  c.fillStyle='#c4c6c6';c.fillRect(0,0,w,h);
  c.globalAlpha=.46;
  c.drawImage(map.storeys[0].children.find(m=>m.name==='wall').material.map.image,0,0,w,h);
  c.globalAlpha=1;
  for(let j=0;j<360;j++){
    const x=rand(0,w),y=rand(0,h),s=rand(1,9),l=rand(9,135),g=c.createLinearGradient(x,y,x,y+l);
    g.addColorStop(0,j%4?'#54250655':'#1c1714aa');g.addColorStop(1,'#53200600');
    c.fillStyle=g;c.fillRect(x,y,s,l);
    c.fillStyle='#29130980';c.fillRect(x,y,s,1.7);
  }
  for(let j=0;j<5000;j++){
    c.fillStyle=j%3?'#3b231c55':'#fffbd690';
    c.fillRect(rand(0,512),rand(0,512),rand(.5,5),rand(.3,1.7));
  }
},true);
const sheets=texture(512,512,(c,w,h)=>{
  c.drawImage(plating.image,0,0);
  for(let j=0;j<8;j++){
    const g=c.createLinearGradient(j*64,0,j*64+64,0);
    for(const [p,color] of [[0,'#0001'],[.24,'#0001'],[.27,'#0009'],[.42,'#0006'],[.44,'#0003'],[.79,'#0003'],[.81,'#fff9'],[.96,'#fff5'],[1,'#0000']])g.addColorStop(p,color);
    c.fillStyle=g;c.fillRect(j*64,0,64,512);
  }
  for(const y of [0,497]){
    c.fillStyle='#2b1c1470';c.fillRect(0,y,w,15);c.fillStyle='#18171599';c.fillRect(0,y,512,3);c.fillStyle='#ede8de88';c.fillRect(0,y+4,w,2);
  }
},true);
const deckGrain=texture(512,512,(c,w,h)=>{
  c.drawImage(plating.image,0,0);
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){
    c.save();c.translate(8+i*16,8+j*16);c.rotate((i+j)%2?.72:-.72);
    c.fillStyle='#21170c65';c.fillRect(-6,-1.5,12,3.7);
    c.fillStyle='#e5f0ee99';c.fillRect(-5,-2.1,10,1.6);
    c.restore();
  }
  for(let j=0;j<2;j++){
    c.save();c.translate(256,256);c.rotate(j*PI*.5);c.translate(-256,-256);
    for(const [k,d,color] of [[0,10,'#0003'],[0,3,'#141c1bcc'],[3,1,'#fffc'],[506,6,'#41211288']]){
      c.fillStyle=color;c.fillRect(k,0,d,h);
    }
    for(let i=8;i<512;i+=32){
      c.fillStyle='#140c08c0';c.fillRect(i,7,5,5);c.fillStyle='#ffffd4aa';c.fillRect(i,10,4,2);
    }
    c.restore();
  }
},true);
const layout=texture(1536,1792),pools=texture(512,640);
const signs=[
  ['NORTHSTAR','P R O D U C T I O N    /    07'],['MUSTER  A','LIFEBOATS   →'],['DRILL FLOOR','HARD HAT AREA'],['CONTROL','ACCESS   03'],
  ['PUMPS','P-204   /   WEST'],['SEPARATOR','HIGH PRESSURE'],['FIRE','HOSE   /   30 M'],['GAS','NO SMOKING'],
  ['07','N O R T H   S E A'],['KEEP CLEAR','EMERGENCY EXIT'],['LIFT ZONE','SWL   /   15 t'],['DANGER','HIGH VOLTAGE'],
  ['EXIT  →','MAIN DECK'],['←  EXIT','MAIN DECK'],['T-301','FRESH WATER'],['Z  07','237  415  KG']
];
const print=texture(1536,768,(c,w,h)=>{
  for(const [i,[title,detail]] of signs.entries()){
    c.save();c.translate((i%4)*384,Math.floor(i/4)*192);
    const danger=i===6||i===7||i===11,amber=i===2||i===5||i===9||i===10;
    c.fillStyle=danger?'#c3260f':amber?'#ffbb22':i===1||i===12||i===13?'#007354':'#10344a';
    c.fillRect(0,0,384,192);c.strokeStyle=c.fillStyle=amber?'#181b1a':'#fffde8';
    c.lineWidth=4;c.strokeRect(9,9,366,174);
    c.textAlign='center';c.font=(title.length<5?'104':'79')+'px Head, sans-serif';c.fillText(title,192,113,332);
    c.font='bold 28px Mono,monospace';c.fillText(detail,192,159,326);
    for(let j=0;j<550;j++){c.fillStyle=j%2?'#0006':'#e3d7bf55';c.fillRect(rand(0,384),rand(0,192),rand(.4,6),rand(.6,1.9))}
    c.restore();
  }
});
function sign(x,y,z,w,side,id){
  panel(x,y,z,w,w*.5,side,white,'print','print',.245,.245,(id%4)*.25+.0025,.7525-.25*(id>>2));
}
function light(x,y,z,power,warm=false,inside=false){
  const r=warm?1.72:.81,g=warm?.81:1.03,b=warm?.23:1.23;
  lights.push({x,y,z,power,r,g,b,inside});
  floor.emitters.push(x,y,z,.16*r,.16*g,.16*b,.71);
}
// One camera projection is kept with the wet deck image. Reprojecting
// that image in world space holds the reflections still between updates.
const mirror=new T.WebGLRenderTarget(352,196),reflected=new T.Matrix4();
const shared={occlusion:{value:scenery.siteShade},salt:{value:scenery.wear},wetGrain:{value:sprayMap},deckTime:time,late:night,storm:flash,
  workLamps:{value:pools},deckSize:{value:new T.Vector2(deckWidth,deckDepth)}};
function metal(key,texture,deck=false){
  const m=materials[key]=new T.MeshLambertMaterial({map:texture,vertexColors:true});
  m.shadowSide=T.DoubleSide;
  m.customProgramCacheKey=()=>deck?'rigFloor':'rigPaint';
  m.onBeforeCompile=shader=>{
    coast.sunlight(shader);
    Object.assign(shader.uniforms,shared);
    shader.vertexShader='attribute vec2 siteUV;varying vec2 patchUV;varying vec3 surfaceAt;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      surfaceAt=position;patchUV=siteUV;
    `);
    if(deck)Object.assign(shader.uniforms,{chequer:{value:deckGrain},wetView:{value:mirror.texture},wetClip:{value:reflected}});
    shader.fragmentShader=`
      varying vec3 surfaceAt;
      varying vec2 patchUV;
      uniform sampler2D wetGrain,workLamps,salt,occlusion;
      uniform float deckTime,late,storm;
      uniform vec2 deckSize;
      ${deck?'uniform sampler2D wetView,chequer;uniform mat4 wetClip;':''}
    `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
      vec2 deckUV=.5+vec2(1.,-1.)*surfaceAt.xz/deckSize;
      vec3 fixture=texture2D(workLamps,deckUV).rgb*float(abs(surfaceAt.x)<18.&&abs(surfaceAt.z)<22.);
      float inside=float(abs(surfaceAt.x)<7.69&&surfaceAt.z< -10.&&surfaceAt.z> -19.6&&surfaceAt.y<3.31);
      float ground=1.-smoothstep(2.6,4.7,surfaceAt.y);
      vec3 worldN=inverseTransformDirection(normal,viewMatrix);
      vec3 viewDir=normalize(cameraPosition-surfaceAt);
      float rim=1.-max(0.,dot(viewDir,worldN));
      irradiance*=1.-inside*.71;
      // Amber spill on the lattice directly above the floodlight rails.
      vec3 offset=vec3(surfaceAt.x,0.,surfaceAt.z+.74);
      float mast=1.-smoothstep(5.,61.,dot(offset,offset));
      irradiance+=mast*smoothstep(4.2,8.6,surfaceAt.y)*late*vec3(.56,.27,.098);
      float flame=smoothstep(21.,34.,surfaceAt.x)*(1.-smoothstep(34.,38.,surfaceAt.x));
      irradiance+=flame*flame*vec3(6.3,1.78,.39)*(.88+.13*sin(deckTime*7.3));
      irradiance+=fixture*ground*(1.+.76*max(0.,worldN.y))*mix(1.35,1.08,late);
      #include <lights_fragment_end>
      float room=texture2D(occlusion,patchUV).r;
      reflectedLight.indirectDiffuse*=.104+.956*room*room;
      reflectedLight.directDiffuse*=.56+.48*room;
    `).replace('#include <opaque_fragment>',deck?`
      vec2 p=surfaceAt.xz;
      vec4 wet=texture2D(wetGrain,p*.089);
      vec4 small=texture2D(wetGrain,p*.294+deckTime*vec2(.09,.022));
      float film=(1.-inside)*smoothstep(.19,.69,wet.b*.76+small.b*.24);
      vec3 plate=texture2D(chequer,p*vec2(.38,-.38)).rgb;
      vec3 tread=texture2D(salt,p*vec2(.27,-.28)).rgb;
      float scuffed=smoothstep(.64,.91,tread.r)*.42+smoothstep(.53,.81,tread.b)*.19;
      outgoingLight*=.28+plate*1.06;
      outgoingLight*=.68+.51*tread.g;
      outgoingLight=mix(outgoingLight,vec3(.081,.058,.042)*(1.-.76*late),scuffed);
      vec4 clip=wetClip*vec4(surfaceAt,1.);
      vec2 uv=clip.xy/max(.01,clip.w)*.5+.5;
      float edge=smoothstep(.01,.13,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      vec2 shake=(wet.xy-.5)*.027+(small.xy-.5)*vec2(.012,.051);
      vec3 shine=texture2D(wetView,uv+shake).rgb;
      shine+=texture2D(wetView,uv+vec2(-.003,.019)+shake).rgb;
      shine+=texture2D(wetView,uv+vec2(.003,-.019)+shake).rgb;
      vec3 reflection=mix(fogColor*.7,shine*.333,edge);
      float fresnel=.085+.41*rim*rim;
      outgoingLight=mix(outgoingLight,reflection,(film*.88+.12)*(1.-inside)*fresnel);
      outgoingLight+=fixture*(.035+.12*film)*(.4+.6*rim);
      #include <opaque_fragment>
    `:`
      // Grime runs along the coating. Project in world metres, so bends,
      // clamps and adjacent lengths of tube do not repeat the same streak.
      vec2 uvWear=vec2(surfaceAt.x+.618*surfaceAt.z,.375*surfaceAt.z-surfaceAt.y);
      vec3 scuff=texture2D(salt,uvWear*vec2(.48,.434)).rgb;
      float old=smoothstep(.52,.81,scuff.b+(1.-scuff.g)*.112);
      float rub=smoothstep(.64,.91,scuff.r);
      float useWear=(1.-inside*.77)*(1.-smoothstep(13.,34.,length(cameraPosition-surfaceAt)));
      outgoingLight*=mix(vec3(1.),vec3(.69+.34*scuff.r+.26*scuff.g)+old*vec3(-.11,-.46,-.62),useWear);
      outgoingLight+=(.21+.79*(1.-late))*useWear*(vec3(.058,.023,.009)*old+vec3(.079,.072,.057)*rub);
      vec3 ray=reflect(-viewDir,worldN);
      float wetSheen=max(0.,ray.y*.72+.28)*rim*rim*(.12-.085*late);
      float key=pow(max(0.,dot(ray,vec3(.565,.676,.469))),26.);
      outgoingLight+=(vec3(.67,.83,1.)*(wetSheen+key*(.16-.13*late)))*(1.-.86*inside);
      outgoingLight+=fixture*ground*(.006+.061*rim*rim);
      #include <opaque_fragment>
    `);
  };
}
metal('paint',plating);metal('plate',sheets);metal('print',print);metal('deck',layout,true);
materials.bulb=new T.MeshBasicMaterial({vertexColors:true});
// Draw markings in metres. The larger lettering and chevrons still
// distinguish the routes under water, in night vision and from a drone.
function finishDeck(){
  const c=layout.image.getContext('2d'),w=layout.image.width,h=layout.image.height;
  c.scale(w/deckWidth,h/deckDepth);c.translate(deckWidth/2,deckDepth/2);
  const rect=(x,z,a,b,tint)=>{c.fillStyle=tint;c.fillRect(x-a*.5,z-b*.5,a,b)};
  const rim=(x,z,r,size,color)=>{
    c.lineWidth=size;c.strokeStyle=color;c.beginPath();c.arc(x,z,r,0,tau);c.stroke();
  };
  const line=(x,z,X,Z,d,color)=>{
    c.lineWidth=d;c.strokeStyle=color;c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.stroke();
  };
  const outline=(x,z,a,b,d,tint)=>{
    c.lineWidth=d;c.strokeStyle=tint;c.strokeRect(x-a*.5,z-b*.5,a,b);
  };
  const stencil=(str,x,z,size,tint,angle=0)=>{
    c.save();c.translate(x,z);c.rotate(angle);c.scale(.02,.02);
    c.font=size*50+'px Head,sans-serif';c.fillStyle=tint;c.textAlign='center';
    c.fillText(str,0,0);c.restore();
  };
  const ink='#f4eabe',chrome='#ffb52e';
  rect(0,0,36,44,'#586367');
  rect(-2.9,15.3,13.6,13.2,'#227165');
  rect(.05,.15,13.5,13.4,'#804232');
  rect(0,-14.8,15.3,9.4,'#879490');
  for(const s of sides){
    rect(s*15.95,0,2.94,43,'#37685f');
    rect(s*14.46,0,.125,43,chrome);rect(s*17.2,0,.115,43,chrome);
    for(let z=-20;z<21;z+=5.2){
      for(const k of sides)line(s*15.88+k*.51,z+.38,s*15.88,z-.23,.123,ink);
    }
  }
  outline(0,0,13.36,13.15,.14,chrome);
  outline(0,-14.93,12.8,7.17,.11,ink);
  for(const z of [8.4,-8.3]){
    rect(0,z,29,2.35,'#306455');rect(0,z,29,.06,'#d9e3b35e');
    for(const s of sides)rect(0,z+1.12*s,29,.095,chrome);
  }
  for(const s of sides)for(const x of [-4.2,4.2])for(const z of [-4.6,4.6]){
    const Z=z+s*1.35;
    rect(x,Z,3.22,.21,'#131817');
    for(let i=0;i<11;i++)line(x-1.54+.29*i,Z-.083,x-1.4+.29*i,Z+.083,.135,chrome);
  }
  rim(-3,15.25,6.16,.136,ink);rim(-3,15.25,4.41,.49,chrome);
  for(const s of sides)rect(-3+s*1.12,15.25,.61,4.17,ink);
  rect(-3,15.25,2.24,.52,ink);
  stencil('NS   07',-3,12.31,.78,ink);stencil('12.0 t',-3,18.77,.65,ink);
  stencil('A',3.36,11.8,1.74,ink);stencil('02',-.2,5.6,.83,ink);
  stencil('KEEP CLEAR',9.83,8.77,.63,ink);stencil('03',-.13,-8.1,.81,ink);
  stencil('NO STEP',.2,-20.5,.43,ink);
  for(const x of [-12,12])for(const z of [-14.8,13.6])outline(x,z,4.12,6.82,.145,chrome);
  // Scuffs follow the main traffic. Occasional drag marks cut across
  // sheet joints and painted lettering, including the helideck circle.
  for(let i=0;i<1600;i++){
    const x=rand(-17.5,17.5),z=rand(-21.5,21.5);
    line(x,z,x+rand(-.35,.36),z+rand(-.29,.3),rand(.016,.049),i%4?'#14212050':'#e2d1ac70');
  }
  for(let i=0;i<60;i++){
    const x=rand(-15,15),z=rand(-20,20);
    c.save();c.translate(x,z);c.scale(1,rand(.3,1));
    const r=rand(.24,2.7),g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,'#2613006b');g.addColorStop(1,'#29190b00');
    rect(0,0,r*2,r*2,g);c.restore();
  }
  for(const b of floor.walls){
    if(b.y>.24)continue;
    for(let i=7;i>0;i--){
      const s=.017*i*i;
      rect(b.x,b.z,b.w+s,b.d+s,i>3?'#04131b1d':'#0a110f4f');
    }
  }
  // Paint the local light distribution once. The floor, cabinets and
  // holders can share this even with dozens of individually lit fixtures.
  // RGB encodes linear energy. Composite over opaque black so the
  // canvas upload cannot unpremultiply the dim edges of every cone.
  pools.colorSpace=T.NoColorSpace;
  const ctx=pools.image.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,pools.image.width,pools.image.height);
  ctx.scale(pools.image.width/deckWidth,pools.image.height/deckDepth);
  ctx.translate(deckWidth/2,deckDepth/2);ctx.globalCompositeOperation='lighter';
  for(const l of lights){
    const {x,z,power}=l,r=1.15+1.8*Math.sqrt(power);
    const g=ctx.createRadialGradient(x,z,.1,x,z,r);
    const color=l.b<1?'255,153,57':'176,216,246';
    for(const [t,k] of [[0,.77],[.24,.56],[.54,.26],[1,0]])g.addColorStop(t,'rgba('+color+','+k*min(1,power*.47)+')');
    ctx.fillStyle=g;ctx.fillRect(x-r,z-r,2*r,2*r);
  }
  // Spill a little cold light onto the landing circle. These lamps are
  // recessed and have no upright collision or line-of-sight cost.
  for(let j=0;j<18;j++){
    const a=tau*j/18,x=-3+cos(a)*5.97,z=15.25+sin(a)*5.97;
    const l=ctx.createRadialGradient(x,z,0,x,z,1.91);
    l.addColorStop(0,'#38efc8b3');l.addColorStop(1,'#1ad08b00');
    ctx.fillStyle=l;ctx.fillRect(x-2,z-2,4,4);
  }
  const pad=ctx.createRadialGradient(-3,15.25,0,-3,15.25,6.22);
  pad.addColorStop(0,'#c1edff78');pad.addColorStop(.59,'#93cde948');pad.addColorStop(1,'#8edfff00');
  ctx.fillStyle=pad;ctx.fillRect(-9.32,9,12.66,12.64);
  layout.needsUpdate=pools.needsUpdate=true;
  prepareReflection();
}
const reflectionScene=new T.Scene();
let age=1,mirroredNight=-1;
const lastEye=new T.Vector3(),lastRotation=new T.Quaternion();
function prepareReflection(){
  // All paint and lamps in one draw. The fourth component lets the
  // lamps keep their full brightness after sunset.
  // Draw the small equipment in the existing reflected pass. Compact
  // only vertices used by the distant silhouettes. Workbenches inside
  // the dry room and fittings above the deck do not meet any puddles.
  for(const {mesh,items} of floor.scenery.batches){
    const {position:p,normal:n}=mesh.geometry.attributes;
    const remap=new Int32Array(p.count).fill(-1);
    for(const it of items){
      if(it.box.min.y>1.8||control(it.x,it.z))continue;
      const [r,g,b]=it.model.tint;
      for(const j of it.low){
        if(remap[j]<0){
          remap[j]=reflection.p.length/3;
          reflection.p.push(p.getX(j),p.getY(j),p.getZ(j));
          const light=65535*(.58+.24*n.getY(j)+.14*n.getX(j));
          reflection.ink.push(r*light,g*light,b*light,0);
        }
        reflection.i.push(remap[j]);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(reflection.p,3));
  geometry.setAttribute('ink',new T.Uint16BufferAttribute(reflection.ink,4,true));
  geometry.setIndex(reflection.i);
  reflection=null;
  const material=new T.ShaderMaterial({
    uniforms:{late:night},
    vertexShader:`uniform float late;varying vec3 hue;attribute vec4 ink;
      void main(){
        vec3 sky=mix(vec3(.77,.93,1.),vec3(.078,.12,.2),late);
        hue=ink.rgb*mix(sky,vec3(1.),ink.a);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 hue;void main(){gl_FragColor=vec4(hue,1.);}`
  });
  const ghost=new T.Mesh(geometry,material);
  ghost.scale.y=-1;ghost.updateMatrix();ghost.matrixAutoUpdate=false;
  reflectionScene.add(ghost);
}
function wetReflection(dt){
  age+=dt;
  const tilt=1-abs(lastRotation.dot(camera.quaternion)),shift=lastEye.distanceToSquared(camera.position);
  if(mirroredNight===night.value&&dt>0){
    if(age<.049&&shift<.22&&tilt<.004)return;
    if(tilt<.000003&&shift<.0012&&age<.56)return;
  }
  age=0;mirroredNight=night.value;lastEye.copy(camera.position);lastRotation.copy(camera.quaternion);
  reflected.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const cast=renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate=false;
  renderer.setRenderTarget(mirror);
  renderer.setClearColor(scene.fog.color,1);renderer.clear();
  renderer.render(reflectionScene,camera);
  renderer.shadowMap.needsUpdate=cast;
}
