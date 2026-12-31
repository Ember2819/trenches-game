// What the garrison brought with them: wire, netting, signs, field cable,
// ammunition, graves and the oil lanterns. Nothing here can be stood on or
// hidden behind, so the collision plan and the navigation grid are unchanged.
function createTrenchDressing(root,floor,grove){
  const T=THREE,{sin,cos,abs,max,min,PI}=Math,tau=PI*2;
  let seed=0x2c61d3;
  const roll=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296};
  const rand=(a,b)=>a+(b-a)*roll(),P=(x,y,z)=>new T.Vector3(x,y,z);

  // The height of whatever is on top, from the finished earth and sandbags.
  // Lay every triangle over a fine grid: the crests have too few vertices
  // of their own to look one up.
  const solid=root.children.filter(m=>/^(earth|sack) (?!under)/.test(m.name)),side=480,peaks=new Float32Array(side*side);
  const cellOf=k=>Math.floor((k+24)*10);
  for(const m of solid){
    const p=m.geometry.attributes.position.array,list=m.geometry.index.array,end=m.geometry.drawRange.count;
    for(let i=0;i<min(end,list.length);i+=3){
      const a=list[i]*3,b=list[i+1]*3,c=list[i+2]*3;
      const ax=p[a],az=p[a+2],ux=p[b]-ax,uz=p[b+2]-az,vx=p[c]-ax,vz=p[c+2]-az,area=uz*vx-ux*vz;
      if(area<1e-7)continue;
      const l=cellOf(min(ax,p[b],p[c])),r=cellOf(max(ax,p[b],p[c])),f=cellOf(min(az,p[b+2],p[c+2])),t=cellOf(max(az,p[b+2],p[c+2]));
      for(let j=max(0,f);j<=min(side-1,t);j++)for(let k=max(0,l);k<=min(side-1,r);k++){
        const x=k/10-23.95-ax,z=j/10-23.95-az,s=(z*vx-x*vz)/area,q=(uz*x-ux*z)/area;
        if(s<-.02||q<-.02||s+q>1.02)continue;
        const y=p[a+1]+s*(p[b+1]-p[a+1])+q*(p[c+1]-p[a+1]);
        if(y>peaks[j*side+k])peaks[j*side+k]=y;
      }
    }
  }
  function crown(x,z){
    const i=cellOf(x),j=cellOf(z);
    if(i<1||j<1||i>side-2||j>side-2)return 0;
    const at=j*side+i;
    return peaks[at]||max(peaks[at-1],peaks[at+1],peaks[at-side],peaks[at+side]);
  }
  // Where a cable, a peg or a board meets the irregular face of a wall.
  // Every probe runs level and along one axis, so a triangle can be thrown
  // out on two of its coordinates before any real arithmetic.
  function face(x,y,z,dx,dz){
    const cross=dx?2:0,along=2-cross,v=dx?z:x,from=dx?x:z,way=dx||dz;
    let best=2.4;
    for(const {geometry:g} of solid){
      if(!g.boundingSphere)g.computeBoundingSphere();
      const {center,radius}=g.boundingSphere;
      if(Math.hypot(center.x-x,center.y-y,center.z-z)>radius+2.4)continue;
      const p=g.attributes.position.array,list=g.index.array,end=min(g.drawRange.count,list.length);
      for(let i=0;i<end;i+=3){
        const a=list[i]*3,b=list[i+1]*3,c=list[i+2]*3;
        const ay=p[a+1]-y,by=p[b+1]-y,cy=p[c+1]-y;
        if(ay>0?by>0&&cy>0:ay<0&&by<0&&cy<0)continue;
        const av=p[a+cross]-v,bv=p[b+cross]-v,cv=p[c+cross]-v;
        if(av>0?bv>0&&cv>0:av<0&&bv<0&&cv<0)continue;
        const uv=bv-av,uy=by-ay,wv=cv-av,wy=cy-ay,area=uv*wy-wv*uy;
        if(area*(dx?-dx:dz)>=0)continue;                  // Seen from behind
        const s=(wv*ay-av*wy)/area,t=(av*uy-uv*ay)/area;
        if(s<0||t<0||s+t>1)continue;
        const o=p[a+along],d=(o+s*(p[b+along]-o)+t*(p[c+along]-o)-from)*way;
        if(d>=0&&d<best)best=d;
      }
    }
    return best<2.4?P(x+best*dx,y,z+best*dz):P(x+dx,y,z+dz);
  }

  // One atlas: scuffed paint for everything plain, then the lettered boards.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const g=canvas.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,512,512);
  function scuffs(x,y,w,h,n,dark){
    for(let i=0;i<n;i++){
      g.fillStyle=`rgba(${dark},${rand(.05,.34)})`;
      const s=rand(1,6);
      g.fillRect(x+roll()*w,y+roll()*h,s*rand(.4,4),s*.7);
    }
  }
  scuffs(0,0,256,512,900,'40,32,24');
  const signs={};
  function sign(name,row,h,back,ink,lines,arrow=0,x=256){
    const y=row,w=256;
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    g.fillStyle=back;g.fillRect(x,y,w,h);
    // Boards: two joints and the grain show through the paint.
    g.fillStyle='rgba(20,14,9,.5)';
    for(let i=1;i<3;i++)g.fillRect(x,y+i*h/3-1,w,2);
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
    lines.forEach((line,i)=>{
      const size=h/lines.length*(lines.length>1?.86:.66);
      g.font='700 '+size+'px "Arial Narrow",Impact,sans-serif';
      g.fillText(line,x+w/2+arrow*-22,y+h*(i+.54)/lines.length,w-(arrow?92:26));
    });
    if(arrow){
      const u=x+w/2+arrow*92,v=y+h/2,s=h*.24;
      g.beginPath();g.moveTo(u+arrow*26,v);g.lineTo(u,v-s);g.lineTo(u,v+s);g.fill();
      g.fillRect(min(u,u-arrow*26),v-s*.32,26,s*.64);
    }
    scuffs(x,y,w,h,230,'46,37,28');
    for(const u of [12,w-12])for(const v of [12,h-12]){g.fillStyle='#1d1713';g.beginPath();g.arc(x+u,y+v,3.4,0,7);g.fill()}
    g.restore();
    signs[name]=[(x+1)/512,1-(y+h-1)/512,(x+255)/512,1-(y+1)/512];
  }
  sign('mines',0,150,'#8d2a1e','#e9e2d2',['DANGER','MINES']);
  sign('sap',152,72,'#5d4a36','#ded6c3',['WEST SAP'],-1);
  sign('bay',226,72,'#5d4a36','#ded6c3',['BUNKER'],1);
  sign('beam',300,64,'#5d4a36','#ded6c3',['LOW BEAM']);
  sign('wire',366,146,'#c9bfa6','#231d18',['WIRE','KEEP OUT']);
  const saved=seed;
  for(const [i,[name,label,colour]] of [
    ['bunks','BILLETS','#84632e'],['aid','+  AID POST','#9d3521'],['drift','GALLERY','#235047'],
    ['shaft','SHAFT','#474942'],['b1','COT  01','#635538'],['b2','COT  02','#635538']
  ].entries())sign(name,i*85,82,colour,'#fff4d7',[label],0,512);
  seed=saved;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;

  // Solid pieces share one vertex stream, lit by the same baked skylight as
  // the banks around them.
  const place=[],normal=[],uv=[],rgb=[],index=[],sky={set(){return this},normalize(){return this}};
  function corner(p,n,u,v,c,k=1){
    const open=abs(p.x)<22.6&&abs(p.z)<22.6?.3+.84*ashLight.sample(p.x+.12*n.x,max(.05,p.y+.12*n.y),p.z+.12*n.z,sky):1;
    place.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(u*.5,v);
    rgb.push(c[0]*k*open,c[1]*k*open,c[2]*k*open);
    return place.length/3-1;
  }
  function facet(a,b,c,d,n,colour,art,k){
    const r=art||[.02+.2*roll(),.02+.4*roll()];
    const w=art?0:min(.24,.5*a.distanceTo(b)),h=art?0:min(.5,.5*b.distanceTo(c));
    const box=art||[r[0],r[1],r[0]+w,r[1]+h];
    const i=corner(a,n,box[0],box[1],colour,k);
    corner(b,n,box[2],box[1],colour,k);corner(c,n,box[2],box[3],colour,k);corner(d,n,box[0],box[3],colour,k);
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  // A box in its own frame. The optional artwork is printed on its +Z face.
  function block(centre,turn,w,h,d,colour,art){
    const at=(x,y,z)=>P(x*w/2,y*h/2,z*d/2).applyEuler(turn).add(centre);
    for(const [n,u,v] of [[P(1,0,0),P(0,0,-1),P(0,1,0)],[P(-1,0,0),P(0,0,1),P(0,1,0)],[P(0,1,0),P(1,0,0),P(0,0,-1)],
      [P(0,-1,0),P(1,0,0),P(0,0,1)],[P(0,0,1),P(1,0,0),P(0,1,0)],[P(0,0,-1),P(-1,0,0),P(0,1,0)]]){
      const q=(s,t)=>at(n.x+s*u.x+t*v.x,n.y+s*u.y+t*v.y,n.z+s*u.z+t*v.z);
      const printed=art&&n.z>0;
      facet(q(-1,-1),q(1,-1),q(1,1),q(-1,1),n.clone().applyEuler(turn),printed?[.62,.62,.62]:colour,printed&&art,n.y<0?.5:1);
    }
  }
  const turned=(x,y,z)=>new T.Euler(x,y,z,'YXZ');
  function rod(a,b,r,R,colour,n=6){
    const axis=b.clone().sub(a).normalize();
    const u=(abs(axis.y)>.9?P(1,0,0):P(0,1,0)).cross(axis).normalize(),v=axis.clone().cross(u);
    const first=place.length/3,shift=roll()*.2;
    for(let i=0;i<=n;i++){
      const t=tau*i/n,out=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));
      const k=rand(.8,1.12);
      corner(a.clone().addScaledVector(out,r),out,shift+.03*i,.1,colour,k);
      corner(b.clone().addScaledVector(out,R),out,shift+.03*i,.9,colour,k);
    }
    for(let i=0;i<n;i++){const j=first+2*i;index.push(j,j+2,j+3,j,j+3,j+1)}
  }

  // Wire is drawn with the same soft strips as the finest twigs, so a strand
  // thinner than a pixel fades instead of breaking up into dots.
  const strands=new Map(),steel=[.052,.05,.05],rust=[.098,.066,.05];
  function strand(key,points,r,colour){
    if(!strands.has(key))strands.set(key,{place:[],along:[],uv:[],rgb:[],index:[]});
    const b=strands.get(key),t=P();
    points.forEach((p,j)=>{
      t.subVectors(points[j+1]||p,points[j-1]||p).normalize();
      const i=b.place.length/3;
      for(const s of [-1,1]){b.place.push(p.x,p.y,p.z);b.along.push(t.x,t.y,t.z);b.uv.push(s,r);b.rgb.push(...colour)}
      if(j)b.index.push(i-2,i-1,i,i-1,i+1,i);
    });
  }
  function barb(key,p){
    const a=rand(0,tau),b=rand(-.8,.8),r=.034;
    const d=P(r*cos(a)*cos(b),r*sin(b),r*sin(a)*cos(b));
    strand(key,[p.clone().add(d),p.clone().sub(d)],.0028,steel);
  }
  const corner4=(x,z)=>'Twigs wire '+(x<0?0:1)+(z<0?0:1);

  const lerp=(a,b,t)=>a+(b-a)*t,long=floor.rims.filter(e=>Math.hypot(e.X-e.x,e.Z-e.z)>2.1);
  // A point on the ground behind a wall, some way along it.
  const behind=(e,t,back)=>[lerp(e.x,e.X,t)-e.nx*back,lerp(e.z,e.Z,t)-e.nz*back];

  // Loose concertina rolls along the crests, seen against the sky from the
  // bottom of the trench.
  for(const e of long){
    if(roll()<.42)continue;
    const [x,z]=behind(e,.1,.82),[X,Z]=behind(e,.9,rand(.7,.95));
    const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length,key=corner4((x+X)/2,(z+Z)/2);
    const loops=length*3.5,n=Math.round(loops*11),phase=rand(0,tau),points=[];
    let ground=crown(x,z);
    for(let i=0;i<=n;i++){
      const s=i/n,a=phase+tau*loops*s;
      const u=length*s+.09*sin(a*.37)+.11*cos(a),r=.27+.045*sin(3.1*s*length+phase);
      const px=x+dx*u,pz=z+dz*u;
      ground+=(crown(px,pz)-ground)*.12;
      const p=P(px-dz*r*cos(a),ground-.05+r*(1+sin(a)),pz+dx*r*cos(a));
      points.push(p);
      if(i%3===1)barb(key,p);
    }
    for(let i=0;i<points.length-1;i+=120)strand(key,points.slice(i,i+121),.0042,steel);
    // Screw pickets hold the roll down at both ends and in the middle.
    for(const s of [.02,.5,.98]){
      const px=x+dx*length*s,pz=z+dz*length*s,y=crown(px,pz);
      rod(P(px,y-.3,pz),P(px+rand(-.06,.06),y+rand(.66,.83),pz+rand(-.06,.06)),.013,.013,rust,5);
    }
  }
  // Graves dug into the parapet. Some have a helmet and nothing else.
  const board3=[.105,.083,.062];
  for(let i=0,k=3;i<9;i++,k+=5){
    const e=long[k%long.length],[x,z]=behind(e,rand(.25,.75),rand(.5,.72)),y=crown(x,z),lean=turned(rand(-.13,.13),Math.atan2(e.nx,e.nz)+rand(-.35,.35),rand(-.2,.2));
    const c=P(x,y+.3,z),at=(u,v)=>P(u,v,0).applyEuler(lean).add(c);
    block(c.clone(),lean,.062,1.04,.034,board3);
    block(at(0,.21),turned(lean.x,lean.y,lean.z+rand(-.1,.1)),.5,.058,.03,board3);
  }

  // Field cable sags between pegs driven into the cut.
  const pegs=[];
  function cable(points){
    for(let i=0;i<points.length;i++){
      const p=points[i];
      block(p.clone(),turned(rand(-.2,.2),rand(-.3,.3),rand(-.2,.2)),.026,.09,.026,[.1,.075,.05]);
      if(i)for(const drop of [rand(.05,.11),rand(.1,.19)]){
        const q=points[i-1],line=[];
        for(let j=0;j<=6;j++){const s=j/6,m=q.clone().lerp(p,s);m.y-=drop*4*s*(1-s);line.push(m)}
        strand(corner4(p.x,p.z),line,.0055,[.03,.028,.027]);
      }
    }
    pegs.push(points);
  }
  for(const e of long.filter((_,i)=>i%3===1).slice(0,9)){
    const length=Math.hypot(e.X-e.x,e.Z-e.z),n=Math.ceil(length/1.15),y=rand(1.6,1.95);
    // A wire is never strung across a doorway.
    let run=[];
    for(let i=0;i<=n;i++){
      const [x,z]=behind(e,lerp(.08,.92,i/n),-.85);
      if(floor.mouths.some(m=>Math.hypot(m.x-x,m.z-z)<1.75)){if(run.length>1)cable(run);run=[];continue}
      run.push(face(x,y+rand(-.05,.06),z,-e.nx,-e.nz).add(P(.035*e.nx,0,.035*e.nz)));
    }
    if(run.length>1)cable(run);
  }

  // Ammunition tins: pressed lids, a latch and a wire handle.
  const olive=[.05,.055,.031],tan=[.094,.078,.047];
  function tin(x,y,z,yaw,colour=olive,tip=0){
    const turn=turned(0,yaw,tip),c=P(x,y+.088,z),local=(X,Y,Z)=>P(X,Y,Z).applyEuler(turn).add(c);
    block(c,turn,.275,.165,.14,colour);
    block(local(0,.09,0),turn,.288,.026,.152,colour.map(k=>k*1.18));
    block(local(.147,.02,0),turn,.014,.1,.05,steel);
    rod(local(-.06,.112,0),local(.06,.112,0),.006,.006,steel,4);
  }
  const {sacks}=floor;
  sacks.forEach(([sx,sz,length,rows,across],i)=>{
    if(rows<7||i%3===2)return;
    const yaw=across?0:PI/2,mid=rand(-.3,.3)*length,n=1+(i%4===0);
    for(let k=0;k<n;k++){
      const along=mid+(k-(n-1)/2)*.35,px=sx+(across?along:0),pz=sz+(across?0:along);
      const y=min(.218*rows+.06,crown(px,pz));
      tin(px,y-.03,pz,yaw+rand(-.2,.2),roll()<.3?tan:olive,rand(-.05,.05));
    }
  });
  // A short row on the floor against the back wall of the bunker.
  for(let i=0;i<5;i++){
    const x=-2.62+i*.31,z=face(x,.15,-1.2,0,-1).z+.09;
    tin(x,.01,z,rand(-.08,.08),i===3?tan:olive);
    if(i===1||i===2)tin(x+.04,.2,z,rand(-.12,.12));
  }
  // Helmets left on the sandbags.
  function helmet(x,z,yaw,top){
    const y=top-.035,first=place.length/3,rows=5,n=12;
    for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const a=tau*i/n,t=j/rows*PI/2,flare=j===0?1.13:1,front=1+.05*cos(a);
      const X=.118*flare*cos(t)*sin(a),Z=.143*flare*front*cos(t)*cos(a),Y=.135*sin(t)-(j===0?.012:0);
      const p=P(X*cos(yaw)+Z*sin(yaw),Y,Z*cos(yaw)-X*sin(yaw)),out=p.clone();out.y+=.03;
      corner(p.add(P(x,y+.03,z)),out.normalize(),.02+.018*i,.1+.08*j,[.05,.052,.033]);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const k=first+j*(n+1)+i;index.push(k,k+1,k+n+2,k,k+n+2,k+n+1)}
  }
  sacks.forEach(([sx,sz,length,rows,across],i)=>{
    if(i%3!==1)return;
    const u=rand(-.4,.4)*length,x=sx+(across?u:0),z=sz+(across?0:u);
    helmet(x,z,rand(0,tau),min(.218*rows+.06,crown(x,z)));
  });

  // Boards at the turnings. Each hangs just clear of the wall behind it.
  function board(art,x,y,z,dx,dz,w,h,tilt=0){
    const p=face(x,y,z,dx,dz).add(P(-.07*dx,0,-.07*dz));
    block(p,turned(rand(-.07,.02),Math.atan2(-dx,-dz)+rand(-.05,.05),tilt),w,h,.024,[.24,.18,.12],signs[art]);
  }
  board('sap',-.49,1.36,10.1,0,-1,.823,.222,.03);
  board('bay',.46,1.32,10.1,0,-1,.81,.222,-.04);
  board('bay',-.44,1.34,-10.1,0,1,.68,.19,.03);
  block(P(-1.6,1.985,1.725),turned(0,.02,-.015),.72,.18,.024,[.24,.18,.12],signs.beam);
  board('mines',-10.8,1.5,2.9,0,-1,.5,.29,.05);
  board('wire',10.8,1.46,-2.9,0,1,.5,.29,-.05);
  board('mines',5.6,1.5,9.4,1,0,.5,.29,-.04);

  // The top of each flue stands clear of the charred earth.
  for(const s of [1,-1]){
    const point=y=>P(s*13.597,y,s*14.675),y=max(2.65,crown(13.597*s,14.675*s));
    rod(point(y-.24),point(y+.72),.089,.083,steel,8);
    rod(point(y+.67),point(y+.725),.103,.104,rust,8);
    rod(point(y+.72),point(y+.758),.044,.036,steel,5);
    rod(point(y+.75),point(y+.853),.173,.015,rust,10);
  }
  const postSeed=seed;
  /*@@include(ashPosts.js)*/
  seed=postSeed;const endPosts=place.length/3;

  // Signal station on the rear wall of the command post.
  {
    const p=P(-1.51,1.27,-1.879);
    block(p,turned(0,0,0),.333,.238,.157,[.085,.088,.042]);
    block(p.clone().add(P(0,.138,.01)),turned(0,0,0),.278,.046,.048,[.024,.023,.022]);
    const saved=seed;
    /*@@include(ashSignals.js)*/
    seed=saved;
  }
  const endSignals=place.length/3;

  // Lanterns: a tank, a cage, a hood and a globe that shines by itself.
  const flame=[],glass=[];
  for(const {at:[x,y,z],hook} of floor.lamps){
    rod(P(x,y-.115,z),P(x,y-.062,z),.058,.05,rust,8);
    rod(P(x,y+.078,z),P(x,y+.118,z),.052,.024,rust,8);
    for(let i=0;i<4;i++){
      const a=i*PI/2+.4,c=cos(a)*.053,s=sin(a)*.053;
      rod(P(x+c,y-.07,z+s),P(x+c,y+.085,z+s),.0035,.0035,rust,3);
    }
    const rim=seed,brass=[.37,.189,.066];
    for(const [dy,r] of [[-.107,.061],[-.061,.054],[.069,.054],[.112,.031]])
      rod(P(x,y+dy,z),P(x,y+dy+.011,z),r,r,brass,10);
    // Curved bail and narrow side guards framing the chimney.
    for(const s of [-1,1]){
      const pt=(u,v)=>P(x+s*.88*u,y+v,z+s*.475*u);
      rod(pt(.05,-.086),pt(.077,-.037),.008,.009,rust);
      rod(pt(.077,-.037),pt(.071,.062),.009,.008,brass);
      rod(pt(.071,.062),pt(.038,.091),.008,.008,rust);
      rod(pt(.068,.062),pt(.054,.152),.004,.004,steel,4);
      rod(pt(.054,.152),pt(0,.185),.004,.004,steel,4);
    }
    seed=rim;
    const beam=hook>2?2.24:hook===1.9?2.17:hook;
    if(hook<1.9)rod(P(x,hook,z),face(x,hook,z,Math.sign(x),0),.018,.018,rust,5);
    rod(P(x,y+.185,z),P(x,beam,z),.004,.004,steel,3);
    glass.push([x,y+.006,z]);
    flame.push(x,y+.01,z,.3,.142,.042,.31);
  }
  (floor.emitters??=[]).push(...flame);
  const shape=[[.016,-.066],[.039,-.051],[.045,-.025],[.041,-.005],[.029,.036],[.03,.068]];
  const chimney=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),9);
  const tint=[];
  for(let i=0;i<chimney.attributes.position.count;i++){
    const f=[.13,.61,1.12,.92,.48,.19][i%shape.length];
    tint.push(f+.2,f*f,.86*f*f);
  }
  chimney.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  const globes=new T.InstancedMesh(chimney,new T.MeshBasicMaterial({vertexColors:true}),glass.length);
  const heat=new T.Color();
  floor.globes=flames=>{
    for(let i=0;i<flames.length;i++)globes.setColorAt(i,heat.setRGB(.02+1.68*flames[i],.017+.7*flames[i],.012+.18*flames[i]));
    globes.instanceColor.needsUpdate=true;
  };
  glass.forEach((at,i)=>globes.setMatrixAt(i,new T.Matrix4().makeTranslation(...at)));
  floor.globes(floor.flames);
  globes.computeBoundingSphere();
  globes.name='Lantern globes';

  // Camouflage netting over a few of the cuts, and a pelmet over each way
  // into the bunker. The alpha test also cuts its dappled shadow.
  const net=document.createElement('canvas');net.width=net.height=256;
  {
    const c=net.getContext('2d');
    c.strokeStyle='#4c4a33';c.lineWidth=2.4;
    for(let i=-8;i<=16;i++)for(const s of [1,-1]){c.beginPath();c.moveTo(i*32,s>0?0:256);c.lineTo(i*32+256,s>0?256:0);c.stroke()}
    const shades=['#59583a','#474a2e','#6f6444','#38361f','#7c7350'];
    for(let i=0;i<240;i++){
      const x=roll()*256,y=roll()*256,a=roll()*tau,l=rand(9,25),w=rand(4,9);
      c.fillStyle=shades[roll()*5|0];
      for(const u of [-256,0,256])for(const v of [-256,0,256]){
        if(x+u<-30||x+u>286||y+v<-30||y+v>286)continue;
        c.save();c.translate(x+u,y+v);c.rotate(a);
        c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(-l*.3,-w*1.5,l*.2,-w*.5);c.quadraticCurveTo(l*.7,-w,l,0);
        c.quadraticCurveTo(l*.4,w*1.4,-l*.1,w*.6);c.quadraticCurveTo(-l*.6,w,-l,0);c.fill();c.restore();
      }
    }
  }
  const weave=new T.CanvasTexture(net);weave.colorSpace=T.SRGBColorSpace;weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.anisotropy=4;
  const cloth={place:[],uv:[],rgb:[],index:[]};
  function sheet(n,m,at,k){
    const first=cloth.place.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const p=at(i/n,j/m);
      cloth.place.push(p.x,p.y,p.z);cloth.uv.push(i/n*k[0],j/m*k[1]);
      const shade=rand(.8,1.1);cloth.rgb.push(shade,shade,shade);
      if(i&&j){const b=first+j*(n+1)+i;cloth.index.push(b-n-2,b-n-1,b,b-n-2,b,b-1)}
    }
  }
  for(const [x0,x1,z0,z1] of [[-1,1,10.95,13.5],[-11.8,-9.8,3.5,5.9],[-1,1,-13.4,-11],[9.8,11.8,-5.8,-3.5]]){
    const mid=(x0+x1)/2,lift=max(2.74,crown(x0-.4,(z0+z1)/2),crown(x1+.4,(z0+z1)/2));
    sheet(14,9,(s,t)=>{
      const x=mid+(s-.5)*3.7,z=lerp(z0,z1,t),span=min(1,max(0,(x-x0+.12)/(x1-x0+.24))),inside=4*span*(1-span);
      const bank=x<x0-.12||x>x1+.12?max(lift-.22,crown(x,z)+.045):0;
      const y=bank||lift-.17*inside+.035*sin(9*t+5*s);
      const hem=t<.09?.1+.07*sin(17*s):0;
      return P(x+.04*sin(7*t),y-hem,z+rand(-.05,.05));
    },[2.6,1.7]);
    for(const z of [z0+.08,z1-.08])rod(P(x0-.6,max(lift-.18,crown(x0-.6,z)+.03),z),P(x1+.6,max(lift-.18,crown(x1+.6,z)+.03),z+.05),.038,.031,[.13,.1,.073],7);
  }
  for(const [x,z,X,Z] of [[-2.9,2.42,-.5,2.42],[.5,-2.42,2.9,-2.42],[-3.02,-.9,-3.02,1.5],[3.02,-1.5,3.02,.9]]){
    const w=Math.hypot(X-x,Z-z),ox=(Z-z)/w,oz=(X-x)/w;
    sheet(12,3,(s,t)=>{
      const sway=.07*sin(2.4*t)+.03*sin(13*s);
      return P(lerp(x,X,s)+ox*sway,2.42-(.5+.1*sin(11*s)+.09*sin(29*s))*t,lerp(z,Z,s)+oz*sway);
    },[1.6,.42]);
  }
  const drape=new T.BufferGeometry();
  drape.setAttribute('position',new T.Float32BufferAttribute(cloth.place,3));
  drape.setAttribute('uv',new T.Float32BufferAttribute(cloth.uv,2));
  drape.setAttribute('color',new T.Float32BufferAttribute(cloth.rgb,3));
  drape.setIndex(cloth.index);drape.computeVertexNormals();drape.computeBoundingSphere();
  const netting=new T.Mesh(drape,new T.MeshLambertMaterial({map:weave,alphaTest:.45,side:T.DoubleSide,vertexColors:true}));
  netting.name='Netting';

  /*@@include(ashWires.js)*/
  const pieces=new T.BufferGeometry();
  pieces.setAttribute('position',new T.Float32BufferAttribute(place,3));
  pieces.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  pieces.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  pieces.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  pieces.setIndex(index);pieces.computeBoundingSphere();
  const kit=new T.Mesh(pieces,new T.MeshLambertMaterial({map,vertexColors:true}));
  kit.name='Dressing';
  // Number the lamps from one here so unlit props can use zero.
  const oil=new Uint8Array(place.length/3);
  for(let i=startPosts;i<endPosts;i++){
    const x=place[i*3],z=place[i*3+2];
    for(let j=0;j<floor.lamps.length;j++){
      const {under,at,room}=floor.lamps[j];
      if(under&&abs(x-at[0])<room[0]&&abs(z-at[2])<room[1]){oil[i]=j+1;break}
    }
  }
  oil.fill(1,endPosts,endSignals);
  pieces.setAttribute('lampIndex',new T.BufferAttribute(oil,1));
  kit.userData.ashline=true;
  kit.material.onBeforeCompile=function(shader){
    this.userData.sunlight?.(shader);
    shader.uniforms.burn={value:floor.flames};shader.uniforms.dark=afterDark;
    shader.vertexShader='attribute float lampIndex; uniform float dark; uniform float burn['+floor.lamps.length+'];\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      if(lampIndex>0.){
        // Keep the lantern contribution when the sky light falls at night.
        float k=burn[int(lampIndex)-1]*(1.+dark*4.1);
        vColor.rgb*=lampIndex==1.?vec3(1.,.79,.55)*(.32+k*.99):vec3(1.,.62,.35)*(.055+k*1.28);
      }
    `);
  };
  for(const m of [kit,netting]){m.castShadow=m.receiveShadow=true;m.material.shadowSide=T.DoubleSide}
  root.add(kit,netting,globes);
  for(const [name,b] of strands){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(b.place,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(b.along,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
    geo.setIndex(b.index);geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,grove.twig);
    mesh.name=name;mesh.renderOrder=-3;root.add(mesh);
  }
  return {crown,face};
}
