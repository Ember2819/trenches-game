// Shared shop geometry for the three primary weapons.
const batch=mat=>{
  const m=parts.get(mat)||{p:[],n:[],c:[],u:[],i:[]};parts.set(mat,m);return m;
};
// Turn a closed section about any axis. Each entry is [along, radius,
// tint, wear, flute depth] and the first run goes along the outside, from
// the end with the larger coordinate. Vertices are doubled across a hard
// shoulder, share a normal over a shallow one, and are interpolated around
// the circumference.
function turned(profile,{mat=steel,n=56,axis='z',x=0,y=0,z=0,flutes=0,soot=.62,land=2,grain=1}={}){
  const m=batch(mat),lean=profile.slice(1).map(([T,R],k)=>{
    const [t,r]=profile[k],l=1/Math.hypot(t-T,r-R);return [(t-T)*l,(R-r)*l];
  });
  // Blend with the neighbouring run unless they meet at a real corner.
  const joint=(k,o)=>{
    const [a,b]=lean[k],[c,d]=lean[o]||lean[k];
    if(a*c+b*d<.8)return lean[k];
    const l=1/Math.hypot(a+c,b+d);return [(a+c)*l,(b+d)*l];
  };
  const place=(a,b,t)=>axis==='z'?[a,b,t]:axis==='x'?[t,a,b]:[b,t,a];
  let run=0;
  for(let k=1;k<profile.length;k++){
    const [t,r,c,wear=0,f=0]=profile[k-1],[T,R,,,F=0]=profile[k];
    const start=m.p.length/3,length=Math.hypot(t-T,r-R),flat=Math.abs(lean[k-1][1])>.8,ends=[joint(k-1,k-2),joint(k-1,k)];
    const wrap=Math.max(1,Math.round(2*PI*Math.max(r,R)/131));
    color.setHex(c);
    for(let j=0;j<=n;j++){
      const a=j/n*2*PI,cs=cos(a),sn=sin(a);
      // Rounded grooves between broad crests, as cut with a ball mill.
      const wave=flutes?.5+.5*cos(flutes*a):0,cut=wave**land;
      const bend=flutes?-.5*land*flutes*wave**(land-1)*sin(flutes*a):0;
      const glint=wear*(.45+.55*Math.pow(.5+.5*sin(j*13.71+k*7.51),3))*(1-cut);
      const shade=f||F?1-soot*cut:1;
      for(let p=0;p<2;p++){
        const depth=p?F:f,d=(p?R:r)-depth*cut,turn=depth*bend/Math.max(1,d);
        const [slope,nt]=ends[p],l=1/Math.hypot(1,turn*slope);
        const P=place(cs*d,sn*d,p?T:t);
        m.p.push(P[0]+x,P[1]+y,P[2]+z);
        m.n.push(...place((cs-sn*turn)*slope*l,(sn+cs*turn)*slope*l,nt*l));
        // Faces across the axis take the grain flat, not as a sunburst.
        // Smooth moulded rubber stretches it out of sight instead.
        if(flat)m.u.push((cs*d+z)*grain/131,(sn*d+x)*grain/131);
        else m.u.push(j/n*wrap*(grain<1?0:1)+z*.007,(run+p*length+x+z)*grain/131);
        m.c.push(color.r*shade+glint,color.g*shade+glint*.98,color.b*shade+glint*.91);
      }
      const i=start+j*2;
      if(j<n)m.i.push(i,i+1,i+2,i+2,i+1,i+3);
    }
    run+=length;
  }
}
// One milled billet: a polygon in two axes pushed along the third, with a
// narrow broken edge on both ends. Points run anticlockwise.
function mill(outline,axis,from,to,b,c,edge=0,mat=steel){
  const m=batch(mat),n=outline.length,inner=[],sides=[];
  const place=(u,v,t)=>axis==='z'?[u,v,t]:[t,v,-u];
  for(let i=0;i<n;i++){
    const [x,y]=outline[i],[X,Y]=outline[(i+1)%n],l=1/Math.hypot(X-x,Y-y);
    sides.push([(Y-y)*l,(x-X)*l]);
  }
  for(let i=0;i<n;i++){
    const [a,d]=sides[(i+n-1)%n],[p,q]=sides[i],k=b/Math.max(.35,1+a*p+d*q);
    inner.push([outline[i][0]-(a+p)*k,outline[i][1]-(d+q)*k]);
  }
  color.setHex(c);
  const put=(u,v,t,N,bright)=>{
    const at=m.p.length/3,P=place(u,v,t);
    m.p.push(...P);m.n.push(...N);
    const nx=Math.abs(N[0]),ny=Math.abs(N[1]),nz=Math.abs(N[2]);
    m.u.push((nz>nx&&nz>ny?P[0]:P[2])/131,(ny>nx&&ny>nz?P[0]:P[1])/131);
    const g=bright*edge;m.c.push(color.r+g,color.g+g,color.b+g*.95);
    return at;
  };
  const faces=T.ShapeUtils.triangulateShape(inner.map(a=>new T.Vector2(...a)),[]);
  for(const [t,s] of [[to,1],[from,-1]]){
    const N=place(0,0,s),ids=inner.map(([u,v])=>put(u,v,t,N,0));
    for(const [i,j,k] of faces)if(s>0)m.i.push(ids[i],ids[j],ids[k]);else m.i.push(ids[i],ids[k],ids[j]);
    for(let i=0;i<n;i++){
      const j=(i+1)%n,S=place(sides[i][0],sides[i][1],0),r=.15+rand()*.85;
      const A=put(...inner[i],t,N,r),B=put(...inner[j],t,N,r),
        C=put(...outline[j],t-s*b,S,r),D=put(...outline[i],t-s*b,S,r);
      if(s>0)m.i.push(D,C,B,D,B,A);else m.i.push(C,D,A,C,A,B);
    }
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n,S=place(sides[i][0],sides[i][1],0);
    const A=put(...outline[i],to-b,S,0),B=put(...outline[j],to-b,S,0),
      C=put(...outline[j],from+b,S,0),D=put(...outline[i],from+b,S,0);
    m.i.push(A,D,C,A,C,B);
  }
}

// Original one-power tube sight. This file lives inside createRifle so the
// clamp, barrel, adjustment caps and tether batch with the weapon surfaces.
function makeReflex(){
  const eye=69.4,base=0x313131,lip=0x4a4a48,deep=0x0f1011,flock=0x0a0b0c;
  const optic=group(gun),turret=-85.5;
  optic.name='Patrol red dot';
  const lathe=(profile,options)=>turned(profile,{y:eye,...options});
  // A matte eyecup flares toward the eye and hides the rear lens at the
  // bottom of a deep well.
  lathe([
    [-41.9,17.45,0x232425],[-41.95,17.85,0x262728],[-42.5,18.2,0x242526],[-44.6,18.02,0x222324],[-49.2,17.3,0x202122],[-51,17.2,deep]
  ],{n:72,mat:poly,grain:.2});
  // Retaining collar, sloping shoulder and main barrel, then the narrow waist
  // held by the clamp and a full objective bell with its separate hood. The
  // bore is flocked black. Its rings stay outside the clear aperture.
  lathe([
    [-50.3,17.2,deep],[-50.4,18.2,0x3a3b3b],[-50.9,18.7,base],[-53,18.75,lip],[-53.4,18.25,deep],
    [-53.9,18.25,deep],[-54.2,18.75,0x363636,.01],[-60.3,20,base],[-62.4,20.35,base],
    [-95.1,20.35,lip,.015],[-95.9,19.6,0x2a2b2c],[-96.9,15.75,0x242526],
    [-124.3,15.75,0x2b2b2b],[-125.2,16.1,base],[-131.2,19.35,base],[-132.6,19.95,base],[-134.2,20.3,base],
    [-141.3,20.4,0x363636],[-141.6,20.1,deep],[-141.75,19.4,deep],[-142.15,19.4,0x363636],[-142.4,20.2,base],[-142.8,20.45,base],
    [-154,20.55,0x3c3c3b,.02],[-154.6,19.75,0x2a2b2c],
    [-154.8,18.5,flock],[-150.2,18.1,flock],[-149.8,17.3,0x15171a],[-149.1,17.1,flock],
    [-131,16.2,flock],[-124.6,15.28,0x101113],[-97,15.28,flock],
    [-90,15.6,flock],[-58.6,16.5,0x111214],[-52,16.62,deep],
    [-51.1,16.3,0x232527],[-50.6,16.45,deep],[-47,16.7,0x111213],[-42.6,17.05,0x18191a],[-41.9,17.45]
  ],{n:72});
  // The turret block is flat on the right and on top, and rolls back into
  // the round barrel below. Its web carries the battery tube.
  const bx=20.2,by=eye+18.4;
  const block=[[15.4,eye-13.4],[20.75,eye-5.6],[20.75,eye+11],[18,eye+18],[9.2,eye+21.3],[-7.2,eye+21.3],[-12.4,eye+15.4]];
  for(let j=0;j<12;j++){
    const a=PI*(.715-j*.0835);block.push([19.7*cos(a),eye+19.7*sin(a)]);
  }
  mill(block,'z',-95.7,-62.7,.4,base,.004);
  // Two halves of the clamp cinched around the waist.
  lathe([[-98.2,15.6,base],[-98.2,17.4,lip],[-98.7,17.85,0x313130],
    [-122.4,17.85,lip],[-122.9,17.4,carbon],[-122.9,15.6]],{n:48});
  for(const side of [-1,1]){
    // Three stacked slabs per side. The dark spine shows through the slits.
    // Everything stops at the outside of the waist, clear of the bore.
    box(deep,side*19,eye-2.2,-110.55,6.6,19.4,23.4);
    for(const [low,high,inner,tint] of [[2.2,8.2,15.7,0x343434],[-6.9,1.5,15.7,0x363635],[-12.7,-7.6,13.6,0x323231]])
      mill([[98.2,eye+low],[122.9,eye+low],[122.9,eye+high],[98.2,eye+high]],'x',side<0?-23.3:inner,side<0?-inner:23.3,.34,tint,.012);
    for(const z of [-103.6,-117.5]){
      if(side<0){
        cyl(deep,-19.8,eye+8.25,z,2.75,.4,'y',18);
        cyl(0x3a3a39,-19.8,eye+8.35,z,2.3,.5,'y',18);
        cyl(deep,-19.8,eye+8.52,z,1.25,.3,'y',6);
      }
      cyl(0x131415,side*20.45,eye-13.5,z,.66,1.4,'x',10);
    }
  }
  // Yoke under the clamp, flared out to meet the slabs.
  const yoke=[[-13.9,28],[13.9,28],[13.9,46.4],[20.9,54.2],[20.9,eye-12.5],[12.7,eye-12.5]];
  for(let j=1;j<8;j++){
    const a=-PI*(.248+j*.063);yoke.push([17.8*cos(a),eye+17.8*sin(a)]);
  }
  yoke.push([-12.7,eye-12.5],[-20.9,eye-12.5],[-20.9,54.2],[-13.9,46.4]);
  mill(yoke,'z',-122.8,-98.3,.5,0x313130,.006);
  // Cantilevered foot. One flat flank falls away behind the ring and more
  // steeply ahead of it, where the riser stands on its shoulder.
  mill([[59.4,20.8],[123.2,20.8],[123.2,31.2],[98.4,39.6],[94.6,39.6],[60.4,33.9],[59.4,32.9]],
    'x',-14.6,14.6,.5,0x333332,.007);
  // The far rail claw is drawn in by a knurled knob. The near side carries
  // only the flush head of its cross bolt.
  box(0x2a2b2d,-12.9,22.9,-91.4,5,5.8,62,.8,0,0,-.28);
  box(deep,-14.4,25.6,-91.4,.9,.5,61.4);
  cyl(0x161718,14.6,30.2,-91.4,5.3,.1,'x',36);
  cyl(0x323232,14.62,30.2,-91.4,5.02,.16,'x',36);
  for(const z of [-70.6,-117]){
    cyl(black,-14.8,27.9,z,3.2,1.1,'x',18);
    screw(-15.5,27.9,z,2.4,'x',-1);
  }
  lathe([[-14.4,6,deep],[-17.4,6,lip],[-17.4,7,lip,.02],[-17.9,7.5,0x353534,.02,.6],
    [-22.9,7.5,lip,.03,.6],[-23.5,6.8,0x2f2f2e],[-23.5,4.5,deep],[-22.5,4.3,0x262728],[-22.5,2.6,deep],
    [-22.9,2.4,lip],[-22.9,0]],{axis:'x',n:80,flutes:20,y:30.4,z:-93.75});
  // Battery tube on the right shoulder. A fluted, domed cap closes the eye
  // end. The rotary switch reaches out over the clamp and years of turning
  // have taken its ribs down to bare metal.
  lathe([[-52.6,0,deep],[-52.6,4.6,0x41413e,.015],[-52.95,6.6,0x353635],[-53.9,8.2,0x282929],[-55.4,9.15,0x3d3c39,.015],[-56.3,9.35,0x31312f,.01,.8],
    [-65,9.35,0x31312f,.01,.8],[-65.8,9.1,lip],[-66.1,8.5,deep],[-66.8,8.5,deep],[-67,8.85,lip],[-67.4,9.05,0x333333],
    [-100.2,9.05,lip],[-100.6,8.5,deep],[-101.6,8.5,deep]],{n:96,x:bx,y:by,flutes:16});
  lathe([[-101.2,7.6,deep],[-101.4,8.9,0x55534d],[-102.1,9.35,0x7a7468,.09,1.2],[-114.4,9.35,0x55534d,.05,1.2],
    [-114.8,8.6,deep],[-115.7,8.6,deep],[-115.8,8.9,0x55534d],[-116.4,9.35,0x767065,.09,1.15],[-120.8,9.35,0x4a4945,.04,1.15],
    [-121.7,8.5,0x2d2e30],[-122.1,7,0x2b2c2d],[-122.1,0]],{n:96,x:bx,y:by,flutes:16,soot:.95,land:1.15});
  // Finely knurled adjustment caps, each on a brass seat.
  for(const top of [true,false]){
    const o={axis:top?'y':'x',z:turret};
    lathe([[31.2,0,0x292a2b],[31.2,7,0x2b2c2d],[30.8,8.3,0x303131],[29.9,9.2,0x2b2c2d]],{...o,n:48});
    lathe([[30.1,9.05,0x2b2c2d],[29.7,9.6,0x272829,.012,.36],[23.9,9.6,0x272829,.01,.36],[23.4,9.1,deep]],{...o,n:176,flutes:44});
    lathe([[23.5,9.1,deep],[22.9,9.1,0xa58752],[22.9,10,0xb4935a],[22.5,10.35,0x967a48],[21.9,10.35,0x1c1c1c],
      [21.9,10.45,0x363636],[21.5,10.75,base],[16.5,10.8]],{...o,n:48});
  }
  // Moulded tether, drawn flat as [distance up from the windage stud, reach
  // forward] and draped over the battery tube to the elevation stud. One
  // broad arm carries on along the tube and folds down over the switch.
  {
    const path=new T.CatmullRomCurve3([[32.2,0],[32.35,7],[31.9,13],[30.55,18.7],[28.45,24.6],[24.6,27.75],[20.2,28.8],
      [14,30.1],[7,31.7],[3.4,32.15],[0,32.2]].map(([x,y])=>new V(x,eye+y,0)),false,'centripetal');
    const S=path.getLength(),fold=35.3,bend=2.5,along=new V();
    const drape=(s,t,h)=>{
      const u=clamp(s/S);path.getPointAt(u,pos);path.getTangentAt(u,along);normal.set(along.y,-along.x,0);
      const a=Math.min(Math.max(0,t-fold)/bend,PI/2),down=Math.max(0,t-fold-bend*PI/2);
      pos.addScaledVector(normal,h*cos(a)-bend*(1-cos(a))-down);
      pos.z=turret-(t<fold?t:fold+(bend+h)*sin(a));
      normal.multiplyScalar(cos(a));normal.z=-sin(a);
    };
    const trace=(points,n)=>new T.CatmullRomCurve3(points.map(([s,t])=>new V(s,t,0)),false,'centripetal').getSpacedPoints(n);
    const front=trace([[3,6],[8,4.9],[13.5,4.7],[18,5.5],[21.4,7.6],[23.7,11.2],[24.6,16],[24.9,24],[25,33],[25.8,37.6],[28,40.6],[31,41.4],
      [34,40.7],[36.2,37.8],[37.1,33],[37.5,24],[38.4,17],[40.6,11.6],[44,7.9],[48.5,6],[S-3,6]],64);
    const rear=trace([[3,-6],[8,-4.9],[13.5,-4.7],[20,-5.1],[27,-6],[33,-6.3],[39,-5.8],[46,-5],[S-3,-6]],30);
    for(let i=1;i<front.length;i++)front[i].x=Math.max(front[i].x,front[i-1].x+.002);
    const back=s=>{
      let k=1;while(k<rear.length-1&&rear[k].x<s)k++;
      const a=rear[k-1],b=rear[k];return mix(a.y,b.y,clamp((s-a.x)/(b.x-a.x)));
    };
    const m=batch(poly),lines=[-7,-2.4,2.4,6,10,16,24,31,35.3,36.4,37.6,39.2,42],w=lines.length;
    for(const h of [.5,-.5]){
      const first=m.p.length/3;
      color.setHex(h>0?0x343433:0x1b1b1b);
      for(const {x:s,y:t} of front){
        const low=back(s);
        for(const line of lines){
          const at=Math.min(t,Math.max(low,line));drape(s,at,h);
          m.p.push(pos.x,pos.y,pos.z);
          m.n.push(normal.x*2*h,normal.y*2*h,normal.z*2*h);
          m.c.push(color.r,color.g,color.b);m.u.push(at/46+.3,s/46);
        }
      }
      for(let i=1;i<front.length;i++)for(let j=1;j<w;j++){
        // Lines beyond the outline collapse onto it.
        if(lines[j-1]>=Math.max(front[i-1].y,front[i].y))break;
        const d=first+i*w+j,c=d-1,b=d-w,a=b-1;
        if(h>0)m.i.push(a,b,c,c,b,d);else m.i.push(a,c,b,c,d,b);
      }
    }
    // A rolled bead stiffens both edges.
    const bead=(line,n)=>cable(0x40403e,.88,line.map(({x,y})=>{drape(x,y,.12);return pos.toArray()}),poly,n);
    bead(front,96);bead(rear,38);
    // Each loop ends in a rounded boss around a bare metal stud.
    for(const top of [true,false]){
      const o={axis:top?'y':'x',n:36,z:turret};
      lathe([[34.1,0,0x7b7972],[33.95,1.3,0x7b7972],[33.5,2.3,0x6e6c66],[32.7,2.9,0x504f4b],[32.2,3,deep]],o);
      lathe([[32.3,2.9,deep],[32.3,3.5,0x262626],[32.9,4,0x2f2f2e],[33.2,4.9,0x343433],[33.2,6.4,0x343433],[32.8,7.6,0x2f2f2e],
        [32,8.15,0x282827],[31.3,8.2,deep],[31.2,6.5]],{...o,mat:poly,grain:.2});
    }
  }
  // Loose safety wire: twice around the riser, down the shoulder of the foot
  // and slack to the front.
  const wire=(c,r,o)=>cable(c,r,[[12,41+o,-123.6],[-12,41.2+o,-123.6],[-14.7,41.4+o,-121],[-14.7,41.4+o,-100],
    [-12,41.3+o,-97.6],[4,41+o,-97.5],[13,40.7+o,-97.6],[14.7,40.3+o,-100],
    [15.1,37.4+o*1.4,-107.5],[15.25,32.6+o*1.7,-120],[15.1,27.6+o*1.5,-132],[14.4,24.2+o,-144],[13.3,22,-157],[11.6,20.6,-168]],steel,50);
  wire(0x87857b,.45,0);wire(0x747268,.42,.95);
  const body=batch(steel);
  body.caster={vertices:body.p.length/3,count:body.i.length};
  // The slot in the battery cover opens into the dark recess below.
  // Both halves roll down into the slot, chipped along the tool edge.
  for(const phase of [-.64,PI-.64]){
    const half=[];
    for(let j=0;j<=14;j++){
      const a=phase+.15+(PI-.30)*j/14;
      half.push([bx+4.46*cos(a),by+4.46*sin(a)]);
    }
    mill(half,'z',-52.76,-51.84,.19,0x41413f,.056);
  }
  // Retainer just inside the rubber rim, clear of the optical path.
  lathe([[-43.6,17.1,deep],[-43.4,16.67,0x262729],[-42.75,16.69,0x2d302e,.005],[-42.9,16.97]],{n:64});
  // Small broken witness marks across each adjustment and its seat.
  for(const top of [true,false]){
    for(const [p,h,d,c] of [[26.5,4.9,9.49,0xa9894a],[21.25,1.7,10.6,0x94713f]]){
      box(c,top?-2:p,eye+(top?p:-2),turret+d-.18,top?1.18:h,top?h:1.18,.46,0,0,0,.055);
    }
  }
  box(0xaf935b,-22.2,35.9,-89.21,2.4,1,.98,0,.60);
  box(0xb9a273,-15.1,35.8,-89.13,1.35,1,.98,0,.60);
  finishPart(optic);
  return {eye,optic};
}
