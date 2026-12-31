// Dimensions below are millimetres. All moving pieces have a local pivot.
// The receiver in the pilot's hands and the one in the world share meshes.
const droneKit=(()=>{
  const {grasp,aim}=arms,Q=T.Quaternion,root=group(rig),base=group(root),lid=group(base,0,110,-172);
  const quad=group(root),tx=group(root),parts=[base,lid,quad,tx];
  root.name='FPV kit';root.visible=false;
  const olive=0x61604b,edge=0x424334,rubber=0x212225,coal=0x343538,seal=0x151517,
    foam=0x282729,chrome=0x9f9d92,tape=0xe98720,red=0xc23619;
  const shell=(c,x,y,z,w,h,d,b=2)=>box(c,x,y,z,w,h,d,b,0,0,0,poly);
  // Keep the lettering square on the portrait handset and the much
  // smaller battery label. Both are too small for a full-size gun plate.
  function top(p,y,z,w,h,bg,labels){
    const W=p===lid?384:128,H=p===tx?168:p===lid?180:88;
    const map=tex(W,H,c=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.textAlign='center';
      for(const [line,size,v,color='#ede2ca'] of labels){
        c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(line,W/2,v);
      }
      if(p===tx){
        c.fillStyle='#76e3b3';
        for(let i=0;i<6;i++)c.fillRect(20+15*i,115-4*i,11,5+4*i);
      }
    });
    const mat=new T.MeshPhongMaterial({map,transparent:true,depthWrite:false,shininess:4});
    if(p===tx)mat.emissive.set(0x081716);
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    m.position.set(0,y,z);m.rotation.x=y<0?PI/2:-PI/2;p.add(m);
  }
  const name=(p,n)=>{p.name=n;return p};
  parts.forEach((p,i)=>name(p,['Cradle','Cover','Kite','Transmitter'][i]));
  // Stackable transport shell, gasket, two recessed clasps and roll pins.
  shell(edge,0,14,0,416,27,344,9);
  shell(foam,0,32,0,399,19,325,6);
  for(const k of [-1,1]){
    shell(olive,0,60,k*165,412,97,15,5);
    shell(olive,k*201,60,0,15,97,337,5);
    shell(seal,0,107,k*166,415,6,19);
    shell(seal,k*202,107,0,19,6,326);
    shell(foam,k*177,59,0,34,62,314,5);
    shell(foam,0,54,k*149,330,47,19);
    // Cradle the four vibration pads. Leave the centre clear for lift.
    shell(0x41403b,k*99,47,0,110,23,66,4);
    for(const j of [-1,1]){
      shell(0x4a4a45,k*115,47,j*85,81,19,99,6);
      shell(0xad7a3f,k*147,57,j*85,7,3,72,0);
    }
    for(const j of [-1,1]){
      for(const x of [46,178])shell(edge,k*x,58,169*j,16,99,19,4);
      shell(edge,k*205,55,134*j,19,102,16,4);
      shell(coal,k*184,7,139*j,42,13,48,5);
      shell(olive,k*236,66,j*72,72,27,18,6);
      screw(k*271,66,j*72,6);
    }
    cyl(coal,k*125,109,-175,13,56,'x');
    cyl(chrome,k*125,109,-175,5,69,'x');
    shell(rubber,k*259,66,0,27,29,134,8);
    for(let i=-4;i<=4;i++)shell(coal,k*259,66,i*13,29,31,4,0);
    shell(seal,117*k,75,175,60,63,13,4);
    for(const j of [-1,1])screw(k*117+j*21,53,182,3,'z');
  }
  finishPart(base);
  const latches=[];
  for(const k of [-1,1]){
    const lever=name(group(base,117*k,69,184),'Catch'+k);
    cyl(coal,0,0,0,8,48,'x',10,8,poly);
    shell(coal,0,30,0,48,61,12,4);
    shell(tape,0,51,3,43,23,15,3);
    for(const i of [-1,0,1])shell(edge,i*9,51,11,3,17,2,0);
    latches.push(lever);finishPart(lever);
  }
  shell(olive,0,36,172,419,66,347,11);
  shell(edge,0,9,172,424,15,351,5);
  shell(foam,0,2,172,387,12,312,4);
  for(let i=-9;i<=9;i++)shell(i%2?coal:foam,i*19,-4,172,17,12,300,0);
  for(const k of [-1,1]){
    for(const i of [50,107,165]){
      shell(edge,k*i,68,172,20,13,292,5);
      shell(olive,k*i,73,172,15,6,282,0);
    }
    for(const j of [-1,1]){
      shell(edge,k*182,68,172+j*134,46,18,44,5);
      screw(k*182,77,172+j*134,5,'y');
      shell(olive,k*206,38,172+j*134,17,61,17,4);
      shell(olive,k*180,37,172+j*169,18,63,21,4);
    }
    shell(coal,k*117,14,347,60,29,13,4);
    shell(olive,k*116,36,0,40,51,20,5);
    shell(tape,0,70,172+k*136,69,3,16,1);
  }
  shell(edge,0,72,174,230,13,111,5);
  top(lid,79,174,211,100,'#242524',[['KITE  /  04',47,52],['EXPENDABLE  •  FPV',29,94,'#f0b061'],
    ['||||| || | ||||| | |||  ||||',18,131],['AIRFRAME   074-5428   5.8G',17,161]]);
  top(lid,-11,172,200,91,'#181a1a',[['CHECK  /  LINK',33,46],['STAND CLEAR',44,105],['▲  AUTO LAUNCH',31,155,'#f7b661']]);
  finishPart(lid);
  /*@@include(droneAirframe.js)*/
  // Handset with protected toggles, knurled gimbals and folding antennae.
  mould(rubber,0,0,0,173,47,93,9);mould(0x55595a,0,19,0,164,16,87,5);
  for(const k of [-1,1]){
    const x=k*49;
    mould(coal,k*86,-3,20,39,51,113,12);
    for(let j=0;j<6;j++)mould(seal,k*89,-4,6+j*11,36,47,3);
    pin(seal,x,28,0,25,6,'y',16);
    pin(0x9b8c69,x,32,0,23,3,'y',16);
    pin(rubber,x,34,0,21,4,'y',16,19);
    pin(0x404247,x,38,0,8,8,'y',12,16);
    pin(chrome,x,46,0,4,18);
    pin(red,x,54,0,7,9);pin(seal,x,59,0,6,2);
    pin(coal,k*57,1,-53,7,23,'z');
    mould(seal,k*57,1,-79,11,8,45,3);
    for(const u of [28,43]){
      pin(chrome,u*k,28,-31,6,7,'y',6);
      pin(chrome,u*k,33,-31,2.6,8,'y',6);
      pin(tape,u*k,37,-31,3.4,5,'y',6);
    }
    mould(seal,x,27,32,35,3,9);
    mould(tape,x,30,32,9,5,11,1);
    for(const z of [-1,1])pin(chrome,77*k,27,z*35,3,2,'y',6);
  }
  mould(seal,0,29,0,44,6,67,2);
  top(tx,33,0,40,53,'#0d2221',[['KITE 04',23,32,'#77c9bc'],['LINK',43,80,'#bcffee'],['5.8 GHz',23,151,'#f9c061']]);
  finishPart(tx);
  // A long exposure catches the yellow tips as a broken ring.
  // Share one draw, mirroring UVs for the two counter-rotating props.
  // A texture transform spins all four discs with no buffer updates.
  const disc=new T.BufferGeometry(),p=[],uv=[],faces=[];
  hubs.forEach((h,i)=>{
    const {x,y,z}=h.position;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(x+u*62,y,z+v*62);
      uv.push(.5+.5*u,.5+.5*v*(i===1||i===2?-1:1));
    }
    const j=i*4;faces.push(j,j+1,j+2,j,j+2,j+3);
  });
  disc.setAttribute('position',new T.Float32BufferAttribute(p,3));
  disc.setAttribute('uv',new T.Float32BufferAttribute(uv,2));disc.setIndex(faces);
  const blur=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    map:tex(128,128,c=>{
      c.translate(64,64);
      for(let i=0;i<3;i++){
        for(let j=0;j<12;j++){
          c.fillStyle='#17181a32';c.fillRect(7,-6,49,12);
          c.fillStyle='#efa43730';c.fillRect(56,-6,7,12);
          c.rotate(.118);
        }
        c.rotate(PI*2/3-12*.118);
      }
    })});
  blur.map.center.set(.5,.5);blur.map.wrapS=blur.map.wrapT=T.ClampToEdgeWrapping;
  const discs=name(new T.Mesh(disc,blur),'Prop arcs');quad.add(discs);discs.visible=false;
  function animate(v,d){
    const t=d.t,rise=ease(.29,.67,t),set=ease(.65,1.13,t),thud=sin((t-1.13)*46)*Math.exp(-Math.max(0,t-1.13)*26);
    v.base.visible=t>.29;
    v.base.position.set((1-rise)*267+14*(1-set),mix(510,795,rise)*(1-set)+Math.max(0,thud)*11*set,
      (1-rise)*478+102*(1-set));
    v.base.rotation.set((1-set)*(.07-.26*(1-rise)),.16*(1-rise)-.035*(1-set),-.26*(1-rise)+.036*(1-set));
    v.lid.rotation.x=-1.96*ease(1.97,2.47,t)+.17*ease(2.47,2.58,t)-.04*ease(2.58,2.7,t);
    v.latches.forEach((h,i)=>h.rotation.x=2.45*ease(1.58+i*.121,1.71+i*.121,t));
    v.quad.visible=v.base.visible;
    v.quad.position.set(0,89,0).applyQuaternion(v.base.quaternion).add(v.base.position);
    v.quad.position.y+=d.lift*1000*ease(2.98,3.79,t);v.quad.quaternion.copy(v.base.quaternion);
    const spin=ease(2.63,3.03,t);
    v.discs.visible=spin>.7;
    if(v.discs.visible)v.discs.material.map.rotation=spin*t*83;
    for(let i=0;i<4;i++){
      const h=v.hubs[i];h.visible=!v.discs.visible;
      if(h.visible)h.rotation.y=i*.8+spin*t*83*(i===1||i===2?-1:1);
    }
  }
  const view={root,base,lid,tx,quad,hubs,latches,discs};
  // Reuse the kit surfaces in the field, under the map's own light.
  const carried=new Map([steel,poly,skin].map(m=>[m,new T.MeshPhongMaterial({
    vertexColors:true,map:m.map,specular:0x36322e,shininess:m.shininess
  })]));
  function preview(){
    const model=quad.clone();
    model.position.setScalar(0);model.rotation.set(0,0,0);
    model.getObjectByName(discs.name).removeFromParent();
    for(const h of hubs)model.getObjectByName(h.name).visible=true;
    return model;
  }
  // Seen from a returning drone, the open case is often just a few
  // dozen pixels across. Keep the hinge, outline, foam and handles.
  const tray=new T.Group(),cover=new T.Group();
  shell(olive,0,53,0,416,102,344,0);
  shell(foam,0,104,0,401,8,334,0);
  for(const k of [-1,1]){
    shell(rubber,k*259,66,0,27,29,134,0);
    for(const j of [-1,1])shell(olive,k*236,66,j*72,72,27,18,0);
  }
  finishPart(tray);
  shell(olive,0,36,172,419,66,347,0);
  shell(foam,0,-3,172,393,18,318,0);
  shell(seal,0,-13,172,200,2,91,0);
  finishPart(cover);
  function copy(){
    const r=root.clone(),get=n=>r.getObjectByName(n);
    const base=get('Cradle'),lid=get('Cover');
    for(const [pivot,proxy] of [[base,tray],[lid,cover]]){
      const lod=new T.LOD(),fine=new T.Group();
      for(const m of [...pivot.children])if(m!==lid)fine.add(m);
      lod.addLevel(fine,0);lod.addLevel(proxy.clone(),6,.1);
      pivot.add(lod);
    }
    r.traverse(m=>{
      m.layers.set(0);
      if(carried.has(m.material))m.material=carried.get(m.material);
    });
    const arcs=get(discs.name);arcs.material=blur.clone();arcs.material.map=blur.map.clone();
    r.scale.setScalar(.001);r.visible=false;
    return {root:r,discs:arcs,base,lid,quad:get('Kite'),tx:get('Transmitter'),
      latches:[get('Catch-1'),get('Catch1')],hubs:hubs.map(h=>get(h.name))};
  }
  /*@@include(droneHands.js)*/
  return {root,copy,animate,move,preview};
})();
