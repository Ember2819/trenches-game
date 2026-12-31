// The helipad, the bay and the accommodation doors are three distinct
// landmarks on the approach. Keep all flat paint out of the shot index.
function cargoMarkings(){
  // Sheltered floodlights at both entrances and the crane platform.
  for(const [x,z] of deckLamps){
    const y=z<0?3.084:3.429;
    box(x,y+.084,z-.072,.571,.115,.389,steel,'plain','print');
    box(x,y,z,.442,.11,.152,0xffc179,'bulb','glow');
    for(const s of sides)box(x+s*.139,y,z+.01,.023,.132,.167,black,'plain','print');
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8;
    flat(.83+4.02*cos(a),.016,23.45+4.02*sin(a),.147,.101,0x95d7b8,'bulb','glow');
  }
  // Glazed operator's cab and wipers in the overhang above the ladder.
  const x=mast+.57;
  box(x,4.97,18.129,.793,1.15,.085,black);
  for(const s of sides){
    deadlight(x+s*.188,5.01,18.178,.332,.934);
    pipe([x+s*.188-.13,4.6,18.196],[x+s*.188+.11,5.25,18.196],.013,black,4);
  }
  box(x,5.545,18.173,.86,.067,.287,yellow);
  sign(mast-.43,5.06,18.13,.803,0,12);
  sign(mast,4.21,18.132,1.96,0,42,.173);
  sign(mast,3.028,17.804,1.38,0,42,.187);
  // Hook cheek plates and an open return at the end of the cable.
  for(const s of sides)box(mast+.17*s,4.41,-2,.058,.392,.352,steel);
  const arc=k=>[mast+.175*cos(k),4.011+.164*sin(k),-2];
  let last=[mast,4.188,-2];
  for(let k=0;k<8;k++){
    const p=arc(PI*.63+k*.21*PI);
    pipe(last,p,.042,black,5);last=p;
  }
  // Hooks on the bulkhead carry the scanned life rings.
  for(const s of sides){
    const X=s*6.72;
    box(X,2.026,-8.835,.18,.183,.116,steel,'plain','print');
    pipe([X,1.934,-8.87],[X,1.934,-8.681],.026,grey,5,'print');
    pipe([X,1.934,-8.681],[X,2.04,-8.681],.026,grey,5,'print');
    // The funnels' high-visibility bands also help identify the stern
    // while banking on the return over the beach.
    face(2.118*s,13.6,-21.66,4.66,.41,s>0?1:3,cream,'plain','print');
    sign(2.123*s,12.51,-21.66,2.75,s>0?1:3,0);
    // Rescue craft windows, rubbing strip, reflective patches and davit falls.
    const X0=9.59*s;
    box(X0,6.63,-22,.058,.127,5.421,black,'plain','print');
    for(let j=-2;j<=2;j++){
      const z=-22+j*.889;
      box(X0-.082*s,6.95,z,.111,.338,.707,navy,'plain','print');
      box(X0-.019*s,6.965,z,.018,.25,.609,0x456674,'plain','print');
    }
    for(const t of sides){
      const z=-22+t*2.22;
      pipe([9.545*s,8.54,z-.14*t],[8.58*s,7.55,z],.033,black);
      pipe([8.6*s,6.65,z],[8.6*s,6.65,z+t*.20],1.003,cream,10,'print');
    }
  }
}

function accommodation(){
  // Narrow black backing, brass corners and printed safety boards.
  function chart(x,y,z,side,w,id){
    const d=side===1?1:-1;
    box(x,y,z,.061,.63*w,w+.061,steel,'plain','print');
    sign(x+.033*d,y,z,w,side,id,w*.59);
    for(const s of sides)for(const t of sides)
      box(x+.037*d,y+s*.302*w,z+t*.49*w,.021,.034,.034,yellow,'plain','print');
  }
  chart(-1.298,1.564,-14.34,1,1.623,43);
  chart(1.538,1.554,-17.72,3,1.375,44);
  chart(-7.348,1.686,-15.39,1,2.51,47);
  chart(7.348,1.682,-16.63,3,1.613,46);
  sign(-4.859,1.654,-8.871,1.34,0,14);
  sign(2.57,1.75,-8.871,1.531,0,43,.961);
  sign(.43,1.87,-21.48,1.668,0,44,.93);
  for(const s of sides){
    box(s*7.347,1.85,-10.12,.092,1.133,.864,steel,'plain','print');
    sign(s*7.298,1.961,-10.12,.773,s>0?3:1,45);
  }
  // A flight of paint arrows leads along both side decks to the two
  // fore hatches. Inside, the double lines continue under every sill.
  for(const s of sides)for(const z of [18.32,12.14,3.91,-4.66]){
    const x=s*7.935;
    const tip=[x,.011,z-.621];
    quad([x-.283,.011,z], [x,.011,z-.164],tip,tip,cream,'plain','print');
    quad([x,.011,z-.164],[x+.283,.011,z],tip,tip,cream,'plain','print');
  }
}

// Stamped trays, enamel cups, handles and stacked plates. Each vessel
// has a dark interior below its rolled rim.
function setting(x,z,flip){
  const y=.891;
  box(x,y,z,.601,.023,.41,steel,'plain','print');
  flat(x,y+.012,z,.571,.366,0x8b9186,'plain','print');
  const X=x-.109*flip,Z=z-.026;
  function disc(x,y,z,r,col){
    const p=t=>[x+r*cos(t),y,z+r*sin(t)],centre=[x,y,z];
    for(let j=0;j<10;j++)quad(p(j*tau/10),p((j-1)*tau/10),centre,centre,col,'plain','print');
  }
  function rim(x,y,z,r,h,col,end=r){
    pipe([x,y,z],[x,y+h,z],r,col,10,'print','plain',end);
  }
  rim(X,y+.013,Z,.116,.036,cream,.153);
  disc(X,y+.05,Z,.155,cream);disc(X,y+.052,Z,.116,0xa2a090);
  const u=x+.169*flip,v=z-.083;
  rim(u,y+.013,v,.071,.133,0xe9dbb7);
  rim(u,y+.14,v,.074,.016,green);disc(u,y+.157,v,.073,green);disc(u,y+.158,v,.063,0x513821);
  for(const Y of [.051,.127])box(u+.083*flip,y+Y,v,.05,.018,.023,cream,'plain','print');
  box(u+.106*flip,y+.088,v,.017,.083,.022,cream,'plain','print');
  box(u,y+.019,z+.106,.207,.013,.021,grey,'plain','print');
  disc(u-.104*flip,y+.027,z+.106,.03,grey);
}
