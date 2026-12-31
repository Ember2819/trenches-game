// A clod or shard is embedded in the actual triangle, including on a steep
// slope. Two displaced ridges give it a broken top and a buried, dark back.
function bankClod(b,a,c,d,r,light){
  const A=pt().fromArray(b.pos,a*3),u=pt().fromArray(b.pos,c*3).sub(A),v=pt().fromArray(b.pos,d*3).sub(A);
  const n=pt().crossVectors(u,v).normalize();
  const w=rand(.12,.72),p=A.addScaledVector(u,w).addScaledVector(v,rand(.07,.91-w));
  bankStone(p,n,r,light);
}
function bankStone(p,n,r,light){
  const side=pt(n.z,0,-n.x);
  if(side.lengthSq()<.01)side.set(1,0,0);
  side.normalize().applyAxisAngle(n,rand(-.64,.64));
  const up=pt().crossVectors(n,side),s=batch('debris',p.x,p.z);
  const depth=rand(.41,.94),wide=rand(.49,.93),tone=rand(.87,1.15);
  function point(x,y,z,k){
    const q=p.clone().addScaledVector(side,x*r).addScaledVector(up,y*r*wide).addScaledVector(n,(z-.082)*r*depth);
    const shade=k*light;
    return vertex(s,q.x,q.y,q.z,p.x+x*r,p.z+y*r,.19*shade,.17*shade*tone,.155*shade*tone);
  }
  const start=point(.34,.22,rand(.42,.77),1.48);
  point(-.46,.01,rand(.25,.7),.9);
  point(0,0,-.79/depth,.12);
  const turn=rand(-.31,.31);
  for(let i=0;i<5;i++){
    const a=turn+i*tau/5,X=cos(a)*rand(.78,1.17),Y=sin(a)*rand(.71,1.2);
    const j=point(X,Y,rand(-.49,.12),rand(.38,.67)+.25*Y);
    const k=start+3+(i+1)%5,t=start+(i>=1&&i<=3?1:0);
    s.idx.push(t,j,k,start+2,k,j);
  }
  s.idx.push(start,start+4,start+1,start+1,start+7,start);
}

// Build the cut in columns along a rounded footprint. Each column has
// a buried skirt, a fan of wet spoil, a compact face and a broken crest.
function raiseBank(l,f,r,t,h){
  const cx=(l+r)/2,cz=(f+t)/2,b=batch('earth',cx,cz);
  const corners=[[l,f],[r,f],[r,t],[l,t]],outline=[];
  const radius=min((r-l)*.39,(t-f)*.39,rand(.46,.66));
  const low=h<1.62;
  // Banks overlap. Only the parts of a face that look onto a cut are ever
  // seen, so leave the rest of the outline coarse and without a surface.
  const order=banks.findIndex(b=>b[0]===l&&b[1]===f&&b[2]===r&&b[3]===t);
  function buried(x,z,nx,nz){
    if(!cuts.some(([L,F,R,T])=>max(L-x,x-R,F-z,z-T)<.95))return true;
    for(let k=0;k<banks.length;k++){
      if(k===order)continue;
      const [L,F,R,T]=banks[k];
      if(min(x-L,R-x,z-F,T-z)>.62)return true;
      // Two banks can share a face. The first of them builds it.
      if(k<order){
        const flush=nx>.99?abs(R-x):nx<-.99?abs(L-x):nz>.99?abs(T-z):nz<-.99?abs(F-z):9;
        const along=abs(nx)>.99?min(z-F,T-z):min(x-L,R-x);
        if(flush<.02&&along>.85)return true;
      }
    }
    return false;
  }
  let perimeter=0;
  let skipped=0;
  function station(x,z,nx,nz,step){
    const deep=buried(x,z,nx,nz);
    skipped=deep?skipped+1:0;
    if(skipped<3||skipped%5===0)outline.push({x,z,nx,nz,u:perimeter,deep});
    perimeter+=step;
  }
  // Keep a real radius through each return so even the innermost lip
  // doesn't invert or fold up at a corner.
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[X,Z]=corners[(i+1)%4];
    const len=Math.hypot(X-x,Z-z),dx=(X-x)/len,dz=(Z-z)/len;
    const pitch=.172;
    const count=Math.ceil((len-2*radius)/pitch),step=(len-2*radius)/count;
    for(let j=0;j<count;j++){
      const d=radius+step*j;
      station(x+d*dx,z+d*dz,dz,-dx,step);
    }
    const turns=5;
    for(let j=0;j<turns;j++){
      const a=PI*.5*j/turns,nx=dz*cos(a)+dx*sin(a),nz=-dx*cos(a)+dz*sin(a);
      station(X+radius*(nx-dx-dz),Z+radius*(nz+dx-dz),nx,nz,PI*.5*radius/turns);
    }
  }

  // Leave out whatever would stand or slide into a doorway.
  const doorway=(x,z)=>mouths.some(m=>{
    x-=m.x;z-=m.z;
    const out=x*m.nx+z*m.nz,along=abs(x*m.nz-z*m.nx);
    const inside=out>-1.1&&out<1.25&&along<m.w/2+.04;
    x+=m.x;z+=m.z;return inside;
  });
  const u0=rand(0,7),tile=Math.round(perimeter*.56)/perimeter;
  for(const p of outline){
    const {x,z,nx,nz}=p;
    p.start=b.pos.length/3;
    // Stretches of wall have slid. Others were cut last week and still
    // stand almost plumb.
    const shoulder=0,bankEnd=sat(noise(.31*x+4,.31*z-9)*1.7-.55);

    let backfill=0,stackY=0;
    for(const [X,Z,len,rows,across] of sacks){
      const d=across?abs(Z-z):abs(X-x),end=(across?abs(X-x):abs(Z-z))-len*.5;
      const fill=sat(2-3.4*d)*sat(1-end*2.1);
      if(fill>backfill){backfill=fill;stackY=.218*rows}
    }
    p.close=false;
    p.cleared=backfill>.43;
    const broad=noise(.52*x,.52*z),breaks=noise(x*1.17,z*1.17);
    const slump=sat(.51-.88*broad+.47*noise(x*1.93,z*1.93));
    const rise=.27*broad+.178*breaks+.077*noise(3.3*x,3.3*z)+rand(-.036,.036);
    const height=h+(low?.36:1)*rise+.264*bankEnd+.175*shoulder;
    const wash=noise(x*.73+8,z*.73-6),splay=.52+1.08*slump+.35*wash;
    const lean=.085*wash+.045*noise(2.67*x,2.67*z);
    // Slumped sections lose their shoulder and spread into low debris fans.
    // The exposed layer just below a sound crest can instead undercut it.
    const cut=slump*(1-.86*backfill),lip=.8*radius;
    const heights=[-.2,.043,.117,.241,.402,.564,.736-.041*cut,.859-.062*cut,.954-.048*cut,1.008];
    const offsets=[1.1*splay,.78*splay,.53*splay,.247*splay,.033+.162*cut,-.059+.033*cut,
      .007-.231*cut,-.116-.366*cut,-lip*(.47+.338*cut),-lip];
    for(let j=0;j<heights.length;j++){
      const crest=j===9;
      const y=heights[j]*height+rand(-1,1)*min(height*(j>=8?.018:.032),.057);
      const rough=noise(x*1.65+y*.52,z*1.65+y*1.15);
      let s=offsets[j]+lean+.097*rough+rand(-.054,.054);
      s+=shoulder*(.36-.16*heights[j])+bankEnd*(.18-.44*heights[j]);
      // Mound the soil onto the rear of the bags and around their toes.
      const fill=backfill*sat(1.27-3.3*(y-stackY));
      if(fill)s=lerp(s,max(s,.146+.08*rough+.12*sat(1-3*abs(y-stackY))),fill);
      s=min(s,.132+.272*shoulder+.121*fill+max(0,.791-y)**2*1.48);
      if(j===7)s=max(-lip*.69,s);
      if(j===8)s=max(-lip*.88,min(-.155,s));
      if(crest)s=-lip;
      const lateral=crest?0:rand(-.027,.027);
      const X=x+nx*s-nz*lateral,Z=z+nz*s+nx*lateral;
      const clay=noise(X*.82,Z*.82+y*.48),ash=noise(2.61*X,2.61*Z+y*3.1);
      const damp=.27+.73*sat(y*1.38);
      const bed=(.86+.28*clay+.36*ash+rand(-.21,.21))*damp;
      const occlusion=1-.41*fill-.28*sat(-rough*1.9);
      const k=bed*occlusion*(1-.19*sat((heights[j]-.72)*4));
      const u=u0+tile*(p.u+lateral),v=.56*(y+.74*max(0,-s-.055)-.62*max(0,s-.12));
      vertex(b,X,y,Z,u,v,k*(.147+.021*clay),k*.123,k*(.115-.027*clay));
    }
    p.height=b.pos[(p.start+9)*3+1];
    const tx=b.pos[(p.start+1)*3]-x,tz=b.pos[(p.start+1)*3+2]-z;
    const toe=tx*nx+tz*nz;
    contact(x+nx*toe,z+nz*toe,.61,.61,.46);
    p.toe=toe;
  }
  // At a return the lip follows a much tighter arc than the toe. Filter
  // the heights there to avoid projecting a whole column into a thin fin.
  for(let i=0;i<outline.length;i++){
    const p=outline[i],prev=outline[(i+outline.length-1)%outline.length],next=outline[(i+1)%outline.length];
    const a=(p.start+9)*3;
    const dy=((prev.height+next.height)*.5-p.height)*(.27+.96*abs(p.nx*p.nz));
    for(let j=8;j<=9;j++){
      const adjust=j===8?dy*.56:dy;
      b.pos[(p.start+j)*3+1]+=adjust;
      b.uv[(p.start+j)*2+1]+=.56*adjust;
    }
    const X=b.pos[a],Y=b.pos[a+1],Z=b.pos[a+2];
    p.cap=vertex(b,X,Y,Z,X*.56,Z*.56,b.rgb[a],b.rgb[a+1],b.rgb[a+2]);
    // Ease into undisturbed ground using every third sample inland.
    const U=lerp(X,cx,.27),V=lerp(Z,cz,.27);
    p.inner=i%3?prev.inner:vertex(b,U,lerp(Y,h,.74)+.057*noise(U,V),V,U*.56,V*.56,.132,.115,.106);
  }
  // Two crossed vertical sections below the solid cap. Stop short of
  // the inner lip (a second ring sits entirely outside it). Movement boxes
  // reach through the chipped edges, so they cannot be used for culling.
  const curtains=floor.curtains??=[];
  for(const axis of [0,2]){
    const middle=axis?cz:cx,across=axis?cx:cz;
    let left=-Infinity,right=Infinity,top=h+.038;
    let a=outline[outline.length-1].inner*3;
    for(const p of outline){
      const d=3*p.inner;
      top=min(top,b.pos[d+1]);
      const from=b.pos[a+axis],to=b.pos[d+axis];
      if((from<middle)!==(to<middle)){
        const k=lerp(b.pos[a+2-axis],b.pos[d+2-axis],(middle-from)/(to-from));
        if(k<across)left=max(left,k);else right=min(right,k);
      }
      a=d;
    }
    // A gallery through the bank is a hole in it. Keep what is either side.
    const gaps=[...tunnels,...crawls].filter(t=>t[axis?1:0]<middle+.2&&t[axis?3:2]>middle-.2)
      .map(t=>axis?[t[0]-.2,t[2]+.2]:[t[1]-.2,t[3]+.2]).sort((a,b)=>a[0]-b[0]);
    let from=left;
    for(const [a,b] of [...gaps,[right,Infinity]]){
      const to=min(a,right);
      if(Number.isFinite(from+to)&&to-from>.45)curtains.push({alongZ:axis===2,middle,left:from+.11,right:to-.11,top:top-.05});
      from=max(from,b);
    }
  }
  // Shade pockets between projecting clods. Estimate the angle of sky
  // blocked by neighbours along the wall and up its face.
  for(let i=0;i<outline.length;i++){
    const {start,nx,nz}=outline[i];
    const prev=outline[(i+outline.length-1)%outline.length],next=outline[(i+1)%outline.length];
    for(let j=1;j<9;j++){
      const k=(start+j)*3;
      function slope(index){
        const a=index*3,x=b.pos[a]-b.pos[k],y=b.pos[a+1]-b.pos[k+1],z=b.pos[a+2]-b.pos[k+2];
        return (x*nx+z*nz)/Math.hypot(x,y,z);
      }
      const crease=slope(prev.start+j)+slope(next.start+j);
      const overhang=slope(start+j-1)+slope(start+j+1);
      const light=1-.27*sat(crease)-.34*sat(overhang);
      b.rgb[k]*=light;b.rgb[k+1]*=light;b.rgb[k+2]*=light;
    }
  }
  // Duplicate the texture seam so no triangle crosses the full UV range.
  const seam=b.pos.length/3;
  for(let j=outline[0].start;j<outline[0].start+10;j++){
    const k=3*j;
    vertex(b,b.pos[k],b.pos[k+1],b.pos[k+2],b.uv[j*2]+perimeter*tile,b.uv[j*2+1],b.rgb[k],b.rgb[k+1],b.rgb[k+2]);
  }
  const cap=vertex(b,cx,h+.038,cz,cx*.56,cz*.56,.118,.107,.095);
  for(let k=0;k<outline.length;k++){
    const p=outline[k],next=outline[(k+1)%outline.length];
    const a=p.start,d=k+1===outline.length?seam:next.start;
    // The ladder opens onto the whole hill. A buried face can still
    // have an exposed crown, including the fan back to the centre.
    b.idx.push(p.cap,p.inner,next.cap);
    if(p.inner!==next.inner)b.idx.push(p.inner,next.inner,next.cap,cap,next.inner,p.inner);
    if(p.deep&&next.deep)continue;
    const {x,z,nx,nz,close}=p;
    const outcrop=noise(1.7*x+1,1.7*z-2),near=mouths.some(m=>Math.hypot(m.x-x,m.z-z)<2.6);
    for(let j=0;j<9;j++){
      const u=a+j,v=d+j;
      if(near&&min(b.pos[u*3+1],b.pos[v*3+1])<2.12&&[u,u+1,v,v+1].some(i=>doorway(b.pos[i*3],b.pos[i*3+2])))continue;
      const [i0,i1,i2,i3]=roll()<.5?[u,u+1,v+1,v]:[u+1,v+1,v,u];
      quad(b,i0,i1,i2,i3);
      if(!j)continue;
      const rim=j>=7,base=j<=2;
      const cluster=roll()<(rim?.47:base?.26:.056)+outcrop*.25;
      if(!close&&!cluster)continue;
      const radius=rand(.034,rim?.173:base?.21:.116);
      const n=close?(cluster?5:2):1;
      for(let i=0;i<n;i++){
        const r=i===0&&cluster?radius:rand(.011,rim?.068:.046);
        const light=rand(.44,1.8)*(base?.49:1);
        if(roll()<.5)bankClod(b,i0,i1,i2,r,light);
        else bankClod(b,i0,i2,i3,r,light);
      }
    }
    if(!p.cleared&&roll()<.135&&!near){
      const i=(a+7)*3,reach=close?.39:.55;
      rootlet(b.pos[i],b.pos[i+1],b.pos[i+2],nx*reach,nz*reach,rand(.009,.026),rand(-.68,-.23));
    }
    if(roll()<.29){
      const toe=p.toe+rand(.014,.26),X=x+nx*toe,Z=z+nz*toe,r=rand(.072,.21);
      if(near&&doorway(X,Z))continue;
      bankStone(pt(X,bedY(X,Z)-.008,Z),pt(0,1,0),r,rand(.32,.92));
      contact(X,Z,r*1.61,r*1.61,.67);
    }
  }
}
for(const bank of banks)raiseBank(...bank);
// Close the backs of slumped returns and trimmed doorway triangles.
// Follow the actual dug outline so no backing crosses a passage.
floor.backing=[];
for(const {x,z,X,Z,nx,nz} of dugRims){
  const mx=(x+X)/2,mz=(z+Z)/2;
  if(!cuts.some(([l,f,r,t])=>mx+.06*nx>l&&mx+.06*nx<r&&mz+.06*nz>f&&mz+.06*nz<t))continue;
  floor.backing.push({x,z,X,Z,nx,nz});
  const b=batch('earth',mx,mz),len=Math.hypot(X-x,Z-z);
  const at=(s,y)=>{
    const off=y>1?.29:.13;
    return vertex(b,x+abs(nz)*s-nx*off,y,z+abs(nx)*s-nz*off,s*.56,y*.56,.068,.052,.041);
  };
  const a=at(0,-.15),c=at(len,-.15),d=at(len,2.39),e=at(0,2.39);
  if(nx>0||nz<0)quad(b,a,e,d,c);else quad(b,a,c,d,e);
}
finish();
// Keep the original start of the random sequence for bags and timber.
seed=0x99c44428;
