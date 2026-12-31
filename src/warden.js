// Warden 12. A slide-action police gun: twin bars, a tube under the barrel
// and a saddle of spare shells on the flank. The fore-end, both bars and
// the breech block are one moving part, so the hand really works the action.
function warden(){
  root.name='Warden 12';
  sight.name='Ghost ring';
  const park=0x3b3f3f,steelDark=0x2b2e2f,deep=0x131516,black=0x1a1c1d,rubber=0x232627,
    grain=0x2b2f30,satin=0x64665f,bright=0x9b988c,tape=0x8a7a5b,cream='#d4cfbd',white=0xe4e0cf;
  const moulded=(p,w,c,b,x=0)=>slab(p,w,c,b,x,poly,.005);
  const tube=-27,line=47;

  // One loose shell travels between the belt and the loading port. It is
  // kept in the magazine slot of the rig, so the reload carries it by hand.
  function held(){
    shell(0,0,0);
    finishPart(mag);
    const center=new V(0,0,0);
    ejected.prepare(mag,center,.031,.0106);
    return center;
  }

  function action(){
    // Block and extractor in the port, then the bars down either side.
    box(satin,12.6,5,-96,7,17,74,1.2);
    box(bright,16.3,5,-98,1,13,66,.5);
    box(deep,16.9,8.6,-122,.8,4,24,.5);
    cyl(deep,16.9,1,-78,3.4,.8,'x',16);
    for(const s of sides)box(satin,s*13.3,tube+8,-224,2.6,8.4,148,.6);
    box(satin,0,-17,-96,22,3,68,.8);
    // Ribbed fore-end with a flat for the heel of the palm and two raised
    // stops, so a gloved hand cannot run onto the barrel.
    const y=tube+3,rows=[[-236,17,17,y,black],[-239,23,22,y,black],[-246,27.6,25.4,y,rubber],[-252,28,26,y,rubber]];
    for(let i=0;i<11;i++){
      const z=-256-i*10.4;
      rows.push([z,25.4,24,y,rubber],[z-2,23.6,22.4,y,deep],[z-4,23.6,22.4,y,deep],[z-6,25.4,24,y,grain]);
    }
    rows.push([-371,25.4,24,y,rubber],[-376,28.4,26,y,rubber],[-383,28,25.6,y,black],[-388,23,22,y,black],[-390,17,17,y,deep]);
    skin(rows);
    for(const s of sides){
      mould(black,s*25,y+1,-312,3,15,104,1.4);
      for(let j=0;j<9;j++)mould(grain,s*26.7,y+1,-270-j*10.5,1,13,3,.5,.32);
    }
    // Cloth tape, wound by hand and frayed at the end.
    for(let j=0;j<3;j++){
      const z=-363-j*4.2;
      cross(Array.from({length:18},(_,i)=>{const a=i*PI/9;return [27.4*Math.sign(cos(a))*Math.abs(cos(a))**.72,y+25.6*Math.sign(sin(a))*Math.abs(sin(a))**.72]}),
        z,4.4,j%2?tape:0x7d6e50,.4,poly);
    }
    finishPart(bolt);
  }

  function receiver(){
    // Milled billet with a rolled crown. The port is a real opening on the
    // right and the belly is cut away over the lifter.
    const crown=[[-17.5,-6],[17.5,-6],[17.5,12],[15.5,18],[11,22],[4.6,24],[-4.6,24],[-11,22],[-15.5,18],[-17.5,12]];
    cross(crown,6,56,park,1.2);
    cross(crown,-154,44,park,1.2);
    cross([[-17.5,-6],[8,-6],[8,16],[11,22],[4.6,24],[-4.6,24],[-11,22],[-15.5,18],[-17.5,12]],-77,112,park,1.1);
    slab([[21,14],[133,14],[133,21],[21,21]],6,park,.7,12.4);
    slab([[20,-24],[134,-24],[134,-6],[20,-6]],6,park,.8,14.5);
    slab([[20,-24],[134,-24],[134,-6],[20,-6]],6,park,.8,-14.5);
    slab([[-22,-24],[56,-24],[56,-5],[-22,-5]],35,park,1.2);
    slab([[148,-40],[176,-40],[176,-5],[148,-5]],35,park,1.3);
    box(deep,7.4,4,-77,1.2,21,110,.2);
    // Lifter, hinged at the back and resting under the block.
    box(satin,0,-21.4,-100,21,2.4,84,.7,.035);
    box(deep,0,-11,-102,23,2,92);
    for(const s of sides){
      recess(s,17.4,26,-2,60,3.4);
      pin(s*17.6,-16,4,3.9);pin(s*17.6,-17,-52,3.5);
      box(steelDark,s*17.7,-23.4,-60,1.2,1.4,160,.4);
      for(const z of [-150,-166])cyl(satin,s*17.7,14,z,2.4,.8,'x',14);
    }
    slab([[62,-6],[66,-8],[130,-8],[134,-6],[134,-4],[62,-4]],1.6,satin,.4,17.6);
    // Trigger group with a cross-bolt safety, red when it is live.
    moulded([[-10,-23],[-4,-33],[8,-43],[13,-51],[28,-54],[70,-54],[84,-50],[90,-34],[90,-23]],25,black,1.6);
    moulded([[23,-73],[37,-81],[69,-82],[84,-76],[91,-65],[92,-44],[85,-44],[84,-62],[78,-72],[67,-76],[39,-75],[27,-70]],14,black,1.1);
    for(const s of sides){
      cyl(satin,s*12.8,-40,-78,4.3,3.4,'x',18);cyl(s<0?0xa82f20:deep,s*14.6,-40,-78,3.2,.6,'x',16);
      pin(s*13.2,-37,-18,3.2);pin(s*13.2,-37,-60,2.7);
    }
    // Drilled rail stub over the breech, holding the rear ring.
    rail(6,76,30.6,steelDark);
    print(-17.86,6,-104,64,8,['WARDEN 12'],cream);
    print(17.86,8,-9,32,6,['WM–12'],cream);
    print(17.86,-14.6,-104,54,4.6,['12 GA  2¾  ·  CYL BORE'],'#a8a496');
    patina(-17.7,14,-60,110,12,5561);patina(17.75,-15,-90,108,16,6110);
    patina(17.7,9,-3,40,20,2027);patina(17.75,4,-160,30,28,771);
  }

  // Five spares on the port side, brass uppermost, in a worn elastic keeper.
  function saddle(){
    slab([[34,-22],[156,-22],[160,-18],[160,8],[156,12],[34,12],[30,8],[30,-18]],3.4,black,1,-19.4,poly);
    for(let j=0;j<5;j++){
      const z=-47-j*23.6;
      if(j!==3)shell(-31.4,-4,z,'y');
      turned([[7,10.4,rubber],[6,12.4,rubber],[-13,12.4,rubber],[-14,10.4,deep]],{axis:'y',x:-31.4,y:-2,z,n:22,mat:poly});
      mould(rubber,-24,-5,z,8,20,17,2);
    }
    for(const u of [36,154])pin(-21.6,-5,-u,3.4);
  }

  function barrel(){
    turned([[-164,14.4,steelDark],[-182,14.4,steelDark],[-186,12.2,park],[-596,11.2,park,.02],[-600,11.6,satin,.04],[-604,11.2,satin,.04],
      [-604.6,10,deep],[-604,9.3,deep],[-560,9.3,deep],[-560,0]],{n:36});
    turned([[-170,13.6,steelDark],[-500,13.6,park,.01],[-502,15.2,steelDark,.03],[-528,15.2,steelDark,.03],[-534,12,deep],
      [-541,12,satin,.05],[-546,9,satin],[-546,0]],{y:tube,n:36,flutes:0});
    for(let j=0;j<8;j++)cyl(deep,0,tube,-505-j*3,15.35,1,'z',36);
    // Shared clamp, sling loop and torch beside the magazine cap.
    slab([[474,-34],[494,-34],[494,6],[474,6]],32,steelDark,1.6);
    for(const s of sides){pin(s*16.2,-13,-484,3.8);box(deep,s*16.4,-1,-484,.7,1.4,17,.2)}
    lightPod(32,-14,-478);
    cable(deep,1.6,[[32,-14,-438],[29,-6,-424],[20,2,-414],[13,6,-402],[9.4,9.4,-386],[9.2,9.6,-300],[9.2,9.6,-196],[4,13.2,-184]]);
    for(const z of [-372,-262])turned([[z,13.2,rubber],[z-1,14,rubber],[z-6,14,rubber],[z-7,13.2,rubber]],{n:28,mat:poly});
    mould(rubber,0,13.6,-189,13,3.4,26,1.4);
    cable(satin,1.7,[[-15,-22,-490],[-23,-24,-490],[-27,-31,-487],[-26,-37,-481],[-19,-37,-477],[-15,-31,-477]]);
    // Ventilated rib stub and the blade inside its two ears.
    slab([[538,10],[546,22],[560,30],[590,30],[594,10]],15,steelDark,1.3);
    slab([[566,29],[588,29],[582,line+.2],[578,line+.2]],3,deep,.3);
    box(white,0,line-1.6,-576.4,2.2,2.6,.7,.3);
    for(const s of sides)slab([[560,28],[591,28],[588,45],[583,53],[575,53],[567,42]],2.2,park,.6,s*9.2);
  }

  function stock(){
    // Fixed synthetic stock with a pistol wrist, stippled on both flanks.
    skin([[-33,11,17,-20,black],[-42,13.4,17,-18,black],[-52,15.9,19,-17,rubber],[-59,15.7,17,-18,rubber],
      [-68,15.8,16.5,-19,rubber],[-77,16.3,16.8,-17,black],[-86,17.9,18,-13,black],[-99,18,19,-6,rubber],
      [-113,17.8,20,2,rubber],[-131,17.1,21,13,rubber],[-143,17,21.4,20,black],[-148,17.3,22,22,black],[-150,14,18,22,deep],[-150.4,.01,.01,22,deep]],true);
    for(const s of sides){
      moulded([[-30,-131],[-14,-140],[16,-92],[14,-86],[6,-85],[-3,-89]],2.7,grain,1,s*16.5);
      for(let j=0;j<9;j++)mould(deep,s*18,-92-j*4.65,-9.6+j*3.16,1.2,1.9,12,.5,.39);
    }
    cross([[-17.5,-22],[17.5,-22],[17.8,12],[14,19],[6,22],[-6,22],[-14,19],[-17.8,12]],27,14,black,1.4,poly);
    moulded([[-34,-24],[2,-34],[4,-22],[-22,-20],[-32,-16]],26,black,2);
    skin([[32,16.6,20,-1,black],[38,18,21,-2,rubber],[64,16.6,19,-7,rubber],[104,17.6,24,-13,rubber],[150,19.2,33,-21,rubber],
      [196,20.4,43,-29,rubber],[226,20.8,49,-34,rubber],[229,21,49.6,-34.4,satin],[232,21.4,50,-34.6,deep],[246,21,49.6,-35,deep],[249,18,46,-35,deep],[249.4,.1,.1,-35,deep]].reverse());
    for(const s of sides){
      for(let j=0;j<7;j++)mould(deep,s*(19.6+j*.18),-22-j*2,150+j*7.4,2,22,3.2,.8,.3);
      pin(s*17.4,-5,48,3.6);
    }
    cable(satin,2,[[-15,-44,196],[-22,-52,196],[-22,-60,200],[-14,-64,205],[-6,-62,206]]);
    print(-20.4,-33,212,26,8,['04'],cream);
  }

  function ring(){
    slab([[12,31],[42,31],[42,37],[36,40],[18,40],[12,37]],24,steelDark,1.1);
    turned([[3.4,6.3,deep],[3.4,9.2,deep],[2.4,10,park,.03],[-2.6,10,park,.03],[-3.4,9.2,deep],[-3.4,6.3,deep],[3.4,6.3,deep]],{y:line,z:-26,n:40});
    box(steelDark,0,38.6,-26,8,5,7,.8);
    for(const s of sides){
      slab([[14,36],[40,36],[36,54],[30,59],[24,59],[18,54]],2.4,steelDark,.7,s*13);
      cyl(satin,s*15.4,45,-27,4,2.4,'x',18);cyl(deep,s*16.8,45,-27,2.2,.5,'x',6);
      screw(s*8.4,41,-36,2.2,'y');
    }
    trim();
    // Replaceable aperture, seated in a stepped shoulder. A thin rubbed
    // edge leads into the unchanged black throat of the ghost ring.
    turned([[3.1,6.45,deep],[3.71,6.52,park],[3.95,6.94,steelDark],[3.95,7.78,park,.021],
      [3.66,8.12,deep],[3.32,8.38]],{y:line,z:-26,n:40});
    for(const s of sides){
      box(steelDark,s*10.4,45,-26,4.9,4.7,5.4,.72);
      for(let j=-3;j<=3;j++){
        const a=j*.31;
        box(park,s*15.4,45+4*sin(a),-27+4*cos(a),2.18,.47,.66,0,-a);
      }
    }
    // Windage scale, with a separate fixed index on the rail below.
    box(deep,0,34.86,-11.98,18.8,4.08,.95,.44);
    for(let j=-5;j<=5;j++)box(!j?white:j%2?satin:bright,j*1.51,34.91,-11.45,.41,j%2?1.34:2.41,.27);
    box(0xd29243,0,31,-2.96,.87,2.53,.56,.15);
    // The two clamp screws come through the back wall of the rail foot.
    for(const s of sides){
      cyl(deep,s*4.32,27.7,-2.72,2.03,.71,'z',16);
      cyl(satin,s*4.32,27.7,-2.41,1.51,.58,'z',12);
      box(deep,s*4.32,27.7,-2.07,2.42,.62,.24,0,0,0,s*.6);
    }
    finishPart(sight);
    const lens=pane(new T.PlaneGeometry(.02,.02),line,-26);
    lens.visible=false;
    return lens;
  }

  mag.position.set(0,tube+14,-104);
  controls();
  const magCenter=held();
  action();
  receiver();saddle();barrel();stock();
  trim();
  // A ribbed crown plate continues from the rail to the stock, held
  // down by a captive screw recessed into the rear of the plate.
  box(deep,0,24.03,14,8.8,.45,31,.21);
  box(steelDark,0,24.4,14,7.66,.66,29.6,.31);
  turned([[1,0,park],[1,2.1,satin],[.73,2.38,deep],[.73,2.89,black],[.25,3]],{axis:'y',y:24.1,z:22,n:18});
  box(deep,0,25.12,22,3.65,.21,.7,0,.53);
  for(let j=0;j<5;j++)box(black,0,24.75,3.4+2.24*j,6,.42,1.24,.19);
  // The rim and crimp of each shell catch separate bands of light.
  for(const j of [0,1,2,4]){
    const o={axis:'y',x:-31.4,y:-4,z:-47-j*23.6,n:24};
    turned([[31,10.81,0x754421],[30.81,11.04,0xc9924d],[30.46,10.81]],o);
    turned([[20.6,10.12,0xa76b39],[20.2,10.32,0xdeac60],[19.5,10.31,0x84522b],[19.33,10.12]],o);
  }
  finishPart(root);
  selector.visible=false;
  const glass=ring();
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,well:mag.position.clone(),
    port:new V(18.4,5,-88),muzzle:new V(0,0,-606)};
}
