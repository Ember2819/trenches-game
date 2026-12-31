// Shared shapes for the moulded and turned furniture. Every weapon after the
// Jackal builds its grips, pins, shells and paint wear from these four.
const {skin,pin,patina,shell}=(()=>{
  const phosphate=0x404647,iron=0x303436,graphite=0x272a2b,steelGrey=0x525655;
  // Skin a series of oval sections. Vary both the depth and the centre
  // of each station to form the palm swell and the scalloped fore-end.
  // The ridges share normals around the roll, with a break at each land.
  function skin(rows,upright=false){
    const m=batch(poly),n=20;
    const ring=Array.from({length:n},(_,i)=>{
      const a=i*2*PI/n;
      const curve=v=>Math.sign(v)*Math.abs(v)**(upright?.71:.63);
      return [curve(cos(a)),curve(sin(a))];
    });
    const point=([t,w,h,o],i)=>{
      const [u,v]=ring[(i+n)%n];
      return upright?new V(w*u,t-v*h*.24,o-h*v):new V(w*u,o+h*v,t);
    };
    for(let k=1;k<rows.length;k++){
      const a=rows[k-1],b=rows[k];
      for(let i=0;i<=n;i++){
        const j=m.p.length/3,run=point(b,i).sub(point(a,i));
        for(const row of [a,b]){
          const p=point(row,i);
          const tangent=point(row,i+1).sub(point(row,i-1));
          const dir=run.clone().cross(tangent).normalize();
          m.p.push(p.x,p.y,p.z);m.n.push(dir.x,dir.y,dir.z);
          color.setHex(row[4]);
          m.c.push(color.r,color.g,color.b);m.u.push(i/n,row[0]/131);
        }
        if(i)m.i.push(j-2,j-1,j,j,j-1,j+1);
      }
    }
  }

  // Radial witness cut in the head, a satin rim and a dark counterbore.
  function pin(x,y,z,r){
    const s=Math.sign(x);
    const section=[[1.27,0,iron],[1.27,r*.57,phosphate],[1.18,r*.7,steelGrey,.025],
      [.68,r*.79,dark],[.68,r*.9,ink],[.95,r*.94,steelGrey,.01],[.55,r,graphite],[-1,r]];
    if(s<0){
      section.reverse();
      for(const [i,row] of section.entries()){
        row[0]*=-1;
        if(i){section[i-1][2]=row[2];section[i-1][3]=row[3]}
      }
    }
    turned(section,{n:14,x,y,z,axis:'x'});
    box(dark,x+1.28*s,y,z,.21,r*.21,r*.97,0,z*.37);
  }
  // Small chips follow the paint edge. One wider scuff crosses the grain.
  function patina(x,y,z,w,h,seed,axis='x'){
    stamps.push({x,y,z,w,h,axis,rot:0,paint(ctx){
      const roll=sequence(seed);
      ctx.save();ctx.beginPath();ctx.rect(0,0,376,88);ctx.clip();
      for(let i=0;i<35;i++){
        const a=roll()*376,b=roll()<.44?2:86,l=roll()*9+4;
        ctx.fillStyle=roll()<.3?'#121412':'#b7b6a9';
        for(let j=0;j<11;j++){
          ctx.globalAlpha=roll()*.48;
          ctx.fillRect(a+l*roll(),b+(roll()-.5)*roll()*12,1+roll()*3,.64+roll()*1.9);
        }
        if(i%3)continue;
        ctx.globalAlpha=.14+roll()*.25;ctx.lineWidth=.53+roll();
        ctx.strokeStyle='#bdbeb0';ctx.beginPath();ctx.moveTo(a,b);
        ctx.lineTo(a+roll()*31-19,b+(44-b)*roll()**2);ctx.stroke();
      }
      ctx.restore();
    }});
  }

  // Folded star crimp and ribbed red hull. The rim, primer and brass cup
  // each have a separate light-catching shoulder. Both shells use this cut.
  function shell(x,y,z,axis='z'){
    const red=0xce2318;
    turned([[32.4,0,0xb6a47c],[32.4,2.5,0x693b1b],[32,2.9,0x573618],[32,3.37,0xe7b76a],
      [32.46,3.63,0xdeab53],[32.46,9.8,0xf2c675,.016],[32,11,0xcd8b37],
      [30.8,11,0xf2c571],[30.24,10.18,0x986022],[29.6,10.18,0xc78637],
      [29.2,10.24,0xd89d47],[18,10.24,0xf1ca7a],[17.7,9.98,0x682619],[17.57,9.8]],
      {x,y,z,n:24,axis});
    turned([[17.86,10,0x841c13],[16.47,10.06,red,0,.146],[-28.5,10.06,red,0,.146],
      [-30.1,9.92,0xf14627],[-30.8,9.53,0xf75132],[-30.94,8.87,0xab190d],[-30,8.28]],
      {x,y,z,axis,n:64,flutes:32,soot:.21,mat:poly});
    turned([[-30,8.38,red,0,.33],[-29.55,1.18,0x89150e,0,.78],[-29,0]],
      {x,y,z,axis,n:32,flutes:8,soot:.67,mat:poly});
  }
  return {skin,pin,patina,shell};
})();

// Handguns are looked at from a hand's breadth away. Their parts are cut with
// true radii: flats stay flat and every corner rolls the light over.
// A corner is [u,v,radius]. A negative radius marks a point on a curve.
function contour(points,least=0,fine=3){
  let twice=0;
  points.forEach(([x,y],i)=>{const [X,Y]=points[(i+1)%points.length];twice+=x*Y-X*y});
  const ring=twice<0?points.slice().reverse():points,n=ring.length,out=[];
  const unit=(x,y)=>{const l=Math.hypot(x,y)||1;return [x/l,y/l,l]};
  // How far along its edges each arc would like to start, then a fair share
  // of every edge that is asked for more than it has.
  const reach=ring.map(([x,y,want=0],i)=>{
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n],[dx,dy]=unit(x-a[0],y-a[1]),[ex,ey]=unit(b[0]-x,b[1]-y);
    const turn=Math.atan2(dx*ey-dy*ex,dx*ex+dy*ey);
    return want<0?0:Math.max(want,turn>0?least:0)*Math.tan(Math.abs(turn)/2);
  });
  const edge=ring.map(([x,y],i)=>{
    const j=(i+1)%n,l=Math.hypot(ring[j][0]-x,ring[j][1]-y);
    return Math.min(1,.998*l/Math.max(1e-9,reach[i]+reach[j]));
  });
  ring.forEach(([x,y,want=0],i)=>{
    const a=ring[(i+n-1)%n],b=ring[(i+1)%n];
    const [dx,dy]=unit(x-a[0],y-a[1]),[ex,ey]=unit(b[0]-x,b[1]-y);
    const turn=Math.atan2(dx*ey-dy*ex,dx*ex+dy*ey),side=Math.sign(turn)||1,half=Math.tan(Math.abs(turn)/2);
    if(want<0||half<.02){const [nx,ny]=unit(dy+ey,-dx-ex);out.push([x,y,nx,ny]);return}
    const r=reach[i]*Math.min(edge[i],edge[(i+n-1)%n])/half;
    if(r<.02){out.push([x,y,dy,-dx],[x,y,ey,-ex]);return}
    const cx=x-dx*r*half-side*dy*r,cy=y-dy*r*half+side*dx*r,steps=Math.max(1,Math.ceil(Math.abs(turn)/(PI/2)*fine));
    for(let j=0;j<=steps;j++){
      const t=turn*j/steps,nx=dy*cos(t)+dx*sin(t),ny=dy*sin(t)-dx*cos(t);
      out.push([cx+side*r*nx,cy+side*r*ny,nx,ny]);
    }
  });
  return out;
}
// Push an outline along an axis and round both ends over. Seen from the end
// the axis runs towards, u and v read right and up: x,y for z, the side
// elevation -z,y for x, and x,-z for y.
function billet(points,axis,from,to,c,{b=.5,b0=b,b1=b,mat=steel,fine=3,uv=null,warp=null,caps=true}={}){
  const m=batch(mat),ring=contour(points,Math.max(b0,b1),fine),n=ring.length,rows=[];
  const place=axis==='z'?(u,v,t)=>[u,v,t]:axis==='x'?(u,v,t)=>[t,v,-u]:(u,v,t)=>[u,t,-v];
  const steps=b=>b>1.4?4:b>.6?3:b>.02?2:0;
  const end=(at,b,s)=>{
    const k=steps(b),list=[];
    for(let j=0;j<=k;j++){const a=k?j/k*PI/2:0;list.push([at-s*b*(1-sin(a)),b*(1-cos(a)),cos(a),s*sin(a)])}
    return list;
  };
  rows.push(...end(from,b0,-1).reverse(),...end(to,b1,1));
  color.setHex(c);
  const put=(u,v,t,N)=>{
    let P=place(u,v,t);if(warp)P=warp(P);
    m.p.push(...P);m.n.push(...N);m.c.push(color.r,color.g,color.b);
    if(uv)m.u.push(...uv(P,N));
    else{
      const nx=Math.abs(N[0]),ny=Math.abs(N[1]),nz=Math.abs(N[2]);
      m.u.push((nz>nx&&nz>ny?P[0]:P[2])/131,(ny>nx&&ny>nz?P[0]:P[1])/131);
    }
    return m.p.length/3-1;
  };
  const ids=rows.map(([t,inset,flat,up])=>ring.map(([u,v,a,d])=>put(u-a*inset,v-d*inset,t,place(a*flat,d*flat,up))));
  for(let k=1;k<ids.length;k++)for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(Math.hypot(ring[i][0]-ring[j][0],ring[i][1]-ring[j][1])<1e-6)continue;
    const A=ids[k-1][i],B=ids[k-1][j],C=ids[k][j],D=ids[k][i];
    m.i.push(A,B,C,A,C,D);
  }
  if(!caps)return;
  for(const s of [-1,1]){
    const inset=s<0?b0:b1,t=s<0?from:to,flat=[];
    for(const [u,v,a,d] of ring){
      const p=[u-a*inset,v-d*inset],q=flat[flat.length-1];
      if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>.004)flat.push(p);
    }
    const first=flat[0],last=flat[flat.length-1];
    if(Math.hypot(first[0]-last[0],first[1]-last[1])<.004)flat.pop();
    const N=place(0,0,s),at=flat.map(([u,v])=>put(u,v,t,N));
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(flat.map(a=>new T.Vector2(...a)),[]))
      if(s>0)m.i.push(at[i],at[j],at[k]);else m.i.push(at[i],at[k],at[j]);
  }
}
// A strip of even thickness along a curve, such as a trigger guard.
function strip(points,h){
  const curve=new T.CatmullRomCurve3(points.map(([u,v])=>new V(u,v,0)),false,'centripetal');
  const n=points.length*4,out=[],back=[];
  for(let i=0;i<=n;i++){
    const p=curve.getPoint(i/n),t=curve.getTangent(i/n),r=i&&i<n?-1:0,k=typeof h==='function'?h(i/n):h;
    out.push([p.x-t.y*k,p.y+t.x*k,r]);back.unshift([p.x+t.y*k,p.y-t.x*k,r]);
  }
  return out.concat(back);
}
// Rows of [x,y,z,tint,gain,u,v]. The cross product of the two chords gives a
// smooth normal even where the shape bends in both directions.
function loft(rows,mat=steel,loop=false,flip=false){
  const m=batch(mat),n=rows[0].length-1;
  const along=new V(),across=new V();
  for(let k=0;k<rows.length;k++){
    const row=rows[k],prev=rows[k-1]||row,next=rows[k+1]||row;
    for(let i=0;i<=n;i++){
      const p=row[i],left=row[i-1]||(loop?row[n-1]:p),right=row[i+1]||(loop?row[1]:p);
      const a=prev[i],b=next[i],j=m.p.length/3;
      along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      across.set(right[0]-left[0],right[1]-left[1],right[2]-left[2]);
      normal.crossVectors(along,across).normalize();
      if(flip)normal.negate();
      color.setHex(p[3]).multiplyScalar(p[4]);
      m.p.push(p[0],p[1],p[2]);m.n.push(normal.x,normal.y,normal.z);
      m.c.push(color.r,color.g,color.b);m.u.push(p[5],p[6]);
      if(k&&i){
        const a=j-n-2,b=a+1,c=j-1;
        if(flip)m.i.push(a,b,c,b,j,c);else m.i.push(a,c,b,b,c,j);
      }
    }
  }
}
