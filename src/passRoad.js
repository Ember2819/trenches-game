function jersey(x,z,d,along=true,base=0xaaa99d){
  const W=along?.75:d,D=along?d:.75;
  const p=(s,h,k)=>along?[x+s,h,z+k]:[x+k,h,z+s];
  barrier(x,z,W,D,1.07);
  const edge=[[-.376,0],[-.376,.239],[-.173,.62],[-.112,1.073],[.112,1.073],[.173,.62],[.376,.239],[.376,0]];
  for(let j=1;j<edge.length;j++){
    const [a,b]=edge[j-1],[c,e]=edge[j];
    face(p(a,b,-d/2),p(a,b,d/2),p(c,e,d/2),p(c,e,-d/2),base,'stone','wall',d/2,.28);
    if(j>3)for(const s of sides){
      const P=(u,v)=>p(u,v,s*d/2);
      face(P(-a,b),P(-c,e),P(c,e),P(a,b),base,'stone','wall',.31,.21);
    }
  }
  for(const s of sides){
    for(const dir of sides){
      const a=s*(d/2-.32),b=s*(d/2-.04);
      face(p(dir*.164,.72,a),p(dir*.164,.72,b),p(dir*.116,1.037,b),p(dir*.116,1.037,a),s===dir?amber:red,'paint','print');
    }
    box(x+(along?0:s*d*.34),1.092,z+(along?s*d*.34:0),.14,.041,.14,iron);
  }
}
function beacon(x,z,color=amber){
  barrier(x,z,.365,.365,.707);
  tube([x,.026,z],[x,.747,z],.215,orange,8,true,.055);
  for(let j=0;j<2;j++){
    const a=.274+.227*j;
    tube([x,a,z],[x,a+.104,z],.231-a*.221,color,8,false,.209-a*.221);
  }
  box(x,.045,z,.505,.09,.505,black);
}
function sodium(x,z,d,warm=true){
  const y=5.32,c=warm?0xffb34a:0xb8efff;
  barrier(x,z,.28,.28,5.13);
  tube([x,0,z],[x,y,z],.114,steel,8,false,.069);
  tube([x,.03,z],[x,.86,z],.152,iron,8,true);
  tube([x,y-.82,z],[x+d*.54,y,z],.05,steel);
  tube([x,y,z],[x+d*2.05,y+.22,z],.072,steel);
  box(x+d*1.98,y+.19,z,1.023,.187,.447,iron);
  box(x+d*1.99,y+.074,z,.81,.082,.323,c,'bulb','print');
  halo(x+d*2,y-.022,z,1.65,c,1.5);
  lampAt(x+d*2,y,z,4.05,warm?2.15:.79,warm?.94:1.42,warm?.264:1.83,10);
}
function asphalt(){
  // Subdivide by road course to keep the fog and grain stable at oblique angles.
  for(let z=-78;z<46;z+=4){
    flat(-3.25,0,z,9.1,4,0x696c70,'road','road',3.64,1.6);
    flat(-16.9,-.002,z,18.2,4,0x84755e,'stone','road');
    flat(14.65,-.002,z,26.7,4,0x847966,'stone','road');
    for(const x of [-7.42,.918])flat(x,.007,z,.132,4,cream,'stone','print');
    for(const x of [-3.39,-3.1])flat(x,.008,z,.094,3.22,amber,'stone','print');
    if(z%8===-6||z%8===2){
      for(const x of [-7.6,1.142,-3.245]){
        box(x,.018,z,.12,.036,.106,iron);
        panel(x,.024,z+.055,.102,.028,0,x< -7?cream:amber,'marker','print');
      }
    }
  }
  // The hardstand is poured in squares with weathered expansion joints.
  for(let z=-22;z<1;z+=3.75)for(let x=3.2;x<21;x+=3.75)
    flat(x,.002,z,3.728,3.724,roll()<.53?0xaaa494:0x9a9787,'stone','road');
  for(let j=0;j<60;j++){
    if(j%2)continue;
    const a=j*tau/60,b=a+.088;
    const p=(d,t)=>[pad[0]+d*cos(t),.013,pad[1]+d*sin(t)];
    face(p(6.49,a),p(6.49,b),p(6.28,b),p(6.28,a),0xe0cb91,'paint','print');
  }
  for(const s of sides)flat(pad[0]+1.36*s,.014,pad[1],.49,4.25,cream,'stone','print');
  flat(pad[0],.014,pad[1],2.23,.52,cream,'stone','print');
  for(let i=0;i<8;i++){
    const x=pad[0]+6.62*cos(i*PI/4),z=pad[1]+6.62*sin(i*PI/4);
    tube([x,0,z],[x,.094,z],.127,iron,7,true);
    tube([x,.095,z],[x,.13,z],.105,0xffb14c,7,true,.081,'marker','print');
    halo(x,.144,z,.495,0xff8c1e,.96,6);
  }
  // The truck fits through the two lanes. A gap at the right rail
  // leads to the service yard without crossing the burning escort.
  for(const a of [[-7.95,18,7],[-7.95,7.67,5],[-7.95,-6.54,5.7],[-7.95,-17.7,6],
    [1.53,22.6,5.8],[1.53,11.3,3.9],[1.53,3.9,3.65],[1.53,-2.56,3.7],
    [1.53,-12.54,3.8],[1.53,-20.28,4.74]])jersey(...a);
  for(const [x,z] of [[-6.95,11.74],[-6.91,10.74],[.69,8.87],[.62,8.01],[-6.8,1.2],[-6.35,.48],[.7,-4.3],[2.32,10.2],[5.23,6.1],[-4,-18]])beacon(x,z,cream);
  for(const p of [[-8.03,13.1,1],[1.51,6.7,-1,false],[-8.1,-11.8,1],[1.47,-24.8,-1,false],[-8,-34,1],[-8,24.96,1,false]])
    sodium(...p);
  // Road information gantry and fixed floodlights. The distance sign
  // stays readable from the bed as the truck pulls past the checkpoint.
  for(const x of [-7.94,1.43]){
    barrier(x,-1.85,.395,.7,6.3);
    for(const j of [-2.12,-1.59])tube([x,0,j],[x,6.69,j],.112,steel,8,true);
    for(let i=0;i<8;i++)tube([x,.803*i,-2.12],[x,.803*(i+1),-1.59],.033,steel,5);
    box(x,.47,-1.85,.457,.94,.724,stone,'stone','wall');
  }
  for(const z of [-2.12,-1.59]){
    for(const y of [5.1,6.68])line(-8.08,z,1.57,z,y,.103,steel);
    for(let i=0;i<11;i++){
      const x=-7.94+i*.85;
      tube([x,5.1,z],[x+.85,6.68,z],.049,steel);
      tube([x,6.68,z],[x+.85,5.1,z],.049,steel);
    }
  }
  box(-4.08,5.85,-1.464,4.23,2.06,.115,iron);
  sign(-4.08,5.85,-1.401,4.12,0,0,true);
  box(-.43,5.78,-1.465,2.51,1.32,.117,steel);
  sign(-.43,5.78,-1.398,2.48,0,3,true);
  for(const x of [-5.33,-3.08,-.39]){
    box(x,7.043,-1.149,.63,.094,.44,iron);
    box(x,6.986,-1.147,.4,.03,.26,cream,'bulb','print');
    halo(x,6.94,-1.12,.4,cream,.41);
  }
}
