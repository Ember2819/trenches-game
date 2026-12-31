// Only the carrier and its machined face reciprocate inside the fixed port.
function action(){
  if(compact){
    box(park,14,1,-94.5,3,13.5,85,.8);
    box(gunmetal,15.7,1,-112,1.8,11,46,.74);
    for(let j=0;j<5;j++)box(ink,16.6,.94,-97-3.2*j,.75,8,1.34,.31,.16);
    cyl(ink,16.72,.95,-124,2.44,.51,'x',14);
    box(0x9a9284,16.4,-4.42,-116,.62,.66,34,.23);
  }else{
    box(dark,12,1,-131,2,17,111,.31);
    box(park,15,2,-131,5,15.7,111,1.25);
    box(blued,17.5,1,-130,1,10.4,91,.41);
    box(0x81786a,17.9,.4,-141,.6,.78,62);
    for(const z of [-172,-165])cyl(ink,18,1,z,2,1,'x',12);
    for(let j=0;j<7;j++)box(ink,18.1,2,-100-j*3,1.2,10,1.4,.44,.31);
  }
  finishPart(bolt);
}

// A deep blue-black upper telescopes into a polymer lower. The guide rods
// run alongside the receiver and remain visible through the open stock.
function viper(){
  const blue=0x3c4248,grey=0x4e555b,coal=0x282b2c;
  const contour=[[-16,-16],[13,-16],[12,9],[8,17],[-13,17],[-18,10],[-18,-11]];
  cross(contour,-70,176,blue,1.8);
  cross([[-18,8],[17,8],[17,12],[13,18],[-13,18],[-18,13]],-68,163,grey,.93);
  // The exposed carrier passes behind a real cut in the starboard shell.
  box(ink,12.9,0,-95,1.4,20,114,.32);
  for(const [u,v] of [[-13,89],[137,157]])box(blue,15.1,.21,-(u+v)/2,5.5,20,v-u,1.52);
  box(blue,15,-7.9,-113,5.4,3.8,55,.72);
  rail(2,142,22,park);
  // Sloped top of the magwell, enlarged front hinge and swept trigger bow.
  slab([[-14,-20],[0,-37],[8,-48],[27,-52],[79,-52],[88,-58],[98,-58],[98,-32],[136,-32],
    [142,-46],[154,-40],[159,-25],[158,-11],[-14,-11]],26,coal,1.37,0,poly);
  for(const s of sides){
    slab([[-9,-17],[1,-36],[9,-39],[15,-26],[71,-26],[81,-32],[124,-32],[147,-41],[155,-29],[155,-13],[-4,-13]],
      4.8,park,.81,s*13.1,poly);
    box(ink,s*16,-12,-68,3.7,2.6,161,.76);
    box(blue,s*15.7,-15.3,-67,1.7,2.12,155,.56);
    socket(15.5*s,-20,-6,3.6);socket(s*15.5,-23,-141,3.9);
    socket(13.3*s,-34,-66,2.68);
    box(ink,s*13.6,-37,-39,2.8,15.3,18,1.23);
    mould(park,s*14.7,-35,-86,4.4,11.8,14,1.96);
    for(let i=0;i<5;i++)mould(gunmetal,s*17,-31.4-i*1.7,-86,.97,.85,10,.35);
    recess(s,15.83,3,-3,10,8);
    recess(s,15.57,86,-21,32,5);
    for(let j=0;j<4;j++)recess(s,15.56,110+j*7,-24,4.4,9,.29);
    socket(17.9*s,2,-143,3.33);
    if(s>0){
      slab([[86,-7],[90,-6],[90,9],[85,8],[79,-3]],5.45,park,1.12,19.2);
      for(let j=0;j<2;j++)recess(1,17.92,20+j*27,1,19,8);
    }else{
      recess(-1,18.06,62,4,109,9);
      box(park,-19.2,3.6,-107,6.8,8.2,19,1.43);
      cyl(blued,-25,4,-111,3.7,11,'x');
      mould(ink,-32,3,-105,12,12,29,3.3,.12,0,.14);
      for(let j=0;j<7;j++)box(blue,-38.1,3,-96-j*3.1,1.7,8,1.27,.54,.28);
      screw(-32,9,-111,2.56,'y');
    }
  }
  print(-18.16,-5,-61,70,5.9,['V I P E R    /    9 × 19    —    0462'],'#c0b9aa');
  print(-13.4,-44,-66,19,7,[' V–09 ',' 32 RD '],'#a59f8e');
  print(-15.89,-21,-38,32,6,['2   •••   1'],'#d2894e');
  print(-17.01,-66,-114,30,7,['9MM   /   B7'],'#a7acac');
  print(17.99,2,-68.5,19,5,['VIPER'],'#bcbbae');
  scuff(-18.11,3.9,-61.6,111,10.3,2165);
  scuff(17.97,1.29,-112,49,18,4221);
  // Slotted back cap with a steel sling eye and release behind the sight.
  cross([[-19,-19],[-13,-24],[13,-24],[19,-19],[19,13],[13,19],[-13,19],[-19,13]],18.6,15,ink,1.4);
  box(blue,0,8,27,30,15,5,1.55);
  box(dark,0,13,30,17,7,4,1.34);
  for(let j=0;j<5;j++)box(blue,0,10+j*1.24,32,13,.77,1,.28);
  // The quick release has a witness stripe, two exposed retaining pins
  // and an inset number panel. The pivot sits between the stock rails.
  box(ink,0,18.87,19,21,1.41,6.86,.57);
  box(amber,0,19.63,19,7,.33,1.9);
  box(park,0,-7,26.56,24,12,2.16,.71);
  print(0,-7,27.74,19,7,['V 9 · 0 4 6 2'],'#dab783','#252627',0,'z');
  for(const j of [-1,1]){
    cyl(black,9.8*j,17.31,11,3.7,3.41,'y',18);
    screw(j*9.8,19,11,2.53,'y');
    for(let i=0;i<4;i++)box(ink,j*10,17.78,-i*9.5-6,2.46,1.86,4.53,.52);
  }
  for(const s of sides){
    socket(s*19.4,9,18,4.1);
    screw(s*11,7.5,29.8,2.2,'z');
    box(ink,20*s,-9,11,10,13,57,2.44);
    box(blued,s*20,-9,97,7.1,10,164,2.1);
    box(black,s*20,-3.82,95,4.5,1.1,124,.44);
    for(let j=0;j<4;j++)box(ink,s*20,-3.5,44+j*27,4.5,1,6,.21);
    box(park,s*20,-9,35,10.41,13.4,10,2.05);
    socket(s*25.3,-9,28,3.5);
    socket(s*25,-9,3,3.5);
    // An open triangle connects each guide to the rubberised butt.
    slab([[-189,-51],[-175,-45],[-138,-12],[-156,-8],[-188,-31]],10.5,park,1.9,14*s,poly);
    mould(ink,17*s,-9,166,15,20,48,3);
    socket(s*24.6,-9,172);
  }
  cable(ink,2.55,[[-20,5,17],[-29,8,15],[-33,8,17],[-32,3,28],[-26,1,30],[-19,4,26]]);
  slab([[-210,-77],[-201,-83],[-191,-82],[-176,4],[-179,9],[-193,9]],37,coal,3,0,poly);
  mould(ink,0,-36,201,37,93,13,4.7,-.179);
  for(let i=0;i<12;i++)mould(black,0,-74+i*6.9,214.3-i*1.26,35,4.2,4,1.34,-.179);
  socket(-18.6,-68,201,3.51);
  // Integral can. The front end exits an open, heat-shielded shroud.
  turned([[-138,18,black],[-250,18,black],[-256,19.6,ink],[-268,19.6,gunmetal,.026],
    [-269,20.7,park,.017,1.1],[-284,20.7,blue,.02,1.1],[-285,19.4,ink],
    [-288,19.4,blued],[-289,20,0x34363a],[-378,20,gunmetal,.026],[-379,19,black],
    [-381,18.8,blue],[-382,20.2,blue,.016,.62],[-403,20.2,park,.018,.62],[-405,19,ink],
    [-405,17.2,blued,.014],[-408,16.5,ink],[-408,9.7,park],[-411,8,edge,.03],
    [-411,5.3,dark],[-390,5.2,dark],[-390,0]],{n:60,flutes:12});
  for(const z of [-293,-296,-368,-373,-376])cyl(ink,0,0,z,20.17,1.3,'z',40);
  for(let j=0;j<10;j++){
    const a=j*.2*PI;
    box(ink,18.85*cos(a),18.85*sin(a),-328,2.9,3.1,65,.84,0,0,a);
    cyl(ink,12*cos(a),12*sin(a),-408,1.5,1,'z',8);
  }
  turned([[-142,16,park],[-147,22,ink],[-153,25,coal],[-165,26,coal],
    [-258,26,coal],[-267,24,ink],[-269,20,park]],{n:36,mat:poly});
  for(let j=0;j<11;j++){
    const u=159+9.2*j;
    turned([[-u+2.7,25.3,ink],[-u+2,27,park],[-u+1.2,27.45,park],[-u-1.2,27.45,coal],[-u-2.8,25.3,ink]],{n:24,mat:poly});
  }
  mould(ink,0,24,-218,26,10,91,2.7);
  mould(black,0,29,-218,19,4,73,1.8);
  for(let j=0;j<5;j++)mould(blue,0,31,-224-j*4,16,1.2,2,.45);
  mould(ink,0,-33,-257,26,26,14,3,.29);
  mould(ink,0,-24,-244,24,10,31,2.8);
  lightPod(33,9,-281);
  cable(ink,1.7,[[33,10,-243],[34,17,-231],[29,23,-223],[17,30,-217],[9,29,-215]]);
}

// Long two-tone monocoque with a folding hinge, raised cheek rest,
// recessed charging slot and extended ventilated handguard.
function kestrel(){
  const cacao=0x675644,stone=0xcfb99a,bronze=0x76614b;
  const top=[[-20,11],[20,11],[20,15],[14,22],[9,24],[-9,24],[-14,22],[-20,15]];
  cross(top,-220,468,dust,.87);
  box(earth,0,23,-223,19,4,459,.5);
  rail(-1,449,29,paint);
  // Four separate webs leave the action visible through the port.
  cross([[-20,-18],[11,-18],[11,14],[-20,14]],-99,222,stone,1.1);
  for(const [u,v] of [[-12,92],[182,210]])box(dust,15,0,-(u+v)/2,10,31,v-u,.94);
  box(clay,15,-12,-137,10,10,94,.71);
  box(ink,11,2,-137,2,20,99,.6);
  // Raked lower with a chamfer around the rear takedown pin.
  slab([[-11,-16],[-10,-27],[7,-37],[13,-47],[28,-52],[80,-52],[92,-64],[100,-64],[100,-31],
    [171,-31],[171,-48],[181,-45],[194,-23],[194,-13]],27,earth,1.5,0,poly);
  slab([[-4,-14],[0,-25],[13,-31],[76,-31],[91,-36],[171,-36],[189,-27],[198,-14]],32,clay,1.1,0,poly);
  for(const s of sides){
    box(clay,s*18,-15,-107,6,6,223,1.2);
    box(earth,s*19,-12.7,-109,3.16,2.3,218,.53);
    box(earth,s*14,-38,-39,2.13,19,29,.55);
    socket(s*16,-22,-16,4.4);socket(s*16,-27,-170,4.45);
    socket(s*13.5,-39,-67,2.63);
    for(const u of [8,45,192])socket(s*20,6,-u,3.48);
    box(park,s*17,-34,-90,4.2,10,17,1.75);
    for(let j=0;j<5;j++)box(blued,s*19.5,-37.2+j*1.65,-90,1,1.02,13,.41);
    // Front latch, the two matching torx bolts and a folded retaining clip.
    slab([[182,-27],[199,-28],[206,-21],[206,7],[196,13],[184,12]],4,clay,1.14,20*s);
    for(const y of [-19,5])socket(22.3*s,y,-194,4.52);
    recess(s,22.26,194,-6,14,8);
    if(s>0){
      slab([[80,-10],[94,-6],[94,10],[89,11],[82,9]],9.6,clay,.91,21.7);
      box(edge,26.52,1,-92,1,14,1.4,.26);
      recess(s,20.06,60,2,18,9);
    }else{
      recess(s,20.05,128,4,104,11);
      box(0x404143,-20.42,4,-124,.86,7.3,78,.39);
      box(park,-22,4,-160,6,8.6,20,.87);
      cyl(ink,-32,4,-162,4.5,20,'x',16);
      cyl(park,-41,4,-162,6.45,11,'x',16,5.6);
      cyl(ink,-46.7,4,-162,5,.82,'x',16);
      screw(-47,4,-162,3.2);
      for(let j=0;j<3;j++)cyl(ink,-39-j*2.2,4,-162,6.49,.82,'x',14);
      box(ink,-17,-27,-91,4.2,23,9,1.34,.18);
      box(park,-19,-20,-90,5,12,13,1.19);
      for(let j=0;j<6;j++)box(gunmetal,-21.7,-24+j*1.62,-90,1,.82,9,.31);
    }
  }
  print(-20.2,-7.8,-105,96,5.1,['K E S T R E L      /      7.62 × 51       ·      08–3457'],'#302920');
  print(-20.17,3.3,-61,22,8,[' K 7 6 '],'#47382c');
  print(-16.16,-24,-51,47,5.9,['SAFE     •     FIRE'],'#4d3929');
  print(-17.3,-54,-132,33,16,['K–76   /  20','LOT 91B-42'],'#3a3129');
  print(20.15,-6.5,-48,59,6,['M O D.  7    |    08–3457'],'#463729');
  scuff(-20.13,4,-128,108,12.4,3311);
  scuff(20.13,2,-137,90,18,2616);
  // Two dowels through the raised lip. A keeper plate lies behind the
  // back of the rail, fastened separately to the hinged stock.
  box(earth,0,22,8.5,22,3.1,11,1.14);
  for(const s of sides){
    screw(s*6.51,23.86,9.22,2.74,'y');
    box(clay,s*11,16,20,8,4,9,1.1);
    if(s<0)print(-20.12,-4.72,-22,25,7,['8 4   –   7 B'],'#342a20');
    for(let j=0;j<3;j++)box(earth,s*15.81,18.87,-20-j*14,3.21,1.5,5.54,.55,0,0,-s*.84);
  }
  // Pivot pin, latch and the lock pawl at the heel of the receiver.
  box(cacao,0,-1,17,42,47,13,2.1);
  cyl(park,18,-2,22,8.3,47,'y',24);
  cyl(ink,18,21,22,7.45,2,'y',18);
  screw(18,22,22,4.3,'y');
  for(const y of [-18,10])cyl(clay,18,y,22,9.35,14.6,'y',24);
  mould(earth,0,-5,36,40,51,25,3.8);
  mould(ink,-20,3,30,8,23,18,2.6);
  for(let j=0;j<7;j++)box(park,-24,10-j*2.3,31,1.26,1.36,13,.46);
  // Adjustable comb and open heel, with the inner extension showing
  // through the notch below the cheek piece.
  slab([[-188,-31],[-110,-26],[-80,-29],[-39,-26],[-39,14],[-188,14]],37,clay,2.8,0,poly);
  slab([[-202,-25],[-63,-17],[-55,8],[-68,22],[-175,22],[-201,9]],45,dust,3.35,0,poly);
  slab([[-197,-6],[-71,-3],[-61,9],[-71,17],[-178,17],[-192,8]],47,bronze,2.14,0,poly);
  slab([[-296,-88],[-270,-92],[-235,-66],[-217,-33],[-144,-30],[-144,-16],[-207,4],[-271,8]],35,earth,2.65,0,poly);
  slab([[-295,-82],[-270,-84],[-241,-35],[-231,-27],[-200,-16],[-208,13],[-268,15]],39,dust,2.34,0,poly);
  mould(ink,0,-37,285,43,110,19,4.3,-.257);
  for(let j=0;j<13;j++)mould(black,0,-82+j*7.4,306-j*1.96,36,4.5,5,1.36,-.257);
  for(const s of sides){
    socket(s*19,-13,49,4.3);socket(s*22.7,-12,173,5);
    cyl(park,s*20,-21,254,12.7,3.3,'x',28);
    cyl(ink,s*22,-21,254,7.6,1.1,'x',22);
    cyl(0x65645c,s*22.5,-21,254,4,1.2,'x',16);
    cyl(ink,s*23,-21,254,2.26,.7,'x',12);
    recess(s,19.56,-231,-5,29,9);
    for(let j=0;j<3;j++)recess(s,19.6,-268-j*2,-46-j*7,19,4.4);
  }
  print(-23.62,5,122,33,9,['B–04'],'#d6c29f');
  // Full-length spine over the free barrel. Gaps between the struts reveal
  // the barrel, with short rounded mortises through the lower reinforcement.
  cyl(ink,0,0,-339,11.3,268,'z',24);
  cyl(park,0,12,-356,5.9,308,'z',18);
  cross([[-21,-12],[-16,-20],[-10,-23],[10,-23],[16,-20],[21,-12],[18,-10],[-18,-10]],-328,246,clay,.73);
  for(const s of sides){
    box(dust,s*18,-6.3,-329,5.1,15.4,247,.93);
    for(let j=0;j<7;j++){
      const z=-211-38*j;
      box(stone,s*18,6,z,4.1,15.5,14,1.05,.29);
      if(j<6)recess(s,20.6,-z+15,-6.8,23,6.4);
    }
    box(clay,s*18,12,-328,4.7,5,245,1.06);
    for(const u of [221,432])socket(s*20.74,-8,-u,3.35);
    // Inset grip panels widen the fore-end where it meets the glove.
    mould(cacao,s*22,-2,-302,6,29,108,2.05);
    for(let j=0;j<14;j++)mould(earth,s*25,-2,-255-7.2*j,5.9,28,4.42,1.27,.14);
  }
  mould(earth,0,-24,-300,26,8,124,1.8);
  for(let j=0;j<11;j++)mould(clay,0,-28,-252-j*9.4,24,2.7,4.4,.76);
  mould(ink,0,32,-321,18,3.8,72,1.5);
  for(let j=0;j<7;j++)mould(park,0,34,-328-j*3.64,16,1.15,1.9,.44);
  lightPod(37,6,-407);
  cable(ink,1.79,[[37,6,-370],[36,13,-362],[30,22,-359],[21,30,-361],[12,32,-354],[8,32,-345]]);
  // Folded front post with a hooded gas block and a three-chamber brake.
  box(park,0,32,-429,26,8,44,1.84);
  cyl(park,0,34,-442,6.7,32,'x',18);
  for(const s of sides){box(black,s*9,38,-426,5.8,9,34,1.52,.06);socket(s*16,34,-442)}
  cyl(park,0,0,-462,18.7,25,'z',16);
  box(park,0,11,-467,19,23,26,2.1);
  cyl(black,0,14,-484,6.65,14,'z',16);
  turned([[-463,11.8,ink],[-475,11.8,edge,.02],[-478,10.2,park],[-579,10.2,ink],[-580,9.4,park],
    [-603,9.4,edge,.02],[-605,12.6,ink],[-612,12.6,gunmetal],[-614,14.6,park],[-623,14.6,ink],
    [-623,7.4,dark],[-681,7.4,park],[-681,4.1,ink],[-621,4.1]],{n:26});
  for(let j=0;j<4;j++)cyl(blued,0,0,-622-j*19,14.7,7.5,'z',16);
  for(const s of sides)box(park,0,s*11,-652,15,6.9,62,1.11);
  cyl(ink,0,0,-683,9,3.8,'z',24);cyl(dark,0,0,-685,4.7,.9);
}
