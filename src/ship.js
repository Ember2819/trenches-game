// A break-bulk carrier with a raised bridge aft and two container bays.
// The deck is continuous through the accommodation block.
function vessel(){
  /*@@include(shipGear.js)*/
  const deckPaint=0x537471,rail=0xd3d4bb,sill=0xaeb9ab;
  box(0,-2.7,0,19.8,5.4,56.4,0x202d38,'steel','wall');
  for(const s of sides){
    box(s*9.91,-3.92,0,.07,1.2,56.4,rust);
    box(s*9.91,-.38,0,.075,.48,56.4,black);
    sign(s*9.96,-1.17,23.1,3.5,s>0?1:3,0);
    // A raised handrail can be fired through. The plan boundary at the
    // inner edge keeps players on deck even during a vault.
    for(const y of [.36,.71,1.04])pipe([9.68*s,y,-28],[9.68*s,y,28],y>1?.036:.021,rail,5);
    for(let i=-28;i<=28;i+=2){
      box(s*9.68,.54,i,.065,1.07,.066,rail);
      box(s*9.68,.065,i,.14,.13,.16,steel);
    }
    box(s*9.67,.08,0,.15,.16,56,steel);
    for(const y of [.38,.72,1.04])pipe([-9.7,y,28*s],[9.7,y,28*s],.03,rail,5);
    for(let j=-9;j<=9;j+=2)box(j,.53,s*28,.06,1.06,.06,rail);
    for(const i of [-25,-7,5,25]){
      const x=s*8.85;
      block(x,i,.78,1.28,.17,steel);
      if(i===25||i===-7)fairlead(s,i);
      for(const t of sides){
        pipe([x,.13,i+.32*t],[x,.75,i+.32*t],.195,black,10);
        const Z=i+.32*t;
        pipe([x,.595,Z],[x,.692,Z],.195,black,10,'print','steel',.253);
        pipe([x,.691,Z],[x,.733,Z],.251,0x908d7c,10,'print');
        box(x,.74,Z,.46,.073,.46,steel);
        flat(x,.779,Z,.372,.376,0x3d494a,'steel','print');
        for(const q of sides)box(x+.163*q,.79,Z,.04,.021,.041,grey,'plain','print');
      }
      deck.walls.push({x,z:i,y:.17,w:.44,d:1.14,h:.6});
    }
  }
  // Battered bow with a high breakwater and a narrow forecastle.
  const bow=[[28.05,9.88],[31,9.21],[34,7.83],[37,5.59],[39,3.1],[40.6,.16]];
  for(const s of sides)for(let i=1;i<bow.length;i++){
    const [z0,w0]=bow[i-1],[z1,w1]=bow[i];
    const a=[w0*s,0,z0],b=[w1*s,0,z1];
    const c=[w0*s*.66,-4.9,z0],d=[w1*s*.66,-4.9,z1];
    const base=[0,0,z0],tip=[0,0,z1];
    if(s>0){quad(a,base,tip,b,deckPaint,'steel','hull');quad(a,b,d,c,navy,'steel','hull')}
    else{quad(base,a,b,tip,deckPaint,'steel','hull');quad(b,a,c,d,navy,'steel','hull')}
    pipe(a,b,.14,rust,6,'hull');
    pipe(a,[s*w0,1.1,z0],.047,rail,6,'hull');
    for(const y of [.53,1.08])pipe([s*w0,y,z0],[s*w1,y,z1],.035,cream,5,'hull');
  }
  for(const x of [-2.4,2.4])windlass(x);
  // The hatch is made of overlapping steel leaves. Wear and patches of
  // anti-slip paint stop at each weld and run under the lashings.
  for(let i=0;i<8;i++)for(let j=0;j<20;j++){
    const x=(i-3.5)*2.4,z=(j-9.5)*2.8;
    const col=z< -9&&z> -26.5&&Math.abs(x)<7.5?0x6c7469:pick([deckPaint,0x516f6e,0x516d6a,0x526e70]);
    flat(x,.002,z,2.4,2.8,col,'steel','tile',1,1);
  }
  for(const s of sides){
    for(const x of [7.8,8.07])flat(x*s,.007,1.9,.061,51.8,yellow,'plain','print');
    for(let z=-26;z<28;z+=2.8){
      flat(s*9.41,.005,z,.34,.64,black,'plain','print');
      for(let j=0;j<6;j++)flat(s*9.41,.008,z+j*.092-.24,.36,.034,steel,'plain','print');
    }
    flat(s*6.8,.006,21.55,.14,9.5,cream,'plain','print');
    for(let i=-6;i<=6;i++)flat(i,.007,21.55+s*4.75,.72,.14,yellow,'plain','print');
  }
  for(let i=0;i<36;i++){
    const a=i*tau/36,b=a+tau/36;
    const v=(r,t)=>[.83+r*cos(t),.013,23.45+r*sin(t)];
    quad(v(3.6,a),v(3.6,b),v(3.82,b),v(3.82,a),0xe3d7a6,'plain','print');
  }
  for(const s of sides)flat(.83+1.1*s,.015,23.45,.42,3.3,cream,'plain','print');
  flat(.83,.015,23.45,2.3,.39,cream,'plain','print');
  const cargo=[0xb84c2d,0x30647a,0x366b59,0x6c3830,0xb6a776,0x324667,0x8ba09c];
  let serial=0;
  function container(x,z,n,c,open=false){
    const w=2.48,d=6.12,h=2.62;
    for(let i=0;i<n;i++){
      const y=i*h,col=cargo[(c+i*3)%cargo.length],id=serial++;
      if(i||!open)deck.walls.push({x,z,w,d,h,y});
      else{
        for(const s of sides)deck.walls.push({x:x+1.2*s,z,w:.08,d,h,y});
        deck.walls.push({x,z,w,d,h:.12,y:h-.12});
        flat(x,.03,z,w,d,0x57402e,'steel');
        flat(x,h-.11,z,-w,d,steel);
      }
      for(const s of sides){
        const X=x+w/2*s,Z=z+d/2*s;
        face(X,y+h/2,z,d,h,s>0?1:3,col,'ribs','bodywork',2.5,1,0,0,[.43,.43,1,1]);
        if(open&&!i)face(X-.08*s,y+h/2,z,d,h,s>0?3:1,0x637372,'ribs','bodywork',2.5,1,0,0,[.2,.2,.49,.49]);
        for(const t of sides){
          box(X-s*.04,y+h/2,z+t*(d/2-.04),.125,h,.125,col);
          box(X,y+h/2+t*1.22,z,.09,.145,d,col);
        }
        box(X,y+.09,Z,.14,.18,.135,steel);
        if(open&&!i)continue;
        const side=s>0?0:2;
        face(x,y+h/2,Z,w,h,side,col,'ribs','bodywork',1,1,0,0,[.43,.43,1,1]);
        box(x,y+1.31,Z+s*.011,.075,2.5,.055,black);
        for(const t of sides){
          const u=x+t*1.134;
          sign(u,y+2.421,Z+s*.056,.182,side,42,.273);
          sign(u,y+.191,Z+s*.056,.182,side,42,.273);
          for(const Y of [.517,1.766,2.108]){
            face(u,y+Y,Z+s*.053,.216,.084,side,steel,'plain','print');
            face(u+t*.055,y+Y,Z+s*.056,.028,.11,side,sill,'plain','print');
          }
        }
        for(const xo of [-.9,-.38,.38,.9]){
          const X=x+xo;
          box(X,y+h/2,Z+s*.062,.042,2.43,.043,sill);
          box(X+.08,y+.86,Z+s*.092,.21,.041,.035,steel);
          box(X+.117,y+.854,Z+s*.114,.043,.136,.022,rust,'plain','print');
          for(const k of [.29,1.31,2.31])box(X,y+k,Z+s*.074,.084,.106,.047,grey);
        }
        sign(x+.62*s,y+1.92,Z+s*.098,.91,side,16+id);
        if(id%3===0)sign(x-.61*s,y+1.78,Z+s*.098,.98,side,1+c%3);
        if(id%2===1)sign(x-.61*s,y+.48,Z+s*.098,.48,side,10);
        sign(X+.036*s,y+1.65,z,2.21,s>0?1:3,1+c%3);
      }
      flat(x,y+h,z,w,d,col,'ribs','bodywork',1,2.4);
    }
  }
  container(-5.32,8.6,2,0);
  container(-2.27,6.62,1,1,true);
  container(2.43,10.7,1,2);
  container(5.08,10.7,2,3);
  container(5.22,2.52,1,1,true);
  container(-5.51,.61,1,2);
  container(-2.48,-2.65,2,4);
  container(1.07,-3.55,1,0);
  /*@@include(shipSystems.js)*/
  // Covered winch motors, mooring line and spare drums.
  for(const [x,z,w,d,h] of [[-4.8,15.9,2.7,1.25,1.08],[4.9,16.42,2.66,1.56,1.23],[-1.1,14.2,1.78,1.31,.87],
    [6.12,-5.2,1.8,2.3,1.32],[-5.94,-5.45,2.3,1.8,.97],[1.65,5.3,2.1,1.25,.96]]){
    block(x,z,w,d,h,0x80715a);
    lash(x,z,w,d,h);
    for(const k of sides){
      sign(x,h*.5,z+(d*.5+.004)*k,w,k>0?0:2,40,h);
      sign(x+(w*.5+.004)*k,h*.5,z,d,k>0?1:3,41,h);
      for(const t of sides)box(x+k*(w/2-.017),h*.5,z+t*(d/2-.104),.054,h,.106,0x775234,'plain','print');
      for(const dy of [.069,h-.069])box(x,dy,z+d*.5*k,w,.123,.029,0x735639);
      for(const side of sides)box(x+k*(w/2-.025),h*.5,z+side*d*.5,.046,h,.06,steel);
    }
    for(const s of sides){
      for(const k of [-1,1])box(x+w*.33*s,h*.5,z+k*d*.5,.075,h+.012,.043,black);
      box(x+w*.33*s,h+.012,z,.075,.029,d,black);
      box(x+w*.5*s,.1,z,.08,.18,d,steel);
    }
    sign(x,h*.57,z+d*.5+.009,.53,0,z>15?10:13);
    flat(x,h+.004,z,w,d,0xb88e59,'plain','print');
    for(let k=1;k<5;k++)flat(x,h+.006,z+d*(k/5-.5),w,.012,0x462e19,'plain','print');
  }
  for(const [x,z] of [[-6.8,13],[.03,8.78],[6.92,-1.5],[-2.9,17.1]]){
    for(const t of sides){
      drum(x+.32*t,.007,z,t>0?red:navy);
      sign(x+.32*t,.444,z+.307,.354,0,t>0?38:39);
    }
    deck.walls.push({x,z,w:1.24,d:.6,h:.88});
  }
  // Two boarding ladders hook over the gunwales to the raiders' skiffs.
  for(const side of sides){
    const z=side<0?8.7:-2;
    for(const s of sides){
      const p=z+.293*s;
      pipe([side*10.34,-4.1,p],[side*9.99,1.24,p],.044,grey);
      pipe([side*9.99,1.24,p],[side*9.55,1.24,p],.044,grey);
      pipe([side*9.55,1.24,p],[side*9.55,.73,p],.047,black);
    }
    for(let k=0;k<16;k++)pipe([side*(10.337-.021*k),-3.96+k*.332,z-.31],[side*(10.337-.021*k),-3.96+k*.332,z+.31],.029,grey);
  }
  // Deck crane with a split boom, stays, running blocks and a dangling hook.
  const mast=-7.26;
  /*@@include(shipFittings.js)*/
  for(const [x,y,z,w,d,h,col] of [[mast,0,17,1.45,1.55,4.1,steel],[mast,4,17,2.03,2.22,1.73,yellow]]){
    block(x,z,w,d,h,col,'steel',y);
  }
  // Greased slew ring, grated access platform and caged maintenance ladder.
  for(let i=0;i<3;i++)pipe([mast,3.59+.13*i,17],[mast,3.7+.13*i,17],.96,i===1?black:yellow,16);
  box(mast,3.51,17,2.8,.11,2.89,steel);
  for(const s of sides){
    pipe([mast+.29*s,.28,17.88],[mast+.29*s,4.16,17.88],.035,yellow);
    for(const k of sides)pipe([mast+1.32*k,3.51,17+s*1.37],[mast+1.32*k,4.57,17+s*1.37],.032,steel);
    for(const y of [3.98,4.56]){
      pipe([mast-1.32,y,17+s*1.37],[mast+1.32,y,17+s*1.37],.032,yellow);
      pipe([mast+1.32*s,y,15.63],[mast+1.32*s,y,18.37],.032,yellow);
    }
  }
  for(let j=0;j<12;j++)pipe([mast-.29,.38+j*.29,17.88],[mast+.29,.38+j*.29,17.88],.027,grey);
  for(let i=0;i<5;i++)box(mast,1.32+i*.11,17.793,.94,.066,.08,black);
  sign(mast,2.37,17.783,.84,0,10);
  for(const s of sides){
    const X=mast+.44*s;
    pipe([X,5,17],[X,12.75,13.3],.13,yellow);
    pipe([X,5.6,17],[X,8.51,-2],.29,yellow);
    pipe([X,12.75,13.3],[X,8.51,-2],.032,black);
    pipe([X,12.75,13.3],[X,5,18.11],.025,black);
    pipe([X,8.51,-2],[mast,4.43,-2],.021,black);
  }
  for(let j=0;j<8;j++)pipe([mast-.44,5.6+.36*j,17-j*2.38],[mast+.44,5.96+.36*j,14.62-j*2.38],.08,yellow);
  box(mast,8.51,-2,1.16,.69,.7,yellow);box(mast,4.42,-2,.35,.55,.3,yellow);
  box(mast+.84,5.21,17.5,.5,.81,1.27,black);
  cargoMarkings();
  // Watertight doors and passageways. The frame is steel, the middle is
  // genuinely open. A rifle round can cross a thin internal partition.
  const inner=0xa2babb,paint=0xd6dcd2,trim=0x365654;
  function bulk(x,z,w,d,inside=true){
    block(x,z,w,d,3.06,inside?paint:cream,'steel',0,'wall');
    for(const [y,h,col] of [[.10,.19,trim],[.87,.074,inner],[2.97,.17,steel]]){
      box(x,y,z,w+.021,h,d+.021,col);
    }
  }
  deck.hatches=[];
  function partition(across,at,start,end,doors,exterior=false){
    const thick=exterior?.22:.12,span=(x,y,z,w,h,d,col)=>across?box(x,y,z,w,h,d,col):box(z,y,x,d,h,w,col);
    const wall=(a,b)=>{
      if(b-a<.002)return;
      if(across)bulk((b+a)/2,at,b-a,thick,!exterior);
      else bulk(at,(b+a)/2,thick,b-a,!exterior);
    };
    // Apply the paint stripe on the actual wall faces above the doors.
    // Port, starboard and the emergency passage carry distinct colours.
    for(const s of sides){
      if(exterior&&s*(across?at+17:at)>0)continue;
      const pos=at+(thick*.5+.005)*s;
      const band=(l,r,col)=>across?face((l+r)/2,2.631,pos,r-l,.121,s>0?0:2,col,'plain','print'):
        face(pos,2.631,(l+r)/2,r-l,.121,s>0?1:3,col,'plain','print');
      if(across&&at+s*1.2< -12&&at+s*1.2> -19.23){
        band(start,-1.4,0x2f735d);band(-1.4,1.64,red);band(1.64,end,0x3a788d);
      }else if(!across&&start===-19.23)band(start,end,s*at<0?red:at<0?0x2f735d:0x3a788d);
      else band(start,end,green);
    }
    let prev=start;
    for(const [c,width,id] of doors){
      const l=c-width/2,r=c+width/2;
      if(exterior)deck.hatches.push({across,at,l,r});
      wall(prev,l);prev=r;
      block(across?c:at,across?at:c,across?width:thick,across?thick:width,.55,cream,'steel',2.51,'wall');
      for(const s of sides){
        const X=c+s*(width/2+.011);
        span(X,1.25,at,.127,2.5,thick+.11,trim);
        span(X,1.25,at,.055,2.49,thick+.15,sill);
        for(const k of [.48,1.32,2.08])span(X,k,at,.145,.094,thick+.19,steel);
      }
      span(c,2.46,at,width+.16,.13,thick+.11,trim);
      span(c,.039,at,width,.073,thick+.134,yellow);
      if(across){
        sign(c,2.765,at+thick/2+.014,.84,0,id);
        const back=exterior?(at< -20?4:8):at===-19.23?(c< -2?34:c>2?35:33):at===-11.92?33:36;
        sign(c,2.765,at-thick/2-.014,.84,2,back);
      }
      else sign(at+(at>0?-1:1)*(thick/2+.016),2.04,c+.5*width+.41,.67,at>0?3:1,id);
    }
    wall(prev,end);
  }
  partition(true,-9,-7.51,7.51,[[-1.22,2.02,4],[5.3,1.77,4]],true);
  partition(true,-26.5,-7.51,7.51,[[.1,1.92,8]],true);
  for(const s of sides)partition(false,7.5*s,-26.5,-9,[[-20.3,1.74,8]],true);
  partition(true,-11.92,-7.5,7.5,[[-4.77,1.62,5],[.23,2.12,32],[4.42,1.62,6]]);
  partition(false,-1.4,-19.23,-11.92,[[-16.74,1.7,5]]);
  partition(false,1.64,-19.23,-11.92,[[-14.9,1.7,6]]);
  partition(true,-19.23,-7.5,7.5,[[-5.05,1.57,36],[.43,1.84,32],[4.42,1.74,36]]);
  partition(true,-21.56,-7.5,7.5,[[-3.7,1.59,7],[3.64,1.72,15]]);
  partition(false,-.98,-26.46,-21.56,[[-23.08,1.41,7]]);
  // Dark rubber sole plates, inset overhead tubes, insulated pipes and
  // cable ladders continue through the passageways into the cabins.
  box(0,3.19,-17.75,15.46,.28,17.98,0x828983,'steel','wall');
  deck.walls.push({x:0,z:-17.75,w:15.46,d:17.98,y:3.05,h:.28});
  for(const x of [-4.75,0,4.75]){
    for(const z of [-10.65,-15.35,-20.05,-24.75]){
      const emergency=x===0&&z===-15.35;
      box(x,2.94,z,1.37,.19,.42,steel);
      for(const s of sides)box(x,2.828,z+s*.076,1.13,.061,.07,emergency?0xff562a:0xe7fff6,'bulb','glow');
    }
    for(let j=0;j<3;j++){
      const X=x-.78-j*.14;
      pipe([X,2.815,-26.38],[X,2.815,-9.1],.069-j*.011,[red,steel,grey][j]);
      for(let k=0;k<7;k++)pipe([X,2.815,-10-2.43*k],[X,2.815,-10.09-2.43*k],.079-j*.011,black);
    }
  }
  for(const z of [-10.55,-20.41]){
    for(const s of sides)flat(0,.009,z+.75*s,14.64,.056,0xe8c275,'plain','print');
    for(const x of [-6.41,-2.7,2.67,6.47]){
      box(x,2.68,z,.08,.078,1.82,steel);
      for(let j=0;j<3;j++)box(x,2.825,z+j*.139-.31,1.9,.077,.083,j===1?rust:steel);
    }
  }
  for(const x of [-1.045,1.27])flat(x,.009,-15.6,.067,7.16,cream,'plain','print');
  accommodation();
  systems();
  // Lockers, instrument cabinets and emergency equipment.
  function locker(x,z,n,colour,turn=1){
    block(x,z,.61*n,.58,2.09,colour);
    for(let j=0;j<n;j++){
      const X=x+.61*(j-(n-1)/2),Z=z+turn*.31;
      box(X,1.11,Z,.578,1.85,.047,colour);
      for(let k=0;k<5;k++)box(X,1.68+.042*k,Z+turn*.03,.31,.019,.014,black);
      box(X+.215,1.18,Z+turn*.048,.054,.23,.043,steel);
      box(X-.084,1.53,Z+turn*.032,.19,.073,.011,cream);
    }
  }
  locker(-4.26,-18.87,5,0x74888a);locker(5.31,-18.86,5,0x9ca9a4);
  locker(-4.37,-26.08,6,green);locker(-6.65,-11.56,2,grey);
  // Engine control room. The motor starters occupy the aft bulkhead.
  // Keep the valve stems and isolators inside the cabinet's clearance.
  block(-7.16,-23.94,.45,4.48,2.24,trim);
  for(let j=0;j<4;j++){
    const z=-25.53+j*1.05;
    box(-6.91,1.22,z,.065,1.93,.999,j===1?inner:grey,'steel');
    box(-6.866,1.54,z,.036,.42,.8,black);
    for(let k=-2;k<=2;k++){
      const Z=z+k*.13;
      box(-6.842,1.54,Z,.018,.32,.088,steel);
      box(-6.827,1.51,Z,.015,.082+.041*((k+j+2)%4),.036,k===-2&&j===2?0xff6350:0x87e2ba,'bulb','glow');
      box(-6.848,1.14,Z,.073,.089,.078,k===2?red:black);
      box(-6.87,.45+.056*k,z,.017,.025,.59,steel);
    }
    box(-6.862,1.926,z,.033,.104,.45,cream);
    sign(-6.835,1.928,z,.409,1,37,.1);
    sign(-6.832,.458,z,.655,1,45,.281);
    box(-6.818,.84,z,.115,.118,.41,black);
  }
  flat(-6.51,.013,-23.94,.055,4.47,yellow);
  for(const k of [0,1]){
    const z=-24.91+k*1.78;
    pipe([-7.16,2.57,z],[-2.52,2.57,z],.135,k?green:rust,8);
    for(let j=0;j<5;j++)pipe([-6.8+j*.96,2.57,z],[-6.71+j*.96,2.57,z],.165,steel,8);
    pipe([-2.52,2.57,z],[-2.52,2.57,-26.46],.125,steel,8);
  }
  for(const x of [-3.39,-5.43]){
    block(x,-15.31,.89,2.22,.83,0x716152);
    box(x,.85,-15.31,1.02,.066,2.34,0xb69667);
    for(const s of sides)setting(x+s*.059,-15.31+s*.61,x< -4?s:-s);
    box(x,.927,-15.31,.324,.085,.237,0xa59a7b,'plain','print');
    sign(x,.962,-15.187,.223,0,46);
  }
  for(const [x,z] of [[5.07,-16.59],[2.38,-24.75],[6.8,-23.54]]){
    block(x,z,1.11,2.32,.66,steel);
    for(const y of [.74,1.67]){
      box(x,y,z,1.13,.19,2.36,0xaea99c,'steel');
      box(x,y+.136,z-.857,.87,.125,.56,0xdbd4bf);
      box(x,y+.111,z+.472,1.19,.079,1.26,0x395e6d);
    }
    for(const s of sides)for(const t of sides)box(x+.555*s,1.07,z+1.16*t,.053,2.1,.056,steel);
    deck.walls.push({x,z,w:1.15,d:2.39,y:.66,h:1.14});
  }
  for(const [x,z] of [[-3.3,-8.78],[3.1,-11.77],[-2.05,-19.1],[5.99,-21.42]]){
    box(x,1.26,z,.76,.93,.27,red);box(x,1.26,z+.15,.65,.81,.052,cream);
    sign(x,1.3,z+.186,.55,0,9);
    pipe([x+.67,.25,z],[x+.67,.87,z],.13,red,10);
    box(x+.67,.89,z,.19,.16,.19,black);
  }
  // Bridge wings, staggered rows of deadlights, overhanging sun visors.
  box(0,6.59,-17.85,14.25,6.57,15.86,cream,'steel','hull');
  for(const y of [3.41,6.44,9.68]){
    box(0,y,-17.8,15.95,.26,17.66,grey,'steel','hull');
    for(const s of sides){
      for(let j=0;j<11;j++){
        const z=-10-j*1.56;
        box(s*7.9,y+.52,z,.063,1.08,.062,grey);
        box(s*7.15,y+1.85,z,.067,.85,1.05,black);
        deadlight(s*7.188,y+1.85,z,.92,.72,s>0?1:3);
      }
      for(const k of [.5,1.06])pipe([s*7.9,y+k,-25.68],[s*7.9,y+k,-9],.022,cream,5);
    }
    for(let j=0;j<11;j++)box((j-5)*1.576,y+.56,-9.02,.055,1.13,.052,cream);
    for(const k of [.48,1.06])pipe([-7.92,y+k,-9.02],[7.92,y+k,-9.02],.027,cream,6);
    if(y<9)for(let i=-4;i<=4;i++){
      box(i*1.51,y+1.84,-9.896,.807,.87,.14,steel);
      deadlight(i*1.51,y+1.85,-9.813,.69,.739);
      box(i*1.51,y+2.29,-9.774,.918,.064,.41,cream);
    }
  }
  sign(0,4.41,-9.778,2.27,0,0);sign(0,7.47,-9.76,2.05,0,14);
  box(0,11.18,-13.63,17.6,2.78,7.42,cream,'steel','hull');
  box(0,12.71,-13.56,18.4,.26,8.58,steel,'steel','hull');
  for(let i=-6;i<=6;i++){
    const x=i*1.34;
    box(x,11.62,-9.85,1.254,1.39,.15,black);
    deadlight(x,11.62,-9.758,1.131,1.27);
    pipe([x-.48,11.12,-9.71],[x+.22,12.14,-9.71],.028,black);
  }
  box(0,12.57,-21.66,4.22,5.8,4.7,red,'steel','hull');
  box(0,15.58,-21.66,4.3,.94,4.77,black,'steel','hull');
  for(const s of sides){
    pipe([1.04*s,15.71,-21.54],[1.04*s,16.84,-21.76],.56,steel,12);
    pipe([2.73*s,12.72,-13.7],[0,20.3,-13.7],.097,cream);
    pipe([8.38*s,12.74,-13.8],[0,21.2,-13.7],.018,black);
    box(8.78*s,12.03,-9.67,.24,.25,.23,s<0?0xfc4014:0x15ffa6,'bulb','glow');
    // Enclosed rescue launches beneath their davits.
    for(const k of [-1,1])pipe([7*s,6,-22+k*2.08],[9.55*s,8.57,-22+k*2.08],.135,cream);
    pipe([8.6*s,6.65,-24.7],[8.6*s,6.65,-19.3],.99,0xe36c27,10);
    for(const k of [-1,1])pipe([8.6*s,6.65,-22+k*2.69],[8.6*s,6.74,-22+k*3.7],1,0xe36c27,10,'solid','plain',.13);
  }
  for(const y of [14.2,16.7,18.2])box(0,y,-13.7,4,.13,.22,cream);
  pipe([0,12.7,-13.7],[0,21.42,-13.7],.17,cream,8);
  for(const s of sides)pipe([1.72*s,16.7,-13.7],[1.72*s,19.13,-13.7],.035,black);
  box(0,21.5,-13.7,.23,.3,.23,0xff1d0a,'bulb','glow');
  deck.screens=[{l:-7.12,r:7.12,z:-9.93,y:3.31,top:9.87}];
  for(const b of deck.walls){
    if(b.y||b.h<2.3||b.w<1.2)continue;
    const above=deck.walls.find(p=>p.y===b.h&&p.x===b.x&&p.z===b.z&&p.w===b.w&&p.d===b.d);
    deck.screens.push({l:b.x-b.w/2,r:b.x+b.w/2,z:b.z+b.d/2,y:0,top:b.h+(above?.h||0)});
  }
  finish(ship);
}
vessel();
