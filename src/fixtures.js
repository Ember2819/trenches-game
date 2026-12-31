// Bake the rigid pieces of one assembly into a single indexed mesh. The
// optional V span leaves an unprinted margin for bare painted hardware.
function fixtureParts(v0=0,v1=0){
  const T=THREE,p=[],n=[],col=[],uv=[],idx=[],rgb=new T.Color();
  function add(g,x,y,z,paint,angle=0,print=false){
    if(angle)g.rotateX(angle);
    g.translate(x,y,z);rgb.setHex(paint);
    const v=g.attributes,start=p.length/3;
    for(const i of g.index.array)idx.push(start+i);
    for(let i=0;i<v.position.count;i++){
      p.push(v.position.getX(i),v.position.getY(i),v.position.getZ(i));
      n.push(v.normal.getX(i),v.normal.getY(i),v.normal.getZ(i));
      col.push(rgb.r,rgb.g,rgb.b);
      if(v1)uv.push(print?v.uv.getX(i):.5,print?v0+v.uv.getY(i)*(v1-v0):v0*.49);
    }
    g.dispose();
  }
  const box=(x,y,z,w,h,d,color)=>add(new T.BoxGeometry(w,h,d),x,y,z,color);
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [k,a,size] of [['position',p,3],['normal',n,3],['color',col,3],['uv',uv,2]])
      if(a.length)geo.setAttribute(k,new T.Float32BufferAttribute(a,size));
    geo.setIndex(idx);
    return geo;
  }
  return {add,box,finish};
}
// Open-array marine radar. The bearing collars and the waveguide rotate
// about the static mast and clear the antennae on the spreader below.
function marineRadar(parent,x,y,z,width){
  const T=THREE,{add,box,finish}=fixtureParts();
  const enamel=0xf7efdc,edge=0x827e72,black=0x202726,orange=0xe04d17;
  for(const [r,h,k,tone] of [[.28,.084,-.18,black],[.226,.27,-.06,enamel],[.315,.083,.016,edge]])
    add(new T.CylinderGeometry(r,r,h,12),0,k,0,tone);
  box(0,.07,0,.727,.14,.456,black);
  box(0,.16,0,.641,.201,.423,enamel);
  box(0,.261,0,width,.231,.186,enamel);
  box(0,.263,.094,width-.03,.14,.026,edge);
  for(const side of [-1,1]){
    box(side*(width*.5-.16),.26,0,.216,.24,.228,orange);
    box(side*(width*.5-.03),.26,0,.054,.248,.219,edge);
    for(let i=1;i<=4;i++)box(side*i*width*.094,.287,-.105,.029,.187,.036,edge);
    const path=new T.CatmullRomCurve3([new T.Vector3(0,-.114,-.225),new T.Vector3(side*.285,-.01,-.192),
      new T.Vector3(side*.54,.142,0)]);
    add(new T.TubeGeometry(path,5,.042,5,false),0,0,0,edge);
  }
  const head=new T.Mesh(finish(),new T.MeshPhongMaterial({vertexColors:true,shininess:22,specular:0x252d35}));
  head.name='Marine radar';head.position.set(x,y,z);
  parent.add(head);
  return head;
}
