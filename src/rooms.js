// Photo prints, paper and textiles share a single atlas and mip chain.
{
  const ink=new T.Texture(roomArt);
  ink.colorSpace=T.SRGBColorSpace;
  ink.anisotropy=2;
  ink.needsUpdate=true;
  material('prints',ink,{},false,false);
  const rug=ink.clone();
  rug.offset.set(4/840,214/630);
  rug.repeat.set(412/840,412/630);
  material('rug',rug);
}

const carpet=[4,4,412,412],sheet=[424,4,202,202],plaid=[634,4,202,202];
const family=[458,214,155,202],rooftops=[672,214,152,202],staff=[4,424,202,202];
const docket=[214,424,202,202],chart=[424,424,202,202],ledger=[634,424,202,202];
const receipt=[233,449,94,50];

// Rectangle in atlas pixels, from the upper left. A piece can cross several
// folds without restarting the print at a seam.
function printFace([x,y,w,h],a,b,c,d,ink=white,u=0,v=0,U=1,V=1){
  quad('prints',ink,a,b,c,d,(U-u)*w/840,(V-v)*h/630,
    (x+u*w)/840,1-(y+(1-v)*h)/630);
}
function printWall(rect,x,y,z,w,h,tilt=0,ink=white){
  const s=Math.sin(tilt),c=Math.cos(tilt);
  const p=(u,v)=>[x+c*u-s*v,y+c*v+s*u,z];
  printFace(rect,p(-w/2,-h/2),p(w/2,-h/2),p(w/2,h/2),p(-w/2,h/2),ink);
}
// Set each print between the frame backing and its glass in furnish.js.
// The old glass, including its cracks and projectile response, stays in place.
function photograph(rect,x,y,z,w,h,yaw,tilt){
  basis(x,z,yaw,()=>printWall(rect,0,y,.0366,w,h,tilt));
}
function drape(rect,columns,rows,point,ink=white){
  let edge;
  for(let j=0;j<=rows;j++){
    const next=Array.from({length:columns+1},(_,i)=>point(i/columns,j,i));
    if(j)for(let i=0;i<columns;i++){
      printFace(rect,edge[i],edge[i+1],next[i+1],next[i],ink,
        i/columns,(j-1)/rows,(i+1)/columns,j/rows);
    }
    edge=next;
  }
}

function wardDetails(){
  // The ward kept a print of the staff together, with a caption below.
  basis(3.845,3,-pi/2,()=>{
    box(0,1.8,.033,.55,.72,.006,0xc2b8a3,'solid',0,-.06);
    printWall(staff,.002,1.837,.037,.5,.5,-.06);
    printWall([686,451,96,16],-.016,1.513,.037,.24,.04,-.06);
  });
  photograph(rooftops,-5.65,1.8,4.685,.6,.8,0,.11);
  // The temperature plot and two notes are still pinned to the handover board.
  basis(-3.845,4.25,pi/2,()=>{
    printWall(chart,-.47,1.91,.047,.54,.44,.035);
    printWall(ledger,.53,1.77,.047,.24,.335,-.09);
    printWall([428,576,191,42],-.52,1.55,.047,.39,.09,-.038);
  });

  // Cotton pulled tight across the pillow, then left to fall over one
  // guard rail. The far edge has slipped free on the trolley in the hall.
  function trolley(x,z,yaw,variant){
    basis(x,z,yaw,()=>{
      const profile=[[.617,.54],[.595,.86],[.56,1.028],[.39,1.069],
        [.19,1.071],[-.08,1.079],[-.39,1.067],[-.55,.97],[-.57,.69]];
      const length=variant===1?.53:variant===2?.12:.25;
      const folds=[[-1.142,.69],[-1.13,.99],[-1.07,1.075],[-.82,1.134],
        [-.52,1.09],[-.28,1.071],[length-.08,1.066],[length,1.005]];
      drape(sheet,folds.length-1,profile.length-1,(u,j,i)=>{
        const [d,h]=profile[j],[a,y]=folds[i];
        const wave=Math.sin(17*u+j*.51+variant),hem=j<2||j>6;
        const offset=.062*Math.sin(j*.66+variant)*u*u;
        const rise=j===0?.16*Math.sin(5*u+variant)-.08*u:0;
        const drop=hem?Math.min(y,h):h+(y-1.07);
        return [a+offset,drop+rise+.017*wave,d+(hem?.022:.008)*wave];
      },[0xf9faf6,0xdce9e6,0xe0d4bf][variant]);
      // The chart fits inside the existing metal clip at the foot.
      const p=(u,v)=>[1.058-.05*v,.79+v,.08-u];
      printFace(chart,p(-.1,-.14),p(.1,-.14),p(.1,.12),p(-.1,.12));
    });
  }
  trolley(6.77,-5.36,0,0);
  trolley(1.14,-.63,pi/2,1);
  trolley(-7.35,-2.06,0,2);
  // Empty oxygen points and a torn lead above the corridor rail.
  basis(3.845,4.55,-pi/2,()=>{
    box(0,1.49,.026,.68,.16,.051,0xaeb8ad,'wall');
    for(const [u,c] of [[-.22,0x59806b],[-.08,0xb58c50],[.2,0x876d49]]){
      tube([u,1.49,.051],[u,1.49,.078],.042,c,'solid',8);
      tube([u,1.49,.079],[u,1.49,.092],.027,iron,'solid',7,.012);
    }
    const line=[[.2,1.49,.081],[.202,1.29,.165],[.16,1.04,.192],[.155,.85,.174],
      [.176,.74,.138],[.19,.606,.108],[.19,.542,.108]];
    for(let j=1;j<line.length;j++){
      if(j<6)tube(line[j-1],line[j],.009,0xa99564,'solid',4);
      else tube(line[j-1],line[j],.016,0xc9c3a7,'solid',5);
    }
  });
  // The same stores reached the two supply crates in the hall.
  printWall(receipt,-1.94,.988,-3.916,.35,.158,-.027);
  basis(1.56,9.52,pi,()=>printWall(receipt,0,.741,.582,.36,.16,.023));
}

// The surviving records are bound with twine. Loose entries curl up at
// their outside edge where the pressure wave caught them.
function fileBundle(x,y,z,a,height=.061,ink=white){
  basis(x,z,a,()=>{
    box(0,y+height*.5,0,.259,height,.333,0xcbbc98,'wall');
    for(const s of [-1,1]){
      panel('solid',iron,0,y+height*.5,s*.168,.004,height,s);
      panel('solid',0xb19a7e,0,y+height*.62,s*.167,.255,.004,s);
    }
    const corner=(u,v)=>[u*.133,y+height+.002,v*.171];
    printFace(docket,corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1),ink);
  });
}
function loosePage(x,z,a,ink=white){
  basis(x,z,a,()=>{
    flat('ao',0x35251a,0,0,.36,.44,.009);
    drape(ledger,2,1,(u,j)=>[(u-.5)*.213,.012+(u===1?.031*(1-j*.7):0),(.5-j)*.296],ink);
  });
}

function archiveDetails(){
  // The clinic photograph survives here as a row of individual portraits.
  const doctors=[[24,458,49,65],[66,478,44,58],[106,459,46,61],[151,476,46,61]];
  photograph(doctors[0],7.9,1.88,3.775,.46,.6,pi,.04);
  photograph(doctors[3],7.25,1.88,3.775,.46,.6,pi,-.03);
  photograph(doctors[2],6.6,1.84,3.775,.46,.6,pi,.17);
  photograph(doctors[1],4.845,1.88,4.95,.44,.58,-pi/2,-.05);
  photograph(doctors[0],4.845,1.88,5.6,.44,.58,-pi/2,.03);
  photograph([634,223,202,145],2.95,1.9,-4.455,.98,.68,0,-.04);

  // Registry shelves. Labelled cards slip under a lip on each cabinet.
  basis(-4.165,3.55,-pi/2,()=>{
    for(const y of [1.4,1.9]){
      for(const x of [-.84,-.27,.29,.86]){
        panel('solid',iron,x,y-.02,.248,.31,.048);
        printWall(receipt,x,y-.02,.254,.265,.035);
      }
    }
    printWall(receipt,-.744,1.545,.247,.137,.123,.014);
    // Pasted index slips follow the individual spine widths.
    for(const [x,y,w] of [[-.359,1.619,.059],[-.274,1.587,.061],[.074,1.569,.082],
      [.301,1.577,.086],[.667,1.621,.067],[.952,1.63,.082],[-1.132,2.131,.06],
      [-.686,2.067,.081],[-.067,2.103,.057],[.075,2.077,.088],[.336,2.12,.071],[.698,2.111,.084]]){
      printWall([666,448,72,96],x,y,.215,w,.111);
    }
  });
  for(const [x,z,n] of [[-6.43,1.42,5],[5.63,-4.05,5],[10.62,-12.43,6]]){
    for(let j=0;j<n;j++){
      const u=x+(j-(n-1)/2)*.55;
      panel('solid',iron,u,1.526,z+.346,.218,.092);
      if(j!==3)printWall([644,436+j*21,124,35],u,1.53,z+.349,.19,.066,.023*(j-2));
    }
  }
  basis(-5.18,1.045,0,exposedBrick);
  // Notes and a photograph were taped below the locker vents.
  printWall(ledger,-6.49,1.267,1.772,.21,.299,-.09);
  printWall([4,446,202,126],-6.34,1.22,1.781,.19,.118,.19);
  box(-6.43,1.411,1.779,.073,.026,.003,0xc4b591,'solid',0,-.04);
  // An archive carton on its side, the lid knocked off beneath the shelf.
  basis(-4.72,3.25,-1.03,()=>{
    flat('ao',0x191209,0,.01,1.05,1.17,.016);
    for(const s of [-1,1])box(.23*s,.169,0,.014,.334,.421,0xb79a71);
    box(0,.166,-.207,.46,.33,.013,0x91755b);
    box(0,.33,0,.46,.014,.421,0xb6936e);
    box(.03,.008,.215,.47,.012,.49,0x9c7c5c,'wall',-.13);
    box(0,.118,-.09,.402,.205,.185,0x604326);
  });
  fileBundle(-4.79,.016,3.31,-1.06,.075);
  fileBundle(-5.14,.006,3.6,-1.3,.045);
  fileBundle(-6.82,.002,2.29,-1.69,.05);
  loosePage(-6.71,2.67,.95);
  loosePage(-7.32,2.46,.29,0xd6c6aa);
  fileBundle(-5.15,.054,3.54,-1.17,.063,0xddcfb7);
  fileBundle(-2.32,.004,7.8,.71,.028,0x8d6851);
  loosePage(-5.6,3.43,.12);
  loosePage(-5.34,4.03,-.94,0xdec7af);
  loosePage(-5.21,4.55,-.63);
  loosePage(-5.97,4.23,.49,0xc8b99f);
  loosePage(-2.53,7.54,1.03,0xae9474);
  loosePage(-2.99,8.26,1.93,0x936f51);
}

// A shell strike stripped the plaster down to the infill. Stagger the
// courses and chip each edge independently, leaving the wall intact.
function exposedBrick(){
  const edges=[[-.29,.13],[-.36,.43],[-.58,.47],[-.73,.58],[-.74,.61],
    [-.65,.44],[-.51,.52],[-.45,.27],[-.28,.18],[-.11,.17],[-.04,.016]];
  const clay=[0xab7453,0xa8684d,0x8d5a43,0xb07253,0x8b563f];
  for(let i=0;i<edges.length-1;i++){
    const [a,b]=edges[i],[A,B]=edges[i+1],y=1.925+i*.119;
    quad('wall',0x796956,[a,y,.006],[b,y,.006],[B,y+.12,.006],[A,y+.12,.006],
      (b-a)*.32,.043,a*.3,y*.33,.62,.85);
    for(let j=0;j<6;j++){
      const u=-.9+j*.29+.145*(i%2);
      const cut=(x,l,r)=>Math.min(r,Math.max(l,x));
      const x=cut(u,a,b),X=cut(u+.276,a,b),v=cut(u,A,B),V=cut(u+.276,A,B);
      const bottom=[x,y+.009,.011],top=[v,y+.111,.011];
      const right=[X,y+.012,.011],upper=[V,y+.113,.011];
      if(X-x<.004&&V-v<.004)continue;
      const clayFace=clay[(i*7+j*3)%5];
      if(X-x<.004)quad('wall',clayFace,bottom,upper,top,top,.12,.06,u,y,.6,.95);
      else quad('wall',clayFace,bottom,right,upper,V-v<.004?upper:top,.12,.06,u,y,.53,.95);
    }
    // Chipped lime plaster along the ragged perimeter.
    for(const s of [-1,1]){
      const p=s===1?b:a,q=s===1?B:A;
      const edge=(x,h)=>[x,y+h,.017];
      const u=edge(p-.025*s,0),v=edge(q-.025*s,.12);
      const m=edge((p+q)/2+s*(Math.sin(i*7.73+s)*.042-.053),.051+.025*Math.cos(i*9+s));
      const outer=edge(p+.021*s,0),tip=edge(q+.021*s,.12),lip=edge((p+q)/2+.025*s,.061);
      quad('wall',rock,...(s===1?[u,outer,lip,m]:[outer,u,m,lip]),.05,.03,y*.34,p,.63,.97);
      quad('wall',rock,...(s===1?[m,lip,tip,v]:[lip,m,v,tip]),.05,.03,y*.34,p+.03,.97,.76);
    }
  }
  panel('ao',0x261a14,.08,2.31,.022,1.7,1.88);
}

function suiteDetails(){
  // Prints fitted to the tilted frames in the family galleries. The gap
  // above each sofa and the nail where the missing frame hung stay bare.
  photograph([468,265,66,88],-4.09,1.93,-3.985,.42,.56,0,.071);
  photograph(rooftops,-2.65,1.93,-3.985,.42,.56,0,.054);
  photograph(family,-1.21,1.93,-3.985,.42,.56,0,.024);
  photograph([533,241,85,113],-9.18,1.93,-4.075,.42,.56,0,.022);
  photograph([634,218,151,201],-7.74,1.93,-4.075,.42,.56,0,-.028);
  photograph([512,258,68,90],-6.87,1.93,5.525,.42,.56,0,-.066);
  photograph([632,218,148,200],-5.43,1.93,5.525,.42,.56,0,0);
  photograph(family,12.02,1.93,-3.625,.42,.56,pi,-.042);
  photograph(rooftops,10.58,1.93,-3.625,.42,.56,pi,.079);
  photograph([532,229,83,111],4.305,1.8,1.05,.45,.6,-pi/2,.06);
  photograph([634,235,202,136],-4.2,1.86,-4.295,.8,.56,pi,.07);
  photograph(family,4.305,1.72,-5.55,.42,.56,-pi/2,.03);

  // The wall hanging has torn away at one end. The rings still slide
  // on the rod and the loose corner hangs below the line of impacts.
  basis(-8.35,-4.385,pi,()=>{
    tube([-.84,2.76,.078],[.84,2.718,.078],.018,0x966633,'solid',6);
    for(const s of [-1,1])tube([s*.778,2.74-s*.02,.001],[s*.778,2.74-s*.02,.09],.016,iron,'solid',5);
    for(let j=0;j<=4;j++){
      const x=-.681+j*.21;
      box(x,2.703-x*.025,.078,.049,.109,.047,0x9a754d,'wall');
    }
    drape(carpet,8,4,(u,j)=>{
      const v=j/4,loose=Math.max(0,(u-.5)*2),sag=loose*loose;
      const x=-.7+u*1.38-sag*(.14+.29*v)-.09*(1-v);
      const wave=Math.sin(21*u+.61*j);
      return [x,.967+1.716*v-.54*sag-.033*u+.012*wave,
        .094+.032*wave+.185*loose*(1-.85*v)];
    },0xd9cac0);
  });

  // A checked cover over one end of the sofa, caught up on the cushion.
  basis(-2.59,-2.41,0,()=>{
    const path=[[.562,.31],[.573,.692],[.454,.757],[.096,.761],[-.016,.788],
      [-.032,.982],[-.073,1.133],[-.298,1.162],[-.588,1.145],[-.618,.784]];
    drape(plaid,7,path.length-1,(u,j)=>{
      const [d,y]=path[j],wave=Math.sin(16*u+j*.54);
      const hem=u===1||u===0;
      const tuck=hem&&((j>1&&j<=4)||j===7||j===8)?.071:0;
      const depth=hem?(j<2?-.061:j>3&&j<7?-.058:j===9?.068:0):0;
      return [-1.078+.86*u-.011*j,y+.012*wave+(j?0:.16*u)-tuck,d+.012*wave+depth];
    },0xdad1c1);
  });
  // A makeshift bed right against the wall, away from the hostages.
  basis(-11.32,12.255,-.028,()=>{
    flat('ao',0x201007,0,.02,2.85,1.38,.015);
    const profile=[[.443,.031],[.393,.112],[.235,.145],[0,.117],[-.21,.141],[-.392,.107],[-.441,.021]];
    drape(plaid,8,profile.length-1,(u,j)=>{
      const [z,y]=profile[j],wave=Math.sin(17*u+j*1.3);
      return [(u-.5)*1.86+.039*Math.sin(j),.012+4*u*(1-u)*(y+.023*wave),z+.029*wave];
    },0xb8c5bd);
    drape(sheet,5,4,(u,j)=>{
      const v=j/4,t=16*u*(1-u)*v*(1-v);
      return [-.93+.47*u+.06*v,.038+.067*u+.16*Math.sqrt(t),.34-.68*v+.041*u];
    },0xb4ac94);
  });
}
