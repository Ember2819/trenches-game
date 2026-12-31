// Service pistol for the view model, in millimetres. The bore runs along -Z at
// x=0, y=0 and the rear of the slide sits at z=0. Contours were measured from
// photographs. Each side is a traced outline with a sculpted half thickness,
// meshed so its creases follow real edges. No imported geometry.
function makeSidearm() {
  const T=THREE,{PI,sin,cos,abs,max,min,sqrt,hypot,round}=Math;
  const clamp=x=>max(0,min(1,x)),mix=(a,b,p)=>a+(b-a)*p;
  const ease=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
  let seed=73471;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // Finishes: linear tint comes from the colour, gloss picks the substrate.
  // Below .25 is moulded polymer. Above it is coated, then bare, steel.
  const tan=0x7a6240,coyote=0x60492f,black=0x1e1d1c,park=0x3d3c39,dark=0x111213,
    bright=0x8d8c86,brass=0x9b763a,copper=0x855a3a;
  const POLY=.10,MATTE=.38,PVD=.52,STEEL=.62,BARE=.92;

  // ---------------------------------------------------------------- surfaces
  // R brushed steel, G moulded grain, B stipple height, A slow grime.
  // The game reconstructs surface derivatives from these channels.
  const N=512;
  function scan(quadrant,repeat=1){
    const c=document.createElement('canvas');c.width=c.height=N;
    const ctx=c.getContext('2d',{willReadFrequently:true}),s=gearAtlas.width/2;
    const w=N/repeat;
    for(let i=0;i<repeat*repeat;i++)
      ctx.drawImage(gearAtlas,(quadrant%2)*s+3,(quadrant>>1)*s+3,s-6,s-6,i%repeat*w,(i/repeat|0)*w,w,w);
    const d=ctx.getImageData(0,0,N,N).data,a=new Float32Array(N*N);
    for(let i=0;i<a.length;i++)a[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;
    return a;
  }
  function blur(a,r){
    const b=new Float32Array(N*N),k=1/(2*r+1);
    for(const [from,to,dx,dy] of [[a,b,1,N],[b,a,N,1]])for(let j=0;j<N;j++){
      let sum=0;const o=j*dy;
      for(let i=-r;i<=r;i++)sum+=from[o+((i+N)%N)*dx];
      for(let i=0;i<N;i++){
        to[o+i*dx]=sum*k;
        sum+=from[o+((i+r+1)%N)*dx]-from[o+((i-r+N)%N)*dx];
      }
    }
    return a;
  }
  // Remove blotches that would repeat, keep the scratches and pores.
  const level=(a,r,gain)=>{const b=blur(a.slice(),r);return a.map((v,i)=>clamp(.5+(v-b[i])*gain))};
  const metal=level(scan(0),24,3.4),pores=level(scan(1,2),9,3.6);
  // Short curled ridges that keep clear of one another, as etched in the mould.
  const stipple=(()=>{
    const c=document.createElement('canvas');c.width=c.height=N;
    const ctx=c.getContext('2d',{willReadFrequently:true}),used=new Uint8Array(128*128);
    ctx.lineCap='round';ctx.strokeStyle='#fff';
    for(let k=0;k<9000;k++){
      const x=rand()*N,y=rand()*N,path=[[x,y]];
      let a=rand()*2*PI,turn=(rand()-.5)*1.5;
      for(let i=0,n=1+rand()*5*(1-k/9000);i<n;i++){
        const [u,v]=path[i];path.push([u+cos(a)*7,v+sin(a)*7]);a+=turn;
        if(rand()<.3)turn=-turn;
      }
      const cell=(u,v)=>((v/4|0)+128)%128*128+((u/4|0)+128)%128;
      if(path.some(([u,v])=>used[cell(u,v)]))continue;
      for(const [u,v] of path)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
        if(i*i+j*j<5)used[cell(u+i*4,v+j*4)]=1;
      ctx.lineWidth=6+rand()*2;
      const wrap=q=>q<60?[0,N]:q>N-60?[0,-N]:[0];
      for(const ox of wrap(x))for(const oy of wrap(y)){
        ctx.beginPath();path.forEach(([u,v],i)=>i?ctx.lineTo(u+ox,v+oy):ctx.moveTo(u+ox,v+oy));ctx.stroke();
      }
    }
    const d=ctx.getImageData(0,0,N,N).data;
    return blur(blur(Float32Array.from({length:N*N},(_,i)=>d[i*4]/255),2),1);
  })();
  const grime=(()=>{
    const a=new Float32Array(N*N),g=new Float32Array(128*128);
    for(const [cells,power] of [[4,.5],[9,.3],[23,.2]]){
      const dots=Float32Array.from({length:cells*cells},rand);
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const u=x/128*cells,v=y/128*cells,i=u|0,j=v|0,m=(i+1)%cells,n=(j+1)%cells*cells,p=ease(0,1,u-i),q=ease(0,1,v-j);
        g[y*128+x]+=power*mix(mix(dots[j*cells+i],dots[j*cells+m],p),mix(dots[n+i],dots[n+m],p),q);
      }
    }
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)a[y*N+x]=g[(y>>2)*128+(x>>2)];
    return blur(a,3);
  })();
  function pack(texel){
    const data=new Uint8ClampedArray(N*N*4);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++)texel(data,(y*N+x)*4,y*N+x,y*N+(x+1)%N,((y+1)%N)*N+x);
    const t=new T.DataTexture(new Uint8Array(data.buffer),N,N);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
    return t;
  }
  const detail=pack((d,o,i)=>{d[o]=metal[i]*255;d[o+1]=pores[i]*255;d[o+2]=stipple[i]*255;d[o+3]=grime[i]*255});
  const material=new T.MeshPhongMaterial();
  material.userData.detail=detail;
  // ------------------------------------------------------------------ meshing
  const tint=new T.Color(),V=(x,y,z)=>new T.Vector3(x,y,z);
  function batch(){
    const p=[],n=[],c=[],k=[],u=[],f=[];
    const b={
      // One vertex. The coat is [gloss, stipple, wear, exposure].
      at(x,y,z,nx,ny,nz,color,gloss=PVD,grit=0,wear=0,open=1,s=z,t=y){
        p.push(x,y,z);n.push(nx,ny,nz);tint.set(color);c.push(tint.r,tint.g,tint.b);
        k.push(gloss,grit,wear,open);u.push(s,t);
        return p.length/3-1;
      },
      // Wind each triangle to agree with the normals it carries.
      tri(i,j,l){
        const e=(a,q)=>p[a*3+q]-p[i*3+q];
        const x=e(j,1)*e(l,2)-e(j,2)*e(l,1),y=e(j,2)*e(l,0)-e(j,0)*e(l,2),z=e(j,0)*e(l,1)-e(j,1)*e(l,0);
        if(x*x+y*y+z*z<1e-9)return;
        let d=0;for(const a of [i,j,l])d+=x*n[a*3]+y*n[a*3+1]+z*n[a*3+2];
        if(d<0)f.push(i,l,j);else f.push(i,j,l);
      },
      quad(i,j,l,m){b.tri(i,j,l);b.tri(i,l,m)},
      normal:i=>n.slice(i*3,i*3+3),
      copy(i,m){
        for(const [a,w] of [[p,3],[c,3],[k,4],[u,2]])for(let q=0;q<w;q++)a.push(a[i*w+q]);
        n.push(...m);return p.length/3-1;
      },
      face(i,j,l,side){
        const e=(a,q)=>p[a*3+q]-p[i*3+q];
        const x=e(j,1)*e(l,2)-e(j,2)*e(l,1),y=e(j,2)*e(l,0)-e(j,0)*e(l,2),z=e(j,0)*e(l,1)-e(j,1)*e(l,0);
        const d=hypot(x,y,z)*(x*side<0?-1:1);
        return abs(d)<1e-5?null:[x/d,y/d,z/d];
      },
      mesh(parent,mat=material){
        const g=new T.BufferGeometry();
        for(const [name,data,size] of [['position',p,3],['normal',n,3],['color',c,3],['coat',k,4],['uv',u,2]])
          g.setAttribute(name,new T.Float32BufferAttribute(data,size));
        g.setIndex(f);
        const m=new T.Mesh(g,mat);parent.add(m);return m;
      }
    };
    return b;
  }
  // Delaunay triangulation, inserting in serpentine order for short walks,
  // then constrained to the given edges.
  function weave(X,Y,creases){
    const n=X.length,order=[...Array(n).keys()];
    const key=i=>{const r=round(Y[i]/9);return r*4096+(r%2?-X[i]:X[i])};
    order.sort((a,b)=>key(a)-key(b));
    X=[...X,-1e5,1e5,0];Y=[...Y,-1e5,-1e5,1e5];
    const v=[n,n+1,n+2],near=[-1,-1,-1],bad=[0],free=[];
    const side=(a,b,p)=>(X[b]-X[a])*(Y[p]-Y[a])-(Y[b]-Y[a])*(X[p]-X[a]);
    const inside=(t,p)=>{
      const [a,b,c]=[v[t*3],v[t*3+1],v[t*3+2]];
      const ax=X[a]-X[p],ay=Y[a]-Y[p],bx=X[b]-X[p],by=Y[b]-Y[p],cx=X[c]-X[p],cy=Y[c]-Y[p];
      return (ax*ax+ay*ay)*(bx*cy-cx*by)-(bx*bx+by*by)*(ax*cy-cx*ay)+(cx*cx+cy*cy)*(ax*by-bx*ay)>0;
    };
    let last=0;
    for(const p of order){
      let t=last;
      walk:for(let guard=0;guard<4000;guard++){
        for(let i=0;i<3;i++)if(side(v[t*3+(i+1)%3],v[t*3+(i+2)%3],p)<0&&near[t*3+i]>=0){t=near[t*3+i];continue walk}
        break;
      }
      const hole=[t],rim=[];bad[t]=1;
      for(let h=0;h<hole.length;h++)for(let i=0;i<3;i++){
        const o=near[hole[h]*3+i];
        if(o>=0&&bad[o])continue;
        if(o>=0&&inside(o,p)){bad[o]=1;hole.push(o)}
      }
      for(const h of hole)for(let i=0;i<3;i++){
        const o=near[h*3+i];
        if(o<0||!bad[o])rim.push([v[h*3+(i+1)%3],v[h*3+(i+2)%3],o,h]);
      }
      free.push(...hole);
      const from=new Map(),to=new Map(),fresh=[];
      const slots=rim.map(()=>free.length?free.pop():bad.length+fresh.push(0)-1);
      for(let i=bad.length;i<bad.length+fresh.length;i++)v[i*3]=0;
      rim.forEach(([a,b,o,h],i)=>{
        const s=slots[i];from.set(a,s);to.set(b,s);
        if(o>=0)for(let j=0;j<3;j++)if(v[o*3+j]!==a&&v[o*3+j]!==b)rim[i][4]=o*3+j;
      });
      rim.forEach(([a,b,o,h,link],i)=>{
        const s=slots[i];v[s*3]=a;v[s*3+1]=b;v[s*3+2]=p;bad[s]=0;
        near[s*3]=from.get(b);near[s*3+1]=to.get(a);near[s*3+2]=o;
        if(o>=0)near[link]=s;
      });
      last=slots[0];
    }
    // Hold every crease. Edges crossing one are flipped until it is an edge too.
    const W=n+3,opp=new Map(),spoke=new Int32Array(W),spare=new Set(free);
    const lay=(a,b,c)=>{
      opp.set(a*W+b,c);opp.set(b*W+c,a);opp.set(c*W+a,b);spoke[a]=b;spoke[b]=c;spoke[c]=a;
    };
    for(let t=0;t<bad.length;t++)if(!spare.has(t))lay(v[t*3],v[t*3+1],v[t*3+2]);
    const held=new Set();
    for(const [a,b] of creases){
      if(a===b)continue;
      if(!opp.has(a*W+b)){
        // Turn about `a` to the wedge that faces `b`, then march across.
        let p=spoke[a],q=opp.get(a*W+p),spin=0;
        while(spin++<60&&q!==undefined&&!(side(a,p,b)>=0&&side(a,q,b)<0)){p=q;q=opp.get(a*W+p)}
        if(spin>=60||q===undefined)continue;
        const crossed=[];
        for(let guard=0;guard<400;guard++){
          crossed.push([p,q]);
          const o=opp.get(q*W+p);
          if(o===undefined||o===b)break;
          if(side(a,b,o)>0)q=o;else p=o;
        }
        for(let guard=0;crossed.length&&guard<900;guard++){
          const [c,d]=crossed.shift();
          if(held.has(min(c,d)*W+max(c,d)))continue;
          const e=opp.get(c*W+d),f=opp.get(d*W+c);
          if(e===undefined||f===undefined)continue;
          if(side(e,f,d)*side(e,f,c)>=0||side(c,d,e)*side(c,d,f)>=0){crossed.push([c,d]);continue}
          opp.delete(c*W+d);opp.delete(d*W+c);lay(f,d,e);lay(e,c,f);
          if(e!==a&&e!==b&&f!==a&&f!==b&&side(a,b,e)*side(a,b,f)<0)crossed.push([e,f]);
        }
      }
      if(opp.has(a*W+b))held.add(min(a,b)*W+max(a,b));
    }
    const out=[];
    for(const [k,c] of opp){const a=k/W|0,b=k%W;if(a<b&&a<c&&b<n&&c<n)out.push(a,b,c)}
    return out;
  }
  // Follow control points [z, y, edge radius, corner]. Runs between corners curve.
  function trace(pts,step,closed=true){
    const n=pts.length,out=[],unit=(a,b)=>{const l=hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l,l]};
    for(let i=0;i<(closed?n:n-1);i++){
      const a=pts[i],b=pts[(i+1)%n],e=unit(a,b),l=e[2];
      const bend=(p,q,r)=>{const u=unit(p,q),w=unit(q,r),s=u[2]+w[2];return [0,1].map(k=>(u[k]*w[2]+w[k]*u[2])/s*l)};
      let s=a[3]||!closed&&!i?null:bend(pts[(i+n-1)%n],a,b),d=b[3]||!closed&&i===n-2?null:bend(a,b,pts[(i+2)%n]);
      const line=!s&&!d,m=max(1,round(l/(line?step*2.6:step)));
      const chord=[b[0]-a[0],b[1]-a[1]];
      if(!s)s=d?chord.map((c,k)=>1.5*c-.5*d[k]):chord;
      if(!d)d=chord.map((c,k)=>1.5*c-.5*s[k]);
      for(let j=0;j<m;j++){
        const t=j/m,t2=t*t,t3=t2*t;
        const q=k=>(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*s[k]+(3*t2-2*t3)*b[k]+(t3-t2)*d[k];
        out.push([q(0),q(1),mix(a[2]??0,b[2]??0,t),j?0:a[3]|0]);
      }
    }
    if(!closed)out.push(pts[n-1]);
    return out;
  }
  // A straight-sided outline with its corners turned to radius q.
  function rounded(pts,q,edge=0){
    return pts.flatMap(([z,y,own],i)=>{
      const n=pts.length,a=pts[(i+n-1)%n],b=pts[(i+1)%n],r=own??q;
      const u=[a[0]-z,a[1]-y],w=[b[0]-z,b[1]-y],lu=hypot(...u),lw=hypot(...w);
      const half=Math.acos(max(-1,min(1,(u[0]*w[0]+u[1]*w[1])/lu/lw)))/2;
      const cut=min(r/Math.tan(half),lu*.48,lw*.48),m=max(1,round((PI-2*half)/.45));
      const A=[z+u[0]/lu*cut,y+u[1]/lu*cut],B=[z+w[0]/lw*cut,y+w[1]/lw*cut];
      return Array.from({length:m+1},(_,j)=>{
        const t=j/m,k=1-t;
        return [k*k*A[0]+2*k*t*z+t*t*B[0],k*k*A[1]+2*k*t*y+t*t*B[1],edge,1];
      });
    });
  }
  // Signed distance to a traced region, negative inside.
  function region(poly){
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const [x,y] of poly){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
    const n=poly.length,e=new Float64Array(n*5);
    poly.forEach(([x,y],i)=>{
      const q=poly[(i+1)%n],u=q[0]-x,v=q[1]-y;e.set([x,y,u,v,1/(u*u+v*v||1)],i*5);
    });
    return (x,y)=>{
      if(x<x0-2||x>x1+2||y<y0-2||y>y1+2)return 2;
      let best=1e9,odd=false;
      for(let i=0;i<n*5;i+=5){
        const X=x-e[i],Y=y-e[i+1],u=e[i+2],v=e[i+3];
        const t=max(0,min(1,(X*u+Y*v)*e[i+4])),dx=X-t*u,dy=Y-t*v,d=dx*dx+dy*dy;
        if(d<best)best=d;
        if(Y<0!==Y-v<0&&X<Y/v*u)odd=!odd;
      }
      return odd?-sqrt(best):sqrt(best);
    };
  }
  const along=(x,y,ax,ay,bx,by)=>{ // Distance to a segment.
    const ex=bx-ax,ey=by-ay,t=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey));
    return hypot(x-ax-t*ex,y-ay-t*ey);
  };
  // One flank. `half` gives thickness from the centreline, each loop an outline
  // with its own edge radius, `lines` the creases, `paint` the finish. The edge
  // wall runs to the centreline, or stops at `inner` where the part is hollow.
  // `sections` adds transverse samples where the wall curves across its width.
  function relief(b,{loops,side:s,half,lines=[],grid=6,step=1.7,inner=()=>0,paint,sections}){
    // Creases become polylines, a pair either side where the step has width.
    // They share a vertex wherever two of them cross.
    const strokes=[];
    for(const {p,w=0,closed=false,step:every=3.4,soft=false} of lines){
      const pts=closed?p:trace(p.map(q=>[q[0],q[1],0,q[2]??1]),every/2.6,false),m=pts.length;
      for(const k of w?[-w,w]:[0])strokes.push({closed,soft,pts:pts.map((a,i)=>{
        const q=pts[closed?(i+1)%m:min(m-1,i+1)],o=pts[closed?(i+m-1)%m:max(0,i-1)],l=hypot(q[0]-o[0],q[1]-o[1])||1;
        return [a[0]+(q[1]-o[1])/l*k,a[1]-(q[0]-o[0])/l*k];
      }),cross:[]});
    }
    const meet=(a,q,c,d)=>{
      const ux=q[0]-a[0],uy=q[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],det=ux*vy-uy*vx;
      if(abs(det)<1e-6)return null;
      const t=((c[0]-a[0])*vy-(c[1]-a[1])*vx)/det,r=((c[0]-a[0])*uy-(c[1]-a[1])*ux)/det;
      return t<=0||t>=1||r<=0||r>=1?null:[t,r,a[0]+t*ux,a[1]+t*uy];
    };
    strokes.forEach((A,i)=>strokes.slice(i+1).forEach(B=>{
      const na=A.pts.length-!A.closed,nb=B.pts.length-!B.closed;
      for(let j=0;j<na;j++)for(let k=0;k<nb;k++){
        const x=meet(A.pts[j],A.pts[(j+1)%A.pts.length],B.pts[k],B.pts[(k+1)%B.pts.length]);
        if(x){A.cross.push([j+x[0],[x[2],x[3]]]);B.cross.push([k+x[1],[x[2],x[3]]])}
      }
    }));
    const walls=[],edges=[];
    loops.forEach((loop,li)=>{
      let pts=trace(loop,step),area=0;
      pts.forEach((a,i)=>{const q=pts[(i+1)%pts.length];area+=a[0]*q[1]-q[0]*a[1]});
      if(area>0===li>0)pts=pts.reverse();
      pts=pts.flatMap((a,i)=>{
        const q=pts[(i+1)%pts.length],l=hypot(q[0]-a[0],q[1]-a[1]),hits=[];
        for(const {pts:c,closed} of strokes)for(let k=0;k<c.length-!closed;k++){
          const x=meet(a,q,c[k],c[(k+1)%c.length]);
          if(x&&x[0]*l>.1&&(1-x[0])*l>.1)hits.push([x[2],x[3],mix(a[2],q[2],x[0]),0,x[0]]);
        }
        hits.sort((u,v)=>u[4]-v[4]);
        return [a,...hits.filter((h,i)=>!i||(h[4]-hits[i-1][4])*l>.1)];
      });
      const n=pts.length,dir=pts.map((a,i)=>{const q=pts[(i+1)%n],l=hypot(q[0]-a[0],q[1]-a[1])||1;return [(q[1]-a[1])/l,(a[0]-q[0])/l]});
      const ring=pts.map((a,i)=>{
        const p=dir[(i+n-1)%n],q=dir[i],l=hypot(p[0]+q[0],p[1]+q[1])||1;
        return {z:a[0],y:a[1],r:a[2],nz:(p[0]+q[0])/l,ny:(p[1]+q[1])/l,miter:min(1.7,2/l),corner:p[0]*q[0]+p[1]*q[1]<.80};
      });
      walls.push([ring,dir]);
      ring.forEach((a,i)=>{const q=ring[(i+1)%n],u=q.z-a.z,v=q.y-a.y;edges.push(a.z,a.y,u,v,1/(u*u+v*v||1),a.r,q.r)});
    });
    const E=Float64Array.from(edges),hit={d:0,r:0,nz:0,ny:0};
    function nearest(z,y){
      let best=1e9,e=0,k=0;
      for(let i=0;i<E.length;i+=7){
        const dz=z-E[i],dy=y-E[i+1],t=max(0,min(1,(dz*E[i+2]+dy*E[i+3])*E[i+4]));
        const u=dz-t*E[i+2],v=dy-t*E[i+3],d=u*u+v*v;
        if(d<best){best=d;e=i;k=t}
      }
      const d=sqrt(best)||1e-6;
      hit.d=d;hit.r=mix(E[e+5],E[e+6],k);hit.nz=(E[e]+k*E[e+2]-z)/d;hit.ny=(E[e+1]+k*E[e+3]-y)/d;
      return hit;
    }
    function contains(z,y){
      let odd=false;
      for(let i=0;i<E.length;i+=7){
        const dy=y-E[i+1],v=E[i+3];
        if(dy<0!==dy-v<0&&z-E[i]<dy/v*E[i+2])odd=!odd;
      }
      return odd;
    }
    const X=[],Y=[],data=[],cells=new Map(),creases=[],sharp=new Set(),near=new Set();
    function put(z,y,gap,rim,find){
      const i=Math.floor(z),j=Math.floor(y),reach=Math.ceil(gap);
      if(!rim)for(let a=i-reach;a<=i+reach;a++)for(let c=j-reach;c<=j+reach;c++)
        for(const k of cells.get(a*4099+c)??[])if(hypot(X[k]-z,Y[k]-y)<gap)return k;
      if(find)return -1;
      const key=i*4099+j;if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(X.length);X.push(z+(rim?0:(rand()-.5)*.004));Y.push(y+(rim?0:(rand()-.5)*.004));data.push(rim);
      return X.length-1;
    }
    const link=(ids,closed)=>ids.forEach((a,i)=>{const q=ids[i+1]??(closed?ids[0]:-1);if(a>=0&&q>=0)creases.push([a,q])});
    for(const [ring] of walls)link(ring.map(a=>put(a.z,a.y,0,a)),true);
    for(const {pts,cross} of strokes)for(const [,q] of cross)
      if(contains(...q)&&nearest(...q).d>.12)put(...q,.12);
    for(const {pts,closed,soft,cross} of strokes){
      const all=[...pts.map((q,i)=>[i,q]),...cross].sort((a,b)=>a[0]-b[0]);
      link(all.map(([,q])=>{
        if(!contains(...q)||nearest(...q).d<=.12)return put(...q,.2,null,true);
        const i=put(...q,.16);if(!soft)sharp.add(i);near.add(i);return i;
      }),closed);
    }
    for(const [ring] of walls)for(const phi of [74,56,45,34,17,0])
      link(ring.map(a=>{
        if(!(a.r<1?[45,0]:a.r<4?[56,34,0]:[74,56,34,17,0]).includes(phi))return -1;
        const e=a.r*(1-sin(phi*PI/180)),d=e*(a.corner?a.miter:1),z=a.z-a.nz*d,y=a.y-a.ny*d;
        return contains(z,y)&&nearest(z,y).d>e*.88?put(z,y,min(.9,max(.1,d*.45))):-1;
      }),true);
    const zs=walls[0][0].map(a=>a.z),ys=walls[0][0].map(a=>a.y);
    for(let j=0,y=min(...ys);y<max(...ys);y+=grid*.866,j++)
      for(let z=min(...zs)+(j%2)*grid/2;z<max(...zs);z+=grid)
        if(contains(z,y)&&nearest(z,y).d>.6)put(z,y,grid*.62);
    const ids=X.map((z,i)=>{
      const y=Y[i],rim=data[i],e=.15,b0=half(z,y,s);
      const gz=(half(z+e,y,s)-half(z-e,y,s))/(2*e),gy=(half(z,y+e,s)-half(z,y-e,s))/(2*e);
      const h=rim?{d:0,r:rim.r,nz:rim.nz,ny:rim.ny}:nearest(z,y);
      const lift=h.r?clamp(1-h.d/h.r):0,flat=sqrt(1-lift*lift);
      if(lift>.03)sharp.delete(i);
      let crown=0;
      if(near.has(i))for(let k=0;k<6;k++)crown+=(b0-half(z+1.1*cos(k*PI/3),y+1.1*sin(k*PI/3),s))/6;
      const wear=clamp((crown-.05)*.8)*.45+(h.r<3?.62*2*lift*flat:h.r<8?.2*lift:0),open=1-.8*clamp((-crown-.03)*1.7);
      const x=b0-h.r*(1-flat),l=hypot(1,gz*flat,gy*flat);
      let nx=max(.02,flat)/l,ny=-gy*flat/l+lift*h.ny,nz=-gz*flat/l+lift*h.nz;
      const m=hypot(nx,ny,nz),turn=h.r*(Math.asin(lift)-lift);
      const [color,gloss,grit,shade=1,rub=0]=paint(z,y,h.d,s);
      return b.at(s*x,y,z,s*nx/m,ny/m,nz/m,color,gloss,grit,max(wear,rub)*shade,open*shade,z+h.nz*turn+s*19,y+h.ny*turn);
    });
    // A facet that leans away from the smooth normal keeps its own, so machined
    // edges stay sharp. Rounded borders and moulded swells remain smooth.
    const split=new Map(),facet=(i,m)=>{
      const v=ids[i],d=b.normal(v);
      if(!sharp.has(i)||d[0]*m[0]+d[1]*m[1]+d[2]*m[2]>.992)return v;
      const key=i+':'+m.map(q=>round(q*12));
      if(!split.has(key))split.set(key,b.copy(v,m));
      return split.get(key);
    };
    const tris=weave(X,Y,creases);
    for(let i=0;i<tris.length;i+=3){
      const [a,c,d]=[tris[i],tris[i+1],tris[i+2]];
      if(!contains((X[a]+X[c]+X[d])/3,(Y[a]+Y[c]+Y[d])/3))continue;
      const m=b.face(ids[a],ids[c],ids[d],s);
      if(m)b.tri(facet(a,m),facet(c,m),facet(d,m));
    }
    for(const [ring,dir] of walls)ring.forEach((a,i)=>{
      const q=ring[(i+1)%ring.length],n=dir[i];
      const cuts=sections?.(a,q)??[0,1];
      const row=[a,q].map(v=>{
        const x=half(v.z,v.y,s)-v.r,to=min(x,inner(v.z,v.y,n[0],n[1])),nz=v.corner?n[0]:v.nz,ny=v.corner?n[1]:v.ny;
        const [color,gloss,grit,shade=1]=paint(v.z,v.y,0,s),turn=v.r*(PI/2-1);
        // Straps keep the flank's unrolled texture. Flat walls get their own.
        const wrap=v.r>6;
        return cuts.map(t=>{
          const at=mix(x,to,t);
          return b.at(s*at,v.y,v.z,0,ny,nz,color,gloss,grit,t?0:.12,shade,
            wrap?v.z+nz*(turn+x-at)+s*19:abs(n[0])>.7?s*at+7:v.z,wrap?v.y+ny*(turn+x-at):abs(n[0])>.7?v.y:s*at+3);
        });
      });
      for(let j=1;j<cuts.length;j++)b.quad(row[0][j-1],row[1][j-1],row[1][j],row[0][j]);
    });
  }
  // A bevelled prism. The outline lies in the plane across `axis`:
  // x takes [z,y], z takes [x,y] and y takes [x,z].
  function prism(b,axis,outline,lo,hi,bevel,color,gloss=STEEL,open=1){
    let area=0;
    outline.forEach((a,i)=>{const q=outline[(i+1)%outline.length];area+=a[0]*q[1]-q[0]*a[1]});
    const pts=area<0?[...outline].reverse():outline,n=pts.length;
    const dir=pts.map((a,i)=>{const q=pts[(i+1)%n],l=hypot(q[0]-a[0],q[1]-a[1])||1;return [(q[1]-a[1])/l,(a[0]-q[0])/l]});
    const inset=pts.map((a,i)=>{
      const p=dir[(i+n-1)%n],q=dir[i],k=bevel/max(.35,1+p[0]*q[0]+p[1]*q[1]);
      return [a[0]-(p[0]+q[0])*k,a[1]-(p[1]+q[1])*k];
    });
    const place=axis==='x'?(u,v,w)=>[w,v,u]:axis==='z'?(u,v,w)=>[u,v,w]:(u,v,w)=>[u,w,v];
    const at=(q,w,m,mw,wear)=>{
      const [x,y,z]=place(q[0],q[1],w),[nx,ny,nz]=place(m[0],m[1],mw);
      return b.at(x,y,z,nx,ny,nz,color,gloss,0,wear,open,z+x*.7,y+x*.4);
    };
    const faces=T.ShapeUtils.triangulateShape(inset.map(q=>new T.Vector2(...q)),[]);
    for(const [w,k] of [[lo,-1],[hi,1]]){
      const cap=inset.map(q=>at(q,w,[0,0],k,.1));
      for(const [i,j,l] of faces)b.tri(cap[i],cap[j],cap[l]);
      pts.forEach((a,i)=>{
        const j=(i+1)%n,m=dir[i].map(d=>d*.707);
        if(bevel)b.quad(at(inset[i],w,m,k*.707,.8),at(inset[j],w,m,k*.707,.8),at(pts[j],w-k*bevel,m,k*.707,.8),at(a,w-k*bevel,m,k*.707,.8));
      });
    }
    pts.forEach((a,i)=>{
      const j=(i+1)%n,p=dir[(i+n-1)%n],q=dir[i],r=dir[j];
      const soft=(u,v)=>{if(u[0]*v[0]+u[1]*v[1]<.8)return q;const l=hypot(u[0]+v[0],u[1]+v[1]);return [(u[0]+v[0])/l,(u[1]+v[1])/l]};
      const m0=soft(p,q),m1=soft(q,r);
      b.quad(at(a,lo+bevel,m0,0,.1),at(pts[j],lo+bevel,m1,0,.1),at(pts[j],hi-bevel,m1,0,.1),at(a,hi-bevel,m0,0,.1));
    });
  }
  const plate=(b,x0,x1,y0,y1,z0,z1,bevel,color,gloss,open)=>
    prism(b,'z',[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],z0,z1,bevel,color,gloss,open);
  // Turned parts. The profile is [radius, z, colour, gloss, exposure], drawn
  // from the centre of the muzzle end outward and back, so it faces outward.
  function lathe(b,profile,n=24,cx=0,cy=0,place=(x,y,z)=>[x,y,z]){
    const o=place(0,0,0);
    for(let i=1;i<profile.length;i++){
      const [r0,z0,color,gloss,open=1]=profile[i-1],[r1,z1]=profile[i],l=hypot(r1-r0,z1-z0)||1;
      const rows=[[r0,z0],[r1,z1]].map(([r,z])=>Array.from({length:n+1},(_,j)=>{
        const a=j/n*2*PI,x=cos(a),y=sin(a),q=place(x*(z1-z0)/l,y*(z1-z0)/l,(r0-r1)/l);
        return b.at(...place(cx+x*r,cy+y*r,z),q[0]-o[0],q[1]-o[1],q[2]-o[2],color,gloss,0,.16,open,a*max(r0,r1,3),z);
      }));
      for(let j=0;j<n;j++)b.quad(rows[0][j],rows[0][j+1],rows[1][j+1],rows[1][j]);
    }
  }

  // ------------------------------------------------------------------- frame
  // Serrated front of the trigger guard, cut as real teeth in the outline.
  const teeth=Array.from({length:16},(_,i)=>[-106.3+1.75*i/15+(i%2)*.62,-40.8-i*.82,1.5,1]);
  const notch=z=>[[z,-34.2,.4,1],[z+.4,-31.3,.4,1],[z+4.8,-31.3,.4,1],[z+5.2,-34.2,.4,1]];
  const frameLoop=[
    [-163.7,-12.6,.5,1],[-163.6,-19.5,.5],[-162.7,-25.2,.5,1],[-161.6,-26,.5,1],[-161.55,-26.8,.5,1],[-161.5,-27.2,.5,1],[-161.4,-32.8,.5,1],[-160.2,-34.2,.5,1],
    ...notch(-157),...notch(-147.2),...notch(-137.4),
    [-113.4,-34.2,.9],[-109.8,-35.2,1.4],[-107.4,-37.6,1.6],...teeth,
    [-104.3,-55,1.9],[-105,-57.8,1.6],[-105.2,-59.8,1.1,1],[-104.3,-60.7,1.1,1],
    [-95,-61.3,2],[-85,-61.9,2.2],[-76,-62.3,2.3],[-70,-62,2.6],[-65,-61.1,3],[-60.5,-60.3,3.6],[-56.5,-60.6,4.4],
    [-53,-62,5.5],[-50,-64.5,7],[-47.9,-67.6,8.5],[-46.6,-71.2,9.5],[-45.3,-78,10],[-43.6,-88,10],[-41.6,-98,10],
    [-39.2,-108,9.5],[-37.3,-115.4,5],[-36.5,-118,1.4,1],[-34,-119.5,1.1],[-30,-120.4,1.1],[-25,-120.8,1.1],
    [-23.3,-120.2,1.1],[-22.3,-118.3,1.1],[-21.2,-116.8,1.1],[-19.8,-116.3,1.1,1],[-1.8,-116.3,1.1,1],[.1,-116.9,1.1],
    [1.2,-119,1.1],[2.4,-123.1,1.1],[3.6,-124.7,1.1],[5.5,-125,1.2],[10,-124.4,1.6],[13.1,-123.2,2.4],[14.4,-121.2,5],
    [14.7,-117,9],[14.5,-109.5,11],[14,-103.5,12],[12.7,-96,12],[10.5,-87.5,12],[7.8,-79.5,12],[4.7,-70.5,12],
    [1.6,-62.5,11.5],[-.6,-56.5,11],[-2.3,-51,10.5],[-2.8,-46.5,9.8],[-2.3,-42.5,9],[-.8,-39,7.6],[1.4,-36,6],
    [4.8,-33.4,4.6],[9,-31.6,3.4],[13.4,-30.3,2.6],[15.9,-29,2.4],[17.4,-26.9,2.2],[17.7,-25,2.2],[16.9,-24.2,2.6],
    [13.5,-23.4,3.4],[10,-21.6,4.1],[7,-19.4,4.1],[4.6,-16.6,3.2],[3,-13.6,1.6],[2.5,-12.6,.6,1]];
  const guardLoop=[[-94.5,-33.6,1.8],[-97.8,-34.6,1.9],[-100.2,-37,2],[-101.2,-40.4,2],[-101.1,-44.5,2],[-100.3,-49,2],
    [-98.7,-53,2],[-96.2,-55.8,2],[-93,-56.7,2],[-85,-57.2,2.1],[-76,-57.8,2.1],[-70,-57.4,2.2],[-65,-56.1,2.4],
    [-60,-53.9,2.6],[-56,-51,2.8],[-53.8,-47.6,2.9],[-53.2,-43.6,2.9],[-54,-39.8,2.8],[-56,-36.7,2.4],[-58.6,-34.7,2],[-62,-33.6,1.8]];
  const panel=trace([[-15.4,-55.1,0],[-25,-57.2,0],[-35,-59.7,0],[-40.2,-62.8,0],[-42.3,-67.5,0],[-42.2,-72,0],[-39.2,-90,0],[-34.2,-112.5,0],
    [-32.8,-116,0],[-30.6,-117,0],[-27.4,-116.9,0],[-25.8,-115.1,0],[-23.8,-113.1,0],[-21,-112.4,0],[-1.2,-112.4,0],[1.3,-111.4,0],
    [2,-109,0],[-.4,-95,0],[-5.7,-75,0],[-11.8,-57.4,0],[-13.1,-55.5,0]],2.6);
  const spine=trace([[-1.5,-50.2,0,1],[-5.9,-53.4,0],[-7.1,-57,0],[-4.6,-66,0],[-.2,-80,0],[3.9,-95,0],[6.4,-108,0],[8,-116.4,0],
    [9.6,-118,0],[13,-117.9,0],[16.4,-116.5,0,1],[17,-104,0,1],[9,-76,0,1],[1.5,-55,0,1]],3);
  const strap=trace([[-49.6,-72.4,0,1],[-44.2,-72.6,0],[-42.8,-78,0],[-38.9,-98,0],[-35.4,-114.6,0],[-36.4,-117.2,0],[-39,-117.6,0,1],[-47,-90,0,1]],3);
  const inPanel=region(panel),inSpine=region(spine),inStrap=region(strap);
  const fence=[[-50.3,-11,0,1],[-47,-20.9,0,1],[-31.8,-20.9,0,1],[-28.4,-11,0,1]];
  const pocket=[[-46.6,-11,0,1],[-44.8,-18.3,0,1],[-34.2,-18.3,0,1],[-32.6,-11,0,1]];
  const window_=[[-55,-22.3,0,1],[-55.6,-18.2,0,1],[-37,-18.2,0,1],[-36.4,-22.3,0,1]];
  const tablet=[[-73,-21.6,0,1],[-73,-17.8,0,1],[-56.4,-17.8,0,1],[-56.4,-21.6,0,1]];
  const fenceR=[[-34.6,-11,0,1],[-34.6,-20.9,0,1],[-31.8,-20.9,0,1],[-28.4,-11,0,1]];
  const pocketR=[[-46.6,-11,0,1],[-46.2,-17.4,0,1],[-33,-17.4,0,1],[-32.2,-11,0,1]];
  const inFence=region(fence),inPocket=region(pocket),inFenceR=region(fenceR),inPocketR=region(pocketR),inWindow=region(window_),inTablet=region(tablet);
  // Outlines of the controls. They also cast a soft contact shadow.
  const paddle=rounded([[-102,-14,1.5],[-74.2,-14,1.6],[-72.2,-21.6,1.6],[-85.6,-21.7,3],[-89.5,-26.6,3.4],[-95.2,-26.7,3.6]],1.5,.6);
  const safety=[[-28.1,-12.6,.8],[-27.3,-10.6,.8],[-25,-9.9,.7],[-17,-11.2,.6],[-9.4,-14.5,.6],[-8.5,-16.4,.6],[-11.7,-23,.7],
    [-13.5,-24.3,.8],[-15.6,-24.1,.9],[-17.4,-22.4,.9],[-19.9,-18.8,.9],[-23.2,-16.1,.9],[-27.3,-14.4,.9]];
  const wedge=rounded([[-46.7,-49.3],[-42.9,-61.7],[-54.6,-56.5]],2.1,.6);
  const disc=Array.from({length:20},(_,i)=>[-91+4.9*cos(i*PI/10),-21.2+4.9*sin(i*PI/10)]);
  const casts=s=>[trace(safety,1.6),wedge,s<0?paddle:disc],shadows=[-1,1].map(s=>casts(s).map(region));
  const contact=(z,y,s)=>{let d=2;for(const f of shadows[(s+1)/2])d=min(d,f(z,y));return mix(.34,1,ease(-.1,1.7,d))};
  function frameHalf(z,y,s){
    // Slab sides swell into the palm. The guard narrows to a finger's width.
    let x=mix(13.1+ease(-80,-42,z),14.5+1.5*Math.exp(-(((y+84)/23)**2))+.5*ease(-106,-119,y),ease(-42,-62,y));
    x-=1.5*ease(-26,-47,z)*ease(-58,-74,y);
    x=mix(x,5.9,ease(-49,-61,z)*ease(-33,-42,y));
    // Rail deck, side groove and the two raking shoulders behind them.
    const e1=-.835*(z+104.5)-.551*(y+22),e2=-.738*(z+114.5)-.674*(y+25.2);
    if(e1>0&&y<-21.8&&y>-42){
      const deck=2.3*min(clamp(e1/2.7),clamp((-21.8-y)/3.3));
      const slot=2.1*clamp(e2/1.7)*clamp((-25.3-y)/.55)*(1-clamp((-28.4-y)/2.8));
      x-=(deck+slot+1.4*clamp((-32-y)/2.2))*(1-ease(-35,-41,y));
    }
    x-=.8*clamp((-160-z)/3.4)*clamp((y+34)/6);
    // Trigger finger scoop, its lower lip rising toward the web of the hand.
    const lip=-45.6+(z+16)*.155;
    x-=1.55*ease(-13,-36,z)*ease(-33,-39,y)*ease(0,3.4,y-lip)*(1-ease(-60,-66,z));
    // The tang thins and rolls outward over the web.
    if(z>-10&&y>-46)x-=5.6*ease(-8,18,z)*ease(-46,-33,y);
    x+=.75*clamp(-(s<0?inFence:inFenceR)(z,y)/.9);
    x-=(s<0?2.3:1.8)*clamp(-(s<0?inPocket:inPocketR)(z,y)/.5);
    const grip=min(inPanel(z,y),y<-49?min(inSpine(z,y),inStrap(z,y)):3);
    x-=.42*clamp((.12-grip)/.42);
    if(s<0)x+=.45*ease(6.7,6.1,hypot(z+92,y+21));
    else x-=1.5*clamp((.2-inWindow(z,y))/.4)+.42*clamp((.2-inTablet(z,y))/.4);
    return x;
  }
  const tunnel=y=>y>-20?9.9:9.9*sqrt(max(0,1-((-20-y)/7.2)**2));
  const wellHalf=z=>z<-30?11.7*sqrt(max(0,1-((-30-z)/4.6)**2)):z>.2?11.7*sqrt(max(0,1-((z-.2)/2.7)**2)):11.7;
  const root=new T.Group(),slide=new T.Group(),mag=new T.Group(),trigger=new T.Group(),barrel=new T.Group();
  root.name='sidearm';slide.name='slide';mag.name='magazine';trigger.name='trigger';barrel.name='barrel';
  root.add(slide,mag,trigger,barrel);
  const body=batch();
  // Roll the tang across the web of the hand. The centreline keeps its
  // traced profile, with a seat cut into the top for the steel chassis.
  function tang(x,y,z){
    const sweep=ease(-9,6,z)*ease(-44,-28,y),tip=ease(5,18,z);
    const seat=ease(7,4.7,abs(x))*ease(-20.5,-16.3,y)*ease(-2,2,z);
    const crown=sweep*x*x;
    return V(x*(1-.18*sweep),y-.032*crown*ease(-33,-24,y)*ease(-13,-22,y),
      z-(.023+.052*tip)*crown-1.72*seat);
  }
  const shell={...body,at(x,y,z,nx,ny,nz,color,gloss,grit,wear,open,u,v){
    if(z>-9&&y>-44){
      // The tight return at the tip is tangent to the crown and underside.
      const tip=ease(14.5,17.4,z),angle=Math.atan2(y+26.5,z-15.3),r=hypot(ny,nz);
      ny=mix(ny,r*sin(angle),tip);nz=mix(nz,r*cos(angle),tip);
      // Transform normals by the local inverse transpose to preserve the
      // lip under the slide and let highlights roll over the rounded end.
      const p=tang(x,y,z),e=.01;
      const a=tang(x+e,y,z).sub(p),b=tang(x,y+e,z).sub(p),c=tang(x,y,z+e).sub(p);
      const n=V(nx,ny,nz).applyMatrix3(new T.Matrix3().set(
        a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z).invert().transpose()).normalize();
      const back=ease(-9,3,z)*ease(-44,-32,y);
      const high=back*ease(-19,-24,y)*ease(-33,-27,y);
      const seat=back*ease(-21.7,-17,y)*ease(8,5,abs(x));
      open*=1-.88*seat-.46*back*ease(-27,-34,y);
      open*=1-.27*back*ease(-15,-13,y);
      wear=max(wear,high*(.51+.34*ease(0,5,abs(x))));
      if(!nx){
        // Unroll the grain over the nose and follow the parting line.
        u=x*.72+7;v=.72*(y+(17.7-z)*(2*ease(-30,-24,y)-1));
        const seam=high*ease(.53,0,abs(x));
        p.y+=seam*ny*.09;p.z+=seam*nz*.09;
        wear=max(wear,.6*seam);open*=1-.39*seam;
      }
      return body.at(p.x,p.y,p.z,n.x,n.y,n.z,color,gloss,grit,wear,open,u,v);
    }
    return body.at(x,y,z,nx,ny,nz,color,gloss,grit,wear,open,u,v);
  }};
  for(const s of [-1,1])relief(shell,{
    sections:(a,q)=>max(a.z,q.z)>-9&&max(a.y,q.y)>-44?[0,.16,.32,.5,.72,.94,1]:null,
    loops:[frameLoop,guardLoop],side:s,half:frameHalf,grid:5.4,step:1.8,
    // The slide and trigger guard shade the frame around them.
    paint:(z,y,d,s)=>[tan,POLY,clamp((.18-min(inPanel(z,y),y<-49?min(inSpine(z,y),inStrap(z,y)):3))/.36),
      contact(z,y,s)*mix(.40,1,ease(-12.6,-14.6,y))*(z>-103&&z<-53&&y<-33&&y>-37?.7:1)],
    inner:(z,y,nz,ny)=>{
      if(ny>.9&&y>-13)return z<-13?9.9:0;
      if(nz<-.5&&z<-161)return tunnel(y);
      return y<-115&&ny<.2&&z<2.95?wellHalf(z):0;
    },
    lines:[
      ...casts(s).flatMap(p=>[{p,closed:true,soft:true},{p,w:1.6,closed:true,soft:true}]),{p:[[-163,-14.6],[1.6,-14.6]],soft:true,step:7},
      {p:panel,w:.24,closed:true},{p:spine.slice(0,-10),w:.24},{p:strap.slice(0,-6),w:.24},
      ...(s<0?[{p:fence},{p:[[-49.3,-11],[-46.4,-20],[-32.5,-20],[-29.4,-11]]}]:
        [{p:fenceR},{p:[[-33.7,-11],[-33.7,-20],[-32.5,-20],[-29.4,-11]]}]),
      {p:s<0?pocket:pocketR},{p:s<0?[[-46.1,-11],[-44.4,-17.8],[-34.6,-17.8],[-33.1,-11]]:[[-46.1,-11],[-45.7,-16.9],[-33.5,-16.9],[-32.7,-11]]},
      ...[-21.8,-25.1].map(y=>({p:[[-163,y],[-104.6-(y+21.8)*.66-(y<-22?1.6:0),y]]})),
      ...[-25.3,-25.85,-28.4,-31.2,-32].map(y=>({p:[[-161,y],[-114.4-(y+25.2)*.9,y]]})),
      {p:[[-104.5,-22],[-96.9,-33.4]]},{p:[[-106.6,-23.6],[-99.4,-34.6]]},
      {p:[[-114.5,-25.4],[-108.9,-31.4]]},{p:[[-116.1,-26],[-110.6,-31.6]]},
      {p:[[-160,-13.2],[-160,-31]],step:4},
      ...[0,-1.1,-2.3,-3.5,-5.5].map((k,i)=>({p:[[-15-i,-45.8-k],[-30,-47.8-k],[-49.6+i,-50.8-k]],soft:true,step:5})),
      ...(s<0?[{p:trace([[-85.6,-21,0],[-92,-14.6,0],[-98.4,-21,0],[-92,-27.4,0]],2.2),w:.32,closed:true}]:
        [{p:trace(window_,2),w:.2,closed:true},{p:trace(tablet,2),w:.2,closed:true}])
    ]
  });
  // Dust cover interior and the magazine well, both in shadow.
  function sheet(b,rows,color,gloss=STEEL,open=.4){
    const id=rows.map((row,j)=>row.map((p,i)=>{
      const e=(q,o)=>q.clone().sub(o),u=e(row[min(row.length-1,i+1)],row[max(0,i-1)]);
      const v=e(rows[min(rows.length-1,j+1)][i],rows[max(0,j-1)][i]),n=u.cross(v).normalize();
      const [c,o]=typeof color==='function'?color(p):[color,open];
      return b.at(p.x,p.y,p.z,n.x,n.y,n.z,c,gloss,0,0,o,p.z+p.x,p.y+p.x);
    }));
    for(let j=1;j<id.length;j++)for(let i=1;i<rows[j].length;i++)b.quad(id[j-1][i-1],id[j-1][i],id[j][i],id[j][i-1]);
  }
  // It starts on the very points of the frame's front edge, so nothing gapes.
  const mouth=trace(frameLoop,1.8).filter(q=>q[0]<-161&&q[1]>-27.3).map(([z,y])=>[tunnel(y),y,z]);
  const channel=[...mouth,...mouth.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z])];
  sheet(body,[0,-150,-104].map(at=>channel.map(([x,y,z])=>V(x,y,at||z))),p=>[tan,p.z<-155?.55:.24],POLY);
  sheet(body,[-104,-70,-13].map(z=>[[9.9,-12.6],[9.9,-21],[-9.9,-21],[-9.9,-12.6]].map(([x,y])=>V(x,y,z))),dark,STEEL,.5);
  plate(body,-9.9,9.9,-27,-12.8,-104.4,-103.6,0,dark,STEEL,.4);
  plate(body,-9.9,9.9,-21,-12.7,-13.6,-12.6,0,dark,STEEL,.5);
  // Feed ramp and the pair of steel rails that carry the slide.
  prism(body,'x',[[-72,-20.6],[-60.5,-20.6],[-70,-10.5],[-72,-10.5]],-6,6,.3,park,STEEL,.16);
  for(const s of [-1,1])for(const [a,c] of [[-112,-88],[-34,-16]])
    plate(body,s*9.6-1.1,s*9.6+1.1,-14.6,-12.35,a,c,.25,park,STEEL,.8);
  {
    const lower=frameLoop.length&&trace(frameLoop,1.8).filter(q=>q[1]<-114&&q[0]<4&&q[0]>-37).sort((a,b)=>a[0]-b[0]);
    const lipAt=z=>{
      let best=lower[0];for(const q of lower)if(abs(q[0]-z)<abs(best[0]-z))best=q;return best[1];
    };
    const ring=Array.from({length:41},(_,i)=>{
      const a=i/40*2*PI,z=clamp(.5+.62*cos(a))*37.4-34.5;return [Math.sign(sin(a))*(abs(sin(a))<1e-6?0:wellHalf(z)),z];
    }).filter((q,i,all)=>!i||hypot(q[0]-all[i-1][0],q[1]-all[i-1][1])>.01);
    sheet(body,[0,8,26,50].map(up=>ring.map(([x,z])=>{
      const y=min(-22,lipAt(z)+up);return V(x*.995,y,z-(y-lipAt(z))*.249);
    })),p=>[tan,p.y<-114?.7:p.y<-104?.3:.03],POLY);
    prism(body,'y',ring.slice(0,-1).map(([x,z])=>[x*1.1,z-12.4]),-68.4,-68,0,dark,STEEL,.05);
  }
  // Recoil guide under the barrel, static while the slide runs over it.
  lathe(body,[[0,-185.7,dark,STEEL],[1.5,-185.7,dark,STEEL],[1.5,-186.2,park,BARE],[3.1,-186.2,park,STEEL],[3.5,-185.6,park,STEEL],[3.5,-110,park,STEEL]],18,0,-19.4);

  // ---------------------------------------------------------------- controls
  // Paddle of the takedown lever, with four milled thumb ridges.
  const flat=(color,gloss)=>()=>[color,gloss,0],ridge=y=>-89.6+(-15.2-y)*.6,stop=y=>-75.2+(-14-y)*.25;
  relief(body,{side:-1,grid:4,step:1.3,paint:flat(black,STEEL),inner:()=>12.6,
    loops:[paddle],
    half:(z,y)=>15.7-(y<-14.58&&y>-20.34?.6*ease(0,1.5,z-ridge(y))*ease(0,1.5,stop(y)-z)*(.5+.5*cos((y+15.3)*2*PI/1.44)):0),
    lines:[...Array.from({length:9},(_,i)=>-14.58-i*.72).map(y=>({p:[[ridge(y),y],[stop(y),y]],step:4.5})),
      ...[ridge,y=>ridge(y)+1.5,y=>stop(y)-1.5,stop].map(f=>({p:[[f(-14.58),-14.58],[f(-20.34),-20.34]],step:3}))]
  });
  lathe(body,[[0,-16.1,park,STEEL,.95],[4.4,-16.1,park,.7],[4.9,-15.6,park,STEEL],[4.9,-13,park,STEEL]],28,0,0,(x,y,z)=>[-z-.9,y-21.2,x-91]);
  for(const [z,y] of [[-89.6,-19.2],[-92.2,-23.4]])
    lathe(body,[[0,-15.27,dark,STEEL,.04],[.95,-15.27,dark,STEEL,.04]],12,0,0,(x,q,w)=>[-w,y+q,z+x]);
  const spineS=trace([[-27.2,-12.3,0],[-23.4,-13.5,0],[-19.4,-16.2,0],[-16.6,-19.5,0],[-14.4,-22.7,0]],1.6,false);
  for(const s of [-1,1]){
    // Slide catch: a tab on a neck that passes beneath the slide.
    relief(body,{side:s,grid:4,step:1.2,paint:flat(black,STEEL),inner:()=>11.6,
      loops:[rounded([[-33.6,-13.7],[-33.6,-16.9],[-45.6,-16.9],[-45.6,-13.9]],.8,.45)],
      half:(z,y)=>16-.45*clamp((z+45)/.4)*clamp((-34.2-z)/.4)*(y<-14.3&&y>-16.5?.5-.5*cos((y+14.3)*2*PI/.73):0),
      lines:[...Array.from({length:7},(_,i)=>-14.3-i*.365).map(y=>({p:[[-45,y],[-34.2,y]],step:6})),
        ...[-45,-44.6,-34.6,-34.2].map(z=>({p:[[z,-14.3],[z,-16.49]],step:3}))]});
    plate(body,...(s<0?[-15.5,-11]:[11,15.5]),-14.4,-12.35,-41.6,-34.4,.4,black,STEEL);
    // Manual safety. A thumb ledge sweeps down its leading edge.
    const ledge=(z,y)=>{let d=9;for(let i=1;i<spineS.length;i++)d=min(d,along(z,y,...spineS[i-1].slice(0,2),...spineS[i].slice(0,2)));return d};
    relief(body,{side:s,grid:3.2,step:1.2,paint:flat(black,STEEL),inner:()=>13,
      loops:[safety],
      half:(z,y)=>15.5+3.1*ease(3.1,.8,ledge(z,y)),
      lines:[.8,1.9,3.1].map(w=>({p:spineS.map(q=>[q[0],q[1],0]),w,step:2.4,soft:true}))
    });
    // Magazine catch. Proud and ribbed on the left, blanked on the right.
    const inWedge=region(wedge);
    relief(body,{side:s,grid:3,step:1.2,paint:flat(s<0?black:tan,s<0?STEEL:POLY),inner:()=>11,loops:[wedge],half:()=>s<0?15.3:14.5});
    if(s<0)for(let c=-52;c<-43.5;c+=1.25){
      const at=y=>c-.27*(y+56),span=[];
      for(let y=-61;y<-50;y+=.2)if(inWedge(at(y),y)<-.75&&inWedge(at(y)+.6,y)<-.75)span.push(y);
      if(span.length>5)prism(body,'x',[[at(span[0]),span[0]],[at(span[0])+.62,span[0]],[at(span.at(-1))+.62,span.at(-1)],[at(span.at(-1)),span.at(-1)]],-15.75,-15.1,.2,black,STEEL);
    }
  }
  // Serialised chassis behind its window, and the rear of the fire control unit.
  plate(body,12.2,13.05,-22.6,-17.7,-55.8,-36.2,0,0x55564f,STEEL,.9);
  // Folded edge of the chassis, tucked under the slide between the shoulders.
  const fold={...body,at(x,y,z,nx,ny,nz,...finish){
    const n=V(nx+.04*x*nz,ny+.52*nz,nz).normalize();
    return body.at(x,y,z-.52*(y+12.7)-.02*x*x,n.x,n.y,n.z,...finish);
  }};
  prism(fold,'z',[[-6.3,-12.65],[6.3,-12.65],[6.3,-15.1],[4.25,-17.35],[-4.25,-17.35],[-6.3,-15.1]],-.5,2.33,.48,black,.49,.52);
  plate(fold,-3.3,3.3,-14.55,-13.2,2.21,2.65,.21,dark,MATTE,.24);

  // ------------------------------------------------------------------- slide
  const TOP=9,LOW=-12.2,rake=-4.2/20.2; // The rear face leans forward.
  const muzzle=Array.from({length:34},(_,i)=>TOP-.8-i*.92).filter(y=>y>-23.6);
  const nose=[[-184.6,TOP,.5,1],[-185.2,TOP-.8,.5,1],...muzzle.slice(1).map(y=>[-185.2,y,y>-13?.5:mix(1,2.4,ease(-16,-23,y)),1]),[-184.3,-25.6,5],[-182.6,-26.6,7],[-180,-26.8,7,1],[-150,-26.8,7,1],[-150,LOW,.4,1],
    [-94,LOW,.4,1],[-92.3,-10.4,.4,1],[-79,-10.4,.4,1],[-79,LOW,.4,1],[-.2,LOW,.5,1],[-4.3,8.1,.5,1],[-17.3,8.1,.4,1],[-17.3,6.3,.4,1],[-63.6,6.3,.4,1],[-63.6,TOP,.4,1]];
  const portLeft=[[-71.2,TOP,.4,1],[-73.4,6.1,.4,1],[-102.6,6.1,.4,1],[-102.6,TOP,.4,1]];
  const portRight=[[-70.4,TOP,.4,1],[-70.4,1,.5,1],[-71.1,-1.4,.5],[-73.2,-2.7,.5,1],[-101,-2.7,.5,1],[-101.8,-2,.5,1],[-101.8,TOP,.4,1]];
  const front={from:-171.4,pitch:5.35,n:7,top:-1.6},rear={from:-43.4,pitch:5.25,n:7,top:3.4};
  const claw=[[-72,-.8,0,1],[-72,4.1,0,1],[-55.2,4.1,0],[-53.6,2.6,0],[-53.6,.7,0],[-55.2,-.8,0]],inClaw=region(trace(claw,1.2));
  const shoulder=z=>-1.2+4.4*(z+175)/171;
  const crest=(g,z)=>g.top+(g===rear?.012*(z+40):.02*(z+150));
  function slideHalf(z,y,s){
    if(y<LOW-.02)return mix(12.75,9.5,clamp((LOW-y)/.35))-.25*clamp((-13.4-y)/1.4);
    let x=12.8;
    x-=.165*max(0,y-shoulder(z));
    x-=1.06*max(0,y-7.45);
    x-=.55*clamp((-11.3-y)/.9);
    // Holstering facet across the lower corner of the muzzle.
    x-=.30*max(0,-179.4-z-1.3*max(0,y+4));
    for(const g of [front,rear]){
      const t=(z+(y+12)*.667-g.from)/g.pitch;
      if(t<=0||t>=g.n)continue;
      const f=t%1;
      x-=.92*(f<.86?f/.86:(1-f)/.14)*clamp((crest(g,z)-y)/.5);
    }
    if(s>0)x-=1.7*clamp((.2-inClaw(z,y))/.4);
    return x;
  }
  // Shade the undercut of each serration, the extractor's slot, the lower lip
  // along the frame and the nose where it enters the dust cover.
  function slideFinish(z,y,d,s){
    if(y<LOW-.02)return [coyote,PVD,0,mix(1,.32,ease(-167.5,-163.6,z))];
    // Burnish the long shoulder, the rear bevel and the backs of the cuts.
    let rub=max(.78*ease(.86,.06,abs(y-shoulder(z))),.82*ease(1.15,.18,abs(z+.2-rake*(y-LOW))));
    let shade=mix(.46,1,max(ease(-12.2,-10.9,y),ease(-163.4,-166,z)));
    for(const g of [front,rear]){
      const t=(z+(y+12)*.667-g.from)/g.pitch,f=t%1;
      if(t>-.1&&t<g.n+.1&&y<crest(g,z))rub=max(rub,.88*ease(.12,.02,abs(t-round(t))));
      if(t>0&&t<g.n)shade*=1-.69*(f<.86?f/.86:(1-f)/.14)**1.6*clamp((crest(g,z)-y)/.5);
    }
    if(s>0)shade*=mix(.26,1,ease(-.1,.3,inClaw(z,y)));
    return [coyote,PVD+.083*rub,0,shade,rub];
  }
  const upper=batch();
  for(const s of [-1,1]){
    const cuts=[];
    for(const g of [front,rear])for(const k of [0,.5]){
      const at=t=>{const z=g.from+t*g.pitch-(g.top+12)*.667;return [z,crest(g,z)-k]};
      cuts.push({p:[at(-.04-k*.1),at(g.n+.04+k*.1)],step:5});
    }
    for(const g of [front,rear])for(let i=0;i<=g.n;i++)for(const f of i<g.n?[0,.86]:[0]){
      const z=g.from+(i+f)*g.pitch,top=y=>z-(y+12)*.667;
      cuts.push({p:[[top(-12.15),-12.15],[top(crest(g,z)),crest(g,z)]],step:3.6});
    }
    relief(upper,{side:s,half:slideHalf,grid:8,step:2.2,
      loops:[[...nose,...(s<0?portLeft:portRight)]],
      paint:slideFinish,
      inner:(z,y,nz,ny)=>{
        if(nz<-.9&&z<-185)return sqrt(max(0,7.5**2-y*y,3.9**2-(y+19.4)**2));
        if(ny<-.6&&y>-13)return 9.6;
        if(s>0&&z<-70&&z>-102.2&&ny>.6&&y<TOP-1||s<0&&z<-73&&z>-102.8&&ny>.9&&y<TOP-1)return 9.5;
        return 0;
      },
      lines:[...cuts,
        {p:[[-184.6,shoulder(-184.6)],[-103,shoulder(-103)],[-3.6,shoulder(-3)]],step:9},...[[-184.9,-102.8],[-72.4,-63.8],[-17,-4.4]].map(([a,c])=>({p:[[a,7.45],[c,7.45]],step:9})),
        {p:[[-179.4,-4],[-185,-4]]},
        {p:[[-184.8,-11.3],[-.6,-11.3]],step:7},{p:[[-184.8,LOW-.02],[-151,LOW-.02]],step:5},{p:[[-184.8,LOW-.4],[-150.6,LOW-.4]],step:5},
        {p:[[-179.4,-12.1],[-179.4,-4]]},{p:[[-179.4,-4],[-185.1,.38]]},
        ...(s>0?[{p:trace(claw,1.6).slice(1),w:.2}]:[])]
    });
  }
  // Hollow interior seen through the port: walls, breech face, firing pin.
  plate(upper,-9.72,-9.48,-12.1,5.9,-184,-4.6,0,dark,STEEL,.5);
  for(const [a,c,y] of [[-184,-102,5.9],[-102,-70.2,-3],[-70.2,-4.6,5.9]])plate(upper,9.48,9.72,-12.1,y,a,c,0,dark,STEEL,.5);
  plate(upper,-9.6,9.6,-11.4,-10.4,-62,-.45,0,dark,STEEL,.7);
  for(const x of [-9.6,9.6])plate(upper,x-.12,x+.12,-12.1,-10.4,-5,-.45,0,dark,STEEL,.6);
  // Striker housing and its safety lock, on show below an open slide.
  plate(upper,-4.6,4.6,-12,-11,-60,-3,.4,park,STEEL,.8);
  lathe(upper,[[0,-12.3,park,BARE,.9],[2.3,-12.3,park,BARE,.9],[2.6,-12,park,STEEL,.7],[2.6,-11.8,park,STEEL,.6]],16,0,0,(x,y,z)=>[x-.4,z,-y-46]);
  prism(upper,'z',[[-9.3,-7.2],[9.3,-7.2],[9.3,5.8],[7.4,8.4],[-7.4,8.4],[-9.3,5.8]],-70.35,-62,0,park,STEEL,.75);
  lathe(upper,[[0,-70.42,dark,STEEL,.04],[1,-70.42,bright,BARE,.8],[5.3,-70.42,bright,BARE,.8],[5.5,-70.4,park,STEEL]],24,0,-.2);
  // Extractor and its claw, set just below the surrounding flank.
  prism(upper,'x',[[-72.6,-.3],[-72.6,3.4],[-69,3.8],[-56,3.8],[-54.4,2.4],[-54.4,.9],[-56,-.4]],9.4,12,.4,black,STEEL);
  prism(upper,'x',[[-72.7,-.1],[-72.7,3.2],[-70.6,3.4],[-66.4,-.2]],11.6,12.4,.35,park,STEEL);
  // Optic cut cover, the black deck that carries the rear sight.
  prism(upper,'z',[[-10.6,6.35],[10.6,6.35],[10.6,7.5],[9.2,8.75],[-9.2,8.75],[-10.6,7.5]],-63.3,-17.5,.25,black,STEEL);
  for(const x of [-6.2,6.2])lathe(upper,[[0,-8.35,dark,STEEL,.04],[1.3,-8.35,dark,STEEL,.04],[1.3,-8.85,park,.8],[2.5,-8.85,park,BARE],[2.7,-8.5,park,STEEL]],16,0,0,(u,v,w)=>[x+u,-w,-56+v]);
  // Rear sight with a square notch, and a ramped front post.
  const ears=[[-10.4,8.1],[10.4,8.1],[10.4,10.2],[9.5,13.2],[8.3,14.3],[1.95,14.3],[1.95,11.5],[1.5,11],[-1.5,11],[-1.95,11.5],[-1.95,14.3],[-8.3,14.3],[-9.5,13.2],[-10.4,10.2]];
  prism(upper,'z',ears,-22.6,-5.9,.35,black,MATTE);
  prism(upper,'x',[[-181.4,8.7],[-181,10.6],[-178.6,13.2],[-176.2,14.3],[-170.6,14.3],[-170,13.6],[-170,8.7]],-1.8,1.8,.25,black,MATTE);
  plate(upper,-3.4,3.4,8.7,9.9,-180.4,-170.6,.35,black,STEEL);
  // A recessed border leaves a thin rubbed lip around the cover. Continue
  // the slide's rake through the bevels and the shallow anti-glare flutes.
  {
    // Leave a shadow line above the frame when the slide is forward.
    plate(upper,-10.8,10.8,LOW-.14,LOW+.69,-2.2,.12,.14,dark,STEEL,.21);
    const lean=(y,d)=>rake*(y-LOW)+d;
    const vertex=(x,y,d,nx,ny,nz,c,g,w,o)=>{
      const n=V(nx,ny-rake*nz,nz).normalize();
      return upper.at(x,y,lean(y,d),n.x,n.y,n.z,c,g,0,w,o,x,y);
    };
    const outline=[[-7.5,-10.9],[7.5,-10.9],[8.5,-9.6],[8.5,4.5],[6.6,7.1],[-6.6,7.1],[-8.5,4.5],[-8.5,-9.6]];
    const bands=[
      // Scale, projection, tint, polish, wear, exposure.
      [1.10,-.21,coyote,.44,.68,.78],[1.04,.26,dark,MATTE,0,.13],
      [1,.26,park,.67,.55,.65],[.94,.89,black,MATTE,.1,.91],
      [.85,.89,black,.47,.61,.67],[.78,1.24,0x2b2a28,MATTE,.08,.94]
    ];
    for(let k=1;k<bands.length;k++){
      const [a,d,c,g,w,o]=bands[k-1],[b,e]=bands[k];
      outline.forEach(([x,y],i)=>{
        const [u,v]=outline[(i+1)%outline.length],nx=v-y,ny=x-u;
        const nz=(a-b)*(x*nx+(y+1.9)*ny);
        const at=(x,y,t,z)=>vertex(x*t,(y+1.9)*t-1.9,z,nx*(e-d),ny*(e-d),nz,c,g,w,o);
        upper.quad(at(x,y,a,d),at(u,v,a,d),at(u,v,b,e),at(x,y,b,e));
      });
    }
    const [scale,raised,c,g,w,o]=bands.at(-1);
    const face=outline.map(([x,y])=>vertex(x*scale,(y+1.9)*scale-1.9,raised,0,0,1,c,g,w,o));
    for(let i=2;i<face.length;i++)upper.tri(face[0],face[i-1],face[i]);
    // A light-catching top facet and a shaded return on each ridge.
    for(let i=0;i<5;i++){
      const y=2.85-1.57*i;
      const row=(h,d,ny,open,wear)=>[-1,1].map(s=>vertex(s*(6.1-d),y+h,raised+d,0,ny,1,black,.41,wear,open));
      const rows=[row(.53,-.02,.62,.54,.12),row(.09,.27,.62,.93,.63),
        row(.09,.27,-.54,.68,.22),row(-.46,-.02,-.54,.24,.02)];
      for(const k of [0,2])upper.quad(...rows[k],rows[k+1][1],rows[k+1][0]);
      for(const side of [0,1]){
        const n=V(side*2-1,-rake,1).normalize().toArray();
        upper.tri(...[0,1,3].map(k=>upper.copy(rows[k][side],n)));
      }
    }
    // Flush end of the extractor pin. The dark relief and the chamfer catch
    // opposite sides of the light as the wrist turns.
    const tilt=1/hypot(1,rake);
    lathe(upper,[[1.52,-.18,coyote,.5,.93],[1.29,.2,dark,MATTE,.06],
      [.95,.2,park,.68,.84],[.78,.39,park,.58,.81],[0,.39]],14,0,0,
      (x,y,z)=>[10.85+x,tilt*(y-rake*z)-.8,lean(-.8,tilt*(z+rake*y))]);
    const slot=(y,w,h,d,c,g,o)=>upper.quad(...[[-w,-h],[w,-h],[w,h],[-w,h]].map(
      ([u,v])=>vertex(u,y+v,raised+d,0,0,1,c,g,.1,o)));
    slot(-6.78,2.54,1.1,.03,park,STEEL,.86);
    slot(-6.65,2.25,.87,.07,dark,MATTE,.04);
  }
  // Clearance around the barrel and the guide rod at the muzzle.
  lathe(upper,[[7.06,-185.1,dark,STEEL,.04],[7.5,-185.24,coyote,PVD,.8],[8.3,-185.24,coyote,PVD]],36);
  lathe(upper,[[3.5,-185.1,dark,STEEL,.04],[4,-185.24,coyote,PVD,.8],[4.8,-185.24,coyote,PVD]],24,0,-19.4);

  // Tritium vials: a white core, its painted surround and a faint bloom on the
  // black steel. Unlit, so they carry in an unpowered building.
  const lume=batch();
  for(const [x,y,z,r,far] of [[0,12.35,-169.96,1.4,1],[-5.1,12.35,-5.86,1.05],[5.1,12.35,-5.86,1.05]]){
    const n=20,ring=far?[[0,0xffffff],[r*.84,0xffffff],[r,0xe4f6e6],[r*1.06,0x4c5751],[r*1.25,0x101110]]:
      [[0,0xb4c9b0],[r*.5,0xb4c9b0],[r*.62,0x8f978c],[r,0x868d83],[r*1.25,0x101110]];
    const id=ring.map(([q,c])=>Array.from({length:n+1},(_,i)=>lume.at(x+cos(i/n*2*PI)*q,y+sin(i/n*2*PI)*q,z,0,0,1,c)));
    for(let j=1;j<id.length;j++)for(let i=0;i<n;i++)lume.quad(id[j-1][i],id[j-1][i+1],id[j][i+1],id[j][i]);
  }

  // ------------------------------------------------------------------ barrel
  const tube=batch();
  lathe(tube,[[4.5,-172,dark,STEEL,.04],[4.5,-185.4,dark,BARE,.3],[5.1,-186.1,bright,BARE],[6.1,-186.4,bright,BARE],[6.9,-185.9,park,BARE],[7.05,-184.9,black,.8],[7.05,-146,black,.74],[7.05,-101,black,STEEL]],32);
  lathe(tube,[[0,-172,dark,STEEL,.02],[4.5,-172,dark,STEEL,.02]],20);
  // Chamber block. It stands almost flush in the port and has a bright rear lip.
  prism(tube,'z',[[-9.2,-7],[10.7,-7],[10.7,5.3],[8.4,8.25],[-7.4,8.25],[-9.2,6]],-101.2,-70.9,.45,0x191918,.56);
  lathe(tube,[[0,70.84,dark,STEEL,.04],[4.9,70.84,dark,STEEL,.04],[5.1,70.82,bright,BARE,.9],[6,70.82,bright,BARE,.9]],24,0,0,(x,y,z)=>[x,y,-z]);

  // ----------------------------------------------------------------- trigger
  // A swept, crowned blade that hooks forward at the tip.
  const lever=batch(),pivot=V(0,-30.5,-66);
  {
    const path=new T.CatmullRomCurve3([[-67.4,-30,3.4,3.4],[-68.2,-35,3.6,3.2],[-68.4,-41,3.7,2.6],[-69,-46.5,3.8,2.3],[-71,-51,3.8,2.1],[-74.4,-54.2,3.6,1.7],[-78.2,-55.6,3.1,1]].map(([z,y])=>V(0,y,z)));
    const width=[3.4,3.6,3.7,3.8,3.8,3.6,2.9],depth=[3.4,3.1,2.6,2.3,2.1,1.7,1];
    const rows=[],m=22,n=18,at=(a,t)=>{const i=min(a.length-2,t*(a.length-1)|0);return mix(a[i],a[i+1],t*(a.length-1)-i)};
    for(let j=0;j<=m+1;j++){
      const t=min(1,j/m),c=path.getPoint(t),d=path.getTangent(t),shrink=j>m?.02:1;
      rows.push(Array.from({length:n+1},(_,i)=>{
        const a=i/n*2*PI,p=k=>Math.sign(k)*abs(k)**.62;
        const x=p(cos(a))*at(width,t)*shrink,f=p(sin(a))*at(depth,t)*shrink*(sin(a)<0?1:.8);
        return V(x,c.y-d.z*f*-1,c.z+d.y*f*-1).sub(pivot);
      }));
    }
    const mid=rows.map(r=>r.reduce((a,p)=>a.add(p),V(0,0,0)).divideScalar(n+1));
    const id=rows.map((row,j)=>row.map((p,i)=>{
      const u=row[i%n+1].clone().sub(row[(i+n-1)%n]),v=rows[min(m,j+1)][i].clone().sub(rows[max(0,min(m,j)-1)][i]),q=u.cross(v).normalize();
      if(q.dot(p.clone().sub(mid[j]))<0)q.negate();
      return lever.at(p.x,p.y,p.z,q.x,q.y,q.z,black,.72,0,.12+.45*abs(cos(i/n*2*PI))**6,1,i/n*24,j/m*32);
    }));
    for(let j=1;j<id.length;j++)for(let i=0;i<n;i++)lever.quad(id[j-1][i],id[j-1][i+1],id[j][i+1],id[j][i]);
  }
  trigger.position.copy(pivot);

  // ---------------------------------------------------------------- magazine
  // Built square to the pistol around the mouth of the well, so it needs no
  // rotation at rest. It leaves along `axis`, 14 degrees back from vertical.
  const well=V(0,-118,-15.8),axis=V(0,-.9703,.2418),case_=batch(),stack=batch();
  const shift=(y,z)=>[z-well.z,y-well.y];
  const inMag=(x,l,d)=>[x,.9703*l+.2418*d,-.2418*l+.9703*d]; // across, up the tube, fore-aft
  {
    // Tube with rounded corners. It narrows to a single feed under the lips.
    const outline=(w,d)=>Array.from({length:33},(_,i)=>{
      const a=i/32*2*PI,p=k=>Math.sign(k)*abs(k)**.36;return [p(cos(a))*w,p(sin(a))*d];
    });
    const levels=[[-3,10.9,16.8],[1,10.9,16.8],[40,10.9,16.8],[84,10.9,16.8],[90,10.4,16.8],[99,7.4,16.8],[104,6.5,16.7],[112.6,6.3,16.4]];
    const skin=levels.map(([l,w,d])=>outline(w,d).map(([x,f])=>V(...inMag(x,l,f))));
    sheet(case_,skin.map(row=>row.reverse()),park,.66,1);
    sheet(case_,[[91,.9,.9],[91,10,16.8],...levels.slice(5)].map(([l,w,d])=>outline(w-.8,d-.8).map(([x,f])=>V(...inMag(x,l,f)))),dark,STEEL,.3);
    sheet(case_,[.8,0].map(k=>outline(6.3-k,16.4-k).map(([x,f])=>V(...inMag(x,112.6,f)))),park,BARE,.8);
    // Rolled lips over the top round, open at the front.
    for(const s of [-1,1]){
      const p=[[s*6.4,110],[s*6.3,113],[s*5.2,114.4],[s*3.7,114.9],[s*3.8,114],[s*5.1,113.2]];
      for(let i=0;i<p.length;i++){
        const [x0,l0]=p[i],[x1,l1]=p[(i+1)%p.length],h=hypot(x1-x0,l1-l0);
        let nx=(l1-l0)/h,nl=-(x1-x0)/h;if(s<0){nx=-nx;nl=-nl}
        const n=inMag(nx,nl,0),id=[[x0,l0,-6],[x1,l1,-6],[x1,l1,16.2],[x0,l0,16.2]].map(q=>case_.at(...inMag(...q),...n,park,BARE,0,.6));
        case_.quad(...id);
      }
      for(const [d,k] of [[-6,-1],[16.2,1]]){
        const n=inMag(0,0,k),id=p.map(([x,l])=>case_.at(...inMag(x,l,d),...n,bright,BARE));
        case_.quad(id[0],id[1],id[4],id[5]);case_.tri(id[1],id[2],id[4]);case_.tri(id[2],id[3],id[4]);
      }
    }
    // Follower, visible on an empty magazine.
    sheet(case_,[[-5.2,102.4],[-3.4,105.4],[3.4,105.4],[5.2,102.4]].map(([x,l])=>[-15.4,15.4].map(d=>V(...inMag(x,l+(d<0?1.6:0),d)))),0x7c7a42,POLY,.8);
    // Stamped guide ribs down the flanks.
    for(const s of [-1,1])for(const d of [-8.6,7.4])
      sheet(case_,[[-.9,0],[-.45,.42],[.45,.42],[.9,0]].map(([o,h])=>[8,80].map(l=>V(...inMag(s*(10.82+h),l,d+o)))).map(r=>s<0?r.reverse():r),park,.7,1);
    // Moulded base pad, with the blocks that fill the grip's side relief.
    const pad=[[-36,-119.5,1.2],[-36.1,-123,1.6],[-34.4,-125.7,2],[-30,-127,2],[-22,-127.6,1.6],[1.6,-127.7,1.4,1],[2.7,-126.8,1,1],[2.4,-123.8,.8,1],[1.2,-121.6,.6],
      [.2,-117.9,.6],[-1.6,-116.95,.6,1],[-19.6,-116.95,.6,1],[-21.1,-118.2,.6],[-22.1,-121.3,.5,1],[-29,-121.2,.8],[-34,-120.2,1]];
    for(const s of [-1,1])relief(case_,{side:s,grid:6,step:2,loops:[pad.map(([z,y,...q])=>[...shift(y,z),...q])],
      half:(z,y)=>14.9-1.1*ease(-122.6,-121.4,y+well.y)-5.4*ease(-21,-38,z+well.z)**2,
      paint:()=>[tan,POLY,0],lines:[-122.6,-121.4].map(y=>({p:[shift(y,-34.6),shift(y,1.2)],step:7}))});
    plate(case_,-3.4,3.4,-7.6,-3.6,17,20.2,.5,tan,POLY);
    plate(case_,-7,7,-9.95,-9.6,-12,8,.15,tan,POLY);
    // Two cartridges show between the lips. Nothing below them is ever seen.
    const round9=[[0,14.6,bright,BARE,.7],[2.2,14.6,brass,BARE],[2.2,14.4,brass,BARE],[4.6,14.4,brass,BARE],[4.95,14,brass,BARE],[4.95,13,brass,BARE],[4.4,12.7,brass,BARE,.6],[4.4,12,brass,BARE],
      [4.95,11.4,brass,BARE],[4.82,-4.6,copper,BARE],[4.5,-4.7,copper,BARE],[4.35,-8.4,copper,BARE],[3.5,-12,copper,BARE],[2,-14.4,copper,BARE],[0,-15.1,copper,BARE]];
    for(const [x,l,d] of [[0,109.6,-.6],[1.3,99.7,-.2]])
      lathe(stack,round9.map(([r,z,...q])=>[r,-z,...q]),16,0,0,(u,v,w)=>inMag(x+u,l+v+w*.05,d-w));
  }
  mag.position.copy(well);

  // --------------------------------------------------------------- engraving
  // Lettering shares one sheet and follows the surface beneath it.
  const sheetMap=document.createElement('canvas');sheetMap.width=1024;sheetMap.height=704;
  const pen=sheetMap.getContext('2d');
  let row=0;
  const placed=new Map();
  function mark(b,text,size,font,z0,y0,height,s,half,{ink='#17110bd8',lip='#d9b98d66',outline=false,face}={}){
    pen.font=font.replace('$',size);pen.textBaseline='middle';
    const w=Math.ceil(pen.measureText(text).width)+16,h=round(size*1.35),y=placed.get(text)??row;
    if(!placed.has(text)){
      placed.set(text,y);row+=h+4;
      pen.lineWidth=max(2,size*.05);pen.lineJoin='round';
      for(const [dy,c] of [[1.6,lip],[0,ink]]){
        pen.fillStyle=pen.strokeStyle=c;
        pen[outline?'strokeText':'fillText'](text,8,y+h/2+dy);
      }
    }
    const width=height*w/h,nx=face?1:5,ny=face?1:2;
    const id=Array.from({length:ny+1},(_,j)=>Array.from({length:nx+1},(_,i)=>{
      const u=i/nx,v=j/ny,Q=1-(y+h*(1-v))/704;
      if(face){const [p,n]=face((u-.5)*width,(v-.5)*height);return b.at(...p,...n,0xffffff,0,0,0,1,u*w/1024,Q)}
      const z=z0-s*(u-.5)*width,q=y0+(v-.5)*height,e=.3;
      const gy=(half(z,q+e,s)-half(z,q-e,s))/(2*e),l=hypot(1,gy);
      return b.at(s*(half(z,q,s)+.06),q,z,s/l,-gy/l,0,0xffffff,0,0,0,1,u*w/1024,Q);
    }));
    for(let j=1;j<=ny;j++)for(let i=1;i<=nx;i++)b.quad(id[j-1][i-1],id[j-1][i],id[j][i],id[j][i-1]);
  }
  const slab='italic 900 $px "Arial Narrow",Arial,sans-serif',plain='bold $px monospace';
  const onSlide=batch(),onFrame=batch(),onBarrel=batch(),onMag=batch();
  mark(onSlide,'M17',74,slab,-117,3.9,6.6,-1,slideHalf,{outline:true});
  mark(onSlide,'U.S. 9MM',60,slab,-153,3.7,5.4,-1,slideHalf,{outline:true});
  mark(onFrame,'TR 017 2846',38,plain,-46.6,-20.1,3.6,1,()=>13.05,{ink:'#0c0c0cf0',lip:'#c9c6b855'});
  mark(onFrame,'9MM NATO',40,slab,-64.7,-19.7,3.2,1,z=>frameHalf(z,-19.7,1),{ink:'#4a351fd0',lip:'#f0d2a066'});
  mark(onBarrel,'9mm x 19',44,plain,-83.5,2.7,3.7,1,()=>10.72,{ink:'#8f8c84b0',lip:'#00000000'});
  mark(onBarrel,'6J 0417  P',38,plain,-84.5,-.7,3.2,1,()=>10.72,{ink:'#8f8c84b0',lip:'#00000000'});
  for(const s of [-1,1])mark(onMag,'9MM 17',44,plain,0,0,3.9,s,null,{ink:'#c2beb29c',lip:'#00000000',
    face:(u,v)=>[inMag(s*10.98,66+v,-s*u-.6),[s,0,0]]});
  // Witness holes with brass behind them, down the back of the tube.
  for(const [l,n] of [[24,'17'],[42,'10'],[62,'5']])mark(onMag,'\u25cf '+n,40,plain,0,0,5.6,1,null,{ink:'#b08d4ed0',lip:'#050505ff',
    face:(u,v)=>[inMag(u,l+v,16.92),[0,.2418,.9703]]});
  const letters=new T.CanvasTexture(sheetMap);letters.colorSpace=T.SRGBColorSpace;letters.anisotropy=4;
  const engraved=new T.MeshPhongMaterial({map:letters,transparent:true,depthWrite:false,specular:0x222222,shininess:12,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});

  // ---------------------------------------------------------------- assembly
  body.mesh(root).name='frame';upper.mesh(slide);tube.mesh(barrel);lever.mesh(trigger);case_.mesh(mag);
  lume.mesh(slide,new T.MeshBasicMaterial({vertexColors:true})).name='night sights';
  stack.mesh(mag).name='rounds';
  onFrame.mesh(root,engraved);onSlide.mesh(slide,engraved);onBarrel.mesh(barrel,engraved);onMag.mesh(mag,engraved);
  mag.userData={rest:well.clone(),axis:axis.clone()};
  return {root,slide,mag,trigger,muzzle:V(0,0,-186.4),port:V(11.5,4,-86),
    rear:V(0,14.9,-14),front:V(0,14.9,-173),grip:V(0,-84,-17),well};
}
