// The point of the cape recedes behind the ship. At the base of the
// escarpment thin strata break away into sloping fans and dark undercuts.
function shoreX(z){return 14+1.23*sin(z*.113)+.65*cos(z*.24)-78*(1-smoothStep(z,6,90))}
function sand(x,z){
  const across=shoreX(z)-x;
  const pad=(1-smoothStep(Math.abs(z-207),10,14))*(1-smoothStep(Math.abs(x-8),3.2,5.1));
  return mix(sea+.049*across+.065*sin(.57*z)*smoothStep(across,0,4),-3.815,pad);
}
const contact=paint(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'#191b1eef');g.addColorStop(.58,'#28252a99');g.addColorStop(1,'#33252200');
  c.fillStyle=g;c.fillRect(0,0,64,64);
},false);
materials.dust=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.76});
function shade(x,z,w,d){
  const p=(i,j)=>[x+i*w,sand(x+i*w,z+j*d)+.027,z+j*d];
  quad(p(-1,1),p(1,1),p(1,-1),p(-1,-1),0xffffff,'dust','glow');
}
function talus(x,y,z,w,h,d,col){
  shade(x-.27*w,z-.28*d,1.72*w,1.5*d);
  const shift=rand(-.31,.31)*w,turn=rnd()*tau;
  const belt=[],top=[];
  for(let i=0;i<6;i++){
    const a=turn+i*tau/6,q=rand(.68,1.2),dx=q*w*cos(a),dz=q*d*sin(a);
    belt.push([x+dx,y+h*rand(.08,.36),z+dz]);
    top.push([x+dx*.64+shift,y+h*rand(.67,1.01),z+dz*.68]);
  }
  const tip=[x+shift,y+h,z];
  for(let i=0;i<6;i++){
    const j=(i+1)%6,a=belt[i],b=belt[j];
    quad([b[0],y-h*.42,b[2]],[a[0],y-h*.42,a[2]],a,b,col,'rock','wall',w/3,h/4,0,0,[.17,.17,.65,.65]);
    quad(b,a,top[i],top[j],col,'rock','wall',w/3,h/3,0,0,[.42,.48,.95,.81]);
    quad(top[j],top[i],tip,tip,col,'rock','wall',w/3,d/3);
  }
}
/*@@include(coastPalm.js)*/
function shoreCamp(z,col){
  const x=2.6,y=sand(x,z);
  for(let i=-3;i<=3;i+=1.5)shade(x-.63,z+i-.77,3.2,1.92);
  shade(7.02,z+.91,2,.91);
  // Low shade cloth on pipework. The awning sags between mismatched poles.
  for(const s of sides)for(const k of sides){
    const X=x+2.1*s,Z=z+3.26*k;
    pipe([X,sand(X,Z)-.17,Z],[X,y+2.34-.31*s,Z],.049,steel,5,'solid','rock');
    if(s>0)pipe([X,y+2.02,Z],[X+1,sand(X+1,Z+k*1.41),Z+k*1.41],.014,cream,4);
  }
  for(let j=0;j<6;j++){
    const corner=(i,s)=>[x+s*2.21,y+2.33-s*.32-.45*sin(i*PI/6),z+(i-3)*1.11];
    const a=corner(j,1),b=corner(j,-1),c=corner(j+1,-1),d=corner(j+1,1);
    quad(a,b,c,d,col,'rock','solid');quad(d,c,b,a,col,'rock','solid');
  }
  for(let i=0;i<3;i++){
    const X=1.36,Z=z+(i-1)*1.72;
    box(X,sand(X,Z)+.27,Z,.91,.68,1.23,i===1?steel:0x716246,'steel');
    shade(X,Z,1,1.3);
  }
  for(let i=0;i<4;i++){
    const X=6+.72*i;
    drum(X,sand(X,z+1),z+1,i%2?navy:red);
  }
  const m=1.24,u=y+6.74;
  pipe([m,y,z+4],[m,u,z+4],.048,steel);
  for(const s of sides)pipe([m,u-.3,z+4],[m+3*s,y-.33,z+6],.013,steel,4);
  box(m,u,z+4,.18,.19,.18,0xff3a1a,'bulb','glow');
  for(const k of sides){
    box(m,u-.42,z+4+k*.39,.38,.3,.55,black);
    box(m+.21,u-.42,z+4+k*.39,.032,.24,.47,0xffe6b2,'bulb','glow');
  }
}
const camps=[323,273,246,174,136,95];
function coastLine(){
  const original=seed;
  // Use the section before and after a joint for the normal. Overhangs
  // shade the stone below in proportion to their projected depth.
  let previous,edge;
  function ridge(row){
    if(!edge){edge={points:row};return}
    const P=edge.points,back=previous?.points||P;
    edge.normal=[];edge.light=[];
    for(let i=0;i<P.length;i++){
      const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],u=back[i],v=row[i],p=P[i];
      const n=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new V(v[0]-u[0],v[1]-u[1],v[2]-u[2])).normalize();
      let shelter=0;
      for(let j=i+1;j<Math.min(i+6,P.length);j++)
        shelter=Math.max(shelter,(P[j][0]-p[0]-.21)/Math.max(.3,P[j][1]-p[1]+.39));
      const hollow=.5*(u[0]+v[0])-p[0];
      edge.normal.push(n);
      edge.light.push((.77+.14*sin(p[1]*.66+.034*p[2])+.09*cos(p[2]*.29))*
        (1-.57*clamp(shelter,0,1))*(1-.22*clamp(hollow,0,1))*(.31+.69*smoothStep(p[1]-sea,.5,4.8)));
    }
    if(previous){
      const Q=previous.points,L=previous.light,M=edge.light,N=previous.normal,O=edge.normal;
      for(let j=1;j<Q.length;j++){
        const i=j-1;
        quad(Q[i],Q[j],P[j],P[i],0xb49f8b,'rock','wall',1,1,0,0,[L[i],L[j],M[j],M[i]],[N[i],N[j],O[j],O[i]]);
      }
      const a=Q.at(-1),b=P.at(-1);
      quad(a,[a[0]-160,a[1],a[2]],[b[0]-160,b[1],b[2]],b,shale[0],'rock','cap',12,.2);
    }
    previous=edge;edge={points:row};
  }
  const layers=[-1.6,2.3,4.8,5.8,10.6,12,13,19,22,23,28,29,34,38];
  const shale=[0x948578,0x756c62,0x9f8d7b,0xac9a85,0xb2a08c,0x967d6a,0x836e5e,0xbba387];
  // Keep the two ends behind the horizon even at the limits of flight.
  for(let z=-220;z<=496;z+=2){
    if(z===-48)seed=original;
    const x=shoreX(z)-22+1.58*sin(.063*z)+1.19*sin(.34*z);
    const hill=1+.16*sin(z*.086)+.042*cos(z*.38);
    const next=layers.map((y,i)=>{
      const lift=.81*sin(z*.27+i*.51)+.93*cos(z*.17)+1.16*sin(.19*z+.1*y);
      return [x+rand(-.94,.88)-.21*y+1.59*sin(.44*y+.114*z)+1.025*cos(.17*y-.38*z),sea+y*hill+lift,z+rand(-.46,.46)];
    });
    // Subdivide the tallest ledges. Follow each stratum all the way
    // around the bend, so a shadow never ends at a mesh batch boundary.
    const row=[];
    for(let i=0;i<next.length;i++){
      const p=next[i];
      if(i){
        const q=next[i-1],fracture=rand(.25,.7),spread=rand(-.61,.82);
        if(layers[i]-layers[i-1]>3)row.push([
          mix(p[0],q[0],fracture)+spread,mix(p[1],q[1],fracture),mix(p[2],q[2],fracture)+spread*.43
        ]);
      }
      row.push(p);
    }
    ridge(row);
    if(z===496)ridge(row);
    for(let k=0;k<4;k++){
      const a=z+k*.5,b=a+.5;
      const corner=(v,d)=>[shoreX(v)-d,sand(shoreX(v)-d,v),v];
      const bands=[-3,0,1.5,6,12,18,24,29],value=[.23,.31,.54,1.09,1.07,.87,.34,.2];
      // The signal panels and wheels are on the flat centre of the
      // strip. Resolve the transitions at either side in the mesh too.
      if(a>=192&&a<222){
        for(let j=0;j<2;j++){
          const l=bands[j?5:2],r=bands[j?6:3];
          const k=j?5:2;
          bands.splice(k+1,0,l+(r-l)/3,l+(r-l)*2/3);
          const a=value[k],b=value[k+1];
          value.splice(k+1,0,mix(a,b,1/3),mix(a,b,2/3));
        }
      }
      for(let j=0;j+1<bands.length;j++){
        const f=bands[j],g=bands[j+1],l=value[j],r=value[j+1];
        quad(corner(a,f),corner(a,g),corner(b,g),corner(b,f),0xf6dfbe,'sand','road',(g-f)/6,.5/6,f/6,a/6,[l,r,r,l]);
      }
    }
    if(z<-48||z>444){if(z%40===0)finish(beach,false);continue}
    const limited=shore.flat().some(([X,Z])=>Math.abs(Z-z)<4.5&&X<3);
    const X=x+(limited?1:rand(.6,4.8));
    if(!limited&&rnd()<.57)talus(X,sand(X,z)-.6,z,rand(1,3.7),rand(1,5.1),rand(1.1,3.3),pick(shale));
    for(let k=0;k<5;k++){
      const X=shoreX(z)-rand(1,20),u=rand(.085,.52);
      if((z<189||z>225||X<.3)&&shore.flat().every(([x,v])=>Math.hypot(X-x,z-v)>1.25))talus(X,sand(X,z)-.03,z,u,u*.58,u*.76,pick(shale));
    }
    if(rnd()<.066&&!limited&&(z<182||z>231))palm(x+4.57,z,rand(5.2,8.1));
    if(z%40===0)finish(beach,false);
  }
  finish(beach,false);
  // Painted canvas signal panels at the cleared strip, pegged to the sand.
  for(const s of sides){
    flat(8+1.1*s,-3.792,207,.42,3.3,cream);
    for(const k of sides){
      const x=8+3.9*s,z=207+5*k,y=sand(x,z);
      box(x,y+.18,z,.16,.5,.16,red);
      box(x,y+.47,z,.145,.1,.145,0xffad53,'bulb','glow');
    }
  }
  flat(8,-3.792,207,2.44,.42,cream);
  // A windswept, improvised landing strip. Segmented canvas corners
  // frame the approach from either end of the beach.
  for(const s of sides){
    for(const t of sides){
      const x=8+3.01*s,z=207+4.26*t;
      flat(x-.47*s,-3.791,z,1.09,.17,cream);
      flat(x,-3.791,z-.54*t,.17,.927,cream);
      flat(x,-3.789,z,.25,.24,red);
      for(const u of [.59,.957])flat(x-u*s,-3.788,z,.117,.178,red);
      const X=8+3.9*s,Z=207+5*t,y=sand(X,Z);
      box(X,y+.324,Z,.176,.116,.176,cream);
      shade(X,Z,.43,.45);
    }
    for(let j=0;j<7;j++)shade(8+s*(1.66+.014*j),204.68+.77*j,.196,.82);
  }
  finish(beach,false);
  for(const z of camps){
    shoreCamp(z,pick([0xc09a6c,green,0xafa991]));palm(.6,z-4.9,6.21);finish(beach,false);
  }
  finish(beach,false);
}
coastLine();
/*@@include(coastProps.js)*/
// Keep the heaviest coastal scrub on the landward face. The view from
// the door and the highlighted clearing through the middle stay open.
for(let sector=76;sector<350;sector+=72){
  beach.add(scenery.vegetation(plant=>{
    for(let z=sector;z<sector+72;z+=rand(2.13,6.65)){
      const x=shoreX(z)-rand(15.8,18.9);
      if(shore.flat().some(([u,v])=>Math.hypot(u-x,v-z)<3))continue;
      if(rnd()<.34&&(z<186||z>228)){
        const h=rand(2.17,4.86);
        plant('tree',x,sand(x,z)-.24,z,h*1.31,h,rand(.83,1.51),1.49);
        shade(x-1.06,z,h*.78,h*.68);
      }
      const size=rand(.45,1.57);
      plant('brush',x+.6,sand(x,z)-.076,z,size*1.36,size,rand(.9,1.91),1.13);
      shade(x+.4,z,size*.97,size*.82);
      for(let i=0;i<6;i++){
        const X=x+rand(.18,2.05),Z=z+rand(-2.43,1.786),h=rand(.135,.516);
        plant(i<4?'grass':i===4?'tuft':'weed',X,sand(X,Z)-.022,Z,i===5?h*3:h*1.18,h,rand(0,3.14),1.29);
      }
    }
  }));
  finish(beach,false);
}

// Record the most seaward edge of each metre of rock at every flight
// height. A pilot high above the beach can pass the foot of a cliff.
// Keeping everything landward of the rim solid also seals its far side.
const rim=new Float32Array(420*40).fill(-93);
for(const m of beach.children)if(m.name==='wall rock'||m.name==='cap rock'){
  const p=m.geometry.attributes.position.array;
  for(let i=0;i<p.length;i+=12){
    const top=Math.min(39,Math.floor(Math.max(p[i+1],p[i+4],p[i+7],p[i+10])+5));
    const x=Math.max(p[i],p[i+3],p[i+6],p[i+9]);
    const lo=Math.max(0,Math.floor(Math.min(p[i+2],p[i+5],p[i+8],p[i+11]))+75);
    const hi=Math.min(419,Math.floor(Math.max(p[i+2],p[i+5],p[i+8],p[i+11]))+75);
    for(let z=lo;z<=hi;z++)for(let k=z*40;k<=z*40+top;k++)if(rim[k]<x)rim[k]=x;
  }
}
for(const {name,box:b} of deck.scenery.items)if(name==='outcrop'){
  const top=Math.min(39,Math.floor(b.max.y+5));
  for(let i=Math.floor(b.min.z)+75;i<=Math.min(419,b.max.z+75);i++)
    for(let k=i*40;k<=i*40+top;k++)rim[k]=Math.max(rim[k],b.max.x);
}
function cliffLimit(z,y){
  const k=Math.floor(y+5)+75*40;
  let edge=-86;
  // The rotor spans 16.2 m. The highest point on the tail is a little
  // over ten metres from the centre, so allow for a turn in either direction.
  for(let i=Math.floor(z-10.6);i<=z+10.6;i++){
    const reach=Math.max(0,Math.abs(i+.5-z)-.5);
    edge=Math.max(edge,rim[k+40*i]+Math.sqrt(Math.max(0,112.36-reach*reach)));
  }
  return edge;
}
