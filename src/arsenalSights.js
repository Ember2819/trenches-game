// The short sight is an open window. The marksman's sight forms its image
// on the rear glass. Reserve the pupil in depth before rendering the tube,
// so its long, narrow bore never masks the already magnified scene.
function pane(geometry,y,z){
  const material=new T.ShaderMaterial({
    vertexShader:glassMaterial.vertexShader,fragmentShader:glassMaterial.fragmentShader,
    uniforms:{...optic,kind:{value:primary},brightness:{value:0},transmission:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  });
  const lens=new T.Mesh(geometry,material);
  lens.position.set(0,y,z);lens.name='Coated lens';lens.renderOrder=6;root.add(lens);
  return lens;
}
function reflex(){
  const y=62,z=-84;
  // Two bent shoulders carry a replaceable window. Leave a gap above
  // the recessed emitter and round off the roof over the glass.
  railSeat();
  const contour=[[-19,49],[-19,66],[-18.3,72],[-16,76],[-11,78],[-5,78.8],[5,78.8],[11,78],[16,76],[18.3,72],[19,66],[19,49]];
  const lip=contour.map(([x,y])=>[x*.864,49+(y-49)*.91]);
  cross([...contour,...lip.reverse()],z,14.6,0x373c3f,.49);
  const inset=contour.map(([x,y])=>[x*.86,49+(y-49)*.915]);
  cross([...inset,...contour.map(([x,y])=>[x*.81,49+(y-49)*.88]).reverse()],z-.9,8.8,ink,.25);
  box(ink,0,47,-80,37,8,51,2.1);
  box(park,0,49,-69,16,5,22,.81);
  box(dark,0,51,-70,10,2.6,11,.53);
  box(0x414844,0,52.43,-69,5,1.8,4,.49);
  for(const s of sides){
    box(blued,s*15,48,-72,6.5,14,25,1.65,-.17);
    socket(s*18.8,48,-69);
    screw(s*11,51,-98,2.36,'y');
    screw(s*11,46,-54.6,2.17,'z');
    // Two sealed membrane keys on the exposed ramp under the emitter.
    const rake=-.927;
    mould(ink,s*6,35.5,-55,10.45,9.3,3.75,1.27,rake);
    mould(park,s*6,36.95,-53.9,8.2,7.4,1.74,.85,rake);
    mould(0xc9c6b6,s*6,37.98,-53.21,4.63,1.06,.37,.11,rake);
    if(s>0)mould(0xc9c6b6,s*6,37.98,-53.21,1.04,4.62,.38,.11,rake);
  }
  box(0x141617,0,46.4,-54.5,13.5,4,.96,.39);
  box(gunmetal,0,46.4,-53.9,8.38,.82,.34,.16);
  box(amber,0,46.7,-53.63,1.16,2.63,.27,.12);
  for(let j=0;j<4;j++)box(park,-6+j*4,77.82,-76.22,1.85,.74,1.13,.33);
  turned([[23,0,park],[23,5.6,blued],[22.4,7.1,blued,.019,.66],[17,7.1,park,.018,.66],[16,6,ink]],
    {axis:'x',y:48,z:-85,flutes:14,n:56});
  cyl(ink,23.17,48,-85,4.4,.8,'x',16);
  box(edge,23.6,48,-85,.64,6.55,1.3,.21,.64);
  print(-19.16,62,-84,10.5,4.72,['A-6'],'#c0c3b9');
  print(0,76.3,-76.56,13,2.6,['R  ·  0 6'],'#b1aba0',null,0,'z');
  finishPart(sight);
  return pane(new T.PlaneGeometry(33,26.6),y,z);
  function railSeat(){
    slab([[49,24],[102,24],[102,30],[91,39],[91,46],[61,46],[61,39],[49,30]],28,park,1.04);
    for(const s of sides){
      box(ink,s*13,24,-77,6,8.6,51,.87,0,0,s*.23);
      box(ink,s*14,35,-76,1.26,9,21,.51);
      box(blued,s*14.66,35,-76,.72,6,17,.28);
      for(const z of [-57,-97])socket(s*16.4,25.3,z,3.75);
    }
  }
}
function scope(){
  const y=74,blackout=0x090b0b,pitch=0x292b2e,titanium=0x4e4e49;
  // Soft ocular rim and an inset, blackened field stop.
  turned([[39.4,22.8,ink],[39.4,25.3,black],[38.7,26,black],[35,26,black],[33,25.3,pitch],
    [31.6,24.4,blackout],[31.6,22.3,blackout],[37,22.3,ink],[39.4,22.8]],{y,n:72,mat:poly,grain:.2});
  turned([[33,22.38,blackout],[33,24.3,park,.024],[32.3,25,park,.017],[30,25,ink],[29.7,24.3,ink],[29,24.3,blued],
    [28.6,24.95,pitch],[22,24.95,pitch],[21.6,24.3,ink],[20.4,24.3,blued],[20,24.75,pitch],[-16,24.75,park,.018],
    [-16.7,24.13,pitch],[-18,24,ink],[-43,24,park],[-50,22.6,park],[-64,16.9,pitch],[-212,16.9,pitch],[-218,18,pitch],
    [-247,23,park],[-253,23.7,pitch],[-282,23.7,blued,.025],[-282.8,23,ink],[-283,21,blackout],
    [-272,20.5,blackout]],{n:56,y});
  turned([[-272,20.6,0x1b1034],[-274.8,17,0x1b1034],[-276.9,11,0x1b1034],[-278,5,0x1b1034],[-278.2,0]],{n:56,y,mat:poly,grain:.05});
  turned([[30,22.5,blackout],[35,22.15,park],[35.7,22,ink],[35.7,21.43,blackout],
    [35.4,21.1,blackout],[31,21.1,ink],[30.6,20.76,blackout],[29.2,20.76,blackout],
    [28.9,21.35,park],[28.5,21.35,ink],[28.5,22.5]],{n:72,y});
  cyl(blackout,0,y,28.84,24.35,.53,'z',72);
  // A recessed, grooved lip around the ocular. The soft rubber carries
  // one coloured alignment mark and the moulding breaks near the seam.
  turned([[39.21,24.8,black],[39.62,24.6,black],[39.64,24.18,ink],[39.35,24.05,ink],
    [39.53,23.81,park],[39.58,23.6,black],[39.24,23.37,ink]],{n:72,y,mat:poly,grain:.3});
  for(const s of sides){
    for(let j=0;j<9;j++){
      const a=s*(1.28+j*.063);
      mould(black,24.1*sin(a),y+24.1*cos(a),39.6,.76,1.9,.45,.21,0,0,-a);
    }
  }
  // Dioptre index, witness paint and ribs on the magnification collar.
  turned([[19.3,24.6,park],[18.4,25.6,pitch,.013,.63],[9,25.6,park,.015,.63],[8.2,24.5]],{y,n:120,flutes:30});
  turned([[-17.2,24,ink],[-18.2,26.7,park,.02,1.6],[-31.5,26.7,blued,.017,1.6],
    [-32.8,24,ink],[-34,24.7,pitch],[-39,24.7,ink],[-39.7,24]],{y,n:120,flutes:20,land:1.24});
  for(const [z,r,c] of [[-40.6,24.35,0x837557],[-43,24.06,ink],[-255,24,ink],[-260,23.96,titanium]])
    cyl(c,0,y,z,r,1.18,'z',48);
  turned([[-277.4,23.5,ink],[-277.4,24,ink],[-278.6,24,ink],[-278.6,23.5,ink]],{n:48,y});
  const arm=-2.33;
  box(pitch,-34*sin(arm),y+34*cos(arm),-24.7,9,23,13,2.24,0,0,arm);
  cyl(park,-43*sin(arm),y+43*cos(arm),-24.7,6.2,14,'z',16);
  screw(-43*sin(arm),y+43*cos(arm),-17.4,3.83,'z');
  for(const s of sides){
    for(let i=0;i<6;i++){
      const a=s*(.19+i*.26);
      box(i===3?0xe5bb71:0xcdcdc5,24.99*sin(a),y+24.99*cos(a),-11,1.18,.87,i===3?8.4:4.9,.23,0,0,-a);
    }
  }
  for(const [z,r,h,d] of [[37,26,.74,3],[25,25.1,.83,5],[1,24.92,.81,11]]){
    box(0xe7d8ac,0,y+r,z,1.97,h,d,.24);
  }
  mould(ink,0,y+24,39.6,3.26,2.53,.48,.22);
  mould(0x83b584,0,y+24.24,39.85,1.77,.87,.27,.12);
  // Twin split rings, torque screws, riser and a captive lever.
  for(const z of [-82,-191]){
    turned([[12,16.5,ink],[12,19.8,blued,.021],[11.1,20.62,pitch],[-11.1,20.62,blued,.021],[-12,19.8,black],[-12,16.5]],
      {z,y,n:40});
    for(const s of sides){
      for(const d of sides)box(park,s*21.1,y+d*4.6,z,11,8.2,23.6,1.07);
      for(const t of [-6,6]){
        cyl(ink,s*22,y+8.76,z+t,3.5,.82,'y',16);
        screw(s*22,y+9.33,z+t,2.95,'y');
      }
    }
    cross([[-12,35],[12,35],[13,48],[21,58],[21,64],[14,64],[-14,64],[-21,64],[-21,58],[-13,48]],z,24,park,1.12);
    for(const s of sides)socket(s*16,35,z);
  }
  slab([[58,29],[205,29],[206,36],[193,41],[176,41],[169,38],[106,38],[100,41],[68,41],[58,37]],30,pitch,.95);
  for(const s of sides){
    box(park,s*14.4,29,-132,5.18,8,144,.81,0,0,.21*s);
    for(const z of [-82,-191])socket(s*17.5,32,z,4.1);
  }
  box(ink,-18.3,36,-112,5,10,36,1.88,.04,.12);
  print(-15.14,33.5,-151,35,5,[primary===7?'RANGE   5×':'RANGE   3×'],'#b4afa0');
  // Turrets share a three-piece elevation drum. Index strokes use
  // independent intervals to keep the large witness marks legible.
  const z=-132;
  turned([[24,16.6,ink],[20,20,pitch],[17,20.8,pitch],[-17,20.8,park],[-20,20,pitch],[-24,16.6]],{z,y,n:40});
  for(const axis of ['x','y']){
    const o={axis,z,y};
    turned([[35,0,pitch],[35,9.4,pitch],[34.6,11,blued],[34.3,12.8,park,.017,.99],[27,12.8,blued,.018,.99],
      [26.7,12,pitch],[26.1,12.4,pitch],[22,12.4,ink],[21.9,11.7,ink],[20.8,11.7,edge],[20.6,12.8,park],[20,13.3,pitch],[13,13.3]],
      {...o,n:84,flutes:21});
    for(let j=0;j<28;j++){
      const a=PI*j/14,l=j%4?2.1:3.8,r=12.57;
      if(axis==='y')box(nickel,r*cos(a),y+23.9,z+r*sin(a),.65,l,.71,.09,0,-a);
      else box(nickel,23.9,y+r*cos(a),z+r*sin(a),l,.65,.73,.1,a);
    }
  }
  cyl(black,-19,y,z,11.8,10,'x',28);
  for(let i=0;i<6;i++)cyl(i%2?park:ink,-24-i,y,z,12,1,'x',24);
  screw(-29.6,y,z,8.13);
  print(0,y+35.16,z,16,8,['↶ UP','  0.1 MIL'],'#b7ae97',null,0,'y');
  print(35.16,y,z,16,8,['  R ↷','0.1 MIL'],'#b7ae97');
  finishPart(sight);
  const stop=new T.Mesh(new T.CircleGeometry(21.45,72),new T.MeshBasicMaterial({colorWrite:false}));
  stop.name='Exit pupil';stop.position.set(0,y,29.44);stop.renderOrder=-20;root.add(stop);
  return pane(new T.CircleGeometry(21.45*7,72),y,29.56);
}
