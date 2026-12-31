  kind='bodywork';
  const paint=0xf5591e,seat=0x346b79;
  function roundLamp(x,y,z,r,c,lit){
    const edge=(f,a,d)=>pt(x+f*r*cos(a*pi/8),y+f*r*sin(a*pi/8),z+d);
    for(let i=0;i<16;i++){
      for(const [a,b,h,d,t,l] of [[1,1.08,0,.046,coal,0],[1.08,.86,.046,.057,chrome,0],[.86,.8,.057,.035,iron,0],[.8,0,.035,.066,c,lit]])
        quad(edge(a,i,h),edge(a,i+1,h),edge(b,i+1,d),edge(b,i,d),t,STEEL,l);
    }
  }
  // One-piece pressed seat with the heel curled under the front.
  function shellSeat(x,seatColor){
    const skin=[[.025,.873],[.101,.88],[.149,.847],[.179,.605],[.217,.536],[.282,.499],
      [.489,.501],[.536,.471],[.547,.414],[.513,.376],[.038,.374]];
    const at=(s,i)=>{
      const [z,y]=skin[i],edge=abs(s)>.9?1:0;
      return pt(x+s*(i===0||i===1?.237:i===7||i===8?.257:.274),
        y+edge*(i>=4&&i<=6?.031:i<=1?-.026:0),z+edge*(i>=2&&i<=4?.029:0));
    };
    // Splayed edges on the backrest meet a dished pan. The pale edge
    // under the window belongs to the grab rail, not the upholstery.
    const curves=[-1,-.69,.69,1];
    for(let i=0;i<skin.length;i++){
      const j=(i+1)%skin.length;
      for(let f=0;f<3;f++){
        const l=curves[f],r=curves[f+1];
        quad(at(l,j),at(r,j),at(r,i),at(l,i),i===0?iron:seatColor,i===0?STEEL:6);
      }
    }
    for(const s of sides){
      // Join the back to the pan at the narrowest part of the curve.
      for(const [a,b,c,d] of [[0,1,2,3],[0,3,4,10],[10,4,5,6],[9,10,6,7],[7,8,9,9]]){
        const p=i=>at(s,i);
        if(s>0)quad(p(a),p(b),p(c),p(d),seatColor);
        else quad(p(b),p(a),p(d),p(c),seatColor);
      }
    }
    for(const y of [.751,.778])panel(x,y,.164,.206,.009,iron);
  }
  /*@@include(metroFittings.js)*/
  /*@@include(metroCab.js)*/
  function cab(front){
    // Sloping crown and chamfered corners wrap the driver's windows.
    const body=front?2.25:1.36;
    block(0,-body/2,2.88,body,2.79);
    // Keep occlusion below the sill and on the solid rear bulkhead.
    floor.occlusion.add(ox,oz-body*co,2.78,0,2.18);
    floor.occlusion.add(ox,oz-body*co/2,0,body-.19,.82);
    box(0,.388,-body/2-.081,2.9,.923,body-.17,paint);
    box(0,2.159,-body/2-.081,2.9,.19,body-.17,paint);
    box(0,.9,-body/2-.034,2.92,.11,body-.22,coal);
    driveStand(body,front);
    for(const s of sides){
      place(s*1.465,-body/2,s*pi/2,()=>{
        for(const h of [.923,1.896])box(0,h,0,body-.38,.065,.043,black);
        for(const k of sides)box(k*(body-.255)*.5,1.47,-.022,.256,1.24,.074,coal);
        box(0,1.997,-.022,body-.45,.203,.074,coal);
        windscreen(0,1.41,.023,body-.51,.916);
        // The driver's quarter light slides behind a fixed laminated pane.
        const split=body*.104;
        box(split,1.41,.03,.027,.941,.031,coal);
        box(split-.009,1.41,.044,.013,.883,.014,chrome);
        for(const h of [.941,1.88])box(0,h,.036,body-.48,.019,.033,iron);
        for(const h of [.965,1.848])box(0,h,.04,body-.51,.008,.014,chrome);
        for(let i=0;i<6;i++)panel(0,.183+.027*i,.025,body-.752,.013,coal);
        for(const k of sides){
          const X=k*(body-.61)*.5;
          for(const h of [.916,1.908,2.197])panel(X,h,.026,.019,.019,chrome);
          const u=k*(body-.406)*.5;
          box(u,.616,.03,.018,1.17,.029,coal);
          for(const h of [.39,.792])box(u,h,.052,.052,.094,.024,iron);
        }
        rod([split+.061,1.536,.053],[split+.061,1.322,.053],.012,chrome,5);
        for(const u of sides)box(u*(body-.31)/2,1.095,0,.065,2.19,.032,iron);
        box(0,.65,.02,body-.3,.061,.033,enamel);
        sign(board[5],0,.42,.024,.51,.135,.1);
        box(0,.03,.024,body-.31,.133,.042,iron);
      });
      // Form the corner post in three facets.
      const turn=(i,h)=>pt((1.25+.211*sin(i*pi/6))*s,h,-.169+.211*cos(i*pi/6));
      for(let i=0;i<3;i++){
        const a=s===1?i:i+1,b=2*i+1-a;
        for(const [h,H,t] of [[-.018,.847,paint],[.847,2.095,coal],[2.095,2.38,paint]])
          quad(turn(a,h),turn(b,h),turn(b,H),turn(a,H),t);
      }
    }
    box(0,.32,-.044,2.52,1.06,.178,paint);
    box(0,.925,.038,2.527,.164,.058,coal);
    box(0,2.021,.038,2.527,.15,.058,coal);
    box(0,1.483,.038,.165,.983,.058,coal);
    for(const s of sides)box(1.197*s,1.483,.038,.137,.983,.058,coal);
    box(0,.92,.07,2.41,.045,.016,chrome);
    box(0,.659,.061,2.72,.061,.027,enamel);
    box(0,.763,.059,2.72,.028,.03,enamel);
    for(const s of sides){
      const x=s*.6;
      for(const k of sides){
        box(x,1.48+.494*k,.079,1.146,.048,.042,black);
        box(x+.55*k,1.48,.079,.046,.963,.042,black);
      }
      windscreen(x,1.48,.103,1.057,.944);
      for(const k of sides){
        box(x+.539*k,1.482,.107,.017,.974,.017,iron);
        for(const r of sides){
          // Quadrant seals at each corner of the windscreen.
          const a=pt(x+.528*k,1.48+.471*r,.109),b=pt(x+.528*k,1.48+.389*r,.109),c=pt(x+.445*k,1.48+.471*r,.109);
          if(r===k)quad(a,c,c,b,black);else quad(a,b,b,c,black);
        }
      }
      rod([x+.33,1,.123],[x-.1,1.51,.133],.018,iron);
      rod([x-.36,1.19,.129],[x+.16,1.82,.129],.017,black);
      for(const j of [0,1]){
        const X=s*(.8+.27*j);
        roundLamp(X,.389,.058,.123,j?front?0xffe7b2:signal:0xe5d1a4,j?front?3.2:1.9:.04);
        if(j){
          flare(X,.45,.184,.229,front?.173:.016,.049,.83);
          lampAt(X,.44,.59,front?0xffdda1:signal,front?1.55:1.29,front?.68:1,4.18,.32,.34);
        }
      }
      box(s*.987,.103,.076,.57,.077,.118,coal);
      rod([s*1.178,.92,.081],[s*1.178,.679,.174],.021,chrome);
      rod([s*1.178,.679,.174],[s*.712,.679,.174],.021,chrome);
      rod([s*.712,.679,.174],[s*.712,.92,.081],.021,chrome);
      box(.521*s,-.19,.104,.33,.178,.285,iron);
      cable([.73*s,-.113,.068],[.26*s,-.14,.17],.314,.041);
    }
    box(0,2.29,-.024,2.42,.442,.132,paint);
    box(0,2.29,.052,1.84,.363,.096,coal);
    sign(front?ROUTE:VESPER,0,2.29,.104,1.741,.29,.87);
    box(0,.417,.069,.623,.247,.032,coal);
    sign(board[5],0,.417,.088,.488,.146,.12);
    box(0,-.044,.054,2.64,.186,.27,iron);
    box(0,-.098,.224,2.23,.118,.143,coal);
    box(0,-.171,.312,.42,.218,.39,black);
    box(0,-.174,.487,.51,.254,.113,iron);
    for(let i=0;i<7;i++)box(0,.207-i*.029,.082,.92,.012,.033,coal);
    // Bulkhead at the passenger end of the cab.
    place(0,-body,pi,()=>{
      box(0,1.11,0,2.82,2.22,.096,0xcac4b2);
      box(0,1.054,.065,.95,2.108,.04,iron);
      box(0,1.029,.084,.88,2.058,.041,0x9faeab);
      box(0,1.53,.104,.648,.67,.045,coal);
      panel(0,1.53,.129,.59,.61,0x242d30,GLASS);
      sign(board[4],0,1.06,.111,.637,.14,.14);
      box(.343,.97,.153,.152,.036,.115,chrome);
      sign(MAP,-.922,1.45,.052,.67,.837,.064);
      sign(posters[+front],.92,1.45,.052,.546,.918,.064);
    });
  }
  place(0,9.14,0,()=>cab(true));place(0,-12.78,pi,()=>cab(false));
  box(0,-.085,-2.27,2.93,.167,18.44,coal);
  pavement(-1.4,1.4,-11.43,6.92,0,0x827d6f,STEEL);
  block(0,-2.27,2.99,18.44,.4,2.283);
  // The crown is rolled in broad strips. The fender and rails continue
  // across the whole unit, including the motor compartments.
  for(let k=0;k<12;k++){
    const rim=(j,z)=>pt(-1.46*cos(j*pi/12),2.174+.547*sin(j*pi/12),z);
    quad(rim(k,-12.78),rim(k,9.14),rim(k+1,9.14),rim(k+1,-12.78),k===0||k===11?paint:iron);
    for(const s of sides){
      const Z=s===1?9.14:-12.78,a=s===1?k:k+1,b=2*k+1-a;
      quad([rim(a,Z)[0],2.16,Z],[rim(b,Z)[0],2.16,Z],rim(b,Z),rim(a,Z),paint);
    }
  }
  for(let j=0;j<18;j++){
    box(0,2.31,-10.915+j,2.8,.061,1,enamel);
    if(j%2===0)fluorescent(0,-10.5+j,2.23,1.55,2.31,j!==8,j%4?.06:.23,0xffdd98,1.22);
  }
  box(0,2.31,6.68,2.8,.061,.64,enamel);
  for(const s of sides){
    rod([.693*s,2,-11.43],[.693*s,2,6.91],.023,chrome);
    box(.99*s,2.242,-2.27,.51,.09,18.44,0xc7c9bc);
    box(.914*s,2.185,-2.27,.115,.026,18.44,iron);
    box(1.418*s,2.13,-2.27,.12,.233,18.45,paint);
    block(1.418*s,-2.27,.13,18.45,.25,2.012);
    for(const z of [-10,-5,0,5]){
      box(1.449*s,.004,z,.211,.021,1.813,chrome);
      box(1.44*s,.013,z,.093,.023,1.792,gold);
      box(1.491*s,2.135,z,.033,.088,1.6,coal);
      box(1.513*s,2.135,z,.016,.046,.698,0x6dffaa,STEEL,1.82);
      for(const e of sides){
        const X=e*.887+z;
        box(1.431*s,1.007,X,.157,2.015,.074,coal);
        box(1.483*s,1.007,X,.081,2.015,.045,chrome);
        box(1.32*s,1.016,X,.047,2.032,.04,gold);
        rod([1.31*s,.057,X],[.704*s,.59,X],.022,chrome);
        rod([.704*s,.59,X],[.704*s,2.026,X],.022,gold);
        block(1.025*s,X,.655,.057,2);
        carRail(s,X);
      }
    }
    for(const [a,b] of [[-11.42,-10.897],[-9.103,-5.897],[-4.103,-.897],[.897,4.103],[5.897,6.89]]){
      const z=(a+b)/2,w=b-a;
      block(1.413*s,z,.187,w,2.206);
      floor.occlusion.add(1.407*s,z,0,w,.76);
      place(1.407*s,z,s*pi/2,()=>{
        box(0,.38,0,w,.76,.135,paint);
        box(0,.659,.075,w,.08,.022,enamel);
        box(0,.765,.052,w,.041,.056,enamel);
        if(w>2)for(const e of sides){
          // Flush service hatches, pressed louvres and the two latches.
          const u=e*.81;
          panel(u,.398,.069,1.359,.44,0x843515);
          panel(u,.401,.071,1.337,.423,0xde4919);
          for(let i=0;i<5;i++){
            panel(u-.322,.292+.049*i,.074,.448,.021,0x55271c);
            panel(u-.322,.304+.049*i,.076,.463,.009,0xff9651);
          }
          for(const k of sides)box(u+k*.58,.569,.08,.067,.033,.014,chrome);
        }
        for(let j=0;j<3;j++)box(0,.083+.099*j,.08,w,.029,.02,0xb64017);
        box(0,1.948,0,w,.255,.132,iron);
        box(0,2.064,.086,w,.098,.052,paint);
        if(w<1.4){
          box(0,1.298,0,w,1.073,.13,paint);
          box(0,1.33,-.067,w,1.86,.013,enamel);
          sign(parts[2],0,1.39,.07,.39,.39,.094);
          return;
        }
        // Open lights in rubber reveals. A round through a window
        // really goes through. The solid sill and door posts stop it.
        for(const e of sides){
          box(1.467*e,1.29,0,.269,1.082,.137,paint);
          box(1.37*e,1.29,.037,.091,1.082,.107,black);
          box(1.461*e,1.374,-.071,.281,1.334,.014,enamel);
          box(1.55*e,.984,.089,.027,1.93,.012,coal);
          box(.68*e,1.713,0,.033,.32,.043,chrome);
          box(1.298*e,1.833,.082,.127,.126,.008,black);
        }
        for(const h of [.82,1.81,1.57]){
          box(0,h,0,2.73,.069,.151,black);
          box(0,h+.02,.079,2.67,.019,.013,chrome);
        }
        box(0,1.31,0,.087,1.031,.156,black);
        box(0,1.31,.081,.022,1.031,.011,chrome);
        sign(board[5],0,.477,.083,.43,.12,.1);
        box(-1.47,.92,.09,.067,.133,.029,gold);
        box(-1.47,.93,.113,.04,.041,.008,0x4ef3a5,STEEL,1);
        place(0,-.081,pi,()=>{
          sign(STOPS,0,1.966,.014,2.07,.201,.098);
          box(0,.239,.268,3.03,.293,.505,iron);
          block(0,.268,3.05,.535,.876);
          for(let j=-2;j<=2;j++){
            const x=j*.59;
            shellSeat(x,j===1?0xa6431c:seat);
          }
          // Swing the three pieces as one handle about the rail. Keep
          // thin moving pieces out of the fixed ballistic hull.
          const shell=kind;kind='scraps';
          carPlinth();carControls(1.463);
          for(let j=-2;j<=2;j++){
            const x=j*.59,[px,,pz]=pt(x,2,.618);
            fitting=16+grips.length;
            grips.push({x:px,z:pz,theta:0,v:0});
            for(const e of sides)rod([x,2,.618],[x+e*.083,1.786,.615],.012,iron,4);
            rod([x-.09,1.786,.615],[x+.09,1.786,.615],.02,gold);
          }
          fitting=0;kind=shell;
        });
      });
    }
  }
  // Stop blocks and rubber buffers stand just beyond the driver's cab.
  box(0,-.375,9.81,3.1,.74,.38,black);
  block(0,9.615,3.1,.77,.31);
  box(0,.04,9.8,2.49,.27,.32,iron);
  box(0,.182,9.76,2.78,.226,.376,rust);
  sign(WARNING,0,.173,9.951,2.663,.173,.163);
  for(const s of sides){
    rod([s*.83,.051,9.43],[s*.83,.051,9.75],.137,coal);
    box(s*.83,.051,9.375,.39,.35,.155,black);
    box(s*1.344,.332,9.95,.101,.65,.065,coal);
    roundLamp(s*1.343,.66,9.964,.076,signal,2.31);
  }
