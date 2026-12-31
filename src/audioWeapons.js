  function finishReport(data,drive,level=1){
    for(let i=0;i<data.length;i++)data[i]=level*Math.tanh(drive*data[i]);
  }
  // Keep the complete cycle in the same mono voice as the muzzle, so
  // a remote slide cannot arrive before a delayed or obstructed report.
  for(let k=0;k<4;k++){
    const v=recorded('viper',k),p=.935+.13*rand();
    // The very exposed rear stop, and the bolt closing under spring load.
    const back=.012+.004*rand(),home=.043+.008*rand();
    stamp(v,back,metal,2.483,.037,.48,1.29*p);
    impulse(v,back,.02,.19,990,7800);
    ring(v,back,.031,.048,1970*p,1470*p);
    stamp(v,home,metal,5.172,.053,.31,1.41*p);
    impulse(v,home,.018,.17,730,10700);
    ring(v,home,.037,.062,782*p,612*p);

    const d=recorded('kestrel',k);
    stamp(d,.031,metal,2.478,.11,.5,.78*p);
    stamp(d,.096+.011*rand(),metal,5.165,.13,.5,.87*p);
    finishReport(d,1.4,1.06);
  }

  // A slim magazine with a light catch, versus a heavy steel box and
  // longer bolt travel. Share the animation's seat, retry and release cues.
  for(const light of [true,false]){
    const key=light?'viper':'kestrel',pitch=light?1.32:.82;
    const seat=buffer(key+'Seat',.17),bolt=buffer(key+'Bolt',light?.25:.42);
    stamp(seat,0,metal,2.477,.13,light?.56:.78,pitch);
    impulse(seat,.007,.062,.25,160,2930);
    ring(seat,.011,.079,light?.08:.17,466*pitch,203*pitch);
    const latch=light?.032:.054;
    impulse(seat,latch,.027,.23,910,10400);
    ring(seat,latch,.036,.052,1925*pitch,1723*pitch);
    const lock=light?.064:.144;
    stamp(bolt,0,metal,5.163,lock,.62,pitch);
    impulse(bolt,.025,lock,.18,440,3100,2.5);
    stamp(bolt,lock,metal,5.33,.18,light?.61:.81,pitch);
    impulse(bolt,lock,.043,.41,580,9700);
    ring(bolt,lock,.091,.135,518*pitch,265*pitch);
    ring(bolt,lock+.005,.067,.066,2340*pitch,2210*pitch);
    const click=buffer(key+'Catch',.127);
    stamp(click,0,metal,.678,.054,3.1,pitch);
    impulse(click,.003,.021,.18,810,11600);
    ring(click,.004,.042,.058,1140*pitch,721*pitch);
    ring(click,.008,.077,light?.036:.088,393*pitch,183*pitch);
    impulse(click,light?.018:.034,.019,.107,1280,8700);
  }
