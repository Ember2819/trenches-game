// Static steelwork shares a handful of indexed batches. Keep the near and
// far faces in the same buffer that buildCover uses for sight and penetration.
function createCoast(deck,shore,skiffs,sea,run,stations,gap){
  const T=THREE,V=T.Vector3,root=new T.Group(),ship=new T.Group(),beach=new T.Group();
  root.userData.locationRoot=true;
  root.name='Cape Sira';beach.name='Shore';ship.name='Sunbird';scene.add(root);root.add(ship,beach);
  const {sin,cos,PI}=Math,tau=PI*2;
  let seed=37911;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
  const steel=0x4d595e,black=0x202728,rust=0x873d20,cream=0xe5e3d4,red=0xb53722;
  const yellow=0xf9b238,grey=0x9da9a8,green=0x385a56,navy=0x29425a;
  const sides=[-1,1],up=[0,1,0];
  const materials={},batches=new Map(),colors=new Map();
  const paint=(w,h,fn,repeat=true)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    fn(c.getContext('2d'),w,h);
    const t=new T.CanvasTexture(c);
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
    return t;
  };
  const clock={value:0},search={value:new V()},night={value:0};
  // Welds and rolled corrugations use the same undercoat. Salt and
  // exposed metal are sampled in world space so streaks cross the seams.
  function plate(width,paintPanel){
    return paint(width,512,(c,w,h)=>{
      c.fillStyle='#d3d4d2';c.fillRect(0,0,w,h);
      paintPanel(c,w,h);
      for(let n=0;n<160;n++){
        const x=rnd()*w,y=rnd()*h,l=rand(4,120),k=rand(.4,3.5);
        const g=c.createLinearGradient(x,y,x,y+l);
        g.addColorStop(0,'#421f0f72');g.addColorStop(1,'#77240f00');
        c.globalAlpha=.43;c.fillStyle=g;c.fillRect(x,y,k,l);c.globalAlpha=1;
        if(n%3)continue;
        c.fillStyle='#371904a0';c.fillRect(x-1,y,k*2,1.3);
        c.fillStyle='#fff9';c.fillRect(x,y-1,k*2,.8);
      }
      for(let n=0;n<4000;n++){
        c.fillStyle=n%2?'#ffffff54':'#0b10134d';
        c.fillRect(rnd()*w,rnd()*h,rand(.5,6),rand(.25,1.1));
      }
    });
  }
  const plating=plate(512,(c,w,h)=>{
    for(let j=0;j<2;j++){
      c.save();c.translate(w/2,h/2);c.rotate(j*PI/2);c.translate(-w/2,-h/2);
      for(const [a,b,col] of [[0,12,'#14171822'],[0,3,'#151d1a88'],[2,1,'#fff9'],[510,2,'#09070033']]){
        c.fillStyle=col;c.fillRect(a,0,b,h);
      }
      for(let i=9;i<512;i+=37){
        c.fillStyle='#3c271eac';c.fillRect(6,i,3,4);c.fillStyle='#fff9';c.fillRect(7,i+2,2,1);
      }
      c.restore();
    }
  });
  const ribs=plate(512,(c,w,h)=>{
    for(let j=0;j<8;j++){
      const g=c.createLinearGradient(j*64,0,j*64+64,0);
      for(const [k,col] of [[0,'#0000'],[.24,'#0000'],[.26,'#160a05a0'],[.37,'#0009'],[.38,'#10101042'],
        [.74,'#0003'],[.76,'#fff6'],[.87,'#fff9'],[.88,'#0001'],[1,'#0000']])g.addColorStop(k,col);
      c.fillStyle=g;c.fillRect(64*j,0,64,h);
    }
    for(const y of [0,493]){
      c.fillStyle='#1a100c6b';c.fillRect(0,y,w,19);c.fillStyle='#161614a1';c.fillRect(0,y+5,w,5);
      c.fillStyle='#fff8';c.fillRect(0,y+11,w,3);
    }
  });
  const decals=[
    ['SUNBIRD','MONROVIA'],['OCEANIC','L I N E S'],['DARYA','C A R G O'],['TRANSIT','FREIGHT'],
    ['01','ACCOMMODATION'],['MESS','ROOM   04'],['SICK BAY','ROOM   05'],['ENGINE','CONTROL   07'],
    ['EXIT','MAIN DECK'],['FIRE','HOSE'],['CAUTION','KEEP CLEAR'],['BAY  02','MAX  25 T'],
    ['BAY  01','MAX  25 T'],['84  216 3','22G1    /    26 480 KG'],['NO SMOKING','SAFETY FIRST'],['BUNKS','ROOM   06']
  ];
  for(let i=0;i<16;i++){
    const prefix=['AXSU','JLNU','CBTU','MEDU'][i&3];
    decals.push([prefix+' '+(106840+i*44087),'22G1    /    '+(28000+(i%7)*420)+' KG']);
  }
  /*@@include(shipPaint.js)*/
  function lit(key,texture,coastal=false){
    const m=materials[key]=new T.MeshLambertMaterial({map:texture,vertexColors:true});
    m.onBeforeCompile=shader=>{
      coast.sunlight(shader);
      // Distance fog must agree with batch rejection at the sides of a
      // wide lens as well as its centre. Three's stock fog uses eye Z.
      shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`
        #include <fog_vertex>
        #ifdef USE_FOG
          vFogDepth=length(mvPosition.xyz);
        #endif
      `);
      if(coastal){
        shader.uniforms.terrain={value:scenery.terrain};
        shader.fragmentShader='uniform sampler2D terrain;\n'+shader.fragmentShader.replace('#include <map_fragment>',key==='rock'?`
          vec2 uv=vec2(coastAt.z+coastAt.x*.46,coastAt.y-.28*coastAt.x+.044*coastAt.z);
          float shelf=texture2D(terrain,uv*vec2(.058,-.065)).r;
          float stone=texture2D(terrain,uv*vec2(.157,-.219)+.074*shelf).r;
          float seam=texture2D(terrain,uv*vec2(.44,-.77)).r;
          float grit=texture2D(terrain,uv*.525+vec2(.119,-.19)*coastAt.x).b;
          float band=smoothstep(.24,.69,stone);
          diffuseColor.rgb*=mix(vec3(.75,.77,.82),vec3(1.19,1.05,.89),band)
            *clamp(.611+1.53*(stone-.51)+1.16*(grit-.51)+.88*(shelf-.51)+1.09*(seam-.51),.115,1.66);
        `:`
          vec3 sand=texture2D(terrain,coastAt.xz*.178).rgb;
          vec3 gravel=texture2D(terrain,coastAt.xz*.51).rgb;
          float tide=coastAt.y-(${sea})+.068*(gravel.g-.5)+.084*(sand.b-.5);
          float dry=smoothstep(.054,.241,tide);
          float shell=clamp((sand.g-.56)*2.2+.21*dry,0.,.66);
          float light=.393+.64*(sand.g-.51)+mix(.63*(gravel.g-.51),1.32*(gravel.b-.51),shell);
          diffuseColor.rgb*=mix(vec3(.56,.65,.71),vec3(1.03,1.,.92),dry)*clamp(light,.13,1.23);
        `);
        if(key==='sand'){
          // A dark damp band and a thin sky reflection linger after a
          // wave retreats. The water itself writes depth over this skin.
          shader.uniforms.ripple={value:normalMap};shader.uniforms.t=clock;
          shader.fragmentShader=`uniform sampler2D ripple;\n${waveShape}\n${breakers}\n`+
          shader.fragmentShader.replace('#include <opaque_fragment>',`
            float grazing=1.-clamp(normalize(cameraPosition-coastAt).y,0.,1.);
            vec3 sky=mix(vec3(.41,.53,.62),vec3(.041,.058,.091),coastNight);
            float film=1.-smoothstep(.016,.146,tide);
            outgoingLight=mix(outgoingLight,sky,film*grazing*grazing*(.17+.43*gravel.g));
            if(tide<.23){
              float depth=swell(coastAt.xz).x+(${sea})-coastAt.y;
              outgoingLight=shallow(outgoingLight,ripple,coastAt.xz,depth,t,coastNight);
            }
            #include <opaque_fragment>
          `);
        }
      }else if(key==='sign'){
        // Slots 40–41 wrap around the freight cases. Their lettering
        // shares a sheet with the boat numbers and safety labels.
        shader.uniforms.fiberMap={value:scenery.finish};
        shader.fragmentShader='uniform sampler2D fiberMap;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          if(vMapUv.y<.16667&&vMapUv.x<.25){
            vec2 p=vec2(coastAt.x+coastAt.z,-coastAt.y);
            vec3 grain=texture2D(fiberMap,p*vec2(.397,.496)).rgb;
            diffuseColor.rgb*=clamp(.88+1.3*(grain.r-.5)+.69*(grain.b-.5),.27,1.51);
          }
        `);
      }else{
        shader.uniforms.salt={value:scenery.wear};
        // Salt streaks move with the skiff when it rolls or turns.
        shader.vertexShader='varying vec2 brine;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          brine=vec2(position.z+position.x,position.y+.44*position.z-.18*position.x);
        `);
        shader.fragmentShader='varying vec2 brine; uniform sampler2D salt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec3 chips=texture2D(salt,brine*vec2(.279,.235)).rgb;
          float scale=.54+smoothstep(.4,2.7,coastAt.y)*.13;
          #ifndef USE_MAP
            diffuseColor.rgb*=clamp(.64+1.12*(chips.g-.58),.22,.85);
          #endif
          float rust=smoothstep(.53,.89,chips.b+.45*(chips.r-.52))*scale;
          diffuseColor.rgb*=clamp(1.+(chips.r-.5)*.92+(chips.g-.58)*.52,.35,1.38);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.167,.048,.012),rust);
        `);
      }
      if(!coastal){
        shader.uniforms.deckShade={value:shadePlate};
        shader.fragmentShader='uniform sampler2D deckShade;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          vec2 p=coastAt.xz;
          float glow=0.;
          if(coastAt.y>=-.02&&coastAt.y<.45+3.55*coastNight&&abs(p.x)<9.9&&abs(p.y)<28.2){
            vec2 k=texture2D(deckShade,p/vec2(20.,60.)+.5).rg;
            diffuseColor.rgb*=mix(k.x,1.,smoothstep(.001,.45,coastAt.y));
            glow=k.y*coastNight*(1.-smoothstep(3.15,3.92,coastAt.y));
          }
        `);
      }
      shader.uniforms.search=search;shader.uniforms.coastNight=night;
      shader.vertexShader='varying vec3 coastAt;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        coastAt=(modelMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader='varying vec3 coastAt; uniform vec3 search; uniform float coastNight;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        ${coastal?`
          vec2 q=(coastAt.xz-search.xz+vec2(20.,6.))/vec2(16.,13.);
          irradiance+=vec3(1.2,1.22,1.1)*coastNight*(1.-smoothstep(.12,1.3,dot(q,q)));
        `:`
          irradiance+=vec3(1.41,.81,.36)*glow*(.37+.17*coastAt.y);
          if(coastAt.z< -9.03 && abs(coastAt.x)<7.46 && coastAt.z> -26.46 && coastAt.y<3.08){
            vec2 p=coastAt.xz;
            vec2 q=vec2(p.x-4.75*clamp(floor(p.x/4.75+.5),-1.,1.),mod(p.y+13.,4.7)-2.35);
            float pool=1./(1.+.77*dot(q,q)+.43*pow(max(0.,2.9-coastAt.y),2.));
            vec3 tube=abs(p.x)<2.1&&p.y< -12.&&p.y> -19.3 ? vec3(1.75,.4,.17):vec3(.85,1.22,1.12);
            irradiance=mix(vec3(.15,.19,.2),vec3(.032,.04,.052),coastNight)+tube*pool*1.7;
          }
        `}
        #include <lights_fragment_end>
      `);
    };
    m.customProgramCacheKey=()=>coastal?key:key==='sign'?'labels':'plated';
  }
  lit('steel',plating);lit('ribs',ribs);lit('sign',signs);lit('plain',null);
  lit('sand',null,true);lit('rock',null,true);
  materials.bulb=new T.MeshBasicMaterial({vertexColors:true});
  const vec=new V(),cross=new V();
  function batch(mat,name){
    const key=mat+' '+name;
    if(!batches.has(key))batches.set(key,{mat,name,p:[],n:[],uv:[],c:[],index:[]});
    return batches.get(key);
  }
  function finish(parent,cast=true){
    for(const {mat,name,p,n,uv,c,index} of batches.values()){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      // Long coastline UVs need full precision. Colours and normals can
      // share the same smaller format as the city walls.
      const Shade=typeof Float16Array==='undefined'?Float32Array:Float16Array;
      const shade=new Shade(n.length*2);
      for(let j=0,k=0;j<n.length;j+=3){
        shade[k++]=c[j];shade[k++]=c[j+1];shade[k++]=c[j+2];
        shade[k++]=n[j];shade[k++]=n[j+1];shade[k++]=n[j+2];
      }
      const data=new T.InterleavedBuffer(shade,6);
      g.setAttribute('color',new T.InterleavedBufferAttribute(data,3,0));
      g.setAttribute('normal',new T.InterleavedBufferAttribute(data,3,3));
      g.setIndex(index);g.computeBoundingSphere();
      const m=new T.Mesh(g,materials[mat]);
      m.name=name+' '+mat;m.castShadow=cast&&name!=='glow';m.receiveShadow=mat!=='bulb';
      m.matrixAutoUpdate=false;parent.add(m);
    }
    batches.clear();
  }
  function quad(a,b,c,d,color,mat='plain',kind='solid',u=1,v=1,ou=0,ov=0,shade=null,curve=null){
    const buf=batch(mat,kind),start=buf.p.length/3;
    if(!colors.has(color))colors.set(color,new T.Color(color));
    const rgb=colors.get(color);
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    cross.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    vec.cross(cross).normalize();
    let i=0;
    for(const p of [a,b,c,d]){
      const k=shade?shade[i]:1;
      const normal=curve?curve[i]:vec;
      buf.p.push(...p);buf.n.push(normal.x,normal.y,normal.z);
      buf.c.push(rgb.r*k,rgb.g*k,rgb.b*k);
      buf.uv.push(ou+((i===1||i===2)?u:0),ov+(i>=2?v:0));i++;
    }
    buf.index.push(start,start+1,start+2);
    if(c!==d)buf.index.push(start+2,start+3,start);
  }
  // Faces are specified from the outside. A label can be fixed to any of
  // the four sides without mirrored text.
  function face(x,y,z,w,h,side,color,mat='plain',kind='solid',u=w/2.5,v=h/2.5,ou=0,ov=0,shade){
    const p=(i,j)=>[x+(side%2?0:side?-.5:.5)*i*w,y+.5*h*j,z+(side%2?(side===1?-.5:.5):0)*i*w];
    quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),color,mat,kind,u,v,ou,ov,shade);
  }
  function sign(x,y,z,width,side,id,height=width/2,tint=0xffffff){
    face(x,y,z,width,height,side,tint,'sign','print',.1215,.162,(id%8)*.125+.00175,1-((id>>3)+.986)/6);
  }
  function flat(x,y,z,w,d,col,mat='plain',kind='solid',u=w/2.5,v=d/2.5,shade){
    quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],col,mat,kind,u,v,0,0,shade);
  }
  function box(x,y,z,w,h,d,col,mat='plain',kind='solid',shade=null){
    for(const s of sides){
      face(x,y,z+s*d/2,w,h,s===1?0:2,col,mat,kind,w/2.5,h/2.5,0,0,shade);
      face(x+s*w/2,y,z,d,h,s===1?1:3,col,mat,kind,d/2.5,h/2.5,0,0,shade);
    }
    flat(x,y+h/2,z,w,d,col,mat,kind);
    flat(x,y-h/2,z,-w,d,col,mat,kind);
  }
  function pipe(a,b,r,col,n=6,kind='solid',mat='plain',end=r){
    const axis=new V().fromArray(b).sub(new V().fromArray(a)).normalize();
    const i=new V().crossVectors(axis,Math.abs(axis.y)>.8?new V(1,0,0):new V(0,1,0)).normalize();
    const j=new V().crossVectors(axis,i);
    // Paint keeps the same grain on a long boom as on a short handrail.
    const u=Math.max(.03,tau*r/n/2.5),v=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2.5;
    let A,B,previous;
    const taper=(r-end)/(v*2.5);
    for(let k=0;k<=n;k++){
      const d=tau*k/n,delta=i.clone().multiplyScalar(cos(d)).addScaledVector(j,sin(d));
      const C=new V().fromArray(a).addScaledVector(delta,r).toArray(),D=new V().fromArray(b).addScaledVector(delta,end).toArray();
      const normal=delta.addScaledVector(axis,taper).normalize();
      if(k)quad(A,C,D,B,col,mat,kind,u,v,k*u,0,null,[previous,normal,normal,previous]);
      A=C;B=D;previous=normal;
    }
  }
  function ring(x,y,z,r,thick,col,vertical=false,kind='solid',n=16){
    for(let j=0;j<n;j++){
      const at=t=>[x+r*cos(t),y+(vertical?r*sin(t):0),z+(vertical?0:r*sin(t))];
      pipe(at(j*tau/n),at((j+1)*tau/n),thick,col,5,kind);
    }
  }
  function block(x,z,w,d,h,col,mat='steel',y=0,kind='solid'){
    deck.walls.push({x,z,w,d,h,y});
    box(x,y+h/2,z,w,h,d,col,mat,kind,y?null:[.46,.46,1,1]);
  }
  function drum(x,y,z,color,kind='solid'){
    pipe([x,y,z],[x,y+.88,z],.301,color,12,kind);
    for(const k of [.016,.28,.58,.864])pipe([x,y+k-.013,z],[x,y+k+.013,z],.312,steel,12,kind);
    for(let i=0;i<12;i++){
      const rim=t=>[x+.303*cos(t),y+.88,z+.303*sin(t)];
      quad([x,y+.88,z],rim((i+1)*tau/12),rim(i*tau/12),[x,y+.88,z],color,'plain',kind);
    }
  }
  /*@@include(shipGlass.js)*/
  /*@@include(ship.js)*/
  const shadePlate=deckContact();
  /*@@include(coastBeach.js)*/
  /*@@include(coastSea.js)*/
  function headwear(head,origin,i){
    // Short brim over the eyes, ribbed crown on the two deck hands.
    // Work in the scan's bind coordinates so the cap follows a nod.
    if(i<1||i>3)return;
    const officer=i===1,color=officer?0x25303d:i===2?0xffb82b:0xefe9df;
    const top=i%2?1.684:1.758,base=top-.076;
    const section=officer?[[0,1],[.036,1.03],[.068,.94],[.084,.65],[.086,0]]:
      [[0,1],[.023,1.01],[.057,.88],[.081,.59],[.092,.25],[.092,0]];
    const at=(a,y,r,flare=0)=>[.092*r*cos(a)-origin.x,base+y-origin.y,
      .131*r*sin(a)+.008-origin.z-flare*Math.max(0,-sin(a))**2];
    for(let j=0;j<18;j++){
      const a=j*tau/18,b=(j+1)*tau/18;
      for(let n=1;n<section.length;n++){
        const lo=section[n-1],hi=section[n];
        quad(at(b,...lo),at(a,...lo),at(a,...hi),at(b,...hi),color);
      }
      if(!officer||j>=10&&j<17){
        const tint=officer?black:color;
        const inner=t=>at(t,.008,.94),outer=t=>at(t,-.002,officer?1.03:1.15,officer?.053:.019);
        quad(inner(a),inner(b),outer(b),outer(a),tint);
        quad(outer(a),outer(b),inner(b),inner(a),tint);
      }
    }
    if(!officer)box(-origin.x,top+.01-origin.y,-origin.z,.047,.014,.142,color);
    else box(-origin.x,base+.034-origin.y,-.128-origin.z,.024,.019,.014,yellow);
    finish(head,false);
    const hat=head.children.at(-1);
    hat.material=new T.MeshLambertMaterial({vertexColors:true});
  }
  const shipIndex=buildCover(deck,[ship]);
  deck.receivers=shotFX.receivers(ship,true);
  for(const m of beach.children)m.geometry.computeBoundingBox();
  const ground=buildCover({bounds:[-26,18,45,420],scenery:deck.scenery},[beach]);
  deck.cover={cast(x,y,z,dx,dy,dz,limit,any,out){
    if(z<31||z+dz*limit<31)limit=shipIndex.cast(x,y,z,dx,dy,dz,limit,any,out);
    if(z>45||z+dz*limit>45)limit=ground.cast(x,y,z,dx,dy,dz,limit,any,out);
    if(dy<0&&y>sea&&(sea-y)/dy<limit){
      if(out){out.kind='sea';out.prop=null;out.normal.set(0,1,0)}
      return (sea-y)/dy;
    }
    return limit;
  }};
  const hull=new T.Box3().setFromObject(ship);
  const cuts=mapCuts(),screens=mapScreens();
  for(const m of ship.children)cuts.prepare(m,48);
  // Only sealed boxes are solid throughout. An open freight container
  // contributes its two long thin sides, leaving both ends clear.
  for(const {x,z,w,d,y,h} of deck.walls)if(y===0&&h>=2.3){
    if(Math.min(w,d)<.7)screens.add(x,z,w,d,h);
    else for(const s of sides){
      screens.add(x+s*(w*.5-.03),z,0,d,h,0,s);
      screens.add(x,z+s*(d*.5-.03),w,0,h,0,s);
    }
  }
  let shipView;
  function visible(b){return shipView.intersectsBox(b)&&screens.clear(b)}
  function light(value){night.value=value}
  function crop(volume){
    deck.scenery.clear=null;
    // Shore lots and the long cliff cap have very different aspect
    // ratios. Their static world-space boxes give a tighter test than
    // the default sphere, especially from the open door on the turn.
    for(const m of beach.children)if(m.visible)m.visible=volume.intersectsBox(m.geometry.boundingBox);
    if(!ship.visible||renderer.shadowMap.needsUpdate)return;
    ship.visible=volume.intersectsBox(hull);
    if(!ship.visible)return;
    shipView=volume;screens.project(camera.position);
    deck.scenery.clear=screens.clear;
    for(const m of ship.children)m.visible=cuts.select(m,visible);
  }
  const scanner=marineRadar(root,0,19.84,-13.7,4.83);
  function update(t,h,stage){
    scanner.rotation.y=2.56*t;
    clock.value=t;search.value.copy(h);
    const eye=camera.position,far=scene.fog.far;
    // Cull the shore beyond the fog. Keep the freighter in the first
    // sun-depth pass so its static shadows are ready on approach.
    cuts.restore();
    ship.visible=renderer.shadowMap.needsUpdate||hull.distanceToPoint(eye)<far;
    if(renderer.shadowMap.needsUpdate)for(const m of ship.children)m.visible=true;
    for(const m of beach.children)m.visible=m.geometry.boundingBox.distanceToPoint(eye)<far;

    sail(t,h,stage);
  }
  return {root,update,light,sand,shoreX,crop,cliffLimit,headwear};
}
