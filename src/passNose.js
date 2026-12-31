// The engine stays bolted to the crossmember when the bonnet lifts.
// Built in the same local frame as the collision hull and moving lights.
const hoodPaint=ride?0x777960:0x626951,trim=0x858678,gunmetal=0x464e4b;
const rib=(a,b,r,col=gunmetal,n=5,mat)=>rod([x+a[0],a[1],z+a[2]],[x+b[0],b[1],z+b[2]],r,col,n,false,r,mat);
const body=(a,b,c,d,col,mat)=>face(...[a,b,c,d].map(([u,h,t])=>[x+u,h,z+t]),col,mat,'bodywork');
const section=[[-1.067,1.662],[-1.063,1.769],[-.934,1.865],[-.55,1.894],[.55,1.894],[.934,1.865],[1.063,1.769],[1.067,1.662]];
for(let j=1;j<section.length;j++){
  const [u,v]=section[j-1],[U,V]=section[j],p=[u,v,7.16],q=[U,V,7.16];
  // Return the leading lip around the radiator. The corners are rolled,
  // with an inset panel and two reinforcing swages along the centre.
  const a=[u*.951,v-.023,8.635],b=[U*.951,V-.023,8.635];
  body(p,a,b,q,hoodPaint,'hood');
  body([a[0],1.653,8.627],[b[0],1.653,8.627],b,a,c,'hood');
  body([u,1.654,7.166],p,q,[U,1.654,7.166],iron,'hood');
}
steelwork(0,1.676,7.891,1.914,.055,1.432,black);
steelwork(0,1.722,8.388,1.651,.116,.181,iron);
steelwork(0,1.76,8.388,1.562,.031,.196,gunmetal);
for(const s of sides){
  rib([s*.553,1.891,7.19],[s*.53,1.873,8.622],.016,trim,6,'hood');
  rib([s*1.064,1.71,7.213],[s*1.014,1.686,8.589],.013,iron,5,'hood');
  rib([s*.641,1.736,7.169],[s*.648,1.725,8.291],.064,black,7);
  // Latch springs and the reveal around the access doors.
  steelwork(s*.995,1.447,7.907,.029,.387,.968,iron);
  steelwork(s*1.014,1.447,7.907,.021,.362,.94,c);
  for(let k=0;k<8;k++){
    const t=7.582+.093*k;
    body([s*1.024,1.367,t],[s*1.024,1.606,t],[s*1.07,1.567,t+.059],[s*1.07,1.349,t+.059],hoodPaint);
    steelwork(s*1.036,1.465,t+.06,.051,.201,.009,black);
  }
  for(const t of [7.46,8.333]){
    steelwork(s*1.055,1.665,t,.053,.061,.082,steel,'hood');
    rib([s*1.072,1.672,t],[s*1.072,1.523,t],.018,black);
    rib([s*1.072,1.519,t],[s*1.025,1.476,t],.028,steel);
  }
  // Angular wings turn down ahead of each wheel. Orange lens in a
  // steel bezel, headlamp reflector and its separate brush cage.
  const arch=[[6.599,.881],[6.64,1.104],[6.997,1.244],[8.042,1.243],[8.301,1.134],[8.397,.942]];
  for(let j=1;j<arch.length;j++){
    const [t,y]=arch[j-1],[T,Y]=arch[j];
    body([s*.881,y,t],[s*1.399,y,t],[s*1.399,Y,T],[s*.881,Y,T],c);
    body([s*1.399,y,t],[s*1.404,y-.065,t],[s*1.404,Y-.065,T],[s*1.399,Y,T],gunmetal);
    rib([s*1.399,y,t],[s*1.399,Y,T],.012,trim);
  }
  const lens=(t,y=1.3)=>[x+s*1.064,y,z+t];
  rod(lens(8.538),lens(8.626),.185,gunmetal,14,true,.179);
  rod(lens(8.613),lens(8.658),.161,steel,14,true,.164);
  rod(lens(8.656),lens(8.688),.149,0xffefd1,14,true,.137,'headlamp');
  for(const y of [1.18,1.298,1.412])rib([s*.873,y,8.715],[s*1.256,y,8.715],.012,gunmetal);
  for(const u of [.873,1.259]){
    rib([s*u,1.156,8.715],[s*u,1.441,8.715],.014,iron);
    rib([s*u,1.294,8.715],[s*u,1.294,8.557],.014,steel);
  }
  steelwork(s*1.066,1.518,8.599,.23,.092,.046,black);
  steelwork(s*1.066,1.518,8.631,.187,.059,.031,amber,'marker');
  for(const u of [.71,.78,1.224]){
    steelwork(s*u,.816,8.863,.048,.048,.031,iron);
    steelwork(s*u,.816,8.883,.021,.021,.017,trim);
  }
  // Shackle and strike plate below the bumper.
  steelwork(s*.529,.768,8.849,.207,.157,.077,gunmetal);
  const loop=[[8.834,.813],[8.922,.809],[8.964,.733],[8.946,.674],[8.895,.626],[8.854,.671],[8.84,.799]];
  for(let j=1;j<loop.length;j++){
    const [a,b]=loop[j-1],[A,B]=loop[j];
    rib([s*.529,b,a],[s*.529,B,A],.023,trim);
  }
}
for(let j=-7;j<=7;j++)steelwork(j*.099,1.342,8.721,.018,.677,.04,gunmetal);
steelwork(0,1.692,8.696,1.708,.06,.076,trim);
steelwork(0,1.338,8.747,.271,.117,.037,steel);
steelwork(0,1.338,8.771,.246,.089,.016,black);
for(let j=-3;j<=3;j++)steelwork(j*.03,1.338,8.788,.012,.052,.018,trim);
