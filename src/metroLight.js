  // Bake both circuits into the vertices once. Fixtures are indexed in
  // four-metre bins. The player can query the same irradiance for the
  // weapon and the nearest key direction for the uniform.
  const points=Array.from({length:96},()=>[]);
  const col=x=>clamp(Math.floor((x+16)/4),0,7),row=z=>clamp(Math.floor((z+24)/4),0,11);
  const brassLight=0xffac5e,coldLight=0xc3f5ff,signal=0xff3010;
  let dark=false;
  const shine=paper(512,768);
  shine.fillStyle='#000';shine.fillRect(0,0,512,768);shine.translate(256,384);shine.scale(16,16);
  function lampAt(x,y,z,rgb,power,backup=.1,radius=6,long=.38,wide=.24){
    const [X,Y,Z]=pt(x,y,z),c=color(rgb);
    const l={x:X,y:Y,z:Z,r:c.r*power,g:c.g*power,b:c.b*power,s:1/(radius*radius),backup};
    for(let j=row(Z-radius);j<=row(Z+radius);j++)for(let i=col(X-radius);i<=col(X+radius);i++)points[i+j*8].push(l);
    // Virtual emitters in the polish. Keep the broad halo separate from
    // the sharp centre so the latter can break into streaks over grout.
    shine.save();shine.translate(X,Z);shine.rotate(-Math.atan2(si,co));shine.scale(wide,long);
    shine.globalAlpha=min(1,.65*power);shine.globalCompositeOperation='lighter';
    const g=shine.createRadialGradient(0,0,0,0,0,3.2),hex='#'+rgb.toString(16).padStart(6,'0');
    g.addColorStop(0,hex+'bc');g.addColorStop(.4,hex+'3b');g.addColorStop(1,hex+'00');
    shine.fillStyle=g;shine.fillRect(-3.2,-3.2,6.4,6.4);shine.fillStyle=hex;shine.fillRect(-.5,-.5,1,1);
    shine.restore();
  }
  function flare(x,y,z,r,g,b,size){floor.emitters.push(...pt(x,y,z),r,g,b,size)}
  const sample=new Float32Array(6);
  function radianceAt(x,y,z,nx,ny,nz,dir){
    const car=abs(x)<1.39&&z<7.15&&z>-12.2,main=abs(x)<8.3&&z>-13.35;
    const ambient=(main?.043:.031)*(.96+.44*ny)+.008;
    let r=ambient*.82,g=ambient,b=ambient*1.12,R=.007,G=.013,B=.023;
    let key=0;
    if(dir)dir.set(0,1,0,0);
    const list=points[col(x)+row(z)*8];
    for(let i=0;i<list.length;i++){
      const l=list[i],dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;
      if(d2*l.s>=1)continue;
      const inside=abs(l.x)<1.36&&l.z<7.15&&l.z>-12.2&&l.y<2.6;
      const through=l.y<.5&&abs(l.z)>8&&abs(z)<abs(l.z)?.047:inside!==car&&y<2.6?.38:main!==(abs(l.x)<8.3&&l.z> -13.35)?.1:1;
      const dot=dir?.75:.2+.8*max(0,(nx*dx+ny*dy+nz*dz)/sqrt(d2+.04));
      const reach=1-d2*l.s,v=through*dot*reach*reach/(1+d2*.62),f=v*l.backup;
      r+=l.r*v;g+=l.g*v;b+=l.b*v;
      R+=l.r*f;G+=l.g*f;B+=l.b*f;
      if(dir){
        const value=(l.r+l.g+l.b)*(dark?f:v);
        if(value>key){key=value;dir.set(dx,dy,dz,0).normalize()}
      }
    }
    // A low drone or camera can sample beneath the platform. Negative
    // irradiance would make the square root in the light meter invalid.
    const ao=.42+.58*clamp(y*1.9+abs(ny),0,1);
    sample[0]=r*ao;sample[1]=g*ao;sample[2]=b*ao;
    sample[3]=R*ao;sample[4]=G*ao;sample[5]=B*ao;
  }
  floor.incident=(x,y,z,tint,dir)=>{
    radianceAt(x,y,z,0,0,0,dir);
    const i=dark?3:0,r=sample[i],g=sample[i+1],b=sample[i+2],mean=.25*r+.65*g+.1*b;
    if(tint)tint.setRGB(.55+.45*r/mean,.55+.45*g/mean,.55+.45*b/mean);
    return clamp(.035+.83*sqrt(mean),dark?.067:.19,dark?.45:.91);
  };
  // Store the contact field at 4.2 cm per texel. Wide shadows gather
  // under furniture and machine plinths, tight ones touch the edges.
  function shadowMap(){
    const c=paper(768,1152);
    c.fillStyle='#fff';c.fillRect(0,0,768,1152);c.translate(384,576);c.scale(24,24);
    // Red holds occlusion. A dip in green records the water left by a leak.
    for(const [x,z] of leaks){
      c.save();c.translate(x,z);c.scale(1,1.28);
      const pool=c.createRadialGradient(0,0,.22,0,0,1.33);
      pool.addColorStop(0,'#f00');pool.addColorStop(.48,'#ff0000d2');pool.addColorStop(1,'#ff000000');
      c.fillStyle=pool;c.fillRect(-1.34,-1.34,2.68,2.68);c.restore();
    }
    for(const {x,z,y,h,w,d} of floor.walls){
      if(y>.08||h<.12)continue;
      const spread=min(.8,.24+.26*h);
      for(let k=12;k>=0;k--){
        const edge=.018+spread*(k/12)**1.8;
        c.fillStyle=k===0?'#0006':k<4?'#00000026':'#0000000f';
        c.beginPath();c.roundRect(x-w/2-edge,z-d/2-edge,w+2*edge,d+2*edge,edge);c.fill();
      }
    }
    return texture(c);
  }
