// Each bank grows from a talus skirt through a nearly vertical cut to a
// broken lip. The crown has its own UVs, so the cut can carry strata right
// around a corner without stretching down from the sloping ground above.
function chip(x,y,z,r,light,high=1,fine=false,nx=0,nz=0){
  const b=batch(fine?'debris':'earth',x,z),n=fine?5:6;
  const yaw=rand(0,tau),c=cos(yaw),s=sin(yaw),d=rand(.43,.93);
  // On a cut, turn the stone into the face. Its ring is buried in the
  // earth and its crown sits just above the sample on the bank mesh.
  const side=nx||nz;
  function corner(u,v,h,l){
    return side?
      vertex(b,x+nz*u+nx*h,y+v,z-nx*u+nz*h,x+u,z+v,.18*l,.165*l,.151*l):
      vertex(b,x+c*u-s*v,y+h,z+c*v+s*u,x+u,z+v,.18*l,.165*l,.151*l);
  }
  const tip=corner(r*rand(-.24,.24),r*rand(-.24,.24),r*high*rand(.32,.76),light);
  for(let i=0;i<n;i++){
    const a=tau*i/n+(side?yaw:0),u=r*cos(a)*rand(.66,1.19),v=r*sin(a)*d*rand(.72,1.13);
    const l=light*rand(.41,.88);
    corner(u,v,r*high*(side?rand(-.56,-.07):rand(-.28,.23)),l);
    if(!fine)corner(.78*u,.78*v,-r*high*.89,.21*l);
  }
  // Close the underside at the crest against the bright sky.
  const bottom=fine&&y>.15&&!side?corner(0,0,-r*.96,.47*light):-1;
  for(let i=0;i<n;i++){
    const p=tip+1+(fine?1:2)*i,q=tip+1+(fine?1:2)*((i+1)%n);
    if(side)b.idx.push(tip,p,q);
    else b.idx.push(tip,q,p);
    if(bottom>=0)b.idx.push(bottom,p,q);
    if(!fine)quad(b,p,q,q+1,p+1);
  }
  if(y<.15)contact(x,z,r*1.72,r*1.69,.68);
}

// A local frame for crooked branches, stripped rails and split logs.
// Draw smaller sticks straight into the nearest debris cell.
function pole(a,b,r,R,shade=1,n=5,broken=false,fine=false){
  const g=batch(fine?'debris':'timber',a.x,a.z);
  const axis=b.clone().sub(a),len=axis.length();
  if(len<.0001)return;
  axis.divideScalar(len);
  const v=new T.Vector3(axis.z,0,-axis.x);
  if(v.lengthSq()<.0001)v.set(1,0,0);
  v.normalize();
  const w=new T.Vector3().crossVectors(axis,v);
  const u0=roll(),v0=roll(),m=broken?5:1;
  const start=g.pos.length/3;
  for(let j=0;j<=m;j++){
    const t=j/m,rad=lerp(r,R,t),p=a.clone().lerp(b,t);
    for(let i=0;i<n;i++){
      const angle=tau*i/n,wide=rad*rand(.89,1.11);
      const end=broken&&(j===0||j===m);
      const q=p.clone().addScaledVector(v,cos(angle)*wide).addScaledVector(w,sin(angle)*wide);
      if(end)q.addScaledVector(axis,rand(-.49,.49)*r);
      const k=shade*rand(.81,1.12)*(.62+.38*sat(.57+(q.y-p.y)/rad));
      const h=vertex(g,q.x,q.y,q.z,u0+i/n*.91,v0+t*len*.73,.135*k,.115*k,.097*k);
      if(j&&i)quad(g,h-n-1,h-n,h,h-1);
    }
    if(j){
      const i=start+j*n;
      quad(g,i-1,i-n,i,i+n-1);
    }
  }
  if(n>4)for(let j=0;j<=1;j++){
    const p=j?b:a,o=start+(j?m*n:0);
    const middle=vertex(g,p.x,p.y,p.z,.5,.5,.44*shade,.26*shade,.145*shade);
    for(let i=0;i<n;i++){
      const l=o+i,k=o+(i+1)%n;
      g.idx.push(middle,j?l:k,j?k:l);
    }
  }
}
const pt=(x,y,z)=>new T.Vector3(x,y,z);
function rootlet(x,y,z,nx,nz,r,drop){
  let p=pt(x,y,z),lean=rand(-.29,.29);
  for(let i=0;i<4;i++){
    const h=i===0?.16:rand(-.036,.088),k=lean*.28+rand(-.083,.083);
    const q=pt(p.x+h*nx-k*nz,p.y+drop*rand(.1,.36),p.z+h*nz+k*nx);
    pole(p,q,r,r*.69,rand(.68,1.52),4,false,true);
    if(i===1||i===2)pole(q,pt(q.x+rand(-.22,.22),q.y+drop*.32,q.z+rand(-.19,.19)),r*.72,.002,1.1,3,false,true);
    p=q;r*=.68;
  }
}

/*@@include(ashBanks.js)*/

/*@@include(ashSacks.js)*/

/*@@include(ashDeadfall.js)*/

// Rough-sawn boards run across the drainage trench. Two long stringers
// carry the slats above the mud. Keep the gaps narrow enough for boots.
function plank(x,y,z,w,d,h,a,tilt,light){
  const b=batch('timber',x,z),c=cos(a),s=sin(a),start=b.pos.length/3;
  const u0=roll(),v0=roll();
  for(let k=0;k<2;k++)for(let j=0;j<4;j++){
    const u=(j===0||j===3?-.5:.5)*w+rand(-.016,.016),v=(j<2?-.5:.5)*d;
    const l=light*(k?1:.23)*rand(.86,1.07);
    vertex(b,x+u*c+v*s,y+k*h+u*tilt,z-u*s+v*c,u0+v*1.52,v0+u*.21,.24*l,.185*l,.13*l);
  }
  for(let j=0;j<4;j++){
    const i=start+j,p=start+(j+1)%4;
    quad(b,i,i+4,p+4,p);
  }
  quad(b,start+4,start+7,start+6,start+5);
  quad(b,start,start+1,start+2,start+3);
}
for(const {x,z,w,d,c,s} of deck){
  below=[...tunnels,...crawls].some(([l,f,r,t])=>x>l&&x<r&&z>f&&z<t);
  const a=Math.atan2(s,c),count=Math.floor(d/.104);
  for(let i=0;i<count;i++){
    const v=(i+.5)*d*2/count-d,u=rand(-.074,.074);
    const X=x+u*c+v*s,Z=z-u*s+v*c;
    plank(X,rand(.021,.036),Z,2*w*rand(.92,1.03),2*d/count-rand(.008,.039),.062,a+rand(-.027,.027),rand(-.024,.024),rand(.46,1.34));
    contact(X,Z,w*1.33,w*1.33,.44);
  }
  for(const side of [-.58,.58]){
    const u=side*w;
    plank(x+u*c,.002,z-u*s,d*1.98,.128,.054,a+PI/2,0,.38);
  }
  below=false;
}

// Log roofs loaded with earth. Under the wide one, posts carry two beams
// just above head height. The short ones rest straight on the banks.
for(const [x,z] of props)pole(pt(x,-.07,z),pt(x+rand(-.07,.07),2.23,z),.167,.127,.93,9,true);
for(const [x,z,w,d,room] of roofs){
  if(room)for(const j of [-1,1])pole(pt(x-w/2,2.01,z+j*1.55),pt(x+w/2,2.02,z+j*1.55),.15,.14,.81,10,true);
  const across=room?w:d,reach=(room?d:w)/2+.55,n=Math.ceil(across/.257);
  for(let j=0;j<=n;j++){
    const u=(j/n-.5)*across,y=rand(2.194,2.24),e=rand(-.13,.15),lean=rand(-.038,.038);
    if(room)pole(pt(x+u,y,z-reach),pt(x+u+lean,y,z+reach+e),.144,.145,rand(.57,.92),8);
    else pole(pt(x-reach,y,z+u),pt(x+reach+e,y,z+u+lean),.144,.145,rand(.57,.92),8);
  }
  plank(x,2.31,z,w+.5,d-.1,.12,0,0,.27);
  for(let j=0;j<w*d*1.3;j++)chip(x+rand(-.46,.46)*w,2.4,z+rand(-.46,.46)*d,rand(.16,.45),rand(.41,.84));
}

// Pines that came down across the cuts. They lie on the banks, clear of a
// standing head, and black out a strip of the sky.
for(const [x,y,z,X,Y,Z,r] of [
  [-2.3,3.02,13.5,2.5,2.93,12.1,.17],[-3.4,2.86,8.2,-7.4,3.02,9.6,.15],[-9,2.95,5.3,-13.1,2.84,6.7,.18],
  [-14.6,2.92,-2.2,-10.6,2.85,-4.6,.16],[-4,2.94,-1.4,-7.3,2.8,-.4,.13],[3.9,2.9,6.2,.4,2.84,3.2,.15],
  [2.2,2.95,-12.6,-2.4,3.03,-13.4,.19],[7.1,2.9,-9.6,3.2,2.95,-8,.16],[9.2,2.88,-5.2,12.7,2.94,-7.1,.17],
  [14.6,2.9,2.4,10.4,2.86,4.3,.15],[3.9,2.85,2,7.2,2.95,1.2,.14],[-6.8,2.9,-5,-8.9,2.95,-8.4,.14]
])splitTrunk(pt(x,y,z),pt(X,Y,Z),r,r*.74,rand(.47,.78),.79,5);
for(const [x,z,X,Z,h] of [
  [1.58,17.3,1.58,18.4,2.2],[-11.8,-1.5,-11.8,1.2,2.1],[-6.2,1.2,-3.1,1.2,2],[-6.5,-10.3,-6.5,-8.1,2.1],
  [-1.58,-17.3,-1.58,-18.4,2.2],[11.8,1.5,11.8,-1.2,2.1],[6.2,-1.2,3.1,-1.2,2],[6.5,10.3,6.5,8.1,2.1],
  [-7.7,-6.9,-7.7,-4.8,2],[9.5,5.4,9.5,7.4,2]
]){
  const n=max(2,Math.round(Math.hypot(X-x,Z-z)/.85));
  for(let j=0;j<=n;j++){
    const u=lerp(x,X,j/n),v=lerp(z,Z,j/n);
    pole(pt(u,-.06,v),pt(u+rand(-.09,.09),h+rand(-.24,.22),v+rand(-.09,.09)),.094,.077,.96,7,true);
  }
  for(let j=0;j<10;j++){
    const y=.087+j*.187;
    pole(pt(x,y,z),pt(X,y+rand(-.061,.061),Z),.107,.101,rand(.53,1.2),8);
  }
}
finish();
yield;

// Sparse blowdown, small stones, twigs and charred needles. Aggregates are
// clustered rather than scattered at uniform density over the entire map.
const inCut=(x,z,gap=0)=>cuts.some(([l,f,r,t])=>max(l-x,x-r,f-z,z-t)<gap);
for(let i=0;i<940;i++){
  const x=rand(-15,15),z=rand(-19,19);
  if(!inCut(x,z,.3))continue;
  const w=rand(.28,1.13),angle=rand(0,tau);
  const n=rand(3,15),size=rand(.041,.153);
  for(let j=0;j<n;j++){
    const a=rand(0,tau),d=w*roll(),X=x+d*cos(a),Z=z+d*sin(a);
    const light=rand(.44,1.41);
    if(j<2){
      const len=rand(.13,.9),dir=angle+rand(-.67,.67);
      const q=pt(X+len*cos(dir),.022,Z+len*sin(dir));
      pole(pt(X,.016,Z),q,rand(.011,.046),.005,light*.59,3,false,true);
      if(roll()<.56)pole(q,pt(q.x+.13,rand(.06,.19),q.z+.13),.014,.003,.76,3,false,true);
    }else chip(X,.018,Z,size*rand(.19,.93),light,rand(.33,.91),true);
  }
}
// Blasted limbs lodged in the lip. Angled leaders intentionally cross
// the skyline in loose clusters rather than forming a continuous hedge.
for(let k=0;k<17;k++){
  const rim=rims[Math.floor(roll()*rims.length)],t=rand(.15,.85);
  const x=lerp(rim.x,rim.X,t)-rim.nx*rand(.3,.55),z=lerp(rim.z,rim.Z,t)-rim.nz*rand(.3,.55),y=2.72,a=Math.atan2(rim.nz,rim.nx)+rand(-1,1);
  // Bury the broken ends past the eroded portion of each particular lip.
  const stem=pt(x,y-.4,z),c=cos(a),s=sin(a);
  const elbow=pt(x+c*.41,y+.21,z+s*.47);
  pole(stem,elbow,.101,.06,.64,6);
  for(let j=0;j<6;j++){
    const yaw=a+rand(-1.08,1.08),len=rand(.32,.67);
    const fork=pt(elbow.x+len*cos(yaw),y+rand(.19,.71),elbow.z+len*sin(yaw));
    const crooked=elbow.clone().lerp(fork,.56);
    crooked.x+=.072*cos(j*7.6);crooked.y-=.09*sin(j*2.1);
    pole(elbow,crooked,.024,.014,.74,4);
    pole(crooked,fork,.014,.008,.76,4);
    for(let k=0;k<3;k++){
      const end=pt(fork.x+rand(-.25,.24),fork.y+rand(-.08,.36),fork.z+rand(-.26,.24));
      pole(fork,end,.009,.0014,.63,3);
    }
  }
}
// Pebbles and ash collect along the waterline, with occasional
// submerged fragments. The inner part of the washout stays almost still.
for(const p of hollows){
  for(let j=0;j<38*(p.w+p.d);j++){
    const theta=roll()*tau,k=rand(.84,1.22);
    const u=p.w*k*cos(theta),v=p.d*k*sin(theta);
    const x=p.x+u*p.c+v*p.s,z=p.z-u*p.s+v*p.c;
    chip(x,rand(-.012,.021),z,rand(.017,.1),rand(.29,1.19),rand(.36,.86),true);
  }
}
for(let i=0;i<700;i++){
  const cut=cuts[Math.floor(roll()*cuts.length)],x=rand(cut[0],cut[2]),z=rand(cut[1],cut[3]);
  chip(x,rand(-.005,.028),z,rand(.019,.101),rand(.39,1.28),rand(.33,.77),true);
}
finish(true);
