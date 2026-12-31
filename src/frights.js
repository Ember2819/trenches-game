// Things that happen near one person and leave no mark on the fight. Every
// browser runs its own, from where its own player stands. They wait for quiet,
// never come twice in a row and stay away while anybody is shooting.
const frights=(()=>{
  const T=THREE,V=T.Vector3,arms=[],doors=[],passed=new Map(),rested=new Map(),queue=[];
  const chance=soundRandom(0x3d17);
  let floor,rat,dust,motes=[],next=0,last='',poll=0,claw=null,run=null,ring=null,shade=null,echo=null,lastPhase=0,creep=0,muted=0,forced='';
  const PHONE={x:-1.98,y:1.34,z:-1.92};
  const under=p=>floor.under(p.x,p.z,p.y);
  const later=(t,act)=>queue.push({at:score+t,act});
  const at=(p,y=1.1)=>soundPath(p.x,y,p.z);
  const near=(name,p,y,vol,rate=1,delay=0,len)=>{const path=at(p,y);play(name,vol*(1-.55*path.wall)/(1+.16*path.d),rate,0,len,path,delay+path.delay,9000/(1+.05*path.d+4*path.wall))};
  const pick=(name,n)=>name+(chance()*n|0);

  // ---- What can be seen ----------------------------------------------------
  // The operator's own glove, skinned here once for each shape it is shown in.
  function hand(weights){
    const {geometry:g,names,parent,half:halves,pivot,poses}=gloveData,n=names.length;
    const turn=(k,i)=>{const r=poses[k].j[i],a=Math.hypot(...r);return a>1e-5?new T.Quaternion().setFromAxisAngle(new V(...r).divideScalar(a),a):new T.Quaternion()};
    const local=names.map((_,i)=>{
      const q=new T.Quaternion(0,0,0,0);let first=null;
      if(i<2)return new T.Quaternion();
      for(const k in weights){const p=turn(k,i),w=weights[k]*(first&&first.dot(p)<0?-1:1);first??=p;q.x+=p.x*w;q.y+=p.y*w;q.z+=p.z*w;q.w+=p.w*w}
      return q.normalize();
    });
    const world=[new T.Quaternion(),new T.Quaternion()],spot=[new V(...pivot[0]),new V(...pivot[1])],bones=[];
    const set=(slot,q,p,j)=>{bones[slot]=new T.Matrix4().compose(p.clone().sub(new V(...pivot[j]).applyQuaternion(q)),q,new V(1,1,1))};
    set(0,world[0],spot[0],0);set(1,world[1],spot[1],1);
    for(let i=2;i<n;i++){
      const p=parent[i];world[i]=world[p].clone().multiply(local[i]);
      spot[i]=new V(...pivot[i]).sub(new V(...pivot[p])).applyQuaternion(world[p]).add(spot[p]);set(i,world[i],spot[i],i);
    }
    halves.forEach((i,h)=>set(n+h,world[parent[i]].clone().multiply(new T.Quaternion().slerp(local[i],.5)),spot[i],i));
    const {position:P,normal:N,uv,skinIndex:J,skinWeight:W}=g.attributes,pos=new Float32Array(P.count*3),nor=new Float32Array(P.count*3);
    const p=new V(),q=new V(),a=new V(),b=new V();
    for(let i=0;i<P.count;i++){
      a.set(0,0,0);b.set(0,0,0);p.fromBufferAttribute(P,i);q.fromBufferAttribute(N,i);
      for(let k=0;k<4;k++){
        const w=W.getComponent(i,k);if(!w)continue;
        const m=bones[J.getComponent(i,k)];
        a.addScaledVector(p.clone().applyMatrix4(m),w);b.addScaledVector(q.clone().transformDirection(m),w);
      }
      a.sub(new V(...pivot[1])).multiplyScalar(.001).toArray(pos,3*i);b.normalize().toArray(nor,3*i);
    }
    // Clay to the wrists, and something darker over the fingers.
    const rgb=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){
      const x=P.getX(i)*.071,y=P.getY(i)*.083,z=P.getZ(i)*.052;
      const n=.5+.25*(Math.sin(x*1.9+z*2.3)+Math.sin(y*2.7-z*1.3+x))*Math.cos(z*1.1+y*.7),wet=clamp((-P.getZ(i)-70)/90+n-.55,0,1);
      const k=.42+.6*n;rgb[3*i]=k*mix(1,.42,wet);rgb[3*i+1]=k*mix(.93,.17,wet);rgb[3*i+2]=k*mix(.84,.13,wet);
    }
    const out=new T.BufferGeometry();
    out.setAttribute('color',new T.BufferAttribute(rgb,3));
    out.setAttribute('position',new T.BufferAttribute(pos,3));out.setAttribute('normal',new T.BufferAttribute(nor,3));
    out.setAttribute('uv',uv);out.setIndex(g.index);return out;
  }
  function cloth(i,tint){
    const t=new T.Texture();t.flipY=false;t.wrapS=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;
    operatorReady.then(()=>{t.image=operatorImages[i];t.needsUpdate=true});
    const m=new T.MeshLambertMaterial({map:t,color:tint,vertexColors:!i});if(!i)m.color.setRGB(3.2,2.8,2.4);return m;
  }
  function part(geo,mat,parent){
    const m=new T.Mesh(geo,mat);m.receiveShadow=true;m.userData.below=true;m.name='Fright';parent.add(m);return m;
  }
  function makeArms(root){
    const skin=cloth(0,0xffffff),sleeve=cloth(2,0x8d806a),open=hand({open:1}),shut=hand({open:.3,grip:.7});
    const s=sleeveData.geometry,coat=new T.BufferGeometry(),pos=Float32Array.from(s.attributes.position.array,v=>v*.001);
    coat.setAttribute('position',new T.BufferAttribute(pos,3));coat.setAttribute('normal',s.attributes.normal);
    coat.setAttribute('uv',s.attributes.uv);coat.setIndex(s.index);
    for(const side of [-1,1]){
      const g=new T.Group();g.visible=false;g.name='Arm';g.scale.x=side;root.add(g);
      arms.push({g,side,open:part(open,skin,g),shut:part(shut,skin,g),coat:part(coat,sleeve,g)});
    }
  }
  // A few boxes in one mesh: the boarded side galleries, and what is in them
  // wants to be let out.
  function boxes(list){
    const pos=[],nor=[],uv=[],rgb=[],index=[];
    for(const [x,y,z,w,h,d,k,tilt=0] of list){
      const g=new T.BoxGeometry(w,h,d);g.rotateZ(tilt);g.translate(x,y,z);
      const first=pos.length/3;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);
      for(let i=0;i<24;i++){const v=k*(.8+.4*chance());rgb.push(v,v,v);
        const [X,Y,Z]=[3*(first+i),3*(first+i)+1,3*(first+i)+2].map(j=>pos[j]);uv.push(h>w?Y*.8+x:X*.8+y,(h>w?X:Y)*2.6+Z+k)}
      index.push(...Array.from(g.index.array,i=>i+first));
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    return g;
  }
  function makeDoors(root){
    const c=document.createElement('canvas'),n=128;c.width=c.height=n;
    const x=c.getContext('2d');x.fillStyle='#33271c';x.fillRect(0,0,n,n);
    for(let i=0;i<150;i++){
      const y=chance()*n,h=.5+2.2*chance(),dark=chance()<.62;x.fillStyle=dark?`rgba(9,6,4,${.15+.5*chance()})`:`rgba(108,84,58,${.1+.25*chance()})`;
      for(let k=0;k<n;k+=4)x.fillRect(k,y+1.6*Math.sin(k*.049+i),4.2,h);
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    const mat=new T.MeshLambertMaterial({map,vertexColors:true}),iron=new T.MeshLambertMaterial({color:0x1b1815});
    for(const s of floor.shutters){
      const g=new T.Group();g.position.set(s.x+s.nx*.03,0,s.z+s.nz*.03);g.rotation.y=Math.atan2(s.nx,s.nz);g.name='Shutter';root.add(g);
      const slabs=[];
      for(let i=0;i<5;i++)slabs.push([-.38+.19*i,.96+.02*chance(),0,.178,1.84+.05*chance(),.036,.55+.5*chance()]);
      for(const y of [.42,1.5])slabs.push([0,y,.03,.94,.13,.03,.6]);
      const leaf=part(boxes(slabs),mat,g);
      part(boxes([[0,.99,.075,1.16,.1,.05,.5,.03],[-.53,.96,.02,.1,1.98,.13,.7],[.53,.96,.02,.1,1.98,.13,.62],[0,1.97,.03,1.2,.13,.14,.66]]),mat,g);
      const bolt=part(new T.BoxGeometry(.05,.16,.12),iron,g);bolt.position.set(.46,1,.07);
      doors.push({...s,leaf,push:0,speed:0});
    }
  }
  function makeRat(root){
    const pos=[],index=[],rows=[[-.075,.012],[-.06,.028],[-.02,.036],[.035,.03],[.075,.02],[.1,.007],[.13,.004],[.24,.0016]],n=7;
    rows.forEach(([z,r],j)=>{for(let i=0;i<n;i++){const a=i*2*Math.PI/n;pos.push(r*.85*Math.cos(a),.03+r*Math.sin(a)-(j>4?.014:0),z)}
      if(j)for(let i=0;i<n;i++){const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n;index.push(p,p+n,q+n,p,q+n,q)}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();
    rat=part(g,new T.MeshLambertMaterial({color:0x2a231d,side:T.DoubleSide}),root);rat.visible=false;rat.name='Rat';
  }
  function makeDust(root){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(120*3),3).setUsage(T.DynamicDrawUsage));
    dust=new T.Points(g,new T.PointsMaterial({color:0x3a3027,size:.009,transparent:true,opacity:.8,depthWrite:false}));
    dust.frustumCulled=false;dust.visible=false;dust.name='Falling earth';root.add(dust);
  }
  function build(root,plan){
    floor=plan;floor.phone=PHONE;
    makeArms(root);makeDoors(root);makeRat(root);makeDust(root);
  }
  // Loose earth from between the roof boards, over a patch of floor.
  function shed(x,z,spread,n){
    const roof=under({x,z})?2.1:2.7;
    for(let i=0;i<n&&motes.length<120;i++)motes.push({x:x+(chance()-.5)*spread,y:roof-.02-.5*chance()*(roof>2.2),z:z+(chance()-.5)*spread,v:.2*chance(),wait:.5*chance(),slow:chance()<.4?.7:7,life:2.2});
  }
  function stepDust(dt){
    if(!motes.length){dust.visible=false;return}
    const p=dust.geometry.attributes.position;let n=0;
    motes=motes.filter(m=>{
      if((m.wait-=dt)>0)return true;
      m.v=Math.min(m.slow,m.v+9*dt);m.y-=m.v*dt;m.life-=dt;
      if(m.y<.02)return false;
      p.setXYZ(n++,m.x,m.y,m.z);return m.life>0;
    });
    dust.geometry.setDrawRange(0,n);p.needsUpdate=true;dust.visible=n>0;
    dust.material.color.setHex(player.lamp&&!player.weapon?0x6b5a49:0x191510);
  }

  // ---- What can happen -----------------------------------------------------
  // Each entry says whether it could happen here and now, then does it.
  const kinds={
    // Somebody behind the lagging has heard boots go past.
    claw:{rest:70,when(p){
      return floor.claws.find(c=>{
        const out=(p.x-c.x)*c.nx+(p.z-c.z)*c.nz,side=Math.abs((p.x-c.x)*c.nz-(p.z-c.z)*c.nx);
        return out>.2&&out<1.3&&side<.5&&!(score<(passed.get(c)||0));
      });
    },go(p,c){
      passed.set(c,score+75);
      claw={c,t:0,snap:.3+.2*chance()};
      near('crack0',c,1.2,1.5);near('frantic',c,1.2,.35,1.3,.02,.5);near('stones',c,1.2,.8,1,.05);
      nerves.fright(p,1);
      p.vx+=1.6*c.nx;p.vz+=1.6*c.nz;p.shock=Math.max(p.shock,.5);
      shed(c.x+c.nx*.2,c.z+c.nz*.2,.7,34);
    }},
    // Fists on the inside of a door that is barred from this side.
    pound:{rest:80,when(p){return doors.find(d=>dist(p,d)<1.9&&(p.x-d.x)*d.nx+(p.z-d.z)*d.nz>.1&&!(score<(passed.get(d)||0)))},go(p,d){
      passed.set(d,score+90);
      const hit=(t,k,force)=>later(t,()=>{near('pound'+k,d,1.2,1.5*force,.94+.1*chance());d.speed+=1.1*force;shed(d.x+d.nx*.2,d.z+d.nz*.2,1,10*force|0);
        if(dist(player,d)<3)player.rollV=clamp(player.rollV+.8*force*(chance()<.5?1:-1),-4.5,4.5)});
      near('pound3',d,1.2,1.7);d.speed+=1.5;nerves.fright(p,.8);shed(d.x+d.nx*.2,d.z+d.nz*.2,1,22);
      hit(.9,0,.6);hit(1.42,1,.7);hit(1.84,2,.85);hit(2.17,3,1);
      later(2.45,()=>{near('frantic',d,1.2,1.25);for(let i=0;i<8;i++)later(.25*i,()=>{d.speed+=.8})});
      later(5.6,()=>near('creak1',d,1.2,.6,.7));
    }},
    // Something heavy lands a long way off and the whole hill moves.
    thud:{rest:45,when:p=>true,go(p){
      const deep=under(p),k=chance()*2|0;
      play('distant'+k,(.62+.5*deep),.8+.15*chance(),0,undefined,.5*(chance()-.5),0,deep?420:1500);
      later(.22,()=>{
        p.heave=Math.min(.124,p.heave+.05+.05*deep);p.rollV=clamp(p.rollV+1.5*(chance()-.5),-4.5,4.5);
        if(deep){shed(p.x,p.z,3.4,80);play(pick('spill',2),.4,1,0,undefined,.6*(chance()-.5),.12,3800)}
        floor.lamps.forEach(l=>{if(dist(p,{x:l.at[0],z:l.at[2]})<11){l.gust=1;l.level*=.25+.4*chance()}});
        if(deep>.5)later(.9,()=>play(pick('creak',3),.42,.72,0,undefined,.7*(chance()-.5)));
        if(deep>.5&&chance()<.45)snuff(p,9+7*chance());
      });
    }},
    // The bunker still has a line to somewhere.
    phone:{rest:150,when(p){const d=dist(p,PHONE);return d>2.2&&d<9.5&&!ring},go(){ring={left:7,at:score}}},
    // Quick, low and gone.
    rat:{rest:40,when(p){
      if(p.y>.3)return null;
      const dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw),reach=plan.trace(p.x,.12,p.z,dx,0,dz,4.4);
      if(reach<2)return null;
      const d=Math.min(reach-.3,1.6+1.5*chance()),x=p.x+dx*d,z=p.z+dz*d;
      const a=plan.trace(x,.1,z,dz,0,-dx,2.4),b=plan.trace(x,.1,z,-dz,0,dx,2.4);
      return a+b>1&&a+b<4&&{x,z,rx:dz,rz:-dx,a:-b+.05,b:a-.05,d};
    },go(p,r){
      const back=chance()<.5;run={...r,t:0,from:back?r.b:r.a,to:back?r.a:r.b,time:.34+.17*Math.abs(r.b-r.a)};
      near('scurry',r,.1,.9,1.1);near(pick('squeak',2),r,.1,.8,1,.1);
      if(r.d<2.6)nerves.fright(p,.42);
    }},
    // A bad contact in the lamp. It always comes back.
    cut:{rest:60,when:p=>p.lamp&&!p.weapon&&!p.knife&&!shade&&(under(p)>.5||mode===ALONE&&afterDark.value),go(p){
      const out=1.1+1.5*chance();
      shade={t:0,marks:[[.05,0],[.11,1],[.17,0],[.26,.7],[.31,0],[.31+out,.6],[.36+out,0],[.5+out,1]]};
      play('lampOff',.5,1.2,0,undefined,.21);later(.5+out,()=>play('lampOn',.6,1,0,undefined,.21));
      if(chance()<.65)for(let i=0;i<4;i++)later(.55+.21*i,()=>steps(p,3.6-.75*i,.75));
      if(chance()<.4)later(.4+out,()=>nerves.fright(p,.35));
    }},
    // Boots that keep time with yours, and take one step too many.
    steps:{rest:70,when:p=>!echo&&under(p)>.6&&p.walk>.3,go(){echo={left:5+(chance()*5|0),still:0}}},
    // The timbers take a load.
    creak:{rest:26,when:p=>under(p)>.5,go(p){
      play('groan',.62,.72+.2*chance(),0,undefined,.8*(chance()-.5));
      later(1.3,()=>{play('crack1',.8,.8,0,undefined,.5*(chance()-.5));play(pick('spill',2),.55,1,0,undefined,.3,.08);shed(p.x,p.z,1.6,60);nerves.fright(player,.45)});
    }},
    // The blanket in a doorway moves as if someone had just gone through.
    veil:{rest:50,when:p=>under(p)>.3||null,go(p){const v=floor.stirVeil(p.x,p.z,(chance()<.5?-1:1)*2.6);if(v)near('cloth0',v,1.1,1.2,.68)}},
    // Something falls over in the room you have just left.
    planks:{rest:75,when:p=>under(p)>.6||null,go(p){
      const x=p.x+Math.sin(p.yaw)*4,z=p.z+Math.cos(p.yaw)*4;
      near('planks',{x,z},.3,1.7);later(.7,()=>near('creak0',{x,z},.6,.8,.8));nerves.fright(p,.5);
    }}
  };
  function steps(p,d,vol){
    const x=p.x+Math.sin(p.yaw)*d,z=p.z+Math.cos(p.yaw)*d,path=soundPath(x,.1,z,3300);
    play('mud'+(chance()*6|0),vol*(1-.4*path.wall),.92+.1*chance(),0,undefined,path,0,5200);
  }
  // Put out the nearest flame for a while.
  function snuff(p,time){
    let best=null,d=9;
    for(const l of floor.lamps){const r=dist(p,{x:l.at[0],z:l.at[2]});if(r<d&&l.want===1){d=r;best=l}}
    if(!best)return;
    best.want=0;later(time,()=>{best.want=1});
  }

  // A lantern goes out, or is lit again. If it was close, whatever the
  // operator is carrying fails with it for a moment.
  function gutter(i,want){
    const l=floor.lamps[i];
    if(!l)return;
    l.want=want;l.gust=1;
    if(want||dist(player,{x:l.at[0],z:l.at[2]})>13)return;
    const path=soundPath(l.at[0],l.at[1],l.at[2]);
    play('creak1',.9*(1-.5*path.wall)/(1+.1*path.d),1.5,0,.4,path);
    if(player.lamp&&!shade)shade={t:0,marks:[[0,.3],[.06,1],[.12,.15],[.2,.7],[.27,0],[.78,.5],[.83,0],[.95,1]]};
    startle(.4);
  }
  // Somebody gets up off the floor, or comes over the edge.
  function met(a,kind){
    const d=dist(player,a);
    if(kind==='edge'){shed(a.stalk?.to?.x??a.x,a.stalk?.to?.z??a.z,.9,40);near(pick('spill',2),a,1.6,1.7);near('stones',a,1,1,1,.12);return}
    if(kind==='land'){near('collapse',a,.1,1.5,1.2);near('mud'+(chance()*6|0),a,.1,1.6,.8);if(d<4)nerves.fright(player,.8);return}
    near('cloth0',a,.5,1.8,.8);near('mud'+(chance()*6|0),a,.1,1.7,.75,.08);near('stones',a,.2,.7,1.2);
    if(d<4.5)nerves.fright(player,1);
  }

  // ---- When ----------------------------------------------------------------
  const calm=p=>score-p.shotAt>5&&score-(p.hurtAt||-9)>4&&p.hp>0&&!hanging(p)&&p.reload<0&&!p.heal&&score>muted&&
    !foes.some(a=>a.active&&a.hp>0&&a.death<1&&(dist(a,p)<(mode===ALONE?3.4:7)||score-a.glimpse<3||score-a.shotAt<3&&dist(a,p)<16));
  function choose(p){
    const open=Object.entries(kinds).filter(([k,o])=>k!==last&&score>(rested.get(k)||0));
    // Places first: these only work while somebody is standing at them.
    for(const k of ['claw','pound']){const o=open.find(e=>e[0]===k),c=o&&o[1].when(p);if(c)return start(k,o[1],p,c)}
    if(score<next)return;
    const rest=open.filter(([k])=>k!=='claw'&&k!=='pound').map(([k,o])=>[k,o,o.when(p)]).filter(e=>e[2]);
    if(!rest.length)return;
    // Leave the surface alone more often than the galleries.
    const [k,o,c]=rest[chance()*rest.length|0];
    if(!under(p)&&chance()<.35){next=score+6;return}
    start(k,o,p,c);
  }
  function start(k,o,p,c){
    last=k;rested.set(k,score+o.rest*(.8+.5*chance()));
    next=score+(mode===ALONE?15:27)+(mode===ALONE?17:26)*chance();
    o.go(p,c);
  }
  function reset(){
    poll=lastPhase=0;forced='';
    passed.clear();rested.clear();queue.length=0;motes=[];
    claw=run=ring=shade=echo=null;shown=[0,0];nextHint=0;next=16;last='';muted=0;creep=0;
    for(const a of arms)a.g.visible=false;
    for(const d of doors){d.push=d.speed=0}
    if(rat)rat.visible=false;
    floor?.lamps.forEach(l=>{l.want=l.level=1;l.gust=0});
  }
  const aim=new V(),axis=new V(),up=new V(),side=new V(),basis=new T.Matrix4();
  function reach(dt,p){
    if(!claw)return;
    const {c}=claw,t=claw.t+=dt;
    if(t>1.5){claw=null;for(const a of arms)a.g.visible=false;return}
    const out=t<.1?t/.1:t<1.02?1:1-smoothStep(t,1.02,1.4);
    // One of them has hold of the webbing. It turns whoever is wearing it.
    if(t>.06&&t<.46){const to=wrap(Math.atan2(p.x-c.x,p.z-c.z)-p.yaw);p.yaw+=clamp(to,-1.1,1.1)*Math.min(1,dt*5.5)}
    if(t>claw.snap&&t<1)p.rollV=clamp(p.rollV+Math.sin(t*31)*dt*26,-4.5,4.5);
    for(const {g,side:s,open,shut,coat} of arms){
      const wild=Math.sin(t*23+s*1.3)*.05+Math.sin(t*37)*.02,grab=t>claw.snap&&(t*4.2+s*.35)%1<.55;
      g.visible=true;open.visible=!grab;shut.visible=grab;coat.visible=true;
      // From the shoulder inside the wall toward whoever is passing.
      const root=aim.set(c.x-c.nx*.42+c.nz*s*.16,1.18+s*.03,c.z-c.nz*.42-c.nx*s*.16);
      axis.set(p.x+(p.peekX||0)+c.nz*s*.13-root.x,p.y+1.5-.48*p.crouch-root.y+s*.05,p.z+(p.peekZ||0)-c.nx*s*.13-root.z);
      const gap=axis.length();axis.divideScalar(gap);
      axis.addScaledVector(up.set(c.nx,0,c.nz),.35);axis.y+=wild;axis.x+=.6*wild*c.nz;axis.z-=.6*wild*c.nx;axis.normalize();
      const length=.1+(Math.min(.93,Math.max(.5,gap-.27))-.1)*out*(1-.1*Math.abs(Math.sin(t*13+s)));
      g.position.copy(root).addScaledVector(axis,length);
      // The hand points along -z of its own frame, with its back upward.
      axis.negate();side.crossVectors(up.set(.25*s*c.nz,1,-.25*s*c.nx),axis).normalize();up.crossVectors(axis,side);
      g.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,axis));
      g.rotateZ(s*(.5+.4*Math.sin(t*19)));
    }
  }
  function scamper(dt){
    if(!run)return;
    const u=(run.t+=dt)/run.time;
    if(u>=1){rat.visible=false;run=null;return}
    const k=run.from+(run.to-run.from)*u;
    rat.visible=true;rat.position.set(run.x+run.rx*k,.012+.012*Math.abs(Math.sin(run.t*46)),run.z+run.rz*k);
    rat.rotation.y=Math.atan2(-(run.to-run.from)*run.rx,-(run.to-run.from)*run.rz)+.16*Math.sin(run.t*31);
  }
  function telephone(p){
    if(!ring||score<ring.at)return;
    const d=dist(p,PHONE);
    if(d<1.55||!ring.left){
      // Nobody ever gets there in time.
      const close=d<1.55;ring=null;
      if(close){later(1.3,()=>{snuff(player,8);nerves.fright(player,.6);near('slam',{x:PHONE.x+1.4,z:PHONE.z+3.4},1,1.5)})}
      return;
    }
    if(ring.left===7)nerves.fright(p,.34);
    ring.left--;ring.at=score+2.9;
    const path=soundPath(PHONE.x,PHONE.y,PHONE.z);
    play('ring',1.15*(1-.5*path.wall)/(1+.13*path.d),1,0,undefined,path,path.delay,8200/(1+.05*path.d+3*path.wall));
  }
  function ambient(p){
    // The hill is never quite still.
    const deep=under(p);
    if(deep<.4||score<creep)return;
    creep=score+3.5+7*chance();
    const r=chance(),x=p.x+(chance()-.5)*7,z=p.z+(chance()-.5)*7;
    if(r<.62)near(pick('drip',3),{x,z},.1,1.1,.85+.3*chance());
    else if(r<.88)near(pick('creak',3),{x,z},1.9,.55,.68+.3*chance());
    else play('distant'+(chance()*2|0),.2,.62,0,undefined,.5*(chance()-.5),0,240);
  }
  // Two things here that nothing else on the map teaches.
  let shown=[0,0],nextHint=0;
  function hint(p){
    if(score<nextHint||noteTime>0||hanging(p)||p.y>.3)return;
    const near=floor.ladders.some(l=>Math.hypot(p.x-l.x,p.z-l.z)<1.7&&-Math.sin(p.yaw)*l.nx-Math.cos(p.yaw)*l.nz>.6);
    if(near&&!isVersus()&&shown[0]<3){shown[0]++;nextHint=score+9;showNote('W   /   CLIMB OUT',2.2);return}
    if(p.crouch<.4&&shown[1]<2&&floor.crawls.some(([l,f,r,t])=>p.x>l-.2&&p.x<r+.2&&(Math.abs(p.z-f)<.75||Math.abs(p.z-t)<.75))){
      shown[1]++;nextHint=score+9;showNote('C   /   CRAWL THROUGH',2.2);
    }
  }
  function draw(dt){
    const p=player,live=state==='playing'&&!isVersus()&&p.hp>0&&downTime<0&&!evacuation;
    for(let i=queue.length-1;i>=0;i--)if(score>=queue[i].at){const [q]=queue.splice(i,1);if(live)q.act()}
    stepDust(dt);
    for(const d of doors){
      d.speed+=(-d.push*310-d.speed*13)*Math.min(dt,.03);d.push+=d.speed*Math.min(dt,.03);
      d.leaf.position.z=clamp(d.push,-.02,.06);d.leaf.rotation.z=d.push*.35;
    }
    if(shade){
      shade.t+=dt;const m=shade.marks.filter(k=>k[0]<=shade.t).pop();shade.level=m?m[1]:1;
      if(shade.t>shade.marks.at(-1)[0]+.05)shade=null;
    }
    reach(dt,p);scamper(dt);
    if(!live){if(claw&&!(p.hp>0)){claw.t=9}return}
    telephone(p);ambient(p);
    if(state==='playing'&&p.hp>0)hint(p);
    const beat=Math.floor(p.phase/Math.PI);
    if(echo){
      if(beat!==lastPhase){echo.still=0;const e=echo;later(.27,()=>steps(player,2.1+.3*chance(),.62));if(!--e.left)echo=null}
      else if((echo.still+=dt)>.75){steps(p,1.5,.85);nerves.fright(p,.4);echo=null}
    }
    lastPhase=beat;
    if((poll-=dt)>0)return;
    poll=.12;
    if(forced){const o=kinds[forced],c=o.when(p);if(c){const k=forced;forced='';start(k,o,p,c)}return}
    if(score>8&&calm(p))choose(p);
  }
  return {build,reset,draw,snuff,gutter,met,shed,names:Object.keys(kinds),
    // Tests and the enemy ask for one by name.
    force(k){forced=k},hush(t){muted=Math.max(muted,score+t)},
    get beam(){return shade?.level??1},get active(){return {claw:!!claw,rat:!!run,phone:!!ring,shade:!!shade,echo:!!echo,last,next}}};
})();
