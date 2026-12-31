  // Shared dimensions and moving assembly. Keep the riser, accessories
  // and quiver in the same atlas draw as other actors' equipment.
  function strungBow(g){
    const z=v=>-.6+v*.001,metal=0x776850,carbon=0x2a2c2b;
    bowForm.frame((x,y,a,X,Y,b,w,h)=>g.pipe([x*.001,y*.001,z(a)],[X*.001,Y*.001,z(b)],h*.00065,metal,WORN,5,w/h));
    g.block(0,-.043,z(-18),.03,.134,.043,carbon,POLY);
    for(const s of [-1,1]){
      g.block(0,.334*s,z(-102),.058,.04,.07,carbon,STEEL);
      g.block(.047,.17*s,z(-33),.094,.016,.02,carbon,STEEL);
      g.block(.091,.17*s,z(-33),.018,.016,.135,carbon,POLY);
    }
    g.block(.091,.337,z(-33),.048,.075,.141,carbon,POLY);
    g.pipe([0,-.096,z(-21)],[0,-.096,z(-244)],.009,carbon,STEEL);
    g.pipe([0,-.096,z(-194)],[0,-.096,z(-255)],.016,carbon,POLY);
    g.pipe([0,-.138,z(-24)],[0,-.138,z(167)],.008,carbon,POLY);
    g.pipe([.015,.068,z(-32)],[.038,.046,z(105)],.006,carbon,STEEL);
    g.block(.025,.112,z(-79),.01,.015,.12,carbon,STEEL);
    const n=g.fine?16:8,at=i=>[.026*Math.cos(i*tau/n),.114+.026*Math.sin(i*tau/n),z(-132)];
    for(let i=0;i<n;i++)g.pipe(at(i),at(i+1),.003,carbon,STEEL,5);
    if(g.fine)for(const y of [.109,.115,.12])g.pipe([.024,y,z(-132)],[0,y,z(-132)],.0012,0x938157,WORN,4);
    g.loose(()=>g.block(0,-.12,-.45,.004,.004,.004,carbon,POLY,0));
    return {name:BOW.title,length:.85,mag:[0,-.12,-.451],recoil:0,pistol:false,bow:true,
      butt:[0,-.034,0],sight:.12,
      firearm:{bore:[0,.04,-.66],jet:0,port:[.013,.003,-.5],short:true},
      feed:{kind:'box',grip:[0,-.125,-.449],half:[.01,.021],axis:[0,-.988,.15],out:.118}};
  }
  function fieldBow(weapon){
    const rig=bowForm.rig(false),shaft=arrows.single(),m=new T.Matrix4().makeRotationX(Math.PI/2);
    rig.root.scale.setScalar(.001);rig.root.position.z=-.6;
    weapon.slide=rig.root;
    const spare=new T.InstancedMesh(shaft.geometry,shaft.material,4);
    spare.scale.setScalar(1000);
    for(let i=0;i<4;i++)spare.setMatrixAt(i,m.setPosition(.091,-.383,-.078+i*.03));
    spare.frustumCulled=false;rig.root.add(spare);
    const strap=new T.Mesh(new T.CylinderGeometry(6,5,97,5),new T.MeshPhongMaterial({color:0x373831}));
    strap.quaternion.setFromUnitVectors(new V(0,1,0),new V(33,-12,91).normalize());
    rig.root.add(strap);
    weapon.pose=(s,time)=>{
      const t=s.shotAt>=0?time-s.shotAt:9;
      rig.pose(s.hp?s.draw||0:0,bowForm.rest(t));
      spare.count=bowForm.stock(s.rounds,t);
      strap.visible=!!s.hp&&t>1;
      strap.position.copy(rig.tail).add(new V(16.5,-6,64.5));
    };
  }
