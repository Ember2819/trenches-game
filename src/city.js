// The district is static. Hills, dishes and torn concrete stay in the
// opaque octants. At night the light from the district shares one batch.
const earth=0xb9a485,limestone=0xd8c49e,bronze=0x70604b,soot=0x483f35;
const stone=[0xe8d9bf,0xc2ada1,0xddd1bf,0xbcbab0,0xd4b086,0xfff4df];
const ground=-.18;
/*@@include(cityLights.js)*/
flat('road',0xb5997a,0,0,188,188,ground,0,22,22);

// Traits that belong to a plot. Neither random stream has to give up a draw,
// so changing one roof cannot rearrange its neighbours.
function trait(k){
  const n=Math.sin(ox*12.9898+oz*78.233+k*37.719)*43758.5453;
  return n-Math.floor(n);
}
// Project the entire playable footprint onto each lot's local axes. Omit
// masonry returns and slab undersides that can never face the camera.
let left,right,front,back;
function lot(x,z,a,fn) {
  basis(x,z,a,()=>{
    const u=-x*co+(z-6.25)*si,v=-x*si+(6.25-z)*co;
    const w=Math.abs(co)*15+Math.abs(si)*20,d=Math.abs(co)*20+Math.abs(si)*15;
    left=u-w;right=u+w;back=v-d;front=v+d;
    fn();
  });
}
// y is the base. Only suspended pieces need a soffit.
function block(x,y,z,w,h,d,c=rock,shade=1,top=shade,suspended=false) {
  const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2,t=y+h;
  const a=[l,y,f],e=[r,y,f],i=[r,y,b],o=[l,y,b];
  const A=[l,t,f],E=[r,t,f],I=[r,t,b],O=[l,t,b];
  const s=.19+.042*Math.sin(x+z+ox),u=(x+oz)*.37,v=y*s+z;
  if(f<front)quad('far',c,a,e,E,A,w*s,h*s,u,v,shade,top);
  if(b>back)quad('far',c,i,o,O,I,w*s,h*s,u,v,shade,top);
  if(l>left)quad('far',c,o,a,A,O,d*s,h*s,u,v,shade,top);
  if(r<right)quad('far',c,e,i,I,E,d*s,h*s,u,v,shade,top);
  if(t<18.5)quad('far',c,A,E,I,O,w*s,d*s,u,v,top);
  if(suspended&&y>.6)quad('far',c,o,i,e,a,w*s,d*s,u,v,shade*.48);
}
// A fallen or tilted piece. Like block, it leaves out the faces that turn
// away from everywhere the player can stand, whatever its angle.
function chunk(x,y,z,w,h,d,c,angle=0,tilt=0,l=1) {
  const cs=Math.cos(angle),sn=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const X=[ct*cs*w/2,st*w/2,-ct*sn*w/2],Y=[-st*cs*h/2,ct*h/2,st*sn*h/2],Z=[sn*d/2,0,cs*d/2];
  const at=(i,j,k)=>[x+i*X[0]+j*Y[0]+k*Z[0],y+i*X[1]+j*Y[1]+k*Z[1],z+i*X[2]+j*Y[2]+k*Z[2]];
  const u=(ox+x+z)*.387,v=y*.26,s=.26;
  function face(n,W,H,p,q,r,o,shade,top=shade){
    const f=[x+n[0],y+n[1],z+n[2]];
    const near=Math.max((left-f[0])*n[0],(right-f[0])*n[0])+Math.max((.9-f[1])*n[1],(18.5-f[1])*n[1])+
      Math.max((back-f[2])*n[2],(front-f[2])*n[2]);
    if(near>0)quad('far',c,p,q,r,o,W*s,H*s,u,v,shade,top);
  }
  const neg=a=>a.map(b=>-b);
  face(Z,w,h,at(-1,-1,1),at(1,-1,1),at(1,1,1),at(-1,1,1),l);
  face(neg(Z),w,h,at(1,-1,-1),at(-1,-1,-1),at(-1,1,-1),at(1,1,-1),l);
  face(X,d,h,at(1,-1,1),at(1,-1,-1),at(1,1,-1),at(1,1,1),l);
  face(neg(X),d,h,at(-1,-1,-1),at(-1,-1,1),at(-1,1,1),at(-1,1,-1),l);
  face(Y,w,d,at(-1,1,1),at(1,1,1),at(1,1,-1),at(-1,1,-1),l);
  face(neg(Y),w,d,at(-1,-1,-1),at(1,-1,-1),at(1,-1,1),at(-1,-1,1),l*.7);
}
// A turned profile with continuous texture coordinates. Only the outside
// of the rings is visible. A zero final radius closes the top. A tone per
// panel turns the masonry into sheets, with the grain drawn out into streaks.
function lathe(x,y,z,sides,profile,tone,flute=0) {
  // A vertical or tapering shaft above the roof hides its own far side.
  const visible=Array.from({length:sides},(_,i)=>{
    const a=(i+.5)*tau/sides,u=Math.sin(a),v=Math.cos(a);
    return (u>0?right-x:left-x)*u+(v>0?front-z:back-z)*v>0;
  });
  for(let k=1;k<profile.length;k++){
    const [low,r]=profile[k-1],[high,R,c,l=1,t=l]=profile[k];
    const w=tone?.37:tau*Math.max(r,R)/sides*.22,grain=tone?.057:.22;
    function point(i,h,d){
      d*=1-flute*(i&1);
      return [x+d*Math.sin(i*tau/sides),y+h,z+d*Math.cos(i*tau/sides)];
    }
    for(let i=0;i<sides;i++){
      if(!visible[i]&&R<=r&&y+low>18.5)continue;
      const p=point(i+1,high,R),g=tone?tone(i,k):1;
      quad('far',c,point(i,low,r),point(i+1,low,r),p,R?point(i,high,R):p,
        w,Math.hypot(high-low,R-r)*grain,i*w,low*grain,l*g,t*g);
    }
  }
}
function tower(x,z,h,octagonal=false,square=false) {
  const sand=octagonal?0xcca97e:square?0xcfc3ab:limestone;
  const shaft=[[-h+ground,1.58],[-12,1.18,sand,.28,1],[-11.4,1.13,bronze],
    [-6,1,sand],[-5.24,1.76,earth,.46,.83],[-5,1.76,sand],[-4.55,1.68,sand],
    [-4.55,.91,earth]];
  const rings=[[-4.55,.91],[-.95,.88,sand,.66,.88],[-.38,1.48,earth,.42,.91],
    [.04,1.48,bronze],[.25,1.51,sand],[.25,.84,earth],[2.47,.81,soot],
    [2.54,1.04,sand],[2.83,1.04,sand]];
  if(octagonal)rings.push([3.14,.71,bronze],[3.92,.67,sand],[4.52,.23,green],[4.65,0,green]);
  else rings.push([3,.94,bronze],[5.24,0,0x786a51]);
  // The oldest one keeps the plain square shaft of the region and carries
  // the later gallery on top. Its corners reach further than its faces.
  if(square)lot(x,z,pi/4,()=>lathe(0,h,0,4,[[-h+ground,2.24],[-12,1.86,sand,.28,1],
    [-11.4,1.92,bronze],[-11.2,1.81,sand],[-5.36,1.75,sand,.86,.96],[-5,2.38,earth,.46,.83],
    [-4.55,2.38,sand],[-4.55,.91,earth]]));
  lot(x,z,0,()=>lathe(0,h,0,octagonal?8:12,square?rings:[...shaft,...rings.slice(1)]));
  tube([x,h+4.18,z],[x,h+5.99,z],.065,iron,'far',4,.024);
  for(let i=0;i<8;i++){
    const a=i*tau/8;
    if(x*Math.sin(a)+z*Math.cos(a)>17)continue;
    basis(x,z,a,()=>{
      panel('far',sand,0,h+1.35,.86,.24,2.29);
      if(!octagonal||z>0){
        lamp(0,h+1.46,.87,.29,1.98,15,0xffc066,.58);
        lamp(0,h+1,.88,1.13,2.12,11,0xffa03c,.092);
        lamp(0,h-3.23,.96,.71,2.53,15,0xff9538,.066);
      }
      panel('far',earth,0,h-2.68,.94,.125,3.83);
      // The recess follows the taper of the shaft.
      if(!square)quad('far',bronze,[-.09,h-11.3,1.15],[.09,h-11.3,1.15],[.09,h-6.1,1.02],[-.09,h-6.1,1.02],.05,1.5);
      else if(i%2===0)panel('far',soot,0,h-7.21,1.31,.43,1.72);
    });
  }
}
function dome(x,z,h,patina){
  // Bands of cut stone below the cap. The northern one is copper sheet over
  // a timber frame, the southern one fluted masonry under old limewash.
  const copper=z<0,rings=[[-8.18,6.5],[-5,6.5,earth,.62,.95],[-4.38,6.85,bronze],
    [-3.84,6.85,limestone],[-3.62,6.52,green],[-.7,6.52,earth,.87,.58],
    [-.48,6.82,bronze],[.05,6.82,limestone],[.24,copper?6.41:5.9,bronze,.42,.3]];
  // Both rise to a slight point, so the outline is never a half circle.
  const crown=copper?6.33:7.79;
  function shell(a,r=0){
    const u=a/(pi/2),swell=copper?1:1+.052*Math.sin(2*a);
    return [.24+(crown-.86)*Math.sin(a)+.62*u**4,6.41*Math.cos(a)*swell+r*Math.cos(a)];
  }
  lot(x,z,0,()=>{
    lathe(0,h,0,24,rings);
    const cap=[[copper?.24:.02,6.41]];
    for(let j=1;j<=7;j++){
      const [y,r]=shell(j*pi/14);
      cap.push([y,j===7?0:r,patina,...(copper?[.7+j*.045,.76+j*.04]:[.55+j*.07,.63+j*.065])]);
    }
    // Neighbouring sheets have weathered apart. A few were replaced.
    lathe(0,h,0,24,cap,(i,k)=>{
      const n=trait(i*7+(copper?k>>1:0));
      return copper?(n>.93?1.23:.86+.2*n):.94+.1*n;
    },copper?0:.046);
    // Shrapnel stripped a few sheets on the side facing the clinic. They tore
    // along the seams, leaving the timber frame behind.
    if(copper)for(const [t,e,size] of [[.1,.34,1],[.47,.17,.37]]){
      const at=(u,v,lift)=>{
        const [y,r]=shell(e+v*.2*size,lift),a=t+u*.17*size/Math.cos(e);
        return [r*Math.sin(a),h+y,r*Math.cos(a)];
      };
      const edge=[[-.78,-.71],[-.22,-1.06],[.27,-.62],[.93,-.83],[.77,.21],[.36,.44],[.28,1.03],[-.31,.71],[-.69,.83],[-.86,.03]];
      for(let i=0;i<10;i++){
        const [a,b]=edge[i],p=at(...edge[(i+1)%10],.05);
        quad('far',0x332f29,at(0,0,.1),at(a,b,.05),p,p,.2,.2,i*.3,e,.5,b<0?.92:.4);
      }
      if(size===1)for(const [u,l,t] of [[-.5,-.74,.62],[.08,-.79,.71],[.6,-.62,.24]])
        quad('far',earth,at(u,l,.13),at(u+.09,l,.13),at(u+.09,t,.13),at(u,t,.13),.03,.4,u,0,.5,.32);
    }
  });
  lot(x,z,.12,()=>{
    block(0,ground,0,14.6,h-8.22,14.6,earth,.39,.92);
    block(0,h-8.45,0,15.18,.43,15.19,limestone,1,1,true);
    const s=z<0?1:-1;
    block(0,h-9.06,s*7.32,14.68,.46,.22,bronze);
    // Stepped merlons on the prayer hall, two or three lost to the shelling.
    // The other hall has a plain parapet and a cupola over each front corner.
    if(copper)for(let i=0;i<10;i++){
      const u=i*1.59-7.16;
      if(i===3||i===8)continue;
      block(u,h-8.03,s*7.41,.94,.4,.3,limestone,.72,.95);
      if(i!==4)block(u,h-7.63,s*7.41,.42,.39,.3,limestone,.95,1);
    }else{
      block(0,h-8.03,s*7.43,15,.62,.27,limestone,.66,1);
      for(const u of [-6.12,6.12])lathe(u,h-8.03,s*6.1,8,[[0,1.08],[1.32,1.08,earth,.6,.94],
        [1.33,1.27,bronze],[1.52,1.27,limestone],[2.24,.93,0x77918a,.7,.9],[2.86,0,0x77918a]]);
    }
    for(let i=-2;i<=2;i++){
      const u=i*2.79;
      block(u-1.3,ground,s*7.4,.33,h-8.24,.46,limestone,.43,.9);
      if(i===0)continue;
      const l=u-.82*s,r=u+.82*s;
      for(const y of [h-13.2,h-17.33]){
        const shutter=y<h-14&&i<0;
        quad('city',shutter?0xa3998c:0x998a76,[l,y,s*7.34],[r,y,s*7.34],[r,y+2.47,s*7.34],[l,y+2.47,s*7.34],
          .116,.109,shutter?.584:.825,shutter?.827:.085,.67,.44);
        block(u,y-.17,s*7.42,1.98,.19,.47,limestone,1,1,true);
        block(u,y+2.45,s*7.39,1.92,.13,.34,bronze,1,1,true);
      }
    }
    // Recessed portal under a two-centred arch. Its voussoirs alternate
    // between pale and green stone, as they do on the older gates in town.
    const spring=h-13.49;
    panel('far',soot,0,spring*.5,s*7.38,2.54,spring,s);
    for(const side of [-1,1]){
      block(side*1.32,ground,s*7.59,.46,spring+.28,1.09,limestone,.44,1);
      block(side*1.32,spring-.2,s*7.59,.63,.41,1.27,earth,1,1,true);
      const at=(i,r,d)=>[side*(r*Math.cos(i*.2348)-.726),spring+r*Math.sin(i*.2348),s*d];
      for(let i=0;i<5;i++){
        const c=i%2?limestone:green,q=[at(i,1.876,7.72),at(i,2.31,7.72),at(i+1,2.31,7.72),at(i+1,1.876,7.72)];
        const l=[at(i,1.876,7.39),q[0],q[3],at(i+1,1.876,7.39)],turn=side!==s;
        if(i===4)q[2][0]=q[3][0]=l[3][0]=0;
        const f=([a,b,c,d])=>turn?[b,a,d,c]:[a,b,c,d];
        quad('far',c,...f(q),.1,.12,i*.3,0,.86,1);
        quad('far',c,...f(l),.1,.12,i*.3,0,.44);
        const m=[0,spring,s*7.39],[u,v]=turn?[l[3],l[0]]:[l[0],l[3]];
        quad('far',soot,m,u,v,v,.03,.03,.4,.2);
      }
    }
    if(s>0)awningLamp(0,spring-.13,7.41,2.4,4.76,0xffa841);
    block(0,ground,s*7.71,3.68,.37,2.7,earth);
  });
  lot(x,z,0,()=>{
    lathe(0,h+crown-5.92,0,7,[[5.75,.38],[6.27,.28,0xe1b96a],[6.46,.09,bronze],[7.25,.05,0xf6c36f]]);
    // An open crescent, horns up, turned towards the street.
    const horn=(j,r,y)=>{const a=pi*(.7+j*.2667);return [r*Math.cos(a),h+crown+1.69+y+r*Math.sin(a),0]};
    for(let i=0;i<6;i++){
      const a=horn(i,.42,0),b=horn(i+1,.42,0),p=horn(i+1,.3,.11),q=horn(i,.3,.11);
      quad('far',0xf6c36f,...(z<0?[a,b,p,q]:[b,a,q,p]),.1,.05);
    }

  });
  for(let i=0;i<16;i++){
    const a=(i+.5)*tau/16;
    if(x*Math.sin(a)+z*Math.cos(a)>16)continue;
    lot(x,z,a,()=>{
      panel('far',0x39372f,0,h-2.21,6.54,1.52,2.34);
      if(i%5!==1){
        const power=i%5===2?.36:.149;
        lamp(0,h-2.21,6.562,1.46,2.31,9+i%2,0xffae52,power);
        lamp(0,h-2.37,6.563,2.98,3.38,11,0xff9a3a,power*.29);
      }
      block(0,h-8.21,6.44,2.64,.34,.62,limestone,1,1,true);
      if(i%2===0){
        crop(-.69,h-7.79,6.53,1.38,2.29,494,486,67,68,earth);
        block(0,h-7.88,6.5,1.62,.13,.36,bronze,1,1,true);
      }
      if(!copper)block(1.28,h-3.62,6.42,.52,2.98,.57,limestone,.6,1);
      for(const s of [-1,1]) {
        if(copper)block(.87*s,h-3.62,6.51,.26,2.98,.47,limestone,.7,1);
        // Spandrel and soffit of one half of the pointed arch.
        const a=[.88*s,h-1.62,6.74],b=[0,h-1.02,6.74],t=h-.73;
        const [l,r]=s<0?[a,b]:[b,a];
        quad('far',limestone,l,r,[r[0],t,6.74],[l[0],t,6.74],.2,.14,i,0,.9,1);
        quad('far',limestone,[l[0],l[1],6.5],[r[0],r[1],6.5],r,l,.2,.06,i,0,.45,.6);
      }
    });
  }
}
tower(-18,-25,31);dome(-10,-29,22,0x669291);
tower(42,22,30,true);dome(33,24,21,0xb9a888);
tower(-33,38,34,false,true);tower(22,-37,31,true);

// Crop individual rooms, balcony rails and louvres from the original
// 4-by-4 facade. Keep the storey lines, change tenants from bay to bay.
function crop(x,y,z,w,h,u,v,du,dv,c=white,l=1,t=l) {
  quad('city',c,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],
    du/600,dv/600,u/600,1-(v+dv)/600,l,t);
}
function wire(x,y,z,X,Y,Z,sag,width=.035) {
  let p=[x,y,z];
  for(let i=1;i<=7;i++){
    const f=i/7,q=[x+(X-x)*f,y+(Y-y)*f-4*sag*f*(1-f),z+(Z-z)*f];
    quad('far',iron,p,q,[q[0],q[1]+width,q[2]],[p[0],p[1]+width,p[2]],.4,.01);
    p=q;
  }
}
function aerial(x,y,z,h) {
  // Heavier gauge with distance. Rods thinner than a pixel break into dashes.
  const far=Math.max(1,Math.hypot(ox,oz)/31),n=far>1.3?3:4;
  tube([x,y,z],[x,y+h,z],.049*far,iron,'far',far>1?3:4,.03*far);
  const pitch=.72*Math.sin(ox+oz+x);
  for(let k=0;k<n;k++){
    const u=(1.25+k*.41)*.5,t=y+h-.22-k*.38*far;
    tube([x-u*Math.cos(pitch),t,z+u*Math.sin(pitch)],
      [x+u*Math.cos(pitch),t,z-u*Math.sin(pitch)],Math.min(.079,.035*far),iron,'far',3);
  }
}
const tanks=[0x555551,0xbfbda9,0x6b7970,0x413d3a];
function cistern(x,y,z,r,c=tanks[Math.floor(trait(11)*4)]) {
  // Stand it on blocks, clear of the puddles.
  lathe(x,y+.14,z,8,[[0,r],[r*1.76,r,c,.57,1],[r*1.98,.37*r,c],[r*2.07,0,iron]]);
}
function dish(x,y,z,s) {
  // Every dish in town looks for the same satellite, low in the south.
  const a=Math.atan2(-si,co)+.17*rand(-1.25,1.25),u=Math.sin(a),v=Math.cos(a);
  const center=[x,y+1.28*s,z],end=[x+u*s*.79,y+1.8*s,z+v*s*.79];
  tube([x,y,z],center,.074,iron,'far',4);
  // A shallow bowl with a rusted rim, tilted towards the southern sky.
  const rim=Array.from({length:10},(_,i)=>{
    const t=i*tau/10,p=.81*s*Math.cos(t),q=.81*s*Math.sin(t);
    return [x+.29*u*s+p*v-q*u*.3,y+1.46*s+q*.95,z+.29*v*s-p*u-q*v*.3];
  });
  const bowl=[x+.1*u*s,y+1.38*s,z+.1*v*s];
  for(let i=0;i<10;i++){
    const p=rim[i],q=rim[(i+1)%10];
    quad('far',0xd8d2bf,bowl,p,q,q,.11,.2,i*.11,0,.58,i%4?1:.78);
    quad('far',0x9c9584,center,q,p,p,.11,.2,i*.11,0,.72,1);
  }
  tube([x+.64*s*u,y+.91*s,z+.64*s*v],end,.037,iron,'far',3);
}
// Low walls are the first thing to go. Let a run of parapet step, slump and
// break off instead of closing every roof with a ruled line.
function parapet(l,r,y,z,rise,c,n=5){
  const depth=.24;
  let x=l;
  for(let i=1;i<=n;i++){
    const f=trait(l+y+i*3.7),X=i===n?r:l+(r-l)*(i-.27+.5*trait(i+r))/n;
    // One section in four has lost its top courses, some down to a stub.
    const a=rise*(f<.26?.16+2.2*f:.93+.11*f),b=a*(f<.26?.72+f:1);
    quad('far',c,[x,y,z],[X,y,z],[X,y+b,z],[x,y+a,z],(X-x)*.21,rise*.21,x*.21,y*.21,.74,1);
    if(y<17.4)quad('far',c,[x,y+a,z],[X,y+b,z],[X,y+b,z-depth],[x,y+a,z-depth],(X-x)*.21,.06,x*.21,z,.95);
    x=X;
  }
}
// Columns for a storey nobody had the money to finish.
function starters(l,r,y,z,rows,n,rebar=true){
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const k=i+j*n,x=l+(r-l)*i/(n-1),h=k===1?.42:.84+1.12*trait(k+2),Z=z-j*3.1;
    block(x,y,Z,.31,h,.33,rock,.72,1);
    if(rebar)for(const u of j?[0]:[-.09,.1])tube([x+u,y+h-.05,Z],[x+u*2.8,y+h+.38+.71*trait(k+u),Z+u],.024,rust,'far',3);
  }
}
// Washing hung between two poles. Cloth and wire face the clinic.
function laundry(l,r,y,z){
  for(const x of [l,r])tube([x,y,z],[x,y+1.98,z],.036,iron,'far',3);
  wire(l,y+1.9,z,r,y+1.9,z,.13,.025);
  for(let i=0;i<4;i++){
    const w=.52+.63*trait(i+9),x=l+.3+(r-l-1.3)*i/3.4+.2*trait(i),h=.71+.62*trait(i+4),t=y+1.8;
    quad('far',[0xc9c2ae,0x7e4f42,0x6b7f88,0xd9cda6][(i+Math.floor(trait(7)*4))%4],
      [x+.05,t-h,z+.12],[x+w-.02,t-h*.95,z+.17],[x+w,t,z],[x,t+.02,z],.13,.19,i*.37,y,.81,1);
  }
}
function roofKit(x,y,z,w,d,style){
  const side=style%2?1:-1,X=x+side*w*.24,l=x-w/2,r=x+w/2;
  block(x,y,z,w+.24,.31,d+.23,earth,.55,1,true);
  parapet(l,r,y+.31,z+d/2+.05,style===4?.93:.59,style===0||style===4?stone[style]:limestone);
  for(const s of [-1,1])block(x+s*(w/2-.12),y+.31,z,.23,.53,d,earth);
  // The far wall closes the roof when we look down on it.
  if(y<15)quad('far',earth,[l,y+.31,z-d/2+.2],[r,y+.31,z-d/2+.2],[r,y+.93,z-d/2+.2],[l,y+.87,z-d/2+.2],w*.2,.12,x,y,.51,.93);
  const h=style===1?1.48:2.47;
  block(X,y+.31,z-.64,w*.38,h,d*.47,stone[style],.55,.96);
  block(X,y+h+.31,z-.64,w*.38+.3,.19,d*.47+.3,earth,1,1,true);
  panel('far',bronze,X,y+.34+h*.43,z-.63+d*.235,1.13,h*.86);
  if(style===0)starters(l+.3,X-w*.24,y+.31,z+d*.5-.42,2,3);
  if(style===1)laundry(l+.7,X-w*.23,y+.31,z+d*.31);
  if(style===3||style===5){
    // Patched awning off the stair house, weighed down with blocks.
    const a=X-w*.19,b=a-3.36,t=y+2.66,f=z-.64+d*.2,g=f-2.9;
    const c=style===3?0x7b7f72:0x8d6f52;
    quad('far',c,[b,t-.53,f],[a,t-.12,f+.16],[a,t+.05,g],[b,t-.39,g],1.27,.9,x,0,.91,.7);
    quad('far',c,[b,t-.53,g],[a,t-.12,g],[a,t-.12,f+.16],[b,t-.53,f],1.27,.9,x,0,.72);
    for(const p of [f-.05,g])tube([b+.08,y+.3,p],[b+.08,t-.47,p],.04,iron,'far',3);
  }
  const b=x-side*w*.24;
  if(style!==2){
    cistern(b,y+.31,z+.02,.84,pick(tanks));
    if(w>10&&style%2)cistern(b,y+.31,z-1.96,.87,pick(tanks));
  }
  if(style===0||style===3||style===5)aerial(X,y+h+.5,z,rand(2.35,4.26));
  if(style===1||style===2)dish(b,y+.31,z+2.12,1.08);
  if(style===2){
    // A small glazed solar water heater, propped against
    // its cylindrical reservoir and pitching down to the roof.
    const u=b-.94,v=b+.94,t=y+.32;
    tube([u-.06,t+.77,z-1.48],[v+.06,t+.77,z-1.48],.27,earth,'far',7);
    for(const p of [u,v])block(p,t-.02,z-1.48,.12,.81,.18,bronze);
    quad('far',0x4d6062,[u,t,z-.17],[v,t,z-.17],[v,t+.77,z-1.24],[u,t+.77,z-1.24],.4,.25,0,0,.68,1.12);
  }
  if(style===4)dish(X,y+h+.5,z,1.17);
}
function balcony(x,y,w,c,k,floor) {
  const d=k===1?1.28:1.04;
  block(x,y-.14,d*.5-.018,w+.21,.26,d+.276,c,.65,.94,true);
  if(k===0||k===1){
    const ornate=k===0,rail=ornate?[455,237,137,47]:
      [[161,391,120,43],[164,544,125,42],[18,233,125,47],[160,96,124,43]][floor%4];
    crop(x-w/2,y+.1,d+.015,w,.99,...rail,white,.67,1);
    block(x,y+1.07,d,w,.075,.14,ornate?limestone:iron);
  } else {
    block(x,y+.11,d,w,.91,.18,c,.7,1);
    block(x,y+1.02,d,w+.07,.11,.26,earth,1,1,true);
  }
  for(const s of [-1,1])block(x+s*(w*.5-.076),y+.1,d/2-.025,.15,1,d,c);
  // Something different is airing on each rail, if anything at all.
  const f=trait(floor*3+1);
  if(k!==1&&floor%3===2&&f<.8){
    const [cu,cv,du,dv,W,H,tint]=[[244,96,39,50,1.36,1.35,0xe0c4ae],[177,530,77,56,2.02,1.21,0xc9b9a4],
      [63,236,28,37,.86,1.06,0xa9bcc4],[63,236,28,37,1.12,1.31,0xd8b98a]][Math.floor(f*5)];
    const u=x+w*(trait(floor)-.5)*.42-W/2,t=y+1.17;
    crop(u,t-H,d+.15,W,H,cu,cv,du,dv,tint,.78,1);
    quad('far',f<.4?rust:0x8d8f86,[u,t,d+.15],[u+W,t,d+.15],[u+W,t,d-.14],[u,t,d-.14],.31,.07);
  }
  if(k===2&&floor===1)panel('far',green,x+.31,y+.56,d+.1,1.27,.96);
  if(k===0&&floor%3===1){
    // Sunshade secured to lintel and both side walls.
    const a=x-w*.47,b=x+w*.47,t=y+2.91;
    quad('far',green,[a,t-.48,.91],[b,t-.48,.91],[b,t,0],[a,t,0],.77,.33);
    quad('far',green,[a,t-.69,.91],[b,t-.69,.91],[b,t-.48,.91],[a,t-.48,.91],.77,.07);
    quad('far',green,[a,t,0],[b,t,0],[b,t-.48,.91],[a,t-.48,.91],.77,.33,0,0,.56);
    for(const u of [a,b])tube([u,t-.98,0],[u,t-.52,.91],.032,iron,'far',3);
  }
}
// Concrete floor plates, ripped infill and fire-darkened rooms. Each
// fracture has an irregular profile on the wall and an exposed top edge.
function breach(x,y,z,w,h,c) {
  const n=Math.ceil(w*1.86);
  let p;
  for(let i=0;i<=n;i++){
    const f=i/n,u=x+w*f;
    const q=[u,y+h*rand(.49,1.11)*(.31+1.39*Math.abs(f-.45)),z+rand(-.23,.2)];
    if(i){
      const a=p[0];
      quad('far',c,[a,y,z],[u,y,z],q,p,(u-a)*.3,h*.23,a*.3,y*.28,.5,.94);
      quad('far',rock,p,q,[u,q[1],z-.52],[a,p[1],z-.52],.14,.14,u,y,.83);
    }
    p=q;
  }
}
function scar(x,y,w,h,story,last) {
  const lo=x-w/2,hi=x+w/2;
  const depth=last?3.86:2.53;
  block(x,y-.19,-depth*.5,w,.29,depth+.74,rock,.63,.92,true);
  if(!last){
    const tint=pick([soot,0x706553,0x847664,green]);
    panel('far',0x292822,x-.17*w,y+1,-depth+.03,1.26,2.01);
    block(x,y,-depth-.17,w-.09,h,.36,tint,.78,.28);
    for(const s of [-1,1])block(x+s*(w/2-.11),y,-depth/2,.29,h,depth+.08,earth,.49,.21);
  }
  breach(lo,y+.1,.16,w,rand(.71,1.59),pick([earth,rock,0x9e907f]));
  const X=story%2?hi-.29:lo+.29;
  if(last){
    const H=rand(1.1,2.56);
    block(X,y,0,.51,H,.58,earth);
    for(let j=-1;j<=1;j++)tube([X+j*.13,y+H-.1,0],[X+j*.31,y+H+rand(.42,1.21),.22],.025,iron,'far',3);
  }else{
    block(X,y,-.03,.42,h,.48,rock,.67,.4);
    // Spalled edges and bent reinforcing rods still tie one end to the slab.
    const slope=story%2?1:-1;
    chunk(x,y+h-.41,.16,w*.74,.37,1.15,0x9c8d76,0,.25*slope);
    for(let i=0;i<3;i++){
      const u=x-slope*w*(.31-.052*i);
      tube([u,y+h-.58,.43],[u-.22*slope,y+h-1.72+i*.34,.69],.024,bronze,'far',3);
    }
  }
  chunk(x,y+.39,-.14,w*.64,.36,1.67,rock,.13,-.18);
  for(let j=0;j<4;j++){
    const u=x+rand(-.35,.35)*w;
    block(u,y+.1,rand(-.21,.29),rand(.21,.63),rand(.34,.83),.48,pick(cement));
  }
}
const openings=[0,2,6,7,8,10,12,14,15];
// A projecting course against a wall. Only one of top and soffit can face
// the clinic when it lies above the roof or below the street.
function ledge(l,r,y,d,h,c=limestone){
  const t=y+h,w=(r-l)*.2;
  quad('far',c,[l,y,d],[r,y,d],[r,t,d],[l,t,d],w,h*.2,l,y);
  if(t<18.5)quad('far',c,[l,t,d],[r,t,d],[r,t,0],[l,t,0],w,d*.2,l,y);
  if(y>.6)quad('far',c,[l,y,0],[r,y,0],[r,y,d],[l,y,d],w,d*.2,l,y,.48);
}
function windowFrame(x,y,w,h,kind){
  const frame=[[196,50,80,48],[46,35,67,73],[335,35,98,75],[350,335,58,72],[497,38,60,68]][kind];
  crop(x-w*.5,y,.027,w,h,...frame,white,.93,.66);
  occupiedBay(x-w*.5,y,.027,x+w*.5,y+h,.027,[1,0,2,10,3][kind],false,.26,frame);
  ledge(x-w*.5-.115,x+w*.5+.115,y-.095,.295,.12);
}
// The signed damage count selects which end of the building lost its
// corner and how many consecutive storeys are open to the street.
function apartment(x,z,a,w,d,n,style,damageCount=0) {
  lot(x,z,a,()=>{
    const h=3.32+.09*(style%3),H=n*h,c=stone[style];
    const cols=Math.round(w/3.52),bay=w/cols;
    const torn=damageCount>0?cols-1:0,bal=style%2?1:cols-2;
    const cut=damageCount?bay:0,X=-Math.sign(damageCount)*cut/2;
    // Set back the top corner, including the roof and mechanical room.
    const t=H-(damageCount?h:0),Y=(n-Math.abs(damageCount))*h;
    for(const s of [-1,1]){
      const b=s*w/2,damaged=s*damageCount>0,top=damaged?t:H;
      if(s<0?b<=left:b>=right)continue;
      const run=damaged?d-2.54:d;
      const l=s===1?-d+run:-d,r=s===1?-d:-d+run;
      quad('far',c,[b,ground,l],[b,ground,r],[b,top,r],[b,top,l],run*.129,top*.156,s*.35,z,.34,.94);
      if(damaged){
        const edge=-2.54;
        quad('far',c,[b,ground,s>0?0:edge],[b,ground,s>0?edge:0],
          [b,Y,s>0?edge:0],[b,Y,s>0?0:edge],.4,Y*.2,0,0,.3,.86);
      }
      for(let j=1;j<n-(damaged?1:0);j++) {
        const u=-d*.59,g=j*h;
        const edge=b+s*.03;
        const pane=j%3===0?335:46;
        quad('city',rock,[edge,g+1,u+s*.73],[edge,g+1,u-s*.73],
          [edge,g+2.63,u-s*.73],[edge,g+2.63,u+s*.73],.117,.13,pane/600,.814,.9,.63);
        if(pane===46)occupiedBay(edge,g+1,u+s*.73,edge,g+2.63,u-s*.73,0,false,.21,[46,34,70,78]);
        const e=edge+s*.16,p=u+s*.865,q=u-s*.865;
        quad('far',earth,[e,g+.9,p],[e,g+.9,q],[e,g+1.03,q],[e,g+1.03,p],.35,.03);
        if(g<17.4)quad('far',earth,[e,g+1.03,p],[e,g+1.03,q],[b,g+1.03,q],[b,g+1.03,p],.35,.04);
        quad('far',earth,[b,g+.9,p],[b,g+.9,q],[e,g+.9,q],[e,g+.9,p],.35,.04,0,0,.48);
      }
    }
    if(damageCount){
      block(X,t,-d/2-.07,w-cut+.01,h+.01,d-.081,c,.63,.72);
      block(Math.sign(damageCount)*(w-cut)*.5,t-.21,-d/2,cut,.24,d,rock);
    }
    for(let k=0;k<n;k++){
      const y=k*h,damage=damageCount&&y>=Y;
      for(let j=0;j<cols;j++){
        const u=j*bay-w/2,dx=u+bay/2;
        if(damage&&j===torn){
          scar(dx,y,bay,h,k,k===n-1);
          continue;
        }
        const gallery=k>0&&j===bal&&(style!==5||k%2);
        const l=k===1?.62:.8,t=gallery?.63:.98;
        if(!k){
          const shop=j%3!==2;
          quad('far',c,[u,ground,0],[u+bay,ground,0],[u+bay,h,0],[u,h,0],bay*.2,h*.2,u*.2,z,.41,.82);
          if(shop)crop(u+.25,0,.024,bay-.5,2.66,346,43,31,59,pick([0xbda488,0xafbdb9,0xcfc3b0]),.58,1);
          else panel('far',soot,dx,1.3,.021,bay*.64,2.6);
          if(!j)ledge(-w/2+.03,w/2-.03,2.78,.765,.16,style%2?green:bronze);
        }else if(style===3||style===5||gallery) {
          quad('far',c,[u,y,0],[u+bay,y,0],[u+bay,y+h,0],[u,y+h,0],
            bay*.16,h*.16,u*.16,y*.16,l,t);
          const width=gallery?bay*.79:bay*.53,bottom=gallery?.1:.84;
          windowFrame(dx,y+bottom,width,2.64-bottom,gallery?0:(j+2*k)%5);
          if(!gallery&&(k*3+j)%7===0){
            block(u+.47,y+.66,.24,1.08,.73,.51,0xc8bdaa,.52,.98,true);
            crop(u+.02,y+.73,.51,.86,.54,113,66,36,28);
            wire(u+.06,y+1.07,.29,u+1.21,y+1.19,.01,.83);
          }
          if(gallery)balcony(dx,y,bay-.08,style===3?green:c,style%3,k);
        }else{
          const i=openings[(Math.floor(rng()*2)+j*3+k*2)%openings.length],mirror=rng()<.5;
          crop(u,y,0,bay,h,(i%4+mirror)*150,(i>>2)*150,mirror?-150:150,150,c,l,t);
          occupiedBay(u,y,0,u+bay,y+h,0,i,mirror,.27);
        }
      }
      const mid=damage?X:0,half=(w-(damage?cut:0))/2+.06;
      if(k>0)ledge(mid-half,mid+half,y-.105,.21,.19,earth);
    }
    roofKit(X,H,-d*.5,w-cut,d,style);
    tube([X-(w-cut)*.5+.14,ground,.19],[X-(w-cut)*.5+.14,H+.2,.19],.079,bronze,'far',5);
  });
}

// At this distance let a change of bay width, masonry and the shape of
// the roof distinguish the buildings. Two visible elevations per lot.
// Families add a storey when they can. The top floor often covers only
// some of the bays and leaves the rest as an open terrace.
const washes=[0xd9cba9,0xb3bcae,0xcfa587,0xc6c8c4,0xe4d6b4];
function terrace(x,z,a,w,d,n,style){
  lot(x,z,a,()=>{
    const storey=3.06+style*.093,h=n*storey,c=stone[style],l=-w/2,r=w/2;
    const j=style%3,bays=Math.round(w/(3.33+j*.45)),near=ox*ox+oz*oz<1800;
    const cut=n>3&&trait(1)<.68?1+Math.floor(trait(2)*(bays-1.4)):0,s=trait(3)<.5?-1:1;
    const wash=trait(4)<.55?washes[Math.floor(trait(5)*5)]:c;
    // The extent of the top floor along the front of the plot.
    const L=s<0?l+cut*w/bays:l,R=s>0?r-cut*w/bays:r,low=h-(cut?storey:0);
    function elevation(x,z,X,Z,width,side,from=0,to=1){
      const u=Math.round(width/(3.33+j*.45)),v=rand(0,1);
      const top=to>from?h:low;
      if(side&&j===2){
        quad('far',c,[x,ground,z],[X,ground,Z],[X,top,Z],[x,top,z],1.37,2.4,v,v,.39,.94);
        return;
      }
      for(let k=0;k<n;k+=3){
        const y=k*h/n,t=Math.min(h,y+3*h/n),dir=rng()>.5?1:-1;
        const col=rng()*4|0,row=rng()*4|0,rows=Math.min(3,n-k),base=k?y:ground;
        const dx=(X-x)/u,dz=(Z-z)/u,dy=(t-base)/rows,open=t===h&&cut?rows-1:rows;
        const l=k?.75:.28,g=((t===h?.98:.76)-l)/rows;
        function bay(a,b,f,e,c){
          if(b>a&&e>f)quad('city',c,[x+a*dx,base+f*dy,z+a*dz],[x+b*dx,base+f*dy,z+b*dz],
            [x+b*dx,base+e*dy,z+b*dz],[x+a*dx,base+e*dy,z+a*dz],
            dir*(b-a)*.25,(e-f)*.25,(col+dir*a)*.25,(row+f)*.25,l+f*g,l+e*g);
        }
        bay(0,u,0,open,k?wash:c);
        bay(Math.round(from*u),Math.round(to*u),open,rows,c);
        // Walk the same atlas crop, including its wrap and any reversal.
        for(let b=0;b<u;b++)for(let f=0;f<rows;f++){
          if(f>=open&&(b<from*u-.1||b>to*u-.9))continue;
          const i=((col+dir*b-(dir<0))&3)+4*(3-((row+f)&3));
          occupiedBay(x+b*dx,base+f*dy,z+b*dz,x+(b+1)*dx,base+(f+1)*dy,z+(b+1)*dz,i,dir<0,.19);
        }
      }
    }
    const f=(L-l)/w,g=(R-l)/w;
    elevation(l,0,r,0,w,false,f,g);
    if(right>r)elevation(r,0,r,-d,d,true,0,+(R===r));
    if(left<l)elevation(l,-d,l,0,d,true,0,+(L===l));
    if(back<-d)elevation(r,-d,l,-d,w,true,1-g,1-f);
    // A roof has a kerb at the back and sides and a weathered deck. Seen
    // from below only the outer faces are left.
    function roof(a,b,y,rise,c,n){
      const t=y+rise,e=.13;
      parapet(a-e,b+e,y-.16,e,rise+.16,c,n);
      if(right>b)quad('far',c,[b+e,y-.16,e],[b+e,y-.16,-d],[b+e,t,-d],[b+e,t,e],d*.2,.17,x,y,.7,1);
      if(left<a)quad('far',c,[a-e,y-.16,-d],[a-e,y-.16,e],[a-e,t,e],[a-e,t,-d],d*.2,.17,x,y,.7,1);
      if(y>17.2)return;
      quad('far',earth,[a,y+.04,0],[b,y+.04,0],[b,y+.04,-d],[a,y+.04,-d],(b-a)*.16,d*.16,x*.3,z*.3,.93,.74);
      quad('far',c,[a,y,-d+.2],[b,y,-d+.2],[b,t+.12,-d+.2],[a,t,-d+.2],(b-a)*.2,.17,x,y,.5,.88);
      if(!near)return;
      if(right>a)quad('far',c,[a+.2,y,0],[a+.2,y,-d],[a+.2,t,-d],[a+.2,t,0],d*.2,.17,z,y,.46,.8);
      if(left<b)quad('far',c,[b-.2,y,-d],[b-.2,y,0],[b-.2,t,0],[b-.2,t,-d],d*.2,.17,z,y,.46,.8);
    }
    const rim=style%2?earth:limestone;
    roof(L,R,h,.46+.31*trait(6),rim,near?4:3);
    if(cut){
      const a=s>0?R:l,b=s>0?r:L,p=s>0?R:L,mid=(a+b)/2;
      roof(a,b,low,.68,wash,2);
      // The end wall of the added floor, with a door onto the terrace.
      if(s>0?right>p:left<p){
        const e=s>0?0:-d,f=-d-e;
        quad('far',wash,[p,low,e],[p,low,f],[p,h,f],[p,h,e],d*.23,.71,x*.2,z*.2,.72,1);
        quad('far',soot,[p+s*.02,low,s>0?-1.1:-2.2],[p+s*.02,low,s>0?-2.2:-1.1],
          [p+s*.02,low+2.1,s>0?-2.2:-1.1],[p+s*.02,low+2.1,s>0?-1.1:-2.2],.3,.6);
      }
      // One end of the terrace is shaded, or stacked with the next columns.
      if(trait(8)<.42)starters(a+.4,b-.4,low,-.5,1,3,near);
      else if(near||trait(8)>.8){
        quad('far',style%2?green:0x9c7d58,[a+.3,low+2.02,-.5],[b-.3,low+2.02,-.5],[b-.3,low+2.6,-3.6],[a+.3,low+2.6,-3.6],1.1,.8,x,z,1,.8);
        for(const u of [a+.4,b-.4])tube([u,low,-.6],[u,low+2.05,-.6],near?.045:.07,iron,'far',3);
      }
      if(low<17&&trait(9)<.6)block(mid,low,-d*.7,1.5,1.18,1.2,trait(9)<.3?0x6b7970:0x9c9686);
    }else if(trait(7)<.7){
      // A stair house to one side, with its slab and a dark doorway.
      const u=(trait(8)-.5)*(w-4.6),v=-d*(.45+.2*trait(9)),p=2.9+trait(6);
      block(u,h,v,p,2.41,3.3,style%2?c:rock,.6,.94);
      block(u,h+2.41,v,p+.36,.2,3.66,earth,.9,1,true);
      if(near)panel('far',soot,u-.4,h+1.13,v+1.67,.92,1.9);
    }else starters(l+.4,r-.4,h,-.45,1,4,near);
    // Water stands on the highest part of the roof.
    const q=(trait(10)-.5)*(R-L-2.4)+(L+R)/2;
    if(near)cistern(q,h,-d*.36,.76);
    else if(style!==2)block(q,h+.5,-d*.4,1.2,1.31,1.2,style%2?iron:0x6b7970,.7,1);
    if(style===4&&n===4)aerial(-.3*w,(-.3*w<L||-.3*w>R?low:h)+.04,-d*.4,4.12);
    if((style===2||style===4)&&!cut) {
      const u=(j-1)*.22*w;
      for(let k=1;k<n;k++)block(u,k*h/n,-.01,w*.54,.21,1.45,limestone,.45,.87,true);
      block(u-w*.26,ground,.41,.37,h,1.1,earth,.4,.87);
    }
  });
}
// A bare concrete frame with daylight through it, floor plates retreating
// up the damaged end. The service core continues above the last slab.
function skeleton(x,z,a,w,d,n) {
  lot(x,z,a,()=>{
    const h=3.14,H=h*n;
    block(-w*.25,ground,-d*.59,w*.39,H+1.85,d*.68,rock,.28,.84);
    for(let k=0;k<=n;k++){
      const y=k*h,b=k>n-2?w*.31:k>n-3?w*.14:0;
      block(-b/2,y,-d*.5,w-b,.29,d,earth,.51,.89,true);
      if(k>0&&k<n)panel('far',soot,-w*.31,y+1.18,-d*.24,w*.17,1.86);
      if(k===n)break;
      if(k>=n-2)breach(-w*.5,y+.29,-.46,w*.45,rand(.76,1.93),earth);
    }
    for(const f of [-.46,-.16,.16,.46]){
      const height=f>.3?H-2*h:H;
      for(const u of [-.38,-d+.38])block(f*w,ground,u,.43,height+.35,.48,earth,.46,.91);
    }
    for(let i=0;i<6;i++){
      const u=rand(-w*.45,.153*w);
      tube([u,H,-.4],[u+rand(-.4,.4),H+rand(.39,1.72),-.4],.041,iron,'far',3);
    }
  });
}
const east=-pi/2,west=pi/2;
// North: the mosque courtyard opens to a stepped hillside.
apartment(-28,-20,.34,12,10,5,1,2);
apartment(14,-24,-.12,13,11,5,3,-3);
apartment(-.1,-34,.15,9.5,8,3,0);
terrace(-14,-36,.08,14,9,4,3);
terrace(10,-41,-.19,10,12,3,1);
terrace(-27,-44,.27,11,10,6,4);
skeleton(31,-38,-.38,14,11,8);
// West: a low radio shop beneath a bombed apartment block.
apartment(-23,-7,west+.02,12.7,10,5,4,-2);
apartment(-24.4,10,west-.07,10.3,10,3,1);
apartment(-23,23.5,west+.06,13,11,6,5,3);
terrace(-39,-10,west+.13,10,12,4,5);
skeleton(-43,4,west-.19,17,12,8);
terrace(-42,22,west+.02,13,9,5,4);
terrace(-50,-28,west+.31,16,10,5,2);
// East: leave a low opening into the valley between the two domes.
apartment(24,-14,east+.08,13.4,10,6,2,-3);
apartment(25,1,east-.18,11.6,8.8,2,2);
apartment(23.4,14,east-.04,9,8,4,0,1);
terrace(40,-10,east+.2,10,11,3,3);
terrace(39,7,east-.14,13,9,4,4);
terrace(48,-25,east+.42,15,11,7,0);
terrace(50,22,east-.25,11,12,5,2);
// South: leave a winding street beyond the barricade.
apartment(-12,33,pi+.08,13,11,4,2,-2);
apartment(13.3,36,pi-.14,14.6,13,5,1,3);
apartment(-23,33,pi-.15,8,10,2,3);
terrace(-10,49,pi+.18,14,11,5,0);
terrace(11,55,pi-.22,13,9,3,1);
terrace(28,37,pi+.31,11,9,3,3);
skeleton(38,40,pi+.51,13,9,7);
terrace(-29,47,pi-.23,14,10,5,2);
terrace(-43,35,pi-.84,11,12,4,0);

// Scattered stair-step development follows the edge of the basin.
for(const [a,n,w,r] of [
  [0,3,16,61],[.28,5,12,55],[.57,4,11,63],[.91,7,13,58],[1.2,4,11,68],
  [1.49,3,12,59],[1.76,5,12,64],[2,3,13,65],[2.3,7,12,65],[2.65,4,13,60],
  [2.94,3,11,70],[3.22,3,12,66],[3.64,6,13,64],[4.08,4,14,63],
  [4.48,4,10,66],[4.74,5,11,62],[4.99,6,13,59],[5.37,4,11,61],[5.89,7,14,62]
])terrace(-r*Math.sin(a),-r*Math.cos(a),a+rand(-.34,.34),w,9,n,pick([0,1,3,5]));
// Two offset ridgelines. The broken escarpment in front has long slopes
// of scree, the more distant range a finer, irregular silhouette. Spurs run
// down from the crests, and the shading is continuous across the strips.
for(let band=0;band<2;band++){
  const count=band?188:132;
  const ridge=Array.from({length:count},(_,i)=>{
    const a=tau*i/count;
    const bank=band?Math.sin(a*4+1.52)+.52*Math.sin(a*7-.7):Math.cos(a*5+.84)+.4*Math.sin(a*8);
    const h=(band?23:15)+bank*(band?4.25:5.25)+Math.sin(a*15)*1.25+rand(-1.2,1.2);
    const r=(band?91:76)+.4*rand(-1.74,1.74);
    const spur=Math.sin(a*(band?37:23)+2.1*Math.sin(a*3+band))+.45*Math.sin(a*(band?61:47));
    function pt(d,y){return [-Math.sin(a)*d,y,-Math.cos(a)*d]}
    const toe=pt(r-12-2.3*spur,ground),crest=pt(r,h);
    return band?[toe,crest]:[toe,pt(r-3.1-1.35*spur,h-rand(1.19,3.73)-.9),crest];
  });
  const less=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const slope=ridge.map((p,i)=>p.map((_,j)=>{
    const [a,b,c]=less(ridge[(i+1)%count][j],ridge[(i+count-1)%count][j]);
    const [d,e,f]=less(p[Math.min(j+1,p.length-1)],p[Math.max(0,j-1)]);
    const n=[e*c-f*b,f*a-d*c,d*b-e*a],l=Math.hypot(...n);
    return n.map(v=>v/l);
  }));
  for(let i=0;i<count;i++){
    const I=(i+1)%count,a=ridge[i],b=ridge[I];
    const t=tau*(i+.5)/count;
    const exposure=1-.54*Math.max(0,.7*Math.sin(t)+.65*Math.cos(t));
    for(let j=0;j<a.length-1;j++){
      quad('far',band?0xc3a287:0xb8957a,b[j],a[j],a[j+1],b[j+1],
        .59,j?.31:1.54,i*.59,j*1.54,exposure*(j?.94:.71),exposure*(j?.86:band?1:.94));
      // Replace the flat face normal with those of the four corners.
      const batch=batches.far[region('far',(b[j][0]+a[j+1][0])/2,0,(b[j][2]+a[j+1][2])/2)];
      [slope[I][j],slope[i][j],slope[i][j+1],slope[I][j+1]].forEach((n,k)=>
        batch.data.set(n,(batch.verts-4+k)*stride+6));
    }
  }
}
// A few settlements climbing out of the valley, grouped along the slopes.
for(const angle of [-.09,.26,1.32,2.77,3.54,4.42,4.72,5.07,5.6]){
  lot(-70*Math.sin(angle),-70*Math.cos(angle),angle,()=>{
    for(let j=0;j<5;j++){
      const x=j*3.57-7,z=rand(-4,1.7),w=rand(3.25,5.36),top=rand(15.3,22.9),c=pick(stone);
      // Three lived-in storeys above a retaining wall cut into the slope.
      const shade=y=>.36+.52*y/top;
      block(x,ground,z,w,top,4.72,c,.36,.88);
      crop(x-w*.49,top-8,z+2.39,w*.98,7.05,(j%3)*150,150,300,450,c,shade(top-8),shade(top)+.03);
      for(let b=0;b<2;b++)for(let f=0;f<2;f++){
        const X=x+(b-1)*.49*w,Y=top-5.65+f*2.35;
        occupiedBay(X,Y,z+2.39,X+w*.49,Y+2.35,z+2.39,j%3+b+4*(2-f),false,.23);
      }
      // An added room, a tank or an open roof.
      if(trait(j)<.44)block(x+(trait(j+5)-.5)*w*.5,top-.2,z-.6,w*.44,2.2,2.6,stone[(j*5+1)%6],.6,.93);
      else if(j%2)block(x+.31*w,top-.2,z,.94,1.12,1,bronze);
    }
  });
}
// The smoke sheets face the clinic. Offset successive puffs downwind.
for(const [x,z,y] of [[-25,-32,11],[32,-34,11],[24,43,9],[-41,16,11],[-23,16,4]]) {
  basis(x,z,Math.atan2(-x,-z),()=>{
    let dx=0;
    for(let j=0;j<12;j++) {
      dx+=rand(.18,1.27);
      const c=pick([0x423e38,0x655a4a,0x756c5f]),d=rand(-.7,.7);
      // Turn every puff, or the holes in the sheet line up as ripples.
      const a=j*2.4+x,p=[-1,1,1,-1].map((s,i)=>{
        const u=s*(2.5+j*.66),v=(i<2?-1:1)*(3+j*.5);
        return [dx+u*Math.cos(a)-v*Math.sin(a),y+j*2+u*Math.sin(a)+v*Math.cos(a),d];
      });
      quad('smoke',c,...p);
    }
  });
}

// The district waterworks at the bend of the road. A chamfered tank
// sits on an open reinforced-concrete trestle with a central riser.
lot(1.6,59,pi,()=>{
  const basin=0xb9b5a3;
  for(const s of [-1,1])for(const u of [-1,1])
    block(s*1.39,ground,u*1.38,.51,17.46,.52,earth,.51,1);
  for(const y of [5.3,11.1,16.9])block(0,y,0,3.59,.41,3.56,earth,1,1,true);
  block(0,ground,0,.93,17.5,1.03,bronze,.37,.92);
  lathe(0,17.22,0,12,[[0,1.84],[2.34,3.82,basin,.33,.93],[3.69,3.82,basin],
    [4.12,3.82,0x608080],[4.98,3.82,basin],[5.04,3.98,bronze],
    [5.32,3.98,limestone],[5.78,0,earth]]);
  block(1.17,22.73,0,1.51,1.24,1.41,earth);
  // Service light tucked under the trestle platform.
  lamp(1.39,16.69,1.72,1.43,1.42,14,0xffb45d,1.36);
  lamp(1.39,16.67,1.72,4.63,4.91,11,0xff9924,.106);
  lamp(1.39,15.05,1.67,.51,3.24,12,0xffa13c,.31);
  // Boundary wall and pump house keep the legs out of the road.
  block(-1,ground,3,8.1,2.21,.4,earth,.31,.88);
  block(-2.17,ground,5.64,4.8,3.24,4.91,limestone,.41,.92);
  block(-2.17,3.03,5.6,5.1,.27,5.46,earth,1,1,true);
  crop(-3.88,.12,8.14,3.4,2.59,346,43,31,59,green);
  awningLamp(-2.17,2.62,8.17,3.36,2.48,0xffb15b);
  block(-2.17,2.74,8.2,3.74,.22,.88,green,1,1,true);
  aerial(1.17,23.97,0,3.16);
});

// The braced jib of a tower crane beside the unfinished western high-rise.
lot(-46,-6,west+.1,()=>{
  const ochre=0xb47d3c,y=31;
  for(const [x,h] of [[0,y+4.92],[16.56,y+1.14]]){
    lamp(x,h,.18,1.47,1.47,14,0xff3216,1.29);
    lamp(x,h,.19,3.64,3.64,11,0xff2409,.065);
  }
  for(const s of [-1,1])block(s*.71,ground,0,.21,y+1,.57,ochre);
  for(let j=0;j<16;j++) {
    const u=j%2?1:-1;
    tube([u*.7,j*1.94,0],[-u*.7,(j+1)*1.94,0],.095,ochre,'far',3);
  }
  block(4.13,y,0,25.3,.34,1.16,ochre,1,1,true);
  block(-7.36,y-.93,0,2.14,1.96,1.46,0x7b7469,1,1,true);
  block(.9,y-.46,.58,1.7,1.65,1.84,ochre,1,1,true);
  block(1.07,y+.08,1.49,1.13,.82,.17,glass);
  for(const s of [-1,1]){
    tube([s*.89,y+.29,0],[0,y+4.86,0],.092,ochre,'far',3);
    tube([s<0?-7.51:13.53,y+.29,0],[0,y+4.86,0],.047,iron,'far',3);
  }
  block(4.13,y+.94,0,25.3,.1,.29,ochre);
  for(let j=0;j<21;j++){
    const x=j*1.18-8.1;
    tube([x,y+.29,0],[x+1.18,y+.98,0],.052,ochre,'far',3);
  }
});
// The third row of shops continues behind the blocked intersection.
lot(0,0,pi,()=>{
  for(const [x,z] of [[-4.44,-33.7],[5.18,-35.4],[-3.74,-48.43],[4.52,-51]]){
    block(x,ground,z,.29,9.72,.28,bronze);
    for(const y of [8.18,9.23])block(x,y,z,.2,.17,2.52,iron,1,1,true);
    block(x,7.19,z,.79,.82,.69,green,1,1,true);
  }
  for(let i=0;i<5;i++){
    const u=i*.49-1;
    wire(-4.44,9.28,-33.7+u,5.18,9.28,-35.4+u,rand(.78,1.93),.055);
    wire(-3.74,8.26,-48.43+u,4.52,8.26,-51+u,rand(.44,1.57),.094);
  }
  flat('road',0x907f69,0,-43,7.87,32,ground+.035,0,1,4);
  for(const s of [-1,1]){
    // Pools of shadow at the recessed lane fronts. Use the surrounding
    // ground material so these strips can be early depth tested.
    const a=s*3.91,b=s*6.49,f=s<0?-48:-33,g=s<0?-33:-48;
    quad('road',earth,[a,ground+.021,g],[a,ground+.021,f],[b,ground+.021,f],[b,ground+.021,g],
      2,.32,0,0,.97,.21);
    for(let j=0;j<10;j++)block(s*3.9,ground,-28.64-j*2.89,.29,.24,2.84,j%2?bronze:rock);
    // Tumbled beams and masonry washed out of the broken corners.
    const x=s*5.02,z=s<0?-32.49:-34.78;
    for(let j=0;j<5;j++){
      const u=x+rand(-1.32,1.32);
      chunk(u,.045,z+rand(-1.74,1.74),rand(1.61,3.9),.52,1.11,pick(cement),rand(-.74,.74),rand(-.37,.37));
    }
    for(let j=0;j<16;j++){
      const u=x+rand(-2.09,2.09),d=z+rand(-2.9,2.9);
      const r=rand(.13,.69);
      chunk(u,ground+r*.19,d,r,r*.52,r*.77,pick(cement),rand(0,pi),rand(-.51,.51));
    }
  }
});

// A shuttered utility yard and shared drop line beyond the north windows.
lot(2,-27,.13,()=>{
  block(0,ground,0,7.85,2.13,.39,rock,.35,.96);
  block(-2.16,ground,-1.97,4.12,3.11,4.39,earth,.34,.96);
  block(-2.16,2.91,-1.97,4.5,.21,4.75,green,1,1,true);
  crop(-3.77,.03,.24,3.24,2.49,346,43,31,59,0x8c8474,.51,.93);
  awningLamp(-2.16,2.73,.26,3.71,2.52,0xffa74b);
  for(const side of [-1,1]){
    block(side*4.13,ground,.22,.23,7.96,.29,bronze,.57,.92);
    block(side*4.13,7.39,.22,.21,.17,1.69,iron,1,1,true);
  }
  for(let j=0;j<3;j++)wire(-4.13,7.47,j*.49-.24,4.13,7.47,j*.49-.24,.73+.29*j);
});

// Low curtain wall on the eastern ridge, with a pair of battered bastions.
// The old fort is visible through the valley between the two closer blocks.
lot(71,-3.5,east+.21,()=>{
  const clay=0xc39e74;
  block(0,ground,0,16.7,22.68,5.6,clay,.68,.91);
  block(-2.18,ground,-3.6,6.65,26.13,7.8,clay,.62,.88);
  for(const side of [-1,1]){
    const x=side*8.15,h=side===1?23.56:24.67;
    lathe(x,0,2,8,[[ground,3.32],[h-.81,2.15,clay],[h-.44,2.45,earth],[h,2.45,clay]]);
    for(let k=-1;k<=1;k++)panel('far',soot,x+k*.89,h-1.61,4.23,.26,.92);
    if(side>0){
      lamp(x,h-1.61,4.27,.29,.83,15,0xffbb64,.65);
      lamp(x,h-1.61,4.28,2.6,2.9,11,0xffa844,.036);
    }
  }
  for(let k=-3;k<=3;k++)block(k*1.68,22.47,2.23,1.06,.79,1.13,earth);
  for(let k=0;k<4;k++)block(-4.83+k*1.72,25.85,-.2,1.36,1.04,1.14,earth);
});

// A pair of surviving shutter lights beneath the low shop awnings.
for(const s of [-1,1])basis(-s*18,14,s*pi/2,()=>{
  const x=s>0?-6.1:0,c=s>0?0xffa346:0xffce8a;
  awningLamp(x,3.14,.39,5.45,3.17,c);
  if(hasDeployment){
    const a=x-3.28,b=x+3.28,y=.006;
    lampQuad(11,c,.037,[a,y,5.22],[b,y,5.22],[b,y,-2.42],[a,y,-2.42]);
  }
});
