// Unit 04 carries the squad. Its flatbed, cab and hoops also form the
// wreck that the operator can climb back into after dismounting.
function traffic(){
  group='carrier';
  carrier(truck,rear,true);
  group='escort';
  carrier(-3.5,.18,false);
  group='ground';
  // Light thrown into the bed by a single protected red work lamp.
  lampAt(truck,2.96,19.03,1.34,2,.094,.025,3.8);
  lampAt(truck,1.32,16.45,.73,2.4,.17,.021,3);
}
function carrier(x,z,ride){
  const c=ride?0x62654b:0x555847,cab=z+6.29;
  const steelwork=(X,y,Z,w,h,d,color=c,mat='paint')=>box(x+X,y,z+Z,w,h,d,color,mat,'bodywork');
  const rod=(a,b,r,color=iron,n=6,cap=false,e=r,mat='paint')=>tube(a,b,r,color,n,cap,e,mat,'bodywork');
  function axle(t){
    rod([x-1.15,.54,z+t],[x+1.15,.54,z+t],.142,iron,8);
    for(const s of sides){
      const p=r=>[x+s*r,.54,z+t];
      rod(p(.78),p(1.226),.54,tire,22,true);
      rod(p(1.225),p(1.279),.537,tire,22,true,.498);
      rod(p(1.277),p(1.301),.49,0x292a29,22,true,.444);
      rod(p(1.298),p(1.319),.431,tire,22,true,.372);
      rod(p(1.318),p(1.342),.341,steel,20,true,.327);
      rod(p(1.34),p(1.344),.303,iron,18,true);
      rod(p(1.344),p(1.363),.272,c,18,true,.201);
      rod(p(1.363),p(1.391),.126,iron,12,true,.11);
      rod(p(1.391),p(1.41),.083,c,10,true,.078);
      for(let i=0;i<8;i++){
        const a=(i+.5)*tau/8;
        const vent=(r,l)=>[x+1.35*s,.54+r*cos(a+l),z+t+r*sin(a+l)];
        face(vent(.247,-.143),vent(.281,-.095),vent(.281,.095),vent(.247,.143),black,'paint','bodywork');
        steelwork(s*1.367,.54+.152*cos(a),t+.152*sin(a),.031,.036,.036,steel);
      }
      for(let k=0;k<22;k++){
        const a=k*tau/22,v=cos(a),w=sin(a);
        const corner=(r,l,d)=>[x+r*s,.54+v*d-w*l,z+t+w*d+v*l];
        const d=.539;
        face(corner(.79,-.057,d),corner(.79,.035,d),corner(1.252,.073,d),corner(1.252,-.021,d),0x363636,'paint','bodywork');
        face(corner(1.252,-.021,d),corner(1.252,.073,d),corner(1.289,.052,.493),corner(1.289,-.03,.493),0x30302e,'paint','bodywork');
      }
    }
  }
  for(const at of [.86,2.28,7.43])axle(at);
  for(const s of sides){
    steelwork(s*.61,.68,4.44,.19,.35,8.36,iron);
    steelwork(s*1.11,.64,4,.46,.57,1.64,c);
    for(const k of [3.44,4.52])steelwork(s*1.11,.64,k,.49,.603,.096,black);
    steelwork(s*1.154,.78,5.84,.36,.095,1.02,steel);
    steelwork(s*1.155,.467,5.81,.36,.079,1.04,iron);
    for(const t of [5.431,6.221]){
      steelwork(s*1.059,.747,t,.088,.573,.066,iron);
      rod([x+s*1.03,.78,z+t],[x+s*1.29,.451,z+t],.022,steel,5);
      steelwork(s*.865,.828,t,.515,.11,.092,iron);
    }
    for(let k=0;k<12;k++)for(const y of [.51,.831]){
      steelwork(s*1.177,y,5.39+k*.079,.313,.016,.029,0x697273);
    }
    // Fuel cap and straps at the front of the saddle tanks.
    steelwork(s*1.21,.934,3.655,.169,.077,.194,iron);
    rod([x+s*1.21,.96,z+3.655],[x+s*1.21,1.018,z+3.655],.081,black,10,true);
    sign(x+s*1.343,.612,z+3.976,.447,s>0?1:3,11);
    steelwork(s*1.119,1.127,7.5,.531,.164,1.64,iron);
    for(const j of [6.7,8.26])steelwork(s*1.12,1.008,j,.513,.34,.104,iron);
    steelwork(s*1.038,.63,.206,.51,.825,.047,tire);
    for(const t of [.9,1.37,1.84])steelwork(s*1.26,1.036,t,.12,.18,.087,black);
  }
  steelwork(0,1.004,2.6,2.71,.232,5.2,iron);
  steelwork(0,.67,.073,2.71,.18,.17,steel);
  steelwork(0,.52,.07,1.32,.12,.19,iron);
  for(const s of sides){
    steelwork(s*1.034,.777,-.02,.46,.221,.086,black);
    steelwork(s*1.087,.779,-.068,.222,.14,.029,0xff300a,'bulb');
    steelwork(s*.91,.779,-.068,.107,.13,.029,amber,'marker');
    halo(x+s*1.09,.79,z-.1,.45,0xff230a,.91);
    steelwork(s*1.21,.48,-.034,.087,.264,.15,iron);
    steelwork(s*1.21,.35,-.084,.124,.061,.083,steel);
  }
  sign(x,.756,z-.025,.44,2,10);
  // Paired inset windscreens, rain gutter, double-hinged doors, a
  // ventilated radiator nose and a wide two-piece brush guard.
  steelwork(0,1.405,6.315,2.533,.78,2.068);
  steelwork(0,2.109,6.25,2.408,.74,1.78,0x243842,'glass');
  steelwork(0,2.538,6.25,2.6,.16,2.04);
  steelwork(0,2.624,6.24,2.68,.045,2.099,iron);
  steelwork(0,2.12,7.157,.097,.81,.081,c);
  steelwork(0,1.427,7.97,1.98,.569,1.44);
  /*@@include(passNose.js)*/
  /*@@include(passCabin.js)*/
  steelwork(0,1.332,8.686,1.601,.731,.055,black);
  for(let i=0;i<9;i++)steelwork(0,1.049+i*.073,8.721,1.52,.036,.031,iron);
  steelwork(0,.823,8.7,2.69,.23,.3,steel);
  steelwork(0,.885,8.839,2.74,.055,.072,0x666354);
  steelwork(0,.622,8.715,1.675,.153,.168,black);
  sign(x,.805,z+8.86,.53,0,10);
  for(const s of sides){
    for(const t of [5.35,6.12,7.13])steelwork(s*1.215,2.141,t,.121,.8,.111,c);
    steelwork(s*1.269,1.402,6.13,.069,.67,1.451,c);
    steelwork(s*1.311,1.611,5.67,.05,.062,.23,iron);
    steelwork(s*1.251,1.784,6.19,.074,.049,1.759,iron);
    steelwork(s*1.228,2.442,6.19,.118,.056,1.821,iron);
    for(const t of [5.423,6.841])steelwork(s*1.301,1.395,t,.021,.631,.021,iron);
    for(const y of [1.232,1.629]){
      steelwork(s*1.319,y,6.859,.041,.079,.18,gunmetal);
      rod([x+s*1.338,y-.067,z+6.841],[x+s*1.338,y+.067,z+6.841],.023,steel,6,true);
    }
    for(const t of [5.586,5.753])steelwork(s*1.352,1.605,t,.072,.047,.027,black);
    steelwork(s*1.383,1.605,5.667,.019,.032,.191,trim);
    steelwork(s*1.284,1.112,6.91,.058,.094,.225,steel);
    for(const t of [1.34,1.51])steelwork(s*.738,t,8.749,.069,.326,.104,steel);
    rod([x+s*.083,1.811,z+7.186],[x+s*.988,2.122,z+7.2],.021,black);
    rod([x+s*1.21,2.267,z+6.8],[x+s*1.64,2.28,z+6.91],.026,iron);
    rod([x+s*1.21,1.79,z+6.94],[x+s*1.64,1.988,z+6.91],.026,iron);
    steelwork(s*1.644,2.094,6.919,.179,.488,.128,iron);
    steelwork(s*1.644,2.094,6.846,.145,.44,.025,steel,'glass');
    steelwork(s*1.065,1.253,8.469,.482,.426,.251,iron);
    halo(x+s*1.067,1.299,z+8.713,1.34,0xffd089,1.17,ride?2:3);
    steelwork(s*1.142,2.668,7.08,.19,.092,.157,amber,'marker');
    rod([x+s*.85,.87,z+8.814],[x+s*.85,1.708,z+8.815],.053,steel);
  }
  for(const t of [1.19,1.69])rod([x-.84,t,z+8.81],[x+.84,t,z+8.81],.033,iron);
  rod([x+1.143,1,z+5.26],[x+1.143,3.32,z+5.26],.094,tire,10,true);
  rod([x+1.143,3.32,z+5.26],[x+1.31,3.509,z+5.21],.102,iron,10,true);
  for(let k=0;k<10;k++)steelwork(1.141,2.36+k*.082,5.259,.21,.031,.21,steel);
  barrier(x,cab+.74,2.71,3.703,2.65);
  if(!ride){
    barrier(x,z+2.6,2.713,5.2,3.01);
    for(const s of sides)sign(x+s*1.326,1.407,z+6.14,.68,s>0?1:3,9);
  }else{
    barrier(x,z+2.6,2.712,5.2,bed);
    barrier(x,z+2.6,2.735,5.2,.219,3.144);
    roofAt(x,z+2.6,2.735,5.2,3.36);
    for(const s of sides){
      barrier(x+s*1.291,z+2.6,.145,5.2,2.25,bed);
      barrier(x+s*1.048,z+2.735,.45,4.63,.415,bed);
      sign(x+s*1.326,1.407,z+6.14,.68,s>0?1:3,8);
    }
  }
  // Folded canvas over five bows. Each bay has a small belly rather
  // than a perfectly planar tarp. Both faces are visible from the bed.
  const arch=[[-1.319,1.81],[-1.342,2.782],[-1.267,3.033],[-1.084,3.209],[-.792,3.313],
    [0,3.385],[.792,3.313],[1.084,3.209],[1.267,3.033],[1.342,2.782],[1.319,1.81]];
  for(let j=0;j<=4;j++){
    const Z=z+.055+1.266*j;
    for(let i=1;i<arch.length;i++){
      const [u,v]=arch[i-1],[U,V]=arch[i];
      const p=(dx,h,t,slack=0)=>[x+dx*(1+slack*.013),h-.034*slack,t];
      const hoop=(u,v)=>[x+u*.955,1.65+(v-1.65)*.961,Z];
      rod(hoop(u,v),hoop(U,V),.036,steel,7);
      if(j===4)continue;
      for(let q=0;q<2;q++){
        const a=Z+q*.633,b=a+.633;
        face(p(u,v,a,q),p(u,v,b,1-q),p(U,V,b,1-q),p(U,V,a,q),q?canvas:0x585a4b,'shell','bodywork',.4,Math.hypot(U-u,V-v));
      }
    }
  }
  steelwork(0,2.165,5.143,2.598,2.114,.105,c,'tarp');
  if(!ride)steelwork(0,2.13,.055,2.585,2.061,.098,c,'tarp');
  for(const s of sides){
    for(let j=0;j<4;j++)steelwork(s*1.317,1.211+j*.21,2.6,.095,.198,5.137,c);
    for(let j=0;j<=4;j++){
      const t=.05+j*1.266;
      steelwork(s*1.341,1.52,t,.123,.942,.104,iron);
      steelwork(s*1.336,2.31,t,.084,.875,.065,0x37382e);
      steelwork(s*1.338,1.93,t,.123,.083,.094,steel);
      for(const y of [1.167,1.822])steelwork(s*1.412,y,t,.026,.036,.036,steel);
    }
    sign(x+s*1.377,1.536,z+3.179,.824,s>0?1:3,ride?8:9);
    if(!ride)continue;
    steelwork(s*1.054,1.498,2.73,.467,.074,4.615,0x654c35,'wood');
    benchPads(s);
    if(s>0)stowedRoll(s);
    for(let j=0;j<4;j++){
      const at=.977+j*1.158;
      steelwork(s*1.22,1.94,at,.081,.374,1.141,olive,'tarp');
      for(const y of [1.782,2.096]){
        steelwork(s*1.176,y,at,.017,.013,1.086,green,'tarp');
        for(const q of [-.492,.492])steelwork(s*1.161,y,at+q,.017,.027,.027,steel);
      }
      // Tie-down loops and reinforced pockets between the canopy bows.
      for(const t of [at-.437,at+.437])steelwork(s*1.303,2.509,t,.034,.648,.043,olive,'tarp');
      steelwork(s*1.303,2.816,at,.036,.047,.874,olive,'tarp');
      steelwork(s*1.303,2.844,at,.036,.014,.891,black);
      for(const q of [-.339,0,.339])steelwork(s*1.269,2.819,at+q,.027,.019,.025,steel);
    }
    for(const at of [4.259,4.532]){
      steelwork(s*1.02,1.828,at,.392,.022,.047,0x393b25,'tarp');
      steelwork(s*.821,1.691,at,.019,.277,.047,0x393b25,'tarp');
      steelwork(s*.807,1.706,at,.022,.055,.06,steel);
    }
    for(let j=0;j<5;j++){
      const t=.574+j*1.085;
      steelwork(s*1.044,1.29,t,.066,.351,.079,steel);
      rod([x+s*1.27,1.14,z+t],[x+s*.878,1.489,z+t],.029,iron);
      steelwork(s*1.192,1.874,t,.045,.49,.069,black);
      steelwork(s*1.188,2.208,t,.044,.134,.085,steel);
      steelwork(s*1.154,2.216,t,.035,.094,.053,black);
      // Webbed grab straps on the roof rail.
      for(const h of [-.061,.061])rod([x+s*.884,3.215,z+t+h],[x+s*.84,2.94,z+t+h],.016,black,5,false,.016,'harness');
      rod([x+s*.84,2.94,z+t-.061],[x+s*.84,2.94,z+t+.061],.024,steel,6,false,.024,'harness');
    }
    rod([x+s*.884,3.195,z+.09],[x+s*.884,3.195,z+5.091],.021,iron);
    // Service cable, lashing belt, ratchet and the first three canvas
    // document pockets. Keep loose fittings against the sides of the cab.
    rib([s*.398,3.269,.34],[s*.398,3.269,5.094],.016,black);
    for(const t of [.89,2.49,4.2])rib([0,3.253,t],[s*.399,3.274,t],.014,iron);
    for(let j=0;j<3;j++){
      const t=1.134+1.167*j;
      steelwork(s*1.237,2.494,t,.108,.267,.376,olive,'tarp');
      steelwork(s*1.174,2.552,t,.036,.153,.392,0x60604b,'tarp');
      steelwork(s*1.149,2.464,t,.026,.138,.051,0x2f3625,'harness');
      steelwork(s*1.128,2.44,t,.021,.045,.041,steel);
      for(const k of [-.151,.151])steelwork(s*1.153,2.558,t+k,.009,.035,.038,iron);
      steelwork(s*1.236,2.69,t,.127,.047,1.173,0x302e21,'tarp');
      steelwork(s*1.154,2.687,t+.285,.051,.078,.106,gunmetal);
      steelwork(s*1.121,2.692,t+.285,.024,.048,.062,trim);
    }
    sign(x+s*1.216,2.461,z+.558,.58,s>0?3:1,s>0?12:14,true);
    steelwork(s*1.173,2.21,.099,.102,.672,.084,0x735038);
    steelwork(s*1.173,2.21,.04,.124,.134,.119,steel);
    steelwork(s*1.21,1.424,.065,.074,.628,.078,amber);
  }
  if(ride){
    for(let q=0;q<18;q++)steelwork(0,1.128,.142+.286*q,2.561,.012,.269,0x474b43);
    for(const s of sides){
      steelwork(s*.725,1.139,2.57,.046,.015,5.13,amber);
      for(const t of [.169,1.28,2.389,3.495,4.874]){
        steelwork(s*.805,1.146,t,.097,.014,.124,iron);
        for(const side of [-.043,.043])steelwork(s*.805,1.157,t+side,.082,.013,.014,steel);
      }
      for(let j=0;j<6;j++)steelwork(s*.934,1.312+j*.281,5.065,.046,.25,.043,iron);
      steelwork(s*.592,2.926,5.063,.973,.067,.06,olive);
    }
    for(const t of [.89,2.49,4.2]){
      workLight(t);
      halo(x,3.086,z+t,.517,0xff2105,1.9,5);
    }
    sign(x,2.423,z+5.074,.86,2,13,true);
  }
}
