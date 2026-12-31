// Sources, licenses and mesh edits in CREDITS.md. These packed meshes use
// millimetres and signed fixed point to keep disk and GPU transfers small.
const kitImages=[];
const kitReady=Promise.all([
  '@@asset(kit/00.webp)','@@asset(kit/01.webp)','@@asset(kit/02.webp)',
  '@@asset(kit/10.webp)','@@asset(kit/11.webp)','@@asset(kit/12.webp)',
  '@@asset(kit/flanks.webp)'
].map(async(encoded,i)=>{
  const image=await decodeWebp(encoded);
  if(i>2){kitImages[i]=image;return}
  // The removed selector left a relief in all three receiver maps. Copy
  // adjacent clean finish over its two impressions and old inventory tag.
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d'),scale=image.width/1024;
  ctx.drawImage(image,0,0);
  ctx.scale(scale,scale);
  for(const [x,y,w,h] of [[482,300,48,54],[472,490,57,99],[510,587,23,70]])
    ctx.drawImage(image,487*scale,245*scale,48*scale,45*scale,x,y,w,h);
  kitImages[i]=canvas;image.close();
}));
const kitDepth=new THREE.MeshBasicMaterial({colorWrite:false});
// The eye moves from left of the stock to the cheek weld. Keep
// only the faces that can turn towards the eye inside each viewing box.
// Shadows, the armory and views outside those boxes use the full mesh.
function fitKitFaces(mesh,sidearm,seat){
  const g=mesh.geometry,attr=g.attributes.position;
  if(mesh.isSkinnedMesh||mesh.material.side!==THREE.FrontSide||mesh.material.transparent||
    !g.index||g.index.count<4500||g.groups.length||g.drawRange.count!==Infinity||
    attr.isInterleavedBufferAttribute||attr.normalized||g.morphAttributes.position||
    mesh.hasOwnProperty('onBeforeRender')||mesh.hasOwnProperty('onAfterRender'))return;
  const full=g.index,a=full.array,p=attr.array;
  const index=new a.constructor(a.length);
  function faces(left,right,bottom,top,near,far){
    // The magazine's vertices are relative to its well. A withdrawn
    // magazine gets the same live eye check as any other moving part.
    if(seat){bottom-=seat.y;top-=seat.y;near-=seat.z;far-=seat.z}
    let n=0;
    for(let i=0;i<a.length;i+=3){
      const A=a[i]*3,B=a[i+1]*3,C=a[i+2]*3,x=p[A],y=p[A+1],z=p[A+2];
      const u=p[B]-x,v=p[B+1]-y,w=p[B+2]-z,r=p[C]-x,s=p[C+1]-y,t=p[C+2]-z;
      const nx=v*t-w*s,ny=w*r-u*t,nz=u*s-v*r;
      // The maximum signed distance to a face lies at the corner selected
      // by its normal. Expand the box by a millimetre for rounding errors.
      if(nx*((nx>0?right+1:left-1)-x)+ny*((ny>0?top+1:bottom-1)-y)+nz*((nz>0?far+1:near-1)-z)<0)continue;
      index[n++]=a[i];index[n++]=a[i+1];index[n++]=a[i+2];
    }
    return {left,right,bottom,top,near,far,index:new THREE.BufferAttribute(index.slice(0,n),1)};
  }
  // Millimetres in local space. Retain the original order even where
  // machined parts are coplanar and share a depth value.
  // A sidearm is held much farther forward. Include both the short
  // recoil of the barrel and the longer travel of the unlocked slide.
  const hip=sidearm?faces(-216,-65,66,197,216,421):faces(-260,-78,19,154,110,251);
  const aim=sidearm?faces(-66,17,8,99,239,394):faces(-79,18,32,114,84,203);
  const eye=new THREE.Vector3(),inverse=new THREE.Matrix4();
  mesh.onBeforeRender=(renderer,world,cam,geometry)=>{
    if(cam!==weaponCam||geometry.index!==full)return;
    eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
    const box=eye.x<hip.right?hip:aim;
    if(eye.x<box.left||eye.x>box.right||eye.y<box.bottom||eye.y>box.top||
      eye.z<box.near||eye.z>box.far)return;
    geometry.index=box.index;
    // Many layers of overlapping steel, especially inside the sight.
    // On integrated graphics, prime depth just for the large batches.
    // Three normally sets modelViewMatrix immediately after this hook.
    if(!sidearm&&sharedGraphics&&full.count>13500&&!world.overrideMaterial&&renderer.getRenderTarget()===target){
      mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,mesh.matrixWorld);
      renderer.renderBufferDirect(cam,world,geometry,kitDepth,mesh,null);
    }
  };
  mesh.onAfterRender=(_renderer,_scene,_cam,geometry)=>{
    if(geometry.index===hip.index||geometry.index===aim.index)geometry.index=full;
  };
}
// The watch, sleeves and gun all sample depth directly. Keep the required
// colour attachment at a single channel, like the level's shadow target.
const modelShadow={value:null};
function bindModelShadow(shadow){
  const {x:w,y:h}=shadow.mapSize;
  const depth=modelShadow.value=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  depth.compareFunction=THREE.LessEqualCompare;
  depth.minFilter=depth.magFilter=THREE.LinearFilter;
  shadow.map=new THREE.WebGLRenderTarget(w,h,{
    depthTexture:depth,format:THREE.RedFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter
  });
}
// Transform a point seen by the weapon lens into the level's sunlight.
// This carries the edge of a window or a passing shadow across both hands
// and the gun. Both depth maps have already been drawn for the room.
const kitSun={
  toLight:{value:new THREE.Matrix4()},dayShade:{value:new THREE.Vector2(1,0)},
  kitFixed:{value:null},kitMobile:{value:null}
};
// The weapon scene has one point light. Muzzle flashes last 50 ms,
// so most frames can skip its distance falloff and specular response.
const litKit=THREE.ShaderChunk.lights_fragment_begin.replace(
  /PointLight pointLight;[\s\S]*?#pragma unroll_loop_end/,
  'if(pointLights[0].color.r>0.){\n$&\n}'
);
function patchLight(shader){
  Object.assign(shader.uniforms,kitSun);
  shader.fragmentShader=`
    float beam=1.;
    #ifdef USE_SHADOWMAP
      uniform mat4 toLight;
      uniform vec2 dayShade;
      uniform highp sampler2DShadow kitFixed, kitMobile;
      float sunlit(vec3 eye){
        if(dayShade.y<.005)return 1.;
        vec3 pos=(toLight*vec4(eye,1.)).xyz;
        if(any(greaterThan(abs(pos.xy-.5),vec2(.5))))return 1.;
        float fixedLight=texture(kitFixed,pos-vec3(0.,0.,.00028));
        // Leave clearance for the operator's own coarser shadow silhouette.
        float movingLight=texture(kitMobile,pos-vec3(0.,0.,.002));
        return dayShade.x+dayShade.y*min(fixedLight,movingLight);
      }
    #endif
  `+shader.fragmentShader.replace('#include <lights_fragment_begin>',`
    #ifdef USE_SHADOWMAP
      beam=sunlit(-vViewPosition);
    #endif
    ${litKit}
  `);
}
function shadeFinish(shader){
  patchLight(shader);
  shader.uniforms.modelShadow=modelShadow;
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',`
    #include <shadowmap_pars_fragment>
    #ifdef USE_SHADOWMAP
      uniform highp sampler2DShadow modelShadow;
      float contactShade(vec4 at,float strength,float bias,float facing){
        if(facing<=0.)return 1.;
        vec3 c=at.xyz/at.w;c.z+=bias;
        if(min(c.x,c.y)<0.||max(max(c.x,c.y),c.z)>1.)return 1.;
        return mix(1.,texture(modelShadow,c),strength)*beam;
      }
      #define getShadow(map,size,strength,bias,radius,at) contactShade(at,strength,bias,dot(geometryNormal,directLight.direction))
    #endif
  `);
}
const stockSlide=39;
const kitLight={value:new THREE.Vector4(0,1,0,1)};
const kitSky={value:new THREE.Vector4(0,1,0,1)};
// Metal returns a soft image of the world. Follow the horizon as the
// operator looks down or leans. In the shade, the strongest opening in
// the room's irradiance field takes the place of the open sky.
const kitReflection=`
  uniform vec4 kitLight,kitSky;
  vec3 kitReflect(vec3 n,vec3 eye,float polish){
    vec3 r=reflect(-eye,n);
    float w=mix(.72,.20,polish);
    float y=dot(kitSky.xyz,r),street=smoothstep(.02,.80,-y);
    float opening=smoothstep(.61-.72*w,1.,dot(kitLight.xyz,r));
    float sky=mix(.16+.86*opening,smoothstep(.24-.5*w,.24+w,y),kitSky.w);
    float rim=1.-clamp(dot(n,eye),0.,1.);rim*=rim;
    return (sky*vec3(.89,.96,1.05)+street*vec3(.27,.23,.18)+.045)
      *(mix(.012,.062,polish)+mix(.075,.44,polish)*rim*rim)*kitLight.w;
  }
`;
// Plain batched parts share this finish. The tint also says what a vertex
// is made of: near-black is a recess, anything pale is bare metal.
const STEEL_PART=0,MOULDED=1,TIMBER=2;
// Cut patterns repeat, so the wide lookups skip to where they average out.
function kitFinish(mat,polish,kind=STEEL_PART,cut=0){
  const gloss={value:polish},smear={value:cut};
  mat.customProgramCacheKey=()=>'kit'+kind;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,opticalField,{kitLight,kitSky,gloss,smear});
    shadeFinish(shader);
    shapeAware(shader);
    shader.fragmentShader='uniform float gloss,smear; uniform vec4 kitLight,kitSky; float rub,grime,polish,bare,coated; vec3 shape;\n'+
      mirroredLight+shader.fragmentShader
      // The bump map is the same grain at the same coordinates. Neighbouring
      // fragments already sampled it, including on partly covered quads.
      .replace('#include <normal_fragment_maps>',`
        vec2 slope=bumpScale*vec2(dFdx(sampledDiffuseColor.r),dFdy(sampledDiffuseColor.r));
        normal=perturbNormalArb(-vViewPosition,normal,slope,faceDirection);
      `)
      .replace('#include <specularmap_fragment>',`
        float grain=sampledDiffuseColor.g;
        // The same scan again at arm's length: where hands and slings have
        // been, and where they have not.
        float broad=texture2D(map,vMapUv*.137+.31,smear).g,patchy=texture2D(map,vMapUv.yx*.39+.17,smear).g;
        // Coloured paint and brass keep their own hue. Only neutral tints rub.
        bare=smoothstep(.075,.30,vColor.g)*smoothstep(.35,.75,vColor.b/max(.001,vColor.r));
        shape=reliefAt();
        // Corners give way first where the coat was thinnest.
        float coat=.34*grain+.30*patchy+.36*clamp((broad-.59)*2.6+.59,0.,1.);
        rub=shape.x*smoothstep(.76-.22*shape.x,.92-.20*shape.x,coat);
        // Violet marks coated glass, which neither wears nor gathers grime.
        coated=step(vColor.g*2.6,vColor.b)*step(vColor.g,.02);
        rub*=(1.-coated)*clamp(vColor.g*110.,0.,1.);
        grime=shape.y*(.35+.65*smoothstep(.75,.35,patchy))*(1.-rub)*(1.-coated);
        float worn=smoothstep(.52,.80,broad);
        ${[`
        diffuseColor.rgb=mix(diffuseColor.rgb*(.83+.54*worn)*vec3(.97,1.,1.04),vec3(.25,.24,.22)*(.6+.5*grain),rub*.93);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.032,.023),grime*.62);
        polish=clamp(gloss+.30*bare+.55*(grain-.6)+.42*rub+.20*(worn-.5)-.42*grime,.05,.97);`,`
        diffuseColor.rgb*=vec3(1.06,1.02,.96)*(.88+.33*worn);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+.012,rub*.7);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.062,.044),grime*.55);
        polish=clamp(gloss+.22*bare+.45*(grain-.6)+.30*rub+.34*(worn-.45)-.2*grime,.04,.8);`,`
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.185,.095)*(.5+.7*grain),rub*.55);
        diffuseColor.rgb*=1.-.62*grime;
        polish=clamp(gloss+.35*(grain-.5)+.30*(worn-.5)-.35*rub-.3*grime,.04,.8);`][kind]}
        // Recesses are painted in as near-black. Keep them dark.
        polish=mix(polish,.97,coated);
        float open=max(clamp(vColor.g*29.,.07,1.)*shape.z,coated*.7);
        float specularStrength=open*(.08+.70*polish*polish+${kind?'.10':'.55'}*max(rub,.6*bare));
      `).replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        material.specularShininess*=.30+2.3*polish*polish;
      `).replace('#include <envmap_fragment>',`
        // What the room gives back. Bare steel mirrors it, a phosphate coat
        // only catches it at a glance, and plastic keeps a dull sheen.
        vec3 eye=normalize(vViewPosition),ray=reflect(-eye,normal);
        float graze=1.-clamp(dot(normal,eye),0.,1.);
        vec3 room=sampleMirror(ray,3.-2.2*polish);
        room=mix(vec3(room.g),room,.62)+vec3(.054,.063,.072)*kitLight.w;
        float metal=${kind?'.35*bare':'max(rub,.75*bare)'};
        float front=mix(${kind?'.018+.05*polish*polish':'.025+.135*polish*polish'},.46,metal*polish);
        float edge=graze*graze*graze;
        float back=front+(max(polish*${kind?'.42':'.84'},front)-front)*edge;
        outgoingLight*=shape.z*(1.-.8*coated);
        outgoingLight+=coated*room*room*vec3(.16,.09,.30)*(.25+edge);
        outgoingLight+=open*room*back*(.45+.62*grain)*(.5+.5*kitLight.w)*${kind===TIMBER?'vec3(1.05,.97,.86)':'vec3(1.)'};
      `);
  };
  return mat;
}
function fitCarbine(gun,mag,bolt,cartridge,patina,setup){
  const textures=kitImages.map((img,i)=>{
    const tex=new THREE.Texture(img);
    tex.flipY=false;tex.anisotropy=2;
    if(i===0||i===3)tex.colorSpace=THREE.SRGBColorSpace;
    if(i===6)tex.anisotropy=1;
    tex.needsUpdate=true;
    return tex;
  });
  // Two faces of the receiver, lower and upper halves of one texture.
  // Red carries contact shade, green abrasion and BA the edge slopes.
  // tools/bake-receiver.py works from the same triangles as the game.
  const flanks={value:textures[6]},trigger=new THREE.Vector2(1,0);
  const surfaces=[0,1].map(k=>{
    const mat=new THREE.MeshPhongMaterial({
      map:textures[3*k],normalMap:textures[3*k+2],normalScale:new THREE.Vector2(1.06,-1.06),
      specularMap:textures[3*k+1],shininess:[39,19][k],
      specular:[0x55585c,0x3d3c39][k]
    });
    // The retained furniture is opaque. Its UVs avoid the old cutouts
    // and its program has no receiver embossing or moving trigger.
    mat.customProgramCacheKey=()=>k?'furniture':'receiver';
    mat.color.setScalar(k?2.65:1);
    // Each atlas spans multiple finishes. Use the per-vertex coat to control gloss.
    mat.onBeforeCompile=shader=>{
      shadeFinish(shader);
      shader.uniforms.finishMap={value:patina};
      Object.assign(shader.uniforms,{kitLight,kitSky});
      if(!k){
        Object.assign(shader.uniforms,opticalField);
        shader.uniforms.flankMap=flanks;
      }
      shader.vertexShader='attribute vec4 kitCoat; varying vec4 vCoat,vArt;\n'+shader.vertexShader
        .replace('#include <color_vertex>','#include <color_vertex>\nvCoat=kitCoat;vArt=vec4(position,normal.x);');
      if(!k){
        shader.uniforms.kitTrigger={value:trigger};
        shader.vertexShader='uniform vec2 kitTrigger;\n'+shader.vertexShader
          .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
            mat2 turn=mat2(kitTrigger.x,kitTrigger.y,-kitTrigger.y,kitTrigger.x);
            if(kitCoat.a==0.)objectNormal.yz=turn*objectNormal.yz;`)
          .replace('#include <begin_vertex>',`#include <begin_vertex>
            if(kitCoat.a==0.){
              const vec2 hinge=vec2(-52.,-56.5);
              transformed.yz=hinge+turn*(transformed.yz-hinge);
              vCoat.a=.56;
            }`);
      }
      shader.fragmentShader='uniform sampler2D finishMap,flankMap; uniform mat3 normalMatrix; varying vec4 vCoat,vArt;\n'+kitReflection+(k?'':mirroredLight)+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <specularmap_fragment>',`
        vec2 surface=texture2D(specularMap,vSpecularMapUv).rg;
        float grain=texture2D(finishMap,(vArt.zy+vArt.x*vec2(.38,.6))*.011).r;
        float open=1.,worn=0.;
        ${k?'':`
        vec4 flank=texture2D(flankMap,(vArt.zy+vec2(180.,vArt.w<0.?88.:216.))/vec2(200.,256.));
        float facing=smoothstep(.42,.80,abs(vArt.w))*step(-180.,vArt.z)*step(vArt.z,20.);
        vec2 touch=flank.rg*facing;
        open=1.-.86*touch.x;
        worn=touch.y*(.21+1.04*smoothstep(.40,.83,grain));
        // The moving carrier is shadowed by the lip of the port. Don't
        // project fixed edge wear into the opening as the bolt retracts.
        if(vArt.x<13.1&&vArt.x>-11.5&&vArt.y<9.4&&vArt.y>-5.&&vArt.z<-88.&&vArt.z>-172.){
          open=(1.-.86*smoothstep(4.2,9.,vArt.y))*mix(.28,.92,smoothstep(9.,12.4,vArt.x))*(.45+.55*smoothstep(-3.4,-.4,vArt.y));
          worn=facing=0.;
        }
        diffuseColor.rgb=.25*sqrt(diffuseColor.rgb);`}
        float rough=clamp(surface.g+.28-.39*vCoat.a+.29*(.6-grain)-.31*worn,.18,.91);
        float polish=(1.-rough)*vCoat.a;
        diffuseColor.rgb*=vCoat.rgb*mix(.36,1.,surface.r)*(.52+.80*grain);
        // Bare alloy on the high spots and fine dust in the recesses.
        diffuseColor.rgb=min(diffuseColor.rgb,vec3(${k?'.054':'.062'}));
        diffuseColor.rgb+=vec3(.193,.186,.172)*worn+vec3(.011,.008,.004)*(1.-open)*grain;
        float specularStrength=surface.r*(.07+.31*polish+.82*worn)*(.48+.81*grain);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${k?'':`
        // Turn the narrow machined edges toward the direction they face.
        // Upper lips pick up the sky and lower lips fall into shade.
        vec2 lean=(flank.ba-.5)*facing;
        lean*=smoothstep(.02,.10,length(lean));
        normal=normalize(normal-normalMatrix*vec3(0.,lean.y,lean.x)*.0017);`}
      `).replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        material.specularShininess=11.+58.*polish;
      `).replace('#include <envmap_fragment>',`
        vec3 eye=normalize(vViewPosition);
        vec3 ray=reflect(-eye,normal);
        float sun=max(0.,dot(ray,kitLight.xyz));
        sun*=sun;sun*=sun;sun*=sun;
        ${k?`vec3 sheen=kitReflect(normal,eye,.12+.45*polish);`:`
        // The receiver rolls through a soft reflection of the room.
        // The burnished rims hold the tighter window highlights.
        float graze=1.-clamp(dot(normal,eye),0.,1.);
        vec3 room=sampleMirror(ray,3.-min(1.,worn)*.72);
        room=mix(vec3(room.g),room,.61)+vec3(.042,.05,.06)*kitLight.w;
        vec3 sheen=room*((.024+.134*polish+.35*graze*graze+.086*worn)*(.50+.50*kitLight.w));`}
        // Broad reflection off sunlit masonry and a tighter, warm glint.
        // Both fade gently as the player steps into shadow.
        float direct=max(0.,dot(normal,kitLight.xyz));
        float outdoors=clamp(2.5*kitLight.w-1.5,0.,1.);
        float shine=outdoors*polish*(.012*direct+.067*sun+.12*sun*sun*sun*sun);
        outgoingLight*=open;
        outgoingLight+=open*(sheen+vec3(1.,.91,.79)*(shine*kitLight.w*beam))*(surface.r*(.41+.94*grain+.43*worn));
      `);
    };
    return mat;
  });
  const payload='@@receiver';
  const bytes=unpackCharacterBytes(payload);
  const data=new Int16Array(bytes.buffer);
  let pos=0;
  // Linear tint and polished fraction, in normalized bytes. The packed
  // model batches a number of visibly different parts into one draw.
  const upper=[146,166,184,181],lower=[178,186,194,133],phosphate=[202,204,200,126],
    cover=[240,239,228,196],shoe=[194,199,206,0],steel=[98,110,120,150],grip=[190,181,174,51],stock=[212,208,198,66],tube=[158,164,174,170];
  function coating(mat,x,y,z){
    if(mat===surfaces[0]){
      // The trigger forms a separate island inside the guard. Mark it
      // with zero alpha to pivot it in the existing receiver draw.
      if(Math.abs(x)<4&&y<-51&&y>-75&&z<-54&&z>-65.1)return shoe;
      if(x>13.8&&z<-97&&z>-166&&y<0&&y>-26)return cover;
      if(z<-170)return phosphate;
      if(y<-12)return Math.abs(x)>13||y<-76?phosphate:lower;
      return upper;
    }
    return isGrip(y,z)?grip:z<stockSlide+68?tube:stock;
  }
  // Fit the furniture to a gloved adult hand. The grip gains a full palm
  // swell and room below the little finger. Slide the stock back to
  // expose the receiver extension ahead of the cheek rest.
  const isGrip=(y,z)=>y<-51&&z<62;
  function furniture(p,norm){
    for(let j=0;j<p.length;j+=3){
      const y=p[j+1],z=p[j+2];
      if(isGrip(y,z)){
        const x0=p[j],u=(-52-y)/99,swell=1.38+.32*Math.sin(Math.PI*u)+.08*u;
        p[j]=x0*swell;p[j+1]=y-5.5*u;p[j+2]=z+1.6*u;
        const x=norm[j]/swell,dx=x0*(.32*Math.PI*Math.cos(Math.PI*u)+.08);
        const ny=(99*norm[j+1]+1.6*norm[j+2]+dx*x)/104.5,l=Math.hypot(x,ny,norm[j+2])||1;
        norm[j]=x/l;norm[j+1]=ny/l;norm[j+2]/=l;
      }else if(z>70)p[j+2]+=stockSlide;
    }
  }
  function mesh(parent,mat){
    const count=data[pos++],n=data[pos++];
    const g=new THREE.BufferGeometry();
    const p=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2);
    const coat=new Uint8Array(count*4);
    for(let j=0;j<count;j++){
      for(let k=0;k<3;k++)p[3*j+k]=data[pos++]/64;
      for(let k=0;k<3;k++)norm[3*j+k]=data[pos++]/32767;
      for(let k=0;k<2;k++)uv[2*j+k]=data[pos++]/65000+.5;
    }
    if(parent===gun&&mat===surfaces[1])furniture(p,norm);
    for(let j=0;j<count;j++)
      coat.set(parent===bolt?steel:coating(mat,p[j*3],p[j*3+1],p[j*3+2]),j*4);
    g.setAttribute('kitCoat',new THREE.BufferAttribute(coat,4,true));
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.BufferAttribute(norm,3));
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const indices=new Uint16Array(bytes.buffer,pos*2,n);pos+=n;
    g.setIndex(new THREE.BufferAttribute(indices,1));
    parent.add(new THREE.Mesh(g,mat));
  }
  mesh(gun,surfaces[0]);mesh(gun,surfaces[1]);mesh(bolt,surfaces[0]);
  setup.compile?.();
  dressCarbine(gun,mag,cartridge,patina,bolt);
  return trigger;
}
