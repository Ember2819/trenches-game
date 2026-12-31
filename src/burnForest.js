// Ashline's standing timber, blowdown and the ridges beyond the fighting area.
// The two images are generated offline by tools/bake-burn-forest.py.
const burnBark=new THREE.Texture(),burnPines=new THREE.Texture();
const burnForestReady=Promise.all([
  decodeWebp('@@asset(burn-bark.webp)',true,burnBark),decodeWebp('@@asset(burn-pines.webp)',true,burnPines)
]).then(([bark,pines])=>{
  burnBark.image=bark;
  burnBark.colorSpace=THREE.SRGBColorSpace;
  burnBark.wrapS=burnBark.wrapT=THREE.RepeatWrapping;
  burnBark.needsUpdate=true;
  burnPines.image=pines;
  burnPines.format=THREE.RedFormat;
  burnPines.needsUpdate=true;
});

function createBurnForest(root,floor){
  const T=THREE,pi=Math.PI,tau=2*pi,{cos,sin}=Math;
  let seed=650023;
  function roll(){
    seed=Math.imul(seed,1664525)+1013904223|0;
    return (seed>>>0)/4294967296;
  }
  const rand=(a,b)=>a+(b-a)*roll(),clamp01=x=>Math.max(0,Math.min(1,x));
  const P=(x,y,z)=>new T.Vector3(x,y,z),step=(p,a,d,h)=>P(p.x+d*cos(a),p.y+h,p.z+d*sin(a));
  const wood=new T.MeshLambertMaterial({map:burnBark,bumpMap:burnBark,bumpScale:.004,vertexColors:true});
  // Fine splits interrupt the larger bark plates. At the waterline the
  // same wet clay as the ground sticks higher in the fissures.
  wood.onBeforeCompile=function(shader){
    this.userData.sunlight?.(shader);
    shader.uniforms.silt={value:floor.mudMaterial?.map};
    shader.vertexShader='varying vec3 barkAt;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbarkAt=position;');
    shader.fragmentShader='varying vec3 barkAt; uniform sampler2D silt;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 plates=texture2D(map,vMapUv).rgb;
        float grain=texture2D(map,vMapUv*vec2(3.23,1.86)).g;
        plates*=.66+1.46*grain;
        if(barkAt.y<.23){
          vec2 uv=vec2(.386*barkAt.x+.155*barkAt.z,.386*barkAt.z-.155*barkAt.x);
          vec3 mud=texture2D(silt,uv).rgg;
          float dry=smoothstep(.018,.22,barkAt.y+.34*grain);
          plates=mix(plates,mud*mud*vec3(.62,.53,.49),.68*(1.-dry));
        }
        diffuseColor.rgb*=plates;
      `);
  };
  const steel=new T.MeshLambertMaterial({vertexColors:true});
  const haze=new T.MeshBasicMaterial({vertexColors:true,alphaMap:burnPines,transparent:true,depthWrite:false});
  // Single-channel, filtered opacity lets the finest forks survive the lens
  // pass without hard, subpixel cutouts against the white sky.
  haze.onBeforeCompile=shader=>{
    // Mist hangs more densely at the foot of the far slope. Preserve
    // separation between the upper crowns as the ground disappears.
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`
      #include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth=mix(vFogDepth,48.,.18)-4.8*smoothstep(0.,19.,position.y);
      #endif
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',
      'diffuseColor.a *= texture2D(alphaMap,vAlphaMapUv).r;');
  };

  // Project each twig's 3D centre line into a soft-edged strip. Interpolating
  // its radius keeps the tip continuous even below a pixel at the horizon.
  const twig=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  twig.onBeforeCompile=shader=>{
    const vary='varying vec2 widthAt;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(position,1.);
      vec3 across=cross(mat3(modelViewMatrix)*normal,-mvPosition.xyz);
      float pixel=max(-mvPosition.z,.001)*.0029/projectionMatrix[1][1];
      widthAt=vec2(uv.x*(uv.y/pixel+.55),uv.y/pixel);
      mvPosition.xyz+=across*inversesqrt(max(dot(across,across),.0000001))*widthAt.x*pixel;
      gl_Position=projectionMatrix*mvPosition;
    `);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=clamp(min(2.*widthAt.y,widthAt.y+.5-abs(widthAt.x)),0.,1.);
      #include <opaque_fragment>
    `);
  };

  // Fixed cells share one vertex stream per material. Three culls their spheres
  // in the view pass and independently under the static shadow projection.
  const cells=new Map();
  function cell(key,material){
    if(!cells.has(key))cells.set(key,{material,data:[],index:[]});
    return cells.get(key);
  }
  const treesAt=(x,z)=>cell('Pines '+Math.floor(x/18)+' '+Math.floor(z/18),wood);
  function vertex(b,p,n,u,v,c,s=1){
    b.data.push(p.x,p.y,p.z,n.x,n.y,n.z,u,v,c[0]*s,c[1]*s,c[2]*s);
    return b.data.length/11-1;
  }
  function strip(b,i,j,count){
    for(let k=0;k<count;k++,i++,j++)b.index.push(i,i+1,j,i+1,j+1,j);
  }
  function finish(){
    for(const [name,{material,data,index}] of cells){
      const geo=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(data),11);
      geo.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0));
      geo.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3));
      geo.setAttribute('uv',new T.InterleavedBufferAttribute(buffer,2,6));
      geo.setAttribute('color',new T.InterleavedBufferAttribute(buffer,3,8));
      // Distant ground shares the mud shader but is beyond all oil lamps.
      if(material===floor.mudMaterial)geo.setAttribute('oil',new T.BufferAttribute(new Uint8Array(3*buffer.count),3,true));
      geo.setIndex(index);
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);
      mesh.name=name;
      mesh.matrixAutoUpdate=false;
      if(material===haze||material===twig)mesh.renderOrder=material===haze?-4:-3;
      else{
        mesh.castShadow=material===wood;
        mesh.receiveShadow=material!==steel;
        if(material===floor.mudMaterial||material===wood)mesh.userData.ashline=true;
      }
      root.add(mesh);
    }
    cells.clear();
  }

  // Bark-covered tapers for the strong limbs, broken stubs and exposed roots.
  function rod(b,p,q,r,R,c,s=1,n=3){
    const axis=q.clone().sub(p),length=axis.length();
    axis.normalize();
    const across=Math.abs(axis.y)>.995?P(1,0,0):P(axis.z,0,-axis.x).normalize();
    const up=P().crossVectors(axis,across),start=b.data.length/11;
    const u=p.x*.63,v=p.y*.7+p.z*.3;
    for(let j=0;j<n;j++){
      const a=tau*j/n,normal=across.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a));
      vertex(b,p.clone().addScaledVector(normal,r),normal,u+r*j,v,c,.78*s);
      if(R)vertex(b,q.clone().addScaledVector(normal,R),normal,u+R*j,v+length*.5,c,s);
    }
    if(!R)vertex(b,q,axis,u,v+length*.5,c,s);
    for(let j=0;j<n;j++){
      if(!R)b.index.push(start+j,start+(j+1)%n,start+n);
      else{
        const i=start+j*2,k=start+(j+1)%n*2;
        b.index.push(i,k,i+1,k,k+1,i+1);
      }
    }
  }

  const ash=[.29,.28,.28],coal=[.128,.121,.118],silver=[.43,.41,.38],heart=[1.53,1.05,.58];
  // A twig has one pair of vertices per joint. Use the centred tangent at
  // each joint so adjacent sections stay joined when viewed against the sky.
  function sprig(points,radii,c){
    // Eight rectangular cells keep a long twig from drawing a whole
    // quadrant of the forest behind the camera.
    const p=points[0],row=Math.max(-2,Math.min(1,Math.floor(p.z/18)));
    const b=cell('Twigs '+(p.x<0?0:1)+' '+row,twig);
    for(let j=0;j<points.length;j++){
      const tangent=P().subVectors(points[j+1]||points[j],points[j-1]||p).normalize();
      const i=vertex(b,points[j],tangent,-1,radii[j],c,.126);
      vertex(b,points[j],tangent,1,radii[j],c,.126);
      if(j)strip(b,i-2,i,1);
    }
  }
  const wisp=(p,q,r,R,c)=>sprig([p,q],[r,R],c);

  // A short solid knot comes through the bark. The finer wood flexes down
  // under its weight, with just a few surviving shoots turning back up.
  function limb(b,p,angle,r,length,rise,c,close){
    if(length<.41){
      const end=step(p,angle,length,rise*length);
      if(close&&p.y<3.8){
        rod(b,p,end,r*1.25,r*.46,c,.94,5);
        rod(b,end,step(end,angle,.24*r,r*.16),r*.47,0,heart,.56,5);
      }else rod(b,p,end,r,0,c);
      return;
    }
    const sweep=rand(-.46,.46),sag=rand(.09,.78),curl=rand(-.26,.46);
    const end=step(p,angle,length*.24,rise*length*.24);
    const fork=step(end,angle+sweep*.38,length*.26,length*.26*(rise-sag*.6));
    const turn=step(fork,angle+sweep,length*.29,length*.29*(rise-sag));
    const tip=step(turn,angle+sweep+rand(-.23,.23),length*.21,length*.21*(rise-sag+curl));
    if(!close){
      sprig([p,fork,tip],[r,.47*r,0],c);
      return;
    }
    if(p.y<5){
      rod(b,p,end,r*1.3,.66*r,c,.81,4);
      sprig([end,fork,turn,tip],[.72*r,.47*r,.24*r,0],c);
    }else sprig([p,end,fork,turn,tip],[r,.72*r,.47*r,.24*r,0],c);
    const count=roll()<.3?1:3;
    for(let k=0;k<count;k++){
      const a=angle+(k===1?-1:1)*rand(.38,1.26);
      const d=length*rand(.09,.31),slope=rise-sag+rand(-.83,.61);
      const start=k===2?turn:k===1?end.clone().lerp(fork,roll()):fork;
      const bend=step(start,a,d*.52,d*.52*slope);
      const q=step(bend,a+rand(-.39,.39),d*.48,d*.48*(slope+rand(-.46,.51)));
      sprig([start,bend,q],[r*.23,r*.115,0],c);
      if(k===0)wisp(bend,step(bend,a-.84,d*.37,d*(slope-.44)*.31),r*.09,0,c);
    }
    // The low surviving fans have a few finer, dangling secondary tips.
    // Keep them in clusters along a broken branch.
    if(p.y>2.8&&p.y<5&&count>1){
      const state=seed;
      for(let j=0;j<4;j++){
        const at=turn.clone().lerp(j<2?fork:tip,roll());
        const a=angle+rand(-.93,.93),d=length*rand(.067,.19);
        const joint=step(at,a,d,-.24*d);
        const tiplet=step(joint,a+rand(-.45,.45),d*.34,d*rand(-.96,.22));
        sprig([at,joint,tiplet],[.21*r,.11*r,0],coal);
      }
      seed=state;
    }
  }

  // The twelve sides of the bole continue into four unequal buttresses.
  // Each pair of high ridges narrows into a bent, half-buried root. Shared
  // valleys end below the mud before the four strands go their own way.
  function buttresses(b,first,x,z,r,a,c,s,u,v,grain){
    const base=P(x,0,z),mud=[.155,.125,.105];
    for(let j=0;j<4;j++){
      const angle=a+tau*(j+.5)/4;
      const out=P(sin(angle),0,cos(angle)),side=P(out.z,0,-out.x);
      const reach=rand(1.19,3.3),bend=rand(-.96,.96),lift=rand(.51,1.04);
      const width=rand(.66,1.04);
      let last=first+j*3,point;
      for(let k=0;k<4;k++){
        const start=b.data.length/11,t=k/3;
        const d=r*(1.38+reach*t),turn=bend*t*t+.15*sin(pi*t+2*j);
        const center=base.clone().addScaledVector(out,d).addScaledVector(side,turn*r);
        const crest=r*lift*[.78,.31,.17,-.39][k];
        for(let i=0;i<4;i++){
          const edge=i===0||i===3,f=i<2?-1:1;
          const p=center.clone().addScaledVector(side,r*width*f*(edge?.55:.17)*(1-.73*t));
          if(!k&&edge){
            const theta=a+tau*(j*3+i)/12;
            p.set(x+1.27*r*sin(theta),0,z+1.27*r*cos(theta));
          }
          p.y+=edge?-.105:crest*rand(.68,1.26);
          p.addScaledVector(out,edge?0:rand(-.14,.14)*r);
          const n=out.clone().multiplyScalar(.63-.56*t).addScaledVector(side,f*(edge?1:.4));
          n.y=edge?.22:.74+t;n.normalize();
          const shade=edge?.19:(.52-.2*t+rand(-.1,.19))*s;
          const tint=edge||k===3?mud:c;
          vertex(b,p,n,u+(j*3+i)/12,v+grain*(p.y-d+r),tint,shade);
        }
        strip(b,start,last,3);
        last=start;
        if(k===1)point=center.setY(crest*.43);
      }
      if(reach>1.78){
        const dir=pi/2-angle+(j%2?1:-1)*rand(.52,1.27);
        const lift=rand(.018,.055);
        const curl=rand(-.7,.7),len=r*rand(.61,1.46);
        const mid=step(point,dir,.72*r,0).setY(lift);
        const tail=step(mid,dir+curl*.57,len*.52,0).setY(lift*.69);
        const end=step(tail,dir+curl,len*.65,-.078);
        rod(b,point,mid,r*.146,r*.097,c,.54,4);
        rod(b,mid,tail,r*.102,r*.058,c,.47,4);
        rod(b,tail,end,r*.063,0,mud,.68,4);
      }
    }
  }

  // Split the bark along the grain. Interpolate on the two actual
  // triangles, so the wound clings to the bole at grazing angles.
  function scar(b,lower,upper,r,a){
    const i=roll()*12|0;
    const point=k=>P().fromArray(b.data,11*(k+i));
    const l=point(lower),m=point(lower+1),p=point(upper),q=point(upper+1);
    const angle=a+tau*(i+.5)/12,normal=P(sin(angle),0,cos(angle));
    const dark=roll()<.56,length=rand(.33,.82),t0=rand(.025,.95-length);
    const width=rand(.087,.32),u=roll(),v=roll();
    const middle=rand(.34,.66);
    let prev;
    for(const t of [0,.22,.55,.77,1]){
      const y=t0+t*length,first=b.data.length/11;
      const w=width*(.07+.93*sin(pi*t)),s=middle+rand(-.079,.079);
      for(let j=0;j<3;j++){
        const f=clamp01(s+w*(j-1)*rand(.61,1.08));
        const at=f+y<1?l.clone().multiplyScalar(1-f-y).addScaledVector(m,f).addScaledVector(p,y)
          :q.clone().multiplyScalar(f+y-1).addScaledVector(m,1-y).addScaledVector(p,1-f);
        const curl=j===2?w*r*rand(.23,.61):.001;
        at.addScaledVector(normal,.002+curl);
        const fresh=j===1&&!dark;
        vertex(b,at,normal,u+.13*f,v+.24*y,fresh?heart:coal,fresh?.82:j===1?.15:.74);
      }
      if(t)strip(b,prev,first,2);
      prev=first;
    }
  }

  function pine(x,y,z,r,h,inside){
    const b=treesAt(x,z),close=inside||Math.max(Math.abs(x),Math.abs(z))<25;
    const broken=h<10||h<17&&roll()<.43,n=inside?12:close?9:7;
    const tone=roll(),c=tone<.24?coal:tone<.74?ash:silver,s=rand(.77,1.21);
    const dir=roll()*tau,lean=rand(-.102,.102),bend=rand(-.116,.116);
    const a=roll()*tau,u=roll(),v=roll(),grain=rand(.34,.52);
    const ribs=Array.from({length:n},()=>rand(.933,1.065));
    const trunk=t=>{
      // Keep the collision cylinder true at actor height, even on leaning snags.
      const d=Math.max(0,t*h-1.74),curve=d*(1-t)*bend;
      return P(x+cos(dir)*lean*d-sin(dir)*curve,y+t*h,z+sin(dir)*lean*d+cos(dir)*curve);
    };
    const taper=t=>r*(1-(broken?.19:.977)*Math.max(0,t)**1.54);
    // Only the broad walls at ground level are banks. A tree on the
    // parapet keeps a continuous stem down to the movement plane.
    let bed=0;
    if(inside)for(const wall of floor.walls){
      if(!wall.y&&wall.w>1&&wall.d>1&&Math.abs(x-wall.x)<wall.w*.5&&Math.abs(z-wall.z)<wall.d*.5)
        bed=Math.max(bed,wall.h-.057);
    }
    const collar=bed+Math.min(r*1.78,.46),rings=[];
    if(!inside||bed)rings.push([-.51,inside?1:1.5,.22]);
    // The fill buries the long roots. Expose only the fluted collar above
    // the bank, or the thinner soil at the crest can leave roots in midair.
    if(bed)rings.push([bed-.31,1.11,.36]);
    rings.push([collar,1.061,.69]);
    if(h>2.1&&collar<1.25)rings.push([1.65,1,1]);
    if(h>4&&h*.5>collar+.46)rings.push([h*.5,1,1.11]);
    if(h>8)rings.push([h*.75,1,1.19]);
    const lip=broken?Math.max(rings.at(-1)[0]+.04,h-r*1.62):h;
    if(broken)rings.push([lip,1,1.03]);
    rings.push([h,1,broken?.72:1.21]);
    const shards=[];
    let last=-1,foot,shoulder;
    for(const [alt,w,value] of rings){
      const t=alt/h,center=trunk(t),first=b.data.length/11;
      if(alt===collar)foot=first;
      if(alt===1.65)shoulder=first;
      const divisions=alt===h&&broken&&inside?(h<4.5?3:2):1;
      const count=n*divisions;
      for(let i=0;i<count;i++){
        const angle=a+tau*i/count,normal=P(sin(angle),alt===collar?.22:.035,cos(angle)).normalize();
        const flare=inside&&alt>0&&alt<=collar?(i%3?1.09:.94):1;
        const radius=taper(t)*w*flare*ribs[Math.floor(i/divisions)]*rand(.98,1.02);
        const p=center.clone().addScaledVector(normal,radius);
        p.y=center.y;
        if(alt===h&&broken){
          // One side tore free first. The other came away in long grain.
          const split=.5+.5*sin(angle-dir);
          const splinter=i%2?rand(-.17,.35):0;
          const tear=split*.87+.14*sin(4*angle+dir)+rand(-.17,.17)+splinter-.48;
          p.y+=(h-lip)*tear;
          shards.push(p);
        }
        const shade=s*value*rand(.79,1.17)*(flare<1?.63:1);
        const bare=divisions>1&&i%2===0&&roll()<.47;
        vertex(b,p,normal,u+i/count,v+(p.y-y)*grain,bare?heart:c,bare?.45:shade);
      }
      // Duplicate the UV seam down to the exact torn rim.
      const k=first*11;
      b.data.push(...b.data.slice(k,k+6),u+1,...b.data.slice(k+7,k+11));
      if(divisions>1){
        for(let i=0;i<n;i++){
          const k=first+i*divisions;
          b.index.push(last+i,last+i+1,k);
          for(let j=0;j<divisions;j++)b.index.push(last+i+1,k+j+1,k+j);
        }
      }else if(last!==-1)strip(b,last,first,n);
      last=first;
    }
    if(inside&&!bed)buttresses(b,foot,x,z,r,a,c,s,u,v,grain);
    if(inside&&shoulder!==undefined){
      const state=seed;
      scar(b,foot,shoulder,r,a);
      scar(b,foot,shoulder,r,a);
      seed=state;
    }
    if(broken){
      // The exposed outer sapwood wraps over the break into a charred
      // hollow. Stretch the bark sample along the torn fibres.
      const core=trunk(1);core.y-=.74*(h-lip);
      const center=vertex(b,core,P(0,1,0),u,v,coal,.48);
      const first=center+1,count=shards.length;
      for(let j=0;j<count;j++){
        const tip=shards[j],normal=core.clone().sub(tip);
        normal.y=r*.39;normal.normalize();
        const base=tip.clone().lerp(core,rand(.19,.41));
        base.y=core.y+r*rand(-.05,.27);
        const light=rand(.25,.62);
        vertex(b,tip,normal,u+j*.031,v+grain*(tip.y-core.y)*.35,heart,light);
        vertex(b,base,normal,u+j*.031,v,heart,.25*light);
      }
      for(let j=0;j<count;j++){
        const l=first+j*2,k=first+((j+1)%count)*2;
        b.index.push(l,k,l+1,k,k+1,l+1,center,l+1,k+1);
      }
      const fibres=inside&&h<4.5?21:close?7:2;
      for(let i=0;i<fibres;i++){
        const j=roll()*count|0;
        const edge=shards[j].clone().lerp(shards[(j+1)%count],roll());
        const p=edge.clone().lerp(core,rand(.08,.57));
        p.y=core.y-.11*r;
        const tip=step(p,dir+rand(-.73,.73),r*rand(-.19,.25),r*rand(.22,1.13)+(edge.y-core.y)*.84);
        rod(b,p,tip,r*rand(.048,.163),0,i%3?heart:c,rand(.38,.94));
      }
    }
    // Follow the chords between bark rings. On a strongly bowed stem the
    // analytic curve can stand clear of the mesh by several centimetres.
    function branchRoot(alt,angle){
      let i=1;
      while(rings[i][0]<alt)i++;
      const lo=rings[i-1][0]/h,hi=rings[i][0]/h,t=(alt/h-lo)/(hi-lo);
      const radius=taper(lo)*(1-t)+taper(hi)*t;
      return step(trunk(lo).lerp(trunk(hi),t),angle,radius*.64,0);
    }
    // Ragged lower whorls have a few surviving offshoots even on snags.
    if(inside&&h>4.7){
      const state=seed;
      for(let k=0;k<2;k++){
        const alt=rand(Math.max(2.78,bed+1.05),Math.min(h-.43,4.52));
        const bearing=a+2.61*k;
        const p=branchRoot(alt,bearing);
        limb(b,p,bearing,rand(.023,.041),rand(.57,1.26),rand(-.11,.34),c,true);
      }
      seed=state;
    }
    // Blasted trees retain only stubs. A few intact ones carry irregular
    // whorls high on one side, with clear space below eye level.
    const branchBase=rand(.18,.51),full=roll()>.21;
    const sweep=rand(.61,1.21);
    let angle=dir;
    for(let alt=bed+rand(1.12,2.32);alt<h-.39;alt+=rand(.39,.97)){
      const t=alt/h,live=alt>2.64&&t>branchBase&&full&&(!broken||roll()<.41);
      const count=live&&close&&roll()<.66?2:1;
      for(let j=0;j<count;j++){
        angle+=rand(1.73,3.47);
        const width=taper(t),reach=sweep*(.86+.23*cos(angle-dir));
        const length=width*.4+(live?rand(.64,2.11)*reach*Math.min(1,3*(1-t)+.14):rand(.054,alt>2.2?.27:.13));
        const start=branchRoot(alt,angle);
        const radius=Math.min(width*.4,rand(.017,.052));
        limb(b,start,angle,radius,length,rand(-.24,.46)+t*.31,c,close);
      }
    }
  }

  // Local seeds let us change the amount of detail in one tree without
  // moving the next tree or changing its burn pattern.
  function grow(x,y,z,r,h,inside){
    const state=seed;
    seed=Math.imul(Math.round(x*100),15771)^Math.imul(Math.round(z*100),134061);
    pine(x,y,z,r,h,inside);
    seed=state;
  }
  for(const [x,z,r,h] of floor.trees)grow(x,0,z,r,h??rand(6,20),true);
  seed=380821;
  /*@@include(burnRidges.js)*/
  finish();
  return {lighting(night){
    haze.color.setHex(night?0x636d84:0xffffff);
    twig.color.copy(haze.color);
  },twig,elevation};
}
