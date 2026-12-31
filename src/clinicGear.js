// A heat-sealed flexible bag. The two faces meet at the weld and puff
// out where there is liquid. The mouth hangs from the upturned hook.
function dripBag(px,pz,variant){
  const f=pose(px+.126,2.045,pz,.21,0,.044),fluid=variant?0x81382d:0x91b6ad;
  const rows=[[-.246,.038,0],[-.222,.057,.017],[-.176,.058,.029],
    [-.133,.058,.025],[-.126,.058,.022],[-.061,.057,.013],[-.034,.052,.004]];
  const rubber=0x526863;
  for(const side of [-1,1]){
    const point=(u,i)=>{
      const [y,w,d]=rows[i];
      const pleat=.0027*(1-u*u)*Math.sin(u*10+i*.72);
      return f(side*w*u,y+(i===4?.003*u:0),side*(d*(1-u*u)+pleat+.0008));
    };
    for(let j=0;j<6;j++)for(let i=0;i<6;i++){
      const l=i/3-1,r=(i+1)/3-1;
      const c=j<3?fluid:j===3?0xc4d4b9:0xd7dcd4;
      const light=[.64,.92,1.21,.94,1.14,.79][i];
      quad('solid',c,point(l,j),point(r,j),point(r,j+1),point(l,j+1),1,1,0,0,.69*light,light);
    }
    for(const s of [-1,1]){
      const edge=s*.052;
      quad('solid',0xc7cfc7,point(s*.035,6),point(s,6),f(side*edge*.42,.009,0),f(side*edge*.12,.009,0));
    }
    // The printed label wraps the transparent shoulder. A white seal
    // catches the strip light off-centre along the fold.
    const q=(u,v)=>f(u*side*.038,-.107+v*.048,(.023+.005*(1-v)-.007*u*u)*side);
    for(let i=0;i<3;i++){
      const a=i/3,b=a+1/3;
      paperFace(stationery.label,q(2*a-1,0),q(2*b-1,0),q(2*b-1,1),q(2*a-1,1),0xfff7e6,a,0,b,1);
    }
    for(let i=0;i<7;i++){
      const y=-.146-i*.011,X=.046;
      rod(f,[side*X,y,side*.014],[side*(X-(i%3?.005:.012)),y,side*.023],.001,0xf3ebcf,3);
    }
  }
  for(const s of [-1,1]){
    rod(f,[s*.016,-.238,0],[s*.016,-.272,0],.008,0xe6e0c8,6);
    rod(f,[s*.016,-.262,0],[s*.016,-.274,0],.011,s===1?rubber:blue,7);
  }
  rod(f,[.016,-.273,0],[.016,-.318,0],.011,0xb7c1b5,7);
  rod(f,[.016,-.301,0],[.016,-.319,0],.0116,fluid,7);
  const tab=pose(px+.16,1.42,pz+.06,.14,.05,.08);
  brick(tab,0,0,0,.018,.048,.014,rubber);
  brick(tab,0,.013,.007,.023,.01,.018,blue);
  wire([f(.016,-.318,0),[px+.152,1.57,pz+.016],[px+.16,1.42,pz+.06],
    [px+.124,1.21,pz+.085],[px+.115,1.12,pz+.13],[px+.18,1.09,pz+.25],
    [px+.42,1.06,pz+.42]],.0039,variant?0x874339:0xc4cec4);
}
// The wheel trails the swivel and has two inset hub faces. The castor
// fork, release pedal and tyre all turn about the same kingpin.
function castor(x,z,s,t){
  const a=1.4*Math.sin((ox+x)*2.7+z),f=pose(x,0,z,a);
  function rim(i,d,r){
    const angle=i*tau/10;
    return f(.036+Math.cos(angle)*r,.092+Math.sin(angle)*r,d);
  }
  for(let j=0;j<10;j++){
    const ink=0x302e29;
    quad('solid',ink,rim(j,.034,.09),rim(j,-.034,.09),rim(j+1,-.034,.09),rim(j+1,.034,.09));
    for(const sign of [-1,1]){
      const i=sign*j,b=i+sign;
      const A=rim(i,.034*sign,.09),B=rim(b,.034*sign,.09);
      const C=rim(b,.028*sign,.062),D=rim(i,.028*sign,.062),tip=f(.036,.092,.028*sign);
      quad('solid',ink,A,B,C,D,1,1,0,0,1.12,.61);
      quad('solid',steel,D,C,tip,tip,1,1,0,0,.69,.38);
    }
  }
  for(const u of [-1,1]){
    const r=u*.044;
    const m=(a,b)=>f(.036+a*u,b,r);
    quad('solid',enamel,m(-.019,.084),m(.019,.084),m(.023-u*.036,.218),m(-.023-u*.036,.218));
  }
  rod(f,[.036,.092,-.055],[.036,.092,.055],.017,iron,5);
  brick(f,0,.207,0,.077,.022,.105,steel);
  if(s>0&&t<0)brick(f,.08,.173,0,.087,.021,.06,red);
  tube([x,.208,z],[x,.27,z],.056,0x696d67,'solid',8);
  flat('ao',0x191812,x+.036*Math.cos(a),z-.036*Math.sin(a),.36,.24,.009,a);
}
