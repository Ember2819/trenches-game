// All full-height steelwork has a matching footprint. Slender rails,
// lifting eyes and pipes remain open to both sight and fire.
function luminaire(x,y,z,length=1.1,warm=false,inside=false){
  box(x,y+.09,z,length+.11,.16,.29,black);
  box(x,y-.012,z,length,.057,.192,warm?0xffd38c:0xf3ffff,'bulb','glow');
  light(x,y-.08,z,inside?1.9:2.6,warm,inside);
}
function beacon(x,y,z,color=red,r=.082){
  tube([x,y,z],[x,y+.07,z],r*1.35,black,7,true);
  tube([x,y+.07,z],[x,y+.22,z],r,color,7,true,r*.78,'bulb','glow');
}
// The intake ring is fixed to a four-line bridle. Only the open cloth
// beyond this ring moves. Its local +X direction follows the rain.
const windPost=[8.49,5.91,10.46];
function windMast(){
  const [x,y,z]=windPost;
  tube([x,3.36,z],[x,y+.08,z],.061,cream,8);
  tube([x,3.34,z],[x,4.31,z],.087,yellow,8,true);
  beacon(x,y+.08,z,red,.09);
  const hoop=[];
  for(let i=0;i<=16;i++){
    const a=tau*i/16,d=.36*sin(a);
    const q=[x+.64*.951+.309*d,y+.36*cos(a),z-.64*.309+.951*d];
    if(i<16&&!(i%4))tube(windPost,q,.011,black,4);
    hoop.push(q);
  }
  path(hoop,.017,black,5);
}
function railing(x,z,X,Z,y=0,tint=yellow,posts=true){
  const dx=X-x,dz=Z-z,count=Math.ceil(Math.hypot(dx,dz)/2.05);
  for(const h of [.52,1.11])tube([x,y+h,z],[X,y+h,Z],h>1?.038:.027,tint,6);
  box((x+X)/2,y+.077,(z+Z)/2,abs(dx)+.09,.15,abs(dz)+.09,tint);
  for(let j=0;j<=count;j++){
    const xx=x+dx*j/count,zz=z+dz*j/count;
    tube([xx,y,zz],[xx,y+1.11,zz],.035,tint,5);
    if(posts)box(xx,y+.18,zz,.105,.29,.105,steel);
  }
}
function stanchion(x,z,h,r=.15){
  box(x,h/2,z,2*r,h,2*r,yellow);
  for(const s of sides){
    box(x+s*r,h/2,z,.046,h,2*r+.11,ochre);
    box(x,s<0?.09:h-.09,z,2*r+.25,.18,2*r+.24,steel);
  }
}
function handwheel(x,y,z,r=.195,c=red,orient=2){
  ring(x,y,z,r,.024,c,orient,12);
  for(let j=0;j<3;j++){
    const a=j*tau/3,xx=cos(a)*r,yy=sin(a)*r;
    tube([x,y,z],[x+(orient===0?0:xx),y+yy,z+(orient===0?xx:0)],.016,c,5);
  }
  const d=orient===0?.15:0;
  tube([x-d,y,z-.15+d],[x+d*.2,y,z+.03-.2*d],.044,steel,7,true);
}
// Standard lifting cage. Shorter units have open skids and equipment
// covers. Recessed doors and levers on both ends read from either lane.
function cargo(x,z,w,d,h,c,id=15){
  const wide=w>d;
  block(x,z,w,d,h,c,h>1.45?'plate':'paint');
  for(const s of sides)for(const t of sides){
    box(x+s*(w/2-.045),h/2,z+t*(d/2-.045),.144,h+.016,.144,steel);
    const Y=t<0?.062:h-.062;
    box(x,Y,z+s*d/2,w,.125,.057,c);
    box(x+s*w/2,Y,z,.056,.125,d,c);
    if(h>1.4){
      const X=wide?s*(w/2+.053):t*w*.19,Z=wide?t*d*.19:s*(d/2+.053);
      box(x+X,h/2,z+Z,.036,h-.18,.036,silver);
      box(x+X,.69,z+Z,wide?.06:.31,.052,wide?.31:.06,black);
      for(const k of [.17,h*.5,h-.17])box(x+X,k,z+Z,.078,.074,.078,steel);
    }
  }
  for(const s of sides){
    const a=min(id===10?.94:.83,(wide?w:d)*.47,h*.81);
    // Leave a hand's width between the drill and the muster arrow.
    const signHeight=id===1&&s<0?2.287:h*.67;
    sign(x+(wide?0:s*(w*.5+.008)),signHeight,z+(wide?s*(d*.5+.008):0),a,wide?s>0?0:2:s>0?1:3,id);
    if(h<1.4)for(const t of sides)box(x+t*w*.28,h+.017,z,.047,.029,d+.018,rubber);
  }
}
function extinguisher(x,z,side=1){
  barrier(x,z,.87,.42,1.74);
  const a=side;
  box(x,1.16,z,.83,1.08,.35,red);
  for(const s of sides)box(x+.32*s,1.15,z+a*.189,.025,.99,.03,black);
  sign(x,1.39,z+a*.19,.52,a>0?0:2,6);
  box(x-.08,.94,z+a*.21,.31,.053,.07,cream);
  tube([x+.18,.04,z],[x+.18,.61,z],.13,red,9,true);
  tube([x+.18,.61,z],[x+.18,.71,z],.13,red,9,true,.044);
}
function casing(x,z,h,c){
  // Slim electrical locker, mostly straight runs with bolted hinges.
  block(x,z,1.6,1.2,h,c);
  for(const s of sides){
    box(x,h*.51,z+s*.603,.014,h*.97,.026,black);
    for(const t of sides){
      box(x+t*.092,h*.5,z+s*.641,.037,.23,.052,black);
      for(let i=0;i<4;i++)box(x+t*.41,h-.22-i*.055,z+s*.607,.58,.026,.022,black);
      for(const k of [.19,.83])box(x+t*.782,h*k,z+s*.617,.06,.14,.04,silver);
    }
    sign(x-.4,h*.6,z+s*.627,.43,s>0?0:2,11);
  }
}
function ladderRun(x,z,y,h){
  for(const s of sides)tube([x+s*.29,y,z],[x+s*.29,y+h+.73,z],.035,yellow,5);
  for(let i=.15;i<h;i+=.315)tube([x-.3,y+i,z],[x+.3,y+i,z],.023,silver,5);
  for(let i=2.1;i<h+.5;i+=.94){
    const arcs=[];
    for(let j=0;j<=7;j++)arcs.push([x+.42*cos(j*PI/7),y+i,z+.47*sin(j*PI/7)]);
    path(arcs,.024,yellow,5);
  }
  for(const k of [-.34,0,.34])tube([x+k,y+2.1,z+(k?.25:.47)],[x+k,y+h+.57,z+(k?.25:.47)],.018,yellow,4);
}
function consoleDesk(x,z,w,side){
  block(x,z,w,1.12,.99,0x526269);
  box(x,.99,z,w+.08,.092,1.18,0x1a252a);
  for(let i=0;i<3;i++){
    const X=x+w*(i-1)*.3125;
    box(X,1.245,z-.22*side,.076,.45,.077,black);
    box(X,1.46,z-.22*side,w*.266,.56,.117,black);
    const chart=x>0?i:(i+2)%3;
    panel(X,1.46,z-.153*side,w*.237,.473,side===1?0:2,white,'instruments','print',.494,.491,
      .003+.5*(chart&1),.504-.5*(chart>>1));
    box(X+.35,1.201,z-.151*side,.015,.009,.027,0x7ce9c2,'bulb','glow');
    box(X,1.049,z+.24*side,.52,.032,.189,rubber);
    flat(X,1.066,z+.24*side,.508,.182,white,'instruments','print',.49,.49,.505,.005);
    for(let k=0;k<3;k++)box(X+.14*k-.16,1.067,z+.067*side,.069,.016,.05,[orange,0x86ffb4,cream][k],'bulb','glow');
  }
  barrier(x,z-side*.22,w-.32,.15,.7,1.04);
}
function controlRoom(){
  // Four doorways give the capture zone cross routes from the long galleries.
  // The rear wall has an instrument bay and a strip of ocean-facing glass.
  const h=3.32;
  for(const [x,w] of [[0,5.45],[-6.34,2.9],[6.34,2.9]]){
    block(x,-10.09,w,.256,h,0xd3d5c9,'plate',0,'wall');
    box(x,.68,-9.93,w,.62,.074,blue);box(x,.14,-9.94,w,.23,.08,marine);
  }
  for(const s of sides){
    const x=3.8*s;
    block(x,-10.09,2.3,.25,.87,blue,'plate',2.45,'wall');
    for(const t of sides){
      box(x+t*1.023,1.2,-10.09,.123,2.4,.37,marine);
      box(x+t*1.114,1.24,-9.927,.091,2.44,.075,yellow);
    }
    sign(x,2.86,-9.944,1.45,0,3);
    sign(x,2.82,-10.244,1.1,2,s>0?12:13);
    for(const [z,d] of [[-12.79,5.65],[-18.67,2.01]])
      block(7.7*s,z,.24,d,h,0x8b9ca0,'plate',0,'wall');
    block(7.7*s,-16.59,.24,2.32,.9,marine,'plate',2.42,'wall');
    for(const side of sides)box(7.7*s,1.23,-16.6+side*1.032,.41,2.45,.11,yellow);
    luminaire(x,2.56,-9.54,1.12,false);
    luminaire(x,3.07,-11.9,1.3,false,true);
    luminaire(x,3.07,-17.6,1.3,true,true);
    // The glazed run is an actual opening with solid piers in between.
    block(s*5.37,-19.58,4.88,.24,1.04,0x7b9094,'paint',0,'wall');
    block(s*5.37,-19.58,4.88,.24,1.03,0x7b9094,'paint',2.29,'wall');
    for(let i=0;i<5;i++)block(s*(3.03+i*1.17),-19.58,.091,.255,1.3,steel,'paint',1.02);
    box(s*5.37,1.04,-19.58,4.86,.072,.42,black);
    // A dogleg baffle behind each entrance protects the flanks, but
    // leaves enough room for a rifleman to go round either end.
    block(s*4.89,-12.59,2.47,.73,2.12,0x657677);
    for(const k of sides){
      box(s*4.89+k*.53,1.05,-12.21,.94,1.89,.059,0x536469);
      for(let j=0;j<4;j++)box(s*4.89+k*.53,1.91-j*.08,-12.17,.68,.027,.031,black);
    }
    sign(s*4.89,1.31,-12.176,.7,0,11);
    consoleDesk(s*4.4,-15.12,3.11,1);
    for(const t of sides)box(7.51*s,2.96,-12.63+t*1.34,.08,.37,.5,red);
  }
  block(0,-19.58,6.1,.27,h,marine,'plate',0,'wall');
  // Separate the two control banks back to back.
  block(0,-16.78,2.85,1.03,2.46,marine,'paint',0,'wall');
  for(const t of sides){
    for(const j of [-1,0,1]){
      const x=j*.906;
      box(x,1.16,-16.78+t*.534,.86,2.21,.062,steel);
      for(let i=0;i<7;i++){
        box(x,1.93-i*.19,-16.78+t*.576,.71,.12,.041,black);
        box(x-.23,1.93-i*.19,-16.78+t*.606,.081,.024,.024,i%3?lime:red,'bulb','glow');
      }
    }
  }
  sign(0,1.68,-10.249,2.41,2,0);
  for(let j=0;j<5;j++)box(0,3.216,-10-j*2.34,15.5,.18,.15,black);
  roof(0,-14.84,15.92,9.99,3.32);
  luminaire(0,3.03,-13.91,1.52,false,true);
  extinguishPanel();
  // Second level containing the CCR windows, ventilators and sea roof.
  decor=true;
  box(0,5.19,-15.12,14.7,3.3,8.86,0xb3c5cc,'plate');
  for(const s of sides){
    box(0,4.03,-15.12+4.45*s,14.64,.56,.06,blue);
    for(let j=-5;j<=5;j++){
      box(1.242*j,5.51,-15.12+s*4.46,1.115,1.09,.103,black);
      box(1.242*j,5.54,-15.12+s*4.523,.964,.854,.05,j%4?0x29424e:0xcd994a,j%4?'paint':'bulb','glow');
    }
    for(let j=0;j<5;j++)box(7.39*s,5.4,-11.85-1.46*j,.12,1.12,1.22,marine);
  }
  box(0,6.92,-15.12,15.8,.27,10,steel);
  railing(-7.78,-10.25,7.78,-10.25,7.05);
  for(const s of sides)railing(s*7.78,-10.25,s*7.78,-19.99,7.05);
  sign(0,4.74,-10.486,3.9,0,0);ladderRun(6.95,-10.21,3.4,3.7);
  for(let i=0;i<2;i++){
    const x=-5.22+9*i;
    box(x,7.74,-15,2.88,1.52,3.7,0x9da9af,'plate');
    for(let j=0;j<6;j++)box(x,7.33+j*.21,-13.11,2.635,.115,.094,black);
  }
  decor=false;
}
function extinguishPanel(){
  extinguisher(1.81,-9.72);
  sign(-1.02,1.97,-9.936,2.07,0,8);
}
// Reels at the pipe yard and the two riser banks. Collars, barrel ribs,
// side gauges and the short lengths of line are visible through the cage.
function winch(x,z,c=yellow){
  block(x,z,2.56,1.62,.29,steel);
  barrier(x,z,2.34,1.48,1.33,.29);
  for(const s of sides){
    const axle=(dx,r=0,a=0)=>[x+s*dx,.94+r*cos(a),z+r*sin(a)];
    tube(axle(.95),axle(1.02),.754,c,20,true);
    tube(axle(1.02),axle(1.27),.23,black,12,true);
    tube(axle(1.19),axle(1.279),.18,steel,12,true,.148);
    tube(axle(1.276),axle(1.311),.095,black,8,true);
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      tube(axle(1.024,.192,a),axle(1.024,.716,a),.025,steel,4);
      tube(axle(1.019,.553,a+.34),axle(1.04,.553,a+.34),.042,black,6,true);
    }
    for(const t of sides){
      box(x+s*1.11,.317,z+t*.63,.245,.083,.192,black);
      box(x+s*1.174,.935,z+t*.166,.096,.1,.098,silver);
    }
    for(const t of sides)tube([x+s*1.11,.22,z+t*.65],[x+s*1.11,.95,z],.082,c,5);
  }
  tube([x-1,.94,z],[x+1,.94,z],.56,black,14);
  for(let j=-9;j<=9;j++){
    const a=x+.097*j;
    tube([a-.046,.94,z],[a+.046,.94,z],.585,j%3?steel:0x556067,14);
  }
  // A locking pawl on a pedestal and the loose tail caught underneath.
  box(x+.839,.533,z-.695,.18,.513,.164,steel);
  box(x+.837,.762,z-.651,.131,.083,.298,c);
  path([[x+.808,.883,z-.57],[x+.853,.542,z-.577],[x+.674,.363,z-.694],[x+.26,.309,z-.67],[x-.31,.307,z-.716]],.032,black,6);
}
function separator(x,z,len,c){
  const r=1.02,h=1.49;
  block(x,z,2.09,len,.31,0x48555b);
  barrier(x,z,2.06,len,2.17,.31);
  for(const s of sides){
    const end=z+s*(len*.5-.57);
    tube([x,h,end],[x,h,end+s*.37],r,c,14,false,r*.78);
    tube([x,h,end+s*.37],[x,h,end+s*.57],r*.78,c,14,true,.38);
    tube([x,h,end+s*.58],[x,h,end+s*.66],.22,black,10,true);
    const Z=z+s*(len*.5-1.37);
    box(x,.552,Z,2.22,.58,.21,steel);
    tube([x,h,Z-.066],[x,h,Z+.066],1.059,marine,14);
    for(const t of sides){
      box(x+t*1.014,.56,Z,.11,.93,.207,steel);
      tube([x+t*.93,h,Z],[x+t*1.185,h,Z],.087,silver,7,true);
      handwheel(x+t*1.21,h,Z,.206,red,0);
    }
  }
  tube([x,h,z-len/2+.57],[x,h,z+len/2-.57],r,c,16);
  for(const s of sides){
    tube([x+s*.49,2.12,z],[x+s*.49,2.87,z],.149,steel,9,true);
    tube([x+s*.49,2.77,z],[x+s*.49,2.83,z],.248,red,9,true);
  }
  tube([x,2.41,z],[x,2.79,z],.368,c,9,true);
  for(let j=0;j<2;j++)panel(x+(j?-1:1)*1.043,1.51,z,1.07,.5,j?3:1,marine);
  for(let j=0;j<2;j++)sign(x+(j?-1:1)*1.05,1.51,z,.97,j?3:1,5);
}
function processBank(x,z,d,side){
  const pipes=[red,cream,yellow,blue];
  block(x,z,2.5,d,.33,steel);
  barrier(x,z,2.41,d,1.5,.34);
  for(let j=0;j<4;j++){
    const X=x+side*(.795-j*.52),y=.84+.34*j,c=pipes[j],e=d*.5-.47;
    tube([X,y,z-e],[X,y,z+e],.215,c,9);
    for(const s of sides){
      const arc=[];
      for(let i=0;i<6;i++){
        const a=i*PI/10;arc.push([X,y-.355+.355*cos(a),z+s*(e+.355*sin(a))]);
      }
      path(arc,.215,c,8);
      tube(arc[5],[X,.29,z+s*(e+.355)],.215,c,9);
      const Z=z+e*s*.58;
      tube([X,y,Z-.09],[X,y,Z+.09],.254,black,10,true);
      tube([X,y,Z-.061],[X,y,Z+.061],.264,c,10,true);
    }
  }
  for(const s of sides){
    const z0=z+s*d*.32;
    for(const t of sides)box(x+t*1.17,1.325,z0,.11,2.05,.12,yellow);
    box(x,2.33,z0,2.43,.12,.13,yellow);
    // The real valve bodies sit between these take-offs. The stem turns
    // away from the main bore to leave clearance for the handwheel.
    const stem=x+side*1.328,Z=z0+.3;
    path([[x+side*.867,.782,Z],[stem,.562,Z],[stem,.752,Z]],.083,steel,7);
    path([[stem,1.13,Z],[stem,1.378,Z],[x+side*1.175,1.456,Z],[x+.18*side,1.456,Z]],.083,silver,7);
    tube([stem,.626,Z],[stem,.711,Z],.148,steel,9,true);
    tube([stem,1.155,Z],[stem,1.207,Z],.157,steel,9,true);
  }
  const riser=x-.22*side,Z=z+d*.5+.167;
  path([[riser,.296,Z-.09],[riser,.655,Z],[riser,.959,Z]],.108,steel,9);
  path([[riser,1.405,Z],[riser,1.706,Z],[riser,1.789,Z-.103],[riser,1.789,Z-.41]],.108,steel,9);
  for(let j=0;j<2;j++){
    const shaft=x+side*(.795-j*.52),Y=1.826+j*.617;
    tube([shaft,.987+j*.34,Z-.235],[shaft,Y,Z-.235],.047,steel,6);
    gauge(shaft,Y,Z-.214);
  }
}
/*@@include(rigPressure.js)*/
function drillBase(){
  for(const s of sides)for(const t of sides){
    const x=s*4.48,z=t*4.56;
    block(x,z,2.12,2.16,2.39,0x964128,'plate',0,'wall');
    box(x,2.39,z,2.28,.22,2.3,black);
    box(x,.34,z,2.17,.29,2.208,steel);
    for(const a of sides){
      if(a===t&&s===-t)sign(x,1.7,z+a*1.1,1.07,a>0?0:2,2);
      else if(a===t){
        box(x+.29,.99,z+a*1.14,.71,1.08,.15,marine);
        box(x+.29,1.21,z+a*1.22,.51,.33,.041,black);
        for(let i=0;i<3;i++)box(x+.14+.15*i,1.21,z+a*1.25,.077,.16,.026,i?lime:orange,'bulb','glow');
        sign(x+.29,.76,z+a*1.225,.43,a>0?0:2,11);
      }else{
        tube([x-.77,1.93,z+a*1.127],[x+.77,1.93,z+a*1.127],.064,steel,7,true);
        for(const k of sides)tube([x+.77*k,1.92,z+a*1.127],[x+.77*k,.33,z+a*1.127],.064,steel,7,true);
      }
      for(const b of sides){
        box(x+1.03*a,1.37,z+b*1.04,.19,2.07,.19,yellow);
        for(let j=0;j<4;j++)box(x+1.03*a,.62+.25*j,z+b*1.04,.198,.104,.198,black);
      }
      tube([x+.48*a,0,z],[x+.48*a,4.14,z],.21,ochre,8,true);
    }
    box(x,3.25,z,1.05,1.76,1.05,steel);
    for(const a of sides)box(x+.51*a,3.29,z,.24,1.86,1.26,yellow);
    luminaire(x-.48*s,3.47,z-t*1.03,.83,t<0);
  }
  // The travelling block and its drill pipe disappear into the rotary table.
  const z=-1.57;
  barrier(0,z,2.23,2.22,1.17);
  for(const [y,h,r,c] of [[0,.21,1.25,black],[.21,.32,1.14,red],[.53,.18,1.19,black],[.71,.34,1.05,red],[1.05,.12,1.12,silver],
    [1.17,.23,.61,black],[1.4,.25,.54,ochre],[1.65,14,.216,steel]]){
    tube([0,y,z],[0,y+h,z],r,c,14,true);
  }
  barrier(0,z,1.04,1.04,.49,1.17);barrier(0,z,.41,.41,10,1.66);
  for(let i=0;i<12;i++){
    const a=i*tau/12,x=.93*cos(a),Z=z+.93*sin(a);
    tube([x,1.17,Z],[x,1.25,Z],.061,black,6,true);
  }
  ring(0,.83,z,1.14,.041,yellow,1,16);
  // Hydraulic lines bow away from the kelly and return to its guide.
  for(const s of sides)path([[.18*s,1.57,z],[.31*s,2.51,z+.27],[.25*s,3.31,z+.22],[.15*s,3.62,z]],.057,black);
  tube([0,3.53,z],[0,3.76,z],.328,yellow,9,true);
  cargo(-6.48,.2,1.47,2.63,2.15,blue,4);
  cargo(-.7,-5.59,2.48,1.4,2.14,steel,11);
  cargo(5.95,.11,1.47,2.44,1.05,yellow,10);
  cargo(-2.29,4.26,1.28,1.68,.92,steel);
  cargo(2.38,-3.27,1.22,1.86,1.14,marine);
}
function deck(){
  flat(0,0,0,deckWidth,deckDepth,white,'deck','bodywork',1,1);
  // The outer rail is just beyond the walkable steel, so it cannot be
  // vaulted into the sea. Gaps in its uprights remain real shot lines.
  for(const s of sides){
    railing(s*(W+.05),-D,s*(W+.05),D);
    railing(-W,s*(D+.05),W,s*(D+.05));
    for(let j=-18;j<21;j+=6)beacon(s*(W+.03),1.06,j,j>5?0x61fc9c:0xff4711,.052);
    for(let j=-15;j<16;j+=3)beacon(j,.13,s*21.48,s>0?0x3affb9:0xff4711,.068);
    for(const z of [-18,-7.9,8,17.7]){
      const x=s*17.42;
      tube([x,0,z],[x,3.8,z],.064,steel,7,true);
      tube([x,3.8,z],[x-1.14*s,4.06,z],.064,steel,6);
      box(x-1.08*s,3.94,z,.66,.24,.39,black);
      luminaire(x-1.08*s,3.789,z,.47,z>1);
    }
  }
  for(let j=0;j<18;j++){
    const a=tau*j/18,x=-3+cos(a)*5.97,z=15.25+sin(a)*5.97;
    tube([x,0,z],[x,.026,z],.119,black,7,true);
    tube([x,.026,z],[x,.038,z],.085,0x53ffbf,7,true,.078,'bulb','glow');
    floor.emitters.push(x,.047,z,.09,.54,.37,.56);
  }
  // Exposed steel brackets and a loose rubber lead on the power cart.
  for(const s of sides){
    for(const z of [12.06,-12.63])box(17.57*s,.913,z,.19,.13,.08,silver);
    for(const x of [4.51,5.862]){
      for(const k of sides)box(x*s+k*.418,4.138,-10.429,.079,.065,.593,steel);
      path([[x*s,3.751,-10.391],[x*s,3.635,-10.391],[(x-.41)*s,3.599,-10.537],[(x-.41)*s,3.599,-10.726]],.029,rubber);
    }
    box(s*6.394,1.92,-9.895,.107,.18,.212,steel);
    box(s*7.101,2.692,-9.93,.18,.171,.219,marine);
    box(s*7.105,2.692,-9.841,.091,.081,.27,steel);
  }
  path([[-5.71,.413,11.282],[-5.742,.292,11.45],[-5.85,.028,11.495],[-6.566,.027,11.394],
    [-6.83,.027,11.22],[-7.72,.028,10.961],[-8.18,.023,10.627],[-8.52,.029,10.255],[-8.408,.02,9.518],[-8.11,.339,9.198]],.022,rubber,5);
  controlRoom();
  casing(0,-11.31,2.09,marine);
  drillBase();
  // The service runs along each side offer a longer alternative to the
  // drill floor. Offset cover alternates the open ocean and plant sides.
  separator(-11.69,-12.64,5.75,0xbbd1c7);
  separator(12.58,-15.05,5.76,0xb5c9c4);
  cargo(-14.98,-4.57,3.23,2.11,2.48,0x974025);
  cargo(14.99,-7.52,3.26,2.11,2.48,0x305b71);
  cargo(15.53,9.63,2.5,1.93,1.27,steel,10);
  winch(-11.19,-6.21);winch(9.95,-8.09,red);
  processBank(-10.17,-.38,6.85,1);
  processBank(12.16,3.09,5.29,-1);
  casing(-13.24,5.06,2.11,blue);
  casing(8.76,-3.81,2.19,blue);
  casing(-15.82,-16.05,1.28,orange);
  casing(15.73,-18.42,1.31,silver);
  cargo(-10.75,-19.57,3.68,1.79,1.06,marine,4);
  cargo(9.99,-18.9,1.88,1.67,2.09,red);
  // Shelter on the starboard side of the approach. A dry, covered path
  // around the post with a view out to the flare boom.
  cargo(11.45,15.6,5.54,2.32,2.61,0x1f7580,1);
  roof(11.45,13.63,6.25,6.85,3.04);
  windMast();
  for(const s of sides){
    const x=11.45+s*2.96;
    stanchion(x,10.46,3.08,.097);barrier(x,10.46,.26,.27,3.08);
    stanchion(x,16.75,3.08,.098);barrier(x,16.75,.26,.27,3.08);
    luminaire(x-s*.85,2.89,12.26,1.25,true);
  }
  box(11.45,3.31,13.64,6.34,.19,6.95,yellow);
  for(const s of sides)railing(8.36,13.62+s*3.35,14.56,13.62+s*3.35,3.398);
  sign(11.45,2.64,10.19,2.05,2,1);
  sign(11.45,2.89,17.11,2.09,0,1);
  extinguisher(13.37,14.218,-1);
  cargo(8.37,5.91,1.57,2.12,1.61,red);
  cargo(5.43,14.66,2.95,1.81,1.15,steel,7);
  cargo(-4.76,9.54,3.61,1.78,1.5,marine,14);
  cargo(-10.43,10.09,2.73,4.56,2.54,0xbb4e1c);
  cargo(-13.7,17.72,4.09,1.83,2.58,marine,10);
  cargo(-13.39,11.5,1.1,1.73,1.17,cream);
  winch(-11.83,14.39);winch(5.35,8.15,red);
  // An A-shaped frame carries the muster board and lifebuoy, leaving
  // both sides of the zone free for the entire team to move through.
  block(3.83,11.71,.22,1.79,2.46,0x264851);
  sign(3.706,1.84,11.71,1.54,3,1);sign(3.954,1.84,11.71,1.54,1,1);
  for(const s of sides)for(const t of sides){
    const x=3.83+s*.19;
    box(x,1.231,11.71+t*.137,.226,.053,.047,silver);
    box(x+s*.093,1.28,11.71+t*.137,.043,.14,.046,silver);
  }
}
