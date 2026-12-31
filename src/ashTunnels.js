// The galleries. Everything in here goes into batches of its own, so none of
// it is drawn from the trenches and nothing above is drawn from down here.
below=true;
const within=(list,x,z,gap=0)=>list.some(([l,f,r,t])=>x>l-gap&&x<r+gap&&z>f-gap&&z<t+gap);
const hollow=(x,z)=>within(cuts,x,z)||within(tunnels,x,z)||within(crawls,x,z);
const CEILING=2.17,wide=.56;

// A board against a wall: its face, its two long edges and one split end.
// Runs from (x,z) to (X,Z) at height y, `off` in front of the wall.
function lath(x,z,X,Z,y,h,nx,nz,off,light,rise=0,thick=.034){
  const b=batch('timber',(x+X)/2,(z+Z)/2),len=Math.hypot(X-x,Z-z),u=roll()*3,v=roll();
  const flip=(-(Z-z)*nx+(X-x)*nz)<0;
  const at=(end,up,out,k)=>vertex(b,(end?X:x)+nx*(off+out),y+up+(end?rise:0),(end?Z:z)+nz*(off+out),
    u+(up+out)*1.52,v+(end?len:0)*.23,.235*light*k,.18*light*k,.126*light*k);
  const face=(p,q,r,s)=>flip?quad(b,p,s,r,q):quad(b,p,q,r,s);
  face(at(0,0,thick,.86),at(1,0,thick,.86),at(1,h,thick,1),at(0,h,thick,1));
  face(at(0,h,thick,1.1),at(1,h,thick,1.1),at(1,h,0,.7),at(0,h,0,.7));
  face(at(0,0,0,.3),at(1,0,0,.3),at(1,0,thick,.4),at(0,0,thick,.4));
}
// A box of six flat faces, for crates, bunks and doors.
function boxed(kind,x,y,z,w,h,d,yaw,rgb,light=1){
  const b=batch(kind,x,z),c=cos(yaw),s=sin(yaw),u=roll()*2,v=roll();
  const put=(X,Y,Z,U,V,k)=>vertex(b,x+c*X*w/2+s*Z*d/2,y+Y*h/2,z-s*X*w/2+c*Z*d/2,u+U*1.3,v+V*.9,rgb[0]*light*k,rgb[1]*light*k,rgb[2]*light*k);
  for(const [n,a,e,A,E,k] of [[[1,0,0],[0,0,-1],[0,1,0],d,h,.8],[[-1,0,0],[0,0,1],[0,1,0],d,h,.8],[[0,1,0],[1,0,0],[0,0,-1],w,d,1.12],
    [[0,-1,0],[1,0,0],[0,0,1],w,d,.3],[[0,0,1],[1,0,0],[0,1,0],w,h,.92],[[0,0,-1],[-1,0,0],[0,1,0],w,h,.92]]){
    const flat=A>E,q=(i,j)=>put(n[0]+a[0]*i+e[0]*j,n[1]+a[1]*i+e[1]*j,n[2]+a[2]*i+e[2]*j,(flat?j*E:i*A)*.58,(flat?i*A:j*E)*.13,k*(.9+.2*roll()));
    quad(b,q(-1,-1),q(1,-1),q(1,1),q(-1,1));
  }
}
// Loam behind everything, so that no crack between two boards shows the sky.
function backing(x,y,z,X,Y,Z,u,v,w){
  const b=batch('earth',(x+X)/2,(z+Z)/2),k=.03;
  const a=[[x,y,z],[x+u,y+v,z+w],[X,Y,Z],[X-u,Y-v,Z-w]].map(p=>vertex(b,...p,p[0]*wide,p[1]*wide+p[2]*wide,k,k*.86,k*.74));
  quad(b,...a);quad(b,a[3],a[2],a[1],a[0]);
}
for(const [l,f,r,t] of [...tunnels,...crawls])for(const y of [-.3,2.46])backing(l-.3,y,f-.3,r+.3,y,t+.3,r-l+.6,0,0);
const deal=[.235,.18,.126],canvas=[.17,.155,.12];

// Pick marks and slumps in the clay. The two ends of every length of wall
// stay on the line, so that neighbours always meet.
const claws=floor.claws,shutters=floor.shutters;
function lining({x,z,X,Z,nx,nz}){
  const len=Math.hypot(X-x,Z-z),tx=(X-x)/len,tz=(Z-z)/len;
  const mx=(x+X)/2+nx*.06,mz=(z+Z)/2+nz*.06;
  const low=within(crawls,mx,mz),top=low?1.42:CEILING+.1;
  if(within(cuts,mx,mz)||!low&&!within(tunnels,mx,mz))return;
  {
    // Run on into an inside corner, but stop dead at the edge of an opening.
    const s0=hollow(x-tx*.12-nx*.1,z-tz*.12-nz*.1)?0:.24,s1=hollow(X+tx*.12-nx*.1,Z+tz*.12-nz*.1)?0:.24;
    const X0=x-tx*s0-nx*.17,Z0=z-tz*s0-nz*.17,X1=X+tx*s1-nx*.17,Z1=Z+tz*s1-nz*.17;
    floor.backing.push({x:X0,z:Z0,X:X1,Z:Z1,nx,nz,under:true});
    backing(X0,-.4,Z0,X1,2.5,Z1,X1-X0,0,Z1-Z0);
  }
  const b=batch('earth',mx,mz),n=max(1,Math.ceil(len/.31)),rows=[-.14,.16,.45,.78,1.1,1.42,1.72,1.98,2.3].filter(y=>y<top+.3);
  const flip=(-tz*nx+tx*nz)<0,first=b.pos.length/3;
  for(let j=0;j<=n;j++)for(const y of rows){
    const s=len*j/n,ends=sat(4*min(s,len-s));
    const px=x+tx*s,pz=z+tz*s,rough=noise(px*1.7+y*1.1+3,pz*1.7-y*.9),broad=noise(px*.6-8,pz*.6+y*.4);
    const out=-.035+(.055*rough+.05*broad+rand(-.018,.018)-.05*sat(y-1.7))*ends+(y<0?.1:y<.2?.05:0)*ends;
    const damp=.42+.5*sat(y*.8),k=damp*(.92+.3*rough+.22*broad+rand(-.14,.14));
    vertex(b,px+nx*out,min(y,top),pz+nz*out,s*wide+x,y*wide+z,k*.142,k*.121,k*.103);
  }
  const m=rows.length;
  for(let j=0;j<n;j++)for(let i=0;i<m-1;i++){
    const a=first+j*m+i,c=a+m;
    if(flip)quad(b,a,a+1,c+1,c);else quad(b,a,c,c+1,a+1);
    if(roll()<.05){
      const r=rand(.03,.085);
      bankClod(b,...(flip?[a,a+1,c+1]:[a,c,c+1]),r,rand(.4,1.2));
    }
  }
  if(low)return;
  // Lagging boards, one bay between posts at a time. Some bays have lost
  // theirs, and in a few of them one board is missing at chest height.
  const bays=max(1,Math.round(len/1.18));
  for(let k=0;k<bays;k++){
    const s=len*k/bays+.03,e=len*(k+1)/bays-.03,cx=x+tx*(s+e)/2,cz=z+tz*(s+e)/2;
    if(e-s<.2)continue;
    const claw=claws.some(c=>c.nx===nx&&c.nz===nz&&Math.hypot(c.x-cx,c.z-cz)<.62);
    if(shutters.some(c=>c.nx===nx&&c.nz===nz&&Math.hypot(c.x-cx,c.z-cz)<1))continue;
    if(!claw&&roll()<.26){
      if(roll()<.5)rootlet(cx+nx*.02,rand(1.3,2),cz+nz*.02,nx*.5,nz*.5,rand(.008,.018),rand(-.7,-.3));
      continue;
    }
    for(let y=.05;y<1.98;y+=.2){
      if(claw&&y>.98&&y<1.36){continue}
      if(roll()<(claw?.03:.1))continue;
      const h=rand(.168,.192),short=roll()<.14?rand(.1,.45)*(e-s):0,lead=roll()<.5?short:0;
      lath(x+tx*(s+lead),z+tz*(s+lead),x+tx*(e-short+lead),z+tz*(e-short+lead),y+rand(-.008,.008),h,nx,nz,rand(.012,.03),rand(.34,1.02),rand(-.02,.02));
    }
    if(claw)lath(x+tx*(s+.02),z+tz*(s+.02),x+tx*(e-.02),z+tz*(e-.02),.98,.42,nx,nz,-.03,.012,0,.004);
  }
}
for(const rim of dugRims)lining(rim);

// The underside of the hill, then boards laid over the caps.
function overhead([l,f,r,t],top){
  const nx=Math.ceil((r-l)/.52),nz=Math.ceil((t-f)/.52),b=batch('earth',(l+r)/2,(f+t)/2),first=b.pos.length/3;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=lerp(l-.06,r+.06,i/nx),z=lerp(f-.06,t+.06,j/nz),k=.62+.3*noise(x*2.1,z*2.1);
    vertex(b,x,top+.05*noise(x*1.9,z*1.9),z,x*wide,z*wide,k*.13,k*.112,k*.096);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=first+j*(nx+1)+i;quad(b,a,a+1,a+nx+2,a+nx+1)}
}
for(const r of tunnels)overhead(r,CEILING);
for(const r of crawls)overhead(r,1.42);
function rafter(x,y,z,X,Z,w,light){
  // Seen only from underneath.
  const b=batch('timber',(x+X)/2,(z+Z)/2),len=Math.hypot(X-x,Z-z),ox=(Z-z)/len*w/2,oz=-(X-x)/len*w/2,u=roll()*3,v=roll();
  const at=(e,s,up,k)=>vertex(b,(e?X:x)+ox*s,y+up,(e?Z:z)+oz*s,u+s*w*.76,v+(e?len:0)*.23,.235*light*k,.18*light*k,.126*light*k);
  quad(b,at(0,-1,0,.9),at(1,-1,0,.9),at(1,1,0,1),at(0,1,0,1));
  quad(b,at(0,-1,.03,.5),at(1,-1,.03,.5),at(1,-1,0,.6),at(0,-1,0,.6));
  quad(b,at(0,1,0,.6),at(1,1,0,.6),at(1,1,.03,.5),at(0,1,.03,.5));
}
const sets=[];
function timber([l,f,r,t],room){
  const alongX=room||r-l>t-f,a=alongX?l:f,e=alongX?r:t,c=alongX?(f+t)/2:(l+r)/2,half=(alongX?t-f:r-l)/2;
  const n=max(1,Math.round((e-a)/1.18)),at=(s,o)=>alongX?[s,c+o]:[c+o,s];
  const good=[];
  for(let i=0;i<=n;i++){
    const s=a+.12+(e-a-.24)*i/n,ends=[-1,1].map(k=>{const [x,z]=at(s,k*(half+.16));return !hollow(x,z)});
    if(sets.some(([x,z])=>{const [X,Z]=at(s,0);return Math.hypot(X-x,Z-z)<.55}))continue;
    for(const k of [0,1])if(ends[k]){
      const [x,z]=at(s,(k?1:-1)*(half-.045));
      pole(pt(x,-.08,z),pt(x+rand(-.02,.02),2.04,z+rand(-.02,.02)),rand(.072,.09),rand(.066,.08),rand(.5,.95),7,false);
      contact(x,z,.2,.2,.5);
    }
    if(!ends[0]||!ends[1])continue;
    const [x,z]=at(s,-half-.02),[X,Z]=at(s,half+.02),sag=rand(-.03,.02);
    pole(pt(x,2.045,z),pt((x+X)/2,2.04+sag,(z+Z)/2),.085,.082,rand(.5,.9),7);
    pole(pt((x+X)/2,2.04+sag,(z+Z)/2),pt(X,2.045,Z),.082,.085,rand(.5,.9),7);
    sets.push(at(s,0));good.push(s);
  }
  // Roof boards run from cap to cap. Gaps show the clay, and let it through.
  for(let i=0;i+1<good.length;i++){
    if(good[i+1]-good[i]>2.6)continue;
    for(let o=-half+.1;o<half-.05;o+=.21){
      if(roll()<.17)continue;
      const [x,z]=at(good[i]-.04,o+rand(-.015,.015)),[X,Z]=at(good[i+1]+.04,o+rand(-.02,.02));
      rafter(x,rand(2.112,2.128),z,X,Z,rand(.165,.195),rand(.3,.85));
    }
  }
}
for(const r of floor.passages)timber(r);
for(const r of floor.rooms)timber(r,true);

// Share the grid and vertex heights at a doorway. Assign each cell to
// exactly one side so the two mud shaders never fight for a fragment.
for(let iz=0;iz<3;iz++)for(let ix=0;ix<3;ix++){
  const b=batch('mud',15*(ix-1),15*(iz-1)),from=[-22.5+15*ix,-22.5+15*iz],pitch=15/68,count=69,laid=new Int32Array(count*count).fill(-1);
  const under=(x,z)=>(within(tunnels,x,z,.2)||within(crawls,x,z,.2))&&!outdoorCell(x,z);
  function lay(i,j){
    const at=j*count+i;
    if(laid[at]>=0)return laid[at];
    const x=from[0]+i*pitch,z=from[1]+j*pitch,light=.86*(1+.42*noise(.33*x,.33*z)+.24*noise(1.97*x,1.97*z)+.26*noise(5*x,5*z)),clay=noise(.84*x,.84*z);
    return laid[at]=vertex(b,x,bedY(x,z),z,.386*x+.155*z,.386*z-.155*x,light*(.126+.018*clay),light*.105,light*(.09-.021*clay));
  }
  for(let j=1;j<count;j++)for(let i=1;i<count;i++)
    if(under(from[0]+(i-.5)*pitch,from[1]+(j-.5)*pitch))quad(b,lay(i,j),lay(i,j-1),lay(i-1,j-1),lay(i-1,j));
  if(!b.idx.length)batches.delete(b.key);
}

// The low ends of the crawls: clay down to knee height behind a heavy sill.
for(const [l,f,r,t] of crawls)for(const [z,n] of [[f+.1,-1],[t-.1,1]]){
  const b=batch('earth',(l+r)/2,z),x0=l-.1,x1=r+.1,at=(x,y)=>vertex(b,x,y,z,x*wide,y*wide,.085,.073,.062);
  const q=[at(x0,1.36),at(x1,1.36),at(x1,2.3),at(x0,2.3)];
  if(n>0)quad(b,...q);else quad(b,q[1],q[0],q[3],q[2]);
  pole(pt(x0-.1,1.33,z+n*.05),pt(x1+.1,1.36,z+n*.05),.08,.075,.7,7);
  for(const x of [x0+.03,x1-.03])pole(pt(x,-.05,z+n*.05),pt(x,1.32,z+n*.05),.07,.065,.62,7);
}

// A body under a blanket. The cloth keeps the shape of what is beneath it.
function shroud(x,y,z,len,wide2,alongX,tone,turned){
  const b=batch('sack',x,z),nu=16,nv=7,first=b.pos.length/3,lean=rand(-.1,.1);
  const shape=u=>u<.13?.17*sin(PI*sat(u/.15))+.05:u<.5?.2-.03*cos((u-.13)*17):u<.86?.15-.035*sin((u-.5)*9)+(turned?.09*Math.exp(-(((u-.67)/.07)**2)):0):.19*Math.exp(-(((u-.93)/.045)**2))+.07;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    const u=i/nu,v=j/nv*2-1,side=sat(1-abs(v)**2.6),h=shape(u)*side*(1+lean*v);
    const X=(u-.5)*len,Z=v*wide2/2*(.86+.2*sin(u*9)),drop=abs(v)>.95?-.16:0;
    const fold=.012*sin(23*u+7*v)+.01*sin(41*u-5*v),k=tone*(.72+.5*side+2.5*fold);
    vertex(b,x+(alongX?X:Z),y+h+drop+fold,z+(alongX?Z:X),u*2.1,v*.55+.5,canvas[0]*k,canvas[1]*k,canvas[2]*k);
  }
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const a=first+i*(nv+1)+j,c=a+nv+1;
    if(alongX)quad(b,a,a+1,c+1,c);else quad(b,a,c,c+1,a+1);
  }
}
// A greatcoat and a helmet on a peg. In this light that is a man.
function greatcoat({x,z,nx,nz}){
  const b=batch('sack',x,z),first=b.pos.length/3,rows=9,n=14,ox=nz,oz=-nx;
  const half=[.31,.29,.255,.24,.22,.215,.235,.225,.11,.05],deep=[.17,.16,.14,.13,.125,.13,.135,.12,.07,.045];
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const a=tau*i/n,t=j/rows,y=.46+1.18*t,pleat=1+.09*sin(6*a+j*.3)*(1-t),u=half[j]*cos(a)*pleat,w=deep[j]*sin(a)*pleat+.17;
    const k=(.4+.3*sin(a)+.13*sin(6*a))*(.7+.5*t);
    vertex(b,x+ox*u+nx*w,y-(j===0?.03*sin(5*a):0),z+oz*u+nz*w,i/n*1.6,t*1.3,.1*k,.096*k,.08*k);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const p=first+j*(n+1)+i,q=p+n+1;quad(b,p,q,q+1,p+1)}
  // Sleeves hang straight, with nothing in them.
  for(const s of [-1,1])pole(pt(x+ox*s*.235+nx*.18,1.5,z+oz*s*.235+nz*.18),pt(x+ox*s*.3+nx*.21,.86,z+oz*s*.3+nz*.21),.068,.055,.17,8);
  const dome=b.pos.length/3;
  for(let j=0;j<=4;j++)for(let i=0;i<=12;i++){
    const a=tau*i/12,t=j/4*PI/2,flare=j===0?1.2:1,k=.55+.4*sin(t);
    vertex(b,x+nx*.19+ox*.125*flare*cos(t)*cos(a)+nx*.15*flare*cos(t)*sin(a),1.69+.15*sin(t)-(j===0?.02:0),z+nz*.19+oz*.125*flare*cos(t)*cos(a)+nz*.15*flare*cos(t)*sin(a),i*.03,j*.05,.075*k,.078*k,.052*k);
  }
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){const p=dome+j*13+i,q=p+13;quad(b,p,q,q+1,p+1)}
}
for(const c of floor.coats)greatcoat(c);

for(const {kind,x,z,w,d,h,across,i,far} of floor.fittings){
  const place=(u,v)=>across?[x+u,z+v]:[x+v,z+u],yaw=across?0:PI/2;
  if(kind==='bunk'){
    for(const u of [-w/2+.05,w/2-.05])for(const v of [-d/2+.05,d/2-.05]){const [X,Z]=place(u,v);boxed('timber',X,.84,Z,.075,1.7,.075,yaw,deal,.55)}
    for(const y of [.4,1.24]){
      for(let k=0;k<5;k++){const [X,Z]=place(0,-d/2+.1+k*(d-.2)/4);boxed('timber',X,y,Z,w-.06,.028,.13,yaw,deal,rand(.4,.8))}
      for(const v of [-d/2+.03,d/2-.03]){const [X,Z]=place(0,v);boxed('timber',X,y+.05,Z,w,.12,.03,yaw,deal,.6)}
      // Most are empty. Three in each room are not.
      if((i*3+(y>1?1:0)+(far?1:0))%3===0)shroud(x,y+.04,z,w-.12,d-.02,across,rand(.55,.85),y>1);
      else if(roll()<.7){const [X,Z]=place(rand(-.4,.4),0);boxed('sack',X,y+.06,Z,rand(.5,.8),.08,d*.7,yaw+rand(-.1,.1),canvas,rand(.4,.7))}
    }
  }else if(kind==='litter'){
    for(const v of [-.24,.24]){const [X,Z]=place(-w/2-.12,v),[X2,Z2]=place(w/2+.12,v);pole(pt(X,.74,Z),pt(X2,.75,Z2),.022,.022,.9,6)}
    for(const u of [-w*.33,w*.33])for(const v of [-.24,.24]){const [X,Z]=place(u,v),[X2,Z2]=place(u+(v>0?.1:-.1),v);pole(pt(X,-.04,Z),pt(X2,.74,Z2),.026,.024,.7,6)}
    boxed('sack',x,.735,z,w,.02,.5,yaw,canvas,.5);
    shroud(x,.75,z,w-.05,d+.06,across,.95,i%2>0);
  }else{
    // Ammunition boxes and tins, stacked by somebody tired.
    const n=h>.8?3:2;
    for(let k=0;k<n;k++){
      const H=h/n,turn=yaw+rand(-.12,.12);
      boxed('timber',x+rand(-.03,.03),H*(k+.5),z+rand(-.03,.03),w*.96,H*.97,d*.94,turn,deal,rand(.5,.85));
      for(const u of [-.36,.36]){const [X,Z]=place(u*w,0);boxed('timber',X,H*(k+.5),Z,.05,H*.99,d*1.0,turn,deal,.42)}
    }
  }
  contact(x,z,(across?w:d)*.7,(across?d:w)*.7,.6);
}
// Loose boards, clods and rubble along the foot of the walls.
for(const [l,f,r,t] of [...tunnels,...crawls])for(let i=0;i<(r-l)*(t-f)*2.2;i++){
  const x=rand(l,r),z=rand(f,t);
  chip(x,rand(-.004,.02),z,rand(.018,.075),rand(.4,1.1),rand(.35,.8),true);
}
finish(true);
below=false;

// A plank front closes each gap in the bank round a doorway. It stands in the
// open, so it is lit and hidden along with the trench.
for(const {x,z,w,nx,nz} of mouths){
  const tx=-nz,tz=nx,at=(s,o)=>[x+tx*s+nx*o,z+tz*s+nz*o],h=w/2;
  for(const s of [-1,1]){
    const [X,Z]=at(s*(h+.03),.1);
    pole(pt(X,-.1,Z),pt(X+rand(-.03,.03),2.2,Z+rand(-.03,.03)),.115,.1,.8,9);
    const [a,b]=at(s*(h+.02),.03),[c,d]=at(s*(h+.52),-.02);
    for(let y=.02;y<2.5;y+=.2)lath(a,b,c,d,y,rand(.175,.196),nx,nz,0,rand(.4,.95),rand(-.02,.02));
  }
  const [a,b]=at(-h-.34,.12),[c,d]=at(h+.34,.12);
  pole(pt(a,2.13,b),pt(c,2.15,d),.12,.11,.74,9);
  for(let y=2.2;y<2.66;y+=.17){const e=rand(.3,.5),[p,q]=at(-h-e,.0),[u,v]=at(h+e,.0);lath(p,q,u,v,y,.16,nx,nz,.02,rand(.4,.8),rand(-.03,.03))}
  // Behind the bank, the first half metre of gallery is boarded all round.
  for(const s of [-1,1]){
    const [p,q]=at(s*(h+.02),.12),[u,v]=at(s*(h+.02),-.5);
    for(let y=.02;y<2.1;y+=.2)lath(p,q,u,v,y,.19,-s*tx,-s*tz,0,rand(.35,.7));
  }
  const [p,q]=at(0,-.18);boxed('timber',p,2.13,q,nx?.7:w+.1,.05,nx?w+.1:.7,0,deal,.4);
}
finish(true);
const firstRail=root.children.length;
// Ladders: two rails and a dozen rungs, polished in the middle by boots.
for(const l of floor.ladders){
  const tx=-l.nz,tz=l.nx,lean=.16;
  for(const s of [-.23,.23])pole(pt(l.x+tx*s-l.nx*.05,-.12,l.z+tz*s-l.nz*.05),pt(l.x+tx*s+l.nx*lean,3.42,l.z+tz*s+l.nz*lean),.036,.032,1.15,7);
  for(let y=.22;y<3.25;y+=.27){
    const o=-.05+(lean+.05)*y/3.42;
    pole(pt(l.x-tx*.26+l.nx*o,y,l.z-tz*.26+l.nz*o),pt(l.x+tx*.26+l.nx*o,y+rand(-.012,.012),l.z+tz*.26+l.nz*o),.024,.024,rand(1.1,1.6),6);
  }
}
finish(true);
floor.rails=root.children.slice(firstRail);
for(const m of floor.rails)m.userData.ladder=true;
