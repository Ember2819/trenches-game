  // The clinic is a cast frame with hollow block infill under a coat of
  // render. Each part of the breach fails in its own way: blockwork steps
  // back along its joints, render lets go in sheets, and cast members shear
  // and stay strung together by their steel.
  const blockTone=[0xa89f91,0x978e81,0xb3a999,0x8c8478],bared=[0xb29e85,0xa99780,0x948878,rock];
  const steel=[0x54453b,0x483c35,0x664b3c,0x3f3731];
  // A convex face with its own planar mapping, turned away from the body it
  // belongs to. Bare faces sample only the aggregate in the wall sheet.
  function facet(c,points,body,shade=1,bare=false){
    const n=points.length;
    let nx=0,ny=0,nz=0,mx=0,my=0,mz=0;
    for(let i=0;i<n;i++){
      const p=points[i],q=points[(i+1)%n];
      nx+=(p[1]-q[1])*(p[2]+q[2]);ny+=(p[2]-q[2])*(p[0]+q[0]);nz+=(p[0]-q[0])*(p[1]+q[1]);
      mx+=p[0]/n;my+=p[1]/n;mz+=p[2]/n;
    }
    const size=Math.hypot(nx,ny,nz);
    if(size<1e-6)return;
    const flip=nx*(mx-body[0])+ny*(my-body[1])+nz*(mz-body[2])<0,k=(flip?-1:1)/size;
    nx*=k;ny*=k;nz*=k;
    const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz);
    const U=ay>ax&&ay>az||az>=ax?0:2,V=ay>ax&&ay>az?2:1,m=[mx,my,mz];
    const du=bare?rand(.775,.815):0,dv=bare?rand(.78,.82):0;
    const key=region('wall',ox+mx*co+mz*si,my,oz+mz*co-mx*si);
    const b=(batches.wall??=[])[key]??=newBatch('wall'),j=b.verts;
    b.verts+=n;
    while(b.verts*stride>b.data.length||b.count+3*n>b.idx.length)growBatch(b);
    const color=rgb(c),d=b.data;
    for(let i=0,o=j*stride;i<n;i++){
      const t=flip?n-1-i:i,p=points[t],l=shade.length?shade[t]:shade;
      d[o++]=ox+p[0]*co+p[2]*si;d[o++]=p[1];d[o++]=oz+p[2]*co-p[0]*si;
      d[o++]=color[0]*l;d[o++]=color[1]*l;d[o++]=color[2]*l;
      d[o++]=nx*co+nz*si;d[o++]=ny;d[o++]=nz*co-nx*si;
      d[o++]=bare?du+Math.max(-.055,Math.min(.055,(p[U]-m[U])/3.1)):p[U]/3.53;
      d[o++]=bare?dv+Math.max(-.07,Math.min(.07,(p[V]-m[V])/3.1)):p[V]/3.53;
    }
    for(let i=2;i<n;i++){b.idx[b.count++]=j;b.idx[b.count++]=j+i-1;b.idx[b.count++]=j+i}
  }
  // Break a few authored points into uneven lengths. Long runs keep their
  // direction while the short ones between them carry the chips.
  function fracture(line,rough=.17,passes=2,least=.13){
    for(let k=0;k<passes;k++){
      const next=[line[0]];
      for(let i=1;i<line.length;i++){
        const [x,y]=line[i-1],[X,Y]=line[i],dx=X-x,dy=Y-y,len=Math.hypot(dx,dy);
        if(len>least&&rng()<.87){
          const t=rand(.22,.78),o=rand(-1,1)*rough;
          const u=Math.max(x+.008,Math.min(X-.008,x+dx*t-dy*o));
          next.push([u,y+dy*t+Math.min(.5,Math.abs(dx))*o]);
        }
        next.push([X,Y]);
      }
      line=next;
    }
    return line;
  }
  function follow(line,x){
    let i=1;
    while(i<line.length-1&&line[i][0]<x)i++;
    const [a,b]=line[i-1],[c,d]=line[i];
    return b+(d-b)*Math.max(0,Math.min(1,(x-a)/(c-a||1)));
  }
  function rebar(points,r=.0095,c=pick(steel)){
    for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,c,'solid',i===1||r>.009?4:3);
  }
  function lost(count){
    // The strips this replaced drew from the shared sequence.
    for(let j=0;j<count;j++){rng();rng();if(rng()<.41){rng();rng();rng();rng()}}
  }
  // A coat of render from its rooted edge to a torn one. The lip is pale
  // where the lime has snapped, so it reads against the blocks behind.
  function coat(line,base,z,face,c,dado=0,thick=.034){
    const f=z+face*thick,up=line.some(p=>p[1]>base);
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],[X,Y]=line[i],body=[(x+X)/2,base,z-face];
      const piece=(a,b,A,B,tone,l,L)=>facet(tone,[[x,a,f],[X,A,f],[X,B,f],[x,b,f]],[body[0],(a+b)/2,z-face],[l,l,L,L]);
      if(dado&&Math.max(y,Y)>dado+.02){
        const lo=Math.min(y,dado),hi=Math.min(Y,dado);
        piece(base,lo,base,hi,tint,1,1.2);piece(lo,y,hi,Y,c,.94,1);
      }else piece(base,y,base,Y,dado?tint:c,dado?1:.9,dado?1.15:1);
      facet(0xe3d8c4,[[x,y,f],[X,Y,f],[X,Y+(up?-.012:.012),z],[x,y+(up?-.012:.012),z]],
        [body[0],(y+Y)/2+(up?-1:1),z],up?1.12:.72,true);
    }
  }
  // Courses of 200 mm block from a sound edge towards the hole. Each reach
  // is how much of that course still stands. Hanging courses build downward.
  function blockwork(x,dir,y,reach,z,depth,{up=1,near=false,dado=0}={}){
    const h=.2,f=z+depth/2-.034,b=z-depth/2+.034,X=u=>x+dir*u,n=reach.length;
    const drop=reach.map(()=>[rand(-.11,.05),rand(-.13,.04)]);
    function tear(loose){
      const pts=[[0,y+up*(n*h-rand(.02,.1))]];
      for(let j=n-1;j>=0;j--){
        const u=reach[j]-rand(.05,loose);
        if(u>pts.at(-1)[0]+.03)pts.push([u,y+up*h*(j+rand(.3,.86))]);
      }
      pts.push([Math.max(reach[0]-.04,pts.at(-1)[0]+.02),y+up*rand(.02,.13)]);
      const line=fracture(pts,up>0?.34:.2,near?3:2,.1).map(([u,v])=>{
        // The coat never bridges the open air above a missing block.
        let top=0;
        while(top<n&&reach[top]+drop[top][1]>u)top++;
        return [X(u),up>0?Math.min(v,y+top*h-.004):Math.max(v,y-top*h+.004)];
      });
      return dir>0?line:line.reverse();
    }
    const street=tear(.62),room=tear(near?.5:.3);
    coat(street,y,f,1,plaster);
    if(near)coat(room,y,b,-1,plaster,dado);
    else facet(rock,[[x,y,f],[X(reach[0]),y,f],[X(reach[0]),y,b],[x,y,b]],[x,y+up,z],.45);
    for(let j=0;j<n;j++){
      const r=reach[j],a=y+up*j*h,c=a+up*h,lo=Math.min(a,c),hi=Math.max(a,c),mid=(lo+hi)/2;
      const [e0,e1]=up>0?drop[j]:[...drop[j]].reverse(),end=v=>X(r+(v===lo?e0:e1));
      const tone=pick(blockTone);
      for(const [line,g,s] of near?[[street,f,1],[room,b,-1]]:[[street,f,1]]){
        const hidden=(u,v)=>{const q=follow(line,X(u));return up>0?q>v+.01:q<v-.01};
        const far=up>0?hi:lo;
        if(hidden(0,far)&&hidden(r*.5,far)&&hidden(r,far))continue;
        facet(0x7f766a,[[x,lo,g-s*.013],[end(lo),lo,g-s*.013],[end(hi),hi,g-s*.013],[x,hi,g-s*.013]],[X(r/2),mid,g-s],.5);
        for(let u=j%2?-.2:0;u<r-.05;u+=.4){
          const p=Math.max(0,u)+.006,q=Math.min(r,u+.394),last=u+.4>r,L=last?end(lo):X(q),R=last?end(hi):X(q);
          if(hidden(p,far)&&hidden((p+q)/2,far)&&hidden(q,far))continue;
          const w=g+s*rand(-.007,.005),l=rand(.72,1.02);
          facet(pick(blockTone),[[X(p),lo+.006,w],[L,lo+.006,w],[R,hi-.006,w],[X(p),hi-.006,w]],[X(r/2),mid,g-s],[l*.86,l*.86,l,l]);
        }
      }
      // Broken block ends open onto their cells. Others snapped at a web.
      const open=near&&rng()<.42,back=open?rand(.06,.13):rand(-.04,.06);
      const cuts=open?[f,f-.052,(f+b)/2+.028,(f+b)/2-.028,b+.052,b]:[f,f-.13,b+.12,b];
      const body=[X(r-.6),mid,z];
      for(let i=1;i<cuts.length;i++){
        const p=cuts[i-1],q=cuts[i],inner=open?i%2===0:i===2,k=inner?back:0,l=inner&&open?.38:rand(.62,.98);
        facet(inner&&open?0x7f766a:tone,[[end(lo)-dir*k,lo,p],[end(lo)-dir*k,lo,q],[end(hi)-dir*k,hi,q],[end(hi)-dir*k,hi,p]],body,l,true);
        if(inner&&open)for(const g of [p,q])
          facet(tone,[[end(lo),lo,g],[end(hi),hi,g],[end(hi)-dir*k,hi,g],[end(lo)-dir*k,lo,g]],[X(r),mid,g+(g===p?1:-1)],.5,true);
      }
      const next=reach[j+1]??0,ledge=[X((r+next)/2),a,z];
      if(r-next<.03)continue;
      if(!near){
        facet(tone,[[X(next),c,f],[X(r+drop[j][1]),c,f],[X(r+drop[j][1]),c,b],[X(next),c,b]],ledge,up>0?.95:.5,true);
        continue;
      }
      // Half a block at a time. Mortar still plugs some of the cells.
      for(let u=next;u<r-.04;u+=.2){
        const q=Math.min(r+(u+.2>=r-.04?drop[j][1]:0),u+.2),l=up>0?rand(.8,1.08):rand(.4,.56);
        const outer=[[X(u),c,f],[X(q),c,f],[X(q),c,b],[X(u),c,b]];
        if(q-u<.13||rng()<.5){facet(tone,outer,ledge,l,true);continue}
        const A=u+.03,B=q-.03,F=f-.055,G=b+.055,rim=[[X(A),c,F],[X(B),c,F],[X(B),c,G],[X(A),c,G]];
        const v=c-up*rand(.07,.17),pit=rim.map(p=>[p[0],v,p[2]]),centre=[X((A+B)/2),(c+v)/2,(F+G)/2];
        for(let i=0;i<4;i++){
          const k=(i+1)%4,away=[2*rim[i][0]+2*rim[k][0]-3*centre[0],c,2*rim[i][2]+2*rim[k][2]-3*centre[2]];
          facet(tone,[outer[i],outer[k],rim[k],rim[i]],ledge,l,true);
          facet(tone,[rim[i],rim[k],pit[k],pit[i]],away,[.6*l,.6*l,.3,.3],true);
        }
        facet(0x7f766a,pit,[centre[0],c-up,centre[2]],.36,true);
      }
    }
  }
  function loft(rings,c,shade,bare,cap){
    const middle=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length,a[2]+p[2]/r.length],[0,0,0]);
    for(let i=1;i<rings.length;i++){
      const p=rings[i-1],q=rings[i],a=middle(p),b=middle(q),body=mid(a,b);
      for(let j=0;j<p.length;j++){
        const k=(j+1)%p.length,raw=bare(i,j);
        facet(raw?pick(bared):c,[p[j],p[k],q[k],q[j]],body,shade(i,j)*(raw?rand(.74,1.06):1),raw);
      }
    }
    if(cap)for(const [r,s] of cap<2?[[rings.at(-1),rings.at(-2)]]:[[rings.at(-1),rings.at(-2)],[rings[0],rings[1]]]){
      const a=middle(r),b=middle(s),tip=a.map((v,i)=>v+(v-b[i])*rand(.05,.3)+rand(-.02,.02));
      for(let j=0;j<r.length;j++)facet(pick(bared),[r[j],r[(j+1)%r.length],tip],b,rand(.55,1.04),true);
    }
  }
  // One bent link of the beam cage, still tied to a couple of its bars.
  function stirrup(x,y,z,w,h,lean=0,r=.0075){
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+lean*b*h/2,y+b*h/2,z+a*w/2]);
    rebar([...p,p[0]],r,steel[1]);
  }
  // The ring beam sheared near both columns. Its lower cover burst first,
  // leaving the cage exposed beyond a slanting break.
  function beamStub(s,length){
    const X=u=>s*(4.12-u),rings=[];
    for(const [t,k] of [[0,0],[.42,0],[.62,.28],[.78,.46],[.9,.78],[1,1]]){
      const u=t*length,j=()=>rand(-.035,.035)*Math.min(1,k*3);
      rings.push([[X(u-.1*k),3.1+.27*k+j(),12.76+.04*k],[X(u-.06*k),3.1+.21*k+j(),13.02+j()],
        [X(u-.03*k),3.1+.16*k+j(),13.245-.09*k+j()],[X(u+.05*k),3.36+.05*k+j(),13.245-.05*Math.min(1,k*3)+j()],
        [X(u+.15*k),3.59,13.245-.08*k+j()],[X(u+.17*k),3.59,12.76]]);
    }
    loft(rings,rock,(i,j)=>j<2?.55:j===5?.7:.95,(i,j)=>i>1,1);
    const e=length;
    const line=fracture([[0,3.07],[.38*e,3.075],[.5*e,3.21],[.66*e,3.27],[.74*e,3.44],[.86*e,3.585]],.2,2).map(([u,y])=>[X(u),Math.min(3.59,y)]);
    coat(s<0?line:line.reverse(),3.6,13.245,1,plaster);
    const reach=s<0?[.92,.66,.79,.36,.58]:[.52,.83,.44,.61];
    for(let i=0;i<reach.length;i++){
      const low=i<3,y=low?3.17:3.5,z=12.84+(low?i:i-3)*.17,out=reach[i],fall=low?rand(.2,.52):rand(.02,.13);
      rebar([[X(e*.55),y,z],[X(e+.05),y-.02,z],[X(e+out*.5),y-.09-fall*.26,z+rand(-.02,.05)],[X(e+out*.86),y-fall*.76,z+rand(-.04,.11)],[X(e+out),y-fall-.05,z+rand(-.05,.16)]],.0125);
    }
    for(let i=0;i<3;i++)stirrup(X(e*(.79+.02*i)+.13*i+.04),3.325-.017*i,13,.36+.02*i,.34,s*(.1+.21*i)*(i%2?-1:1));
  }
  // The floor plate tore back to its last sound row of bars. Plaster has
  // dropped from the soffit well inside the break and bared the mat.
  function tornSlab(y,line,root,near){
    // Lap the plate under the sound ceiling so no edge shows at the joint.
    y-=.002;root-=.02;
    const edge=fracture(line,.2,near?3:2,near?.17:.3),n=edge.length;
    const wave=rand(0,tau),low=[],ridge=[],high=[],skin=[];
    for(let i=0;i<n;i++){
      const [x,z]=edge[i],loose=z>12.87?0:1; // the wall still bears here
      low.push([x,y+.014*loose+loose*rand(0,.05),z-loose*rand(.02,.13)]);
      ridge.push([x,y+rand(.08,.15),z+loose*rand(-.03,.05)]);
      high.push([x,y+.24,z-loose*rand(-.02,.11)]);
      skin.push([x,y,Math.max(root+.05,z-loose*(.32+.17*Math.sin(x*2.3+wave)+rand(-.06,.06)))]);
    }
    for(let i=1;i<n;i++){
      const [x]=edge[i-1],[X]=edge[i],m=(x+X)/2,above=[m,y+1,root],inside=[m,y+.12,root-1];
      const l=rand(.66,1.04),c=pick(bared);
      facet(0xd5c9b4,[[x,y,root],[X,y,root],skin[i],skin[i-1]],above,.7);
      const lip=p=>[p[0],y+(p[2]>12.87?0:.014),p[2]-.006];
      facet(0xe3d8c4,[skin[i-1],skin[i],lip(skin[i]),lip(skin[i-1])],inside,.95,true);
      facet(rock,[lip(skin[i-1]),lip(skin[i]),low[i],low[i-1]],above,[.64,.64,.8,.8],near);
      facet(c,[low[i-1],low[i],ridge[i],ridge[i-1]],inside,[l*.62,l*.62,l*.9,l*.9],true);
      facet(c,[ridge[i-1],ridge[i],high[i],high[i-1]],inside,l,true);
      facet(rock,[[x,y+.24,root],[X,y+.24,root],high[i],high[i-1]],[m,y,root],.85);
    }
    // A mat at 190 mm centres. Neighbours bend together where the slab fell.
    let sweep=0;
    for(let x=line[0][0]+.3;x<line.at(-1)[0]-.2;x+=.19*rand(.84,1.18)){
      sweep=sweep*.72+rand(-.12,.12);
      if(rng()<(near?.27:.6))continue;
      const z=follow(edge,x);
      if(z>12.87)continue;
      const out=rand(.1,near?.62:.5)*(rng()<.25?1.35:1),fall=out*rand(.18,.95),q=y+.006;
      const points=[[x,q,Math.max(root+.03,z-.44)],[x,q+.012,z-.03],[x+sweep*.35,q-fall*.3,z+out*.52],[x+sweep,q-fall,z+out*.8]];
      if(rng()<.42)points.push([x+sweep*1.5,q-fall-out*.34,z+out*.76]);
      rebar(points,near?.0095:.012);
    }
    if(near)for(const inset of [.17,.36]){
      const cross=edge.filter((_,i)=>i%3===1).map(([x,z])=>[x,y+.001,z-inset]);
      const from=inset<.2?1:0;
      rebar(cross.slice(from,cross.length-2),.0085,steel[0]);
    }
  }
  // Square columns keep a small arris. Where the cover burst, the corner
  // cuts back past the main bar and its links. Each entry of the spall is a
  // height and the depth lost there.
  function frameColumn(s,spall){
    const x=4.11*s,F=13.725,B=13.155,I=x-s*.22,O=x+s*.22;
    const rings=spall.map(([y,q])=>[[O,y,B],[O,y,F],[I+s*q*rand(.8,1.15),y,F],[I,y,F-q],[I,y,B]]);
    loft(rings,rock,(i,j)=>i===1?.78:1,(i,j)=>j===2&&spall[i][1]+spall[i-1][1]>.06);
    const cut=spall.filter(p=>p[1]>.05);
    if(!cut.length)return;
    const lo=cut[0][0]-.1,hi=cut.at(-1)[0]+.1,m=(lo+hi)/2;
    rebar([[I+s*.045,lo,F-.045],[I+s*.028,m,F-.024],[I+s*.045,hi,F-.045]],.013,steel[2]);
    for(let y=lo+.17,i=0;y<hi-.08;y+=.19,i++)
      rebar([[I+s*.17,y,F-.03],[I+s*.022,y+.02*(i%2),F-.018],[I+s*.03,y,F-.17]],.007,steel[1]);
  }
  // Cast fragments keep two flat formed faces between rough broken sides.
  function castChunk(x,y,z,w,d,h,angle,c){
    const n=4+(rng()*2.3|0),pt=rubbleFrame(x,y+h*.26,z,rand(-.46,.46),angle,rand(-.46,.46));
    const t=Math.max(.055,Math.min(.15,h*.5)),top=[],belt=[],under=[],body=[x,y+h*.26,z];
    for(let i=0;i<n;i++){
      const a=(i+rand(-.26,.26))*tau/n,r=rand(.45,.68),u=Math.sin(a)*w*r,v=Math.cos(a)*d*r,k=rand(.8,.99),l=rand(.78,1);
      top.push(pt(u*k,t,v*k));belt.push(pt(u*1.05,t*rand(-.35,.5),v*1.05));under.push(pt(u*l,-t,v*l));
    }
    const l=rand(.86,1.06);
    facet(rng()<.42?0xdcd2bd:c,top,body,l);facet(c,under,body,.46);
    for(let i=0;i<n;i++){
      const j=(i+1)%n,core=pick(bared),e=rand(.6,.94);
      facet(core,[belt[i],belt[j],top[j],top[i]],body,[e*.8,e*.8,e*1.1,e*1.1],true);
      facet(core,[under[i],under[j],belt[j],belt[i]],body,[.34,.34,e*.8,e*.8],true);
    }
  }
  // Sheets of render slide off a wall whole and settle on the pile.
  function renderSheet(x,y,z,w,d,yaw,roll,pitch,c=plaster){
    const pt=rubbleFrame(x,y,z,roll,yaw,pitch),n=6,top=[],under=[];
    for(let i=0;i<n;i++){
      const a=(i+rand(-.3,.3))*tau/n,r=rand(.38,.62),u=Math.sin(a)*w*r,v=Math.cos(a)*d*r;
      top.push(pt(u,.017,v));under.push(pt(u*.96,-.017,v*.96));
    }
    facet(c,top,[x,y-.1,z],1.02);facet(rock,under,pt(0,.1,0),.4,true);
    for(let i=0;i<n;i++)facet(0xe3d8c4,[under[i],under[(i+1)%n],top[(i+1)%n],top[i]],[x,y,z],.86,true);
  }
  // A strip of floor plate folded down along the break. The mat inside it
  // holds at the crease, and the free edge has crumbled unevenly.
  function foldedSlab(x,y,z,pitch,line,yaw,thick=.17){
    const pt=rubbleFrame(x,y,z,0,yaw,pitch),edge=fracture(line,.24,3,.16),rows=[],wave=rand(0,tau);
    for(const [u,d] of edge){
      const r=.07+.075*Math.sin(u*4.3+wave)+rand(-.06,.07),l=Math.max(r+.02,d-rand(0,.09)),e=Math.max(r+.02,d-rand(.01,.12));
      rows.push([pt(u,-rand(0,.07),r),pt(u,0,l),pt(u,-thick*rand(.3,.65),d+rand(-.02,.05)),pt(u,-thick,e),pt(u,-thick,r),pt(u,-thick-.012,r+(e-r)*rand(.45,.8))]);
    }
    for(let i=1;i<rows.length;i++){
      const p=rows[i-1],q=rows[i],m=mid(edge[i-1],[...edge[i],0]),core=pt(m[0],-thick/2,m[1]*.4-.2),l=rand(.7,1.06),c=pick(bared);
      facet(0xd0c5b2,[p[0],q[0],q[1],p[1]],core,[.34,.34,1.02,1.02]);
      facet(c,[p[1],q[1],q[2],p[2]],core,l,true);
      facet(c,[p[2],q[2],q[3],p[3]],core,l*.66,true);
      facet(0xd5c9b4,[p[4],q[4],q[5],p[5]],core,.7);
      facet(rock,[p[4],q[4],q[3],p[3]],core,.5,true);
    }
    const a=line[0][0],b=line.at(-1)[0];
    for(let u=a+.16;u<b-.1;u+=rand(.2,.36)){
      const d=follow(edge,u),lean=rand(-.09,.09),l=rand(.1,.42);
      rebar([[pt(u,0,0)[0],y-.19,z-.38],pt(u,-thick*.7,-.04),pt(u,-thick*.62,.16)],.0095);
      if(d<.3)continue;
      const p=pt(u,-thick*.55,d-.05),q=pt(u+lean*.4,-thick*.55-.02,d+l*.45);
      rebar([p,q,[q[0]+lean,q[1]-l*.62,q[2]+l*rand(-.12,.2)]],.0095);
    }
  }
  // The missing middle of the ring beam came down on the ambulance side.
  // Most of its cover is gone, and the cage still ties the pieces together.
  function fallenBeam(x,y,z,length,yaw,roll,pitch){
    const pt=rubbleFrame(x,y,z,roll,yaw,pitch),rings=[];
    for(const t of [-1,-.8,-.52,-.1,.27,.62,.84,1]){
      const k=Math.max(.12,Math.abs(t)-.42)*1.7,j=()=>1-k*rand(.02,.42),u=t*length/2;
      rings.push([[-.17,-.19],[.17,-.19],[.19,.02],[.16,.17],[-.17,.19]].map(([d,v])=>pt(u+k*rand(-.08,.08),v*j(),d*j())));
    }
    loft(rings,0xb5a994,(i,j)=>j===3?.98:j===0?.3:.76,(i,j)=>i<3||i>5||j===2||j===1&&i!==4,2);
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const v=i<2?-.13:.13,d=i%2?.12:-.12,e=s*length/2,l=rand(.2,.56);
      rebar([pt(e-s*.16,v,d),pt(e+s*l*.6,v+rand(-.03,.05),d+rand(-.04,.04)),pt(e+s*l,v+rand(-.12,.16),d+rand(-.14,.14))],.0125);
    }
    for(const [t,lean] of [[-.61,.24],[-.33,-.1],[.7,.31]])
      rebar([[-.16,.19],[.165,.18],[.195,.02],[.18,-.2]].map(([d,v])=>pt(t*length/2+d*lean,v,d)),.0075,steel[1]);
  }
  // Ground floor opening, seen from the kerb and from the waiting room.
  function clinicBreach(s){
    const saved=seed;
    seed=s<0?0x51c7a3:0x2e90d5;
    blockwork(4.02*s,-s,0,s<0?[2,1.99,1.92,1.74,1.42,1.45,1.06,.82,.84,.44,.24]:[2,2,1.83,1.86,1.4,1.02,1.06,.63,.4],13,.51,{near:true,dado:1.232});
    box(4.435*s,.616,12.738,.83,1.232,.024,tint,'wall',0,0,1.15);
    box(4.435*s,.084,12.732,.83,.168,.036,iron);
    blockwork(4.02*s,-s,3.1,s<0?[1.02,.64,.42,.22]:[.71,.74,.34],13,.5,{up:-1,near:true});
    beamStub(s,s<0?1.72:1.24);
    frameColumn(s,s<0?[[0,.014],[3.52,.014]]:
      [[0,.014],[1.08,.014],[1.22,.1],[1.56,.2],[1.93,.16],[2.24,.19],[2.47,.07],[2.58,.014],[3.52,.014]]);
    seed=saved;
  }
  // What fell out of the hole, lying where it came down.
  function breachDebris(s){
    const saved=seed;
    seed=s<0?0x19b3e7:0x64d2f1;
    if(s>0){
      fallenBeam(2.87,.56,14.1,1.4,.44,.2,.63);
      renderSheet(2.36,.13,14.45,.62,.44,.5,.24,.31);
      renderSheet(4.33,.93,14.72,.7,.5,1.9,.2,.44);
      renderSheet(1.98,.035,13.42,.41,.33,2.6,.05,-.04,0xd9cdb8);
    }else{
      renderSheet(-2.42,.2,14.28,.72,.5,-.6,-.29,.33);
      renderSheet(-3.05,.52,15.27,.56,.46,.9,-.12,.55);
      renderSheet(-1.86,.03,13.66,.38,.3,1.2,.04,.05,0xd9cdb8);
      hollowBlock(-2.18,.12,13.5,.1,.63,.09);
    }
    seed=saved;
  }
  // Infill left standing on each upper floor, and the plate it stood on.
  function clinicStorey(k,y){
    const saved=seed;
    seed=0x7a11+k*0x35d1;
    const left=[,[2.92,2.74,2.36,2.4,1.93,1.5,1.27,.8,.63,.6,.3],[4.05,3.66,2.92,2.2,1.6,1.42,.74,.38],[3.36,3.05,2.72,1.66,1.43,.8,.4]][k];
    const right=[,[5.1,4.62,2.66,1.43,.66],[4.62,4.17,3.24,3.05,2.02,1.12,.94,.36],[4.27,3.4,3.22,2.05,1.6,.71]][k];
    blockwork(-5.42,1,y-.23,left,12.89,.4);
    blockwork(k===1?8.1:5.42,-1,y-.23,right,12.89,.4);
    tornSlab(y-.24,[,
      [[-3.2,13],[-2.66,12.9],[-2.31,12.42],[-1.2,12.19],[-.1,12.04],[.92,12.27],[1.74,12.2],[2.42,12.58],[2.94,12.92],[4.6,13]],
      [[-3.2,13],[-1.45,12.95],[-1.05,12.5],[.02,12.23],[.5,12.61],[.84,12.94],[4.6,13]],
      [[-3.2,13],[-2.1,12.94],[-1.55,12.48],[-.3,12.36],[.62,12.55],[1.2,12.95],[4.6,13]]][k],11.8,k===1);
    // One strip of each plate hangs from the crease.
    foldedSlab(...[,
      [-.86,y-.03,12.13,.86,[[-1.3,.05],[-1.13,.44],[-.76,.69],[-.4,.63],[.05,1.03],[.41,1.07],[.72,.76],[.98,.7],[1.21,.27],[1.44,.04]],.05],
      [-.34,y-.03,12.31,.71,[[-.83,.05],[-.6,.52],[-.13,.61],[.2,.9],[.51,.55],[.86,.04]],-.08],
      [-.42,y-.03,12.42,.98,[[-1.02,.04],[-.71,.7],[-.3,.58],[.22,.77],[.6,.34],[.95,.04]],.04]][k]);
    seed=saved;
  }
