// The operator's gloves, wrists and sleeves. The hand is an anatomical mesh
// with nineteen joints. Every grasp was solved offline against the surface of
// the weapon, and the sleeve is a cloth simulation taken off a bent arm.
// Sources and tools are described in assets/hands/README.md.
const operatorImages=[];
const operatorReady=Promise.all(['@@asset(hands/glove-color.webp)','@@asset(hands/glove-relief.webp)',
  '@@asset(hands/sleeve-color.webp)','@@asset(hands/sleeve-relief.webp)'].map(async(encoded,i)=>{
  operatorImages[i]=await decodeWebp(encoded);
}));
const [gloveData,sleeveData]=['@@asset(hands/glove.bin)','@@asset(hands/sleeve.bin)'].map(encoded=>{
  const bytes=unpackCharacterBytes(encoded);
  const size=new Uint32Array(bytes.buffer,bytes.byteOffset,1)[0];
  const info=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+size)));
  let at=4+size;
  const take=(Type,n)=>{
    at=at+3&~3;const a=new Type(bytes.buffer,bytes.byteOffset+at,n);at+=a.byteLength;return a;
  };
  const n=info.count,g=new THREE.BufferGeometry();
  const unit=info.poses?120:50,index=take(Uint16Array,info.indices);
  g.setIndex(new THREE.BufferAttribute(index,1));
  g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(take(Int16Array,n*3),v=>v/unit),3));
  g.setAttribute('normal',new THREE.BufferAttribute(take(Int16Array,n*3),3,true));
  g.setAttribute('uv',new THREE.BufferAttribute(take(Uint16Array,n*2),2,true));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(take(Uint8Array,n*4),4));
  g.setAttribute('skinWeight',new THREE.BufferAttribute(take(Uint8Array,n*4),4,true));
  // Sky seen by each vertex on the guard, the magazine, in the open and on the grip.
  if(info.poses){
    g.setAttribute('shelter',new THREE.BufferAttribute(take(Uint8Array,n*4),4,true));
    const pistol=unpackCharacterBytes('@@asset(hands/pistol-contact.bin)');
    g.setAttribute('paired',new THREE.BufferAttribute(pistol,4,true));
  }
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),900);
  return Object.assign(info,{geometry:g});
});

function makeArms(rig,parts){
  const T=THREE,V=T.Vector3,Q=T.Quaternion,{group,box,cyl,add,finishPart,tex,steel,poly}=parts;
  const ease=(a,b,x)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)};
  const maps=operatorImages.map((image,i)=>{
    const t=new T.Texture(image);t.flipY=false;t.anisotropy=4;t.wrapS=T.RepeatWrapping;
    if(i%2===0)t.colorSpace=T.SRGBColorSpace;
    t.needsUpdate=true;return t;
  });
  // Each hardware comparison replaces four taps of the weighted 4 x 4
  // filter. Keep the knit and leather softer than a machined edge.
  const softShadow=T.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(','float stockShadow(')+`
    #ifdef USE_SHADOWMAP
    uniform highp sampler2DShadow modelShadow;
    float getShadow(sampler2D depths,vec2 size,float strength,float bias,float radius,vec4 at){
      at.xyz/=at.w;at.z+=bias;
      if(at.x<0.||at.x>1.||at.y<0.||at.y>1.||at.z>1.)return 1.;
      vec2 cell=at.xy*size-.5,f=fract(cell);
      vec2 k=floor(cell)-.5;
      vec2 lo=(k+1./(2.-f))/size;
      vec2 hi=(k+2.+f/(1.+f))/size;
      vec2 w=(1.+f)/3.;
      float lit=mix(
        mix(texture(modelShadow,vec3(lo,at.z)),texture(modelShadow,vec3(hi.x,lo.y,at.z)),w.x),
        mix(texture(modelShadow,vec3(lo.x,hi.y,at.z)),texture(modelShadow,vec3(hi,at.z)),w.x),w.y);
      return mix(1.,lit,strength)*beam;
    }
    #endif
  `;
  // One program for leather, knit and printed cloth. The relief map
  // keeps the slope in red and green and the polish of the surface in blue.
  function material(k){
    const m=new T.MeshPhongMaterial({map:maps[k],normalMap:maps[k+1],specular:0xffffff,shininess:22,shadowSide:T.DoubleSide});
    m.color.setScalar(k?.835:.69);
    m.normalScale.setScalar(k?1.3:1.15);
    m.userData.shade={value:new T.Vector4(1,0,0,0)};m.userData.hem={value:52};
    if(!k){
      m.defines={GLOVE:''};
      m.userData.grasp={value:new T.Vector4(0,0,0,0)};
    }
    m.onBeforeCompile=s=>{
      patchLight(s);
      s.uniforms.modelShadow=modelShadow;s.uniforms.forestCloth=lens.ashline;
      s.uniforms.kitLight=kitLight;s.uniforms.shade=m.userData.shade;s.uniforms.hem=m.userData.hem;
      if(!k)s.uniforms.grasp=m.userData.grasp;
      s.vertexShader=`varying float vShelter;uniform vec4 shade;uniform float hem;
        #ifdef GLOVE
        attribute vec4 shelter,paired;
        uniform vec4 grasp;
        #endif
        `+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
        #ifdef GLOVE
          vShelter=(dot(shelter,shade)+dot(paired,grasp))*(1.-.74*smoothstep(hem-12.,hem+3.,position.z));
        #else
          // The folded lip turns in over the knitted wrist. It keeps
          // the cuff closed without drawing the entire jacket lining.
          vShelter=.80+.20*smoothstep(60.,150.,position.z);
          if(position.z<60.)vShelter*=smoothstep(23.,32.,length(position.xy));
        #endif`);
      s.fragmentShader='varying float vShelter;uniform float forestCloth;uniform vec4 kitLight;\n'+s.fragmentShader
        .replace('#include <shadowmap_pars_fragment>',softShadow)
        .replace('#include <map_fragment>',`#include <map_fragment>
          // Black leather and a charcoal combat shirt in the district, a
          // greener storm shell and graphite leather on the forest rig.
          // Keep the underlying weave, stitching and relief under the dye.
          float clothLuma=dot(diffuseColor.rgb,vec3(.25,.65,.1));
          #ifdef GLOVE
            vec3 patrol=.13*diffuseColor.rgb+.088*vec3(1.,.985,.99)*clothLuma;
            vec3 rainwear=.27*diffuseColor.rgb+.062*vec3(.85,.98,1.1)*clothLuma;
          #else
            vec3 patrol=vec3(.171,.171,.18)*(.16*diffuseColor.rgb+.84*clothLuma+.016);
            vec3 rainwear=vec3(.196,.235,.245)*(.31*diffuseColor.rgb+.69*clothLuma);
          #endif
          diffuseColor.rgb=mix(patrol,rainwear,forestCloth);`)
        .replace('#include <specularmap_fragment>',`
          vec3 relief=texture2D(normalMap,vNormalMapUv,-.48).rgb;
          float polish=relief.b,specularStrength=.012+.22*polish*polish;
          #ifdef GLOVE
            // The raised stitching and creases wear through to warm leather.
            vec2 ridge=relief.rg-.5;
            diffuseColor.rgb+=vec3(.21,.155,.096)*dot(ridge,ridge)*(.6+polish);
          #endif`)
        .replace('#include <normal_fragment_maps>',`
          vec2 dent=(relief.rg*2.-1.)*normalScale;
          normal=normalize(tbn*vec3(dent,sqrt(max(.06,1.-dot(dent,dent)))));`)
        .replace('#include <lights_phong_fragment>',`#include <lights_phong_fragment>
          material.specularShininess=7.+54.*polish*polish;`)
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          float open=clamp(vShelter*1.15,0.,1.);
          reflectedLight.indirectDiffuse*=.12+.88*open;
          reflectedLight.directDiffuse*=smoothstep(.02,.67,open)*.78+.22*open;
          reflectedLight.directSpecular*=smoothstep(.10,.70,open);`)
        .replace('#include <envmap_fragment>',`
          // Loose fibres scatter light at a grazing angle. Rubbed leather
          // answers the sky instead, so the two never look like one plastic.
          vec3 eye=normalize(vViewPosition);
          float rim=1.-clamp(dot(normal,eye),0.,1.);rim*=rim*rim;
          float sky=.5+.5*normal.y;
          outgoingLight+=diffuseColor.rgb*rim*(1.-polish)*(.35+.65*sky)*.85*open*kitLight.w;
          float up=smoothstep(-.1,.8,reflect(-eye,normal).y);
          outgoingLight+=mix(vec3(.62,.56,.47),vec3(.80,.90,1.05),up)*polish*polish*(.057+.24*rim)*open*kitLight.w;`);
    };
    return m;
  }
  // The joints are plain matrices in millimetres. No scene graph is walked.
  function skin(data,count,mat,name){
    const bones=Array.from({length:count},()=>new T.Bone());
    const skeleton=new T.Skeleton(bones),mesh=new T.SkinnedMesh(data.geometry,mat);
    // Allocated now, because this call swaps the matrix array for a padded one.
    skeleton.computeBoneTexture();
    skeleton.update=()=>{if(skeleton.boneTexture)skeleton.boneTexture.needsUpdate=true};
    mesh.bindMode=T.DetachedBindMode;mesh.bind(skeleton,new T.Matrix4());
    mesh.boundingSphere=data.geometry.boundingSphere;mesh.frustumCulled=false;mesh.name=name;
    rig.add(mesh);return {mesh,skeleton,m:skeleton.boneMatrices};
  }
  const names=gloveData.names,parent=gloveData.parent,halves=gloveData.half,joints=names.length;
  const pivot=gloveData.pivot,poses={},one=new V(1,1,1),at=new V(),bone=new T.Matrix4();
  for(const [k,p] of Object.entries(gloveData.poses)){
    poses[k]={p:new V(...p.p),q:new Q(...p.q),j:p.j.map(r=>{
      const a=Math.hypot(...r),v=new V(...r);return a>1e-5?new Q().setFromAxisAngle(v.divideScalar(a),a):new Q();
    })};
  }
  const mirror=p=>({p:new V(-p.p.x,p.p.y,p.p.z),q:new Q(p.q.x,-p.q.y,-p.q.z,p.q.w)});
  const wristPivot=new V(...pivot[1]);
  function glove(left){
    const mat=material(0),body=skin(gloveData,joints+halves.length,mat,left?'Support glove':'Grip glove');
    if(left)body.mesh.scale.x=-1;
    const local=Array.from({length:joints},()=>new Q()),world=local.map(()=>new Q()),spot=pivot.map(()=>new V());
    const mix=new Q(),half=new Q(),still=new Q();
    // Blend solved finger poses. Weights need not add up to one.
    function fingers(weights,squeeze=0,only,blend=1,digit='index'){
      for(let i=2;i<joints;i++){
        const index=only&&names[i].startsWith(digit),set=index?only:weights;
        const q=local[i];if(blend<1)mix.copy(q);
        q.set(0,0,0,0);let first=null;
        for(const k in set){
          const w=set[k];if(!(w>.0005))continue;
          const p=poses[k].j[i];first??=p;
          const s=first.dot(p)<0?-w:w;q.x+=p.x*s;q.y+=p.y*s;q.z+=p.z*s;q.w+=p.w*s;
        }
        if(first)q.normalize();else q.identity();
        if(squeeze&&index)q.slerp(poses.pressed.j[i],squeeze);
        if(blend<1)q.slerp(mix,1-blend);
      }
    }
    function put(i,q,p,j){
      // Matrix about the joint: rotate, then carry the pivot to its new place.
      at.set(...pivot[j]).applyQuaternion(q);bone.compose(at.subVectors(p,at),q,one).toArray(body.m,i*16);
    }
    function pose(foreTurn){
      world[1].identity();spot[1].copy(wristPivot);
      world[0].copy(foreTurn);spot[0].set(...pivot[0]).sub(wristPivot).applyQuaternion(foreTurn).add(wristPivot);
      put(0,world[0],spot[0],0);put(1,world[1],spot[1],1);
      for(let i=2;i<joints;i++){
        const p=parent[i];
        world[i].multiplyQuaternions(world[p],local[i]);
        spot[i].set(pivot[i][0]-pivot[p][0],pivot[i][1]-pivot[p][1],pivot[i][2]-pivot[p][2]).applyQuaternion(world[p]).add(spot[p]);
        put(i,world[i],spot[i],i);
      }
      for(let h=0;h<halves.length;h++){
        const i=halves[h];half.copy(still).slerp(local[i],.5);
        mix.multiplyQuaternions(world[parent[i]],half);put(joints+h,mix,spot[i],i);
      }
    }
    return {...body,mat,left,fingers,pose,world,spot,local};
  }
  const clip=new T.Matrix4(),joint=new T.Matrix4();
  // At the cheek weld even the fingers can be entirely below frame.
  // Bound each joint's vertices in bind space, including blended ones.
  function fitGloves(...meshes){
    const g=gloveData.geometry,{position,skinIndex,skinWeight}=g.attributes,boxes=[],pt=new V();
    for(let i=0;i<position.count;i++){
      pt.fromBufferAttribute(position,i);
      for(let k=4*i;k<4*i+4;k++)if(skinWeight.array[k]){
        (boxes[skinIndex.array[k]]??=new T.Box3()).expandByPoint(pt);
      }
    }
    for(const box of boxes)if(box)box.expandByScalar(1);
    for(const mesh of meshes){
      let skipped=false;
      mesh.onBeforeRender=(_r,_s,cam)=>{
        if(cam!==weaponCam||g.drawRange.count!==Infinity)return;
        clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld);
        for(let i=0;i<boxes.length;i++){
          if(!boxes[i])continue;
          const {min,max}=boxes[i],m=joint.fromArray(mesh.skeleton.boneMatrices,16*i).premultiply(clip).elements;
          const x=m[1]+m[3],y=m[5]+m[7],z=m[9]+m[11];
          if(m[13]+m[15]+x*(x<0?min.x:max.x)+y*(y<0?min.y:max.y)+z*(z<0?min.z:max.z)>=0)return;
        }
        g.drawRange.count=0;skipped=true;
      };
      mesh.onAfterRender=()=>{if(skipped){g.drawRange.count=Infinity;skipped=false}};
    }
  }
  // The sleeve continues beyond the shoulder, usually far below the
  // bottom of the picture. Bin its triangles once from cuff to shoulder.
  // Both arms share this index. The shadow pass still gets the whole coat.
  function sleeveBands(fitted){
    // Each strip spans one ring of 80 quads. Keep the original triangle
    // order across the folds, moving only the turned hem up to the cuff.
    const {attributes:{position:p,skinWeight:w,skinIndex:j},index:src}=sleeveData.geometry;
    const hem=[],cloth=[],stride=80*6;
    for(let i=0;i<src.count;i+=stride){
      const b={indices:src.array.subarray(i,i+stride),lo:Infinity,hi:-Infinity,r:0,joints:0};
      for(let n=i;n<i+b.indices.length;n++){
        const v=src.array[n],x=p.getX(v),y=p.getY(v),z=p.getZ(v);
        b.lo=Math.min(b.lo,z);b.hi=Math.max(b.hi,z);
        // The dressing gathers the left sleeve radially. Include both
        // extremes, hence every shape during the pull on the bandage.
        b.r=Math.max(b.r,x*x+y*y,fitted[3*v]**2+fitted[3*v+1]**2);
        for(let h=4*v;h<4*v+4;h++)if(w.array[h])b.joints|=1<<j.array[h];
      }
      (b.lo<60?hem:cloth).push(b);
    }
    const bands=hem.concat(cloth),index=new T.BufferAttribute(new Uint16Array(src.count),1);
    let at=0;
    for(const b of bands){
      index.array.set(b.indices,at);at+=b.indices.length;b.end=at;b.indices=null;
      b.r=Math.sqrt(b.r)+1;b.lo--;b.hi++;
    }
    return mesh=>{
      const g=mesh.geometry,full=g.index;
      mesh.onBeforeRender=(_r,_s,cam)=>{
        if(cam!==weaponCam||g.index!==full||g.drawRange.count!==Infinity)return;
        clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(mesh.matrixWorld);
        let count=0;
        for(let i=0;i<4;i++){
          // Clip y + w is positive inside the bottom plane. Maximise it
          // over each band cylinder under every contributing bone. The
          // blended skin cannot reach any higher than its highest bone.
          const m=joint.fromArray(mesh.skeleton.boneMatrices,16*i).premultiply(clip).elements;
          const x=m[1]+m[3],y=m[5]+m[7],z=m[9]+m[11],d=m[13]+m[15],r=Math.sqrt(x*x+y*y);
          for(let k=bands.length-1;k>=0&&bands[k].end>count;k--){
            const b=bands[k];
            if((b.joints&1<<i)&&d+z*(z<0?b.lo:b.hi)+r*b.r>=0){count=b.end;break}
          }
        }
        if(count<full.count){g.index=index;g.drawRange.count=count}
      };
      mesh.onAfterRender=()=>{if(g.index===index){g.index=full;g.drawRange.count=Infinity}};
    };
  }
  function jacket(name){
    const root=group(rig),mat=material(2),body=skin(sleeveData,4,mat,name);
    root.add(body.mesh);root.name=name+' root';return Object.assign(body,{root,mat});
  }
  const L={glove:glove(true),sleeve:jacket('Left sleeve'),side:-1,p:new V(),q:new Q()};
  const R={glove:glove(false),sleeve:jacket('Right sleeve'),side:1,p:new V(),q:new Q()};
  fitGloves(L.glove.mesh,R.glove.mesh);
  L.glove.mat.userData.hem.value=61;L.hem=14;
  // The right sleeve comes down over the glove, so no bare gap is left.
  R.glove.mat.userData.hem.value=32;R.hem=-22;
  L.ref=1.40;R.ref=1.48;

  const watch=group(rig);watch.name='Wristwatch';
  const watchHands=fieldWatch(watch);
  /*@@include(watch.js)*/

  // Two-bone arm. The elbow swivels to whichever side leaves the wrist
  // easiest, but never forgets gravity. The shoulder shifts with the torso.
  const {fore,upper}=sleeveData,W=new V(),S=new V(),E=new V(),d=new V(),pole=new V(),x=new V(),y=new V(),z=new V(),u=new V();
  const X=new V(),Y=new V(),Z=new V(),basis=new T.Matrix4(),turn=new Q(),inv=new Q(),zAxis=new V(0,0,1),yAxis=new V(0,1,0);
  const relax=new Q(),neutral=new Q(),attachment=new V();
  function reach(a,o,blend=1){
    if(blend<1){
      // The shoulder moves into a secondary action with the hand. Interpolate
      // from this frame's weapon pose, never the last frame's partial blend.
      const rest=a.base;
      for(const k of ['out','down','sx','sy','ease','reach','jolt']){
        const neutral=k==='out'?.72:k==='down'?.69:k==='ease'?.75:k==='reach'?1:0;
        o[k]=mix(rest[k]??neutral,o[k]??neutral,blend);
      }
    }else a.base=o;
    const {glove:g,sleeve:s,side}=a,{p,q}=a;
    const flip=v=>{if(g.left)v.x=-v.x;return v};
    flip(W.copy(wristPivot)).applyQuaternion(q).add(p);
    const axis=u.set(0,0,1).applyQuaternion(q);
    const sx=side*(side<0?205:190)+(o.sx||0),sy=(side<0?-240:-235)+(o.sy||0),long=(side<0?462:440)*(o.reach||1);
    const dx=sx-W.x,dy=sy-W.y;
    S.set(sx,sy,W.z+Math.sqrt(Math.max(19600,long*long-dx*dx-dy*dy))+(o.jolt||0));
    d.subVectors(S,W);let D=d.length();const most=.992*(fore+upper);
    if(D>most){D=most;S.copy(W).addScaledVector(d.normalize(),D)}else d.divideScalar(D);
    pole.set(side*(o.out??.72),-(o.down??.69),0).addScaledVector(axis,o.ease??.75);
    // As the support hand turns palm-up the preferred elbow direction can
    // line up with the shoulder. Let the free elbow settle out and down.
    if(side<0&&o.free){pole.x-=.38*o.free;pole.y-=.27*o.free}
    pole.addScaledVector(d,-pole.dot(d)).normalize();
    const c=(fore*fore+D*D-upper*upper)/(2*fore*D),h=fore*Math.sqrt(Math.max(0,1-c*c));
    E.copy(W).addScaledVector(d,fore*c).addScaledVector(pole,h);
    z.subVectors(E,W).normalize();
    // A bowstring runs past the inside of the support arm. Open the
    // elbow on the grip side before solving the cuff and upper sleeve.
    if(o.guard&&z.dot(o.guard)<.1){
      z.addScaledVector(o.guard,.1-z.dot(o.guard)).normalize();
      E.copy(W).addScaledVector(z,fore);
    }
    x.copy(pole).addScaledVector(z,-pole.dot(z)).normalize();y.crossVectors(z,x);
    s.root.position.copy(W);s.root.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));s.root.scale.set(1,1,1);
    // A free hand follows the forearm through a change of grasp. Rotate
    // about the wrist while the fingers have clearance. The two fitted
    // endpoints stay locked against the grip and the magazine.
    if(o.free){
      const bend=Math.acos(Math.min(1,Math.max(-1,axis.dot(z))));
      const limit=o.limit??.74;
      if(bend>limit){
        relax.setFromUnitVectors(axis,z);
        q.premultiply(neutral.identity().slerp(relax,(1-limit/bend)*Math.min(1,o.free)));
        p.copy(W).sub(flip(attachment.copy(wristPivot)).applyQuaternion(q));
      }
    }
    // Forearm in the frame of the hand. The mesh of the left hand is mirrored.
    inv.copy(q).invert();Z.copy(z).applyQuaternion(inv);flip(Z);
    turn.setFromUnitVectors(zAxis,Z);g.pose(turn);
    g.mesh.position.copy(p);g.mesh.quaternion.copy(q);
    // Roll of the cuff against the elbow, continuous either side of its rest.
    Y.set(0,-1,0).applyQuaternion(turn);flip(Y);Y.applyQuaternion(q);
    const roll=Math.atan2(Y.dot(y),Y.dot(x))-a.ref;
    // The cuff slips against the glove as the palm rotates. Only the
    // tangential pull twists the cloth, so a grip change can't wind it up.
    bend(s,1.18*Math.sin(roll),d.subVectors(S,E).normalize(),a.hem);
    if(side<0)strap(q,p,turn);
  }
  function bend(s,roll,arm,hem){
    const B=Math.atan2(-arm.dot(x),arm.dot(z)),m=s.m;
    bone.makeRotationZ(roll*.88).setPosition(0,0,hem).toArray(m,0);bone.makeRotationZ(roll*.16).toArray(m,16);
    for(let i=0;i<2;i++){
      // The upper sleeve runs on past the shoulder so its end is never in view.
      const far=stretch.setZ(i?1.5:1).z;
      turn2.setFromAxisAngle(yAxis,-B*(i+1)/2);at.set(0,0,fore*far).applyQuaternion(turn2);
      bone.compose(at.set(-at.x,-at.y,fore-at.z),turn2,stretch).toArray(m,32+16*i);
    }
  }
  const stretch=new V(1,1,1),turn2=new Q(),sit=new Q(),seat=new V();
  // Worn on the inside of the wrist, where a rifleman can read it.
  function strap(q,p,foreTurn){
    seat.set(2.1,-5.5,44).applyQuaternion(foreTurn).add(wristPivot);seat.x=-seat.x;
    watch.position.copy(seat).applyQuaternion(q).add(p);
    sit.set(foreTurn.x,-foreTurn.y,-foreTurn.z,foreTurn.w);
    watch.quaternion.copy(q).multiply(sit);
  }
  // p, q are the hand in the frame of the weapon.
  function place(a,weapon,p,q){
    a.p.copy(p).applyQuaternion(weapon.quaternion).add(weapon.position);
    a.q.multiplyQuaternions(weapon.quaternion,q);
  }
  function shade(a,guard,mag,free,grip){
    const n=Math.max(.001,guard+mag+free+grip);a.glove.mat.userData.shade.value.set(guard/n,mag/n,free/n,grip/n);
    a.glove.mat.userData.grasp.value.set(0,0,0,0);
  }
  function clock(seconds){
    watchHands(seconds);
  }
  // --- Carbine. The support hand moves between solved grasps. The magazine
  // grasp rides on the magazine, wherever the reload has taken it.
  const seated=new V(0,-47,-125),onGuard=mirror(poses.guard),onMag=mirror(poses.mag);
  const hold=poses.grip,p=new V(),q=new Q(),mp=new V(),mq=new Q(),c=new V(),tilt=new Q();
  const clamp=v=>Math.max(0,Math.min(1,v));
  // Between grasps the hand follows short routes, fitted to keep the glove
  // clear of the handguard, the well and the magazine. A row is the wrist in
  // the frame of the rifle, its rotation, the blend of the fingers and the
  // blend of the thumb. The thumb keeps its shape until it is off the rail.
  const wristAt=new V(-wristPivot.x,wristPivot.y,wristPivot.z);
  const digits={guard:0,mag:0,open:0,flat:0},thumb={guard:0,mag:0,flat:0,brace:0};
  const station=(a,name)=>[...c.copy(wristAt).applyQuaternion(a.q).add(a.p).toArray(),...a.q.toArray(),
    ...[digits,thumb].flatMap(set=>Object.keys(set).map(k=>+(k===name)))];
  const way={
    guard:station(onGuard,'guard'),mag:station(onMag,'mag'),
    peel:[-107.7,-49.4,-183.8, .064,-.5507,-.2797,.7838, .3781,0,.2445,.3774, .6732,.2924,0,.0344],
    clear:[-135.8,-103.8,-131.3, .1735,-.3464,-.5392,.7478, .215,.201,.452,.133, .634,.155,.008,.203],
    near:[-130.8,-150.1,-47.3, .2002,-.0455,-.6507,.731, .02,.322,.341,.316, .497,.485,.007,.011],
    close:[-53.4,-198.8,-51.6, .1328,.091,-.7733,.6133, 0,.155,0,.845, 0,1,0,0],
    slip:[-16.5,-216.7,-49.3, .0534,.2489,-.6824,.6853, 0,.058,.942,0, 0,.988,0,.012],
    below:[-7.1,-247,-71.7, .0639,.2267,-.2794,.9308, 0,.371,.629,0, .065,.424,.221,.29],
    wind:[2,-235.4,-110.2, .0354,.1173,-.0351,.9918, 0,.4,.6,0, 0,0,1,0],
    heel:[2,-224.4,-110.2, .0354,.1173,-.0351,.9918, 0,.4,.6,0, 0,0,1,0],
    fall:[-11.6,-232.1,-110.4, .02,.0898,-.0753,.9929, .002,.365,.633,0, .012,.008,.907,.072],
    swing:[-67.8,-185.1,-103.1, .0174,-.0675,-.2679,.9609, .075,.163,.762,0, .148,.052,.356,.444],
    drop:[-13.2,-234.5,-95.8, .0054,.1349,-.1429,.9805, 0,.362,.616,.023, .008,.007,.981,.004],
    lift:[-53.5,-162.9,-38.5, .0347,.1585,-.5373,.8277, .012,.131,.528,.329, 0,0,.946,.054],
    catch:[-72.7,-90,-4.8, .114,.1472,-.7489,.636, 0,0,.256,.744, 0,0,1,0],
    lead:[-89.1,-102.9,-21, .124,.0716,-.7357,.662, 0,.048,.372,.58, .076,.014,.786,.124]
  };
  function route(...keys){
    const rows=keys.map(k=>k[1].slice()),n=rows.length;
    for(let i=1;i<n;i++){
      let dot=0;for(let j=3;j<7;j++)dot+=rows[i][j]*rows[i-1][j];
      if(dot<0)for(let j=3;j<7;j++)rows[i][j]*=-1;
    }
    return keys.map(([t],i)=>({t,row:rows[i],
      slope:rows[i].map((_,j)=>i&&i<n-1?(rows[i+1][j]-rows[i-1][j])/(keys[i+1][0]-keys[i-1][0]):0)}));
  }
  const transfer=route([0,way.guard],[.17,way.peel],[.38,way.clear],[.62,way.near],[.826,way.close],[1,way.mag]);
  // The palm drops off the magazine and strikes the floor plate at 1.76 s.
  const tap=[[1.57,way.mag],[1.612,way.slip],[1.685,way.below],[1.738,way.wind],[1.755,way.heel],[1.795,way.heel]];
  const home=[[2.31,way.peel],[2.385,way.guard]];
  const topped=route(...tap,[1.86,way.fall],[2.02,way.swing],[2.22,way.clear],...home);
  // On an empty rifle the thumb goes up to the bolt catch on the way back.
  const emptied=route(...tap,[1.845,way.drop],[1.94,way.lift],[2.03,way.catch],[2.06,way.catch],
    [2.115,way.lead],[2.25,way.clear],...home);
  // The later weapons are worked with an open or loosely curled hand. Aim
  // it by where the fingers point and which way the palm faces.
  const toward=(finger,palm)=>{
    const f=new V(...finger).normalize(),b=new V(...palm);
    b.addScaledVector(f,-b.dot(f)).normalize();
    return new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(f,b),b,f.negate()));
  };
  const work=(x,y,z,finger,palm,fingers,thumbs)=>[x,y,z,...toward(finger,palm).toArray(),...fingers,...thumbs];
  // Off the floor plate, up past the receiver, and down through the handle.
  const chop=[[.42,.2,-.88],[.3,-.93,-.1],[0,0,.22,.78],[0,0,1,0]];
  const slap=route(...tap,[1.85,way.drop],[1.99,way.clear],[2.17,work(-112,58,-104,[.4,.42,-.81],[.36,-.86,-.2],...chop.slice(2))],
    [2.26,work(-86,84,-106,[.42,.34,-.84],...chop.slice(1))],[2.33,work(-64,38,-104,...chop)],[2.41,work(-78,-12,-122,...chop)],
    [2.6,way.peel],[2.8,way.guard]);
  // One shell: out of the belt, along the belly and up into the tube. The
  // rows name the shell, held along the fingers, and the wrist follows.
  const inFingers=new V(-9,23,-101),cup=[[0,.7,.12,.18],[0,.45,.55,0]],thrust=[[0,.52,.16,.32],[0,.12,.88,0]];
  const present=(x,y,z,finger,palm,grasp)=>{
    const at=inFingers.clone().applyQuaternion(toward(finger,palm));
    return work(x-at.x,y-at.y,z-at.z,finger,palm,...grasp);
  };
  const belt=present(-150,-330,-60,[.3,.5,-.81],[.62,.72,.3],cup);
  const feed=route([0,belt],
    [.32,present(-52,-150,-88,[.3,.26,-.92],[.42,.88,.2],cup)],
    [.5,present(-5,-54,-92,[.3,.14,-.95],[.3,.95,.1],cup)],
    [.64,present(-4,-46,-120,[.3,.12,-.95],[.28,.95,.1],thrust)],
    [.74,present(-14,-58,-112,[.32,.12,-.94],[.34,.93,.12],thrust)],
    [1,belt]);
  const alongBore=toward([.3,.14,-.95],[.3,.95,.1]).invert();
  const loose15=new Float64Array(15),beneath=new Float64Array(15),under=new V(),underTurn=new Q();
  // A grasp is held between two equal rows, so neither may carry a slope.
  for(const path of [topped,emptied,slap])path.forEach((k,i)=>{
    if([path[i-1],path[i+1]].some(b=>b&&b.row.every((v,j)=>Math.abs(v-k.row[j])<1e-9)))k.slope.fill(0);
  });
  // What the other movements are built from. A row is a place for the wrist,
  // so the longer guns shift the shared grasps along the bore.
  const foreAt=i=>[0,10,-82,-63,-40,-8,-104,-70][i],sagAt=i=>i===6?-17:0;
  const moved=(row,x,y,z)=>{const r=row.slice();r[0]+=x;r[1]+=y;r[2]+=z;return r};
  // Twist a grasp about the bore, the way a suppressor is screwed home.
  const twisted=(row,a,y0=0)=>{
    const r=row.slice(),v=new V(row[0],row[1]-y0,row[2]).applyAxisAngle(zAxis,a);
    const t=new Q(row[3],row[4],row[5],row[6]).premultiply(new Q().setFromAxisAngle(zAxis,a));
    r[0]=v.x;r[1]=v.y+y0;r[3]=t.x;r[4]=t.y;r[5]=t.z;r[6]=t.w;return r;
  };
  const path=(...keys)=>{
    const p=route(...keys);
    p.forEach((k,i)=>{if([p[i-1],p[i+1]].some(b=>b&&b.row.every((v,j)=>Math.abs(v-k.row[j])<1e-9)))k.slope.fill(0)});
    return p;
  };
  const kit={way,work,moved,twisted,path,transfer,rest:i=>moved(way.guard,0,sagAt(i),foreAt(i)),fore:foreAt};
  const stance=new Float64Array(15);
  function follow(path,t){
    let i=0;while(i<path.length-2&&t>path[i+1].t)i++;
    const a=path[i],b=path[i+1],d=b.t-a.t,k=clamp((t-a.t)/d),k2=k*k,k3=k2*k;
    for(let j=0;j<15;j++)stance[j]=(2*k3-3*k2+1)*a.row[j]+(k3-2*k2+k)*d*a.slope[j]+
      (3*k2-2*k3)*b.row[j]+(k3-k2)*d*b.slope[j];
    q.set(stance[3],stance[4],stance[5],stance[6]).normalize();
    p.set(stance[0],stance[1],stance[2]).sub(c.copy(wristAt).applyQuaternion(q));
  }
  // A plain blend between two stances with a sideways arc, for moves that
  // may start from anywhere along another route.
  function blendRow(a,b,t,out){
    let dot=0;for(let j=3;j<7;j++)dot+=a[j]*b[j];
    for(let j=0;j<15;j++)stance[j]=mix(a[j]*(j>2&&j<7&&dot<0?-1:1),b[j],t);
    stance[0]+=out*4*t*(1-t);
    q.set(stance[3],stance[4],stance[5],stance[6]).normalize();
    p.set(stance[0],stance[1],stance[2]).sub(c.copy(wristAt).applyQuaternion(q));
  }
  const knob=new V(),overKnob=toward([-.74,.42,-.52],[-.34,.38,.86]),underKnob=toward([-.31,.82,-.46],[.035,.51,.86]),knobTurn=new Q(),knobGrasp=new V(-3,-21,86);
  // The thumb slides onto the lever while the index finger straightens.
  // The palm rolls around the backstrap with the other three fingers closed.
  const flick=['indexed','switch0','switch1','switch2','switch3','switch4','switch5','switch6','indexed'];
  function carbine(o){
    const {weapon,mag,grasp,seat,safe,primary}=o,loose=Math.max(o.loose,o.parting||0);
    const compact=primary===1||primary===5,fore=foreAt(primary)+(o.slide||0);
    const well=[0,11,-8,-8,-8,7,0,-8][primary],sag=sagAt(primary);
    let extend=0;
    const slapping=primary===5&&o.empty,back=slapping?2.8:2.385;
    if(o.lead){
      // On its way to the belt or the handle with nothing in it.
      // The hand takes no part in the flick, so it is turned back out of it.
      follow(o.lead.path,o.lead.t);extend=o.lead.bow;
      if(o.lead.turn){p.applyAxisAngle(zAxis,o.lead.turn);q.premultiply(tilt.setFromAxisAngle(zAxis,o.lead.turn))}
    }else if(o.feed>=0){
      const beat=clamp((o.feed-.15)/.65);
      if(o.feed<.15)blendRow(way.guard,feed[0].row,ease(0,.15,o.feed),-34);
      else if(o.feed<.8)follow(feed,beat);
      else blendRow(loose15,way.guard,ease(0,o.share,o.quit),-26);
      if(o.feed<.8)loose15.set(stance);
      const held=o.feed<.15?1-ease(0,.15,o.feed):o.feed<.8?0:ease(0,o.share,o.quit);
      p.z+=fore*held;p.y+=sag*held;
      extend=.6*(1-held);
    }else if(seat>=1.57&&seat<back){
      follow(slapping?slap:o.empty?emptied:topped,seat);
      extend=ease(1.57,1.75,seat)*(1-ease(2.22,2.385,seat));
      // Match the tap to the bottom of each magazine. Clear its lower
      // corner before bringing the base of the palm underneath it.
      const tap=ease(1.57,1.67,seat)*(1-ease(1.81,1.96,seat));
      p.y+=[0,-28,16,-22,-8,-14,0,45][primary]*tap;
      if(primary===3||primary===5)p.z-=(primary===3?29:24)*tap;
      p.z+=well*(1-ease(1.82,1.98,seat))+fore*ease(back-.245,back,seat);
    }else if(grasp>0){
      follow(transfer,grasp);
      extend=ease(0,.38,grasp)*(1-ease(.54,1,grasp));
      p.z+=(fore-well)*(1-ease(.02,.53,grasp));
      // The hand rides on the magazine, wherever the reload has taken it.
      if(loose){
        p.x-=20*loose;p.y+=9*loose;q.multiply(tilt.setFromAxisAngle(zAxis,loose*.5));
        for(let j=7;j<15;j++)stance[j]*=1-loose;
        stance[9]+=loose;stance[14]+=loose;
      }
      p.sub(seated).applyQuaternion(mag.quaternion).add(mag.position);q.premultiply(mag.quaternion);
    }else{
      p.copy(onGuard.p);q.copy(onGuard.q);p.z+=fore;p.y+=sag;
      for(let j=7;j<15;j++)stance[j]=way.guard[j];
    }
    // An inspection leads the hand along its own path. Broken off, it lets
    // go and joins whatever the hand has been asked to do since.
    const show=o.show,own=show?.w||0;
    if(own){
      under.copy(p);underTurn.copy(q);beneath.set(stance);
      follow(show.path,show.t);
      if(show.ride){p.sub(show.ride).applyQuaternion(mag.quaternion).add(mag.position);q.premultiply(mag.quaternion)}
      p.z+=show.slide||0;
      if(own<1){
        p.lerp(under,1-own);q.slerp(underTurn,1-own);
        for(let j=7;j<15;j++)stance[j]=mix(beneath[j],stance[j],own);
      }
      extend=Math.max(extend,own*(show.extend||0));
    }
    place(L,weapon,p,q);
    let j=7;
    for(const k in digits)digits[k]=stance[j++];
    for(const k in thumb)thumb[k]=stance[j++];
    // Close the fingers farther around the narrow stick magazine. Keep
    // the thumb indexed on the back edge of the magazine well.
    const pinch=compact?Math.max(0,digits.mag)*.38:0;
    L.glove.fingers(pinch?{...digits,mag:digits.mag-pinch,pMag:pinch}:digits,0,thumb,1,'thumb');
    // Contact shadow fades faster than the fingers uncurl.
    const near=Math.max(0,digits.guard),on=Math.max(0,digits.mag);
    shade(L,near*near,on*on,Math.max(0,1-near-on),0);
    if(o.select>0){
      const u=o.select;
      const f=u<1?(o.dial?8-2*u:2*u):2+4*o.dial;
      const i=Math.min(7,Math.floor(f)),t=f-i,a=flick[i],b=flick[i+1];
      p.lerpVectors(poses[a].p,poses[b].p,t);
      q.slerpQuaternions(poses[a].q,poses[b].q,t);
      place(R,weapon,p,q);
      R.glove.fingers({[a]:1-t,[b]:t});
    }else if(o.work?.take>0){
      // Come off the grip, close over the knob and turn with it. The wrist
      // rolls less than the handle does, so the knuckles never fold under.
      const {take,angle,slide}=o.work,lift=angle*.3;
      if(o.work.at)knob.copy(o.work.at).z+=slide;else knob.set(49,-24.4,7+slide).applyAxisAngle(zAxis,angle);
      q.setFromAxisAngle(zAxis,lift).multiply(knobTurn.copy(overKnob).slerp(underKnob,o.work.shown||0));
      p.copy(knobGrasp).applyQuaternion(q).add(knob);
      const arc=4*take*(1-take);
      p.lerpVectors(hold.p,c.copy(p),take);q.slerpQuaternions(hold.q,tilt.copy(q),take);
      p.x+=arc*30;p.y-=arc*6;p.z+=arc*22;
      place(R,weapon,p,q);
      R.glove.fingers({grip:1-take,mag:take*(.72-.5*arc),fist:take*.28,open:take*.5*arc},0,
        {clear:1-take,mag:take*.7,fist:take*.3});
    }else{
      place(R,weapon,hold.p,hold.q);
      const indexed=ease(.45,1,safe),clear=ease(0,.45,safe)-indexed;
      R.glove.fingers({grip:1},o.press,{trigger:1-clear-indexed,clear,indexed});
    }
    // The palm opens to the light as it leaves the grip.
    const away=o.work?.take||0;
    shade(R,0,0,away,1-away);
    // At the hip the elbow hangs out and down with the arm well short of
    // full reach. It leads out as the rifle rises or rolls, keeping the
    // wrist in line with the sling.
    const close=o.tuck||0;
    // Carry the shoulder in and up through the transfer. Give the elbow
    // less of the palm's twist so the fitted fingers stay on their route.
    const check=o.check,lift=check*(1-grasp);
    reach(L,{jolt:o.jolt*.6,sx:54*close+60*extend+56*check,sy:7*close-10*(o.sprint||0)+50*extend+39*lift,
      ease:1.1-.14*close-.32*extend+.113*check,out:.91-.22*close-.19*check,down:.66+.19*close+.028*check,
      reach:.975+.061*close+.11*extend+.071*lift,
      free:Math.max(loose,primary?extend:0,own),limit:loose?1.3:.92,...(own?show.arm:null),...o.left});
    reach(R,{jolt:o.jolt,out:.72+.2*away,down:.69+.5*away,sx:34*away,sy:-52*away,...o.right});
    if(primary===6){
      // The shell stays in the fingers until it has gone past the catch.
      const beat=(o.feed-.15)/.65;
      mag.visible=o.feed>=.15&&o.feed<.8&&beat<.67;
      if(mag.visible){
        tilt.copy(weapon.quaternion).invert();
        mag.quaternion.copy(tilt).multiply(L.q);
        mag.position.copy(inFingers).applyQuaternion(L.q).add(L.p).sub(weapon.position).applyQuaternion(tilt);
        mag.quaternion.multiply(alongBore);
        // Square to the tube at the lip, then the thumb sends it home.
        mag.quaternion.slerp(neutral.identity(),ease(.34,.5,beat));
        mag.position.y+=17*ease(.52,.6,beat);mag.position.z-=46*ease(.54,.67,beat);
      }
    }
  }
  // Each handgun pose was fitted to the frame, slide or magazine, with
  // the other hand in place. Both weapons use the same pair of sleeves.
  const sideHold=mirror(poses.pSupport),overSlide=mirror(poses.pRack);
  const onSpare=mirror(poses.pMag),onBase=mirror(poses.pSeat);
  const pistolWell=new V(0,-118,-15.8);
  onSpare.p.sub(pistolWell);onBase.p.sub(pistolWell);
  function sidearm(o){
    const {weapon,mag,rack,pinch,safe,press,grab,travel,open,slip,handOff,retry,jolt}=o;
    const indexed=ease(.44,1,safe),clear=ease(0,.44,safe)-indexed;
    const onTrigger=1-indexed-clear;
    // For a spin the palm lets go and leans out of the way of the grip.
    // Only the trigger finger stays, curled through the guard.
    const loose=o.loose||0;
    p.copy(poses.pGrip.p);p.x+=17*loose;p.z+=6*loose;
    place(R,weapon,p,poses.pGrip.q);
    R.glove.fingers({pGrip:1-loose,open:loose},0,{pTrigger:Math.max(onTrigger*(1-press),loose),pPress:onTrigger*press*(1-loose),pClear:clear*(1-loose),pIndex:indexed*(1-loose)});
    // The palm and thumb come out of shadow as the hands separate.
    const alone=Math.min(1,Math.max(grab,pinch,open,handOff));
    R.glove.mat.userData.shade.value.set(0,0,.32*alone,.68*alone);
    R.glove.mat.userData.grasp.value.set(0,0,0,1-alone);
    // The hand cups the baseplate for the last few centimetres. Its
    // fingers move down as the magazine disappears into the grip.
    const lift=ease(7,91,travel);
    mp.copy(onBase.p).lerp(onSpare.p,lift).applyQuaternion(mag.quaternion).add(mag.position);
    mq.copy(onBase.q).slerp(onSpare.q,lift).premultiply(mag.quaternion);
    if(retry)mp.lerp(c.set(-115,-453,181),retry);
    p.copy(sideHold.p).lerp(mp,grab);q.copy(sideHold.q).slerp(mq,grab);
    p.x-=34*open+94*handOff+10*slip;p.y-=16*open+127*handOff;p.z+=44*handOff;
    q.multiply(tilt.setFromAxisAngle(yAxis,-.21*open));
    if(pinch>0){
      // Clear the support thumb and the sights before closing over the slide.
      const arc=4*pinch*(1-pinch);
      p.lerp(overSlide.p,pinch);q.slerp(overSlide.q,pinch);
      p.x-=arc*57;p.y+=arc*42;p.z+=rack*46*pinch-arc*8;
    }
    // Work that has nothing to do with a magazine leads the wrist itself.
    const lead=o.lead,own=lead?lead.w:0;
    if(own>0){
      p.lerp(mp.copy(wristAt).applyQuaternion(lead.q).negate().add(lead.p),own);q.slerp(lead.q,own);
    }
    place(L,weapon,p,q);
    const free=clamp(open+handOff*.75),closed=1-free;
    const digits={pSupport:(1-pinch)*(1-grab)*closed,pRack:pinch*closed,
      pMag:grab*lift*closed,pSeat:grab*(1-lift)*closed,open:free};
    if(own>0){
      for(const k in digits)digits[k]*=1-own;
      for(const k in lead.digits)digits[k]=(digits[k]||0)+lead.digits[k]*own;
    }
    L.glove.fingers(digits);
    const base=grab*(1-lift)*closed,rest=1-own;
    L.glove.mat.userData.shade.value.set(0,0,(free+base)*rest+own,0);
    L.glove.mat.userData.grasp.value.set((1-pinch)*(1-grab)*closed*rest,grab*lift*closed*rest,pinch*closed*rest,0);
    reach(R,{out:.57,down:.78,reach:1.08,jolt,sy:-8});
    reach(L,{out:.61,down:.77,reach:1.06+.12*own,jolt:jolt*.54,sy:-7+34*own,free:Math.max(open,.8*own)});
  }
  // A blade is told by its edge, which looks the way the fingers do, and by
  // its point, out past the thumb.
  /*@@include(grasp.js)*/
  const edge=(e,point)=>toward(e,c.set(...point).cross(d.set(...e).normalize()).toArray());
  function knife(o){
    const from=(a,at,pivot,q)=>{a.p.copy(pivot).applyQuaternion(q).negate().add(at);a.q.copy(q)};
    from(R,o.p,wristPivot,o.q);from(L,o.left,wristAt,o.leftTurn);
    grasp.wear(R.glove,o.curl);grasp.wearThumb(R.glove,o.thumb);L.glove.fingers(o.guard);
    shade(R,0,0,1-o.grip,o.grip);shade(L,0,0,1,0);
    reach(R,{out:.62,down:.76,reach:1.05,jolt:o.jolt,sy:-10,free:.5,limit:.95});
    reach(L,{out:.66,down:.74,reach:1.02,jolt:o.jolt*.3,free:.6});
  }
  // The bow arm is nearly straight, and the other one follows the string.
  function archer(o){
    const from=(a,at,pivot,q)=>{a.p.copy(pivot).applyQuaternion(q).negate().add(at);a.q.copy(q)};
    from(L,o.left,wristAt,o.leftQ);from(R,o.right,wristPivot,o.rightQ);
    grasp.wear(L.glove,o.grip);grasp.wearThumb(L.glove,o.gripThumb);
    grasp.wear(R.glove,o.curl);grasp.wearThumb(R.glove,o.thumb);
    shade(L,0,0,.35,.65);shade(R,0,0,.6,.4);
    reach(L,{guard:o.guard,out:.8,down:.6,reach:1.12,jolt:o.jolt*.4,sx:40*o.up,sy:60*o.up,free:o.locked?0:.35,limit:1});
    reach(R,{out:.92,down:.4-.3*o.draw,reach:1.04,jolt:o.jolt,sy:20+60*o.draw,sx:20*o.draw,free:o.locked?0:Math.max(.25,o.free),limit:.9});
  }
  // Frozen copies let the load-time occlusion bake see the hands on the gun.
  function freeze(){
    watch.visible=false;
    const done=()=>{watch.visible=true};
    return [done,...[L.glove,R.glove].map(g=>{
      const src=g.mesh.geometry,n=src.attributes.position.count,geo=new T.BufferGeometry();
      const p=new Float32Array(n*3),v=new V();
      for(let i=0;i<n;i++){
        const o=new V();
        for(let k=0;k<4;k++){
          const w=src.attributes.skinWeight.getComponent(i,k);if(!w)continue;
          bone.fromArray(g.m,src.attributes.skinIndex.getComponent(i,k)*16);
          o.addScaledVector(v.fromBufferAttribute(src.attributes.position,i).applyMatrix4(bone),w);
        }
        o.toArray(p,i*3);
      }
      geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setIndex(src.index);geo.computeVertexNormals();
      geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));
      const m=new T.Mesh(geo,steel);g.mesh.add(m);
      return ()=>{g.mesh.remove(m);geo.dispose()};
    })];
  }
  /*@@include(fieldDressing.js)*/
  function projectWrist(pt){
    // The world and view model have independent fields of view. Match the
    // projecting rays so the hand stays on the same target in both.
    pt.applyMatrix4(camera.matrixWorldInverse).multiplyScalar(1000);
    pt.x*=camera.projectionMatrix.elements[0]/weaponCam.projectionMatrix.elements[0];
    pt.y*=camera.projectionMatrix.elements[5]/weaponCam.projectionMatrix.elements[5];
    return pt.applyQuaternion(weaponCam.quaternion).addScaledVector(weaponCam.position,1000);
  }
  /*@@include(restraints.js)*/
  const plant=mirror(poses.plant),lip=new V(),palm=new V(),plane=new Q(),palmTurn=new Q();
  const palmShadow=(()=>{
    const alpha=unpackCharacterBytes('@@asset(hands/plant-shadow.bin)');
    const pixels=new Uint8Array(alpha.length*4);
    for(let i=0;i<alpha.length;i++)pixels[i*4+3]=alpha[i];
    const map=new T.DataTexture(pixels,96,96);
    map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
    const shade=new T.Mesh(new T.PlaneGeometry(.24,.24),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
    }));
    shade.name='Palm contact';shade.visible=false;scene.add(shade);
    return shade;
  })();
  function braceLedge(m){
    const t=m.time/m.duration;
    const take=ease(.045,.29,t),lift=ease(.487,.839,t);
    const bear=take*(1-lift)*(1-ease(.56,1.37,Math.abs(wrap(player.yaw-m.yaw))));
    if(!bear)return;
    // The palm is fixed on the world surface while the lens, shoulder and
    // rifle move independently. The elbow flexes as the shoulders pass it.
    projectWrist(lip.copy(m.hand));
    plane.setFromAxisAngle(yAxis,m.yaw);
    plane.premultiply(palmTurn.copy(camera.quaternion).invert()).premultiply(weaponCam.quaternion);
    palmTurn.multiplyQuaternions(plane,plant.q);
    palm.copy(plant.p).applyQuaternion(plane).add(lip);
    const arc=4*bear*(1-bear);
    L.p.lerp(palm,bear);
    L.p.x-=arc*(135-41*lift);L.p.y+=arc*(77+26*lift);L.p.z+=56*arc;
    L.q.slerp(palmTurn,bear);
    const spread=ease(.015,.61,bear),press=ease(.68,1,bear);
    if(press){
      palmShadow.visible=true;palmShadow.material.opacity=press*.91;
      palmShadow.position.copy(m.hand);palmShadow.position.y+=.005;
      palmShadow.rotation.set(-Math.PI/2,m.yaw,0,'YXZ');
    }
    const rest=1-spread;
    L.glove.fingers({plant:press,open:spread-press,guard:player.weapon?0:rest,pSupport:player.weapon?rest:0});
    shade(L,rest,0,spread,0);
    reach(L,{out:.91,down:.71-.76*bear,sy:62*bear,reach:1.06+.16*bear,free:arc});
  }
  function liftRecorder({p,q,weight}){
    const arc=weight*(1-weight)*4;
    palm.copy(plant.p).applyQuaternion(q).add(p);
    palmTurn.multiplyQuaternions(q,plant.q);
    L.p.lerp(palm,weight);L.q.slerp(palmTurn,weight);
    L.p.y+=95*arc;L.p.x-=76*arc;
    const open=ease(.016,.61,weight),press=ease(.52,1,weight),rest=1-open;
    L.glove.fingers({plant:press,open:open-press,guard:player.weapon?0:rest,pSupport:player.weapon?rest:0});
    shade(L,rest,0,open,0);
    reach(L,{out:.88,down:.78,sy:-24*weight,reach:1+.18*weight,free:arc});
  }
  function assist(dt){
    palmShadow.visible=hook.visible=false;
    const recorder=mode===DEAD_DROP&&battle.drop.take();
    if(recorder)liftRecorder(recorder);
    else if(player.mantle?.hand&&downTime<0)braceLedge(player.mantle);
    else assistCaptive(dt);
  }
  return {clock,freeze,kit,carbine,sidearm,knife,archer,cuff:R.sleeve.root,grasp,edge,wrist:wristPivot,held:()=>R.q,treat,assist,aim:toward,wristAt};
}
