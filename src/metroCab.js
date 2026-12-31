  // The two cabs have different depths. Keep the desk just below the
  // wipers and fit the chair between it and the staff door in both.
  const cabPanes=[];
  function windscreen(x,y,z,w,h){
    cabPanes.push([...pt(x,y,z),w*.5,h*.5,Math.round(si),Math.round(co),true]);
  }
  function driveStand(body,front){
    const wall=-body+.054,desk=0x707b7c,seatBack=0x385562;
    const seatZ=front?-1.3:-.862;
    box(0,2.104,-body*.5,2.89,.117,body,0xb1aa9b);
    // The staff door has a small smoked light and grab rails on both sides.
    box(0,1.401,wall,.834,1.388,.018,0x576264);
    box(0,1.51,wall+.018,.656,.628,.029,iron);
    panel(0,1.51,wall+.036,.587,.562,0x1f3437,GLASS);
    sign(board[4],0,1.072,wall+.013,.4,.088,.06);
    for(const s of sides){
      box(s*1.28,1.478,-.059,.186,1.221,.19,coal);
      box(s*.465,1.436,wall+.015,.061,1.373,.057,chrome);
      box(s*1.18,1.497,wall+.048,.152,1.349,.207,0x737875);
    }
    box(.344,1.089,wall+.055,.129,.032,.027,chrome);
    box(-.817,1.538,wall+.071,.517,.811,.11,0x7b817b);
    panel(-.817,1.56,wall+.128,.458,.67,0x252f30);
    for(let i=0;i<8;i++){
      const h=1.806-i*.069;
      for(let j=0;j<3;j++)panel(-.952+.137*j,h,wall+.131,.096,.036,j===1?0x787565:iron);
      if(i<5)panel(-.952,h,wall+.132,.029,.019,i===2?signal:0x6bc98a,STEEL,i===2?.96:.56);
    }
    // Driver's chair, tubular grab handle and stitched vinyl bolsters.
    box(.604,.861,seatZ,.478,.218,.471,seatBack);
    box(.604,1.178,seatZ-.179,.504,.719,.137,seatBack);
    box(.604,1.591,seatZ-.17,.381,.207,.157,0x233039);
    for(const s of sides){
      const x=.604+.204*s;
      box(x,1.207,seatZ-.101,.081,.568,.103,0x5d747e);
      box(.604+.258*s,1.172,seatZ-.177,.018,.54,.055,0x96a4a6);
      box(.604+.258*s,1.166,seatZ-.117,.02,.164,.037,iron);
      box(x,1.084,seatZ+.067,.059,.064,.264,coal);
      rod([x,1.374,seatZ-.182],[x,1.631,seatZ-.182],.014,chrome,5);
    }
    for(let i=0;i<5;i++)panel(.604,1.061+i*.076,seatZ-.109,.297,.01,black);
    box(0,.899,-.208,2.62,.236,.56,desk);
    box(0,1.013,-.205,2.644,.047,.596,coal);
    // Two instrument cases, a brake handle and the radio on its cradle.
    for(const s of sides){
      box(.558+.325*s,1.116,-.226,.446,.187,.218,0x30383a);
      for(let i=0;i<4;i++)panel(.558+.325*s,1.07+.029*i,-.115,.319,.011,black);
    }
    box(-.519,1.111,-.278,.414,.199,.35,slate);
    box(-.526,1.213,-.268,.39,.049,.108,black);
    rod([-.21,1.031,-.38],[-.174,1.222,-.31],.018,chrome,6);
    rod([-.246,1.222,-.31],[-.111,1.222,-.31],.034,0x862517,6);
    for(let i=0;i<6;i++)panel(-.66+i*.052,1.142,-.099,.028,.022,i===1?signal:0x465b55,STEEL,i===1?.79:.021);
    // A lip on the instrument housings, a strip of annunciators, and the
    // driver's rolled sun shade. These read through the quarter lights.
    for(const s of sides){
      box(.558+.325*s,1.204,-.224,.479,.025,.239,0x788e8e);
      panel(.558+.325*s,1.113,-.114,.138,.021,chrome);
    }
    for(let j=0;j<5;j++)box(-1.079+j*.078,1.059,-.322,.053,.031,.071,
      j===2?signal:0x86cbad,STEEL,j===2?.876:.381);
    rod([.09,1.979,-.074],[1.116,1.979,-.074],.049,slate,8);
    box(.612,1.922,-.087,.924,.116,.023,0x414441);
    box(.612,1.86,-.087,.931,.016,.026,chrome);
    // The emergency strip remains lit on the interrupted circuit.
    const x=front?.422:-.512,z=wall+.374;
    box(x,2.052,z,.91,.088,.197,coal);
    box(x,2.012,z,.817,.049,.146,front?coldLight:brassLight,STEEL,1.57);
    lampAt(x,1.933,z,front?coldLight:brassLight,1.91,.33,1.7,.13,.26);
    lampAt(.53,1.524,-.347,0xd9f5ff,.74,.13,1.31,.07,.14);
    box(-.761,2.032,-.383,.991,.087,.149,iron);
    for(let j=0;j<4;j++)panel(-1.069+.17*j,2.031,-.306,.047,.024,j===1?signal:0x56c995,STEEL,1.26);
  }
