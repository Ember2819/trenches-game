/*@@include(ashPlan.js)*/
// These images contain linear masks as well as pigment. Do not apply sRGB
// conversion to their channels before separating the two.
const ashTextures={};
const ashlineReady=Promise.all(Object.entries({
  earth:'@@asset(ash-cut.webp)',mud:'@@asset(ash-mud.webp)',shingle:'@@asset(ash-shingle.webp)',
  timber:'@@asset(ash-timber.webp)',sack:'@@asset(ash-sack.webp)'
}).map(async([name,encoded])=>{
  const t=new THREE.Texture();
  t.image=await decodeWebp(encoded,true,t);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.anisotropy=name==='mud'||name==='shingle'?4:2;
  t.needsUpdate=true;
  ashTextures[name]=t;
}));

// Offline bakers need the complete terrain in one call. The title can
// advance the same builder a section at a time.
function createAshline(){
  const build=ashlineSteps();
  for(;;){const step=build.next();if(step.done)return step.value}
}
function* ashlineSteps(){
  const T=THREE,root=new T.Group(),{floor,banks,sacks,logs,boards,pools,props,roofs,cuts,rims,tunnels,crawls,mouths,lining:dugRims}=ashPlan();
  root.name='Ashline';
  const {sin,cos,abs,max,min,PI}=Math,tau=PI*2;
  const lerp=(a,b,t)=>a+(b-a)*t,sat=x=>min(1,max(0,x));
  let seed=0x5b34ac;
  function roll(){
    seed=Math.imul(seed,1664525)+1013904223|0;
    return (seed>>>0)/4294967296;
  }
  const rand=(a,b)=>lerp(a,b,roll());
  const field=Float32Array.from({length:16384},()=>roll()*2-1);
  function noise(x,z){
    const u=Math.floor(x),v=Math.floor(z),a=x-u,b=z-v;
    const i=u&127,j=(u+1)&127,m=(v&127)<<7,n=((v+1)&127)<<7;
    return lerp(lerp(field[m+i],field[m+j],a),lerp(field[n+i],field[n+j],a),b);
  }

  // A filtered contact atlas lets even the smallest loose pieces settle
  // into the earth. The second channel is the coverage of the gravel beds.
  const res=512,scale=res/46,soil=new Uint8Array(res*res*2);
  const mask=new T.DataTexture(soil,res,res,T.RGFormat);
  mask.wrapS=mask.wrapT=T.MirroredRepeatWrapping;
  mask.magFilter=T.LinearFilter;mask.minFilter=T.LinearMipmapLinearFilter;
  mask.generateMipmaps=true;mask.needsUpdate=true;
  function contact(x,z,w,d,dark){
    const X=(x+23)*scale-.5,Z=(z+23)*scale-.5;
    const a=max(.9,w*scale),b=max(.9,d*scale);
    for(let j=max(0,Math.floor(Z-b));j<=min(res-1,Z+b);j++){
      const h=1-((j-Z)/b)**2;
      for(let i=max(0,Math.floor(X-a));i<=min(res-1,X+a);i++){
        const k=h-((i-X)/a)**2;
        if(k>0)soil[(j*res+i)*2]*=1-dark*k*k;
      }
    }
  }
  const materials={},nightFactor={value:1};
  // How brightly each lantern burns at the moment, flicker included. The
  // gun, the people and the globes all read the same numbers.
  const flames=floor.flames=new Float32Array(floor.lamps.length).fill(1),burning={value:flames};
  const waterTime={value:0};
  let clock=0;
  floor.lamps.forEach(l=>{l.level=l.want=1;l.gust=0});
  for(const entry of ['earth','mud','timber','sack'].flatMap(k=>[k,k+' under'])){
    const [name,buried]=entry.split(' ');
    const mat=materials[entry]=new T.MeshLambertMaterial({map:ashTextures[name],vertexColors:true});
    mat.shadowSide=T.DoubleSide;
    const ground=name==='mud',wet=ground||name==='earth';
    mat.customProgramCacheKey=()=>(ground?'ashBed':wet?'ashCut':name==='sack'?'ashCanvas':'ashGrain')+(buried||'');
    mat.onBeforeCompile=function(shader){
      this.userData.sunlight?.(shader);
      shader.uniforms.ashLight=nightFactor;
      shader.uniforms.ashGround={value:mask};
      shader.uniforms.ashGravel={value:ashTextures.shingle};
      shader.uniforms.ashFlame=burning;
      // The oil lamps reach only a few metres. Work out their light at the
      // vertices, and keep it inside the walls of the space each hangs in.
      shader.vertexShader='varying vec3 ashAt; varying float ashLamp; uniform float ashFlame['+flames.length+'];'+(buried?'varying float ashOpen; attribute vec4 lit;':'attribute vec3 oil;')+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        ashAt=position;ashLamp=0.;
        ${buried?`ashOpen=lit.x;
        int oil=int(lit.w*255.+.5);
        ashLamp=2.*(lit.y*lit.y*ashFlame[${floor.lamps.findIndex(l=>l.under)}+(oil&7)]+lit.z*lit.z*ashFlame[${floor.lamps.findIndex(l=>l.under)}+(oil>>3)]);`:''}
        ${buried?'':'ashLamp=4.*dot(oil*oil,vec3(ashFlame[0],ashFlame[1],ashFlame[2]));'}
      `);
      shader.fragmentShader='varying vec3 ashAt; varying float ashLamp; uniform float ashLight; uniform sampler2D ashGround,ashGravel;'+(buried?'varying float ashOpen;':'')+'\n'+
        shader.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          ${buried?'reflectedLight.directDiffuse*=ashOpen;reflectedLight.indirectDiffuse*=mix(.048,1.,ashOpen);':''}
          reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.47,.15)*(ashLamp*${buried?'4.7':'1.6'});
        `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 bed=texture2D(map,vMapUv).rgb;
        ${ground?`
          vec2 earth=texture2D(ashGround,ashAt.xz/46.+.5).rg;
          earth.r=mix(earth.r,1.,smoothstep(22.45,23.5,max(abs(ashAt.x),abs(ashAt.z))));
          vec2 uv=vec2(.47*ashAt.x-.33*ashAt.z,.33*ashAt.x+.47*ashAt.z);
          bed=mix(bed,texture2D(ashGravel,uv).rgb,earth.g);
          diffuseColor.rgb*=earth.r;
        `:wet?`
          vec3 fragments=texture2D(ashGravel,.77*vMapUv).rgb;
          float crumble=smoothstep(.31,.91,.38*ashAt.y+.55*(bed.r-.46));
          bed=mix(bed,fragments,.22+.57*crumble);
        `:''}
        ${wet?`
          vec3 tint=vec3(bed.r,bed.g,.4*bed.r+.6*bed.g);
          float shine=smoothstep(.46,.91,bed.b*2.5-bed.g*1.5);
          shine=max(shine,smoothstep(.68,.94,bed.g));
          diffuseColor.rgb*=tint*tint;
        `:'diffuseColor.rgb*=bed*bed;'}
      `);
      // The mist outside stops at the door. In the dark, air has no colour.
      if(buried)shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',darkAir('ashOpen'));
      if(name==='sack')shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb*=bed*bed;',`
        // The toes of the bags take up wet clay in uneven patches.
        vec3 grime=texture2D(ashGravel,.44*vMapUv).rgb;
        float stain=smoothstep(.23,.67,grime.g+.18*min(1.,ashAt.y));
        diffuseColor.rgb*=bed*bed*(.36+.73*stain);
      `);
      if(wet)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        // The two soil layers already carry their filtered height cues.
        // Recover the surface gradient in metres after blending, including
        // across the seams where scree meets clay, without another sampler.
        vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
        vec3 yn=cross(py,normal),nx=cross(normal,px);
        float area=dot(px,yn);
        float relief=bed.g+.24*bed.r;
        vec3 slope=(dFdx(relief)*yn+dFdy(relief)*nx)*
          (sign(area)*${ground?'.0046':'.0065'}/max(.000001,abs(area)));
        normal=normalize(normal-clamp(slope,vec3(-.46),vec3(.46)));
      `).replace('#include <opaque_fragment>',`
        // The sky moves across the wet facets at grazing angles. Clay
        // near the toe of a wall stays wetter than the exposed lip.
        vec3 eye=normalize(vViewPosition);
        float up=dot(normal,viewMatrix[1].xyz);
        float graze=1.-clamp(dot(normal,eye),0.,1.);
        float skyFace=dot(reflect(-eye,normal),viewMatrix[1].xyz);
        float skyWindow=smoothstep(-.18,.6,skyFace);
        float damp=${ground?'(.24+.76*earth.r)':'(.94-.51*smoothstep(.15,2.,ashAt.y))'};
        float glint=shine*shine*damp*(.12+1.27*graze*graze)*
          (.15+.98*skyWindow)*max(.19,up+.22);
        outgoingLight+=vec3(.21,.245,.297)*glint*ashLight${buried?'*ashOpen':''};
        ${buried?'// Wet clay holds the flame of the nearest lantern.\n        outgoingLight+=vec3(1.,.47,.15)*shine*damp*graze*ashLamp*.17;':''}
        #include <opaque_fragment>
      `);
    };
  }
  floor.mudMaterial=materials.mud;

  // One indexed mesh per surface and spatial cell. Only the loose gravel
  // and the finest kindling need a short draw distance.
  const batches=new Map();
  const details=[],stacks=[];
  let below=false;
  function batch(kind,x,z){
    const small=kind==='debris',width=small?8:15;
    const key=kind+(below?' under ':' ')+Math.floor((x+22.5)/width)+' '+Math.floor((z+22.5)/width);
    let b=batches.get(key);
    if(!b){
      b={kind,key,under:below,pos:[],uv:[],rgb:[],idx:[],far:[]};
      batches.set(key,b);
    }
    return b;
  }
  function vertex(b,x,y,z,u,v,r,g,k){
    b.pos.push(x,y,z);b.uv.push(u,v);b.rgb.push(r,g,k);
    return b.pos.length/3-1;
  }
  function quad(b,a,c,d,e){b.idx.push(a,c,d,a,d,e)}
  function finish(finishDetails=false){
    for(const b of batches.values()){
      const fine=b.kind==='debris';
      if(fine&&!finishDetails)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      const color=new Uint8ClampedArray(b.rgb.length);
      for(let i=0;i<color.length;i++)color[i]=b.rgb[i]*255;
      g.setAttribute('color',new T.BufferAttribute(new Uint8Array(color.buffer),3,true));
      g.setIndex(b.idx);
      g.computeVertexNormals();g.computeBoundingSphere();
      const whole=g.attributes.normal.array,compact=new Int8Array(whole.length);
      for(let i=0;i<whole.length;i++)compact[i]=Math.round(127*whole[i]);
      g.setAttribute('normal',new T.BufferAttribute(compact,3,true));
      if(b.far.length){
        // Both resolutions share UVs, normals and vertex buffers. Select
        // the coarser courses with a draw range, without rebuilding the wall.
        g.computeBoundingBox();
        g.setIndex(b.idx.concat(b.far));
        g.setDrawRange(0,b.idx.length);
        stacks.push({g,near:b.idx.length,far:b.far.length});
      }
      if(b.under)lightBelow(g);else lightAbove(g);
      const mesh=new T.Mesh(g,materials[(fine?'earth':b.kind)+(b.under?' under':'')]);
      mesh.name=b.key;
      mesh.matrixAutoUpdate=false;
      mesh.castShadow=!fine&&b.kind!=='mud'&&!b.under;
      mesh.receiveShadow=true;
      mesh.userData.ashline=true;
      if(fine)details.push(mesh);
      root.add(mesh);batches.delete(b.key);
    }
  }

  /*@@include(ashLantern.js)*/
  /*@@include(ashGround.js)*/
  yield;
  /*@@include(ashWorks.js)*/
  yield;
  /*@@include(ashWater.js)*/
  yield;
  /*@@include(ashTunnels.js)*/
  return {floor,root,soil,clearRun,lighting(night){nightFactor.value=night?.14:1},update(dt){
    waterTime.value=clock+=dt;
    floor.lamps.forEach((l,i)=>{
      // A flame that is going out gutters on its way.
      l.level+=clamp(l.want-l.level,-dt*2.2,dt*1.1);
      l.gust=max(0,l.gust-dt*.5);
      const catching=l.level>.02&&l.level<.98?.45*sin(clock*31+i)*sin(clock*17.3):0;
      flames[i]=max(0,l.level*(.9+.07*sin(clock*(9.1+2*i))+.06*sin(clock*(23.7-1.3*i)+2)+
        l.gust*.5*sin(clock*(13+i)+i)+catching));
    });
    floor.globes?.(flames);
    for(const {g,near,far} of stacks){
      if(g.boundingBox.distanceToPoint(camera.position)>9)g.setDrawRange(near,far);
      else g.setDrawRange(0,near);
    }
    for(const m of details){
      const s=m.geometry.boundingSphere;
      m.visible=camera.position.distanceToSquared(s.center)<(s.radius+9.2)**2;
    }
  }};
}
