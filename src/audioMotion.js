  for(let k=0;k<3;k++){
    const shift=buffer('shift'+k,.38),grip=buffer('grip'+k,.32);
    // Webbing draws tight, the pouch meets the vest and the contents settle.
    // The glove hits first, then drags across a rough lip in shorter strokes.
    const tug=.054+rand()*.052;
    impulse(shift,tug,.163,.32,68,525);
    ring(shift,tug,.124,.065,157,68);
    impulse(grip,0,.087,.42,104,1320);
    impulse(grip,.005,.051,.13,610,4880);
    ring(grip,.003,.079,.081,212,113);
    for(let j=0;j<36;j++){
      const t=j/36,swish=Math.sin(Math.PI*t)*(.39+.77*rand());
      impulse(shift,.255*t+rand()*.02,.064,.061*swish,130,720+rand()*1000,3.2);
      const at=.019+.214*t+rand()*.023;
      impulse(grip,at,.053,.121*swish,228,1010+rand()*1310,3.9);
      if(rand()<.58)impulse(grip,at,.009,.127*swish,1170,5500);
    }
    for(let j=0;j<3;j++){
      const at=tug+.024+j*.071+rand()*.028,v=.86-.23*j;
      impulse(shift,at,.032,.172*v,265,3510);
      ring(shift,at,.031,.044*v,703+320*rand(),421);
      ring(shift,at+.003,.042,.021*v,1930+600*rand(),1610);
    }
    // A short, unvoiced exhale. Filter turbulent air through two broad
    // resonances which fall as the mouth relaxes. No periodic oscillator.
    const air=buffer('exhale'+k,.51+k*.085);
    let low=0,mid=0,high=0,upper=0,pressure=0,wind=0;
    for(let j=0;j<air.length;j++){
      const t=j/air.length,x=rand()*2-1;
      pressure+=.0027*(x-pressure);
      const a=(638-267*t-34*k)*tau/hz,b=(1190-256*t+53*k)*tau/hz;
      mid+=a*(x-low-.29*mid);low+=a*mid;
      upper+=b*(x-high-.31*upper);high+=b*upper;
      wind+=.18*(mid+.37*upper+.022*x-wind);
      const env=Math.min(1,t*(6+2*k))*(1-t)**1.33*(1+8*pressure);
      air[j]=.054*env*wind;
    }
  }
  for(let k=0;k<2;k++){
    // The hook skates over a few nylon ribs before the band parts. The
    // two loose ends flick back against the sleeves at different times.
    const tie=buffer('snip'+k,.2),snap=.044+k*.012;
    for(let j=0;j<8;j++){
      const u=j/8,at=snap*(1-(1-u)**1.42);
      impulse(tie,at,.006,.148+.15*u,1260,11600,4);
      ring(tie,at,.005,.049,2360+840*u,1730);
    }
    impulse(tie,snap,.014,.58,920,14200);
    impulse(tie,snap+.001,.038,.53,270,4800);
    ring(tie,snap,.021,.167,1820,740);
    ring(tie,snap+.001,.013,.115,3940,2770);
    for(let j=0;j<2;j++){
      const at=snap+.021+.043*j+rand()*.012,v=1-.48*j;
      impulse(tie,at,.024,.255*v,640,7420);
      ring(tie,at,.032,.114*v,996,451);
      impulse(tie,at,.077,.25*v,176,1145);
    }
    for(let j=0;j<tie.length;j++)tie[j]=.36*Math.tanh(tie[j]/.36);
  }
  // Helmet hinge dragging into a sprung catch. The small converter whine
  // on power-up sits under the much louder mechanical contact.
  for(const on of [true,false]){
    const visor=buffer(on?'visorOn':'visorOff',.29),lock=on?.079:.059;
    stamp(visor,0,metal,3.264,.078,1.33,.83);
    impulse(visor,0,.046,.21,170,2370);
    ring(visor,.002,.052,.046,414,227);
    for(let j=0;j<6;j++)impulse(visor,j*lock/6,.018,.095,780,4790);
    stamp(visor,lock-.006,metal,2.478,.071,.38,on?.88:1.09);
    impulse(visor,lock,.059,.41,163,1920);
    ring(visor,lock,.085,.119,on?332:483,on?129:237);
    ring(visor,lock,.029,.054,1760,1240);
    impulse(visor,lock+.033,.072,.17,62,820);
    if(on){
      ring(visor,lock+.009,.19,.007,3880,5320);
      impulse(visor,lock+.008,.162,.009,2320,7890,3);
    }
    // A much smaller, rubber-covered pressure switch on the handguard.
    // Reverse the weight of the dome snap and return on release.
    const lamp=buffer(on?'lampOn':'lampOff',.14),back=on?.049:.032;
    for(const at of [0,back]){
      const hard=on===(at===0),v=hard?1:.43;
      stamp(lamp,at,metal,.664,.044,2.6*v,hard?1.18:.91);
      impulse(lamp,at,.013,.33*v,1350,9750);
      impulse(lamp,at+.001,.038,.23*v,270,2080);
      ring(lamp,at,.024,.079*v,hard?1240:880,hard?735:468);
      ring(lamp,at+.001,.042,.056*v,343,168);
    }
  }
  // Distant four-cylinder set at about 1500 rpm. Vary each firing,
  // exciting a low exhaust resonance and a more diffuse fan/air band.
  // Its narrow bandwidth needs only a quarter of the normal sample rate.
  const engine=bank.generator=context.createBuffer(1,67920,12000);
  const motor=engine.getChannelData(0);
  let stroke=0,fire=0,low=0,mid=0,air=0,wind=0;
  for(let i=0;i<motor.length;i++){
    if(--stroke<=0){stroke=236+(rand()*9|0);fire=.57+.43*rand()}
    const x=rand()*2-1;
    mid+=.057*(fire*(1+2*x)-low-.37*mid);low+=.057*mid;
    air+=.21*(x+2.7*fire-wind-.44*air);wind+=.21*air;
    motor[i]=.022*mid+.004*air+.004*fire*x;
    fire*=.947;
  }
  sealLoop(engine);
  for(let k=0;k<2;k++){
    // A failing ballast re-strikes erratically on mains half-cycles.
    const arc=buffer('arc'+k,.61);
    for(let j=0;j<52;j++){
      const at=j*.01,hot=j<7+k*8||j>27&&j<42-k*6;
      if(rand()>(hot?.9:.08))continue;
      const v=.5+.5*rand();
      impulse(arc,at,.009,.065*v,1370,11200);
      ring(arc,at,.019,.021*v,720,576);
      ring(arc,at,.04,.013*v,197,197);
    }
    // A loose fragment gives way across the street, then a shower of
    // grit trails off under the longer diffuse return.
    const grit=buffer('settling'+k,.86);
    impulse(grit,.007,.21,.23,128,1290);
    impulse(grit,.052,.78,.105,92,640,4.8);
    for(let j=0;j<26;j++){
      const t=.03+rand()**1.5*.65,v=(1-t)*rand(),f=1080+rand()*2350;
      impulse(grit,t,.072,.18*v,660,5150);
      if(j%3===0)ring(grit,t,.103,.034*v,f,f*.997);
    }
  }

  // Two-way clinic doors. A heavy skin gives under the shoulder, then
  // a short, faint scrape from the pivot and the rattle of its hardware.
  for(let i=0;i<2;i++){
    const hinge=buffer('hinge'+i,.46),stop=buffer('buffer'+i,.41);
    impulse(hinge,0,.136,1.31,72,636);
    ring(hinge,.002,.186,.22,182,84+i*21);
    stamp(hinge,.008,metal,3.242,.173,.83,.69+i*.1);
    stamp(hinge,.061,metal,5.141,.096,.21,.83);
    for(let j=0;j<9;j++){
      const f=391+i*173+rand()*64+Math.sin(.91*j)*65;
      ring(hinge,.084+j*.027,.073,.025+rand()*.021,f,f*.95);
      impulse(hinge,.095+j*.025,.059,.084,420,1417);
    }
    impulse(stop,.001,.221,2.06,57,529);
    ring(stop,0,.24,.37,147,62+i*9);
    impulse(stop,.006,.11,.51,315,4423);
    stamp(stop,.017,metal,2.44,.16,.54,.74+i*.09);
    stamp(stop,.071,metal,3.29,.139,.54,.82);
  }
