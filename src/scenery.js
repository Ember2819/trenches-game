// Baked glTF props share an atlas, lighting and one set of vertices per
// location. Only the visible triangle indices change as the camera moves.
const scenery=(()=>{
  const T=THREE,library=new Map(),textures=[];
  let skin,contact,active;
  const daylight={value:0},sunDepth={value:null},mobileDepth={value:null},toSun={value:null};
  function shadows(light,land,people){
    toSun.value=light.shadow.matrix;sunDepth.value=land;mobileDepth.value=people;
  }
  const flames={value:new Float32Array(9)},probes={value:null},reflection={value:1};
  const wet={value:0},spark={value:0},burn={value:0},rescueLight={value:new T.Vector4(0,0,0,0)};
  const ready=Promise.all([
    '@@asset(scenery/color.webp)','@@asset(scenery/surface.webp)',
    '@@asset(scenery/shadow.webp)','@@asset(scenery/wear.webp)',
    '@@asset(scenery/mirrors.webp)','@@asset(scenery/terrain.webp)',
    '@@asset(scenery/foliage.webp)','@@asset(scenery/site-shade.webp)',
    '@@asset(scenery/finish.webp)'
  ].map(async(encoded,i)=>{
    const t=textures[i]=new T.Texture();
    t.image=await decodeWebp(encoded,false,t);
    t.flipY=false;t.needsUpdate=true;
  })).then(()=>{
    textures[0].colorSpace=textures[6].colorSpace=T.SRGBColorSpace;
    textures[2].format=textures[7].format=T.RedFormat;
    // Keep one-texel gutters intact on the small fittings.
    textures[7].generateMipmaps=false;textures[7].minFilter=T.LinearFilter;
    for(const t of [textures[3],textures[5],textures[8]])t.wrapS=t.wrapT=T.RepeatWrapping;
    const bytes=unpackCharacterBytes('@@asset(scenery/models.bin)');
    const len=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
    const records=JSON.parse(new TextDecoder().decode(bytes.subarray(4,len+4)));
    let at=4+len+(len%2);
    for(const [name,m] of Object.entries(records)){
      m.words=new Uint16Array(bytes.buffer,bytes.byteOffset+at,9*m.nv);
      m.signed=new Int8Array(bytes.buffer,bytes.byteOffset+at,18*m.nv);
      at+=m.nv*18;
      m.index=new Uint16Array(bytes.buffer,bytes.byteOffset+at,m.nf+m.lf);
      at+=m.index.byteLength;
      library.set(name,m);
    }
  });
  /*@@include(glazing.js)*/
  /*@@include(foliage.js)*/
  function materials(){
    if(skin)return;
    skin=new T.ShaderMaterial({
      side:T.DoubleSide,fog:true,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),burstLight,wet,spark,burn,rescueLight,flames,daylight,sunDepth,mobileDepth,toSun,
        probes,reflection,dusk,colorMap:{value:textures[0]},surfaceMap:{value:textures[1]}},
      vertexShader:`
        attribute vec4 basis;
        attribute vec4 energy,axis;
        uniform float flames[9],dusk;
        varying float lampGlow;
        uniform mat4 toSun;
        varying vec3 shadow;
        varying vec3 p,eye,N,T,lit,L;
        varying vec2 tile;
        flat varying vec3 site;
        #include <fog_pars_vertex>
        void main(){
          vec4 mvPosition=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mvPosition;
          tile=uv;p=(modelMatrix*vec4(position,1.)).xyz;eye=mvPosition.xyz;
          N=normal;T=basis.xyz;
          L=axis.xyz*2.-1.;lit=energy.rgb*energy.rgb*2.;
          float code=floor(axis.w*255.+.5),probe=floor(code/16.),lampSlot=code-16.*probe;
          site=vec3(vec2(mod(probe,4.),floor(probe*.25)+4.*dusk)*vec2(.25,.125)+vec2(.125,.0625),basis.w);
          lampGlow=lampSlot>0.?flames[int(lampSlot)-1]*energy.w*energy.w*6.:0.;
          shadow=(toSun*vec4(p+N*.012,1.)).xyz;
          #include <fog_vertex>
        }
      `,
      fragmentShader:lamp.shader+`
        uniform sampler2D colorMap,surfaceMap,probes;
        uniform float reflection;
        uniform vec4 burstLight,rescueLight;
        uniform float wet,spark,burn,daylight;
        varying float lampGlow;
        uniform highp sampler2DShadow sunDepth,mobileDepth;
        varying vec3 shadow;
        varying vec3 p,eye,N,T,lit,L;
        varying vec2 tile;
        flat varying vec3 site;
        #include <fog_pars_fragment>
        void main(){
          vec3 a=texture2D(colorMap,tile).rgb;
          vec3 map=texture2D(surfaceMap,tile).rgb;
          vec2 xy=map.rg*2.-1.;
          vec3 n=normalize(N*sqrt(max(.04,1.-dot(xy,xy)))+T*xy.x+cross(N,T)*(site.z*xy.y));
          if(!gl_FrontFacing)n=-n;
          vec3 v=-normalize(eye)*mat3(viewMatrix);
          vec3 h=normalize(v+L);
          float gloss=clamp(map.b+wet*(.15+.12*n.y),.04,.94);
          float sheen=pow(max(0.,dot(h,n)),8.+gloss*84.);
          float edge=1.-clamp(dot(v,n),0.,1.);
          float facing=max(0.,dot(n,L));
          float exposure=1.;
          if(daylight>.01&&facing>.01&&all(lessThan(abs(shadow-.5),vec3(.5)))){
            vec3 tap=shadow-vec3(0.,0.,.00038);
            exposure=mix(1.,min(texture(sunDepth,tap),texture(mobileDepth,tap)),daylight);
          }
          vec3 light=lit*(.41+.17*n.y+.82*facing*exposure)+vec3(.79,.9,1.)*spark;
          light+=lampGlow*vec3(1.,.47,.15);
          vec3 vis=mat3(viewMatrix)*n;
          if(burn>.001||rescueLight.w>.001){
            vec3 delta=(p.z<16.?vec3(-3.48,1.92,8.18):vec3(-1.51,1.95,24.36))-p;
            float r=dot(delta,delta)+.65;
            light+=vec3(7.41,1.71,.155)*burn*max(0.,1.-.013*r)*(.64+.45*dot(delta,n)*inversesqrt(r))/(1.2+r);
            vec2 q=p.xz-rescueLight.xy;
            float flood=rescueLight.z*max(0.,1.-.018*dot(q,q));
            light+=vec3(.88,1.09,1.21)*flood*flood*(.73+.36*n.y);
            light+=vec3(2.8,1.19,.39)*rescueLight.w/(1.+.094*dot(eye,eye));
          }
          if(lampAxis.w>.001)light+=lambertBeam(eye,vis);
          if(burstLight.w>.001){
            vec3 d=burstLight.xyz-eye;
            float r=dot(d,d)+.001;
            light+=vec3(1.,.56,.22)*burstLight.w*max(0.,dot(d,vis))*inversesqrt(r)*max(0.,1.-.035*r)/(.46+r);
          }
          vec3 ray=reflect(-v,n);
          float sky=smoothstep(-.35,.88,ray.y);
          vec3 spec=lit*gloss*(sheen*exposure*(.05+.52*gloss)+sky*(.035+.33*edge*edge*edge));
          if(reflection>.0&&gloss>.12){
            ray/=dot(abs(ray),vec3(1.));
            vec2 oct=ray.z<0.?(1.-abs(ray.yx))*(step(vec2(0.),ray.xy)*2.-1.):ray.xy;
            vec3 rgb=textureLod(probes,site.xy+oct*vec2(56./512.,56./1024.),3.-2.8*gloss).rgb;
            vec3 remote=.6*rgb*rgb/max(vec3(.19),1.-rgb*rgb);
            float fresnel=.063+.18*gloss+.55*edge*edge*edge*edge;
            spec+=remote*gloss*gloss*fresnel*clamp(max(max(lit.r,lit.g),lit.b)*2.4,.08,1.);
          }
          gl_FragColor=vec4(a*light+spec,1.);
          #include <fog_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    lamp.bind(skin);
    contact=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
      uniforms:{mask:{value:textures[2]}},
      vertexShader:`
        varying vec2 tile;
        varying float strength;
        void main(){
          tile=uv;
          vec4 v=modelViewMatrix*vec4(position,1.);
          strength=.89*(1.-smoothstep(13.,29.,-v.z));
          gl_Position=projectionMatrix*v;
        }
      `,fragmentShader:`
        uniform sampler2D mask;
        varying vec2 tile;
        varying float strength;
        void main(){gl_FragColor=vec4(.002,.003,.005,texture2D(mask,tile).r*strength);}
      `
    });
  }
  // Preserve the surface under each round even though the equipment
  // shares one render material. Anything unlisted has a steel shell.
  const surfaces={
    divider:'stone',outcrop:'stone',reef:'stone',
    crutches:'wood',mask:'rubber',ball:'rubber',duck:'rubber',covered:'cloth',
    tub:'plastic',clip:'paper',thermos:'plastic',
    chest:'wood',trunk:'wood',stump:'wood',log:'wood',roots:'wood',
    suitcase:'cloth',vest:'cloth',refuse:'cloth',sack:'cloth',boots:'cloth',
    box:'paper',note:'paper',binder:'paper',tape:'paper',
    seat:'plastic',tyre:'rubber',ring:'plastic',wet:'plastic',water:'plastic'
  };
  function build(floor,layout,level=0){
    materials();
    const root=new T.Group(),cover=new T.Group(),batches=[],items=[];
    const shadow={p:[],uv:[],idx:[]};
    // Place the base at y, even for an overturned or non-uniformly scaled
    // prop. Rotation is in degrees, with positive yaw turning +Z toward +X.
    function put(name,x,z,yaw=0,y=0,scale=1,options={}){
      const model=library.get(name);
      const {pitch=0,roll=0,solid=false,shade=true,mount=0,hit=true,gain=1,range=0}=options;
      const rad=Math.PI/180,s=Array.isArray(scale)?scale:[scale,scale,scale];
      const rotation=new T.Euler(pitch*rad,yaw*rad,roll*rad,'YXZ');
      const transform=new T.Matrix4().makeRotationFromEuler(rotation).scale(new T.Vector3(...s));
      const dir=new T.Matrix3().getNormalMatrix(transform);
      const tangent=new T.Matrix3().setFromMatrix4(transform);
      const tint=options.tint!=null?new T.Color(options.tint):null;
      const item={name,model,x,y,z,gain,tint,range,hit,transform,dir,tangent,box:new T.Box3(),detail:-1};
      items.push(item);
      if(solid){
        const [w,d,h]=Array.isArray(solid)?solid:[model.size[0]*s[0]*.86,model.size[2]*s[2]*.86,model.size[1]*s[1]];
        const a=Math.abs(Math.cos(rad*yaw)),b=Math.abs(Math.sin(rad*yaw));
        floor.walls.push({x,z,w:a*w+b*d,d:b*w+a*d,h,y});
      }
      const flat=Math.abs(pitch)===90;
      if((mount||shade&&(pitch===0||flat))&&roll===0){
        const [w,d,u,v,du,dv]=mount||flat?model.back:model.shadow;
        const i=shadow.p.length/3,e=transform.elements;
        for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]]){
          const dx=w*(a-.5),dz=d*(b-.5);
          if(mount){
            const step=(.006-mount)/s[2];
            shadow.p.push(x+dx*e[0]+step*e[8],y+(.5*model.size[1]+dz)*s[1],z+dx*e[2]+step*e[10]);
          }else{
            const ax=flat?4:8;
            shadow.p.push(x+dx*e[0]+dz*e[ax],y+.006,z+dx*e[2]+dz*e[ax+2]);
          }
          shadow.uv.push(u+du*a,v+dv*b);
        }
        shadow.idx.push(i,i+1,i+2,i+2,i+3,i);
      }
    }
    layout(put,level);
    if(!items.length)return;
    let start=0,count=0;
    for(let i=0;i<items.length;i++){
      if(count+items[i].model.nv>65535){
        batches.push(batch(items.slice(start,i),root,cover));
        start=i;count=0;
      }
      count+=items[i].model.nv;
    }
    batches.push(batch(items.slice(start),root,cover));
    let shade;
    if(shadow.idx.length){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(shadow.p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(shadow.uv,2));
      g.setIndex(shadow.idx);
      shade=new T.Mesh(g,contact);shade.name='Prop contact';shade.renderOrder=-4;
      root.add(shade);
    }
    // Each call contributes a rigid group. The moving road and the
    // gear strapped to the carrier meet in one fixed collision index.
    const world=floor.scenery??={root:new T.Group(),cover:new T.Group(),items:[],batches:[],groups:[],night:-1,clear:null};
    world.root.name='Scenery';world.root.visible=false;
    world.root.add(root);world.items.push(...items);world.batches.push(...batches);
    if(cover.children.length)world.cover.add(...cover.children);
    world.groups.push({root,batches,shade});
    return root;
  }
  function batch(items,root,cover){
    const nv=items.reduce((n,it)=>n+it.model.nv,0);
    const max=items.reduce((n,it)=>n+it.model.nf,0);
    const position=new Float32Array(3*nv),normal=new Int8Array(3*nv),basis=new Int8Array(4*nv),uv=new Uint16Array(2*nv);
    const lighting=new Uint8Array(8*nv),faces=new Uint16Array(max),draw=new Uint16Array(max);
    const p=new T.Vector3(),n=new T.Vector3(),t=new T.Vector3(),center=new T.Vector3();
    let base=0,total=0;
    for(const it of items){
      const {model:m,transform,dir,tangent,box}=it;
      const {words:w,signed:b,size:s}=m;
      for(let j=0;j<m.nv;j++){
        const k=j*9,a=k*2+10,i=base+j;
        p.set((w[k]/65535-.5)*s[0],w[k+1]/65535*s[1],(w[k+2]/65535-.5)*s[2]).applyMatrix4(transform);
        p.toArray(position,i*3);box.expandByPoint(p);
        n.fromArray(b,a).applyMatrix3(dir).normalize();
        t.fromArray(b,a+3).applyMatrix3(tangent);
        t.addScaledVector(n,-n.dot(t)).normalize();
        n.multiplyScalar(127).round().toArray(normal,3*i);
        t.multiplyScalar(127).round().toArray(basis,4*i);
        basis[4*i+3]=b[a+6];
        uv[i*2]=w[k+3];uv[i*2+1]=w[k+4];
      }
      box.getCenter(center);p.set(it.x-center.x,it.y-box.min.y,it.z-center.z);box.translate(p);
      for(let j=base*3;j<(base+m.nv)*3;j+=3){
        position[j]+=p.x;position[j+1]+=p.y;position[j+2]+=p.z;
      }
      it.center=box.getCenter(new T.Vector3());
      const extent=box.getSize(p).length();
      it.near=Math.max(4.6,Math.min(15,5.7*extent));
      it.range=it.range||Math.max(17,Math.min(80,25*extent));
      it.index=new Uint16Array(m.index.length);
      for(let j=0;j<m.index.length;j++)it.index[j]=base+m.index[j];
      it.high=it.index.subarray(0,m.nf);it.low=it.index.subarray(m.nf);
      if(it.hit){
        it.start=total;faces.set(it.high,total);total+=m.nf;
        it.surface=surfaces[it.name]||'metal';it.points=position;
      }
      it.vertex=base;base+=m.nv;
    }
    const g=new T.BufferGeometry(),light=new T.InterleavedBuffer(lighting,8);
    g.setAttribute('position',new T.BufferAttribute(position,3));
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true));
    g.setAttribute('basis',new T.BufferAttribute(basis,4,true));
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true));
    g.setAttribute('energy',new T.InterleavedBufferAttribute(light,4,0,true));
    g.setAttribute('axis',new T.InterleavedBufferAttribute(light,4,4,true));
    g.setIndex(new T.BufferAttribute(draw,1).setUsage(T.DynamicDrawUsage));
    g.setDrawRange(0,0);
    const mesh=new T.Mesh(g,skin);
    mesh.frustumCulled=false;mesh.name='Site equipment';root.add(mesh);
    // This index never changes with the camera or the graphics preset.
    if(total){
      const hull=new T.BufferGeometry();
      hull.setAttribute('position',g.attributes.position);
      hull.setAttribute('normal',g.attributes.normal);
      hull.setIndex(new T.BufferAttribute(faces.subarray(0,total),1));
      const part=new T.Mesh(hull,skin);part.name='bodywork fittings';
      // Each item owns one contiguous run of vertices. Only resolve a
      // hit for a projectile that asks for a surface, never a sight line.
      part.userData.propAt=vertex=>{
        let a=0,b=items.length;
        while(b-a>1){
          const mid=(a+b)>>>1;
          if(items[mid].vertex<=vertex)a=mid;else b=mid;
        }
        return items[a];
      };
      cover.add(part);
    }
    return {items,mesh,light};
  }
  const color=new T.Color(),axis=new T.Vector3(),box=new T.Box3(),eye=new T.Vector3();
  function illuminate(batch){
    const a=batch.light.array;
    for(const item of batch.items){
      const {center:p,gain,tint,vertex,model}=item;
      incident.surface(p.x,p.y,p.z,color,axis);
      if(tint)color.multiply(tint);
      item.illumination=clamp(gain*(.22*color.r+.68*color.g+.1*color.b),.034,1);
      const r=Math.round(255*Math.sqrt(clamp(.5*gain*color.r,0,1)));
      const g=Math.round(255*Math.sqrt(clamp(.5*gain*color.g,0,1)));
      const b=Math.round(255*Math.sqrt(clamp(.5*gain*color.b,0,1)));
      const x=Math.round(axis.x*127+128),y=Math.round(axis.y*127+128),z=Math.round(axis.z*127+128);
      // The high nibble selects a probe. The low nibble still addresses
      // one of Ashline's nine flickering lamps, or zero for an unlit prop.
      const probe=sampleReflections(p.x,p.z,true)<<4;
      const end=8*(vertex+model.nv);
      for(let k=8*vertex;k<end;k+=8){
        a[k]=r;a[k+1]=g;a[k+2]=b;a[k+4]=x;a[k+5]=y;a[k+6]=z;a[k+7]=probe|(a[k+7]&15);
      }
    }
    batch.light.needsUpdate=true;
  }
  function show(floor){
    if(active)active.root.visible=false;
    active=floor.scenery;
    if(!active)return;
    if(!active.root.parent)scene.add(active.root);
    active.root.visible=true;
    if(isAshline())flames.value=floor.flames;
    probes.value=isAshline()?ashMirror:inArena()||atSea()?textures[4]:cityMirror;
    wet.value=isRig()?.82:onPass()?.49:atSea()?.17:0;
  }
  function update(volume,fieldClear){
    wind.value=score;dusk.value=onPass()?1:afterDark.value;
    if(!active)return;
    if(active.night!==afterDark.value){
      active.night=afterDark.value;
      for(const batch of active.batches)illuminate(batch);
    }
    const {groups,screens}=active;
    if(screens)screens.project(camera.position);
    const clear=fieldClear||screens?.clear||active.clear;
    const sunlit=!inMetro()&&!onPass();
    daylight.value=sunlit?(isRig()?.38:afterDark.value?.21:.86):0;
    // Use the same light volume as Three's depth pass. On the beach the
    // ship is behind us and far outside the view but still needs shadows.
    let bake=null;
    if(sunlit&&renderer.shadowMap.needsUpdate){
      sun.shadow.updateMatrices(sun);
      bake=sun.shadow.getFrustum();
    }
    spark.value=isRig()?arenas.active.flash.value:0;
    burn.value=rescueLight.value.w=0;
    if(onPass()){
      const {sweep:{value:v},impact}=arenas.active,t=score+evacuation;
      rescueLight.value.set(v.x,v.y,v.z,impact.value);
      burn.value=smoothStep(t,convoyRun.hit,convoyRun.hit+.6)*
        (.91+.17*Math.sin(t*11)+.1*Math.sin(t*23.4)+.064*Math.sin(t*47));
    }
    for(const group of groups)select(group,volume,clear,sunlit,bake);
  }
  function select({root,batches,shade},volume,clear,sunlit,bake){
    const moved=!!(root.position.x||root.position.y||root.position.z);
    eye.subVectors(camera.position,root.position);
    let any=false;
    for(const {mesh,items} of batches){
      mesh.castShadow=sunlit;
      let changed=false;
      for(const it of items){
        const b=moved?box.copy(it.box).translate(root.position):it.box;
        const d=eye.distanceToSquared(it.center),limit=Math.min(it.range,scene.fog.far+1);
        const close=it.near*(it.detail===2?1.1:1);
        // A freshly projected shadow map needs the complete site even if
        // the eye is facing away. Low silhouettes suffice behind the eye.
        const visible=d<=limit*limit&&volume.intersectsBox(b)&&(!clear||clear(b,it));
        const lod=visible?(d<close*close?2:1):bake&&bake.intersectsBox(b)?1:0;
        if(lod&&d<900)any=true;
        if(it.detail!==lod){it.detail=lod;changed=true}
      }
      if(!changed)continue;
      const g=mesh.geometry,index=g.index;
      let n=0;
      for(const it of items)if(it.detail){
        const array=it.detail===2?it.high:it.low;
        index.array.set(array,n);n+=array.length;
      }
      mesh.visible=!!n;g.setDrawRange(0,n);
      if(n){index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true}
    }
    if(shade)shade.visible=any;
  }
  return {ready,build,show,update,shadows,reflection,glazing,vegetation,library,textures,get wear(){return textures[3]},get mirrors(){return textures[4]},get terrain(){return textures[5]},get siteShade(){return textures[7]},get finish(){return textures[8]}};

})();
