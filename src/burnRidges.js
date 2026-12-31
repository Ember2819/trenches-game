// The ground apron straddles the edge of the authored mud. Ripple lengths
// increase with distance, as does the spacing of the mesh rings.
const extent=(x,z)=>Math.max(Math.abs(x),Math.abs(z));
function elevation(x,z){
  const d=extent(x,z)-22;
  // Carry the crest past the last walkable point. The bank corners
  // round off well inside the old first ring.
  const shoulder=2.56*(1-clamp01((d+.6)/4.8));
  if(d<.5)return shoulder+.04*sin(2*x+z);

  const foothill=.75+.54*sin(.27*x+.11*z)+.38*sin(.42*z-.18*x)+.2*cos(.95*z+.75*x);
  const rise=2.31+1.63*sin(.096*z-.03*x)+1.12*sin(.18*x+.133*z)+.67*cos(.39*x-.13*z);
  return shoulder+.014+clamp01((d-.5)*.24)*foothill+clamp01((d-4)/36)*rise
    +clamp01(d-.58)*(.143*cos(2.21*x+.96*z)*sin(2.04*z-.26*x)+.108*cos(.79*x-1.6*z));
}
const soil=[.126,.105,.09],apron=floor.mudMaterial||wood;
const bands=[20.28,21.35,22,22.5,22.9,23.35,23.8,24.3,24.8,25.4,26,26.7,27.5,28.3,
  29.3,30.4,31.6,33,34.6,36.5,39,42,46,51,57,64,72,81,92,104,118];
for(let face=0;face<4;face++){
  const b=cell('Ash ridge '+face,apron),count=68;
  for(let k=0;k<bands.length;k++){
    const d=bands[k],first=b.data.length/11;
    for(let i=0;i<=count;i++){
      const spread=i&&i<count?sin(i*872.89-k*416.03)*.21:0;
      const t=((i+spread)*2/count-1)*d;
      const x=face===0?t:face===1?d:face===2?-t:-d;
      const z=face===0?-d:face===1?t:face===2?d:-t,y=elevation(x,z);
      const normal=P(elevation(x-.2,z)-elevation(x+.2,z),.4,elevation(x,z-.2)-elevation(x,z+.2)).normalize();
      const shade=k<3?1:rand(.55,1.22)*(.88+.19*sin(.87*x-.55*z));
      vertex(b,P(x,y,z),normal,x*.386+z*.155,z*.386-x*.155,soil,shade);
    }
    if(k)strip(b,first-count-1,first,count);
  }
}

// Stands break up around a scoured corridor under the damaged line.
// Windthrow is heaviest in the clearing. Taller, more intact pines gather
// on the opposite slopes, with a few survivors scattered among the stumps.
function stand(x,z){
  const grove=.45-.24*sin(.089*x)*sin(.084*z)+.24*cos(.47*x+.137*z)+.2*sin(.38*z-.15*x);
  const clear=z<-25?clamp01((Math.abs(x+13)-(2-z*.09))/9):1;
  return clamp01(grove+.29*sin(.048*x+.074*z))*(.08+.92*clear);
}
seed=478418609;
const bases=[];
for(let i=0;i<435;i++){
  const x=rand(-35,35),z=rand(-35,35),d=extent(x,z),density=stand(x,z);
  if(d<23||roll()>.47+.53*density||bases.some(([u,v])=>(x-u)**2+(z-v)**2<2.5))continue;
  bases.push([x,z]);
  const h=roll()<.22+density*.71?rand(11.6,24.7):rand(1.3,9);
  grow(x,elevation(x,z)-.035,z,rand(.122,.299),h,false);
}

// Root-bound lengths and torn-off crowns. Keep every endpoint outside play.
for(let j=0;j<118;j++){
  const a=rand(0,tau),x=rand(-34,34),z=rand(-34,34),d=extent(x,z);
  if(d<23.3)continue;
  const length=rand(2.2,8.5),u=x+cos(a)*length,v=z+sin(a)*length;
  if(Math.max(Math.min(x,u),Math.min(z,v),Math.min(-x,-u),Math.min(-z,-v))<23)continue;
  const r=rand(.085,.26),b=treesAt(x,z),c=roll()<.69?ash:coal;
  const p=P(x,elevation(x,z)+r*.62,z),q=P(u,elevation(u,v)+r*.64,v);
  if(roll()<.19){
    p.y-=r*1.21;
    q.y+=rand(.3,2.8);
  }
  rod(b,p,q,r,r*.45,c,.85,7);
  rod(b,p,step(p,a,-.055,0),r*.93,0,heart,.66,7);
  rod(b,q,step(q,a,.055,0),r*.46,0,heart,.66,7);
  for(let k=0;k<8;k++){
    const start=p.clone().lerp(q,roll()),len=rand(.16,.67);
    rod(b,start,step(start,a+rand(.61,1.91)*(k%2?-1:1),len,len*rand(-.65,1.6)),r*.19,0,c);
  }
}

// Rough scrub, broken offshoots and splinters around the perimeter. Darken
// the closest ground vertices at the tree roots, beyond the mud's AO atlas.
for(let face=0;face<4;face++){
  const {data}=cell('Ash ridge '+face,apron);
  for(let k=0;k<data.length;k+=11){
    const x=data[k],z=data[k+2];
    if(extent(x,z)>37)continue;
    for(const [u,v] of bases){
      const near=1-((x-u)**2+(z-v)**2)*.42;
      if(near>0){
        const s=1-.69*near*near;
        data[k+8]*=s;data[k+9]*=s;data[k+10]*=s;
      }
    }
  }
}
const skylineSeed=seed;
for(let i=0;i<675;i++){
  const x=rand(-32,32),z=rand(-32,32);
  if(extent(x,z)<22.72)continue;
  const b=treesAt(x,z),a=rand(0,tau),p=P(x,elevation(x,z)-.062,z);
  const scale=rand(.21,1.34),brush=roll()<.26;
  const n=brush?5:3;
  for(let j=0;j<n;j++){
    const angle=a+rand(-2.04,2.04),len=rand(.28,.97)*scale;
    const q=step(p,angle,len,brush?len*rand(.68,1.63):rand(.08,.25));
    const tone=j?coal:roll()<.23?heart:ash;
    if(brush){
      const knee=p.clone().lerp(q,.52);
      knee.y+=rand(.01,.23);
      rod(b,p,knee,.036,.014,coal);
      wisp(knee,q,.018,0,tone);
      wisp(knee,step(knee,angle+.92,len*.25,len*.29),.013,0,coal);
    }else rod(b,p,q,rand(.026,.077),0,tone,.88,3);
  }
}
seed=skylineSeed;

// A backlit strip represents one individual distant tree. Far-to-near
// ordering within each wedge keeps the crowns distinct as the fog builds.
const skyline=Array.from({length:8},()=>[]);
for(let i=0;i<2250;i++){
  const a=i*2.39996323,d=rand(35,105),x=cos(a)*d,z=sin(a)*d;
  const density=stand(x,z);
  if(extent(x,z)<34.2||roll()>.17+density*1.25)continue;
  const snapped=roll()<.58-.57*density;
  const h=snapped?rand(3.4,11):rand(11,22)+6*density;
  const tile=(snapped?9+3*roll():9*roll())|0;
  skyline[Math.floor((a%tau)*8/tau)].push({x,z,a,d,h,tile});
}
for(const [i,area] of skyline.entries()){
  const b=cell('Hazy pines '+i,haze),char=[.015,.016,.019];
  area.sort((a,b)=>b.d-a.d);
  for(const {x,z,a,d,h,tile} of area){
    const y=elevation(x,z)-.94,w=tile>=9?rand(1,1.67):rand(1.54,3.06);
    const normal=P(-x/d,0,-z/d),s=rand(.5,3.05),lean=rand(-.074,.074)*h;
    const base=b.data.length/11,flip=roll()<.5;
    for(const t of [0,1])for(const side of [0,1]){
      const j=(side?1:-1)*w+t*lean;
      const point=P(x-j*sin(a),y+t*(h+1),z+j*cos(a));
      const u=(tile%6+(flip?1-side:side))/6,v=(1-(tile/6|0)+t)/2;
      vertex(b,point,normal,u,v,char,s*(.63+.54*t));
    }
    strip(b,base,base+2,1);
  }
}

// A lone narrow lattice tower and the severed conductors crossing a gap in
// the forest. Place the arms high enough to read against the overcast.
{
  const b=cell('Broken line',steel),iron=[.039,.041,.041],x=-13,z=-35,y=elevation(x,z)-.46;
  const point=(u,h,v)=>P(x+u-.013*h,y+h,z+v);
  const beam=(p,q,r)=>rod(b,p,q,r,r,iron,1,4);
  const leg=(h,i,j)=>point(i*(.45+.094*Math.max(0,15.5-h)),h,j*(.4+.078*Math.max(0,15.5-h)));
  const levels=[0,3.65,6.75,9.32,11.48,13.19,14.44,15.66,16.62,17.69,18.76,19.83,20.9];
  for(const i of [-1,1])for(const j of [-1,1]){
    for(let k=1;k<levels.length;k++){
      const lo=levels[k-1],hi=levels[k],p=leg(lo,i,j),q=leg(hi,i,j);
      beam(p,q,.074);
      beam(p,leg(hi,-i,j),.033);
      beam(p,leg(hi,i,-j),.033);
      if(i===1)beam(q,leg(hi,-i,j),.045);
      if(j===1)beam(q,leg(hi,i,-j),.045);
    }
    beam(leg(20.9,i,j),point(0,22.95,0),.06);
  }
  for(const i of [-1,1])for(const h of [15.66,19.83]){
    const reach=i*(h<18?3.68:2.84),tip=point(reach,h,0);
    for(const j of [-1,1]){
      beam(leg(h,i,j),tip,.058);
      beam(leg(h+1.07,i,j),tip,.043);
      beam(leg(h,i,j),point(.6*reach,h+.53,0),.028);
    }
    const end=point(reach,h-.91,0);
    beam(tip,end,.068);
    for(let k=1;k<8;k++)beam(point(reach,h-k*.107,0),point(reach,h-k*.107-.048,0),.109);
    if(h>18&&i<0)continue;
    let prev=end;
    for(let k=1;k<=12;k++){
      const t=k/12;
      const q=point(reach+6*t,h-.91-(h>18?18.6*t*t+3*t:16.3*t*t),-t*(h>18?36:19));
      wisp(prev,q,.026,.026,iron);
      prev=q;
    }
  }
}
