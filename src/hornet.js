// Hornet 9. A roller-locked machine pistol in pressed sheet steel. The
// cocking tube runs above the barrel and the irons sit on the receiver itself.
function hornet(){
  root.name='Hornet 9';
  sight.name='Drum sight';
  const press=0x34373a,fold=0x3e4245,seam=0x1d1f20,black=0x17191a,rubber=0x222425,
    satin=0x5d605f,bright=0x8f8d84,white=0xd9d6c8,red=0xb23a26;
  const moulded=(p,w,c,b,x=0)=>slab(p,w,c,b,x,poly,.004);
  const tubeY=30.5,line=58;

  // The magazine follows the taper of the round. Plates share one arc, so
  // the ribs stay parallel through the bend.
  function curved(){
    const rows=[];
    for(let i=0;i<=9;i++){
      const t=i/9,y=20-174*t,bend=-27*t*t;
      rows.push([y,bend,.31*t]);
    }
    for(const s of sides){
      const wall=[...rows.map(([y,b])=>[-b-16.4,y]),...rows.slice().reverse().map(([y,b])=>[-b+16.4,y])];
      slab(wall,3,press,.7,s*9.4);
      for(const t of [-8.6,0,8.6]){
        const rib=[...rows.slice(2).map(([y,b])=>[-b+t-1.9,y]),...rows.slice(2).reverse().map(([y,b])=>[-b+t+1.9,y])];
        slab(rib,1.6,fold,.5,s*11.05,steel,.05);
      }
      slab([[-15,18],[-15,27],[4,31],[15,29],[15,18]],2.4,satin,.5,s*8.4);
      for(let j=0;j<5;j++){
        const [y,b]=rows[3+j];
        cyl(seam,s*11,y-4,b+13,1.7,.5,'x',10);
      }
    }
    for(const s of sides){
      const edge=[...rows.map(([y,b])=>[-b+s*15.4-1.5,y]),...rows.slice().reverse().map(([y,b])=>[-b+s*15.4+1.5,y])];
      slab(edge,19,press,.6);
    }
    slab([[-14,16],[-14,19],[14,19],[14,16]],16,seam,.4);
    slab([[8,-153],[46,-146],[48,-153],[10,-161]],25,black,1.7);
    slab([[11,-151],[44,-145],[45,-149],[12,-155]],27,fold,.8);
    finishPart(mag);
    for(const s of sides){
      const r=4.85;
      turned([[14,0,0x88796a],[14,r*.4,0x6e502d],[14,r*.45,0xc69a52],[14,r-.2,0xe9bc73],[12.6,r,0x79592f],
        [11.4,r-.9,0xdcaa5e],[10.4,r,0xb18344],[-4,r-.23,0xb28244],[-6.3,4,0xe4b975],[-7,3.95,0xa3653c],
        [-13,2.4,0x955838],[-15,0]],{x:s*r*.92,y:s>0?29:23,n:12});
    }
    finishPart(cartridge);cartridge.visible=false;
    const center=new V(0,-62,-8);
    ejected.prepare(mag,center,.09,.0125);
    return center;
  }

  function carrier(){
    box(satin,15.4,3,-101,3.4,15,72,.9);
    box(bright,17.1,3,-108,1,9.6,46,.4);
    for(let j=0;j<4;j++)box(seam,17.5,3,-86-j*3.4,.6,8,1.3,.2,.2);
    cyl(seam,17.6,3,-124,2.1,.5,'x',12);
    finishPart(bolt);
  }
  // The folding handle rides in the left slot of the cocking tube. It is
  // pinned behind the notch on an empty gun and slapped free.
  const charge=group(root,0,tubeY,-258);charge.name='Charging handle';
  function handle(){
    box(satin,-9,1,0,14,6.4,8.6,1.3);
    cyl(fold,-14,1.5,0,4.2,9,'y',14);
    moulded([[-6,-3],[7,-3],[10,1],[8,6],[-7,6],[-9,2]],25,rubber,1.7,-29);
    for(let j=0;j<5;j++)box(seam,-22-j*3.6,7,-.6,1.5,1,13,.3,0,0,0,poly);
    cyl(satin,-42,1.4,-.4,4.7,1.4,'x',14);
    finishPart(charge);
  }

  function receiver(){
    // Pressed shell: broad at the bolt, waisted under the cocking tube.
    const shape=[[-17,-19],[17,-19],[18.2,-14],[18.2,11],[15.6,18],[12.8,21],[12.8,36],[9,42],[4,44],[-4,44],
      [-9,42],[-12.8,36],[-12.8,21],[-15.6,18],[-18.2,11],[-18.2,-14]];
    cross(shape,16,30,press,1.4);
    // Two walls and a floor leave the ejection port open to the carrier.
    cross([[-18.2,-14],[-17,-19],[11,-19],[11,17],[12.8,21],[12.8,36],[9,42],[4,44],[-4,44],[-9,42],[-12.8,36],
      [-12.8,21],[-15.6,18],[-18.2,11]],-72,148,press,1.2);
    slab([[-2,-18],[63,-18],[63,18],[-2,18]],6,press,.7,15.2);
    slab([[134,-18],[146,-18],[146,18],[134,18]],6,press,.7,15.2);
    slab([[60,-18],[136,-18],[136,-7],[60,-7]],6,press,.7,15.2);
    slab([[60,13],[136,13],[136,18],[60,18]],5.4,press,.6,15);
    box(seam,11.4,3,-98,.8,20,78,.2);
    // Rolled lip along the bottom edge of the port.
    box(fold,18.6,-7,-98,1.5,1.7,75,.5);
    for(const s of sides){
      // The long pressed flutes that keep the sheet from buckling.
      for(const [u,v,w,h] of s<0?[[72,4,122,7.4],[72,-8.4,122,3.2]]:[[28,4,56,7.4],[70,-12.4,120,2.8]]){
        recess(s,18.1,u,v,w,h);
      }
      slab([[4,25],[136,25],[139,28],[136,33],[4,33],[1,29]],1.2,fold,.5,s*13);
      slab([[7,26.4],[134,26.4],[136,28.6],[133,31.4],[7,31.4],[5,29]],.9,seam,.3,s*13.7);
      pin(s*17.6,-14,-3,3.4);pin(s*17.6,-14,-140,3.4);
      box(fold,s*17.7,-18.6,-72,2,2,150,.6);
    }
    // Trigger housing in moulded polymer, with the bullet pictograms.
    moulded([[-16,-15],[-12,-29],[2,-39],[8,-47],[24,-53],[79,-53],[88,-60],[95,-60],[95,-33],[101,-22],[101,-15]],28,black,1.6);
    moulded([[24,-72],[38,-80],[70,-82],[84,-76],[90,-66],[90,-52],[97,-52],[97,-73],[87,-84],[72,-89],[36,-87],[22,-79]],14,black,1.1);
    for(const s of sides){
      moulded([[-12,-19],[-8,-28],[6,-34],[84,-34],[95,-26],[95,-19]],2.2,rubber,.7,s*14.4);
      pin(s*15,-26,-60,2.7);
      // Fire mode markings: one white round, one red, then a red burst.
      for(const [j,[u,v,c]] of [[14,-27,white],[21,-41,red],[29,-48,red]].entries())
        for(let k=0;k<(j===2?3:1);k++)box(c,s*15.72,v+k*2.1,-u,.3,1.2,4.4,.4);
    }
    // Magwell collar and the paddle behind it.
    for(const s of sides){
      slab([[98,-52],[101,-57],[139,-57],[142,-51],[142,-16],[98,-16]],3.8,press,.8,s*13.4);
      slab([[102,-48],[138,-48],[138,-24],[102,-24]],1,fold,.5,s*15.5);
      box(fold,s*13.4,-55.5,-120,5.2,3.4,45,1);
    }
    box(press,0,-36,-141,24,42,3.6,.8);box(press,0,-37,-98.6,24,36,3.4,.8);
    box(seam,0,-20,-120,22,3,38);
    slab([[86,-52],[92,-52],[93,-73],[89,-80],[85,-78],[86,-66]],15,fold,.9);
    print(-18.62,-8,-20,34,5.2,['HORNET 9'],'#bdbab0');
    print(-14.35,-54,-120,30,5,['9 × 19   30 RD'],'#8f8c84');
    print(18.7,-12,-23,30,5,['H9 — 00318'],'#a9a69c');
    patina(-18.36,9.8,-70,128,9,8812);patina(18.36,9.6,-28,52,9,341);
    patina(-15.4,-36,-120,38,30,5127);patina(15.4,-36,-120,38,30,95);
  }

  function rear(){
    // End cap with the retracting stock: two rails, a latch and a thin butt.
    cross([[-18,-20],[18,-20],[18.6,12],[13.4,21],[13.4,35],[9,41],[-9,41],[-13.4,35],[-13.4,21],[-18.6,12]],35,12,black,1.5,poly);
    moulded([[-46,-16],[-40,-19],[-39,14],[-45,17]],30,rubber,1.3);
    cyl(fold,0,4,46,9,5,'z',24);cyl(seam,0,4,49,6.2,1,'z',20);
    for(const s of sides){
      box(satin,s*21.4,8,62,5.4,9.4,212,1.5);
      box(fold,s*24.3,8,62,.8,4,206,.3);
      for(let j=0;j<4;j++)box(seam,s*24.6,8,8+j*32,.6,4.4,8,.4);
      slab([[-30,-6],[-20,-6],[-18,16],[-30,16]],6,black,1.2,s*22,poly);
      pin(s*25,5,25,3);
    }
    slab([[-176,-64],[-166,-70],[-160,-62],[-162,-8],[-158,8],[-162,18],[-173,18],[-177,4]],34,black,2.4,0,poly);
    moulded([[-184,-68],[-175,-70],[-173,16],[-181,20],[-186,8]],36,rubber,2.6);
    for(let j=0;j<11;j++)mould(seam,0,-60+j*7,184.4,33,2.6,2.4,.7);
  }

  function catchPlate(){
    // The stock catch rides on the end cap, just above the guide rails.
    // The thumb pad overhangs a shallow recess in the moulding.
    trim();
    mould(seam,0,26,41,20.7,14,1.1,1.1);
    mould(fold,0,26,41.6,19.4,12.8,1.3,.6);
    mould(black,0,26,42.2,16.4,10.5,.7,.3);
    mould(press,0,26.6,43,13.6,8.8,2.5,.93);
    for(let j=-2;j<=2;j++)mould(j===2?satin:fold,0,26.7+1.48*j,44.3,11.9,.83,.93,.28);
    for(const s of sides){
      cyl(seam,s*9.8,32.7,41,1.6,.94,'z',12);
      cyl(satin,s*9.8,32.7,41.5,.96,.32,'z',10);
    }
    print(0,36.1,41.16,12.6,2.43,['H9 · 00318'],'#60615b',null,0,'z');
  }

  function front(){
    // Cocking tube, then the slim barrel with its three lugs and thread cap.
    turned([[-146,13.2,press],[-292,13.2,press],[-294,12.6,seam],[-300,12.6,fold,.03],[-302,11.4,seam],[-302,0]],{y:tubeY,n:30});
    slab([[166,-2.4],[264,-2.4],[264,2.6],[166,2.6]],1.4,seam,.3,-12.9);
    for(const [u,v] of [[168,7],[262,4]])recess(-1,13.2,u,tubeY+v*.6,7,v);
    turned([[-140,11.6,fold],[-280,11.6,fold],[-284,9.2,satin],[-318,9.2,satin,.04],[-319,8.4,seam],[-322,8.4,seam],
      [-322.4,9.4,satin,.05],[-346,9.4,press,.05],[-348,8.2,seam],[-348,4.7,black],[-332,4.6,black],[-332,0]],{n:30});
    for(let j=0;j<3;j++){const a=j*2*PI/3+.52;box(satin,10.4*cos(a),10.4*sin(a),-326,3.4,4.4,7,.7,0,0,a)}
    for(let j=0;j<4;j++)cyl(seam,0,0,-335-j*3,9.55,.8,'z',28);
    // Full tropical handguard, oval and deeply ribbed below the palm.
    const rows=[[-147,19,17,-5,black],[-152,25,22,-7,rubber],[-160,27,23,-7,rubber]];
    for(let i=0;i<9;i++){
      const z=-166-i*10.6;
      rows.push([z,26.8,22.8,-7,rubber],[z-2,24.6,20.6,-7,seam],[z-4,24.6,20.6,-7,seam],[z-6,26.8,22.8,-7,black]);
    }
    rows.push([-263,26.6,22.6,-7,rubber],[-270,24,20,-6,rubber],[-276,17,16,-4,black],[-277,8,8,-2,seam]);
    skin(rows);
    mould(rubber,0,13,-214,22,12,112,4);
    for(const s of sides){mould(black,s*20,8,-214,8,9,108,3);pin(s*24.6,8.5,-164,3)}
    // Torch in the nose of the guard, as on the entry pattern.
    turned([[-262,10,rubber],[-277,10.6,black],[-279,12.4,rubber],[-291,12.4,rubber,.02,.7],[-293,11.4,seam],[-292,10.6,seam],[-290,0]],
      {y:-20,n:32,flutes:10,mat:poly});
    cyl(0x9aa8ad,0,-20,-291.4,10,1,'z',24);
    mould(red,-23,-10,-250,3,7,12,1.2);
    // Front sight tower and hood around a square post.
    slab([[296,16],[304,42],[308,48],[318,48],[322,40],[324,16]],15,press,1.1);
    turned([[7.4,11.8,fold],[7.4,13,press],[6,13.6,fold,.05],[-6,13.6,fold,.05],[-7.4,13,press],[-7.4,11.8,seam],[7.4,11.8,seam]],
      {y:line,z:-312,n:36});
    slab([[309,44],[315,44],[313.4,line+.1],[310.6,line+.1]],2.3,seam,.2);
    box(white,0,line-1.3,-309.9,1.5,1.5,.5,.2);
    box(satin,0,45.4,-303,8,2,4,.6);
  }

  // Rotary drum with an open ring. The front hood fills the ring exactly
  // when the eye is on the line.
  function irons(){
    slab([[-13,42],[-9,48],[13,48],[17,43]],25,press,1);
    cyl(fold,0,48,-1,12,4,'y',28);
    turned([[7,7.1,seam],[7,10.2,seam],[5.6,11.2,fold,.02],[-3.4,11.2,fold,.02],[-5,10.2,press],[-5,7.1,seam],[7,7.1,seam]],
      {y:line,z:-1,n:40});
    for(const s of sides){
      slab([[-7,46],[8,46],[7,61],[3,66],[-3,66],[-7,60]],2.2,press,.6,s*12.3);
      screw(s*13.6,55,0,2.6);
    }
    trim();
    // Retaining ring and spanner holes on the ocular side. The bore
    // stays at 7.1 mm all the way through the drum.
    turned([[6.9,7.3,seam],[7.4,7.42,fold],[7.44,7.76,press],[7.2,7.94,seam],
      [7.17,8.24,press],[7.41,8.42,press],[7.41,9.7,fold,.013],[7.1,9.93,seam],[6.8,9.93]],{y:line,z:-1,n:40});
    for(const s of sides){
      cyl(black,s*9,58,6.42,.79,.18,'z',10);
      // Raised supports for the drum spindle, with two pale inserts.
      box(press,s*7.8,49.2,7.4,4.7,4,3.2,.55);
      box(white,s*7.8,49.5,9,1.46,1.46,.32,.15);
    }
    const slope=-Math.atan(2/3);
    box(seam,0,44.98,11.23,19.4,3.92,.79,.32,slope);
    for(let j=-5;j<=5;j++)box(!j?white:j%2?satin:bright,j*1.48,44.98,11.75,.42,j%2?1.21:2.19,.3,0,slope);
    box(red,0,47.2,11.13,.81,2.14,.45,.13);
    finishPart(sight);
    const lens=pane(new T.PlaneGeometry(.02,.02),line,-1);
    lens.visible=false;
    return lens;
  }

  mag.position.set(0,-47,-118);
  controls();
  const magCenter=curved();
  carrier();handle();
  grip();receiver();rear();front();catchPlate();
  finishPart(root);
  const glass=irons();
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,charge,well:mag.position.clone(),
    port:new V(18.6,3,-104),muzzle:new V(0,0,-352)};
}
