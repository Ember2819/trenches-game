// Local axes match the service carbine's fitted trigger hand. The forearm,
// magazine and sight line each have a different station on the two weapons.
function assemblePrimary(primary,coat){
  const compact=primary===1;
  const root=group(rig),mag=group(root,0,-47,compact?-114:-133);
  const bolt=group(root),shoe=group(root,0,-52,-56.5),selector=group(root,0,-36,-39);
  const cartridge=group(mag),sight=group(root);
  root.name=compact?'Viper 9':'Kestrel 7.62';root.visible=false;
  sight.name=compact?'Open reflex':'Range optic';
  mag.name='Rifle magazine';bolt.name='Rifle action';cartridge.name='Feed stack';
  selector.name='Fire selector';shoe.name='Trigger';
  const dark=0x121415,ink=0x1b1e20,park=0x33373a,blued=0x42484c,
    edge=0x696961,nickel=0x9f9b90,dust=0xb8a585,clay=0xa48c6c,
    earth=0x836e55,paint=0xccb796,amber=0xe4a03f;
  // Bare steel shows through dark coats. Tan ones chip to a lighter primer.
  const smoke=compact||primary>4;
  const sides=[-1,1],body=compact?blued:dust;
  // A side elevation is drawn muzzle to the right, i.e. in (-Z,Y).
  const outline=p=>T.ShapeUtils.isClockWise(p.map(a=>new T.Vector2(...a)))?p.slice().reverse():p;
  const slab=(p,w,c,b=.65,x=0,m=steel,wear=.021)=>mill(outline(p),'x',x-w/2,x+w/2,b,c,wear,m);
  const cross=(p,z,d,c,b=.65,m=steel)=>mill(outline(p),'z',z-d/2,z+d/2,b,c,.023,m);
  const mould=(c,x,y,z,w,h,d,b,rx=0,ry=0,rz=0)=>box(c,x,y,z,w,h,d,b,rx,ry,rz,poly);
  // Small applied parts use their seat's shadow. Keep its original
  // vertex and index counts so the baked caster still matches.
  function trim(){
    for(const m of parts.values())m.caster={vertices:m.p.length/3,count:m.i.length};
  }
  const socket=(x,y,z,r=3.3)=>{
    const s=Math.sign(x);
    cyl(dark,x,y,z,r+.6,.7,'x',16);
    cyl(park,x+.46*s,y,z,r,.9,'x',16,r*.94);
    cyl(0x70716c,x+s,y,z,r*.68,.3,'x',12);
    cyl(dark,x+1.16*s,y,z,r*.44,.43,'x',6);
  };
  // The recesses catch light along the lower rim. Keep the darkest part
  // inside that return, including on the rounded ends of each vent.
  function recess(s,x,u,v,w,h,r=.36){
    const cut=(U,V,W,H,B,X,c)=>{
      const a=U-W/2,b=U+W/2,l=V-H/2,t=V+H/2;
      slab([[a+B,l],[b-B,l],[b,l+B],[b,t-B],[b-B,t],[a+B,t],[a,t-B],[a,l+B]],.55,c,.11,X*s,steel,0);
    };
    cut(u,v,w,h,Math.min(h,w)*r,x,smoke?0x696b68:0xc2ac87);
    cut(u,v+.34,w-.98,h-.99,Math.min(h-1,w-1)*r,x+.22,dark);
  }
  function rail(from,to,y,c){
    box(smoke?ink:earth,0,y-2.6,-(from+to)*.5,15.5,6.4,to-from+6.1,.53);
    const section=[[-7,y-3],[7,y-3],[10.7,y-.45],[10.7,y+.69],[8.6,y+2.64],[-8.6,y+2.64],[-10.7,y+.69],[-10.7,y-.45]];
    for(let u=from;u<=to;u+=10)cross(section,-u,5.7,c,.32);
  }
  // Pack the engraved legends and edge chips on one sheet per rifle.
  // One transparent draw covers both faces and the hardware at the eye.
  const stamps=[];
  function print(x,y,z,w,h,lines,fg,bg,rot=0,axis='x'){
    stamps.push({x,y,z,w,h,lines,fg,bg,rot,axis});
  }
  function scuff(x,y,z,w,h,seed){
    const pick=sequence(seed);
    stamps.push({x,y,z,w,h,axis:'x',rot:0,paint(ctx){
      // Leave most of the paint intact. Chip the lip in short ragged
      // stretches and trail a few longer scratches onto the flat.
      const bright=smoke?'#b7b3a8':'#665342';
      for(let i=0;i<24;i++){
        const u=18+pick()*340,v=pick()<.46?6:82;
        for(let j=0;j<7;j++){
          ctx.fillStyle=pick()<.24?'#272826':bright;
          ctx.globalAlpha=.12+pick()*.43;
          ctx.fillRect(u+pick()*13-6,v+(pick()-.5)*7,2+pick()*8,.8+pick()*3);
        }
        ctx.strokeStyle=bright;ctx.lineWidth=.6+pick()*1.44;
        ctx.beginPath();ctx.moveTo(u,v);
        ctx.lineTo(u+pick()*27-11,v+(44-v)*pick()**3);
        ctx.stroke();
      }
    }});
  }
  function lettering(parent=root){
    const g=new T.BufferGeometry(),vertices=[],indices=[],uv=[],normals=[];
    const rows=Math.ceil(stamps.length/2),height=2**Math.ceil(Math.log2(rows*96));
    const map=tex(768,height,(ctx,width,height)=>{
      for(const [i,{x,y,z,w,h,lines=[],fg,bg,rot,axis,paint}] of stamps.entries()){
        const X=i%2*384,Y=Math.floor(i/2)*96;
        ctx.save();ctx.translate(X+4,Y+4);
        const side=axis==='x'?Math.sign(x):1;
        if(paint)paint(ctx);
        if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,376,88)}
        ctx.fillStyle=fg||'#fff';ctx.textAlign='center';ctx.textBaseline='middle';
        const step=88/(lines.length||1);
        for(let j=0;j<lines.length;j++){
          ctx.font='bold '+Math.floor(step*.96)+'px monospace';
          ctx.save();ctx.translate(188,step*(j+.55));
          ctx.scale(Math.min(350/ctx.measureText(lines[j]).width,4.28*h/w),1);
          ctx.fillText(lines[j],0,0);ctx.restore();
        }
        ctx.restore();
        const r=new T.Quaternion().setFromEuler(new T.Euler(axis==='y'?-PI/2:0,axis==='x'?side*PI/2:0,rot));
        const N=new V(0,0,1).applyQuaternion(r);
        for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
          const p=new V(w*(a-.5),h*(b-.5),0).applyQuaternion(r);
          vertices.push(x+p.x,y+p.y,z+p.z);normals.push(...N.toArray());
          uv.push((X+4+a*376)/width,1-(Y+4+(1-b)*88)/height);
        }
        const j=i*4;indices.push(j,j+1,j+2,j,j+2,j+3);
      }
    });
    g.setIndex(indices);
    for(const [name,data,n] of [['position',vertices,3],['normal',normals,3],['uv',uv,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,n));
    const etch=new T.Mesh(g,new T.MeshPhongMaterial({map,transparent:true,depthWrite:false,shininess:3}));
    etch.name='Armourer marks';parent.add(etch);stamps.length=0;
  }
  // Palm swell, the web under the beavertail and the wider plug at the heel
  // use continuous oval sections. These follow the trigger hand's knuckles.
  function grip(){
    const m=batch(poly),tint=smoke?black:earth,n=20;
    const profile=[[-46,-18,15,18],[-51,-17,16.4,19],[-58,-18,15.9,17],
      [-68,-19,15.8,16.5],[-77,-17,16.3,16.8],[-86,-13,17.9,18],
      [-99,-6,18,19],[-113,2,17.8,20],[-131,13,17.1,21],[-143,20,17,21],
      [-146,21,17.6,22],[-149,22,17,22],[-149,22,0,0]];
    const square=v=>Math.sign(v)*Math.pow(Math.abs(v),.68);
    for(const [k,[y,z,w,d]] of profile.entries()){
      const gleam=k===10?1.32:k===11?.65:1;
      color.setHex(tint).multiplyScalar(gleam);
      for(let i=0;i<=n;i++){
        const a=i*PI*2/n,j=m.p.length/3,c=cos(a),s=sin(a);
        m.p.push(w*square(c),y+s*6,z+d*square(s));
        normal.set(c,s*.55,s).normalize();
        m.n.push(normal.x,normal.y,normal.z);m.c.push(color.r,color.g,color.b);m.u.push(i/n,-y/120);
        if(k&&i)m.i.push(j-n-2,j,j-1,j-n-2,j-n-1,j);
      }
    }
    for(const s of sides){
      const panel=[[ -31,-133],[-14,-143],[15,-95],[15,-88],[3,-84],[-5,-88]];
      slab(panel,2.7,smoke?park:0x554737,1,s*16.6,poly,0);
      for(let j=0;j<10;j++)mould(smoke?0x262929:0x433831,s*18.15,-92-j*4.2,1+j*2.55,1.2,1.95,14,.54,-.49);
    }
    mould(ink,0,-149,22,29,4,38,1.83,-.27);
    // Curved open guard. The trigger pivots above the contact patch.
    slab([[27,-73],[49,-82],[82,-81],[91,-67],[90,-52],[96,-52],[96,-73],[85,-86],[48,-87],[25,-79]],
      13.7,smoke?park:earth,.95,0,poly);
  }
  function controls(){
    slab([[-1,-22],[2,-17],[2,-10],[0,-3],[-3,1],[5,1],[7,-4],[7,-12],[4,-19],[1,-23]],7,park,.75);
    finishPart(shoe);
    cyl(ink,-14.8,0,0,6.4,3.7,'x',20);
    cyl(park,-17,0,0,5.57,1.4,'x',16);
    box(ink,-17.5,0,7.8,3.4,6.4,16.8,1.45);
    for(let i=0;i<6;i++)box(blued,-19.2,0,5.95+i*1.7,1.1,5,1.06,.27);
    box(compact?amber:nickel,-19.33,0,1.05,.42,1.44,6,.15);
    cyl(park,14,0,0,5.26,2,'x',16);
    box(nickel,15.07,0,2,.3,1.3,5);
    finishPart(selector);
  }
  // Magazine walls, feed lips, follower, and exposed top round. The well
  // is open underneath, so a reload reveals its interior and guide bevel.
  const depthHalf=compact?17.5:36,widthHalf=compact?10.9:12.4;
  function well(){
    const d=depthHalf,w=widthHalf;
    const lower=compact?-89:-77;
    const z=mag.position.z;
    for(const s of sides){
      const a=-z-d-5,b=-z+d+5;
      slab([[a,lower+4],[b-6,lower],[b,lower+9],[b,-28],[a,-28]],4,compact?0x34383c:clay,.79,s*(w+2.8),poly);
      mould(body,s*(w+3.6),lower+4,z,6,7,2*d+10,1.58,.053);
      box(ink,s*(w+.25),lower+8,z,.74,13,2*d,.23);
      mould(compact?park:earth,0,(lower-28)/2,z+s*(d+3.2),2*w+4,-28-lower,5.2,1.4);
      if(!compact){
        slab([[97,-69],[104,-72],[111,-70],[111,-32],[97,-32]],2.47,earth,.64,s*16.4,poly);
        box(earth,s*16.35,-52,-160,2.8,38,7,.96);
      }
    }
    box(ink,0,-29,z,w*2,3,d*2);
  }
  function magazine(){
    const d=depthHalf,w=widthHalf,base=compact?-172:-128;
    const shell=compact?0x34373a:0x494949;
    box(shell,0,(base+25)/2,0,w*2,25-base,d*2,3.1);
    for(const s of sides){
      box(park,s*(w-1.7),24.9,0,3.4,10,2*d-4,1);
      box(edge,s*(w-3.1),29.6,d*.46,3.9,2.7,d*.97,.7);
      if(compact){
        for(const t of [-1,1])box(blued,s*w,-84,t*11,1.38,145,3.7,.61);
        for(let j=0;j<9;j++){
          cyl(ink,s*w,-54-j*12,1.5,2,.53,'x',10);
          cyl(0x171512,s*(w+.27),-54-j*12,1.5,1.3,.33,'x',8);
        }
      }else{
        for(let j=-2;j<=2;j++){
          box(0x272929,s*w,-77,j*12,1.1,77,7.2,.52);
          box(0x585954,s*(w+.66),-76,j*12-3.8,1.4,79,1.5,.66);
        }
        box(0x515351,s*w,-76,32,1.13,85,3.1,.51);
      }
    }
    const width=2*w+(compact?3:5),depth=2*d+3;
    mould(ink,0,base+3,0,width+2,9,depth+1,2.7);
    mould(park,0,base-.9,0,width-1,2.6,depth-3,1.16);
    cyl(ink,0,base-2.15,3,4.5,1,'y',16);
    const band=compact?0xc38f42:0xa88a63;
    mould(band,0,base+25,0,width,24,depth,1.15);
    mould(compact?0x997036:0x8c724e,0,base+16,0,width+.6,7,depth+.65,.61,-.038);
    for(let j=0;j<4;j++)mould(j===2?ink:band,0,base+34+j*.92,0,width+.33,.92,depth+.22,.41,.028);
    if(compact){
      // An orange identification band is still visible with the magazine
      // inserted and half of it outside the lens at a high ready.
      mould(0x976733,0,-62,0,width,8,depth,.93,.04);
      mould(amber,0,-59,0,width+.53,3.6,depth+.43,.61,.04);
    }
    finishPart(mag);
    const r=compact?4.85:5.65;
    for(const s of sides){
      const x=s*r*.95,y=s>0?30:23.6;
      // Bright rims and an inset primer read even at the bottom of the
      // reload arc. Stagger the two rounds under opposite feed lips.
      const rear=d-2,lip=compact?-4:-17;
      turned([[rear,0,0x88796a],[rear,r*.32,0x6e502d],[rear-.29,r*.39,0x6e502d],
        [rear,r*.43,0xc69a52],[rear,r-.28,0xe9bc73],[rear-.3,r,0xc49149],[rear-1.3,r,0x79592f],
        [rear-1.74,r-.9,0x835f35],[rear-2.9,r-.9,0xdcaa5e],[rear-3.9,r,0xb18344],
        [lip,r-.23,0xb28244],[lip-2.3,4,0xe4b975],[lip-3,3.95,0xa3653c],
        [-d+3,compact?2.5:1.2,0x955838],[-d+1,0]],{x,y,n:12});
    }
    finishPart(cartridge);cartridge.visible=false;
    const magCenter=new V(0,(base+30)*.5,0);
    ejected.prepare(mag,magCenter,(30-base)*.0005,(width+2)*.0005);
    return magCenter;
  }
  function lightPod(x,y,z){
    // Slotted tail switch and a steel bezel rising from the right rail.
    turned([[38,0,ink],[38,7,park],[36,9,ink],[32,9.4,blued],[31.3,10,park,.02,.65],
      [24,10,park,.01,.65],[23.4,9,ink],[21,9,park],[-19,9,ink],[-21,11,blued],
      [-22,12,park,.021,.7],[-32,12,park,.018,.7],[-33,11.5,ink],[-33,10,edge],[-32.4,9,ink],[-31,0]],
      {n:40,flutes:10,x,y,z});
    box(ink,x-10,y,z,18,13,27,1.6);
    cyl(black,x,y,z+39,5.8,3);
    cyl(0x263034,x,y,z-31,8,1.6);
    screw(x-2,y+9,z-3,2.3,'y');
  }
  /*@@include(arsenalBodies.js)*/
  /*@@include(arsenalSights.js)*/
  /*@@include(jackal.js)*/
  /*@@include(arsenalForms.js)*/
  /*@@include(breaker.js)*/
  /*@@include(hornet.js)*/
  /*@@include(warden.js)*/
  /*@@include(longbow.js)*/
  /*@@include(sidearms.js)*/
  /*@@include(compound.js)*/
  if(primary===BOW_SLOT)return compound();
  if(primary===3)return jackal();
  if(primary===4)return breaker();
  if(primary===5)return hornet();
  if(primary===6)return warden();
  if(primary===7)return longbow();
  // Numbers past the last rifle are handguns.
  if(primary>=primaries.length)return [m1911,g18,magnum,balisong][primary-primaries.length](coat);
  controls();
  const magCenter=magazine();
  action();
  // The grip, well, upper housing, barrel and stock share one batch.
  grip();well();
  if(compact)viper();else kestrel();
  finishPart(root);
  const glass=compact?reflex():scope();
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,well:mag.position.clone(),
    port:compact?new V(17.6,1,-114):new V(19.4,2,-137),
    muzzle:new V(0,0,compact?-412:-686)};
}
