  // Occlusion follows each coat and its folds. The original short-ray
  // bake is reordered to match the new skins, teacher first. The face
  // projections already include shadows beneath the brows and chin.
  const civilianShade=unpackCharacterBytes('@@asset(outfits/civilian.bin)');
  const roomLinear=Float32Array.from({length:256},(_,n)=>n<11?n/(255*12.92):((n/255+.055)/1.055)**2.4);
  const faces=new Float32Array(6);

  // The difference across each pair of faces points back to the openings.
  // Interpolate once per figure so a step across a 30 cm cell stays smooth.
  const siteTint=new T.Color(),siteDirection=new T.Vector3();
  function roomKey(position,key,fill){
    const {x,y,z}=position;
    fill.w=0;
    if(isAshline()){
      const open=ashLight.sample(x,y,z,key);
      key.w=.17+.47*(1-open);
      return;
    }
    if(inArena()){
      const floor=map.floors[0],power=floor.incident(x,y,z,siteTint,siteDirection);
      const metro=inMetro(),covered=metro||!floor.open(x,y,z);
      // Keep a share of the broad sky on exposed steel. On the train,
      // almost all of the light comes from the circuit over this seat.
      const lux=.082+power*(metro?1.64:1.99);
      fill.set(lux*siteTint.r,lux*siteTint.g,lux*siteTint.b,metro?.89:covered?.81:.58);
      key.set(siteDirection.x,siteDirection.y,siteDirection.z,covered?.72:.45);
      return;
    }
    if(atSea()||level===4){key.set(0,1,0,0);return}
    const {width:w,height:h,data}=radiance[level].room.image;
    const u=Math.max(0,Math.min(w-1.001,(x+15)*w/30-.5));
    const v=Math.max(0,Math.min(h-1.001,(z+14.05)*h/(level?28.2:32.1)-.5));
    const t=Math.max(0,Math.min(12.999,y/.3));
    const a=u|0,b=v|0,c=t|0,plane=w*h;
    faces.fill(0);
    for(let i=0;i<8;i++){
      const du=i&1,dv=i>>1&1,dt=i>>2;
      const weight=(du?u-a:1-u+a)*(dv?v-b:1-v+b)*(dt?t-c:1-t+c);
      let k=3*(a+du+w*(b+dv)+plane*(c+dt));
      for(let j=0;j<6;j++,k+=3*14*plane)
        faces[j]+=weight*(.26*roomLinear[data[k]]+.66*roomLinear[data[k+1]]+.08*roomLinear[data[k+2]]);
    }
    const dx=faces[0]-faces[1],dy=faces[2]-faces[3],dz=faces[4]-faces[5];
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(len<.0001){key.set(0,1,0,0);return}
    const sum=faces[0]+faces[1]+faces[2]+faces[3]+faces[4]+faces[5];
    key.set(dx/len,dy/len,dz/len,Math.min(1,len*11/(.08+sum)));
  }

  // The body uses the left 1024 pixels of the portrait and hand atlas. Pack
  // visibility, eye or inner elbow, and fabric relief into three bytes.
  function civilianSurface(g,elbow,small){
    const {position:p}=g.attributes,count=p.count,uv=g.attributes.uv.clone();
    const scale=characterModels[2+(+small)].material.map.image.width/1024;
    const start=small?characterModels[2].geometry.attributes.position.count:0;
    const lid=small?1.559:1.647,offset=.032;
    const color=new Uint8Array(count*3);
    g.setAttribute('uv',uv);
    for(let i=0;i<count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),side=.82*(x-Math.abs(elbow.x))+.57*(y-elbow.y);
      const u=uv.getX(i)*scale,v=uv.getY(i);
      if(small){
        // The jacket's back island ends right against the neck and shirt.
        if(y>1.25&&y<1.4&&p.getZ(i)<-.09){
          if(v>.95&&u>.21&&u<.41)uv.setY(i,.95+(v-.95)*.50);
          if(v>.21&&v<.235&&u>.32&&u<.43)uv.setY(i,.235);
        }
      }else{
        // Take up the sleeve UVs inside the leather patch.
        if(x>.2&&u>.75&&u<.802&&v>.275&&v<.45)
          uv.setX(i,(u-.021*smooth(.75,.776,u)*smooth(.802,.776,u))/scale);
      }
      const sleeve=smooth(.16,.216,x),bend=1-smooth(.07,.24,Math.abs(y-elbow.y));
      const fold=1-smooth(.025,.27,Math.abs(y-1.052));
      const jacket=smooth(.92,1.,y)*(1-smooth(1.29,1.404,y));
      const eyes=p.getZ(i)>.066?smooth(.03,.009,Math.abs(y-lid))*smooth(.031,.013,Math.abs(x-offset)):0;
      color[3*i]=255-Math.round((civilianShade[start+i]||0)*(y>1.44?.69:.91));
      color[3*i+1]=Math.round(255*(eyes+sleeve*bend*smooth(.006,-.044,side)*smooth(.887,.957,y)));
      color[3*i+2]=Math.round(255*jacket*(sleeve*(.22+.78*bend)+(1-sleeve)*.45*fold*smooth(.02,.113,x)));
    }
    g.setAttribute('color',new T.BufferAttribute(color,3,true));
  }

  function lightFigure(mesh,gear,joints,civilian,small,squad,crew){
    if(civilian)civilianSurface(mesh.geometry,joints.LeftForeArm.abs,small);
    const key=new T.Vector4(),fill=new T.Vector4(0,0,0,0),caps=new Float32Array(40);
    const center=new V(),axis=new V();
    const chest=civilian?(small?.123:.156):.166;
    const arm=civilian?(small?.048:.058):.069;
    // Torso and sleeves cast soft shadows on each other in the current
    // pose. Each capsule uses two vec4s (origin, radius / axis, length).
    function segment(k,p,q,r){
      center.setFromMatrixPosition(p.bone.matrixWorld);
      axis.setFromMatrixPosition(q.bone.matrixWorld).sub(center);
      center.toArray(caps,k);caps[k+3]=r;
      const length=axis.length();
      axis.divideScalar(length||1).toArray(caps,k+4);caps[k+7]=length;
    }
    let last=-1;
    // Read the finished matrices once per visible body, even if the gear
    // draws first. The depth override never runs this material callback.
    function sample(renderer){
      if(last===renderer.info.render.frame)return;
      last=renderer.info.render.frame;
      center.setFromMatrixPosition(joints.Spine.bone.matrixWorld);
      roomKey(center,key,fill);
      segment(0,joints.Hips,joints.Spine,chest);
      segment(8,joints.LeftArm,joints.LeftForeArm,arm);
      segment(16,joints.LeftForeArm,joints.LeftHand,arm*.87);
      segment(24,joints.RightArm,joints.RightForeArm,arm);
      segment(32,joints.RightForeArm,joints.RightHand,arm*.87);
    }
    // Give Three a distinct material ID for each set of uniforms. All
    // figures still share the two shader programs, cached meshes and maps.
    function apply(m){
      const material=m.material.clone();
      m.material=material;
      if(civilian)material.vertexColors=true;
      material.defines={CIVILIAN:Number(civilian),SQUAD:Number(!!squad)};
      if(crew)material.defines.SEAFARER=1;
      material.onBeforeRender=sample;
      material.figureLight=shader=>{
        shader.uniforms.figureKey={value:key};
        shader.uniforms.figureFill={value:fill};
        shader.uniforms.webbing={value:+(m===gear)};
        shader.uniforms.limbs={value:caps};
        shader.uniforms.ashField=lens.ashline;
        if(crew)coast.uniform(shader,crew);
        figureShader(shader);
      };
    }
    apply(mesh);if(gear)apply(gear);
  }

  // Extend carried() after its normal and room volume lookup. Keep the sun,
  // shadow maps and muzzle flash intact. Only indirect light gets occluded.
  function figureShader(shader){
    const common=`
      varying vec3 surfaceLight;
      uniform float webbing;
      #if CIVILIAN
        varying vec4 fold;
      #else
        varying vec3 worn;
      #endif
    `;
    shader.vertexShader=common+`
      uniform vec4 figureKey,figureFill;
      uniform vec4 limbs[10];
      float cover(vec3 p,vec3 n,vec4 a,vec4 axis){
        vec3 d=a.xyz-p;
        d+=axis.xyz*clamp(-dot(d,axis.xyz),0.,axis.w);
        float inv=inversesqrt(max(dot(d,d),a.w*a.w));
        // Projected width times the cosine toward the nearest point.
        // A small wrap softens contact with the horizon of the surface.
        float r=a.w*inv;
        return max(0.,r-.095)*clamp((dot(n,d)+a.w*.37)*inv,0.,1.);
      }
    `+shader.vertexShader
    // Lambert has already blended the four skin matrices for the normal.
    // Most of the webbing moves as a rigid piece on a single bone.
    .replace('#include <skinbase_vertex>',`
      mat4 boneMatX=getBoneMatrix(skinIndex.x);
      mat4 boneMatY=mat4(0.),boneMatZ=mat4(0.),boneMatW=mat4(0.);
      if(skinWeight.x<1.){
        boneMatY=getBoneMatrix(skinIndex.y);
        boneMatZ=getBoneMatrix(skinIndex.z);
        boneMatW=getBoneMatrix(skinIndex.w);
      }
    `)
    .replace('#include <skinning_vertex>','transformed=(skinMatrix*vec4(transformed,1.)).xyz;')
    .replace('#include <fog_vertex>',`
      vec3 p=worldPosition.xyz;
      float block=0.;
      if(mvPosition.z> -9. && position.y>.54){
        block=cover(p,turned,limbs[0],limbs[1]);
        block+=cover(p,turned,limbs[2],limbs[3])+cover(p,turned,limbs[4],limbs[5]);
        block+=cover(p,turned,limbs[6],limbs[7])+cover(p,turned,limbs[8],limbs[9]);
      }
      float face=smoothstep(1.38,1.51,position.y);
      surfaceLight.x=1.-(.82-.38*face)*min(1.,block)*smoothstep(-9.,-5.,mvPosition.z);
      // Broad, rough reflection of the sky and the strongest opening.
      if(figureFill.w>0.)roomShade=figureFill;
      float window=max(0.,dot(turned,figureKey.xyz)+.25);
      roomShade.rgb*=1.+figureKey.w*(.85*window-.34)*(1.-.34*face);
      vec3 view=normalize(p-cameraPosition),reflected=reflect(view,turned);
      float l=max(0.,dot(reflected,figureKey.xyz));
      float sky=max(0.,reflected.y);
      surfaceLight.y=(.0055*sky*sky+.014*figureKey.w*abs(roomShade.a)*l*l*l*l+.0025*max(0.,turned.y))*(1.-.39*face);
      surfaceLight.z=0.;
      #if CIVILIAN
        // A folded elbow closes over the inside fabric. Keep the creases
        // attached to the bind pose as a sleeve rotates.
        vec3 upper=position.x>0.?limbs[3].xyz:limbs[7].xyz;
        vec3 lower=position.x>0.?limbs[5].xyz:limbs[9].xyz;
        float tuck=color.g*(1.-face)*clamp(1.07-1.17*dot(upper,lower),0.,1.);
        vColor=vec3(color.r*(1.-.72*tuck+.24*face*color.g));
        float u=abs(position.x),h=position.y,z=position.z;
        fold=vec4(82.*h-48.*u+31.*z,58.*u+26.*h-55.*z,
          color.b*(1.-smoothstep(1.7,3.25,-mvPosition.z)),tuck);
      #else
        worn=position;
        // Matt fibres catch a narrow band of sky along a grazing edge.
        float graze=1.-clamp(-dot(view,turned),0.,1.);
        surfaceLight.y+=graze*graze*(.004+.011*sky)*(1.-.66*face);
        // Only the visor uses the lower right tile of the equipment atlas.
        // Mirror the horizon as the head dips and a window as it turns.
        if(webbing>.5&&uv.x>.75&&uv.y<.25){
          float band=1.-smoothstep(.03,.36,abs(reflected.y-.32));
          surfaceLight.z=(.006+.065*band+.027*sky+.08*l*l*l*l*figureKey.w)*smoothstep(.025,.225,uv.y);
        }
      #endif
      #include <fog_vertex>
    `);
    shader.fragmentShader='uniform float ashField;\n'+common+shader.fragmentShader.replace('#include <map_fragment>',`
      #if CIVILIAN
        diffuseColor*=texture2D(map,vMapUv,fold.w);
        float crease=sin(fold.x+2.5*sin(fold.y))+.52*sin(fold.x*1.55+fold.y);
        diffuseColor.rgb*=1.+.219*crease*fold.z;
      #else
        diffuseColor*=texture2D(map,vMapUv,-.42);
        #if SQUAD
          // The squad wears charcoal. Only the printed cloth takes the dye;
          // skin, the flag and the blue recognition bands keep their colour.
          vec3 cloth=diffuseColor.rgb;
          float shade=dot(cloth,vec3(.25,.65,.1));
          float kept=max(smoothstep(.10,.2,cloth.r-cloth.b),smoothstep(.06,.16,cloth.b-cloth.r));
          vec3 dye=mix(vec3(.335,.34,.36),vec3(.48,.49,.50),webbing);
          diffuseColor.rgb=mix(dye*mix(cloth,vec3(shade),.8-.4*webbing)+.004,cloth,kept);
        #endif
        // Bunched cloth along the sleeve. Work in bind coordinates so
        // the folds follow the elbow, then fade before they can shimmer.
        if(webbing<.5&&abs(worn.x)>.17&&worn.y>.9&&vViewPosition.z<4.){
          float x=abs(worn.x),h=worn.y,z=worn.z;
          float bend=smoothstep(.17,.28,x)*(1.-smoothstep(.37,.54,x));
          float roll=129.*h-88.*x+47.*z;
          float crease=sin(roll+2.6*sin(72.*x+44.*h-67.*z));
          diffuseColor.rgb*=1.+(.25*crease+.11*sin(1.7*roll))*bend*(1.-smoothstep(1.6,4.,vViewPosition.z));
        }
        if(ashField>.5){
          // Weeks in the clay. Trousers and cuffs carry most of it, and what
          // is above the belt is stained in patches. Skin is only smeared.
          float blot=sin(worn.x*23.+3.*sin(worn.y*17.))*sin(worn.y*19.+worn.z*31.)+.5*sin(worn.x*61.-worn.y*53.+worn.z*47.);
          float clay=.66+.22*blot+.4*(1.-smoothstep(.15,1.15,worn.y+.12*blot));
          clay*=1.-.72*smoothstep(1.46,1.54,worn.y);
          float tone=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.098,.07)*(.4+tone),clamp(clay,0.,.95));
        }
      #endif
    `).replace('#include <lights_fragment_end>',`
      irradiance*=surfaceLight.x;
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse+=irradiance*surfaceLight.y*clamp(diffuseColor.g*28.+.22,.25,1.);
      reflectedLight.indirectDiffuse+=irradiance*surfaceLight.z*vec3(.44,.72,.87);
    `);
  }
