  // The Eagle's slide closing on a fresh round is the same movement
  // whether released by the thumb or driven back by the shot.
  const slide=buffer('eagleSlide',.205);
  stamp(slide,0,metal,5.332,.062,.65,1.08);
  impulse(slide,.002,.042,.18,810,8800);
  stamp(slide,.019,metal,5.174,.16,.88,.79);
  impulse(slide,.031,.054,.33,490,11600);
  ring(slide,.032,.108,.19,379,224);
  ring(slide,.033,.081,.097,1867,1736);
  stamp(slide,.045,metal,5.398,.112,.73,.89);
  ring(slide,.051,.091,.046,3243,3202);

  // Catch, magazine sliding clear and the spring taking up the slack.
  const release=buffer('eagleCatch',.16);
  stamp(release,0,metal,.681,.046,3.8,.89);
  impulse(release,.002,.024,.19,950,10600);
  ring(release,.004,.06,.084,1174,949);
  ring(release,.006,.085,.094,357,198);
  stamp(release,.023,metal,3.33,.131,1.43,.76);
  impulse(release,.035,.09,.081,330,2650,3.3);

  // The magazine accelerates up the guides over .235 * 1.2 seconds.
  // Short slips get closer together as the baseplate approaches the grip.
  const guide=buffer('eagleGuide',.283);
  stamp(guide,0,metal,3.258,.19,1.06,.81);
  for(let i=0;i<16;i++){
    const u=i/16,t=.027+.235*(1-(1-u)**1.6)+rand()*.008;
    impulse(guide,t,.056,.043+.068*u,310,940+2850*u,3.5);
    if(i%5===0)ring(guide,t,.041,.015,1562,1274);
  }

  // A glancing strike on the lip of the well has no latch click.
  const miss=buffer('eagleMiss',.18),seat=buffer('eagleSeat',.155);
  stamp(miss,0,metal,5.336,.053,.81,.91);
  stamp(miss,.017,metal,3.778,.154,1.47,.81);
  impulse(miss,.004,.04,.24,600,7800);
  ring(miss,.005,.12,.099,1591,1380);
  stamp(seat,0,metal,2.484,.138,.94,.76);
  impulse(seat,.003,.057,.33,172,3800);
  ring(seat,.004,.105,.22,354,154);
  ring(seat,.006,.066,.079,714,558);
  stamp(seat,.029,metal,5.334,.094,.74,1.17);
  impulse(seat,.034,.032,.18,1010,11100);
  ring(seat,.036,.066,.053,2511,2448);

  for(let k=0;k<4;k++){
    const d=recorded('eagle',k),p=.96+.08*rand();
    // The rear stop and extractor ride with the muzzle through distance,
    // occlusion and head turns. A last round catches here and stays open.
    const back=.021+.004*rand(),locked=buffer('eagleLock'+k,d.length/hz);
    stamp(d,back,metal,2.484,.087,.87,.82*p);
    impulse(d,back,.028,.34,720,9300);
    ring(d,back,.078,.104,1210*p,975*p);
    locked.set(d);
    stamp(locked,back+.009,metal,5.335,.059,.8,1.18*p);
    ring(locked,back+.016,.074,.092,2270*p,2079*p);
    stamp(d,.039+.004*rand(),slide,0,.2,1.17,p);
    for(const take of [locked,d])for(let i=0;i<take.length;i++)take[i]=1.05*Math.tanh(1.4*take[i]);
  }

