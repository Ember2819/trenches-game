  // Months of neglect on top of the last day of the clinic. Nothing here
  // changes a route: marks lie on the plaster, boards hang above the sill
  // and loose sheets lean within a hand's width of the wall.
  function derelict(i){
    const ply=0xb08d62,ash=0x8d8577,rusty=0x7a4a32;
    // Nailed across an opening. Both ends overlap the reveal.
    function boards(u,rows,wide=3.36){
      for(const [y,tilt,c=ply,h=.155] of rows){
        slab(u+rand(-.07,.07),y,.028,wide,h,.024,c,'wall',0,tilt);
        for(const s of [-1,1])for(const t of [-1,1])
          tube([u+s*(wide/2-.09),y+t*.035+s*tilt*wide/2,.04],[u+s*(wide/2-.09),y+t*.035+s*tilt*wide/2,.045],.008,iron,'solid',4);
      }
    }
    function plywood(u,w=1.18,h=2.05,lean=.21,c=ply){
      const f=(a,b,d=0)=>[u+a,.012+b*h*Math.cos(lean/h),.026+lean*(1-b)+d];
      quad('wall',c,f(-w/2,0),f(w/2,0),f(w/2,1),f(-w/2,1),.38,.62,u,.2,.72,1.06);
      quad('wall',ash,f(w/2,0),f(w/2,0,-.02),f(w/2,1,-.02),f(w/2,1),.02,.6,0,0,.7);
      quad('wall',ash,f(-w/2,0,-.02),f(-w/2,0),f(-w/2,1),f(-w/2,1,-.02),.02,.6,0,0,.7);
      quad('solid',0xc8ab7c,f(-w/2,1),f(w/2,1),f(w/2,1,-.02),f(-w/2,1,-.02));
      mark(0x20160d,u,.17,w*1.35,.62,.0128,0,'ao');
      return (k,a,b,size,ink)=>{
        const [x,y,W,H]=tagCells[k],hh=size*H/W/h/2;
        quad('tags',ink??white,f(a-size/2,b-hh,.004),f(a+size/2,b-hh,.004),f(a+size/2,b+hh,.004),f(a-size/2,b+hh,.004),
          (W-6)/1024,(H-6)/1024,(x+3)/1024,1-(y+H-3)/1024);
      };
    }
    function pallet(u,lean=.2,c=0x94795a){
      const h=1.18,f=(a,b,d)=>[u+a,.01+b*h,.05+lean*(1-b)+d];
      const strip=(a,b,A,B,d,k)=>{
        quad('wall',k,f(a,b,d),f(A,b,d),f(A,B,d),f(a,B,d),(A-a)*.3,(B-b)*.3,u+b,a,.82,1);
        quad('wall',k,f(a,B,d),f(A,B,d),f(A,B,d-.02),f(a,B,d-.02),.2,.02,u,b,1);
      };
      for(const a of [-.5,-.05,.4])strip(a,0,a+.1,1,-.03,0x6d583f);
      for(let j=0;j<7;j++)if(j!==4)strip(-.52,.01+j*.146,.52,.095+j*.146,.012,j%3?c:0xa88c66);
      mark(0x20160d,u,.2,1.35,.6,.0128,0,'ao');
    }
    // A hospital frame stood on end, with its spring wire torn in the middle.
    function bedframe(u,c=rusty){
      const g=(a,b,d=0)=>[u+a,.02+b,.055+.17*(1-b/1.9)+d];
      for(const s of [-1,1])tube(g(s*.43,0),g(s*.43,1.9),.019,c,'solid',5);
      for(const b of [.03,.62,1.28,1.87])tube(g(-.43,b),g(.43,b),.016,c,'solid',5);
      for(let j=0;j<8;j++){const a=-.36+j*.103;if(j===3||j===4){tube(g(a,.05),g(a+.03,.66,.03),.0045,0x5b4a3e,'solid',3);continue}tube(g(a,.04),g(a,1.86),.0045,0x5b4a3e,'solid',3)}
      for(let j=0;j<9;j++)if(j!==4)tube(g(-.42,.16+j*.2),g(.42,.16+j*.2),.0045,0x5b4a3e,'solid',3);
      mark(0x20160d,u,.16,1.2,.55,.0128,0,'ao');mark(0x4d2913,u,.21,.98,.34,.0131,0,'ao');
    }
    // Heating mains below the ceiling with a leaking joint and a long stain.
    function mains(a,b,y=3.05,drip=.5){
      for(const [o,r,c] of [[.105,.047,0x8c7c66],[.235,.036,0x6d6354]]){
        tube([a,y+o*.35,o],[b,y+o*.35,o],r,c,'solid',7);
        for(let u=a+.4;u<b;u+=1.55)tube([u,y+o*.35,o],[u+.07,y+o*.35,o],r*1.32,rusty,'solid',7);
      }
      for(let u=a+.7;u<b;u+=1.9)slab(u,y+.05,.14,.035,.2,.27,iron,'solid');
      const u=a+(b-a)*drip;
      panel('ao',0x2a1a0d,u,y-.95,.0145,.5,2.05);panel('ao',0x55301a,u+.05,y-.62,.0148,.24,1.3);
      tube([u,y+.02,.105],[u,2.2,.06],.021,0x7c6a55,'solid',5);
    }
    const at0=(x,z,fn)=>at(x,z,0,fn),atPi=(x,z,fn)=>at(x,z,pi,fn),atE=(x,z,fn)=>at(x,z,pi/2,fn),atW=(x,z,fn)=>at(x,z,-pi/2,fn);
    [()=>{
      // The first thing seen from the street is what the last patrol sprayed.
      basis(10.35,13.49,0,()=>tag('piece',0,1.92,2.75,.02));
      basis(-7.35,13.49,0,()=>{tag('slogan',-.55,1.9,2.6,-.015);tag('search',1.55,1.85,1.02,.03)});
      // Low concrete along the far kerb, sprayed on its street side.
      basis(-10.02,25.99,pi,()=>tag('arabic',0,.68,1.02));
      basis(5.01,25.99,pi,()=>tag('crown',.7,.67,.5));
      atW(4.845,11.61,()=>{tag('search',0,1.86,1.12,.03)});
      atE(-4.845,11.98,()=>tag('eye',0,1.94,.94,-.04));
      atW(4.845,-.4,()=>{tag('peel0',-.85,2.3,1.15);tag('crown',.72,1.82,.8,.05)});
      atW(4.845,2.6,()=>tag('peel2',0,2.16,1.2));
      atE(-4.845,-1.25,()=>tag('peel3',0,2.2,.95));
      at0(4.13,-1.845,()=>tag('skull',-.28,2.22,.72,.04));
      at0(-12.1,-1.845,()=>{tag('slogan',0,1.98,2.5,.02);bedframe(-1.1)});
      at0(12.07,-1.845,()=>{tag('piece',.1,1.92,2.7,-.02);pallet(-1.05)});
      atE(5.155,11.3,()=>{plywood(.35)('exit',.02,.62,.88);tag('peel1',-.72,2.1,1.2)});
      atE(5.155,2.3,()=>tag('eye',.1,1.95,1.06));
      atW(-5.155,10.68,()=>{tag('arabic',.15,1.98,2.9,.02);pallet(-1.25,.17)});
      atPi(-5.92,-2.155,()=>{tag('piece',.1,1.86,2.95,.02)});
      atPi(-.3,-2.155,()=>{tag('peel1',-.55,2.15,1.4);tag('tally',.62,1.7,.68)});
      atPi(5.24,-2.155,()=>{tag('slogan',0,1.98,2.8,-.02);plywood(-1.18)});
      atPi(11.93,-2.155,()=>{tag('skull',-.7,1.94,1.25);tag('peel0',.95,2.15,1.5)});
      atE(-3.745,-4.64,()=>{mains(-1.95,1.95,3.02,.3);tag('crown',.9,1.86,1.05,.08)});
      atE(-3.745,-10.9,()=>{bedframe(-.9);tag('peel3',.65,2.02,1.5)});
      atW(-4.055,-10.9,()=>tag('eye',0,1.88,1.4,.04));
      E(-5.2,()=>boards(0,[[2.62,.012],[2.3,-.03,0x9b7c55],[1.42,.09,0xa48a66]]));
      W(-10.4,()=>boards(0,[[2.6,-.02],[2.22,.05,0x9b7c55]]));
    },()=>{
      atW(3.845,10.78,()=>{tag('arabic',0,1.93,2.9,-.02)});
      atE(4.155,10.43,()=>{tag('peel1',.6,2.2,1.4)});
      atE(4.155,4.23,()=>{tag('peel0',0,2.12,1.5)});
      atW(3.845,-4.69,()=>tag('search',.15,1.94,1.2,.04));
      atW(3.845,-10.95,()=>{mains(-1.45,1.45,3.05,.68);tag('skull',-.55,1.86,1.12)});
      atE(4.155,-11.15,()=>{tag('piece',0,1.9,2.9,.03);bedframe(1.2)});
      atW(-4.155,11.11,()=>{tag('slogan',-.2,1.95,2.7);bedframe(1.35)});
      atE(-3.845,11.01,()=>{mains(-1.6,1.6,3.03,.4);tag('eye',.55,1.84,1.15)});
      atW(-4.155,2.65,()=>{tag('tally',-1,1.78,.82);tag('peel2',.55,2.05,1.75)});
      atE(-3.845,1.8,()=>tag('exit',0,1.9,1.12,.02));
      atE(-3.845,-6.95,()=>tag('peel3',0,2.13,1.35));
      atW(-4.155,-11.75,()=>pallet(-.4));
      atPi(5.8,-3.375,()=>{tag('peel1',-.35,2.08,1.7)});
      atPi(11.73,5.455,()=>{tag('piece',-.2,1.93,3)});
      at0(9.38,5.765,()=>{plywood(-.55)('search',0,.62,.78);tag('peel0',.62,2.18,1.2)});
      atPi(-11.6,-5.005,()=>{tag('crown',-1,1.9,1.05);tag('peel2',.75,2.1,1.75)});
      atPi(-1.5,-6.025,()=>{tag('arabic',0,1.92,3);});
      at0(-1.5,-5.715,()=>{mains(-1.85,1.85,3.04,.62);tag('skull',-.62,1.82,1.02,-.05);pallet(1.1,.16)});
      atPi(-5.28,4.375,()=>tag('peel3',0,2.12,1.5));
      at0(-12.85,4.685,()=>{bedframe(-.3);tag('tally',.62,1.8,.7)});
      W(5.2,()=>boards(0,[[2.58,.02],[2.3,-.015,0x9b7c55],[1.95,.06]]));
      N(-10.6,()=>boards(0,[[2.6,.03],[2.25,-.04,0x9b7c55]]));
    },()=>{
      atW(-4.165,-11.05,()=>{tag('slogan',0,1.98,2.8,.02);plywood(-1.2)});
      atE(-3.855,-10.95,()=>{mains(-1.6,1.6,3.03,.55);tag('peel0',-.7,2.05,1.55);tag('crown',.95,1.8,.95)});
      atE(-3.855,8.39,()=>tag('eye',0,1.95,1.05));
      at0(-12.2,1.045,()=>{tag('piece',0,1.92,2.45,-.03);pallet(-.6)});
      atPi(-.85,3.775,()=>{tag('peel1',.15,2.08,1.75)});
      at0(3.93,4.085,()=>tag('skull',0,1.94,1.25,.03));
      at0(5.88,4.085,()=>tag('peel3',0,2.15,1.35));
      atPi(12.72,3.775,()=>tag('search',0,1.92,1.25));
      at0(12.72,4.085,()=>{plywood(0)('exit',0,.63,.9)});
      at0(-2.5,-4.455,()=>{tag('arabic',0,1.96,2.5)});
      atPi(3.28,-4.765,()=>{tag('piece',0,1.93,2.8,.02)});
      atPi(6.23,-4.765,()=>{tag('peel2',0,2.08,1.75)});
      atPi(12.47,-4.765,()=>{bedframe(.4);tag('peel0',-.5,2.1,1.2)});
      at0(11.12,-4.455,()=>{tag('eye',0,1.9,1.3,-.03)});
      atW(4.805,-11.77,()=>tag('tally',0,1.8,.9));
      atE(5.115,-11.77,()=>{tag('peel1',0,2.08,1.6)});
      atW(4.845,6.7,()=>tag('crown',0,1.9,1.15,.05));
      E(-5.2,()=>boards(0,[[2.6,-.02],[2.2,.04,0x9b7c55],[1.35,-.08]]));
      N(-5.2,()=>boards(0,[[2.62,.015],[2.33,.03,0x9b7c55]]));
    },()=>{
      atW(-6.275,-1.72,()=>{tag('piece',-.4,1.9,3.1,.02);bedframe(1.75)});
      atE(-5.965,-1.67,()=>{mains(-2.05,2.05,3.03,.35);tag('peel1',.85,2.02,1.7);tag('tally',-1.5,1.75,.8)});
      atE(-5.965,-5.42,()=>tag('search',0,1.9,1.28));
      atPi(-12.25,5.215,()=>{tag('peel2',-.4,2.05,1.85)});
      at0(-12.05,5.525,()=>{tag('slogan',0,1.95,2.9,-.02)});
      atPi(-2.22,5.215,()=>{tag('arabic',0,1.93,2.9,.02);pallet(1.3)});
      at0(-2.27,5.525,()=>{tag('peel0',.8,2.08,1.7);plywood(-1.05)('skull',0,.6,.92)});
      at0(6.29,5.525,()=>{mains(-2.2,2.2,3.03,.7);tag('piece',-.35,1.8,2.9)});
      atPi(12.52,5.215,()=>{tag('eye',0,1.92,1.35,.04)});
      atW(-4.475,7.67,()=>{tag('peel3',.8,2.05,1.7);tag('crown',-1,1.85,1.1)});
      atE(-4.165,9.07,()=>{tag('slogan',1.2,1.98,3,.02);tag('peel1',-2.2,2.1,1.7);bedframe(-1)});
      atW(3.495,7.12,()=>{tag('skull',0,1.94,1.35)});
      atE(3.805,7.12,()=>{tag('exit',.2,1.92,1.25);tag('peel0',-.95,2.12,1.2)});
      atW(4.305,-11.35,()=>{tag('piece',0,1.92,2.95,-.02)});
      at0(3.1,-3.985,()=>tag('peel2',0,2.08,1.7));
      atPi(-1.54,-4.295,()=>tag('peel3',0,2.08,1.4));
      at0(10.2,-3.315,()=>{plywood(0)});
      N(-10.6,()=>boards(0,[[2.6,.02],[2.28,-.03,0x9b7c55],[1.4,.07]]));
      E(5.2,()=>boards(0,[[2.6,-.02],[2.25,.03,0x9b7c55]]));
    }][i]?.();
  }
