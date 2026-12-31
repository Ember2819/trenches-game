// Indirect light for one storey, solved from the finished geometry. Run with
// tools/bake-lighting.py after changing geometry, lights or material colours.
//
// Every cell records how much surface faces each of six ways and what colour
// it is. Light then sweeps across the grid once per direction, so windows,
// breaches and the broken roof fill the rooms behind them, a sunlit floor
// lights the wall beside it and a partition keeps its two rooms apart.
// Results are irradiance on six axis-aligned faces, plus a finer volume of
// surface occupancy that seats furniture and debris against the building.
function solveStorey({meshes,level,sunward,sunColor,skyColor,passes=[8,12,40],lift=5,slope=.51,night=false}){
  const PI=Math.PI;
  // The roof stands under the whole sky and only needs its contact shading.
  if(level>3)return {shelter:occupancy(meshes)};
  // Sky, sunlit or shaded facades and the street, seen beyond the building.
  function outside(x,y,z,out){
    // The argument points away from the building.
    const flat=Math.hypot(x,z)||1,skyline=[.47,.38,.29,.2][level]??.2;
    const lit=Math.max(0,-(x*sunward[0]+z*sunward[2])/flat);
    const facing=x*sunward[0]+y*sunward[1]+z*sunward[2];
    const glow=Math.max(0,facing)**6;
    const sky=Math.min(1,Math.max(0,(y-skyline+.09)/.18)),ground=Math.min(1,Math.max(0,.5-y*7));
    for(let c=0;c<3;c++){
      const above=skyColor[c]/PI*(1.12+.2*(1-y))+sunColor[c]*.05*glow;
      const wall=[.36,.30,.235][c]*(sunColor[c]*lit*.8+skyColor[c]*.62)/PI;
      const street=[.32,.262,.205][c]*(sunColor[c]*sunward[1]*.46+skyColor[c]*.6)/PI;
      out[c]=sky*above+(1-sky)*(wall*(1-ground)+street*ground);
    }
  }
  function volume(nx,ny,nz,hx,hy,hz,ox,oy,oz){
    const n=nx*ny*nz;
    return {nx,ny,nz,hx,hy,hz,ox,oy,oz,n,cover:new Float32Array(n*6),paint:new Float32Array(n*18),
      solid:new Uint8Array(n),light:new Float32Array(n*18),direct:new Float32Array(n*18)};
  }
  // Faces: +x -x +y -y +z -z.
  function deposit(v,mesh){
    const {data:p,index,tint}=mesh,X=1/v.hx,Y=1/v.hy,Z=1/v.hz,{nx,ny,nz,cover,paint,solid}=v;
    const AX=X*X,finest=v.hx*.37,low=v.oy,high=v.oy+ny*v.hy;
    const length=(i,j)=>(p[i]-p[j])**2+(p[i+1]-p[j+1])**2+(p[i+2]-p[j+2])**2;
    for(let i=0;i<index.length;i+=3){
      let a=index[i]*11,b=index[i+1]*11,c=index[i+2]*11;
      if(Math.max(p[a+1],p[b+1],p[c+1])<low||Math.min(p[a+1],p[b+1],p[c+1])>high)continue;
      // Start from the shortest side so slivers need a single row of samples.
      const ab=length(a,b),bc=length(b,c),ca=length(c,a);
      if(bc<ab&&bc<=ca){const t=a;a=b;b=c;c=t}else if(ca<ab){const t=a;a=c;c=b;b=t}
      const ax=p[a],ay=p[a+1],az=p[a+2];
      const ux=p[b]-ax,uy=p[b+1]-ay,uz=p[b+2]-az,wx=p[c]-ax,wy=p[c+1]-ay,wz=p[c+2]-az;
      const kx=uy*wz-uz*wy,ky=uz*wx-ux*wz,kz=ux*wy-uy*wx;
      const n1=Math.ceil(Math.sqrt(ux*ux+uy*uy+uz*uz)/finest)||1,n2=Math.ceil(Math.sqrt(wx*wx+wy*wy+wz*wz)/finest)||1;
      const share=.5*AX/(n1*n2),fx=Math.abs(kx)*share,fy=Math.abs(ky)*share,fz=Math.abs(kz)*share;
      if(fx+fy+fz<1e-7)continue;
      const X1=kx>0?0:1,Y1=ky>0?2:3,Z1=kz>0?4:5;
      const r=(p[a+3]+p[b+3]+p[c+3])/3*tint[0],g=(p[a+4]+p[b+4]+p[c+4])/3*tint[1],l=(p[a+5]+p[b+5]+p[c+5])/3*tint[2];
      for(let j=0;j<n1;j++)for(let k=0;k<n2;k++){
        // Fold the far half of the parallelogram back over the triangle.
        let s=(j+.5)/n1,t=(k+.5)/n2;if(s+t>1){s=1-s;t=1-t}
        const x=(ax+ux*s+wx*t-v.ox)*X,y=(ay+uy*s+wy*t-low)*Y,z=(az+uz*s+wz*t-v.oz)*Z;
        if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)continue;
        const at=(x|0)+nx*((y|0)+ny*(z|0)),C=at*6,e=at*18;
        solid[at]=1;
        if(fx>1e-7){const q=e+X1*3;cover[C+X1]+=fx;paint[q]+=fx*r;paint[q+1]+=fx*g;paint[q+2]+=fx*l}
        if(fy>1e-7){const q=e+Y1*3;cover[C+Y1]+=fy;paint[q]+=fy*r;paint[q+1]+=fy*g;paint[q+2]+=fy*l}
        if(fz>1e-7){const q=e+Z1*3;cover[C+Z1]+=fz;paint[q]+=fz*r;paint[q+1]+=fz*g;paint[q+2]+=fz*l}
      }
    }
  }
  function settle(v){
    for(let i=0;i<v.n;i++)if(v.solid[i])for(let f=0;f<6;f++){
      const c=v.cover[i*6+f];if(!c)continue;
      for(let k=0;k<3;k++)v.paint[i*18+f*3+k]/=c;
      // Close the sampling gaps in a full wall. Leave thin bars thin.
      v.cover[i*6+f]=Math.min(1,c+.7*c*c);
    }
  }
  // Number the occupied cells. Their colour, coverage and radiosity stay in
  // short lists. Give each sweep axis its own cell order, so that a plane is
  // read and written front to back whichever way the light travels.
  function pack(v){
    const n=[v.nx,v.ny,v.nz],stride=[1,v.nx,v.nx*v.ny];
    let used=1;
    const id=new Int32Array(v.n);
    for(let i=0;i<v.n;i++)if(v.solid[i])id[i]=used++;
    const cover=new Float32Array(used*6),paint=new Float32Array(used*18);
    for(let i=0;i<v.n;i++)if(id[i]){
      for(let f=0;f<6;f++)cover[id[i]*6+f]=v.cover[i*6+f];
      for(let k=0;k<18;k++)paint[id[i]*18+k]=v.paint[i*18+k];
    }
    v.id=id;v.cover=cover;v.paint=paint;v.glow=new Float32Array(used*18);
    v.axes=[[1,2],[0,2],[0,1]].map(([U,V],M)=>{
      const nu=n[U],nv=n[V],nm=n[M],w=nu+2,cell=new Int32Array(v.n),order=new Int32Array(v.n);
      let at=0;
      for(let m=0;m<nm;m++)for(let q=0;q<nv;q++)for(let u=0;u<nu;u++,at++){
        order[at]=m*stride[M]+q*stride[V]+u*stride[U];cell[at]=id[order[at]];
      }
      return {U,V,nu,nv,nm,w,cell,order,full:Uint32Array.from(cell.keys()).filter(i=>cell[i]),sums:null,a:new Float32Array(w*(nv+2)*12),b:new Float32Array(w*(nv+2)*12)};
    });
  }
  // One plane of cells. Most of the solve is spent here, so it touches only
  // the three faces that take this light.
  function advance(prev,next,cell,at,nu,nv,w,back1,back2,back3,w0,w1,w2,w3,cover,glow,hM,hU,hV,sM,sU,sV,qM,qU,qV){
    const fM=(hM^1)*3,fU=(hU^1)*3,fV=(hV^1)*3;
    let e=at*3;
    for(let iv=0;iv<nv;iv++){
      let j=(1+(iv+1)*w)*12;
      for(let iu=0;iu<nu;iu++,at++,j+=12,e+=3){
        const j1=j+back1,j2=j+back2,j3=j+back3,k=cell[at];
        let r=prev[j]*w0,g=prev[j+1]*w0,l=prev[j+2]*w0;
        let r1=prev[j1]*w1,g1=prev[j1+1]*w1,l1=prev[j1+2]*w1;
        let r2=prev[j2]*w2,g2=prev[j2+1]*w2,l2=prev[j2+2]*w2;
        let r3=prev[j3]*w3,g3=prev[j3+1]*w3,l3=prev[j3+2]*w3;
        if(k===0){
          r=r+r1+r2+r3;g=g+g1+g2+g3;l=l+l1+l2+l3;
          next[j]=r;next[j+1]=g;next[j+2]=l;next[j+3]=r;next[j+4]=g;next[j+5]=l;
          next[j+6]=r;next[j+7]=g;next[j+8]=l;next[j+9]=r;next[j+10]=g;next[j+11]=l;
        }else{
          const c=k*6,p=k*18,cM=cover[c+hM],cU=cover[c+hU],cV=cover[c+hV],xM=cover[c+(hM^1)],xU=cover[c+(hU^1)],xV=cover[c+(hV^1)];
          const Mr=glow[p+fM],Mg=glow[p+fM+1],Ml=glow[p+fM+2],Ur=glow[p+fU],Ug=glow[p+fU+1],Ul=glow[p+fU+2],Vr=glow[p+fV],Vg=glow[p+fV+1],Vl=glow[p+fV+2];
          // A wall alone in its cell emits as light enters. A thin object
          // with both of its sides here replaces only what it covers.
          const nM=xM>cM?xM-cM:0,nU=xU>cU?xU-cU:0,nV=xV>cV?xV-cV:0,mM=1-nM,mU=1-nU,mV=1-nV;
          const u1=w1*nU,v2=w2*nV,u3=w3*nU*mV,v3=w3*nV,a1=mU*mV;
          r=(r+r1*mU+u1*Ur+r2*mV+v2*Vr+r3*a1+u3*Ur+v3*Vr)*mM+nM*Mr;
          g=(g+g1*mU+u1*Ug+g2*mV+v2*Vg+g3*a1+u3*Ug+v3*Vg)*mM+nM*Mg;
          l=(l+l1*mU+u1*Ul+l2*mV+v2*Vl+l3*a1+u3*Ul+v3*Vl)*mM+nM*Ml;
          const tU=1-cU,tV=1-cV,oM=xM-nM,oU=xU-nU,oV=xV-nV;
          r1=r*(1-cM)+oM*Mr;g1=g*(1-cM)+oM*Mg;l1=l*(1-cM)+oM*Ml;
          r2=r1*tU+oU*Ur;g2=g1*tU+oU*Ug;l2=l1*tU+oU*Ul;
          next[j]=r1;next[j+1]=g1;next[j+2]=l1;next[j+3]=r2;next[j+4]=g2;next[j+5]=l2;
          next[j+6]=r1*tV+oV*Vr;next[j+7]=g1*tV+oV*Vg;next[j+8]=l1*tV+oV*Vl;
          next[j+9]=r2*tV+oV*Vr;next[j+10]=g2*tV+oV*Vg;next[j+11]=l2*tV+oV*Vl;
        }
        sM[e]=sM[e]+qM*r;sM[e+1]=sM[e+1]+qM*g;sM[e+2]=sM[e+2]+qM*l;
        sU[e]=sU[e]+qU*r;sU[e+1]=sU[e+1]+qU*g;sU[e+2]=sU[e+2]+qU*l;
        sV[e]=sV[e]+qV*r;sV[e+1]=sV[e+1]+qV*g;sV[e+2]=sV[e+2]+qV*l;
      }
    }
  }
  // Carry radiance through the grid along d. Each cell looks back at four
  // cells in the previous plane, and at the faces between it and them. The
  // light arriving in a cell is added to the three faces turned towards it.
  function sweep(v,d,edge,roof,weight,record){
    const {cover,glow}=v,u=[d[0]/v.hx,d[1]/v.hy,d[2]/v.hz].map(Math.abs);
    const M=u[0]>=u[1]&&u[0]>=u[2]?0:u[2]>=u[1]?2:1,axis=v.axes[M],{U,V,nu,nv,nm,w,cell}=axis;
    const sums=axis.sums??=Array.from({length:6},()=>new Float32Array(v.n*3));
    const sm=d[M]>0?1:-1,a=u[U]/u[M],b=u[V]/u[M];
    const w0=(1-a)*(1-b),w1=a*(1-b),w2=(1-a)*b,w3=a*b;
    const hM=M*2+(d[M]>0?1:0),hU=U*2+(d[U]>0?1:0),hV=V*2+(d[V]>0?1:0);
    const qM=weight*Math.abs(d[M]),qU=weight*Math.abs(d[U]),qV=weight*Math.abs(d[V]);
    const back1=(d[U]>0?-12:12)+3,back2=(d[V]>0?-w:w)*12+6,back3=back1+back2;
    const [E0,E1,E2]=edge,shaded=roof&&d[1]<0;
    let prev=axis.a,next=axis.b;
    function put(buf,j,src,s){for(let t=0;t<12;t+=3){buf[j+t]=src[s];buf[j+t+1]=src[s+1];buf[j+t+2]=src[s+2]}}
    function border(buf,m,whole){
      if(whole)for(let j=0;j<buf.length;j+=3){buf[j]=E0;buf[j+1]=E1;buf[j+2]=E2}
      else{
        for(let i=0;i<w;i++){put(buf,i*12,edge,0);put(buf,(i+(nv+1)*w)*12,edge,0)}
        for(let i=1;i<=nv;i++){put(buf,i*w*12,edge,0);put(buf,(i*w+nu+1)*12,edge,0)}
      }
      if(!shaded)return;
      // The storeys overhead shade the breach and the opening in the roof.
      if(M===1){if(whole)for(let z=0;z<nv;z++)for(let x=0;x<nu;x++)put(buf,(x+1+(z+1)*w)*12,roof,(x+z*nu)*3)}
      else if(m>=0&&m<nm){
        if(M===0)for(let z=0;z<nv;z++)put(buf,(nu+1+(z+1)*w)*12,roof,(m+z*v.nx)*3);
        else for(let x=0;x<nu;x++)put(buf,(x+1+(nv+1)*w)*12,roof,(x+m*v.nx)*3);
      }
    }
    let m=sm>0?0:nm-1;
    border(prev,m-sm,true);
    for(let step=0;step<nm;step++,m+=sm){
      border(next,m,false);
      advance(prev,next,cell,m*nu*nv,nu,nv,w,back1,back2,back3,w0,w1,w2,w3,cover,glow,hM,hU,hV,sums[hM],sums[hU],sums[hV],qM,qU,qV);
      if(record){
        // What leaves the underside of the storeys above, cell by cell.
        if(M===1){if(m===0)for(let z=0;z<nv;z++)for(let x=0;x<nu;x++)for(let q=0;q<3;q++)record[(x+z*nu)*3+q]=next[(x+1+(z+1)*w)*12+q]}
        else if(M===0)for(let z=0;z<nv;z++)for(let q=0;q<3;q++)record[(m+z*v.nx)*3+q]=next[(1+(z+1)*w)*12+q];
        else for(let x=0;x<nu;x++)for(let q=0;q<3;q++)record[(x+m*v.nx)*3+q]=next[(x+1+w)*12+q];
      }
      const swap=prev;prev=next;next=swap;
    }
  }
  // Bring the three cell orders back together and clear them for reuse. Only
  // the occupied cells matter until the last pass.
  function collect(v,out,scale,all){
    out.fill(0);
    for(const {sums,order,full} of v.axes)if(sums)for(let f=0;f<6;f++){
      const from=sums[f],k=scale?scale[f]:1,o=f*3;
      for(let q=0,count=all?v.n:full.length;q<count;q++){
        const i=all?q:full[q],s=i*3,e=order[i]*18+o;
        out[e]+=from[s]*k;out[e+1]+=from[s+1]*k;out[e+2]+=from[s+2]*k;
      }
      from.fill(0);
    }
  }
  function directions(count){
    // Spherical Fibonacci, turned so no direction runs along an axis.
    const list=[],total=new Float64Array(6);
    for(let i=0;i<count;i++){
      const y=1-(2*i+1)/count,r=Math.sqrt(1-y*y),a=i*2.399963+.37;
      const d=[Math.cos(a)*r,y,Math.sin(a)*r];list.push(d);
      for(let k=0;k<3;k++)total[k*2+(d[k]>0?1:0)]+=Math.abs(d[k]);
    }
    return {list,weight:4*PI/count,total:total.map(t=>PI/(t*4*PI/count))};
  }
  // A compact, filtered volume of surface occupancy anchors objects to the
  // building. X and Z run across each slice and Y runs through the slices.
  function occupancy(meshes,reach){
    const w=160,h=210,d=24,slice=w*h,data=new Uint8Array(slice*d);
    function mark(p,a,b,c){
      const ax=p[a]*5+80,ay=p[a+1]*5+2,az=p[a+2]*5+75;
      const bx=p[b]*5+80,by=p[b+1]*5+2,bz=p[b+2]*5+75;
      const cx=p[c]*5+80,cy=p[c+1]*5+2,cz=p[c+2]*5+75;
      if(Math.min(ay,by,cy)>=d||Math.max(ay,by,cy)<1.5)return;
      // Step across the shortest side and scan each line towards the far point.
      const ab=Math.max(Math.abs(ax-bx),Math.abs(ay-by),Math.abs(az-bz));
      const ac=Math.max(Math.abs(ax-cx),Math.abs(ay-cy),Math.abs(az-cz));
      const bc=Math.max(Math.abs(bx-cx),Math.abs(by-cy),Math.abs(bz-cz));
      if(ab>ac||ab>bc)return ac<=bc?mark(p,a,c,b):mark(p,b,c,a);
      const lines=Math.ceil(1.4*ab)||1;
      for(let i=0;i<=lines;i++){
        const f=i/lines;
        const x=ax+(bx-ax)*f,y=ay+(by-ay)*f,z=az+(bz-az)*f;
        const steps=Math.ceil(1.4*Math.max(Math.abs(x-cx),Math.abs(y-cy),Math.abs(z-cz)))||1;
        const dx=(cx-x)/steps,dy=(cy-y)/steps,dz=(cz-z)/steps;
        for(let j=0;j<=steps;j++){
          const u=x+j*dx,v=z+j*dz,r=y+j*dy;
          if(u>=0&&u<w&&v>=0&&v<h&&r>=0&&r<d)data[(u|0)+(v|0)*w+(r|0)*slice]=255;
        }
      }
    }
    for(const {data:p,index,lamp} of meshes)if(!lamp)
      for(let i=0;i<index.length;i+=3)mark(p,index[i]*11,index[i+1]*11,index[i+2]*11);
    // Separable kernel applied in place using two saved samples on each line.
    function convolve(length,stride,blocks){
      for(let block=0;block<blocks;block++)for(let u=block*stride*length,end=u+stride;u<end;u++){
        let a=0,b=0,c=data[u],k=data[u+stride];
        for(let j=u,limit=u+stride*(length-2);j<limit;j+=stride){
          const e=data[j+stride*2];
          data[j]=(a+4*b+6*c+4*k+e)>>4;
          a=b;b=c;c=k;k=e;
        }
        data[u+stride*(length-2)]=data[u+stride*(length-1)]=0;
      }
    }
    convolve(w,1,h*d);convolve(h,w,d);convolve(d,slice,1);
    const pair=new Uint8Array(data.length*2).fill(255);
    for(let r=0,at=0;r<d;r++)for(let v=0;v<h;v++)for(let u=0;u<w;u++,at++){
      pair[at*2]=data[at];
      const x=Math.floor((u*.2+.1-1)/.3),y=Math.floor((r*.2+.1-.25)/.3),z=Math.floor((v*.2+.1-.95)/.3);
      if(reach&&x>=0&&y>=0&&z>=0&&x<nx&&y<ny&&z<nz)pair[at*2+1]=reach[x+nx*(y+ny*z)];
    }
    return pair;
  }
  const nx=100,ny=14,nz=level?94:107,cube=.3;
  const rooms=volume(nx,ny,nz,cube,cube,cube,-15,-.15,-14.05);
  const upper=level?null:volume(30,12,32,1,1,1,-15,4.05,-14);
  const lamps=[];
  for(const m of meshes){
    if(m.lamp){lamps.push(m);continue}
    deposit(rooms,m);if(upper)deposit(upper,m);
  }
  settle(rooms);pack(rooms);if(upper){settle(upper);pack(upper)}
  const shade=[0,0,0];
  // Follow a straight line from a lamp and multiply what each face lets by.
  function open(v,x0,y0,z0,x1,y1,z1){
    const dx=x1-x0,dy=y1-y0,dz=z1-z0,steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz)));
    let pass=1,X=x0|0,Y=y0|0,Z=z0|0;
    const fx=dx>0?1:0,fy=dy>0?3:2,fz=dz>0?5:4;
    for(let i=1;i<=steps;i++){
      const t=i/steps,a=(x0+dx*t)|0,b=(y0+dy*t)|0,c=(z0+dz*t)|0,k=v.id[X+v.nx*(Y+v.ny*Z)]*6;
      if(a!==X)pass*=1-v.cover[k+fx];
      if(b!==Y)pass*=1-v.cover[k+fy];
      if(c!==Z)pass*=1-v.cover[k+fz];
      if(pass<.02)return 0;
      X=a;Y=b;Z=c;
    }
    return pass;
  }
  // Fluorescent tubes and bulbs are too small for the sweeps to resolve.
  const lampLight=new Float32Array(rooms.n*18),points=[];
  for(const {data:p,index} of lamps)for(let i=0;i<index.length;i+=3){
    const [a,b,c]=[index[i]*11,index[i+1]*11,index[i+2]*11];
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],wx=p[c]-p[a],wy=p[c+1]-p[a+1],wz=p[c+2]-p[a+2];
    const n=[(uy*wz-uz*wy)/2,(uz*wx-ux*wz)/2,(ux*wy-uy*wx)/2],area=Math.hypot(...n);
    if(area<.012)continue;
    // Split a long tube so its shadow has some width.
    const pieces=area>.25?3:1;
    for(let j=0;j<pieces;j++){
      const s=pieces>1?[.17,.42,.42][j]:1/3,t=pieces>1?[.42,.17,.42][j]:1/3;
      points.push({x:p[a]+ux*s+wx*t,y:p[a+1]+uy*s+wy*t,z:p[a+2]+uz*s+wz*t,n:n.map(v=>v/pieces),color:[p[a+3],p[a+4],p[a+5]]});
    }
  }
  const power=night?11.2:9.5,range=night?7.7:6.5;
  for(const q of points){
    const v=rooms,x0=(q.x+q.n[0]*.12-v.ox)/v.hx,y0=(q.y-.04-v.oy)/v.hy,z0=(q.z+q.n[2]*.12-v.oz)/v.hz;
    if(y0<0||y0>=ny)continue;
    const rx=range/v.hx,rz=range/v.hz;
    for(let z=Math.max(0,z0-rz|0);z<Math.min(nz,z0+rz);z++)for(let y=0;y<ny;y++)for(let x=Math.max(0,x0-rx|0);x<Math.min(nx,x0+rx);x++){
      const dx=(x+.5-x0)*v.hx,dy=(y+.5-y0)*v.hy,dz=(z+.5-z0)*v.hz,d2=dx*dx+dy*dy+dz*dz;
      const cosine=dx*q.n[0]+dy*q.n[1]+dz*q.n[2];
      if(cosine<=0||d2>range*range)continue;
      const d=Math.sqrt(d2),fade=1-d2/(range*range);
      const I=power*cosine*fade*fade/(d*(d2+.12));
      if(I<.0015)continue;
      const V=open(v,x0,y0,z0,x+.5,y+.5,z+.5);
      if(!V)continue;
      const e=(x+nx*(y+ny*z))*18,k=I*V/d;
      const X=(dx>0?1:0)*3,Y=(dy>0?3:2)*3,Z=(dz>0?5:4)*3;
      for(let c=0;c<3;c++){const h=k*q.color[c];lampLight[e+X+c]+=h*Math.abs(dx);lampLight[e+Y+c]+=h*Math.abs(dy);lampLight[e+Z+c]+=h*Math.abs(dz)}
    }
  }
  const top=new Float32Array(30*32*3),roof=level?null:new Float32Array(nx*nz*3);
  function above(d,edge,weight){
    if(!upper||d[1]>=0)return null;
    sweep(upper,d,edge,null,weight,top);
    for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
      // The coarse grid is one metre. Blend its samples across the opening.
      const X=Math.max(0,Math.min(28.99,(x+.5)*cube-.5)),Z=Math.max(0,Math.min(30.99,(z+.5)*cube-.5)),i=X|0,k=Z|0,f=X-i,g=Z-k,s=(i+k*30)*3;
      for(let c=0;c<3;c++)roof[(x+z*nx)*3+c]=(top[s+c]*(1-f)+top[s+3+c]*f)*(1-g)+(top[s+90+c]*(1-f)+top[s+93+c]*f)*g;
    }
    return roof;
  }
  const down=sunward.map(v=>-v);
  sweep(rooms,down,sunColor,above(down,sunColor,1),1);
  collect(rooms,rooms.direct,null,true);if(upper)collect(upper,upper.direct);
  function radiate(v,extra){
    for(let i=0;i<v.n;i++)if(v.id[i])for(let k=0,s=i*18,e=v.id[i]*18;k<18;k++,s++,e++)
      v.glow[e]=v.paint[e]*(v.direct[s]+v.light[s]+(extra?extra[s]:0))/PI;
  }
  for(const count of passes){
    radiate(rooms,lampLight);if(upper)radiate(upper);
    const set=directions(count);
    for(const d of set.list){
      outside(-d[0],-d[1],-d[2],shade);
      const r=above(d,shade,set.weight);
      if(upper&&!r)sweep(upper,d,shade,null,set.weight);
      sweep(rooms,d,shade,r,set.weight);
    }
    collect(rooms,rooms.light,set.total,count===passes.at(-1));if(upper)collect(upper,upper.light,set.total);
  }
  // Daylight indoors spans a hundred to one. Compress each cell's level, as
  // a camera's response would, and keep its colour and direction. A small
  // share of the mean stands in for the light scattered below cell size.
  const packed=new Uint32Array(nx*nz*ny*6),daylight=night?.62:skyColor[0]*.26+skyColor[1]*.66+skyColor[2]*.08;
  // A small diffuse sky term stands in for the long scattering tail beyond
  // three bounces. Keep the shadows above the night sensor's quantization.
  const tail=night?.0024:0;
  for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const at=(x+nx*(y+ny*z))*18,E=rooms.light;
    let R=0,G=0,B=0;
    for(let k=at;k<at+18;k+=3){
      R+=E[k]+=lampLight[k]+tail*.61;G+=E[k+1]+=lampLight[k+1]+tail;B+=E[k+2]+=lampLight[k+2]+tail*1.41;
    }
    const mean=(R*.26+G*.66+B*.08)/6+.001,share=(mean/daylight)**slope;
    const scale=daylight*lift*share/(1+(lift-1)*share)/mean;
    for(let f=0;f<6;f++){
      // Balanced for the mixed daylight of the rooms.
      const k=at+f*3,r=(E[k]*.86+R*.0233)*scale*.95,g=(E[k+1]*.86+G*.0233)*scale,b=(E[k+2]*.86+B*.0233)*scale*1.09;
      const peak=Math.min(60,Math.max(r,g,b,1e-5));
      let e=Math.max(-15,Math.floor(Math.log2(peak)))+1,m=2**(9-e);
      if(Math.round(peak*m)>511){e++;m/=2}
      packed[x+nx*(z+nz*(y+ny*f))]=(Math.min(511,Math.round(r*m))|Math.min(511,Math.round(g*m))<<9|Math.min(511,Math.round(b*m))<<18|(e+15)<<27)>>>0;
    }
  }
  if(night)return {room:packed,size:[nx,nz,ny*6]};
  // Note which open cells direct sun can reach. The shadow map alone lets it
  // through hairline joints. Spread the answer by two cells to cover the soft
  // rim of a sunbeam, stepping only where no surface lies in between.
  const reach=new Uint8Array(rooms.n),step=[1,nx,nx*ny],{id,cover}=rooms;
  for(let i=0;i<rooms.n;i++)if(rooms.direct[i*18+6]>.1*sunColor[0]*sunward[1])reach[i]=255;
  for(let pass=0;pass<2;pass++){
    const from=reach.slice();
    for(let i=0;i<rooms.n;i++)if(from[i])for(let f=0;f<6;f++){
      const j=i+(f&1?step[f>>1]:-step[f>>1]);
      // Leaving along +x meets faces turned to -x, and the reverse.
      if(j>=0&&j<rooms.n&&cover[id[i]*6+f]+cover[id[j]*6+(f^1)]<.5)reach[j]=255;
    }
  }
  return {shelter:occupancy(meshes,reach),room:packed,size:[nx,nz,ny*6]};
}

// Average reflectance of each painted surface, for light bounced off it.
function reflectance(map){
  const c=document.createElement('canvas');c.width=c.height=32;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(map.image,0,0,32,32);
  const p=ctx.getImageData(0,0,32,32).data,sum=[0,0,0];
  for(let i=0;i<p.length;i++)if(i%4<3)sum[i%4]+=(p[i]/255)**2.2/1024;
  return sum;
}

function lightJob(storey,i){
  const tints=new Map(),direction=sun.position.clone().normalize().toArray(),meshes=[];
  for(const m of storey.children){
    const lamp=m.name==='unlit',{map:image}=m.material;
    if(!lamp&&(m.material.transparent||m.material.isMeshBasicMaterial))continue;
    if(image&&!tints.has(image))tints.set(image,reflectance(image));
    meshes.push({data:m.geometry.attributes.position.data.array,index:m.geometry.index.array,lamp,tint:tints.get(image)??[1,1,1]});
  }
  return {meshes,level:i,sunward:direction,sunColor:sun.color.clone().multiplyScalar(sun.intensity).toArray(),
    skyColor:hemi.color.clone().multiplyScalar(hemi.intensity).toArray()};
}
