  // The rim hits first. A hollow plastic tube slaps down after it, with
  // just a trace of the brass head ringing through. Physics owns the bounce.
  const hull=buffer('hull',.103);
  impulse(hull,0,.019,.35,1120,9250);
  ring(hull,.001,.038,.084,2980,2700);
  impulse(hull,.009,.044,.43,295,4210);
  ring(hull,.009,.061,.245,859,618);
  ring(hull,.011,.044,.11,1604,1250);

  // Hook the front lug, rock back against the hardwood and snap the
  // rear catch shut. A failed approach only brushes the front lug.
  {
    const release=buffer('jackalCatch',.134),miss=buffer('jackalMiss',.117);
    stamp(release,0,metal,.678,.053,3.34,.93);
    impulse(release,.002,.024,.26,870,12700);
    ring(release,.003,.044,.108,1754,1531);
    stamp(release,.051,metal,3.285,.08,1.33,1.12);
    ring(release,.054,.069,.072,487,316);
    stamp(miss,0,metal,5.334,.103,.76,1.16);
    impulse(miss,.001,.034,.24,670,8700);
    ring(miss,.003,.074,.083,1320,1082);
    const seat=buffer('jackalSeat',.18),tap=buffer('jackalTap',.123);
    stamp(seat,0,miss,0,.052,.83);
    stamp(seat,.026,metal,2.484,.137,.83,.92);
    ring(seat,.033,.09,.186,470,274);
    impulse(seat,.057,.029,.33,850,13400);
    ring(seat,.057,.064,.103,2264,2011);
    impulse(tap,0,.058,.29,152,2990);
    ring(tap,.002,.096,.188,358,186);
    ring(tap,.004,.058,.084,843,737);
    stamp(tap,.004,metal,2.485,.11,.52,.79);

    // Print the return stroke into every take. The carrier can be heard
    // closing between shots without starting a second positional source.
    const bolt=buffer('jackalBolt',.239),lock=.098;
    stamp(bolt,0,metal,5.16,lock,.76,1.08);
    impulse(bolt,.013,.077,.179,730,5730,2.1);
    stamp(bolt,lock,metal,5.333,.131,.95,1.15);
    impulse(bolt,lock,.032,.4,940,13100);
    ring(bolt,lock,.054,.127,921,604);
    ring(bolt,lock+.003,.054,.087,3010,2570);
    for(let k=0;k<4;k++){
      const d=recorded('jackal',k),p=.94+.12*rand();
      // Wood transmits a short low knock under the steel rear stop.
      const back=.019+.003*rand();
      stamp(d,back,metal,2.48,.067,.5,1.08*p);
      ring(d,back,.068,.06,511*p,348*p);
      stamp(d,.066+.006*rand(),bolt,lock,.101,.6,p);
      finishReport(d,1.4,1.06);
    }
  }

  // The box of shells has a broad polymer lip and a low spring rattle.
  // Separate its baseplate tap from the sharp click of a positive seat.
  {
    const release=buffer('breakerCatch',.153),miss=buffer('breakerMiss',.13);
    stamp(release,0,metal,.679,.063,3.7,.72);
    impulse(release,.002,.032,.29,580,8120);
    ring(release,.004,.069,.132,748,476);
    stamp(release,.052,metal,3.324,.094,1.48,.8);
    ring(release,.059,.082,.096,260,135);
    stamp(miss,0,hull,.007,.093,.72,.7);
    impulse(miss,.008,.098,.22,380,2860,3.6);
    stamp(miss,.012,metal,3.781,.114,1.37,.81);
    const seat=buffer('breakerSeat',.181),tap=buffer('breakerTap',.118);
    impulse(tap,.001,.063,.38,100,2340);
    ring(tap,.003,.112,.246,284,135);
    stamp(tap,.013,hull,.007,.099,.48,.69);
    stamp(seat,0,tap,0,.118,1.03);
    stamp(seat,0,metal,2.479,.16,1.02,.74);
    impulse(seat,.031,.038,.31,760,8920);
    ring(seat,.032,.072,.105,1460,1272);
    stamp(seat,.062,hull,.007,.096,.33,.85);

    const bolt=buffer('breakerBolt',.321),lock=.137;
    stamp(bolt,0,metal,5.159,lock,.92,.73);
    impulse(bolt,.017,.117,.22,271,3260,2.5);
    ring(bolt,.042,.09,.112,356,194);
    stamp(bolt,lock,metal,2.481,.172,.94,.69);
    impulse(bolt,lock,.05,.51,367,8060);
    ring(bolt,lock,.111,.275,401,173);
    ring(bolt,lock+.009,.067,.103,1140,863);
    for(let k=0;k<4;k++){
      const d=recorded('breaker',k),p=.955+.09*rand();
      const back=.03+.005*rand();
      stamp(d,back,metal,5.165,.102,.5,.73*p);
      stamp(d,.111+.01*rand(),bolt,lock,.172,.6,p);
      finishReport(d,1.4,1.06);
    }
  }
