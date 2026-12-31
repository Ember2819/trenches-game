// The rail is still hung at one end on the exposed ward. Loops slide
// together at the low end and the outer curtain has ripped away below.
function tornWard(){
  const rail=(t,y=0)=>[-1.26+4.67*t,6.69-.64*t+y,11.26+.48*t];
  tube(rail(0),rail(1),.036,0x958a71,'solid',6);
  for(const t of [.06,.73]){
    const [x,y,z]=rail(t);
    tube([x,y,z],[x,7.42,z],.017,iron,'solid',5);
  }
  function screen(from,to,n,torn){
    const point=(i,j)=>{
      const u=i/n,v=[0,.12,.71,.763,.801,1][j];
      const t=from+(to-from)*u;
      const fold=Math.sin(2.7*i)+.3*Math.sin(i*5.3+v);
      const [x,y,z]=rail(t,-.08);
      const drop=torn?1.67+.52*Math.sin(u*4.4)+.17*Math.cos(11.7*u):1.95-.18*u;
      return [x+(.18*u+.083*Math.sin(i))*v,y-v*drop+(j===5&&torn?.114*Math.sin(13*i):0),
        z+fold*(.085+.042*v)+.48*v*v+.15*Math.sin(3.5*u)*v];
    };
    for(let i=0;i<n;i++){
      if(i%2===0)tube(rail(from+(to-from)*i/n),point(i,0),.012,iron,'solid',4);
      for(let j=0;j<5;j++){
        if(torn&&j===4&&(i===3||i===10))continue;
        const c=j===2?0xdbd4ad:j===3?0x445956:torn?0x77a599:0x628a87;
        const a=point(i,j+1),b=point(i+1,j+1),C=point(i+1,j),d=point(i,j);
        const shade=(.9+.25*Math.sin(i*2.7))*(j===4?.66:1);
        paperFace(stationery.cotton,a,b,C,d,c,i/n,.15+.13*(4-j),(i+1)/n,.15+.13*(5-j),shade,shade*1.18);
      }
    }
  }
  screen(.034,.177,10,false);screen(.579,.939,16,true);
  const wire=[1.34,6.98,10.11];
  cable(wire,[1.36,6.28,10.7],.19,.013);
  box(.64,6.41,10.71,1.53,.114,.2,iron,'solid',0,-.18);
  box(.63,6.34,10.74,1.33,.047,.117,0x9ed9cc,'unlit',0,-.18);
  tube([-.031,6.53,10.7],[-.031,7.4,10.7],.015,iron,'solid',4);
  for(const x of [-2.92,-2.26]){
    box(x,5.71,10.612,.57,.77,.058,iron,'solid');
    panel('notice',plaster,x,5.71,10.647,.508,.704);
  }
}

// Roofline sight lines show the tops of the broken plates and the rooms
// behind them. Fade the fallen plaster into shadow under each overhang.
function exposedRooms(k,y){
  const blue=k===2?0x576478:0x426358;
  quad('wall',0xb1a894,[-4.87,y+.009,11.804],[5.29,y+.009,11.804],
    [5.29,y+.009,7.74],[-4.87,y+.009,7.74],2.63,1.12,k*.43,.2,.49,.085);
  // The corridor continues behind the damaged rooms. The nearest door
  // has been lifted off one hinge and is leaning towards the street.
  const X=k===2?2.98:k===3?-1.83:2.89;
  panel('wall',blue,0,y+.68,7.746,10.7,1.36);
  panel('solid',shadow,X,y+1.2,7.76,1.48,2.4);
  box(X-.36,y+1.12,8.21,1.15,2.23,.089,blue,'wall',-.83,k===1?.12:0);
  for(const s of [-1,1])box(X+s*.752,y+1.22,7.81,.098,2.44,.17,iron,'solid');
  box(X,y+2.45,7.81,1.61,.13,.17,iron,'solid');
  if(k===1)return;
  const R=k===2?-1.81:2.42;
  box(R,y+1.72,10.96,2.163,3.46,.19,0x8a7960);
  box(R,y+.674,11.076,2.16,1.35,.05,blue);
  box(R,y+1.349,11.088,2.16,.057,.074,green,'solid');
  panel('notice',rock,R-.42,y+1.96,11.066,.92,.77);
  const sign=k===3?-1:1;
  for(let i=0;i<5;i++){
    const a=.72*i-.49*k;
    const b=[sign*(i-1.22),y+3.57,12+.13*i],elbow=[b[0]+.16,y+2.87+.13*Math.cos(a),b[2]+.21];
    tube(b,elbow,.024,steel[i%3],'solid',4);
    tube(elbow,[b[0]+.411*Math.sin(a),y+1.91+.41*Math.cos(i*7),b[2]+.44],.023,iron,'solid',4);
  }
  // Fallen strip light, one intact suspension wire and a broken mullion.
  const a=sign*.194,low=y+2.344;
  box(a,low,11.81,2.49,.174,.256,iron,'solid',0,.447*sign);
  box(a,low-.082,11.94,2.29,.081,.174,0xacbcaa,'solid',0,.447*sign);
  tube([a+sign*.851,low+.42,11.82],[a+sign*.81,y+3.66,11.59],.02,iron,'solid',4);
  box(a-sign*1.236,y+1.14,11.88,.086,2.354,.087,iron,'solid',0,.103*sign);
}

const draft={value:new T.Vector2()};
// The hoop and bridles are rigid. A travelling wrinkle follows the line
// of tension, growing toward the tail as the rotor wash fills the cone.
// Only the sleeve gets this vertex shader. The shadow on the roof stays
// with the fixed mast and the fabric needs no per-frame buffer upload.
function sleeveShader(shader){
  shader.uniforms.roofAir=draft;
  shader.vertexShader='uniform vec2 roofAir;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float span=clamp((position.x-3.76)/2.68,0.,1.);
    float gust=roofAir.x,rotor=roofAir.y;
    float wave=gust*4.1-span*6.;
    float sway=sin(gust*1.48-span*1.1)+.43*cos(gust*.84);
    float ripple=sin(wave)+(.36+.37*rotor)*sin(2.4*wave+position.z*7.);
    transformed.y+=span*(span*(.73*rotor+.168*sway)+(.057+.072*rotor)*ripple);
    transformed.z+=span*(.43*sway-.713*rotor+.113*cos(wave*.89));
    transformed.x+=span*span*(.127*rotor+.072*sway);
  `);
}

// A suspended double-sided blade can be read above the reception desk
// while approaching from either side. Keep the lintel clearance below it.
function stairsBlade(x,z){
  const y=2.884;
  for(const s of [-1,1]){
    const u=x+s*.479;
    tube([u,3.15,z],[u,H,z],.012,iron,'solid',4);
    box(u,H-.02,z,.124,.04,.106,iron,'solid');
    panel('signs',white,x,y,z+s*.052,1.41,.674,s,s>0?19:18);
  }
  box(x,y,z,1.446,.714,.094,iron,'solid');
  box(x,y-.317,z,1.31,.026,.122,0x99c2b2,'unlit');
}

// Stamped fan guards and service panels. Only one pair of bolts per
// upright needs geometry. The blades and grilles share the paper atlas.
function rooftopUnit(x,z){
  const plate=0x697068;
  for(const s of [-1,1]){
    const Z=z+s*.891;
    for(const k of [-1,1]){
      const X=x+k*1.33;
      box(X,.77,Z,.064,1.358,.094,plate,'solid');
      for(const y of [.153,1.39])box(X,y,Z+s*.051,.027,.032,.02,shadow,'solid');
    }
    box(x,.769,Z,.095,1.361,.075,plate,'solid');
    panel('solid',shadow,x,.79,z+s*.811,2.637,1.2,s);
    for(let j=0;j<10;j++){
      const y=.213+j*.121;
      const a=x-1.297*s,b=x+1.297*s,F=z+s*.904,B=z+s*.817;
      quad('solid',j%3?0x737b71:0x74786c,[a,y,F],[b,y,F],[b,y+.099,B],[a,y+.099,B],.8,.08,j*.12,0,1,.32);
      quad('solid',iron,[a,y-.022,F],[b,y-.022,F],[b,y,F],[a,y,F]);
    }
    const sticker=(i,j)=>[x+s*(.824+i*.201),1.262+j*.094,z+s*.923];
    box(x+s*.824,1.262,z+s*.883,.428,.221,.071,plate,'solid');
    // Service tag uses just the barcode portion of the carton sheet.
    paperFace(stationery.label,sticker(-.94,-.88),sticker(.26,-.88),sticker(.26,.9),sticker(-.94,.9),0xbab6aa,.02,.039,.52,.6);
    const danger=sticker(.62,.81);
    quad('solid',0xf5ab26,sticker(.288,-.72),sticker(.976,-.72),danger,danger);
    const at=(i,j)=>{const p=sticker(i,j);p[2]+=.002*s;return p};
    quad('solid',shadow,at(.56,-.231),at(.68,-.231),at(.69,.39),at(.54,.39));
    quad('solid',shadow,at(.56,-.563),at(.68,-.563),at(.68,-.33),at(.56,-.33));
    const X=x+s*.735;
    tube([X,1.587,z],[X,1.624,z],.613,shadow,'solid',16);
    tube([X,1.621,z],[X,1.651,z],.159,plate,'solid',10);
    const fan=(r,a,y)=>[X+r*Math.cos(a),y,z-r*Math.sin(a)];
    const centre=fan(0,0,1.62);
    for(let k=0;k<16;k++){
      const a=pi*k/8;
      quad('solid',shadow,fan(.611,a,1.62),fan(.611,a+pi/8,1.62),centre,centre);
      if(k%2)continue;
      quad('solid',iron,fan(.12,a,1.628),fan(.56,a+.13,1.629),fan(.544,a+.61,1.65),fan(.143,a+.46,1.64));
      quad('solid',plate,fan(.162,a,1.651),fan(.162,a+pi/4,1.651),[X,1.651,z],[X,1.651,z]);
    }
    for(let i=-4;i<=4;i++){
      const r=Math.sqrt(.36-(i*.13)**2);
      box(X+i*.13,1.659,z,.022,.018,2*r,plate,'solid');
    }
    const side=x+1.45*s;
    box(side,.816,z,.038,1.245,1.28,plate,'wall');
    const label=(region,u,y,w,h,tint=white)=>{
      const q=(i,j)=>[side+s*.021,y+j*h/2,z-s*(u+i*w/2)];
      paperFace(region,q(-1,-1),q(1,-1),q(1,1),q(-1,1),tint);
    };
    label(stationery.vents,.063,1.01,.925,.55,0xbbbaab);
    label(stationery.vents,-.255,.536,.339,.16);
    box(side+s*.026,.568,z-s*.49,.06,.303,.068,iron,'solid');
  }
}

// Recessed lights, scuffed touchdown marks and the windsock on the
// parapet. All poles stay outside the helicopter's arrival and ascent.
function padDetails(x,z){
  for(let j=0;j<12;j++){
    const a=j*pi/6,X=x+Math.sin(a)*6.115,Z=z+Math.cos(a)*6.115;
    flat('wall',iron,X,Z,.271,.213,.02,a);
    flat('unlit',0x83ead0,X,Z,.164,.102,.028,a);
    flat('wall',0x4a4940,X,Z,.197,.147,.024,a);
    for(const k of [-1,1]){
      const b=a+.094*k;
      flat('wall',0xcfad6b,x+Math.sin(b)*5.254,z+Math.cos(b)*5.254,.101,.463,.024,b);
    }
  }
  // Accumulated rubber on the two wheel paths.
  for(const s of [-1,1])for(let j=0;j<13;j++){
    const X=x+s*(1.67+.21*Math.sin(17*j)),Z=z+Math.sin(2.43*j)*3.52;
    flat('ao',0x362a20,X,Z,.29,.43+.31*Math.cos(7*j),.026,j*.01);
  }
  const pole=[3.41,3.94,-12.967];
  tube([pole[0],.82,pole[2]],pole,.051,iron,'solid',7);
  const sock=(i,k)=>{
    const a=k*pi*.2,r=.296-i*.028,t=i/6;
    return [pole[0]+.35+t*2.68,pole[1]-.07-.98*t*t+r*Math.sin(a),pole[2]+.42*t+r*Math.cos(a)];
  };
  for(let k=0;k<10;k++){
    for(let i=0;i<6;i++){
      const c=i%2?0xe1d6bb:0xe6662e,a=sock(i,k),b=sock(i+1,k),d=sock(i,k+1),e=sock(i+1,k+1);
      quad('sleeve',c,a,b,e,d,.145,.09,i*.14,k*.09);
      quad('sleeve',c,d,e,b,a,.145,.09,i*.14,k*.09,.43);
    }
    tube(sock(0,k),sock(0,k+1),.018,iron,'solid',5);
    if(k%3===0)tube(pole,sock(0,k),.012,iron,'solid',4);
  }
}

// Small fittings link the imported equipment to the existing rooms.
// These go into the same static batches as the railings and HVAC units.
function clinicFittings(storey){
  const rubber=0x282822,leather=0x47362a;
  function lead(points,r=.014,tint=rubber){
    for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,tint,'solid',5);
  }
  if(storey===2){
    const x=-12.917,z=7.861;
    tube([x,.819,z],[x,.837,z],.116,rubber,'solid',14,.106);
    tube([x,.837,z],[x,.845,z],.095,0x913820,'solid',14,.087);
    lead([[x,.829,z],[-13.087,.826,7.856],[-13.249,.826,7.82],[-13.345,.826,7.68],
          [-13.385,.798,7.563],[-13.398,.27,7.21],[-13.554,.349,6.96]],.008);
    // A pencil alongside the open notebook.
    tube([-12.722,.825,7.49],[-12.552,.825,7.443],.006,0xc29d54);
    tube([-12.552,.825,7.443],[-12.54,.825,7.439],.006,0xdcb684,'solid',5,.001);
  }else if(storey===4){
    // Generator to the antenna's power cabinet. A spare length of cable
    // is coiled on the gravel, kept outside the landing circle.
    const coil=[];
    for(let i=0;i<38;i++){
      const t=tau*i/17;
      coil.push([-6.037+.426*Math.cos(t)-.057*t,.021+i*.0007,-9.26+.345*Math.sin(t)]);
    }
    tube([-4.438,.452,-8.791],[-4.4,.45,-8.625],.044,0x955037);
    lead([[-4.4,.451,-8.625],[-4.429,.427,-8.563],[-4.576,.176,-8.374],[-4.764,.049,-8.354],
      [-4.989,.022,-8.363],[-5.365,.022,-8.547],[-5.587,.022,-8.818],...coil,
      [-7.17,.026,-8.952],[-7.557,.021,-9.221],[-7.969,.019,-9.463],[-8.345,.019,-9.58],
      [-9.809,.019,-9.485],[-11.372,.021,-9.153],[-11.87,.021,-8.948],
      [-12.082,.021,-8.52],[-12.095,.024,-7.633],[-12.034,.151,-7.008],[-11.928,.437,-6.821]],.021);
    for(const [x,z,s] of [[6,-5,1],[6,1.6,-1],[-10,-8.01,-1],[-1,8,1]]){
      // A pair of insulated pipes leaves the casing and runs down
      // through flashing collars. Each elbow has a compression fitting.
      for(let i=0;i<2;i++){
        const X=x+1.572*s,Z=z+.29*s-i*.264,Y=.513+i*.117;
        const c=i?0x757673:leather;
        tube([X-.156*s,Y,Z],[X,Y,Z],.047,c);
        tube([X,Y-.031,Z],[X,Y+.047,Z],.066,iron);
        tube([X,.031,Z],[X,Y-.026,Z],.052,c);
        tube([X,0,Z],[X,.114,Z],.091,0x5d6059,'solid',8);
      }
      flat('stain',0x988873,x+s*1.385,z,.99,1.463,.009,1.18);
    }
    for(let i=0;i<2;i++){
      const X=6.06+i*.33;
      lead([[X,.24,-4.178],[X,.199,-4.089],[X+.043,.274,-4.001],[X+.044,.44,-3.913]],.027,iron);
    }
    flat('stain',0x8f7357,-4.63,-8.641,2.46,1.82,.009,-.591);
    flat('stain',0x846f5d,2.36,9.443,1.78,2.36,.009,1.322);
  }
}
