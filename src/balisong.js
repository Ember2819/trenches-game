// The butterfly knife. Two skeleton handles turn on the tang of a clip-point
// blade. The safe handle is the one in the fingers, the blade hangs on it and
// the bite handle hangs on the blade, so all of it moves from two angles.
// Open, the blade runs down -Z with its edge towards -Y. The handles come back
// along +Z, 12.6 mm apart.
const HINGE=6.3,HANDLE=124;
function balisong(coat=0){
  root.name='Butterfly knife';mag.removeFromParent();cartridge.removeFromParent();
  for(const o of [selector,sight,bolt,shoe])o.removeFromParent();
  const look=[
    {flat:0x3f4143,bevel:0x9c9c98,edge:0xdededa,handle:()=>0x5d5c59,rim:0x9a978f,pin:0xb98d43,back:0x26282b,ink:'#b9b8b2'},
    {flat:0x25272a,bevel:0x34373b,edge:0xd6d8da,handle:()=>0x2a2c30,rim:0x4d5157,pin:0xb2301f,back:0x8d2418,ink:'#8f9296'},
    // Titanium coloured with a torch: straw, then purple, then blue.
    {flat:0xa9a8a2,bevel:0xd0cfc9,edge:0xf1f0ec,handle:t=>heat(t),rim:0xd2b06c,pin:0xd9d6cd,back:0x2c2a35,ink:'#3c3b38'}
  ][coat];
  const ramp=[[0,0xc79a4e],[.2,0xa2592f],[.38,0x823361],[.56,0x46378f],[.76,0x235fa3],[1,0x46919f]].map(([t,c])=>[t,new T.Color(c)]);
  function heat(t){
    let i=0;while(i<ramp.length-2&&t>ramp[i+1][0])i++;
    const [a,from]=ramp[i],[b,to]=ramp[i+1];
    return from.clone().lerp(to,clamp((t-a)/(b-a))).getHex();
  }
  const honed=finish(brushed.map,0xd2d6dc,88,.86,STEEL_PART,.02);
  const safe=group(root),blade=group(root),steelwork=group(blade,0,-HINGE,0),bite=group(steelwork,0,-HINGE,0),latch=group(bite,0,0,HANDLE-3.4);
  safe.name='Safe handle';blade.name='Blade';bite.name='Bite handle';latch.name='Latch';

  // --- Blade. Stations run from the ricasso to the point.
  const spine=u=>u<64?9.7+.5*sin(PI*clamp((u-14)/60)):mix(10,.7,((u-64)/44)**1.32);
  const cutting=u=>-10-.9*sin(PI*clamp((u-20)/74)*.86)+10.4*Math.max(0,(u-66)/42)**2.35;
  const TIP=108,stations=[];
  for(let i=0;i<=34;i++)stations.push(mix(20,TIP,1-(1-i/34)**1.35));
  const section=u=>{
    const s=spine(u),e=cutting(u),taper=1-ease(52,TIP+3,u)*.72,h=s-e;
    const back=.24+.72*(1-ease(56,80,u)),false_=s-h*.26*ease(50,66,u),plunge=ease(20,30,u);
    const grind=mix(e+1.1,mix(e,s,.60),plunge),t=1.75*taper;
    return {s,e,back:Math.min(back,1)*t,shoulder:Math.min(s-.02,false_),grind:Math.min(grind,false_-.02),t,lip:Math.min(e+1.15,mix(e,grind,.5)),thin:mix(1.2,.34,plunge)*taper};
  };
  // Satin lines across the grind, grain along the flats: two tones of one steel.
  const face=(side,columns,tint,mat,across)=>{
    const rows=stations.map(u=>columns(section(u)).map(([x,y])=>[side*x,y,-u,tint,1,...(across?[y/38,u/38]:[u/131,y/131])]));
    loft(rows,mat,false,side>0);
  };
  for(const s of sides){
    face(s,k=>[[k.back,k.s],[k.t,k.shoulder]],look.bevel,honed,true);
    face(s,k=>[[k.t,k.shoulder],[k.t,k.grind]],look.flat,brushed,false);
    // Hollow ground: the wheel leaves the middle a hair thinner.
    face(s,k=>[0,.33,.66,1].map(t=>[mix(k.t,k.thin,t)-.16*sin(PI*t)*(k.t-k.thin),mix(k.grind,k.lip,t)]),look.bevel,honed,true);
    face(s,k=>[[k.thin,k.lip],[.03,k.e]],look.edge,honed,false);
  }
  loft(stations.map(u=>{const k=section(u);return [[k.back,k.s,-u,look.flat,1,u/131,0],[-k.back,k.s,-u,look.flat,1,u/131,.02]]}),brushed,false,false);
  // Ricasso and tang, with the two ears the handles stop against.
  billet([[-6.4,2.2,2],[-6.4,9.4,4],[1,12.2,5],[8,9.4,3],[12,9.6,1],[20.4,9.75],[20.4,-9.98],[14,-9.9,1],[10.4,-11.6,1.4],[7.6,-9.4,2],[1,-12.2,5],[-6.4,-9.4,4],[-6.4,-2.2,2],[-3,0,2]],
    'x',-1.75,1.75,look.flat,{b:.25,mat:brushed});
  for(const y of [-1,1])cyl(look.edge,0,1.6*y,4.4,1.25,6.4,'x',14);
  for(const s of sides)for(const y of [-HINGE,HINGE])cyl(look.pin,s*1.9,y,0,4.3,.36,'x',28);
  // Jimping where a thumb would press.
  for(let j=0;j<7;j++)box(dark,0,10.15,-24-j*2.5,3,.6,1.05,.1);
  finishPart(steelwork);
  print(1.79,3.6,-49,26,4.4,['TRENCHES'],look.ink);
  print(-1.79,3.6,-48,30,3.2,['CLOSE QUARTERS 04'],look.ink);
  lettering(steelwork);

  // --- Handles: two milled liners and a spacer. The holes go right through.
  const plate=new T.Shape(),end=HANDLE;
  plate.moveTo(0,-5.9);plate.absarc(0,0,5.9,-PI/2,-PI*1.5,true);
  plate.bezierCurveTo(16,6.1,26,5,42,5.2);plate.bezierCurveTo(70,5.6,92,5.1,end-9,6);
  plate.quadraticCurveTo(end-1,6,end,1.6);plate.lineTo(end,-1.6);plate.quadraticCurveTo(end-1,-6,end-9,-6);
  plate.bezierCurveTo(92,-5.1,70,-5.6,42,-5.2);plate.bezierCurveTo(26,-5,16,-6.1,0,-5.9);
  const holes=[[17,2.9],[30.4,3.1],[44,3.2],[58,3.2],[72,3.1],[85.6,3],[98.6,2.8],[110,2.2]];
  for(const [at,r] of holes){const h=new T.Path();h.absarc(at,0,r,0,2*PI,false);plate.holes.push(h)}
  const liner=new T.ExtrudeGeometry(plate,{depth:1.7,curveSegments:9,bevelSegments:2,bevelThickness:.45,bevelSize:.45,bevelOffset:-.45});
  function handle(parent,open){
    for(const s of sides)add(liner,0xffffff,s*3.4+.85,0,0,0,-PI/2,0,brushed);
    // Countersunk rims catch a ring of light round every hole.
    for(const s of sides)for(const [at,r] of holes){
      const rows=s>0?[[2.2,r-.05,look.back],[4.2,r-.05,look.rim],[4.74,r+.3,look.rim],[4.66,r+.52,look.rim]]:
        [[-4.66,r+.52,look.rim],[-4.74,r+.3,look.rim],[-4.2,r-.05,look.back],[-2.2,r-.05,look.back]];
      turned(rows,{axis:'x',y:0,z:at,n:20,mat:brushed});
    }
    // The spacer closes the back, away from where the blade lies.
    billet([[-24,-open*5.5],[6-end,-open*5.5],[6-end,-open*4.05],[-24,-open*4.05]],'x',-2.15,2.15,look.back,{b:.2,mat:poly});
    for(const s of sides){
      turned(s>0?[[4.9,0,dark],[4.9,2.1,dark],[5.72,2.3,look.pin],[5.7,4,look.pin],[5.3,4.7,look.pin,.01],[4.5,5,look.pin]]:
        [[-4.5,5,look.pin],[-5.3,4.7,look.pin],[-5.7,4,look.pin],[-5.72,2.3,dark],[-4.9,2.1,dark],[-4.9,0,dark]],{axis:'x',n:26,mat:brushed});
      for(let j=0;j<3;j++)box(look.pin,s*5.0,0,0,.6,3.9,1,.1,j*PI/3);
      for(const at of [23.6,end-12.6])cyl(look.pin,s*4.75,-open*3.9,at,1.05,.5,'x',14);
    }
    finishPart(parent);
    // Colour the liners along their length once the rest is merged.
    const paint=new T.Color(),mark=new T.Color(0xffffff);
    for(const m of parent.children)if(m.isMesh){
      const {position,color:c}=m.geometry.attributes;
      for(let i=0;i<c.count;i++)if(c.getX(i)>.995*mark.r&&c.getY(i)>.995*mark.g&&c.getZ(i)>.995*mark.b){
        paint.setHex(look.handle(clamp(position.getZ(i)/end)));c.setXYZ(i,paint.r,paint.g,paint.b);
      }
    }
  }
  handle(safe,1);handle(bite,-1);
  // T-shaped latch on a pin through the end of the bite handle.
  billet([[-2.4,-1.5,1],[7.4,-1.5],[7.4,-4.3,1],[11.6,-4.3,1.4],[11.6,4.3,1.4],[7.4,4.3,1],[7.4,1.5],[-2.4,1.5,1]].map(([u,v,r])=>[-u,v,r||0]),'x',-1.7,1.7,look.rim,{b:.5,mat:brushed});
  cyl(look.pin,0,0,0,1.3,9.8,'x',14);
  finishPart(latch);
  // What a cut leaves on the steel. It dries and is wiped off again.
  const smear=(()=>{
    const pick=sequence(4021+coat),map=tex(256,64,(ctx,w,h)=>{
      ctx.clearRect(0,0,w,h);
      for(let i=0;i<46;i++){
        const x=w*(.18+.8*pick()),y=h*pick(),l=14+70*pick();
        const g=ctx.createLinearGradient(x,0,x+l,0);
        g.addColorStop(0,'rgba(84,4,3,0)');g.addColorStop(.35,'rgba(96,6,4,.9)');g.addColorStop(1,'rgba(70,3,2,0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x+l/2,y,l/2,1+6*pick()**2,-.12+.24*pick(),0,2*PI);ctx.fill();
      }
      for(let i=0;i<90;i++){ctx.fillStyle='rgba(98,6,4,.95)';ctx.beginPath();ctx.arc(w*pick(),h*pick(),.4+1.6*pick()**2,0,7);ctx.fill()}
    });
    const g=new T.BufferGeometry(),p=[],n=[],uv=[],f=[];
    for(const s of sides){
      const base=p.length/3;
      stations.forEach((u,i)=>{
        const k=section(u);
        for(const [x,y] of [[k.t,k.shoulder],[k.t,k.grind],[k.thin,k.lip],[.04,k.e]]){
          p.push(s*(x+.05),y,-u);n.push(s,0,0);uv.push((u-14)/96,(y+11)/21);
        }
        if(i)for(let c=0;c<3;c++){
          const a=base+(i-1)*4+c,b=a+4;
          if(s>0)f.push(a,a+1,b,b,a+1,b+1);else f.push(a,b,a+1,b,b+1,a+1);
        }
      });
    }
    g.setIndex(f);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(g,new T.MeshPhongMaterial({map,transparent:true,depthWrite:false,shininess:70,specular:0x503030,opacity:0}));
    mesh.name='Blood on the blade';mesh.visible=false;steelwork.add(mesh);return mesh;
  })();
  // a and b are 0 shut and 1 open. Both parts leave their handle on the far side.
  function pose(a,b,tail=0){
    blade.rotation.x=PI*(1-a);bite.rotation.x=PI*(1-b);latch.rotation.x=tail;
  }
  pose(1,1);
  return {root,blade,bite,latch,smear,pose};
}
