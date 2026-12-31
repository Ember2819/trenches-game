  // Small work with the fingers: a suppressor run up on its thread, one
  // click of a scope turret and a glove against a waxed shell. All of it is
  // cut from the same handling recordings as the reloads.
  {
    const thread=buffer('returnTurn',.36),click=buffer('turretClick',.09),touch=buffer('shellTouch',.12);
    for(let j=0;j<9;j++){
      const t=.012+.031*j;
      stamp(thread,t,metal,3.27+.004*j,.034,.34+.05*j,1.5+.03*j);
      impulse(thread,t,.05,.045,520,3900,2);
    }
    stamp(thread,.291,metal,2.484,.06,.62,1.2);
    stamp(click,0,metal,.679,.03,1.5,1.7);
    stamp(click,.019,metal,3.285,.05,.7,1.6);
    impulse(click,.019,.012,.12,1500,12000);
    stamp(touch,0,hull,.007,.09,.62,.86);
    impulse(touch,0,.05,.09,260,2600,2);
  }
