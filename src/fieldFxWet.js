// On flat steel and tile a sole squeezes out a little water. Keep a short
// history per boot so the next dry step can still leave a tread. The foot
// contacts, rounds and deck spray all share the existing particle draw.
const traces=Array.from({length:48},()=>({x:0,z:0,time:0,life:0,power:0,yaw:0,side:0,tile:0}));
const stampBounds=new T.Sphere(new V(),.4);
let soles,wetness,traceAt=0,crestAt=0,traceUntil=0;
function resetFilm(){
  wetness=map.floors[0].wetness;soles=wetness?new WeakMap():null;
  traceAt=crestAt=traceUntil=0;
  for(const mark of traces)mark.life=0;
}
function markFilm(x,z,power,tile,yaw=0,side=1){
  const wave=tile===8,m=traces[wave?32+crestAt++%16:traceAt++%32];
  m.x=x;m.z=z;m.time=clock.value;m.life=wave?.43:3.86;
  m.power=power;m.tile=tile;m.yaw=yaw;m.side=side;
  traceUntil=max(traceUntil,m.time+m.life);
}
function splash(x,z,power,yaw=0,side=0,wearer=null){
  if(!wetness||(camera.position.x-x)**2+(camera.position.z-z)**2>144)return;
  const wet=wetness(x,z);
  power=min(1.48,power);
  if(wearer){
    const carried=max(0,(soles.get(wearer)||0)-clock.value)/2.6;
    if(wet>0)soles.set(wearer,clock.value+2.6*wet);
    const pressure=power*max(wet*.76,carried);
    if(pressure>.07)markFilm(x,z,pressure,BOOT+(random()<.5?1:0),yaw-.081*side,side);
  }
  if(wet<.12)return;
  const k=wet*power;
  markFilm(x,z,k,8,yaw+range(-.43,.43));
  const s=sin(yaw),c=cos(yaw);
  for(let i=0,n=Math.round(12*k);i<n;i++){
    const a=random()*tau,dx=cos(a),dz=sin(a),v=range(.22,1.33)*k;
    const shift=wearer?.068:.021;
    fragment(DROP,x+dx*shift,.023,z+dz*shift,dx*v-(wearer?.24*s:0),
      range(.34,1.37)*k,dz*v-(wearer?.24*c:0),range(.004,.011),.47);
  }
  blasting=true;
}
function writeFilm(){
  if(clock.value>=traceUntil)return;
  const ink=stream.array;
  for(const m of traces){
    const age=clock.value-m.time;
    if(age>=m.life)continue;
    stampBounds.center.set(m.x,.012,m.z);
    if(!viewVolume.intersectsSphere(stampBounds))continue;
    const wave=m.tile===8,t=age/m.life,width=wave?.082+.31*t:.115;
    ink[used++]=m.x;ink[used++]=.008;ink[used++]=m.z;ink[used++]=width;
    ink[used++]=m.side;ink[used++]=0;ink[used++]=0;ink[used++]=0;
    ink[used++]=m.yaw;ink[used++]=wave?1:1.69;ink[used++]=m.tile;ink[used++]=0;
    ink[used++]=.47;ink[used++]=.71;ink[used++]=.89;
    ink[used++]=(wave?.34:.59)*m.power*(1-t)*(wave?1-t:1);
  }
}
