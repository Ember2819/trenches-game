/*@@include(stationery.js)*/
// Lived-in set dressing. Injected inside createMap, so every surface joins the
// storey's existing batches. Basins and wastebaskets extend into walking space.
function furnish(i) {
  const kept=seed;
  seed=Math.imul(i+1,0x2f6b45d3)^0x6d1a93c5;
  const enamel=0xdfe0d2,steel=0x8b928d,sheetPaper=0xeee5cc,wood=0x8b6748,darkWood=0x63462f;
  const teal=0x6d9a92,red=0xa8432f,blue=0x5b7c94,mustard=0xc79f50,card=0xb08c5f,linen=0xd8d2be;
  const cloths=[0x7d5a4a,0x5f7470,0x8d8065,0x59636e,0x93604a],spines=[0x7c3f33,0x3f6660,0xb08d4e,0x4c6076,0xc9bfa4,0x55503f];
  const DESK=.991;
  // The offline light baker uses this same builder without the gameplay module.
  const props=typeof fragileFittings==='function'?
    fragileFittings(group,batches,basis,quad,walls,()=>[ox,oz,Math.atan2(si,co)]):null;
  const vessel=(x,y,z,h,c,draw,kind)=>props?props.vessel(x,y,z,h,c,draw,kind):draw();
  // Rotate freely about any axis. Points come back in the active basis.
  function pose(x,y,z,yaw=0,pitch=0,roll=0) {
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z);
    const v=new T.Vector3();
    return (a,b,c)=>v.set(a,b,c).applyMatrix4(m).toArray();
  }
  function brick(f,x,y,z,w,h,d,c,m='solid',l=1) {
    const X=w/2,Y=h/2,Z=d/2,p=(a,b,k)=>f(x+a*X,y+b*Y,z+k*Z);
    const a=p(-1,-1,1),b=p(1,-1,1),u=p(1,1,1),v=p(-1,1,1),e=p(-1,-1,-1),g=p(1,-1,-1),q=p(1,1,-1),r=p(-1,1,-1);
    const A=w*.3,B=h*.3,D=d*.3,t=x*.4+y,s=l*.8;
    quad(m,c,a,b,u,v,A,B,t,z,s,l);quad(m,c,g,e,r,q,A,B,t,z,s,l);
    quad(m,c,b,g,q,u,D,B,t,z,s,l);quad(m,c,e,a,v,r,D,B,t,z,s,l);
    quad(m,c,v,u,q,r,A,D,t,z,l);quad(m,c,e,g,b,a,A,D,t,z,l*.6);
  }
  // Small fittings only draw faces that can come into view.
  let mounted=false;
  function slab(x,y,z,w,h,d,c=plaster,m='wall',angle=0,tilt=0,l=1,sides=3) {
    if(angle||tilt)return box(x,y,z,w,h,d,c,m,angle,tilt,l);
    const a=x-w/2,b=x+w/2,e=y-h/2,g=y+h/2,B=z-d/2,F=z+d/2,W=w*.28,V=h*.28,D=d*.28,U=x*.3+ox,t=y*.28;
    quad(m,c,[a,e,F],[b,e,F],[b,g,F],[a,g,F],W,V,U,t,l*.92,l);
    if(!mounted||B>.035)quad(m,c,[b,e,B],[a,e,B],[a,g,B],[b,g,B],W,V,U,t,l*.92,l);
    if(sides&1)quad(m,c,[a,e,B],[a,e,F],[a,g,F],[a,g,B],D,V,U,t,l*.8,l*.9);
    if(sides&2)quad(m,c,[b,e,F],[b,e,B],[b,g,B],[b,g,F],D,V,U,t,l*.8,l*.9);
    if(g<2.35)quad(m,c,[a,g,F],[b,g,F],[b,g,B],[a,g,B],W,D,U,t,l);
    if(e>.95)quad(m,c,[a,e,B],[b,e,B],[b,e,F],[a,e,F],W,D,U,t,l*.6);
  }
  const rod=(f,a,b,r,c,n=4)=>tube(f(...a),f(...b),r,c,'solid',n);
  // Quads arrive with one normal. Give the last one a normal and a shade at
  // every corner. The room light reads the final corner of each triangle, so
  // turn the first half to end where the second does and keep the pair even.
  function soften(mat,p,r,normals,shades) {
    const mx=(p[0]+r[0])*.5,mz=(p[2]+r[2])*.5,n=normals.length;
    const b=batches[mat][region(mat,ox+mx*co+mz*si,(p[1]+r[1])*.5,oz+mz*co-mx*si)];
    let k=(b.verts-n)*stride;
    for(let t=0;t<n;t++,k+=stride){
      const [x,y,z]=normals[t],l=shades?shades[t]:1;
      for(let e=3;e<6;e++)b.data[k+e]*=l;
      b.data[k+6]=x*co+z*si;b.data[k+7]=y;b.data[k+8]=z*co-x*si;
    }
    if(n===4){const a=b.count-6,j=b.verts-4;b.idx[a]=j+1;b.idx[a+1]=j+2;b.idx[a+2]=j;}
  }
  // Turned profile, bottom to top. An entry may carry its own colour.
  function lathe(x,y,z,profile,c,n=8,m='solid',glazed=false) {
    const ring=([r,h])=>{
      if(r<.0005){const tip=[x,y+h,z];return Array(n+1).fill(tip);}
      return Array.from({length:n+1},(_,k)=>[x+Math.sin(k*tau/n)*r,y+h,z+Math.cos(k*tau/n)*r]);
    };
    // Round the belly of the piece but keep its lips and shoulders crisp.
    const slope=profile.slice(1).map(([r,h],j)=>{
      const a=h-profile[j][1],b=profile[j][0]-r,l=Math.hypot(a,b)||1;return [a/l,b/l];
    });
    const blend=(a,b)=>{
      if(!b||a[0]*b[0]+a[1]*b[1]<.72)return a;
      const u=a[0]+b[0],v=a[1]+b[1],l=Math.hypot(u,v);return [u/l,v/l];
    };
    const turned=([a,b],k)=>[Math.sin(k*tau/n)*a,b,Math.cos(k*tau/n)*a];
    let lo=ring(profile[0]);
    for(let j=1;j<profile.length;j++){
      const hi=ring(profile[j]),col=profile[j][2]??c;
      const low=blend(slope[j-1],slope[j-2]),top=blend(slope[j-1],slope[j]);
      for(let k=0;k<n;k++){
        const sheen=glazed?(k===1?1.4:k===n-1?.61:.89):1;
        quad(m,col,lo[k],lo[k+1],hi[k+1],hi[k],.08,.08,k*.08,j*.1,.84*sheen,sheen);
        const ends=[turned(low,k),turned(low,k+1),turned(top,k+1),turned(top,k)];
        if(hi[k]===hi[k+1])ends.pop();
        soften(m,lo[k],hi[k+1],ends);
      }
      lo=hi;
    }
  }
  function sheet(m,c,fn,nu,nv,both=false,scale=.3) {
    const g=[];
    for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++)g.push(fn(u/nu,v/nv));
    for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){
      const k=v*(nu+1)+u,p=g[k],q=g[k+1],r=g[k+nu+2],s=g[k+nu+1];
      const l=.86+.14*Math.sin(u*2.4+v*1.7);
      quad(m,c,p,q,r,s,scale/nu,scale/nv,u*scale/nu,v*scale/nv,l);
      if(both)quad(m,c,q,p,s,r,scale/nu,scale/nv,u*scale/nu,v*scale/nv,l*.72);
    }
  }
  // Woven cotton and creased hide already sit on the stationery sheet, so all
  // the soft goods on a storey join its one draw. The last pair selects a span
  // of the cell. Leave the woven border off anything cut from plain cloth.
  const weave=[stationery.cotton,.19,.95],striped=[stationery.cotton,0,1],hide=[stationery.kraft,.17,1];
  const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const hump=(x,w)=>Math.exp(-x*x/(w*w));
  // A grid of points from lower left to upper right, seen from the front. A
  // fourth value on a point scales its light, for seams and resting contact.
  // Hollows darken and ridges catch light by how far each point stands from
  // its neighbours, so folds still read in rooms with no direct sun.
  function cloth([cell,left,right],c,nu,nv,fn,{wrap=false,back=false,depth=1,tile=1}={}) {
    const W=nu+1,g=[],normals=[],shades=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.push(fn(i/nu,j/nv,i,j));
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const p=g[j*W+i],row=j*W;
      const l=g[row+(i?i-1:wrap?nu-1:0)],r=g[row+(i<nu?i+1:wrap?1:nu)];
      const b=g[Math.max(0,j-1)*W+i],t=g[Math.min(nv,j+1)*W+i];
      const ax=r[0]-l[0],ay=r[1]-l[1],az=r[2]-l[2],bx=t[0]-b[0],by=t[1]-b[1],bz=t[2]-b[2];
      let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
      const d=Math.hypot(x,y,z);
      if(d>1e-9){x/=d;y/=d;z/=d;}else{x=z=0;y=1;}
      const rise=(a,b)=>a===p||b===p?0:
        ((a[0]+b[0]-2*p[0])*x+(a[1]+b[1]-2*p[1])*y+(a[2]+b[2]-2*p[2])*z)/(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])||1);
      normals.push([x,y,z]);
      shades.push((p[3]??1)*Math.min(1.13,Math.max(.46,1-depth*(rise(l,r)+rise(b,t)))));
    }
    // Long runs repeat the cell, mirrored so that it never shows a join.
    const U=k=>{const t=k*tile/nu%2;return left+(right-left)*(t>1?2-t:t);};
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const k=j*W+i,q=[k,k+1,k+W+1,k+W],tint=typeof c==='function'?c(i,j):c;
      const emit=(order,sign,dim,u,v)=>{
        const p=order.map(e=>g[e]);
        paperFace(cell,...p,tint,u,j/nv,v,(j+1)/nv);
        soften('signs',p[0],p[2],order.map(e=>normals[e].map(n=>n*sign)),order.map(e=>shades[e]*dim));
      };
      emit(q,1,1,U(i),U(i+1));
      if(back)emit([q[1],q[0],q[3],q[2]],-1,.72,U(i+1),U(i));
    }
  }
  // Spread rows and columns towards the edges, where padding turns over.
  const swell=t=>Math.sin((t-.5)*pi);
  function wire(points,r=.007,c=shadow) {
    for(let j=1;j<points.length;j++)tube(points[j-1],points[j],r,c,'solid',3);
  }
  const face=(m,c,x,y,z,w,h)=>quad(m,c,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],w*.3,h*.3,x*.3,y*.3);
  const mark=(c,x,z,w,d,y=.0135,a=0,m='ao')=>flat(m,c,x,z,w,d,y,a);

  // ---- Desk and shelf clutter. y is always the supporting surface. ----
  function leaf(x,y,z,a=0,c=sheetPaper,w=.21,d=.297,curl=.02) {
    const page=i===3?3:Math.abs((31*x+57*z)|0)%3;
    laidPage(x,y,z,a,c,page,w,d,curl);
  }
  function form(x,y,z,a=0,c=sheetPaper) {
    const page=rng()*3|0,w=rand(.2,.211),d=rand(.282,.298);
    laidPage(x,y+.002,z,a+rand(-.036,.036),c,page,w,d,rand(.002,.011));
  }
  function folders(x,y,z,n=5,a=0) {
    mark(0x28180b,x,z,.43,.53,y+.001,a);
    let h=y,X,Z,angle;
    for(let j=0;j<n;j++){
      const t=rand(.011,.026);
      X=x+rand(-.012,.012);Z=z+rand(-.011,.011);
      const c=pick([0xbd9b69,0xad8756,0x82988c,0xcbbd98]);
      angle=a+rand(-.09,.09);
      folio(X,h,Z,angle,t,c,j%3);
      h+=t;
    }
    form(X,h,Z,angle+rand(-.055,.055));
  }
  function mug(x,y,z,c=enamel,a=0) {
    vessel(x,y,z,.094,c,()=>{
      lathe(x,y,z,[[.036,0],[.041,.094],[.033,.068,0xc6c1b0],[0,.066,0x39271b]],c,7);
      const u=Math.sin(a),v=Math.cos(a),p=(r,h)=>[x+u*r,y+h,z+v*r];
      wire([p(.039,.078),p(.07,.053),p(.038,.024)],.006,c);
    },'ceramic');
  }
  function glassCup(x,y,z,full=true) {
    vessel(x,y,z,.075,0x9cb6ae,()=>{
      lathe(x,y,z,[[.024,0],[.021,.035],[.029,.075],[.022,.052,0xb4c1b4],[0,.05,full?0x7b401f:0x8f9b90]],full?0x9b6540:0xa3b0a6,6);
      lathe(x,y,z,[[.043,.001],[.049,.008],[0,.007]],0xd6d3c4,7);
    });
  }
  function bottle(x,y,z,h=.25,c=0x9ab4b5,cap=blue) {
    vessel(x,y,z,h,c,()=>{
      const r=h*.14;
      lathe(x,y,z,[[r*.89,0],[r,h*.06],[r,h*.31],[r,h*.35,enamel],[r,h*.55,blue],
        [r,h*.6,enamel],[r*.95,h*.7],[r*.4,h*.88],[r*.46,h*.9],[r*.46,h,cap],[0,h,cap]],c,7,'solid',true);
      // All markings stay in the breakable's own solid index range.
      const u=tau/7,band=(s,t)=>[x+s*r*Math.sin(u),y+t*h,z+r*(1-s+s*Math.cos(u))+.0006];
      for(const t of [.397,.448,.496])
        quad('solid',enamel,band(.14,t),band(.84,t),band(.84,t+.015),band(.14,t+.015));
    });
  }
  function pills(x,y,z,c=0xb6713c) {
    lathe(x,y,z,[[.021,0],[.021,.011],[.021,.038,0xd6c9a7],[.021,.05],[.023,.068,enamel],[0,.069,enamel]],c,5,'solid',true);
  }
  function carton(x,y,z,w,h,d,a=0,c=card) {
    const f=pose(x,y,z,a),p=(u,v,s)=>f(u*w/2,h*v,s*d/2);
    const A=p(-1,1,1),B=p(1,1,1),C=p(1,1,-1),D=p(-1,1,-1);
    const E=p(-1,0,1),F=p(1,0,1),G=p(1,0,-1),H=p(-1,0,-1);
    paperFace(stationery.tape,A,B,C,D,c);
    for(const q of [[E,F,B,A],[F,G,C,B],[G,H,D,C],[H,E,A,D]])
      paperFace(stationery.kraft,...q,c,0,0,1,1,.69,1);
    const l=(u,v)=>f(u*w,v*h,d*.5+.001);
    paperFace(stationery.label,l(-.41,.37),l(-.07,.37),l(-.07,.69),l(-.41,.69));
    // A return of packing tape hangs down from the seam in the lid.
    quad('solid',0x997040,l(-.096,.7),l(.095,.73),l(.095,1),l(-.096,1));
  }
  function deskLamp(x,y,z,a=0,c=0x567068) {
    const f=pose(x,y,z,a);
    lathe(x,y,z,[[.085,0],[0,.033]],c,8);
    rod(f,[0,.03,0],[-.07,.25,0],.009,steel);rod(f,[-.07,.25,0],[.12,.42,0],.009,steel);
    tube(f(.105,.45,0),f(.19,.335,0),.032,c,'solid',8,.088);
    tube(f(.16,.375,0),f(.186,.342,0),.026,0xe9dfbd,'solid',6);
    wire([f(-.06,.012,0),f(-.15,.007,-.06),f(-.17,.007,-.15)],.005);
  }
  function telephone(x,y,z,a=0,off=null,c=0xb9ad92) {
    const f=pose(x,y,z,a);
    const p=(u,h,v)=>f(u,h,v);
    quad('solid',c,p(-.1,.03,.11),p(.1,.03,.11),p(.1,.078,-.1),p(-.1,.078,-.1));
    quad('solid',c,p(-.11,0,.12),p(.11,0,.12),p(.1,.03,.11),p(-.1,.03,.11),1,1,0,0,.7);
    for(const s of [-1,1]){
      const e=[p(s*.11,0,s*.12),p(s*.11,0,-s*.11),p(s*.1,s>0?.078:.03,-s*.1-(s<0?-.01:0)),p(s*.1,s>0?.03:.078,s>0?.11:-.1)];
      quad('solid',c,...e,1,1,0,0,.65);
    }
    quad('solid',c,p(.11,0,-.11),p(-.11,0,-.11),p(-.1,.078,-.1),p(.1,.078,-.1),1,1,0,0,.6);
    const dial=(u,v)=>p(u,.032+(.11-v)*.2286,v);
    paperFace(stationery.phone,dial(-.015,.104),dial(.096,.104),dial(.096,-.09),dial(-.015,-.09));
    for(const v of [-.059,.072]){
      quad('solid',0x625344,dial(-.088,v+.022),dial(-.035,v+.022),dial(-.035,v-.022),dial(-.088,v-.022));
      for(const u of [-.091,-.032]){
        const a=dial(u,v+.02),b=dial(u,v-.02);
        quad('solid',c,a,b,[b[0],b[1]+.015,b[2]],[a[0],a[1]+.015,a[2]]);
      }
    }
    const g=off?pose(...off):pose(...p(-.062,.092,.004),a,.22);
    brick(g,0,.012,0,.036,.022,.17,c);
    for(const s of [-1,1])brick(g,0,-.006,s*.083,.044,.032,.046,c);
    if(off){
      const A=p(-.11,.02,.05),B=g(0,0,.1),n=11;
      const pts=Array.from({length:n+1},(_,k)=>{
        const t=k/n,h=Math.min(1,t*2.2),v=Math.max(0,t-.32)/.68;
        return [A[0]+(B[0]-A[0])*h+Math.sin(k*2.4)*.011,A[1]+(B[1]-A[1])*v,A[2]+(B[2]-A[2])*h];
      });
      wire(pts,.005,0x8a806c);
    }else wire([p(-.1,.02,.04),p(-.14,.007,.07),p(-.13,.007,-.02),p(-.1,.03,-.07)],.005,0x8a806c);
  }
  function openBook(x,y,z,a=0) {
    const f=pose(x,y,z,a);
    mark(0x18100a,x,z,.64,.48,y+.001,a);
    brick(f,0,.005,0,.44,.009,.31,0x623c30);
    // Continuous UVs over the gutter and the head and tail of the page block.
    for(const s of [-1,1]){
      const page=stationery.pages[i===3?3:s<0?0:2];
      const profile=[0,.034,.13,.28,.53,.84,1],rise=[.016,.025,.033,.037,.033,.023,.019];
      const edge=(u,v,h)=>f(s*u*.21,h,(.5-v)*.29);
      let h=rise[0];
      for(let j=1;j<profile.length;j++){
        const a=profile[j-1],b=profile[j];
        const H=rise[j]+(j===6?0:rand(-.001,.001));
        const A=edge(a,0,h),B=edge(b,0,H),C=edge(b,1,H),D=edge(a,1,h);
        const shade=.65+.35*Math.min(1,b*5);
        if(s===1)paperFace(page,A,B,C,D,white,a,0,b,1,shade);
        else paperFace(page,B,A,D,C,white,1-b,0,1-a,1,shade);
        const t=s===1?0:1;
        paperFace(stationery.edges,edge(a,t,.009),edge(b,t,.009),t?C:B,t?D:A,sheetPaper,a,0,b,1,.65,.92);
        paperFace(stationery.edges,edge(b,1-t,.009),edge(a,1-t,.009),t?A:D,t?B:C,sheetPaper,1-b,0,1-a,1,.65,.92);
        h=H;
      }
      paperFace(stationery.edges,edge(1,s<0?1:0,.009),edge(1,s<0?0:1,.009),
        edge(1,s<0?0:1,h),edge(1,s<0?1:0,h),sheetPaper);
    }
  }
  function pens(x,y,z) {
    lathe(x,y,z,[[.034,0],[.037,.095],[0,.03,shadow]],0x5b6a6c,6);
    for(let j=0;j<3;j++){
      const a=j*2.1+rng(),r=.05;
      tube([x+Math.sin(a)*.012,y+.03,z+Math.cos(a)*.012],[x+Math.sin(a)*r,y+rand(.14,.18),z+Math.cos(a)*r],.0045,pick([blue,red,0x3c3a36,mustard]),'solid',3);
    }
  }
  function photo(x,y,z,a=0) {
    const f=pose(x,y+.095,z,a,-.23);
    brick(f,0,0,0,.15,.19,.012,darkWood);
    portrait(f,.0075,.12,.16);
    rod(f,[0,.03,-.006],[0,-.085,-.09],.005,darkWood);
  }
  function portrait(f,z,w,h,c=0xc8b794) {
    const p=(u,v,k=0)=>f(u*w,v*h,z+k);
    quad('solid',c,p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5));
    quad('solid',pick([0x4e5450,0x6b4a3d,0x4b5a68]),p(-.36,-.5,.002),p(.36,-.5,.002),p(.17,-.08,.002),p(-.17,-.08,.002));
    const n=6,skin=0x9b7355;
    for(let j=0;j<n;j++){
      const pt=k=>p(Math.cos(k*tau/n)*.15,.12+Math.sin(k*tau/n)*.19,.003),b=pt(j+1);
      quad('solid',j>0&&j<3?0x36302a:skin,p(0,.12,.003),pt(j),b,b);
    }
  }
  function plant(x,y,z) {
    lathe(x,y,z,[[.07,0],[.1,.15],[.108,.152],[.108,.18],[.09,.178],[0,.16,0x4f3e2d]],0xa06045,9,'wall');
    for(let j=0;j<7;j++){
      const a=j*2.4+rng(),r=rand(.12,.24),h=rand(.2,.38),u=Math.sin(a),v=Math.cos(a);
      const p=(d,k,s)=>[x+u*d+v*s,y+k,z+v*d-u*s],c=pick([0x7c7548,0x8c7448,0x5d6a42]);
      const q=[p(.02,.16,0),p(r*.55,h,.026),p(r,h*rand(.5,.8),0),p(r*.55,h+.008,-.026)];
      quad('solid',c,...q);quad('solid',c,q[3],q[2],q[1],q[0]);
    }
  }
  function radio(x,y,z,a=0) {
    const f=pose(x,y,z,a);
    brick(f,0,.09,0,.31,.18,.085,0x5c4a3a,'wall');
    brick(f,.075,.09,.044,.115,.135,.006,0x2f2e2a);
    for(let j=0;j<5;j++)brick(f,.075,.045+j*.022,.049,.1,.006,.005,0x8d8672);
    quad('solid',0xcfbe8b,f(-.13,.115,.045),f(-.01,.115,.045),f(-.01,.15,.045),f(-.13,.15,.045));
    for(const s of [-.105,-.035])rod(f,[s,.062,.04],[s,.062,.06],.019,steel,8);
    rod(f,[-.14,.18,-.02],[-.33,.56,-.06],.0035,steel);
    rod(f,[-.12,.185,0],[.12,.185,0],.008,shadow);
  }
  function thermos(x,y,z,c=0x6b7f74) {
    lathe(x,y,z,[[.045,0],[.047,.2],[.047,.205,steel],[.036,.23,steel],[.038,.232,0xb23e2c],[.034,.29,0xb23e2c],[0,.292,0xb23e2c]],c,7);
  }
  function teaSet(x,y,z) {
    lathe(x,y,z,[[.17,.002],[.19,.016],[0,.01]],0xa9966c,11);
    lathe(x-.04,y+.012,z-.03,[[.045,0],[.066,.04],[.058,.1],[.03,.128],[.008,.145],[.011,.162],[0,.166]],steel,7);
    tube([x+.01,y+.065,z-.02],[x+.075,y+.135,z],.013,steel,'solid',5,.007);
    wire([[x-.09,y+.115,z-.045],[x-.14,y+.105,z-.06],[x-.135,y+.05,z-.06],[x-.1,y+.045,z-.045]],.007,0x4c4036);
    glassCup(x+.09,y+.012,z+.07);glassCup(x-.03,y+.012,z+.105,false);
  }
  function kidneyDish(x,y,z,a=0) {
    const f=pose(x,y,z,a);
    sheet('solid',0xbfc6c1,(u,v)=>{
      const t=(u-.5)*2.5,r=.105+(v-.5)*.1*Math.sqrt(Math.max(.05,1-(2*u-1)**4));
      return f(Math.sin(t)*r,.006+.032*Math.min(1,(2*Math.abs(v-.5))**2+(2*Math.abs(u-.5))**6),.1-Math.cos(t)*r);
    },6,3,true);
    for(let j=0;j<2;j++)rod(f,[-.05,.022+j*.006,-.015+j*.02],[.07,.045,-.005+j*.02],.0035,steel);
  }
  function gauze(x,y,z,a=0,tail=0) {
    const u=Math.sin(a),v=Math.cos(a);
    tube([x-v*.045,y+.031,z+u*.045],[x+v*.045,y+.031,z-u*.045],.03,linen,'solid',8);
    for(const s of [-1,1])tube([x+s*v*.044,y+.031,z-s*u*.044],[x+s*v*.047,y+.031,z-s*u*.047],.029,0xa99f88,'solid',6,.004);
    if(tail)sheet('solid',linen,(p,q)=>{
      const d=.02+q*tail,w=(p-.5)*.075,s=.05*Math.sin(q*5);
      return [x+u*d+v*(w+s),y+.004+.008*Math.abs(Math.sin(q*8)),z+v*d-u*(w+s)];
    },1,6,true);
  }
  // Folded in two, so each blanket shows a pair of rounded plies at the front.
  // They settle over the ones below and only the top one keeps its loft.
  function blanket(x,y,z,c,a=0,n=3) {
    mark(0x23170f,x,z,.69,.54,y+.001,a);
    const ply=[[-.029,-.016,.5],[-.019,.012,1],[-.002,-.004,.6],[.014,.014,1],[.03,-.014,1]];
    for(let j=0;j<n;j++){
      const h=.058,Y=y+h*(j+.5),k=j%2?c:pick(cloths),f=pose(x+rand(-.015,.015),Y,z+rand(-.015,.015),a+rand(-.06,.06));
      const lip=(t,q)=>{
        const e=2*t-1,[v,d]=ply[q],sag=(.004+.003*j)*e*e;
        return [e*(.221+.006*Math.sin(j*2.9+q*1.7+e)),v-(q>1?sag:0)+.0025*Math.sin(t*8+j*2+q),.156+d+.007*Math.sin(t*6+j*2.3+q*.4)-.01*e**6];
      };
      const turned=j%2,lid=j===n-1;
      cloth([stationery.fold,turned?1:0,turned?0:1],k,5,4,(t,v,i,q)=>[...f(...lip(t,q)),ply[q][2]]);
      cloth([stationery.cotton,turned?1:0,turned?0:1],k,lid?5:1,lid?3:1,(t,v)=>{
        const p=lip(t,4);
        return [...f(p[0],p[1]+(lid?.013*Math.sin(v*pi)*(1-(2*t-1)**4)+.003*Math.sin(t*11+v*5):-.001),p[2]+(-.166-p[2])*v),v?1:.95];
      });
      const back=(s,q)=>f(s*.221,ply[q][0],-.166),front=(s,q)=>f(...lip((s+1)/2,q));
      for(let q=0;q<4;q++)for(const s of [-1,1]){
        const p=[front(s,q),back(s,q),back(s,q+1),front(s,q+1)],l=[.5,.78,.66,.86][q];
        paperFace(stationery.fold,...(s>0?p:[p[1],p[0],p[3],p[2]]),k,0,q/4,.4,(q+1)/4,l,l+.12);
      }
      paperFace(stationery.fold,back(1,0),back(-1,0),back(-1,4),back(1,4),k,0,0,1,1,.55,.86);
    }
  }
  // A stuffed cover. Corners keep their points while the sides draw in, the
  // filling settles to the bottom and the top edge stays dented by a hand.
  function cushion(x,y,z,yaw,pitch,c,w=.42,h=.4,t=.07) {
    const f=pose(x,y,z,yaw,pitch);
    for(const s of [-1,1]){
      const n=s>0?6:3;
      cloth(weave,c,n,n,(u,v)=>{
        const a=swell(u),b=swell(v),fill=((1-a**4)*(1-b**4))**.5;
        const chop=s>0?hump(a,.5)*Math.max(0,b)**2:0;
        return [...f(s*a*w*.5*(1-.065*(1-b*b)),(b*(1-.05*(1-a*a))*.5-.055*chop)*h,
          s*(fill*t*(1.1-.24*b-.42*chop)+.003)),fill<.01?.68:1];
      });
    }
  }
  function helmet(x,y,z,c=0x6b6750) {
    lathe(x,y,z,[[.145,0],[.15,.03],[.135,.1],[.095,.152],[.045,.176],[0,.18]],c,10,'wall');
    wire([[x-.13,y+.02,z+.05],[x-.1,y+.006,z+.17],[x+.02,y+.006,z+.2],[x+.12,y+.02,z+.07]],.007,0x3f3a30);
  }
  function jerrycan(x,y,z,a=0,c=0x6f7752) {
    const f=pose(x,y,z,a);
    brick(f,0,.19,0,.3,.38,.15,c,'wall');brick(f,-.02,.395,0,.22,.035,.13,c,'wall');
    for(const s of [-1,1])for(const t of [-1,1])rod(f,[-.11*s,.08+.02*t,.079],[.11*s,.29,.079],.008,c,3);
    for(const u of [-.09,.02])rod(f,[u,.4,0],[u,.445,0],.009,c);
    rod(f,[-.1,.447,0],[.03,.447,0],.013,c,5);rod(f,[.1,.4,0],[.125,.45,0],.025,shadow,7);
  }
  function suitcase(x,y,z,a=0,c=0xa58a74,lean=0) {
    const f=pose(x,y,z,a,lean);
    // Fibreboard under creased hide, bowed out by whatever was packed.
    for(const s of [-1,1]){
      cloth(hide,c,4,3,(u,v)=>{
        const q=swell(u),b=swell(v),e=((1-q**6)*(1-b**6))**.5;
        return [...f(s*q*.31,.21+b*.21,s*(.076+.016*e)),e<.01?.6:1];
      });
      const X=s*.31,p=[f(X,0,s*.076),f(X,0,-s*.076),f(X,.42,-s*.076),f(X,.42,s*.076)];
      paperFace(stationery.kraft,...p,c,.17,0,.6,1,.55,.85);
    }
    paperFace(stationery.kraft,f(-.31,.42,.076),f(.31,.42,.076),f(.31,.42,-.076),f(-.31,.42,-.076),c,.17,0,1,.4);
    for(const s of [-1,1]){brick(f,s*.19,.21,0,.045,.425,.189,0x4a3428);brick(f,s*.19,.34,.097,.055,.04,.012,mustard);}
    for(const s of [-1,1])rod(f,[s*.07,.415,0],[s*.06,.46,0],.01,shadow);
    rod(f,[-.07,.46,0],[.07,.46,0],.014,shadow,5);
  }
  function shoes(x,z,a=0,c=0x5a4334,y=0) {
    for(const s of [-1,1]){
      const f=pose(x+Math.cos(a)*s*.065,y+.002,z-Math.sin(a)*s*.065,a+s*rand(.02,.2));
      brick(f,0,.011,0,.082,.022,.25,0x37312a);
      const ring=[[-.115,.085,.034],[-.02,.082,.037],[.035,.05,.04],[.095,.036,.035],[.122,.022,.018]];
      for(let j=0;j<4;j++){
        const p=ring[j],q=ring[j+1];
        for(const e of [-1,1]){
          const L=[f(e*p[2],.022,p[0]),f(e*q[2],.022,q[0]),f(e*q[2]*.6,q[1],q[0]),f(e*p[2]*.6,p[1],p[0])];
          quad('solid',c,...(e<0?L:[L[1],L[0],L[3],L[2]]),1,1,0,0,.65,1);
        }
        quad('solid',j?c:0x2b2621,f(-p[2]*.6,p[1],p[0]),f(-q[2]*.6,q[1],q[0]),f(q[2]*.6,q[1],q[0]),f(p[2]*.6,p[1],p[0]));
      }
      quad('solid',c,f(.034,.022,-.115),f(-.034,.022,-.115),f(-.02,.085,-.115),f(.02,.085,-.115),1,1,0,0,.7);
    }
  }
  function chair(x,y,z,yaw,pitch,roll,c=0x557168) {
    const f=pose(x,y,z,yaw,pitch,roll),q=.022;
    brick(f,0,.45,0,.42,.035,.4,c,'wall');brick(f,0,.79,-.215,.4,.25,.028,c,'wall');
    for(const s of [-1,1]){
      rod(f,[s*.21,0,.2],[s*.17,.44,.15],.013,iron);rod(f,[s*.22,0,-.24],[s*.185,.9,-.225],.013,iron);
      rod(f,[s*.2,.16,.18],[s*.215,.16,-.235],.009,iron);
    }
    rod(f,[-.2,.16,-.235],[.2,.16,-.235],.009,iron);
  }
  function bin(x,z,c=0x5d6b67) {
    solid(x,z,.25,.25,.30);
    mark(0x140e09,x,z,.46,.46,.0105);
    lathe(x,.002,z,[[.1,0],[.135,.29],[.142,.305],[.105,.12,shadow],[0,.1,shadow]],c,9);
    for(let j=0;j<2;j++)crumple(x+rand(-.05,.05),.2+j*.035,z+rand(-.05,.05),.05);
  }
  function crumple(x,y,z,s=.045,c=sheetPaper) {
    const n=4,ring=Array.from({length:n},(_,k)=>[x+Math.sin(k*tau/n)*s*rand(.7,1.1),y+s*rand(.35,.75),z+Math.cos(k*tau/n)*s*rand(.7,1.1)]);
    const top=[x+rand(-.3,.3)*s,y+s*1.45,z+rand(-.3,.3)*s],low=[x,y-.002,z];
    for(let k=0;k<n;k++){const a=ring[k],b=ring[(k+1)%n];quad('solid',c,a,b,top,top,1,1,0,0,rand(.7,1));quad('solid',c,b,a,low,low,1,1,0,0,.55);}
  }
  function casings(x,z,n,r=.7) {
    for(let j=0;j<n;j++){
      const a=rng()*tau,d=r*Math.sqrt(rng()),t=rng()*tau,X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
      tube([X,.009,Z],[X+Math.cos(t)*.045,.009,Z+Math.sin(t)*.045],.0075,0xc99a4c,'solid',4,.006);
    }
  }
  function shards(x,z,w,d,n,c=0x9db5b0) {
    for(let j=0;j<n;j++){
      const X=x+rand(-.5,.5)*w,Z=z+rand(-.5,.5)*d,a=rng()*tau,s=rand(.025,.1);
      const p=(t,r,y)=>[X+Math.sin(t)*r,y,Z+Math.cos(t)*r],tip=p(a+4.1,s,.012);
      quad('solid',c,p(a,s,.012),p(a+1.6,s*rand(.3,.9),.016),tip,tip,1,1,0,0,rand(.7,1.25));
    }
  }
  // Broken-up brown smears rather than fresh pools.
  function smear(points,w=.42,c=0x33150f) {
    for(let j=1;j<points.length;j++){
      const [a,b]=points[j-1],[p,q]=points[j],dx=p-a,dz=q-b;
      mark(c,(a+p)/2,(b+q)/2,Math.hypot(dx,dz)*1.18,w*rand(.4,.75),.0137+j*.0001,Math.atan2(-dz,dx));
      for(let k=0;k<3;k++){const t=rng();mark(c,a+dx*t+rand(-.3,.3),b+dz*t+rand(-.3,.3),rand(.06,.3),rand(.05,.16),.0137+j*.0001,rng()*pi);}
    }
  }
  function footprints(x,z,a,n,c=0x3b3024) {
    const u=Math.sin(a),v=Math.cos(a);
    for(let j=0;j<n;j++){
      const s=j%2?.09:-.09,X=x+u*j*.36+v*s,Z=z+v*j*.36-u*s;
      mark(c,X+u*.06,Z+v*.06,.13,.21,.0135,a);mark(c,X-u*.085,Z-v*.085,.1,.11,.0135,a);
    }
  }

  // ---- Wall fittings. Local z=0 is the plaster, +z faces the room. ----
  const at=(x,z,a,fn)=>{mounted=true;basis(x,z,a,fn);mounted=false;};
  function frame(u,y,w,h,kind=0,roll=0,c=darkWood) {
    const f=pose(u,y,.016,0,0,roll),p=(a,b,k=0)=>f(a*w/2,b*h/2,.0135+k);
    brick(f,0,0,0,w+.05,h+.05,.024,c,'wall');
    props?.pane('picture',p(0,0,.012),w,h,roll);
    if(kind===0){portrait(f,.0135,w,h);return;}
    const R=(col,a,b,r,s,k)=>quad(k?'solid':'wall',col,p(a,b,k),p(r,b,k),p(r,s,k),p(a,s,k),w*.4,h*.4,u,y);
    if(kind===1){ // hills above a pale town
      R(0xa9bdb6,-1,-1,1,1,0);
      quad('wall',0x7f8c70,p(-1,-1,.002),p(1,-1,.002),p(1,.12,.002),p(-1,-.25,.002),.2,.2,u,y);
      quad('solid',0x5f7059,p(-1,-1,.004),p(1,-1,.004),p(1,-.52,.004),p(-1,-.18,.004));
      for(let j=0;j<5;j++)R(j%2?0xd8c6a2:0xc3a67c,-.62+j*.22,-.5,-.45+j*.22,rand(-.22,.06),.006);
    }else if(kind===2){ // evacuation plan
      R(0xe2ddc8,-1,-1,1,1,0);
      for(const v of [-.62,-.1,.55])R(0x47605a,-.85,v,.85,v+.035,.002);
      for(const v of [-.85,-.3,.28,.82])R(0x47605a,v,-.62,v+.025,.585,.002);
      R(0x4e8c62,-.75,.18,.45,.25,.004);R(0x4e8c62,.39,-.42,.45,.25,.004);
      const e=p(.42,-.58,.004);quad('solid',0x4e8c62,e,p(.53,-.4,.004),p(.31,-.4,.004),p(.31,-.4,.004));
      R(red,-.79,.16,-.71,.28,.005);R(red,-.85,.72,.2,.86,.002);
    }else{ // embroidered calligraphy
      R(0x3b554d,-1,-1,1,1,0);R(0xc6a557,-.9,-.85,.9,-.8,.002);R(0xc6a557,-.9,.8,.9,.85,.002);
      for(let j=0;j<6;j++){const s=-.68+j*.25;R(0xd9c07c,s,-.3+.12*Math.sin(j*4),s+.065,.35+.2*Math.sin(j*7),.002);R(0xd9c07c,s-.05,-.32+.12*Math.sin(j*4),s+.16,-.2+.12*Math.sin(j*4),.002);}
    }
    if(rng()<.5){ // cracked glazing
      let a=p(rand(-.5,.5),1,.008);
      for(let j=0;j<3;j++){const b=p(rand(-.6,.6),.45-j*.65,.008);wire([a,b],.0022,0xe3e8df);a=b;}
    }
  }
  const flyer=(...args)=>paperLayer(()=>drawFlyer(...args));
  function drawFlyer(u,y,roll=0,person=true,c=sheetPaper) {
    const f=pose(u,y,.004,0,0,roll);
    sheet('solid',c,(s,t)=>f((s-.5)*.21,(t-.5)*.3,.022*(1-t)**3*s),2,3);
    const L=(a,b,w,h,k)=>quad('solid',k,f(a,b,.0045),f(a+w,b,.0045),f(a+w,b+h,.0045),f(a,b+h,.0045));
    L(-.085,.108,.17,.022,red);
    if(person){const g=(a,b,k)=>f(a,b+.035,k+.0045);portrait(g,0,.095,.12,0xb7ab93);}
    for(let j=0;j<(person?1:4);j++)L(-.085,(person?-.055:.07)-j*.035,rand(.1,.17),.008,0x5f5b51);
  }
  const drawing=(...args)=>paperLayer(()=>drawPicture(...args));
  function drawPicture(u,y,roll=0) {
    const f=pose(u,y,.005,0,0,roll),L=(a,b,w,h,k,z=.002)=>quad('solid',k,f(a,b,z),f(a+w,b,z),f(a+w,b+h,z),f(a,b+h,z));
    L(-.15,-.105,.3,.21,sheetPaper,0);L(-.15,-.105,.3,.035,0x7d9c5b);
    L(-.05,-.07,.1,.075,pick([0xc96b4b,0xd2a34f,0x6f93ad]));L(-.015,-.07,.03,.045,0x6b4a35,.004);
    const t=f(0,.055,.004);quad('solid',0x9a3d33,f(-.065,.005,.004),f(.065,.005,.004),t,t);
    for(let j=0;j<6;j++){const r=k=>f(.105+Math.cos(k*tau/6)*.022,.065+Math.sin(k*tau/6)*.022,.003),b=r(j+1);quad('solid',0xe0b23c,f(.105,.065,.003),r(j),b,b);}
    for(const s of [-.11,-.085]){L(s,-.07,.012,.045,pick([blue,red,mustard]),.004);L(s+.001,-.025,.01,.013,0x9b7355,.004);}
    L(-.02,.085,.04,.026,0xc9bd92,.006);
  }
  function clock(u,y) {
    tube([u,y,-.005],[u,y,.05],.16,0x4b524d,'solid',14);
    const n=14,p=(r,k,z)=>[u+Math.cos(k*tau/n)*r,y+Math.sin(k*tau/n)*r,z];
    for(let j=0;j<n;j++){const b=p(.14,j+1,.053);quad('solid',enamel,[u,y,.053],p(.14,j,.053),b,b);}
    const hand=(a,r,w,c)=>{const s=Math.sin(a),k=Math.cos(a);quad('solid',c,[u-k*w,y+s*w,.057],[u+k*w,y-s*w,.057],[u+s*r+k*w*.4,y+k*r-s*w*.4,.057],[u+s*r-k*w*.4,y+k*r+s*w*.4,.057]);};
    hand(tau*(4.28/12),.075,.008,shadow);hand(tau*(17/60),.115,.005,shadow);hand(2.9,.11,.0025,red);
    for(let j=0;j<12;j++){const a=j*tau/12,s=Math.sin(a),k=Math.cos(a),w=.0035,A=.116,B=.132;quad('solid',shadow,[u+s*A-k*w,y+k*A+s*w,.055],[u+s*A+k*w,y+k*A-s*w,.055],[u+s*B+k*w,y+k*B-s*w,.055],[u+s*B-k*w,y+k*B+s*w,.055]);}
  }
  function outlet(u,y=.38,burnt=false) {
    if(burnt)panel('ao',0x15100c,u,y+.17,.0135,.42,.75);
    slab(u,y,.012,.15,.085,.018,burnt?0x7b7264:enamel,'solid');
    for(const s of [-1,1]){face('solid',0x9d9a8c,u+s*.036,y,.022,.052,.052);for(const t of [-1,1])face('solid',shadow,u+s*.036+t*.011,y,.0235,.008,.014);}
  }
  function lightSwitch(u,y=1.42) {
    slab(u,y,.008,.082,.12,.016,enamel,'solid');slab(u,y,.019,.03,.05,.012,0xbfb9a5,'solid',0,0);
    panel('ao',0x2b2119,u,y,.0035,.32,.38);
  }
  function bracketShelf(u,y,w,d=.24,c=wood) {
    slab(u,y-.014,d/2,w,.028,d,c);
    props?.shelf(u,y,w,d);
    for(const s of [-1,1]){face('solid',iron,u+s*w*.37,y-.13,.012,.03,.22);tube([u+s*w*.37,y-.22,.018],[u+s*w*.37,y-.03,d*.82],.01,iron,'solid',3);}
  }
  function books(u,y,w,deep=.18,z=.115,tall=1) {
    let x=u-w/2,last=0,front=0;
    while(x<u+w/2-.05){
      if(rng()<.09){x+=rand(.05,.13);last=0;continue;}
      const t=rand(.065,.115)*Math.sqrt(tall),h=rand(.2,.29)*tall,tip=rng()<.1?.17:0;
      const k=rng()*6|0,archive=tall>1;
      const labelled=!tip&&archive&&rng()<.4;
      const book=!archive||(!labelled&&t<.085),idx=book?6+(k&1):k;
      const color=[0x54837c,0x8b5144,0x4d6b84,0x695e4a,0xc6a369,0xbcaf8d,0x844a38,0x406254][idx];
      const F=z+deep/2+(archive?.022:0)+.009*Math.sin(19*x+11*y),B=F-deep-.016;
      const c=Math.cos(tip),s=Math.sin(tip);
      const p=(a,b,d)=>[x+c*a+s*b,y+s*(t-a)+c*b,d];
      const A=p(0,0,F),C=p(t,0,F),D=p(t,h,F),E=p(0,h,F),G=p(t,h,B),J=p(0,h,B);
      paperFace(stationery.spines[idx],A,C,D,E,white,0,0,1,1,.71,1);
      paperFace(stationery.binding,J,E,D,G,book?plaster:white);
      if(last<h||front<F||tip)paperFace(stationery.kraft,p(0,0,B),A,E,J,color,1,0,0,1,.56,.88);
      paperFace(stationery.kraft,C,p(t,0,B),G,D,color,0,0,1,1,.56,.88);
      last=tip?0:h;front=F;x+=t+(tip?h*.17:.002);
    }
  }
  function drugs(u,y,w,z=.11) {
    for(let x=u-w/2+.05;x<u+w/2-.04;){
      const k=rng(),t=rand(.08,.19);
      if(k<.27){x+=rand(.07,.2);continue;}
      if(k<.45)pills(x+.02,y,z+rand(-.03,.05),pick([0xb6713c,0xd8d6c6,0x597c86]));
      else if(k<.55){
        const a=x+.03;
        vessel(a,y,z,.166,0x75543a,()=>lathe(a,y,z,[[.03,0],[.03,.11],[.012,.135],[.014,.165,enamel],[0,.166,enamel]],0x75543a,6));
      }
      else {
        const h=rand(.07,.19),c=pick([enamel,0xc9d2c9,0xd9cfae,0xa9bbb9]);
        const a=rng()<.3?rand(-.14,.14):0;
        const f=pose(x+t/2,y,z,a),d=.065,X=t/2;
        const A=f(-X,0,d),B=f(X,0,d),C=f(X,h,d),D=f(-X,h,d),E=f(-X,h,-d),F=f(X,h,-d);
        paperFace(stationery.packs[rng()*3|0],A,B,C,D,c);
        paperFace(stationery.kraft,f(-X,0,-d),A,D,E,c);
        paperFace(stationery.kraft,B,f(X,0,-d),F,C,c);
        paperFace(stationery.kraft,D,C,F,E,c);
      }
      x+=t+rand(.01,.07);
    }
  }
  // Hung by its loop. The shoulders droop, the front falls open and the hem
  // gathers into folds. Rows run from the hem up to the collar.
  function coat(u,y,c,long=.95) {
    tube([u,y,-.002],[u,y+.018,.07],.008,steel,'solid',4);
    const half=[.232,.222,.207,.198,.19,.125,.045],body=[.1,.1,.094,.1,.098,.07,.034];
    const drop=[long,.78*long,.53*long,.29,.155,.066,.012],k=u*7;
    cloth(weave,c,8,6,(s,t,i,j)=>{
      const a=2*s-1,loose=drop[j]/long,open=i===4&&j<5;
      const fold=Math.sin(a*8.5+k)*(.004+.019*loose);
      return [u+a*half[j]+.013*Math.sin(drop[j]*6+k)*loose,
        y-drop[j]-(j===4||j===5?.046*a*a:0)-(j?0:.016*Math.sin(s*8+k)),
        .012+Math.sqrt(Math.max(0,1-a*a))*body[j]+(Math.abs(a)<1?fold:0)-(open?.03:0),
        open?.5:Math.abs(a)===1?.66:1];
    });
    for(const s of [-1,1]){
      const arm=[[.206,.63,.082,.04],[.232,.47,.07,.047],[.222,.29,.06,.053],[.184,.155,.052,.054],[.12,.083,.045,.03]];
      cloth(weave,c,8,4,(v,t,i,j)=>{
        const [a,d,z,r]=arm[j],q=v*tau,R=r*(1+.12*Math.sin(j*2.3+q*2+k));
        return [u+s*a+Math.sin(q)*R,y-(j>2?d:d*(.5+.53*long)),z+Math.cos(q)*R*.9,s*Math.sin(q)<-.6?.62:j?1:.8];
      },{wrap:true});
    }
    cloth(weave,c,6,2,(s,t,i,j)=>{
      const q=(s-.5)*3,r=[.098,.066,.054][j];
      return [u+Math.sin(q)*r,y-[.125,.055,.036][j]-(j?0:.03*Math.cos(q)),.03+Math.cos(q)*r,j===2?.6:1];
    });
  }
  function hooks(u,y,n,items) {
    slab(u,y,.012,n*.27,.085,.022,darkWood);
    for(let j=0;j<n;j++){
      const x=u+(j-(n-1)/2)*.27;
      if(items[j])coat(x,y,items[j],rand(.72,1.02));
      else tube([x,y-.01,.02],[x,y+.022,.075],.008,steel,'solid',4);
    }
  }
  function radiator(u,w=1.3) {
    const n=Math.round(w/.13);
    for(let j=0;j<n;j++){
      const x=u+(j-(n-1)/2)*.13;
      slab(x,.46,.085,.1,.56,.095,j%5===2?0xb09a7e:0xc4bda8,'wall',0,0,1,j?j===n-1?2:0:1);
    }
    for(const y of [.235,.68])tube([u-w/2-.04,y,.075],[u+w/2+.06,y,.075],.021,0xb7b09c,'solid',3);
    tube([u+w/2+.05,.235,.075],[u+w/2+.05,.01,.075],.015,rust,'solid',5);
    tube([u+w/2+.05,.24,.075],[u+w/2+.05,.24,.15],.026,red,'solid',6);
    mark(0x412a17,u+w/2-.02,.16,.55,.36,.0125,.2,'ao');
  }
  function airCon(u,y=2.62,c=0xd5d0bc) {
    panel('ao',0x3b2b1d,u+.24,y-.72,.0125,.44,1.25);
    slab(u,y,.11,.92,.29,.21,c);
    for(let j=0;j<4;j++)slab(u,y-.055-j*.025,.218,.82,.008,.012,0x6b685d,'solid');
    slab(u+.01,y-.165,.19,.84,.012,.095,0xb9b39f,'solid',0,.045);
    face('solid',0x6a8b85,u+.34,y+.06,.2175,.1,.03);
    tube([u-.46,y+.05,.08],[u-.58,y+.05,.08],.026,0xb1ab98,'solid',6);
    tube([u-.58,y+.05,.08],[u-.58,3.49,.08],.026,0xb1ab98,'solid',6);
  }
  function whiteboard(u,y,w=1.55,h=.95) {
    slab(u,y,.02,w+.06,h+.06,.035,steel,'solid');face('solid',0xdadcd0,u,y,.0395,w,h);
    const L=(a,b,r,s,c,z=.0415)=>quad('solid',c,[u+a*w,y+b*h,z],[u+r*w,y+b*h,z],[u+r*w,y+s*h,z],[u+a*w,y+s*h,z]);
    for(let j=0;j<5;j++)L(-.46,-.38+j*.17,.46,-.374+j*.17,0x7c8a88);
    for(let j=0;j<4;j++)L(-.46+j*.24,-.38,-.457+j*.24,.42,0x7c8a88);
    for(let r=0;r<5;r++)for(let k=0;k<4;k++){
      if(rng()<.28)continue;
      const a=-.44+k*.24,b=-.32+r*.165;
      L(a,b,a+rand(.07,.18),b+.018,pick([0x35516f,0x8f352c,0x3d4240]),.043);
      if(rng()<.5)L(a,b-.045,a+rand(.04,.13),b-.032,0x35516f,.043);
    }
    slab(u,y-h/2-.035,.055,w*.5,.014,.07,steel,'solid');
    for(let j=0;j<3;j++)tube([u-.2+j*.15,y-h/2-.018,.06],[u-.09+j*.15,y-h/2-.018,.068],.0095,[blue,red,0x35332f][j],'solid',5);
  }
  function lightbox(u,y,on=true) {
    slab(u,y,.035,.98,.56,.07,0x8f9690);
    for(const s of [-1,1]){
      const lit=on&&s<0;
      props?.pane('film',[u+s*.235,y,.078],.44,.48);
      face(lit?'unlit':'solid',lit?0xaec9cc:0x8c9692,u+s*.235,y,.0715,.44,.48);
      const x=u+s*.235,z=.074,film=lit?0x2b3b40:0x232a2b,bone=lit?0x87a3a7:0x59686a,m=lit?'unlit':'solid';
      if(s>0&&!on)continue;
      face(m,film,x,y,z,.34,.42);face(m,bone,x,y,z+.002,.024,.36);
      for(let j=0;j<5;j++)for(const t of [-1,1]){
        const Y=y+.13-j*.055,k=.085+.012*j;
        const q=[[x+t*.012,Y,z+.002],[x+t*k,Y+.012,z+.002],[x+t*k,Y+.022,z+.002],[x+t*.012,Y+.012,z+.002]];
        quad(m,bone,...(t>0?q:[q[1],q[0],q[3],q[2]]));
        const r=[[x+t*k,Y+.012,z+.002],[x+t*(k+.042),Y-.03,z+.002],[x+t*(k+.048),Y-.022,z+.002],[x+t*k,Y+.022,z+.002]];
        quad(m,bone,...(t>0?r:[r[1],r[0],r[3],r[2]]));
      }
    }
    wire([[u+.42,y-.28,.03],[u+.44,y-.55,.012],[u+.4,y-.8,.02]],.007,0x8b897c);
  }
  function sink(u) {
    solid(u,.153,.50,.254,.18,.72);
    // Splash tiles, basin, mirror, tap and trap.
    face('solid',0x6f736a,u,1.33,.0115,.78,.44);
    for(let j=0;j<4;j++)for(let k=0;k<2;k++)if(j!==3||k)face('solid',pick([0xa3aca1,0x97a298,0xadb2a4]),u-.29+j*.193,1.22+k*.215,.015,.18,.2);
    const X=.25,D=.25,y=.9,r=(k,h,s)=>[[u-X*k,h,.03+D*(1-s)],[u+X*k,h,.03+D*(1-s)],[u+X*k,h,.03+D*s],[u-X*k,h,.03+D*s]];
    const lip=r(1,y,1),low=r(.62,y-.17,.72),inn=r(.84,y,.92),well=r(.55,y-.11,.72);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      // Rings run anticlockwise from the back edge when seen from above.
      quad('wall',enamel,low[k],low[j],lip[j],lip[k],.1,.05,0,0,.6,.95);
      quad('solid',enamel,lip[k],lip[j],inn[j],inn[k]);
      quad('solid',0xb9b7a6,inn[k],inn[j],well[j],well[k],1,1,0,0,.9,.6);
    }
    quad('solid',0x82796a,well[3],well[2],well[1],well[0]);
    tube([u,y+.01,.07],[u,y+.15,.07],.012,steel,'solid',6);wire([[u,y+.15,.07],[u,y+.17,.11],[u,y+.13,.15]],.011,steel);
    for(const s of [-1,1])tube([u+s*.09,y,.07],[u+s*.09,y+.045,.07],.017,steel,'solid',6);
    wire([[u,y-.16,.14],[u,y-.34,.14],[u,y-.38,.12],[u,y-.3,.06],[u,y-.3,.01]],.019,0x9b9a8c);
    props?.pane('mirror',[u,1.86,.029],.48,.51);
    slab(u,1.86,.012,.5,.54,.018,0x6d7770,'solid');face('solid',0x82979a,u-.03,1.86,.0225,.42,.5);
    quad('solid',0xa9bab8,[u+.02,1.61,.0245],[u+.1,1.61,.0245],[u+.2,2.11,.0245],[u+.12,2.11,.0245]);
    wire([[u-.24,1.95,.025],[u-.05,1.84,.025],[u+.08,1.93,.025],[u+.23,1.75,.025]],.0025,0xd9e0da);
    panel('ao',0x4b3a28,u,.62,.0125,.7,.8);
  }
  function dispenser(u,y=1.38,c=enamel) {
    slab(u,y,.055,.14,.24,.09,c,'solid');face('solid',0x51706d,u,y+.03,.1015,.09,.06);
    slab(u,y-.135,.07,.05,.03,.05,blue,'solid');
  }
  function gloves(u,y=1.5) {
    for(let j=0;j<3;j++){
      slab(u,y+j*.13,.05,.24,.12,.09,[0xc6d3cf,0x87a7ab,0xd2c9ab][j],'solid');
      face('solid',0x3f4b4c,u,y+j*.13,.0965,.13,.045);
    }
    quad('solid',0x86a9bb,[u-.03,y-.06,.112],[u+.035,y-.075,.12],[u+.025,y+.01,.098],[u-.03,y+.01,.098]);
    slab(u+.24,y-.05,.075,.15,.2,.13,0xc7a53c,'solid');slab(u+.24,y+.063,.075,.155,.026,.135,red,'solid');
  }
  function gasPanel(u,y=1.5) {
    slab(u,y,.035,1.35,.2,.065,0xb9c0b4);slab(u,y+.115,.045,1.38,.025,.09,steel,'solid');
    for(let j=0;j<3;j++){
      const x=u-.5+j*.17;
      tube([x,y,.065],[x,y,.095],.034,[enamel,0x394a4b,mustard][j],'solid',6);
      face('solid',[0xd8d9ca,0x67757a,0xdcb95c][j],x,y,.0955,.036,.036);
    }
    for(let j=0;j<2;j++){face('solid',enamel,u+.08+j*.14,y,.069,.1,.1);for(const s of [-1,1])face('solid',shadow,u+.08+j*.14+s*.019,y,.0705,.012,.018);}
    tube([u+.5,y-.02,.09],[u+.5,y-.2,.09],.03,0xa3b9b4,'solid',8,.034);
    wire([[u-.5,y,.1],[u-.52,y-.2,.13],[u-.3,y-.42,.11],[u-.05,y-.3,.1],[u-.02,y-.46,.1]],.008,0x9dbcae);
    tube([u+.05,y+.13,.05],[u+.05,3.4,.05],.018,0xb2b0a2,'solid',5);
  }
  function monitorArm(u,y=1.75) {
    slab(u,y,.02,.09,.22,.04,steel,'solid');
    tube([u,y,.03],[u+.1,y,.15],.018,steel,'solid',5);
    const f=pose(u+.12,y+.02,.19,-.16,.08);
    brick(f,0,0,0,.4,.31,.075,0xc2c2b3,'wall');brick(f,-.035,.015,.039,.29,.225,.004,0x1f2c2d);
    props?.pane('pulse',f(-.035,.015,.047),.29,.225,0,-.16,.08);
    let a=f(-.17,.05,.043);
    for(const [s,h] of [[-.11,.05],[-.095,.09],[-.08,.02],[-.065,.05],[.1,.05]]){const b=f(s,h,.043);wire([a,b],.0025,0x5fa38c);a=b;}
    for(let j=0;j<4;j++)brick(f,.15,.09-j*.05,.04,.03,.025,.01,j?0x5d6663:red);
    for(let j=0;j<3;j++)wire([f(-.12+j*.05,-.15,.02),f(-.1+j*.07,-.36,.06),f(-.16+j*.09,-.52-j*.05,.03)],.006,[0x4c4f4b,0x8b4238,0x49606d][j]);
  }
  function handrail(a,b,y=.93) {
    tube([a,y,.075],[b,y,.075],.025,wood,'solid',7);
    const n=Math.max(1,Math.round((b-a)/1.2));
    for(let j=0;j<=n;j++){const u=a+.12+(b-a-.24)*j/n;tube([u,y-.05,.006],[u,y-.012,.075],.013,iron,'solid',4);}
  }
  function cylinder(u,z=.15,c=0x55706c) {
    mark(0x120d08,u,z,.55,.5,.0105);
    lathe(u,.004,z,[[.108,0],[.108,1.02],[.088,1.11,enamel],[.035,1.18,enamel],[.024,1.25,steel],[0,1.252,steel]],c,8,'wall');
    tube([u-.05,1.225,z],[u+.06,1.225,z],.013,steel,'solid',5);
    tube([u+.045,1.225,z],[u+.045,1.225,z+.055],.034,enamel,'solid',8);
    for(const s of [-1,1])wire([[u+s*.12,.86,.005],[u+s*.115,.83,z*.8],[u+s*.055,.81,z+.1]],.007,steel);
    wire([[u-.055,.81,z+.1],[u,.8,z+.117],[u+.055,.81,z+.1]],.007,steel);
  }
  function stretcher(u) {
    // Rolled canvas litter stood on end against the wall.
    for(const s of [-1,1])tube([u+s*.1,.01,.2],[u+s*.085,2.12,.045],.019,wood,'solid',6);
    cloth(weave,0x9a9d78,5,5,(s,t)=>{
      const y=.17+t*1.76,k=1-y/2.14,b=Math.sin(s*pi);
      return [u+(s-.5)*.23,y-.02*b,.052+k*.155+b*(.05+.018*Math.sin(t*9))];
    });
    for(const t of [.33,.74]){const y=.17+t*1.76,z=.052+(1-y/2.14)*.155;tube([u-.13,y,z+.055],[u+.13,y,z+.055],.014,0x3f3a2e,'solid',5);}
  }
  function crutches(u) {
    for(let j=0;j<2;j++){
      const f=pose(u+j*.16,.012,.23-j*.02,j*.22,-.15,-.05+j*.13);
      for(const s of [-1,1])rod(f,[s*.012,.32,0],[s*.055,1.22,0],.011,wood);
      rod(f,[0,.02,0],[0,.42,0],.012,wood);rod(f,[0,0,0],[0,.045,0],.02,shadow,6);
      rod(f,[-.04,.82,0],[.04,.82,0],.016,0x5b5b53,5);brick(f,0,1.235,0,.17,.045,.045,0x534b40);
    }
  }
  function fuseBox(u,y=1.72) {
    panel('ao',0x17110c,u,y+.38,.0125,.95,1.3);
    slab(u,y,.05,.5,.66,.1,0x8b8f82);face('solid',0x2a2c2a,u,y,.1015,.43,.58);
    for(let r=0;r<2;r++)for(let j=0;j<7;j++)slab(u-.165+j*.055,y+.11-r*.22,.112,.044,.1,.024,(r+j*3)%8?0x4b4d49:0xa33a2a,'solid');
    const f=pose(u-.25,y,.1,-2.8);brick(f,.215,0,0,.43,.6,.012,0x9da092,'wall');
    for(let j=0;j<4;j++){const x=u-.12+j*.07;wire([[x,y-.29,.1],[x+.03,y-.44,.13],[x-.05+j*.03,y-.58-j*.04,.1]],.007,[red,blue,mustard,0x3e3d38][j]);}
    for(const s of [-.14,.12])tube([u+s,y+.33,.045],[u+s,3.5,.045],.021,0x93958a,'solid',5);
  }
  function mapBoard(u,y,w=1.5,h=1) {
    slab(u,y,.012,w+.05,h+.05,.022,darkWood);face('solid',0xcfc39e,u,y,.0245,w,h);
    const p=(a,b,z=.0265)=>[u+a*w/2,y+b*h/2,z];
    const river=[[-1,.35],[-.55,.2],[-.2,.42],[.25,.05],[.55,-.1],[1,-.42]];
    for(let j=1;j<river.length;j++){const [a,b]=river[j-1],[c,d]=river[j];quad('solid',0x7298a0,p(a,b-.045),p(c,d-.045),p(c,d+.045),p(a,b+.045));}
    for(let j=0;j<6;j++){const a=rand(-.85,.6),b=rand(-.85,.6),e=rand(.13,.3),d=rand(.12,.3);quad('solid',pick([0xb3aa80,0xa7b18c,0xbf9f7b]),p(a,b,.0258),p(a+e,b,.0258),p(a+e*.9,b+d,.0258),p(a+.03,b+d,.0258));}
    const pins=[[-.6,-.35],[-.1,-.05],[.2,.5],[.68,.24]].map(([a,b])=>p(a,b,.045));
    wire(pins,.0028,0xa62f25);
    for(const q of pins)tube([q[0],q[1],.024],[q[0],q[1],.052],.011,0xa62f25,'solid',5);
    flyer(u+w*.42,y+h*.4,.13,false);
  }
  function windowDrapes(u,c) {
    // Kept over the masonry so the firing opening stays clear.
    tube([u-1.94,2.94,.2],[u+1.94,2.94,.2],.017,mustard,'solid',6);
    for(const s of [-1,1]){
      tube([u+s*1.82,2.94,.01],[u+s*1.82,2.94,.2],.011,mustard,'solid',4);
      const drop=s<0?2.18:1.86;
      // Four full pleats, pinched under the heading and spreading at the hem.
      cloth(weave,c,16,5,(p,q)=>{
        const y=2.93-(1-q)*drop,g=1-q,pin=1-.34*hump(y-1.35,.32);
        const pleat=Math.sin(p*4*tau+.5*Math.sin(p*9+s)+g*.6*s);
        return [u+s*1.74+(p-.5)*.46*pin+.012*Math.sin(p*31)*g,y+(s>0?.13*p*g:0)-(q?0:.014*pleat),
          .2+pleat*(.026+.018*g)*(.55+.45*pin),q===1?.7:1];
      });
    }
  }

  // ---- Overhead damage and electrics ----
  function fan(x,z,c=0x8a785c) {
    lathe(x,3.5,z,[[.03,0],[.075,.08]],enamel,7);
    tube([x,3.18,z],[x,3.52,z],.013,steel,'solid',6);
    lathe(x,3.06,z,[[.001,0],[.05,.004],[.11,.045],[.08,.12],[.02,.135]],enamel,8);
    for(let j=0;j<4;j++){
      const f=pose(x,3.11,z,j*tau/4+.4,.16,j===2?-.55:rand(-.05,.02));
      brick(f,.15,0,0,.12,.012,.035,iron);brick(f,.43,-.004,0,.48,.012,.125,c,'wall');
    }
  }
  function dangling(x,z,a=0,drop=.72) {
    const p=Math.asin(Math.min(.8,(drop-.16)/1.2)),y=3.5-Math.sin(p)*.6,f=pose(x,y,z,a,0,p);
    brick(f,0,0,0,1.24,.055,.15,0xb8b8a9,'wall');
    for(const s of [-1,1]){brick(f,s*.58,-.045,0,.03,.045,.13,0x8c8d82);}
    rod(f,[-.56,-.055,.037],[.56,-.055,.037],.014,0xd6d8c9,6);rod(f,[.1,-.055,-.037],[.56,-.055,-.037],.014,0x9da49c,6);
    const e=f(-.58,.03,0),g=f(.6,.02,0);
    wire([[e[0]+.05,3.578,e[2]],[e[0]-.03,(3.578+e[1])/2+.05,e[2]+.04],e],.008);
    wire([[g[0],3.578,g[2]],g],.006,steel);
    wire([[x-.1,3.578,z],[x-.26,3.3,z+.05],[x-.2,3.12,z+.1]],.006,red);
  }
  function overhead(c,x,z,w,d,y=3.571,m='ao',a=0) {
    const u=Math.cos(a),v=Math.sin(a),p=(s,t)=>[x+s*w/2*u+t*d/2*v,y,z+t*d/2*u-s*w/2*v];
    quad(m,c,p(-1,-1),p(1,-1),p(1,1),p(-1,1));
  }
  // Delaminated plaster exposes a rusted reinforcement mat.
  function spall(x,z,r=.8) {
    overhead(0x1c140e,x,z,r*3,r*2.7);
    const n=9,rim=Array.from({length:n},(_,k)=>[x+Math.sin(-k*tau/n)*r*rand(.66,1.05),3.569,z+Math.cos(k*tau/n)*r*rand(.6,.95)]);
    for(let k=0;k<n;k++){
      const a=rim[k],b=rim[(k+1)%n],c=[x,3.568,z];
      quad('wall',0x71665a,a,b,c,c,.2,.2,k*.2,0,.62);
      const o=q=>[x+(q[0]-x)*1.13,3.576,z+(q[2]-z)*1.13],h=q=>[q[0],3.553,q[2]];
      quad('wall',0xd6ccb8,o(a),o(b),h(b),h(a),.1,.03,k*.1,0,.7,1);
      quad('wall',0xa79b88,h(a),h(b),b,a,.1,.03,k*.1,0,.8,.45);
    }
    for(let j=-2;j<=2;j++){
      const l=r*(.88-.1*Math.abs(j)),s=j*r*.27;
      tube([x-l,3.552,z+s],[x+l*.6,3.55,z+s],.0085,rust,'solid',4);
      if(j%2===0)tube([x+l*.6,3.55,z+s],[x+l,3.4-.04*j,z+s+.07],.0085,rust,'solid',4);
      tube([x+s,3.545,z-l*.8],[x+s,3.545,z+l*.8],.0075,rust,'solid',4);
    }
  }
  function detector(x,z) {
    tube([x,3.579,z],[x,3.535,z],.085,enamel,'solid',9);tube([x,3.536,z],[x,3.52,z],.03,0x86877a,'solid',6,.004);
  }
  function ceilingRun(a,b,z,junction=true) {
    tube([a,3.545,z],[b,3.545,z],.017,0x9a998d,'solid',5);
    const n=Math.max(1,Math.round(Math.abs(b-a)/1.4));
    for(let j=0;j<=n;j++)slab(a+(b-a)*j/n,3.561,z,.03,.034,.07,iron,'solid');
    if(junction){const x=(a+b)/2;slab(x,3.538,z,.14,.08,.14,0x8f9287,'solid');wire([[x,3.5,z],[x+.05,3.36,z+.03],[x+.02,3.24,z+.08]],.006,red);wire([[x+.02,3.5,z],[x-.04,3.4,z-.05],[x-.09,3.33,z-.03]],.006,blue);}
  }
  function pendant(x,z,y=2.62,c=0x8d5141,lit=false) {
    tube([x,3.578,z],[x,y+.17,z],.006,shadow,'solid',3);
    lathe(x,y,z,[[.17,0],[.1,.12],[.03,.18],[0,.19]],c,8);
    lathe(x,y,z,[[.034,.13],[.166,0]],0xd8ccb0,8);
    tube([x,y+.12,z],[x,y+.03,z],.026,lit?0xffdf9e:0xc6c2ad,lit?'unlit':'solid',7,.018);
  }

  /*@@include(clinicGear.js)*/
  // ---- Larger dressing stays within existing furniture colliders. ----
  // The mattress, pillow and blanket close over the plain slabs of the trolley
  // in map.js. Two beds in rooms.js also wear a loose sheet as far as `cover`,
  // so leave out whatever that hides and keep the folds beneath it.
  function patientBed(x,z,c,variant=0,cover=null) {
    const ticking=0xc9cfc4,side=[[.502,.7],[.513,.8],[.508,.872],[.479,.904],[.24,.906],[0,.9],
      [-.24,.906],[-.479,.904],[-.508,.872],[-.513,.8],[-.502,.7]];
    const lies=(a,b)=>.0045*Math.sin(a*19+b*7+variant)+.0035*Math.sin(b*23-a*9);
    const mattress=knots=>cloth(weave,ticking,knots.length-1,side.length-1,(s,t,i,j)=>{
      const a=knots[i],[b,h]=side[j],end=Math.abs(a)>1.04,top=j>2&&j<8;
      // Weight has pressed the cover down beneath the pillow and the hips.
      const rest=a<-.4&&top?.62+.38*Math.min(1,Math.hypot((a+.78)/.5,b/.6)**4):1;
      return [x+a+(top?0:.004*Math.sin(b*9+a*5)),h-(end?.018:0)+(top&&!end?lies(a,b):0),z+b*(end?.985:1),rest*(j===0||j===10?.6:1)];
    });
    if(cover===null)mattress([-1.047,-1.028,-.84,-.62,-.42,-.24,-.08]);
    mattress([.82,.94,1.028,1.047]);
    for(const s of [-1,1])cloth(weave,ticking,4,2,(a,b)=>
      [x+s*1.047,.7+.19*b,z-s*(a-.5)*1.004,b?1:.6]);
    mark(variant===1?0x4e1b12:0x5b3a24,x-.33,z+.04,.62,.6,.913,.4,'ao');
    if(cover===null){
      // The hollow left by a head, with the pillowcase drawn into its corners.
      const f=pose(x-.785,.898,z,.11),slept=variant===2?.4:1;
      cloth(striped,variant===2?0xe9e2cc:0xf0eee2,8,8,(u,v)=>{
        const a=swell(u),b=swell(v),edge=((1-a**4)*(1-b**4))**.33;
        const head=.047*slept*hump(a-.12,.52)*hump(b-.1,.44);
        const crease=.006*Math.sin(9*Math.atan2(b,a)+variant)*Math.min(1,Math.hypot(a,b)*1.4);
        return [...f(a*.325*(1-.05*(1-b*b)),.155*edge-head+crease*edge,-b*.42*(1-.045*(1-a*a))),edge<.01?.5:1];
      });
    }
    // Over the near rail and down in uneven folds. Both ends lie on the bed.
    const fall=[[.576,.4],[.575,.55],[.576,.73],[.58,.905],[.571,.986],[.522,1.018],[.27,1.02],[0,1.006],
      [-.27,1.018],[-.478,1.014],[-.534,.972],[-.556,.86],[-.562,.67]];
    const head=cover===null?-.275:cover-.16,spread=.955-head;
    const skew=variant%2?1:-1,loose=cover!==null;
    const quilt=(X,j,lift=0)=>{
      const [b,h]=fall[j],p=X*7.4+variant*1.9,top=j>4&&j<9,low=j<4?(3-j)/3:j>9?(j-9)/3:0;
      const rise=loose?.78*ease(cover-.17,cover-.07,X)+.22*ease(cover-.04,cover+.12,X):ease(-.285,-.135,X),flat=rise*(1-ease(.735,.93,X));
      const open=.35+.65*ease(head,head+.2,X)*(loose?ease(head,head+.35,X):1);
      const pleat=Math.sin(p*1.75+1.3*Math.sin(X*4.7+variant)),ruck=Math.max(0,Math.sin(X*5.1+b*6.5*skew+variant))**4;
      const y=j<3?h+(.024*Math.sin(p*.7+variant)-.012*pleat)*(j?.4:1)
        :j===12?h+.04*Math.sin(p*.8+2+variant)-.014*pleat
        :top||j===4||j===9?h-.1*(1-flat)+(top?(.019*ruck+.007*Math.sin(X*13+b*8))*rise*rise:0):h-.03*(1-flat);
      // Lie flat to the rail where the loose sheet passes over.
      const tuck=loose&&b>.55?.02*(1-ease(cover-.07,cover,X)):0;
      const out=low**1.4*(.031*(1+pleat)+.012*Math.sin(p*3.3+j))*open+Math.abs(lift)*.7-tuck;
      return [X+low*(.05*skew+.012*pleat),y+lift,b+Math.sign(b)*out,j===0?.8:1];
    };
    cloth(weave,c,16,fall.length-1,(s,t,i,j)=>{
      const p=quilt(head+spread*s,j);
      return [x+p[0],p[1],z+p[2],p[3]*(s===0||s===1?.6:1)];
    },{depth:1.5});
    // The top sheet, folded back over the blanket's edge.
    if(cover===null)cloth(weave,0xe8e6da,3,fall.length-2,(s,t,i,k)=>{
      const j=k+1,X=head+[-.03,.03,.13,.185][i]+.016*Math.sin(j*1.7+variant),p=quilt(X,j,[-.012,.015,.017,.004][i]);
      return [x+p[0],p[1],z+p[2],i===0||i===3?.72:1];
    });
    for(const s of [-1,1]){
      for(const t of [-1,1])castor(x+s*.98,z+.44*t,s,t);
      const Z=z+.485*s;
      tube([x,.475,Z],[x,.475,Z+.05*s],.058,0x515a57,'solid',8);
      tube([x,.475,Z+.05*s],[x,.475,Z+.06*s],.025,enamel,'solid',6);
      tube([x-.968,.324,Z],[x+.971,.324,Z],.027,steel);
      tube([x+.98*s,1,z-.22],[x+.98*s,1,z+.22],.039,teal,'solid',8);
    }
    // IV pole clamps to the bed frame at the pillow end.
    const px=x-1.04,pz=z-.49;
    tube([px,.42,pz],[px,2.06,pz],.012,steel,'solid',6);
    slab(px+.02,.9,pz+.02,.05,.05,.05,shadow,'solid');
    for(const s of [-1,1])wire([[px,2.04,pz],[px+s*.12,2.05,pz],[px+s*.14,2.09,pz]],.007,steel);
    tube([px,1.411,pz],[px,1.48,pz],.021,teal);
    tube([px,1.44,pz],[px+.037,1.44,pz],.016,0x394540);
    if(variant!==2)dripBag(px,pz,variant);
    // Chart clipped to the foot rail.
    const g=pose(x+1.048,.79,z+.08,pi/2,-.05);
    brick(g,0,0,0,.23,.31,.01,wood);
    paperFace(stationery.pages[2],g(-.1,-.14,.009),g(.1,-.14,.01),g(.1,.124,.007),g(-.097,.124,.007));
    brick(g,0,.125,.014,.076,.033,.016,steel);
    brick(g,0,.125,.023,.053,.014,.008,shadow);
    for(let j=0;j<8;j++)rng(); // Preserve the room's arrangement.
  }
  function bedCurtain(x,z,c) {
    // A bunched privacy curtain on a suspended rail, tight to the bedhead.
    wire([[x-1.16,2.42,z-.6],[x-1.16,2.42,z+.62],[x+1.16,2.42,z+.62]],.013,steel);
    for(const [a,b] of [[-1.16,-.6],[-1.16,.62],[1.16,.62]])tube([x+a,2.42,z+b],[x+a,3.578,z+b],.009,steel,'solid',4);
    cloth(weave,c,16,5,(u,v,i,j)=>{
      const w=[1.2,1.12,.62,.5,1.02,1.5][j],pleat=Math.sin(u*4*tau+.6*Math.sin(u*7+x));
      return [x-1.15+pleat*(.03+.02*(1-v))*(j===3?.75:1)+.02*Math.sin(v*5)*(1-v),
        .7+v*1.71+(j?0:.05*Math.sin(u*5)+.012*pleat),z-.58+u*.32*w,j===5?.7:1];
    },{back:true});
  }
  // Sprung seats, loose back cushions and rolled arms close over the blocks of
  // each couch in map.js. `worn` is how far each of the three seats has sunk.
  function upholster(c,trim,worn=[.02,.03,.01],cell=weave) {
    // A shadowed gap under the front rail, with the couch standing on feet.
    quad('solid',0x0f0c0a,[-1.415,.001,.485],[1.415,.001,.485],[1.415,.11,.485],[-1.415,.11,.485]);
    for(const s of [-1,1]){
      const p=[s*1.4145,.001,s*.484],q=[s*1.4145,.001,-s*.55];
      quad('solid',0x0f0c0a,p,q,[q[0],.11,q[2]],[p[0],.11,p[2]]);
      lathe(s*1.31,.001,.497,[[.021,0],[.024,.035],[.037,.1]],0x3b2618,6);
    }
    cloth(cell,c,8,3,(s,t,i,j)=>[(s-.5)*2.42,[.092,.25,.42,.55][j]-(j?0:.008*Math.sin(s*17)),
      [.503,.516,.511,.505][j]+.005*Math.sin(s*23+j),[.62,1,.95,.5][j]],{tile:4});
    const knots=[-1,-.9,-.5,0,.5,.9,1];
    const lip=[[.523,.545],[.533,.592],[.538,.642],[.523,.69],[.476,.717],[.25,.727],[-.02,.722],[-.1,.712]];
    const rest=[[-.05,.7],[-.05,.8],[-.046,.93],[-.058,1.038],[-.098,1.097],[-.2,1.119],[-.37,1.102]];
    for(let m=0;m<3;m++){
      const X=(m-1)*.78,sunk=worn[m];
      cloth(cell,c,6,lip.length-1,(s,t,i,j)=>{
        const k=knots[i],[Z,Y]=lip[j],top=j>3,edge=Math.abs(k)===1;
        // Creases run out of the hollow towards both front corners.
        const dent=top?sunk*hump(k-.08*(m-1),.72)*hump(Z-.17,.3):sunk*.3*hump(k,.6);
        const crease=top&&!edge?.004*Math.sin(k*11+Z*17+m*2):0;
        return [X+.389*k,Y-(edge?.03:0)+(top?.016*(1-k*k):0)-dent+crease,
          Z-(edge&&j?.018:0)+(j<4?.012*(1-k*k):0),(edge?.52:1)*[.55,.95,1,1,1,1,.7,.45][j]];
      });
      cloth(cell,c,6,rest.length-1,(s,t,i,j)=>{
        const k=knots[i],[Z,Y]=rest[j],edge=Math.abs(k)===1;
        const back=j<4?.7*sunk*hump(k,.55)*hump(Y-.86,.2):0;
        return [X+.389*k,Y-(edge&&j>2?.014:0)-(j>3?.4*sunk*hump(k,.6):0),
          Z-(edge?[.03,.03,.03,.024,.01,0,0][j]:0)-back+.003*Math.sin(k*13+j*2.1+m),(edge?.52:1)*[.45,.85,1,1,1,1,.6][j]];
      });
      // Boxed sides close the two outer cushions above the arms.
      if(m!==1)cloth(cell,c,2,5,(u,v,i,j)=>{
        const e=m-1,w=e>0?u:1-u,[Z,Y]=rest[j],front=Z-[.03,.03,.03,.024,.01,0][j];
        return [X+e*(.389+(i===1&&j<5?.01:0)),Y-(j>2?.014:0),front+(-.37-front)*w,(j?1:.5)*(w===1?.55:.86)];
      });
      // Welting follows the front seam of the seat.
      wire(knots.map(k=>[X+.383*k,.702-(Math.abs(k)===1?.026:0)-sunk*.3*hump(k,.6),.523+.012*(1-k*k)-(Math.abs(k)===1?.018:0)]),.0055,trim);
    }
    const spine=[[-.352,.86],[-.35,1.05],[-.368,1.105],[-.415,1.137],[-.485,1.139],[-.545,1.112],[-.573,1.05],[-.571,.6],[-.566,.1]];
    const span=[-1.431,-1.4,-.7,0,.7,1.4,1.431];
    cloth(cell,c,6,spine.length-1,(s,t,i,j)=>[span[i],spine[j][1]-(i%6?0:j>1&&j<6?.03:0)-(j>1&&j<6?.007*Math.sin(s*9):0),spine[j][0],[.5,.8,1,1,1,1,1,1,.6][j]],{tile:3});
    // The outside panel, over the scroll and down against the seat.
    const scroll=[-.35,.1,.55,1,1.45,1.9,2.4,2.95,3.5].map(a=>[1.314+.146*Math.cos(a),.772+.146*Math.sin(a)]);
    const roll=[[1.438,.092],[1.44,.4],[1.436,.66],...scroll,[1.186,.1]],last=roll.length-1;
    for(const s of [-1,1]){
      cloth(cell,c,4,last,(t,v,i,j)=>{
        const [a,h]=roll[j],q=s>0?1-t:t;
        // Elbows have flattened the front half of the roll.
        const press=j>4&&j<9?.013*hump(q-.62,.25):0;
        return [s*a,h-press,-.53+1.067*q,(i===0||i===4?.84:1)*(j===0||j===last-1?.6:j===last?.45:j===3?.8:1)];
      });
      // Facing panel. The narrow waist lets the scroll stand proud of it.
      const tall=[.092,.4,.63,.7,.78,.85,.895,.914];
      cloth(cell,c,4,tall.length-1,(u,v,i,j)=>{
        const h=tall[j],r=j<3?.125:Math.sqrt(Math.max(0,.1445**2-(h-.772)**2));
        const k=u*2-1,rim=Math.abs(k)===1||j===7;
        return [s*1.314+k*r,h,.538+(rim?0:.016*(1-.5*k*k)),rim?.72:j?1:.6];
      });
      cloth(cell,c,2,3,(u,v,i,j)=>[s*1.314+(1-2*u)*[.128,.128,.135,.05][j],[.092,.66,.82,.912][j],-.531,j?.85:.55]);
      wire([roll[0],roll[2],...scroll,[1.186,.4],[1.186,.1]].map(([a,h])=>[s*a,h,.54]),.0065,trim);
      cloth(cell,c,2,2,(u,v,i,j)=>[s*1.431,[.7,1.05,1.112][j],-s*(u-.5)*(j===2?.12:.21)-.462,j?1:.6]);
    }
  }
  // Thrown over from behind, resting on the back, then the seat, then the lip.
  function sofaThrow(c,u=.72,flip=1) {
    const path=[[.578,.37],[.578,.55],[.572,.655],[.545,.722],[.47,.75],[.27,.765],[.05,.762],[-.012,.79],[-.024,.88],
      [-.022,.99],[-.05,1.09],[-.13,1.138],[-.3,1.15],[-.47,1.148],[-.578,1.13],[-.598,1.02],[-.596,.76]];
    cloth(striped,c,7,path.length-1,(s,t,i,j)=>{
      const [Z,Y]=path[j],hem=i===0||i===7,fold=Math.sin(s*12+j*.55+u*5)+.5*Math.sin(s*21-j*.4);
      const front=j<4,lie=j>3&&j<7||j>10&&j<14;
      return [u+(s-.5)*(.68-.07*hump(j-7,2.2))+flip*.1*(t-.5)+.012*Math.sin(j*1.3),
        Y+(lie?.006+.009*fold-(hem?.016:0):0)+(j?0:.03*Math.sin(s*5+u)+.02*s*flip),
        Z+(front?.011*fold+.012:lie?0:.009*fold+.004)-(hem&&front?.018:0),(hem?.8:1)*(j===7?.72:1)];
    });
  }
  function lockerTop(x,z,w,set=0) {
    const y=2.112;
    carton(x-w*.3,y,z,.46,.31,.4,.12);
    if(set%2)suitcase(x+w*.12,y,z,.1,0x97836f);else {carton(x+w*.12,y,z-.02,.38,.24,.36,-.2,0x9d8059);blanket(x+w*.12,y+.24,z,cloths[set%5],.3,2);}
    for(let j=0;j<3;j++)folio(x+w*.38,y+j*.048,z,rand(-.2,.2),.048,spines[(j+set)%6],j);
    face('solid',sheetPaper,x-w*.27,1.36,z+.3455,.12,.16);face('solid',0x9a7a5e,x-w*.27,1.38,z+.3475,.085,.075);
    // A coat caught in the door, gathered where the edge holds it.
    cloth(weave,cloths[(set+1)%5],8,3,(u,v)=>[x+w*.3+(u-.5)*(.27-.13*v*v),1.13-(1-v)*.47+.014*Math.sin(u*8),
      z+.368+(.012+.016*(1-v))*(1+Math.sin(u*15+v*2)),v===1?.6:1]);
  }
  function workstation(x,z,w,k=0) {
    const L=x-w/2+.1,R=x+w/2-.08,y=DESK;
    const lampSide=k%2?R-.1:L+.12;
    deskLamp(lampSide,y,z-.27,k%2?pi:0,[0x567068,0x7a4a38,0x5b6470][k%3]);
    if(k%2===0)telephone(L+.16,y,z+.2,.15,null,k%4?0x5a5a51:0xb9ad92);else pens(R+.02,y,z-.02);
    mug(R-.15,y,z+.3,[enamel,0x567b88,0xa9553f][k%3],1);
    mark(0x3a2416,R-.03,z+.1,.11,.11,y+.003);
    form(x+.27,y,z+.36,.12);
    if(k%3===0)photo(R-.38,y+.005,z-.4,.5);
    if(k%3===1)plant(L+.15,y,z-.28);
    if(k%3===2)folders(R-.12,y,z-.3,6,.2);
    // Drawer nameplate, kick scuffs and a trailing mains lead.
    for(let j=0;j<2;j++){
      tube([x+w*.29,.75-j*.24,z+.484],[x+w*.38,.75-j*.24,z+.484],.009,steel,'solid',5);
      face('solid',0xcbbd98,x+w*.335,.81-j*.24,z+.4495,.1,.034);
    }
    wire([[x-.94,.98,z-.51],[x-.97,.6,z-.56],[x-.9,.03,z-.56],[x-1.2,.012,z-.52]],.007);
  }

  const crate=(x,z,h,fn)=>fn(x,h+.001,z);
  const westWall=-13.785,eastWall=13.785,northWall=-12.785,southWall=12.785;
  const W=(z,fn)=>at(westWall,z,pi/2,fn),E=(z,fn)=>at(eastWall,z,-pi/2,fn);
  const N=(x,fn)=>at(x,northWall,0,fn),S=(x,fn)=>at(x,southWall,pi,fn);

  function clinicReception() {
    // Reception: a call cut short, an open register and a queue that never moved.
    deskLamp(-.98,DESK,4.76,0,0x4f7068);
    telephone(-.2,DESK,5.16,.1,[-.44,.55,5.565,.2,1.35,.1]);
    folders(-.52,DESK,4.76,7,.15);openBook(2.28,DESK,5.08,.09);pens(2.68,DESK,4.76);
    mug(2.88,DESK,5.16,0x567b88,2);mark(0x3a2416,2.72,5.25,.12,.12,DESK+.003);
    glassCup(1.98,DESK,4.64,false);form(1.25,DESK,5.316,.15);form(-.86,DESK,5.27,-.3);
    lathe(2.96,DESK,4.68,[[.034,0],[.034,.11],[.012,.13],[.012,.155,enamel],[0,.157,enamel]],0x8fb0a8,8);
    for(let j=0;j<4;j++)leaf(-.2+rand(-.6,.6),.0275+j*.001,6.15+rand(-.25,.3),rng()*pi);
    crumple(-.75,.004,5.95);crumple(2.5,.004,6.1,.05);
    // Fold-up waiting seats remain within the wall plane.
    at(-4.845,10.55,pi/2,()=>{
      slab(0,.62,.045,3.05,.05,.05,iron,'solid');
      for(let j=0;j<5;j++){
        const x=-1.2+j*.6,c=j===3?0x5c6a66:0x7c7068;
        const f=pose(x,1,.075,0,-.1,j===3?.12:0),q=pose(x,.65,.11,0,.08);
        brick(f,0,0,-.006,.44,.34,.024,iron);brick(q,0,0,-.008,.43,.31,.028,iron);
        // Stuffed vinyl on a steel pan. The middle seats have lost their spring.
        const sag=[.016,.024,.02,.004,.012][j];
        const vinyl=(p,w,h,sag,a,b,lift=0)=>{
          const e=((1-a**4)*(1-b**4))**.5,r=1-.045*(a*b)**8;
          const slack=sag*hump(a,.6)*hump(b-.1,.6);
          return [...p(a*w*.5*r,b*h*.5*r,.004+.052*e**.8-slack+.003*Math.sin(a*9+b*7+j)*e+lift),
            e<.01?.42:1+.2*hump(a,.6)*hump(b,.6)];
        };
        for(const [p,w,h,d] of [[f,.47,.37,.006],[q,.46,.34,sag]])
          cloth(hide,c,6,5,(u,v)=>vinyl(p,w,h,d,swell(u),swell(v)));
        // Two have split along the seat and been closed with cloth tape.
        if(j===1||j===4)cloth(weave,0x9b9a8f,4,1,(u,v)=>{
          const a=-.6+.95*u,b=.12-.3*u+.24*v;
          return vinyl(q,.46,.34,sag,a,b,.0045);
        });
        for(const s of [-1,1])slab(x+s*.18,.72,.035,.028,.46,.032,iron,'solid');
      }
      frame(-.55,1.78,.5,.68,1,.03);frame(.62,1.8,.72,.5,2,-.05);
    });
    at(4.845,7.15,-pi/2,()=>{clock(-.2,2.55);lightSwitch(-.55);dispenser(.32,1.42);panel('ao',0x3a2a1c,.32,1,.0125,.25,.65);});
    at(4.845,1,-pi/2,()=>{fuseBox(.7);handrail(-2.5,2.4);outlet(-.3,.37,true);});
    at(-.35,-1.845,0,()=>{bracketShelf(0,1.62,1.45);books(-.18,1.62,.95,.18,.12,1.15);bracketShelf(0,2.08,1.45);books(.2,2.08,.9,.18,.12,1.15);plant(-.52,2.08,.13);});
    at(5.4,-1.845,0,()=>{stretcher(1.15);frame(.2,1.95,.72,.5,2);});
    // Names and photographs crowd the first column in the entrance.
    for(const [x,z,a] of [[-2,8.806,0],[.53,-4.474,0]])at(x,z,a,()=>{
      for(let j=0;j<4;j++)flyer(-.125+(j%2)*.25,1.86-(j>>1)*.36+rand(-.03,.03),rand(-.13,.13),j!==3);
    });
    crate(3.82,9.83,1.4,(x,y,z)=>{blanket(x-.4,y,z,linen,.1,4);blanket(x+.12,y,z-.12,cloths[1],-.1,2);for(let j=0;j<4;j++)bottle(x+.48+(j%2)*.11,y,z+.12-(j>>1)*.13,.27);});
    crate(-3.41,3.35,.86,(x,y,z)=>{helmet(x-.42,y,z+.12);radio(x+.08,y,z-.25,.1);carton(x+.5,y,z-.14,.3,.2,.25,.2,0xc3b996);kidneyDish(x-.02,y,z+.27,.3);});
    crate(-1,-8.86,1.14,(x,y,z)=>{thermos(x-.3,y,z);glassCup(x-.12,y,z+.18);carton(x+.27,y,z-.1,.42,.29,.36,.2);});
    crate(-2.36,-8.86,1.55,(x,y,z)=>{blanket(x-.05,y,z,cloths[0],.2,3);jerrycan(x+.38,y,z-.05,1.4);});
    // Pharmacy behind the left partition.
    at(-5.155,3.92,-pi/2,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.4+r*.5,2.9,.25,0x9b8869);drugs(0,1.4+r*.5,2.75);}});
    at(-6.6,-1.845,0,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.45+r*.47,2.6);if(r)drugs(-.5,1.92,1.4);else blanket(-.8,1.45,.125,linen,0,3);carton(.75,1.45+r*.47,.125,.42,.28,.22);}});at(-4.42,-1.845,0,()=>crutches(0));
    workstation(-9.18,3.5,2.8,2);
    pills(-10.05,DESK,3.75);pills(-10,DESK,3.83,enamel);
    W(2.6,()=>{sink(0);dispenser(.55,1.5);bin(-.62,.2);});W(5.2,()=>radiator(0));
    W(7.8,()=>{whiteboard(0,1.76,1.45,.86);outlet(.4,.4);});
    // Emergency bay.
    patientBed(8.61,7.08,teal,1);bedCurtain(8.61,7.08,0x8caaa0);
    at(5.155,7.6,pi/2,()=>{gasPanel(0,1.52);lightbox(-1.4,1.93);monitorArm(.62,2.02);gloves(-2.35,1.43);});
    at(5.155,1.1,pi/2,()=>{cylinder(-1.45);hooks(.4,1.78,4,[0xc9cdbd,0,0x7fa097,0]);shoes(.1,.17,0,0xc6c0ac);});
    E(7.8,()=>{gloves(-.2,1.52);});E(2.6,()=>{bracketShelf(0,1.55,1.4);drugs(0,1.55,1.3);});E(5.2,()=>radiator(0));
    // Rear stores and archive.
    at(-4.055,-4.65,-pi/2,()=>{for(let r=0;r<3;r++){bracketShelf(0,1.2+r*.47,3);if(r!==1)books(-.3,1.2+r*.47,2.1,.18,.12,1.18);else{carton(-.8,1.67,.125,.5,.3,.22);carton(.65,1.67,.125,.38,.26,.22,.04);}}});
    at(-12.2,-2.155,pi,()=>{airCon(0,2.6);hooks(.2,1.75,3,[cloths[0],cloths[3],0]);shoes(.35,.17,.1);});
    W(-5.2,()=>radiator(0));
    chair(11.62,1.12,10.78,.8,2.2,.35);chair(4.62,.78,-8.08,-.5,1.9,-.4,0x7b5b42);
    smear([[2.25,11.4],[2.45,10.1],[2.05,8.95],[2.9,7.2],[4.1,5.75],[5.9,5.4],[7.1,6.2]]);
    footprints(3.15,8.2,2.6,7,0x44241a);
    gauze(6.3,.003,6.35,.8,.55);gauze(7.25,.003,8.3,2.2,.4);
    shards(-1.1,12.1,3.4,.9,18);shards(7.9,-11.9,2,.6,1);casings(2.1,10.9,12,.8);
    fan(-10.3,2.1);dangling(-.8,10.35,.35,.82);
    spall(.8,-6.4,.8);detector(3.3,6.3);detector(-10.9,9.4);
    ceilingRun(-4.8,1.7,6.05);
  }

  function medicalWard() {
    const beds=[[6.77,-5.36,teal,0,.25],[8.5,1.02,0x7f9a9c,1],[10,8.9,0x8f8b70,2],[-7.35,-2.06,0x74938c,1,.12],[-9.55,-8.15,0xa38c74,0]];
    for(const [x,z,c,v,cover] of beds){patientBed(x,z,c,v,cover);if(v===1)bedCurtain(x,z,v?0x8da9a1:0xa8a68e);}
    basis(1.14,-.63,pi/2,()=>patientBed(0,0,0x708d85,1,.53));
    // Nurses' station and its running patient board.
    deskLamp(-3,DESK,5.5,0);telephone(-2.86,DESK,6.02,.25);folders(-.34,DESK,5.5,8,-.1);
    mug(-.12,DESK,6.05,0xa9553f,1);pills(-.55,DESK,5.98);pills(-.49,DESK,6.04,enamel);kidneyDish(-1.05,DESK+.004,6.1,.2);
    form(-1.7,DESK,6.18,.1);pens(-2.55,DESK,5.42);
    wire([[-2.62,1,5.75],[-2.5,1,5.62],[-2.38,1,5.75],[-2.45,1,5.92],[-2.55,1,6.1],[-2.42,1,6.2]],.0075,0x4a5c5f);
    tube([-2.42,.994,6.2],[-2.42,1.008,6.2],.025,steel,'solid',9,.024);
    at(-3.845,4.25,pi/2,()=>{whiteboard(0,1.85,1.65,.98);clock(1.45,2.38);handrail(-2.3,2.95);});
    at(-3.845,-3.5,pi/2,()=>{frame(.1,1.8,.76,.55,2,.04);handrail(-.25,2.05);});
    at(3.845,3.5,-pi/2,()=>{handrail(-2.4,2.7);dispenser(-1.8);frame(-.5,1.8,.55,.72,1,-.06);});
    at(3.845,-4.1,-pi/2,()=>{gloves(.6,1.45);lightSwitch(1.65);handrail(-1.55,1.85);});
    // Bedside services and imaging.
    at(4.155,-5.36,pi/2,()=>{gasPanel(0);monitorArm(.8,2.02);dispenser(-1.05);});
    at(4.155,2.8,pi/2,()=>{gasPanel(.5);cylinder(-1.4,.15,0x59706e);outlet(1.5,.42);});
    at(7.15,-3.065,0,()=>{lightbox(-.4,1.86);bracketShelf(1.25,1.6,1.3);drugs(1.25,1.6,1.2);gloves(-1.6,1.45);});
    at(4.155,10.7,pi/2,()=>{stretcher(-1.25);crutches(1.05);});
    at(9.1,5.455,pi,()=>{hooks(0,1.76,4,[0xcfd2c3,0x7fa097,0,0]);shoes(-.25,.17,.05,0xc6c0ac);shoes(.42,.17,-.1);});
    E(2.6,()=>{sink(0);dispenser(.6,1.5);bin(-.65,.2);});E(7.8,()=>{gloves(-.1,1.5);});
    E(0,()=>radiator(0,1.15));E(-8.15,()=>{bracketShelf(0,1.55,1.1);drugs(0,1.55,1);});
    W(-2.35,()=>{sink(0);gloves(-.6,1.55);});W(2.6,()=>{whiteboard(0,1.8,1.3,.8);outlet(.3,.4,true);});W(0,()=>radiator(0));
    at(-5.5,-4.695,0,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.38+r*.5,1.95,.28);blanket(-.6,1.38+r*.5,.125,linen,0,4);blanket(.05,1.38+r*.5,.125,0xb9c1b2,0,3);drugs(.65,1.38+r*.5,.55);}});
    // Children were moved to this end room when the city hospital closed.
    at(-4.155,-6.25,-pi/2,()=>{
      for(let j=0;j<5;j++)drawing(-.75+(j%3)*.55+(j>2?.25:0),1.98-(j/3|0)*.36+rand(-.03,.03),rand(-.13,.13));
      slab(0,2.24,.012,2.1,.035,.018,mustard,'solid');
    });
    at(-6,-5.005,pi,()=>{bracketShelf(.1,2.02,1.2);books(0,2.02,.65,.15,.11,.8);cushion(.5,2.15,.13,.2,-.2,0xaa7652,.2,.25,.06);});
    at(-6.4,4.685,0,()=>{hooks(-.7,1.78,3,[cloths[3],0,0]);frame(.75,1.8,.6,.8,1,.11);suitcase(1.55,.003,.14,0,0xa58a74,-.05);shoes(-.7,.17);});
    at(-6.6,4.375,pi,()=>{frame(.3,1.86,.9,.62,2,-.03);});
    N(-2.4,()=>airCon(0,2.6));N(2.8,()=>{bracketShelf(-.05,1.55,1.5);drugs(-.05,1.55,1.4);airCon(0,2.6);});
    S(-3.1,()=>{frame(0,1.8,.8,.55,1,.05);});
    lockerTop(-.87,-12.31,3.3,0);lockerTop(-12.04,-4.25,2.2,2);
    crate(1.56,9.52,1.14,(x,y,z)=>{for(let j=0;j<3;j++)gauze(x-.36+j*.13,y,z+.1*(j%2),.1);kidneyDish(x+.02,y,z+.27);bottle(x+.4,y,z-.25,.25,0x75543a,enamel);carton(x+.28,y,z+.16,.3,.18,.24,.1,0xd0cbb5);blanket(x-.25,y,z-.25,linen,.05,3);});
    crate(-1.94,-4.5,1.52,(x,y,z)=>{carton(x-.45,y,z,.5,.32,.42,-.1);blanket(x+.12,y,z,0x8ba199,.1,4);for(let j=0;j<3;j++)bottle(x+.5+j*.1,y,z+.2-j*.17,.27);});
    chair(11.7,.78,-.66,.4,2,.3);chair(-5.52,1.1,2.72,-.8,2.3,.4,0x826648);
    smear([[5.4,-.5],[6.1,.05],[7.2,.35],[7.75,1.9]],.48);smear([[2,.7],[2.55,.1],[3.45,-.35],[4.6,-.5]],.36);
    footprints(-1.2,2.6,-1.05,6,0x44241a);gauze(7.4,.003,1.95,1.9,.5);gauze(-6.35,.003,-1.1,.4,.5);
    for(const [x,z] of [[9.4,2],[2.2,.55],[-8.2,-1.05]])leaf(x,.0275,z,rng()*pi);
    casings(3.2,11.6,10);shards(5.6,-12.3,2.4,.5,14);shards(-13.3,5,.5,2.2,14);
    fan(11.2,3.1);dangling(.4,10.1,.5,.85);
    spall(-11.8,7.1,.75);detector(1.5,5.4);detector(6.1,3.2);
    ceilingRun(-3.8,3.8,6.3);
  }

  function administration() {
    const desks=[[-10.21,4.69,2.8],[-8.93,-3.47,3.5],[.03,6.15,2.8],[8.41,9.98,2.8],[8,.85,2.8],[1.26,-9.43,2.8]];
    desks.forEach(([x,z,w],k)=>workstation(x,z,w,k));
    radio(-9,DESK,4.4,.2);openBook(-7.72,DESK,-3.3,-.1);thermos(-.95,DESK,5.82);glassCup(9.18,DESK,10.32,false);
    glassCup(-10.2,DESK,-3.12);
    for(const [x,z] of [[-8.64,4.35],[1.62,5.85]])bin(x,z);
    // Registry shelves with the 1998-2011 boxes pulled for burning.
    at(-4.165,3.55,-pi/2,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.4+r*.5,2.5);books(r?-.1:.35,1.4+r*.5,r?2.15:1.5,.18,.12,1.18);}carton(-.85,1.4,.13,.46,.29,.22);});
    at(-4.165,10.3,-pi/2,()=>{mapBoard(0,1.83,1.6,1.05);hooks(-1.65,1.75,3,[cloths[3],0,cloths[2]]);shoes(-1.65,.17,.12);});
    at(-9.2,.735,pi,()=>{mapBoard(.35,1.82,1.8,1.1);frame(-1.45,1.92,.42,.56,0,.05);airCon(2.75,2.62);outlet(1.65,.38,true);bracketShelf(-3.6,1.5,1.5);books(-3.6,1.5,1.4,.18,.12,1.1);});
    at(-4.165,-3.9,-pi/2,()=>{hooks(.4,1.78,3,[cloths[0],0,0]);lightSwitch(1.6);frame(-1.2,1.86,.72,.5,3,.04);});
    at(-3.855,2.2,pi/2,()=>{fuseBox(.5);frame(-.65,1.83,.62,.82,1,.08);});
    at(-3.855,-3.2,pi/2,()=>{whiteboard(0,1.8,1.6,.95);});
    at(-3.855,10.3,pi/2,()=>{for(let r=0;r<2;r++){bracketShelf(.1,1.5+r*.47,2.3);if(r===0)books(-.1,1.5,1.65,.18,.12,1.15);}carton(1.02,1.5,.13,.36,.27,.22);});
    at(6,3.775,pi,()=>{frame(-1.9,1.88,.46,.6,0,.04);frame(-1.25,1.88,.46,.6,0,-.03);frame(-.6,1.84,.46,.6,0,.17);whiteboard(1.25,1.8,1.6,.95);clock(0,2.55);outlet(.35,.4);});
    at(-2.4,3.775,pi,()=>{hooks(.1,1.78,3,[0,cloths[1],0]);suitcase(-.95,.003,.14,0,0x7e766a,-.05);});
    at(-1.8,4.085,0,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.52+r*.48,2.2);books(.1,1.52+r*.48,1.9,.18,.12,1.15);}});
    at(2.85,-4.455,0,()=>{frame(.1,1.9,.98,.68,1,-.04);outlet(.4,.4);});
    at(11.7,-4.455,0,()=>{frame(.85,1.85,.64,.46,3,.07);});
    at(4.845,5.9,-pi/2,()=>{frame(-.95,1.88,.44,.58,0,-.05);frame(-.3,1.88,.44,.58,0,.03);});
    at(4.845,11.6,-pi/2,()=>{hooks(.1,1.78,3,[cloths[2],0,0]);shoes(0,.17);});
    at(5.155,11.3,pi/2,()=>{for(let r=0;r<2;r++){bracketShelf(0,1.45+r*.48,1.6);books(0,1.45+r*.48,1.45,.18,.12,1.18);}});
    at(4.805,-6.4,-pi/2,()=>{mapBoard(0,1.8,1.4,.95);lightSwitch(-1.35);});
    at(5.115,-6.3,pi/2,()=>{hooks(.1,1.76,3,[0,cloths[3],0]);});
    at(-2.6,-4.765,pi,()=>{bracketShelf(0,1.65,1.7);books(0,1.65,1.5,.18,.12,1.15);});
    at(11.6,-4.765,pi,()=>{frame(.4,1.86,.42,.56,0,.09);});
    W(5.2,()=>radiator(0));W(-5.2,()=>radiator(0));W(7.8,()=>{frame(0,1.85,.95,.66,1,.06);outlet(.3,.4);});
    E(10.4,()=>radiator(0));E(7.8,()=>{frame(0,1.85,.95,.66,1,.05);});
    S(-2.8,()=>{frame(0,1.85,.8,.56,3,-.05);});S(8.8,()=>{airCon(0,2.6);frame(.1,1.75,.62,.44,1,.05);});
    lockerTop(-6.43,1.42,2.75,0);lockerTop(5.63,-4.05,2.75,1);lockerTop(10.62,-12.43,3.3,3);
    crate(6.24,6.02,1.75,(x,y,z)=>{carton(x-.42,y,z,.48,.31,.4,.1);carton(x+.2,y,z-.12,.42,.27,.36,-.2);jerrycan(x+.58,y,z+.15,1.2);});
    crate(6.16,7.37,1.14,(x,y,z)=>{folders(x-.32,y,z,9,.1);folders(x+.02,y,z-.18,6,-.2);thermos(x+.38,y,z-.16);mug(x+.3,y,z+.24,enamel,1);});
    at(3.47,.596,0,()=>{for(let j=0;j<4;j++)flyer(-.125+(j%2)*.25,1.86-(j>>1)*.36,rand(-.12,.12),false);});
    at(-.67,-.174,0,()=>{frame(0,1.82,.36,.48,2,.03);});
    chair(11.28,.87,-2.68,.5,2.1,-.35);chair(-1.75,1,10.58,-.6,2.2,.3,0x78583e);
    // Records burned in a hurry on the tiles beside the ruined partition.
    mark(0x080605,-2.8,7.95,1.5,1.4,.0142,.3,'ao');
    for(let j=0;j<9;j++)leaf(-2.8+rand(-.6,.6),.0275+j*.0007,7.95+rand(-.5,.5),rng()*tau,pick([0x3e342b,0x78614a,0x241f1b]),.17,.22,.055);
    for(const [x,z] of [[-11.9,5.9],[2,7.3],[6.65,1.9],[2.9,-8.4],[9.7,8.8],[-7.1,-2.5]]){leaf(x,.0275,z,rng()*tau);crumple(x+rand(-.35,.35),.004,z+rand(-.35,.35));}
    casings(4.2,12,10,.6);shards(13.3,5.1,.5,2.2,14);shards(-13.3,-5.2,.5,2.2,14);
    fan(-11.6,2.55);dangling(1,9.9,.4,.8);
    spall(1.5,-7,.75);detector(2.4,6.6);detector(6.6,-6.2);
    ceilingRun(-3.8,4.8,5.1);
  }

  function residence() {
    const sofa=basis;
    sofa(-9.47,-2.7,0,()=>{upholster(0x93745a,0x4b3729,[.012,.034,.02]);sofaThrow(0xb18b5e);cushion(-.92,.925,.075,.3,-.4,0x66847d);});
    sofa(-2.59,-2.41,0,()=>{upholster(0xa08464,0x55402d,[.034,.03,.016]);cushion(.96,.925,.075,-.35,-.4,0xb48b50);cushion(.52,.895,.09,.15,-.45,0x98564a,.36,.35);});
    sofa(10.43,-9.56,0,()=>{upholster(0x857d78,0x33271f,[.02,.012,.034],hide);sofaThrow(0xa7685a,.62);cushion(-.92,.925,.075,.35,-.4,0xc4b38c);blanket(-.36,.713,.1,cloths[1],.2,2);});
    sofa(-6.32,6.51,0,()=>{upholster(0x7e7c66,0x3f3e33,[.03,.018,.026]);sofaThrow(0x9d9c84,-.5,-1);cushion(.94,.925,.075,-.3,-.4,0x9a5a49);});
    sofa(12.78,1.66,-pi/2,()=>{upholster(0x8f7156,0x46331f,[.016,.034,.022]);sofaThrow(0x8d6d84,.6);cushion(-.9,.925,.075,.25,-.4,0xb7955b);});
    // Household desks repurposed for supper and a child's lessons.
    deskLamp(-3.62,DESK,-7.6,0,0x7a4a38);glassCup(-1.24,DESK,-7.12);glassCup(-1.42,DESK,-7.2,false);openBook(-3.45,DESK,-7.12,.15);radio(-1.2,DESK,-7.66,-.15);
    deskLamp(5.8,DESK,2.18,0);openBook(6.02,DESK,2.7,-.1);pens(8.12,DESK,2.26);mug(8.24,DESK,2.72,0x567b88,2);thermos(8.32,DESK,2.42,0x8d5141);
    for(let j=0;j<5;j++)tube([6.3+j*.05,DESK+.006,2.85-j*.012],[6.37+j*.05,DESK+.006,2.75-j*.012],.005,[red,mustard,teal,blue,0x7b5b72][j],'solid',5);
    crate(2.21,1.9,1.18,(x,y,z)=>{teaSet(x-.32,y,z+.12);radio(x+.35,y,z-.25,-.1);glassCup(x+.15,y,z+.25);lathe(x+.45,y,z+.2,[[.05,0],[.12,.05],[.125,.055],[.11,.05],[0,.02]],0xb9764d,10);for(let j=0;j<4;j++)lathe(x+.42+(j%2)*.065,y+.025,z+.17+(j>>1)*.065,[[.012,0],[.031,.025],[.02,.055],[0,.058]],[0xb8863f,0x99442f][j%2],6);});
    crate(-6.74,3.49,1.52,(x,y,z)=>{suitcase(x-.1,y,z,.15,0x9c816a);jerrycan(x+.42,y,z-.15,1.3);});
    crate(-1.8,7.18,1.14,(x,y,z)=>{blanket(x-.25,y,z,cloths[0],.1,4);for(let j=0;j<2;j++)bottle(x+.2+j*.11,y,z+.15-j*.12,.28);});
    crate(-.48,7.18,1.72,(x,y,z)=>{carton(x-.25,y,z,.48,.32,.4,.15);lathe(x+.3,y,z,[[.12,0],[.14,.11],[.13,.2],[.145,.205],[.02,.24],[.02,.265],[0,.267]],0x8c938d,10);});
    lockerTop(2.03,-12.36,2.2,1);
    // Family walls: absent pictures leave their paler rectangles behind.
    const gallery=(u,n)=>{
      for(let j=0;j<n;j++){
        const x=u+(j-(n-1)/2)*.72,y=1.93+(j%2)*.1;
        if(j===1){face('wall',0xfff7e2,x,y,.004,.46,.58);tube([x,y+.32,0],[x,y+.33,.025],.004,iron,'solid',4);}
        else frame(x,y,j%2?.52:.42,j%2?.42:.56,j%3===2?1:j===3?3:0,rand(-.1,.1));
      }
    };
    at(-8.1,-4.075,0,()=>{gallery(0,4);lightSwitch(-1.35);});
    at(-2.9,-3.985,0,()=>{gallery(.25,5);outlet(1.95,.38);});
    at(-6.35,5.525,0,()=>{gallery(.2,3);});
    at(10.7,-3.625,pi,()=>{gallery(-.6,3);});
    at(-5.3,5.215,pi,()=>{for(let r=0;r<2;r++){bracketShelf(-.3,1.45+r*.48,1.9);books(-.55,1.45+r*.48,1.25,.16,.11,.95);}plant(.38,1.45,.13);});
    at(4.35,5.215,pi,()=>{frame(.7,1.85,.95,.66,3,-.04);hooks(-1.15,1.78,4,[cloths[4],0,cloths[1],0]);shoes(-1.55,.17);shoes(-1.22,.18,.2,0x8b4a3b);});
    at(4.305,0,-pi/2,()=>{clock(.55,2.4);frame(1.05,1.8,.45,.6,0,.06);});
    at(4.615,-5.45,pi/2,()=>{bracketShelf(0,1.6,1.7);books(-.2,1.6,1.1,.16,.11,.9);photo(.62,1.605,.12);frame(-.1,2.32,.7,.48,1,.05);});
    at(4.615,-11.2,pi/2,()=>{hooks(.1,1.8,3,[cloths[2],0,0]);suitcase(-.8,.003,.14,0,0xab8a70,-.05);shoes(.2,.17);});
    at(12,-3.315,0,()=>{bracketShelf(0,1.6,1.7);books(0,1.6,1.55,.16,.11,.95);frame(0,2.25,.62,.44,3,.03);});
    // Kitchen corner: patched plumbing, pans and rationed water.
    at(-5.965,-10.8,pi/2,()=>{
      sink(-.9);bracketShelf(.65,1.52,1.7);bracketShelf(.65,2.02,1.7);
      for(let j=0;j<4;j++){const u=.05+j*.36,h=j%2?.12:.17;lathe(u,1.52,.125,[[.075,0],[.09,h],[.095,h+.005],[0,.03]],[steel,0x9b5743,0x647b73][j%3],8);tube([u+.08,1.52+h*.8,.13],[u+.09,1.52+h*.8,.24],.009,shadow,'solid',4);}
      for(let j=0;j<4;j++)mug(.05+j*.15,2.02,.12,[enamel,0xa9553f,0x567b88,mustard][j],1);drugs(1.08,2.02,.7);
      for(let j=0;j<4;j++){const u=.15+j*.24;tube([u,1.38,.02],[u,1.36,.045],.005,steel,'solid',4);tube([u,1.36,.04],[u,1.14,.04],.007,steel,'solid',4);tube([u,1.13,.028],[u,1.13,.05],.034,steel,'solid',7);}
      jerrycan(.3,.002,.12);jerrycan(.68,.002,.12,0,0x8a5c43);
    });
    at(-3.9,-4.295,pi,()=>{frame(.3,1.86,.8,.56,1,.07);hooks(-1.15,1.78,3,[0,0xa99c7e,cloths[4]]);for(let j=0;j<4;j++)drawing(1.05+(j%2)*.36,1.98-(j>>1)*.28,rand(-.1,.1));});
    at(3.4,-4.295,pi,()=>{frame(0,1.8,.62,.8,1,-.05);lightSwitch(.72);});
    at(4.305,-5.65,-pi/2,()=>{airCon(0,2.6);frame(.1,1.72,.42,.56,0,.03);});
    at(-6.275,-5.4,-pi/2,()=>{hooks(-.1,1.78,4,[cloths[0],cloths[3],0,0]);shoes(-.35,.17);});
    // Here the stairwell projects past the partition. Hang the frame on
    // the exposed face of the stairwell.
    at(-6.48,-10.7,-pi/2,()=>{frame(.4,1.8,.6,.8,1,.03);});
    // The locked room: bottles, empty tins, a scratched calendar and cut cord.
    W(8.15,()=>{
      for(let g=0;g<9;g++){const u=-.66+(g%5)*.28,y=1.68-(g/5|0)*.24;
        for(let j=0;j<(g===8?2:4);j++)quad('solid',0x564b3e,[u+j*.036,y,.004],[u+.007+j*.036,y+.004,.004],[u+.011+j*.036+rand(-.006,.006),y+.145,.004],[u+.004+j*.036,y+.14,.004]);
        if(g<8)quad('solid',0x564b3e,[u-.025,y+.03,.0055],[u+.14,y+.105,.0055],[u+.14,y+.113,.0055],[u-.025,y+.038,.0055]);}
      for(let j=0;j<4;j++)bottle(-.75+j*.13,.003,.13+.05*(j%2),.28);
      lathe(.62,.003,.15,[[.11,0],[.14,.27],[.147,.275],[.147,.29],[.13,.284],[.11,.03,shadow],[0,.03,shadow]],0x66777a,11);
      wire([[.48,.28,.17],[.5,.4,.12],[.62,.44,.08],[.74,.4,.12],[.76,.28,.17]],.005,steel);
      for(let j=0;j<4;j++)tube([-.2+j*.1,.003,.14+.04*(j%2)],[-.2+j*.1,.083,.14+.04*(j%2)],.036,[steel,0xa4583d,0x9a9b8a,steel][j],'solid',8);
    });
    wire([[-10.6,.03,9.5],[-10.45,.024,9.62],[-10.25,.024,9.5],[-10.35,.024,9.35],[-10.1,.024,9.28],[-9.96,.024,9.42]],.009,0xb2a27d);
    at(-4.475,10.3,-pi/2,()=>{
      // A single mattress, slumped under its own weight against the partition.
      // Ticking stripes follow the cover, with a tuft pulled in between each.
      const cuts=[0,.045,.09,.12,.225,.33,.36,.49,.62,.65,.765,.88,.91,.955,1];
      const lean=[[.012,.262],[.05,.292],[.19,.288],[.33,.25],[.48,.243],[.63,.213],[.78,.196],[.9,.166],[.953,.118],[.962,.05],[.945,.01]];
      cloth(weave,i=>i===2||i===5||i===8||i===11?0x7f9599:0xd6cbb1,cuts.length-1,lean.length-1,(s,t,i,j)=>{
        const u=cuts[i],[y,d]=lean[j],end=i===0||i===14,front=j>0&&j<8;
        const slump=.035*Math.sin(u*pi)*Math.sin(Math.min(1,y)*pi)-.03*Math.sin(u*pi)*(j>6?1:0);
        const tuft=front&&j%2===1&&(i===4||i===7||i===10)?.026:0;
        return [(u-.5)*1.85+(end?(u-.5)*-.012:0),y+(j>6?-.035*Math.sin(u*pi)+.008*Math.sin(u*14):0),
          d+slump-tuft-(end&&front?.026:0)+.004*Math.sin(u*31+j),(j===0?.45:end?.8:1)*(tuft?.72:1)];
      });
      for(const s of [-1,1])cloth(weave,0xc3b89f,2,4,(u,v)=>[s*(.921+.008*Math.sin(v*pi)),.012+v*.93,
        s>0?.262-.15*v-u*(.17-.06*v):.092-.09*v+u*(.17-.06*v),v?.9:.5]);
      frame(-.2,1.75,.5,.66,1,.12);
    });
    // Curtains frame intact windows without closing the lines of sight.
    W(0,()=>{windowDrapes(0,0x8c4b3d);radiator(0);});
    E(0,()=>windowDrapes(0,0x6d7b67));E(-5.2,()=>radiator(0));
    N(0,()=>{windowDrapes(0,0x657d7a);radiator(0);});
    S(2.8,()=>frame(-.1,1.8,.6,.8,1,.05));E(8.15,()=>{frame(0,1.85,.95,.66,3,-.06);outlet(.4,.4);});
    chair(11.75,.98,-5.44,.4,2.1,.3,0x856345);chair(-1.38,.9,11.62,-.7,2.1,-.35,0x856345);
    // Loose toys sit at the rug edge, low enough to keep the route readable.
    const block=(x,z,a,c,y=.013)=>slab(x,y+.031,z,.062,.062,.062,c,'solid',a);
    for(let j=0;j<7;j++)block(2.45+rand(-.3,.3),3.4+j*.08,rng()*pi,[red,mustard,teal,blue][j%4]);
    block(2.02,3.75,.3,mustard);block(2.03,3.75,.6,red,.0755);
    const car=pose(1.75,.017,3.18,.7);brick(car,0,.032,0,.17,.032,.078,red);brick(car,-.008,.062,0,.088,.03,.068,0xbd5a43);
    for(const u of [-.05,.05])for(const s of [-1,1])rod(car,[u,.015,s*.034],[u,.015,s*.046],.016,shadow,7);
    leaf(3,.0275,-1.8,1.2);leaf(-4.8,.0275,2.9,.4);crumple(8.2,.004,3.6);
    shards(-13.35,0,.4,2,13);shards(0,-12.4,2,.4,13);shards(13.35,-5.2,.4,2,12);casings(12.9,3.95,9,.5);
    fan(11.8,-9.1,0x6e5038);pendant(-2.4,-7.4,2.45,0x8d5141,true);pendant(-10.6,-2.5,2.45,0xb69560);
    dangling(-.4,8.9,.35,.75);spall(1.4,-6.3,.75);detector(-1.6,-5.4);detector(-5.5,9.7);
    ceilingRun(-5.9,4.3,-9.2);
  }
  /*@@include(derelict.js)*/
  [clinicReception,medicalWard,administration,residence][i]?.();
  derelict(i);
  props?.finish(i);
  seed=kept;
}
