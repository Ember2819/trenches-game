// The nozzle, handle, pressure gauge and painted cylinder are one indexed
// mesh. The four wall mounts use the same stencil and instance colours.
function makeBottles(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d'),red='#d33918',ivory='#e5d49d',ink='#1b2426';
  c.fillStyle='white';c.fillRect(0,0,512,512);
  c.fillStyle=red;c.fillRect(0,0,512,484);
  for(const y of [25,388]){
    c.fillStyle=ivory;c.fillRect(0,y,512,55);
    c.fillStyle=ink;
    for(let x=-20;x<512;x+=64){
      c.beginPath();c.moveTo(x,y);c.lineTo(x+28,y);c.lineTo(x+65,y+55);c.lineTo(x+37,y+55);c.fill();
    }
  }
  c.fillStyle=ink;c.fillRect(112,97,288,273);
  c.strokeStyle=ivory;c.lineWidth=5;c.strokeRect(120,105,272,257);
  c.fillStyle=ivory;
  c.textAlign='center';c.font='900 94px sans-serif';c.fillText('FOG',256,301,157);
  c.font='bold 22px monospace';c.fillText('EMERGENCY 06',256,339,148);
  for(const [x,y,r] of [[219,178,31],[256,164,42],[291,180,29]]){
    c.beginPath();c.arc(x,y,r,0,6.284);c.fill();
  }
  c.fillRect(218,174,74,35);
  for(const x of [37,416]){
    c.fillStyle=ivory;c.fillRect(x,113,63,202);
    c.fillStyle=ink;
    for(let j=0;j<25;j++)c.fillRect(x+7,125+j*7,j%5===0?29:48,3);
  }
  for(let j=0;j<1700;j++){
    c.fillStyle=j%3?'#390d0b25':'#ffebc933';
    c.fillRect(sampleSeed(7*j+562)*510,sampleSeed(117*j)*476,1+8*sampleSeed(201*j+31),1.24);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  const {add,box,finish}=fixtureParts(.059,.991);
  const gold=0xc78239,steel=0x858987,rubber=0x262d30,orange=0xd53a17;
  const cap=(y,r,top,h,color)=>add(new T.CylinderGeometry(top,r,h,12,1,false,-Math.PI),0,y,0,color);
  add(new T.CylinderGeometry(.119,.119,.598,18,1,true,-Math.PI),0,-.052,0,0xffffff,0,true);
  cap(-.353,.104,.119,.033,rubber);cap(.261,.119,.105,.031,orange);
  cap(.297,.105,.058,.045,orange);cap(.327,.058,.046,.017,rubber);
  cap(.371,.04,.038,.071,gold);cap(.403,.043,.043,.023,rubber);
  box(0,-.029,-.128,.189,.832,.052,rubber);
  box(0,-.385,-.027,.24,.037,.222,steel);
  for(const y of [-.331,.237])cap(y,.125,.125,.025,steel);
  box(.052,.424,.014,.224,.025,.069,rubber);
  box(.078,.459,.018,.218,.018,.054,orange);
  add(new T.CylinderGeometry(.057,.057,.05,12),.003,.36,.061,steel,Math.PI/2);
  add(new T.CylinderGeometry(.045,.045,.006,12),.003,.36,.089,0xcac2a1,Math.PI/2);
  box(.007,.371,.094,.007,.035,.006,0x392615);
  for(let j=-2;j<=2;j++){
    const angle=j*.71;
    box(.003+.036*Math.sin(angle),.36+.036*Math.cos(angle),.093,.006,.006,.004,j>0?0x7e2914:rubber);
  }
  const path=new T.CatmullRomCurve3([[-.03,.386,.005],[-.132,.36,0],[-.168,.27,0],[-.168,.06,.012],
    [-.151,-.043,.035],[-.147,-.076,.105]].map(a=>new T.Vector3(...a)));
  add(new T.TubeGeometry(path,10,.018,5,false),0,0,0,rubber);
  add(new T.CylinderGeometry(.062,.024,.131,8),-.147,-.076,.165,rubber,Math.PI/2);
  const m=new T.InstancedMesh(finish(),new T.MeshPhongMaterial({vertexColors:true,map,shininess:26,
    specular:0x332a21,emissive:0x1d0b02,emissiveMap:map}),4);
  m.name='Wall suppression units';m.receiveShadow=true;scene.add(m);
  return m;
}
