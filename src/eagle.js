// Fixed barrel and reciprocating carrier. Instances share buffers and material
// but keep their own transforms so the armory can open mid-reload.
function makeEagle(){
  const T=THREE,{detail,slopes}=pistolData,{parts,anchors,stamp}=eagleData;
  const {axis,well}=anchors;
  const nodes=eagleData.nodes.map(o=>o.clone(false));
  const [root,slide,mag,trigger,hammer,stop,catchButton]=nodes;
  if(!eagleData.materials){
    /*@@include(eagleFinish.js)*/
    eagleData.materials=[material,null,new T.MeshBasicMaterial({vertexColors:true})];
  }
  root.add(...nodes.slice(1));
  for(const {parent,name,g,kind} of parts){
    const mesh=new T.Mesh(g,eagleData.materials[kind]);
    mesh.name=name;nodes[parent].add(mesh);
  }
  mag.userData={rest:well.clone(),axis:axis.clone()};
  const stroke=57,cartridge=slide.getObjectByName('Chambered round');
  function update(travel,press,lock=0,release=0,fall=0,rack=0){
    cartridge.visible=rack>.015&&rack>=travel;
    slide.position.z=stroke*travel;
    trigger.rotation.x=-.216*press;
    // As the carrier passes, the hammer cams down into the tang. The
    // release pivots around its forward stud and lifts the carrier catch.
    hammer.rotation.x=.238+1.135*T.MathUtils.smoothstep(travel,0,.34)-.25*fall;
    stop.rotation.x=-.097*lock;
    catchButton.position.x=1.85*release;
  }
  update(0,0);
  return {root,slide,mag,trigger,update,stroke,...anchors};
}
