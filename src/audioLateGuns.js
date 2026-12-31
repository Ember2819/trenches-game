  // Hornet, Warden and Longbow. The two hand-worked actions are recorded
  // as a whole stroke, on the same clock as the fore-end and the handle.
  for(const [key,pitch,weight] of [['hornet',1.2,.62],['warden',.8,.95],['longbow',.9,.9]]){
    const release=buffer(key+'Catch',.13),miss=buffer(key+'Miss',.12),tap=buffer(key+'Tap',.12);
    stamp(release,0,metal,.679,.057,3.1*weight,pitch);
    impulse(release,.002,.024,.24,820*pitch,11800);
    ring(release,.004,.05,.09,1240*pitch,860*pitch);
    stamp(release,.046,metal,3.285,.07,1.1*weight,pitch);
    stamp(miss,0,metal,5.334,.1,.7*weight,pitch);
    impulse(miss,.001,.03,.22,700,8200);
    ring(miss,.003,.07,.08,1180*pitch,930*pitch);
    impulse(tap,0,.056,.31*weight,140,2700);
    ring(tap,.002,.09,.19*weight,330*pitch,172*pitch);
    stamp(tap,.004,metal,2.485,.1,.5,.8*pitch);
    if(key==='warden')continue;
    const seat=buffer(key+'Seat',.18);
    stamp(seat,0,metal,2.482,.14,.8*weight,pitch);
    ring(seat,.012,.085,.16*weight,440*pitch,220*pitch);
    impulse(seat,.043,.028,.29,900,12200);
    ring(seat,.043,.05,.08,2050*pitch,1840*pitch);
  }
  {
    // The heel of the hand, the handle leaving its notch, and a stiff
    // spring running the bolt home against the barrel extension.
    const slap=buffer('hornetBolt',.24);
    impulse(slap,0,.045,.4,130,2400);
    ring(slap,.001,.06,.16,240,128);
    stamp(slap,.006,metal,3.268,.05,1.5,1.2);
    stamp(slap,.034,metal,5.334,.16,1.25,1.02);
    impulse(slap,.034,.034,.52,880,13600);
    ring(slap,.034,.07,.17,1010,742);
    ring(slap,.036,.09,.09,2680,2410);
    for(let k=0;k<4;k++){
      const d=recorded('hornet',k),p=.95+.1*rand();
      const back=.014+.003*rand();
      stamp(d,back,metal,5.17,.05,.4,1.3*p);
      stamp(d,.047+.005*rand(),slap,.034,.085,.36,1.16*p);
      finishReport(d,1.4,1.06);
    }
  }
  {
    // A shell scrapes over the lifter, pushes the spring and snaps past
    // the shell stop. Then the full stroke of the slide, back and home.
    const seat=buffer('wardenSeat',.21);
    impulse(seat,0,.07,.13,520,3900,1.4);
    stamp(seat,0,hull,.007,.08,.5,1.1);
    ring(seat,.018,.06,.07,620,880);
    stamp(seat,.086,metal,3.285,.09,1.6,1.08);
    impulse(seat,.086,.024,.36,980,13800);
    ring(seat,.086,.05,.12,1660,1430);
    stamp(seat,.098,hull,.007,.09,.32,.8);
    const rack=buffer('wardenRack',.5),bolt=buffer('wardenBolt',.24);
    for(const [at,rate,gain] of [[.02,.92,1],[.235,1.02,1.12]]){
      impulse(rack,at,.11,.2*gain,460,3300,1.7);
      stamp(rack,at,metal,5.16,.12,.8*gain,rate);
      stamp(rack,at+.095,metal,2.481,.15,1.02*gain,.78*rate);
      impulse(rack,at+.095,.04,.62*gain,420,9800);
      ring(rack,at+.095,.09,.29*gain,452*rate,214*rate);
      ring(rack,at+.098,.06,.12*gain,1490*rate,1180*rate);
      ring(rack,at+.1,.13,.09*gain,176*rate,120*rate);
    }
    stamp(bolt,0,rack,.32,.17,1);
    for(let k=0;k<4;k++)recorded('warden',k);
  }
  {
    // Lift, draw, a case thrown clear, return and lock. The gaps match the
    // hand: .40, .52, .71 and .86 of a second after the trigger breaks.
    const cycle=buffer('longbowCycle',.66),bolt=buffer('longbowBolt',.2);
    const knock=(at,gain,rate,from)=>{
      stamp(cycle,at,metal,from,.11,gain,rate);
      impulse(cycle,at,.026,.36*gain,840*rate,12600);
      ring(cycle,at,.062,.15*gain,1320*rate,1010*rate);
    };
    knock(.012,.72,1.18,3.285);knock(.082,.5,.95,2.482);
    impulse(cycle,.13,.13,.16,620,4300,1.3);
    ring(cycle,.13,.13,.05,910,1190);
    knock(.252,1.02,.92,5.334);
    impulse(cycle,.33,.14,.17,560,4100,1.2);
    ring(cycle,.33,.13,.05,1160,820);
    knock(.452,.88,1.04,5.16);knock(.53,1.1,1.08,2.482);
    ring(cycle,.53,.11,.12,402,266);
    stamp(bolt,0,cycle,.5,.15,1);
    for(let k=0;k<4;k++)recorded('longbow',k);
  }
