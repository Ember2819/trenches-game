// Pressed frames around the two acrylic lights. The seal sits proud
// of both the window and the fastener line on the outside of the skin.
function windowSeal(z){
  function loop(x,w,h,r){
    const pts=[];
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const a=(i+j*.25)*pi*.5;
      const u=(i===0||i===3?w-r:r-w)+r*Math.cos(a);
      const v=(i<2?h-r:r-h)+r*Math.sin(a);
      pts.push([s*x,1.967+v,z-s*u]);
    }
    pts.push(pts[0]);return pts;
  }
  fittings.panel([loop(1.334,.449,.404,.085),loop(1.357,.438,.392,.084),
    loop(1.361,.427,.38,.084),loop(1.347,.404,.358,.071),loop(1.34,.392,.344,.068)],
    [s,0,0],0x515449,0,(j,i)=>[.19,1.21,1.16,.36,.13][j]*(i<10?1:.64));
  for(const q of sides)for(let i=-1;i<=1;i++){
    const y=1.969+.393*q,u=z+i*.29;
    fittings.tube([s*1.358,y,u],[s*1.364,y,u],.009,paintedEdge,0,5);
  }
}
// The lower bogie wraps the door sill, with two recessed wheel centres,
// a retaining clip and a sacrificial wear strip just above the foothold.
function slideGear(){
  const copper=0x9d6036;
  for(const z of [1.481,2.954]){
    fittings.box(s*1.337,.858,z,.093,.137,.239,trim);
    fittings.box(s*1.388,.874,z,.013,.088,.201,dark);
    for(const q of sides){
      const Z=z+q*.067;
      fittings.tube([s*1.386,.875,Z],[s*1.408,.875,Z],.033,edge,0,8);
      fittings.tube([s*1.407,.875,Z],[s*1.417,.875,Z],.017,copper,0,6);
    }
    fittings.box(s*1.381,.932,z,.027,.013,.266,0x818274);
  }
  for(let j=0;j<16;j++){
    const z=-.467+j*.062;
    fittings.box(s*1.477,.494,z,.183,.009,.012,0x575953);
  }
  for(const q of sides){
    const z=q*.473;
    fittings.box(s*1.583,.482,z,.013,.017,.112,0xc89e4e);
    fittings.tube([s*1.142,.746,z],[s*1.339,.746,z],.052,trim,0,8);
    fittings.tube([s*1.328,.746,z],[s*1.357,.746,z],.024,aluminum,0,7);
    // The inner edge of the track curves up in front of the guide roller.
    const xs=[1.074,1.118,1.213,1.314];
    for(const x of xs)fittings.box(x*s,.888,z*2.19,.019,.029,.081,edge);
  }
  // Curved latch guard and the worn red safety pin.
  for(const q of sides){
    const Z=1.452+q*.162;
    fittings.tube([s*1.338,1.394,Z],[s*1.412,1.423,Z],.012,edge);
    fittings.tube([s*1.412,1.423,Z],[s*1.407,1.504,Z],.012,edge);
    fittings.tube([s*1.407,1.504,Z],[s*1.336,1.515,Z],.012,edge);
  }
  fittings.tube([s*1.401,1.45,1.372],[s*1.414,1.45,1.372],.025,0xa9391f,0,8);
  fittings.box(s*1.415,1.46,1.38,.006,.009,.038,0xdab692,0,-.71);
}
slideGear();
