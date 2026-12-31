// Jackal. The furniture, the sheet steel of the cover and the magazine
// all change section along their length. The rest uses the shared shop parts.
function jackal(){
  root.name='Jackal 7.62';
  sight.name='Tangent leaf';
  const oxide=0x353b40,blue=0x41484c,carbon=0x242728,grey=0x545857,
    bare=0x85857a,oil=0x17191a,soot=0x090b0c,russet=0x6a301f;
  const worn=sequence(7539);

  const skin=loft;

  // Laminated birch under thin red shellac. The plies are a millimetre and a
  // half apart and nearly straight. Pores follow them, dents cut across.
  function birch(){
    const pick=sequence(3181);
    const wood=tex(1024,1024,(ctx,w,h)=>{
      ctx.fillStyle='#70432a';ctx.fillRect(0,0,w,h);
      const drift=(x,y)=>y+2.6*sin(x*2*PI/w+y*.013)+1.1*sin(x*6*PI/w+y*.041)+.5*sin(x*16*PI/w+y*.11);
      const strand=(y,x,d,ink,width,alpha)=>{
        ctx.beginPath();ctx.moveTo(x,drift(x,y));
        const last=x+d;
        for(x+=12;x<last;x+=12)ctx.lineTo(x,drift(x,y));
        ctx.lineTo(last,drift(last,y));
        ctx.strokeStyle=ink;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.stroke();
      };
      for(let y=-12,k=0;y<h+12;k++){
        const d=4.4+pick()*2.6;
        strand(y,0,w,k%2?'#4a2512':'#8f5a36',d,.10+pick()*.26);
        strand(y+d*.5,0,w,'#1e0c05',.6+pick()*.5,.30+pick()*.25);
        y+=d;
      }
      for(let i=0;i<16000;i++){
        const d=3+pick()**3*46;
        strand(pick()*(h+16)-8,pick()*(w+d)-d,d,pick()<.72?'#230f06':'#b07c50',.3+pick()*.55,.07+pick()*.24);
      }
      // Hands and gun oil darken it in broad, soft patches.
      for(let i=0;i<26;i++){
        const x=pick()*w,y=pick()*h,r=40+pick()*110,g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,i%4?'#1d0c04':'#a8703f');g.addColorStop(1,'#1d0c0400');
        ctx.globalAlpha=i%4?.26:.12;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
      }
      // Shellac flakes off in small chips, with a dark lip below the bare wood.
      for(let i=0;i<34;i++){
        const x=pick()*w,y=pick()*h,r=1+pick()**2*6;
        for(let j=0;j<22;j++){
          const u=x+(pick()-.5)*3*r,v=y+(pick()-.5)*r;
          ctx.globalAlpha=.14+pick()*.34;
          ctx.fillStyle='#250f06';ctx.fillRect(u,v+1,1.9,1.1);
          ctx.fillStyle='#b98a5c';ctx.fillRect(u,v,2.1,.9);
        }
      }
      for(let i=0;i<60;i++){
        const x=pick()*w,y=pick()*h,dark=pick()<.55;
        ctx.strokeStyle=dark?'#1e0b04':'#d8aa79';ctx.globalAlpha=.16+pick()*.3;ctx.lineWidth=.4+pick()*.7;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+pick()*46-23,y+(pick()-.5)*34);ctx.stroke();
      }
    });
    return finish(wood,0x5a4a3c,38,.52,TIMBER,.05);
  }

  // Sections run from butt to nose, with the seam underneath. The ends
  // disappear into steel ferrules. A narrow pale line follows exposed edges.
  function timber(mat,profile,offset,scale){
    const signed=(v,f)=>Math.sign(v)*Math.pow(Math.abs(v),f);
    skin(profile.map(([z,w,b,t,curve,gain,flare=0])=>{
      const row=[];
      for(let i=0;i<=24;i++){
        const a=i*PI/12,x=signed(sin(a),curve),v=(1-signed(cos(a),curve))*.5;
        const y=mix(b,t,v),width=w*(1+flare*(.5-v));
        // Planing into the laminate exposes the next ply on the comb and
        // cheek. Keep the grain running through these changes of section.
        const cut=z>0?(y+.11*z+20)*sin(a)/156:(y-(b+t)*.5)*sin(a)/108;
        const grain=mix(i/24,(i<12?.25:.75)+cut,.7*x*x);
        const high=1+.08*sin(6*a+z*.042)+.09*v;
        const rub=(v>.93||v<.03||gain>1.24)&&worn()<.24;
        row.push([width*x,y,z,rub?0xf4e2ce:0xe6cdb6,gain*high*(rub?1.36:1),offset-z/360,grain*scale]);
      }
      return row;
    }),mat,true);
  }

  // A pressed dome with a thin ring of old finish around its foot.
  function rivet(s,u,y,r=3.7,x=16.3){
    const a=[[0,r*1.18,oil],[.36,r*1.15,carbon],[.6,r,grey],[1.31,r*.84,blue],[1.79,r*.49,blue],[1.94,0]];
    const p=a.map(([h,d,c])=>[s*(x+h),d,c]);
    if(s>0){
      p.reverse();
      for(let i=0;i<p.length-1;i++)p[i][2]=p[i+1][2];
    }
    turned(p,{axis:'x',z:-u,y,n:10});
  }

  function carrier(){
    // The handle and the face behind the port travel on the same slide.
    box(ink,10.4,.1,-132,11.3,17.9,81,2.4);
    slab([[91,-8],[165,-8],[172,-4],[172,5],[163,9],[97,9],[91,5]],4.85,grey,1.12,14.85);
    slab([[97,-4],[163,-4],[167,-2],[167,2],[158,6],[103,6]],1.27,blue,.41,17.22);
    box(bare,17.5,-4.71,-138,1.13,.97,48,.29);
    box(ink,17.9,3.3,-146,.42,1.1,25);
    cyl(carbon,17.96,1,-159,2.71,.55,'x',12);
    cyl(oil,18.3,1,-159,1.43,.42,'x',10);
    // A narrow root swells into a paddle, curling forward at the tip.
    // The outside of the bend is polished where it rubs against the glove.
    const handle=[[15,.4,-112,5.7,10.5,oxide],[19,.5,-112,5.27,9.51,blue],
      [22,.64,-112,4.32,7.5,blue],[27,1,-112.43,3.61,6.27,oxide],
      [32,1.63,-113,3.55,5.7,oxide],[37,2.53,-113.85,4.06,5.93,oxide],
      [41,3.37,-115.19,4.87,6.8,blue],[43.56,3.95,-116.39,5.3,7.58,grey],
      [45.24,4.16,-117.75,5.53,7.47,blue],[46.52,4.56,-119.3,5.1,6.61,blue],
      [47.8,4.87,-120.5,4.46,5.58,grey],[48.66,5,-120.76,3.33,4.1,oxide],
      [48.72,5,-120.76,.13,.13,oxide]];
    skin(handle.map(([x,y,z,h,d,c])=>Array.from({length:17},(_,i)=>{
      const a=i*PI/8,rim=(i===2||i===14)&&x>32;
      return [x,y+h*sin(a),z+d*cos(a),rim?bare:c,.78+.34*worn(),x/131,i/16];
    })),steel,true);
    cyl(blue,48.7,5,-120.76,2.5,.62,'x',12);
    for(let i=-1;i<=1;i++)box(ink,49,5+i*1.25,-120.76,.33,.49,3.46,.12,.14);
    finishPart(bolt);
  }

  function curvedMagazine(){
    // A straight feed end blends tangentially into the rolled body. Sweep
    // the reinforcing ribs on concentric arcs so they meet the foot square.
    const radius=242,neck=29,length=161;
    function bend(t,z){
      const angle=Math.max(0,t-neck)/radius;
      return [-Math.min(t,neck)-(radius+z)*sin(angle),(radius+z)*cos(angle)-radius];
    }
    const lines=[[12,-29,carbon],[12.5,-27,grey],[12.4,-25,oxide]];
    for(let k=-2;k<=2;k++){
      const d=10.2*k;
      lines.push([12,d-4.25,ink],[12.14,d-3.43,oxide],[13.77,d-2,grey],[14,d,blue],
        [13.83,d+1.96,blue],[12.25,d+3.49,oxide],[12,d+4.17,ink]);
    }
    lines.push([12.42,26,blue],[12.43,29,grey]);
    const stations=[[-22,0],[-2,0],[9,0],[11,.21],[13,.91],[15,1]];
    for(let i=0;i<10;i++)stations.push([24+14*i,1]);
    stations.push([154,.96],[156,.34],[157,0],[161,0]);
    const section=[...lines,[11.82,30,blue],[10,31,grey],[8.8,31.6,oxide],
      [2,31.6,ink],[1.55,34,grey],[0,34,blue],[-1.55,34,blue],[-2,31.6,ink],
      [-8.8,31.6,oxide],[-10,31,grey],[-11.82,30,blue],
      ...lines.slice().reverse().map(([x,z,c])=>[-x,z,c]),[-11.9,-30,blue],[-10,-31.8,grey],
      [-8,-32.5,oxide],[8,-32.5,oxide],[10,-31.8,grey],[11.9,-30,blue],[12,-29,carbon]];
    skin(stations.map(([t,k])=>section.map(([x,d,c])=>{
      const [y,z]=bend(t,d);
      const h=Math.abs(x)>12&&Math.abs(d)<30?Math.sign(x)*mix(12,Math.abs(x),k):x;
      return [h,y,z,k?c:carbon,.68+.33*worn(),(d+x*.7)/131,t/131];
    })),steel,true,true);
    // Two horizontal stampings, front hook and rear locking lug.
    for(const s of sides){
      for(const t of [1,6])box(blue,12.4*s,-t,0,2.33,3.3,57,1.06);
      box(oxide,s*10.7,24,1,3.4,9,62,.94);
      box(grey,s*9.22,29,16,4.3,3.5,29,1.23);
    }
    box(ink,0,21.45,0,21,2.6,62,1.13);
    box(blue,0,19,-33,11,7,7,1.38);
    box(park,0,8.6,33,12.2,6,7,1.22,.23);
    const angle=(length-neck)/radius;
    const [Y,Z]=bend(length,0);
    for(const [dx,dy,dz,w,h,d,c,b] of [[0,1,0,29.5,7.24,70,oxide,1.85],
      [0,-2.7,.8,30,1.47,71,grey,.69],[0,-4.25,.8,28,2.26,69,carbon,.81],
      [0,-5.22,.8,18.2,1.37,48,blue,.57],[0,-5.97,16,5.6,.88,7,ink,.41]])
      box(c,dx,Y+dy*cos(angle)-dz*sin(angle),Z+dz*cos(angle)+dy*sin(angle),w,h,d,b,angle);
    finishPart(mag);
    // Brass at the rims, dark lacquer on the body and copper tips.
    for(const s of sides)turned([[30,0,0x897351],[30,2.35,0x9a7b47],[30,4.8,0xe3ae64],
      [29.61,5.47,0xa57736],[28.83,5.47,0x604624],[28.28,4.7,0x896637],
      [27.17,4.7,0xaf905c],[26.47,5.5,0x867349],[-6,5.17,0xb79554],
      [-9.5,3.94,0x85724b],[-13,3.94,0xb86d43],[-21,3.42,0xb7683d],[-28,1.12,0xae603a],[-29,0]],
      {n:12,x:s*5.18,y:s>0?29:23.1});
    finishPart(cartridge);cartridge.visible=false;
    const center=new V(0,-67,-14);
    ejected.prepare(mag,center,.104,.015);
    return center;
  }

  // Sporadic chips around a stamped lip. These share a draw with the
  // engraving. Long thin scratches turn silver only on the exposed edges.
  function chips(x,y,z,w,h,axis='x'){
    stamps.push({x,y,z,w,h,axis,rot:0,paint(ctx){
      ctx.beginPath();ctx.rect(0,0,376,88);ctx.clip();
      for(let i=0;i<37;i++){
        const u=worn()*376,v=worn()<.5?6:82;
        ctx.globalAlpha=.19+worn()*.44;
        ctx.fillStyle=worn()<.27?'#251d17':'#b4b1a4';
        for(let j=0;j<5;j++)ctx.fillRect(u+12*worn(),v-5+worn()*9,.5+8*worn(),1+2*worn());
        ctx.lineWidth=.54+worn()*.89;
        ctx.strokeStyle=worn()<.5?'#bdb9a9':'#302c25';
        ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+worn()*39-22,v+(44-v)*worn()**2);ctx.stroke();
      }
    }});
  }

  function housing(){
    // Leave a real opening underneath the stamped flanks of the receiver.
    slab([[-32,-43],[3,-50],[22,-53],[96,-53],[99,-37],[99,-19],[166,-19],[166,-48],
      [186,-46],[201,-32],[201,-8],[-32,-8]],28.3,carbon,.94);
    const cheek=[[-32,-43],[4,-50],[20,-51],[95,-51],[101,-54],[154,-55],[170,-51],
      [187,-46],[201,-34],[201,-8],[-32,-8]];
    for(const s of sides){
      slab(cheek,3.65,oxide,.87,s*14.75);
      box(ink,15.7*s,-8.2,-84,4.7,3.61,233,.52);
      box(blue,16.7*s,-10.64,-83,2.68,2.37,232,.65);
      box(blue,s*15.3,-51.4,-131,3.52,4.78,68,1.02,-.012);
      // Shallow, drawn recess above the magazine.
      const dimple=[[108,-39],[115,-44],[146,-44],[154,-41],[157,-36],
        [154,-31],[147,-28],[117,-28],[110,-31],[107,-35]];
      slab(dimple,1.43,grey,.5,16.42*s);
      slab(dimple.map(([u,v])=>[132+(u-132)*.923,-36+(v+36)*.86]),1.27,carbon,.41,16.84*s);
      for(const [u,y,r] of [[-20,-18,3.6],[-17,-36,3.6],[22,-19,4.2],[63,-31,3.9],
        [93,-23,3.3],[155,-18,3.6],[182,-17,3.8],[176,-35,4.3]])
        rivet(s,u,y,r);
      cyl(oil,s*18.16,-31,-63,2.52,.67,'x',12);
      cyl(grey,s*18.6,-31,-63,1.67,.66,'x',10);
      // The stepped web carries the guard and exposes a pivot underneath it.
      slab([[82,-52],[96,-51],[98,-57],[96,-74],[88,-76],[81,-71]],3.2,oxide,.66,8.4*s);
      rivet(s,89,-66,3,9.73);
      box(park,s*12.6,-38,-96,2,31,3.3,.63);
    }
    box(ink,0,-19,-133,28,4,73,.89);
    box(blue,0,-79,-91,14,20,5,1.44,-.27);
    box(grey,0,-87,-94,14.6,4.5,8,.88,.17);
    // Long safety sweep and rolled finger ledge on the far side. The short
    // thumb selector on the near side shares the trigger hand's animation.
    slab([[-10,-23],[-7,-13],[0,-11],[30,-14],[46,-20],[98,-31],[109,-31],
      [116,-35],[116,-45],[100,-44],[42,-29],[18,-25]],2.87,blue,.75,20.37);
    slab([[19,-21],[44,-21],[102,-35],[103,-39],[43,-25]],1.63,oxide,.52,21.88);
    rivet(1,-2,-18,6.2,21.53);
    cyl(ink,23.51,-18,2,2.7,.54,'x',12);
    box(oxide,24,-41,-110,8.3,5,16,1.1,-.14,0,-.1);
    for(let j=0;j<5;j++)box(grey,27.83,-40.2-.34*j,-105-2.6*j,1.4,4,1.23,.47,-.11);
    box(oxide,-16.6,-29,-81,4.3,21.8,9,1.03,-.24);
    box(blue,-19,-21,-84,4.4,12.8,14.2,1.27);
    for(let j=0;j<6;j++)box(grey,-21.4,-25.62+j*1.77,-84,1.09,.85,10,.26);
    print(-16.73,-42.5,-50,22,4.1,['A     1'],'#e1d6b5');
    print(-17.62,-36.1,-132,31.29,5.9,['J A C K A L'],'#aca693');
    print(-16.74,-37,-10,19.4,5.7,['41-83'],'#aba895');
    print(-16.73,-19.6,-122,39,5.2,['7.62 × 39'],'#b6b09c');
    print(16.74,-22,-135,20,4.8,['АВ'],'#afa990');
    print(16.74,-49,-135,20,4.8,['ОД'],'#afa990');
    // The dark slot above the safety remains open on a recoiling carrier.
    box(soot,2,.94,-93,2.3,20.72,156,.82);
    box(oil,9.7,2.9,-69,7.74,13.6,112,2.17);
    box(oxide,13.56,3.01,-69,.84,1.79,101,.38);
    box(park,13.2,-3.76,-64,1.11,1.23,89,.33);
    for(let i=0;i<4;i++)box(ink,14.1,2.6,-32-i*7.34,1.2,6,1.55,.54,-.43);

    box(oil,5.42,-6.13,-92,18.2,2.15,153,.43);
    box(blue,13.95,-6.13,-92,3.3,1.45,153,.48);
    slab([[-32,-8],[15,-8],[24,-3],[28,10],[-32,10]],32,carbon,.87);
    slab([[168,-9],[200,-9],[201,9],[184,18],[168,14]],33,oxide,.83);
    // Both lips are rolled outwards over the channel.
    box(oxide,-16.33,-2.85,-85,4.18,10.21,224,.88);
    box(blue,-18.19,-6.17,-76,2.2,3,215,.93);
    box(blue,13.76,9.09,-89,3.1,2.23,158,.76);
    chips(-18.55,-2.55,-78,189,7.24);
    chips(-16.74,-29.51,4,49,32);
    chips(16.74,-26.65,-41,114,33.4);
    chips(-16.74,-32.42,-144,81,35);
  }

  function dustCover(){
    // Model the pressing itself. Bright crests have narrow shaded valleys
    // either side. The pressing flattens as it runs down to the open port.
    const bands=[[-32,.4,1],[-30,1.09,1.14],[-28,.14,.8],[-26,0,1],[-18,0,1]];
    for(const u of [-9,28,65,102,139]){
      for(const [d,h,k] of [[-6,0,1],[-4.8,-.25,.72],[-3.9,.07,1],[-2.36,1.76,1.12],
        [-1.1,2.12,1.2],[1.1,2.12,1.19],[2.8,1.41,1],[4,.01,.83],[5,0,.8],[7,0,1]])
        bands.push([u+d,h,k]);
    }
    bands.push([161,0,1],[166,.24,.7],[168,1.26,1.28],[171,.1,1],[176,0,.9],[179,0,.79]);
    const rows=bands.map(([u,rub,shade])=>{
      const row=[],lift=ease(-32,-4,u),port=ease(9,24,u)*(1-ease(161,172,u));
      for(let i=0;i<=24;i++){
        const a=i*PI/24+.352*port*(1-i/24),top=sin(a),side=cos(a);
        const bead=rub*(.1+.9*ease(.02,.43,top));
        const w=17.78+.6*lift;
        const x=(w+bead)*side;
        const y=1+(16.5+lift*6.2+bead)*top;
        const color=rub>1.8?(worn()<.12?bare:grey):rub>1.3?blue:oxide;
        row.push([x,y,-u,color,shade*(.89+.21*worn()),u/131,a*.23]);
      }
      return row;
    });
    skin(rows);
    for(const i of [0,24]){
      const lip=rows.map(row=>{
        const [x,y,z]=row[i],s=Math.sign(x);
        return [[x,y+.21,z,blue,1,z/131,.04],[x+.15*s,y-1.34,z,grey,1,z/131,.03],
          [x-1.16*s,y-1.95,z,carbon,.68,z/131,.02],[x-2.61*s,y-1.6,z,oil,.64,z/131,.01]];
      });
      skin(lip,steel,false,i===0);
    }
    // Recoil spring button framed by a stepped, rolled rear shield.
    const cap=[[-17.8,-9],[-18,.2],[-16.9,6.4],[-13,12],[-8.3,15.6],[-3,17.24],[3,17.24],
      [8.3,15.6],[13,12],[16.9,6.4],[18,.2],[17.8,-9]];
    cross(cap,31.7,4.32,blue,.79);
    cross(cap.map(([x,y])=>[x*.927,y*.901]),33.74,2.08,oxide,.53);
    box(ink,0,6.82,34.64,16.4,11.2,3,1.45);
    box(blue,0,7.18,36.23,12.8,8.46,4.3,1.35);
    for(let i=0;i<4;i++)box(i===3?grey:oxide,0,4.48+i*1.72,38.34,10.9,1.04,1.48,.44);
    box(ink,0,-4.21,35.06,22,3.26,1.23,.39);
    print(0,-4.21,35.84,18,2.79,['J K    4 1 8 3'],'#c6bda4',null,0,'z');
    for(const s of sides){
      box(park,13.7*s,-2.48,34.63,3,8.42,2.4,1.02);
      cyl(ink,14.4*s,-5.9,35.64,1.41,.66,'z',10);
    }
  }

  function furniture(){
    const wood=birch();
    // A slim neck swells into the comb and deep toe of a laminated stock.
    timber(wood,[[300,19,-101,-3,.48,.6],[294,19.32,-101,-2,.49,.97],
      [279,19.96,-97,1,.55,1.12],[240,20.53,-82,4,.66,1.02],[185,20.94,-64,6,.71,1.04],
      [133,20.29,-50,7,.72,.91],[119,19.96,-48,6,.71,1.23],[109,19.7,-45,2,.8,1.13],
      [101,19.44,-43,-6,.82,.87],[94,19.24,-42,-10,.86,.9],[78,18.76,-41,-12,.84,1.06],
      [61,17.85,-42,-11,.66,1.1],[43,16.74,-44,-9,.43,1.34],[37,16.36,-44,-9,.41,.94],
      [33,16.28,-44,-9,.42,.43]],.907,1);
    box(ink,0,-26.1,33.69,33.6,36.8,5.8,2.11);
    box(park,0,-26.1,36.27,33.5,36.34,1.94,.73);
    slab([[-92,-13],[-86,-9],[-39,-7],[-32,-8],[-32,-13]],14,oxide,.87);
    for(const z of [49,78]){
      const y=-8.1-(z-49)*.05;
      cyl(carbon,0,y,z,4.21,1.33,'y',16);
      cyl(grey,0,y+.68,z,3.6,1.01,'y',16);
      box(ink,0,y+1.25,z,1.13,.32,6.1,.1,0,z*.3);
    }
    const pad=[[-19,-92],[-19,-16],[-16,-7],[-9,-2],[9,-2],[16,-7],[19,-16],
      [19,-92],[12,-102],[-12,-102]];
    cross(pad,301,9.3,carbon,1.6);
    cross(pad.map(([x,y])=>[x*1.04,y]),298,2.46,oxide,.64);
    for(const y of [-16,-89])screw(0,y,306,3.98,'z');
    cyl(ink,0,-60,305.5,10.1,1.74,'z',16);
    cyl(oxide,0,-60,306.4,8.7,1.28,'z',16);
    // Loops and swivels sit proud of the wood on the sling side.
    slab([[-261,-52],[-259,-56],[-231,-47],[-231,-37],[-260,-45]],4.6,carbon,.96,-20.1);
    cable(park,2.2,[[-21,-48,257],[-25,-48,257],[-31,-41,253],[-31,-34,236],[-25,-41,233],[-21,-42,234]],steel,14);
    for(const z of [234,257])rivet(-1,-z,-42-(z-234)*.32,2.5,21.1);
    // A separate bakelite grip retains the fitted knuckle and guard.
    const swell=[[-46,-18,15,18],[-51,-17,16.4,19],[-55,-17,16.7,18],[-58,-18,15.9,17],
      [-68,-19,15.8,16.5],[-77,-17,16.3,16.8],[-86,-13,17.9,18],[-99,-6,18,19],
      [-113,2,17.8,20],[-131,13,17.1,21],[-142,20,17,21],[-144,21,17.66,22],
      [-147,22,18.37,22.44],[-150,22.5,17.44,22.6],[-150,22.5,13,19],[-150,22.5,.3,.3]];
    const round=x=>Math.sign(x)*Math.pow(Math.abs(x),.68);
    skin(swell.map(([y,z,w,d],k)=>Array.from({length:21},(_,i)=>{
      const a=i*PI/10;
      const tint=k<3||k>12?carbon:k===12?0x783d29:russet;
      return [w*round(cos(a)),y+6*sin(a),z+d*round(sin(a)),tint,.78+.29*worn(),i/20,-y/131];
    })),poly,true,true);
    mould(ink,0,-150,22,20,3,28,1.16,-.27);
    add(cylinder(3.74,2.1,12,3.74),park,0,-151.64,22,-.27);
    slab([[27,-73],[49,-82],[79,-81],[86,-77],[90,-68],[90,-51],[95,-51],[95,-72],
      [89,-82],[81,-86],[48,-87],[25,-79]],13.7,oxide,.82);
    for(const s of sides){
      slab([[-27,-132],[-23,-138],[-14,-138],[15,-92],[14,-86],[4,-84],[-2,-88]],
        3.2,0x51281c,.96,16.56*s,poly,0);
      for(let i=0;i<12;i++)mould(0x793b25,s*18.04,-91.7-3.67*i,-6.62+2.22*i,
        1.38,1.73,13.87,.38,-.55);
    }
    // Flared lower guard and separate shorter gas-tube cover. The upper
    // lip pulls away at the vents, revealing the blackened tube between.
    timber(wood,[[-198,18.44,-23,7,.55,.64],[-203,19.32,-23,9,.59,1.38],
      [-211,20.91,-26,9,.6,1.06],[-228,21.91,-26.62,8,.62,1.13],
      [-246,24.17,-27.39,7,.57,1.17],[-263,26.62,-29.12,6,.63,1.24],
      [-277,26.48,-29.34,7,.64,1.19],[-295,25.43,-25.63,7,.62,1.18],
      [-313,24.12,-24.76,7,.59,1.15],[-335,23.56,-27.2,7,.62,1.26],
      [-350,22.91,-28.46,7,.58,1.4],[-356,20.78,-25.9,8,.56,1.32],
      [-370,19.4,-22.8,9,.58,1.17],[-375,18.9,-22,9,.59,.6]],-.48,.8);
    timber(wood,[[-237,16.11,9,30,.77,.68],[-243,16.48,8,31,.71,1.41],
      [-252,16.86,8,31,.63,1.21],[-263,17.14,11,30,.68,1.36],
      [-278,16.52,11,30,.69,1.32],[-286,16.44,8,30,.63,1.3],
      [-294,16.28,8,30,.67,1.3],[-302,16.3,11,30,.66,1.4],
      [-315,15.97,11,30,.71,1.31],[-327,16.82,8,31,.57,1.17],
      [-339,16.67,8,31,.65,1.27],[-358,16.03,8,31,.68,1.4],
      [-362,15.85,8,30,.73,.63]],-.13,.72);
    cyl(oil,0,13.7,-303,12.5,156,'z',16);
    const band=[[-19,10],[-20,-10],[-16,-20],[-10,-24],[10,-24],[16,-20],[20,-10],[19,10]];
    cross(band,-200,10.1,oxide,1.36);cross(band,-375,10.2,oxide,1.33);
    for(const u of [237,362]){
      cross([[-17,7],[-17,23],[-13,29],[-6,32],[6,32],[13,29],[17,23],[17,7]],-u,10,oxide,.97);
      box(blue,0,31,-u,15,2.4,3.33,.68);
    }
    for(const s of sides){
      rivet(s,201,-8,3.01,19.39);rivet(s,376,-6,3.1,19.31);
      box(ink,s*16.98,7.54,-244,2.74,1.64,16,.53);
    }
    box(ink,-21,-6,-376,6.4,18,12,1.25);
    cable(blue,1.86,[[-22,1,-376],[-31,3,-376],[-35,-1,-376],[-35,-18,-376],[-29,-22,-376],[-18,-18,-376]],steel,16);
  }

  function nose(){
    turned([[-375,10,carbon],[-398,10,oxide],[-400,9.3,ink],[-431,9.26,grey],
      [-432,8.23,oxide],[-526,8.23,grey],[-527,8.8,carbon],[-561,8.8,grey],
      [-562,7.2,oxide],[-578,7.2,grey],[-578,3.89,soot],[-558,3.89,soot],[-558,0]],{n:22});
    // Small bridge, raised ladder sight with a sliding leaf and split notch.
    slab([[175,12],[179,3],[216,3],[233,10],[234,26],[220,32],[195,30],[181,26]],28,blue,1.1);
    for(const s of sides){
      slab([[177,6],[192,-1],[221,4],[233,11],[226,20],[208,19],[192,15],[175,16]],5.74,oxide,1.04,14.12*s);
      slab([[188,25],[206,18],[228,21],[231,26],[225,31],[210,32],[201,30],[194,30]],5.26,oxide,.66,11.18*s);
      rivet(s,220,23,3.9,13.39);
      socket(17.09*s,8,-197,3.65);
    }
    cyl(ink,0,27.6,-220,3.1,32,'x',12);
    box(ink,0,30.54,-192,16.5,4.1,63,.73,-.086);
    box(blue,0,32,-190,13.2,3.13,64,.54,-.078);
    box(oxide,0,34,-182,21,6,13,1.33,-.078);
    for(let i=0;i<5;i++)box(grey,-11,34,-177.6-i*2.25,3.36,4.62,1.31,.32,-.078);
    for(let j=0;j<7;j++)box(grey,0,33.27-j*.24,-195-j*3.08,j%2?4.22:9.64,.42,.93,.18,-.078);
    // The gas elbow slopes down into a short collar. Leave daylight between
    // the tube, the barrel and the cleaning rod under the front block.
    turned([[-361,11.73,oxide],[-366,12.48,grey],[-370,12.48,oxide],[-372,10.74,carbon],
      [-404,10.74,oxide,.017,1.92],[-405,11.68,blue],[-413,11.68,oxide],[-416,9,carbon],[-417,0]],
      {y:20.42,n:32,flutes:8});
    cyl(oxide,0,0,-424,12,29,'z',18);
    slab([[395,16],[399,23],[409,27],[415,23],[433,6],[434,-6],[419,-9],[411,5]],17.6,blue,1.3);
    for(const s of sides){
      slab([[402,15],[414,17],[424,6],[414,4]],2.57,oxide,.74,9.1*s);
      for(const u of [415,430])rivet(s,u,-4,2.6,10.98);
    }
    box(park,0,-13.17,-422,13,8.5,27,.94);
    box(ink,0,-16.4,-426,17,2.8,14,.64);
    cyl(blue,0,-17.72,-461,2.23,175,'z',10);
    cyl(grey,0,-17.72,-553,3.38,17,'z',12);
    for(const z of [-552,-556,-560])cyl(carbon,0,-17.72,z,3.51,1.26,'z',12);
    // Split crown. The open middle of the front tower is visible against
    // the sky from the side. Roll the protective ears away from the post.
    turned([[-525,8.4,ink],[-526.5,11,blue],[-555,11.32,oxide],[-556.4,10,carbon],
      [-561.65,10,grey],[-562.72,8.6,ink],[-562.72,7.2]],{n:20});
    slab([[526,3],[526,9],[535,26],[539,27],[541,24],[535,9],[548,9],
      [547,26],[551,30],[556,28],[556,3]],10.5,oxide,.85);
    slab([[526,4],[526,9],[537,12],[556,12],[556,4]],14.4,blue,1.06);
    slab([[534,24],[535,28],[540,31],[556,31],[556,25]],14,oxide,.86);
    box(blue,0,-10,-539,11.4,16,20,1.78);
    cyl(park,0,-16,-539,5.25,17,'z',12);
    cyl(blue,0,27,-546,5.2,17.68,'x',16);
    for(const s of sides){
      cyl(ink,9.01*s,27,-546,3.28,1.4,'x',12);
      rivet(s,531,-4,2.57,9.94);
      rivet(s,550,-4,2.57,9.94);
      cross([[3.6,29],[6.8,28],[10.64,34.4],[11,39.75],[9.73,44.2],[5.92,45.94],[4.66,44.76],
        [7.65,42.55],[8.37,38.31],[7.71,34.86]].map(([x,y])=>[1.2*x*s,28.6+1.36*(y-29)]),-546,13.81,blue,.52);
    }
    cyl(carbon,0,34.4,-546,3.5,8.6,'y',14);
    cyl(oxide,0,42.4,-546,1.62,8.4,'y',12,2);
    cyl(ink,0,46.6,-546,1.63,.8,'y',12);
    // Slant-cut cap with an actual bore and a worn crescent at its mouth.
    const rings=[[-562,7,ink],[-562,10,grey],[-563,10.76,carbon],[-568,10.76,grey],
      [-569,10.76,oxide],[-578,10.76,blue],[-588,10.76,oxide,1],[-589,9.81,bare,1],
      [-589,7.13,grey,1],[-588.1,6.71,oil,1],[-576,6.71,soot],[-576,4.1,soot]];
    skin(rings.map(([z,r,c,tilt=0])=>Array.from({length:25},(_,i)=>{
      const a=i*PI/12,x=r*cos(a),y=r*sin(a),d=z+tilt*(y*.68-x*.17);
      return [x,y,d,c,.87+.31*worn(),i/24,d/131];
    })),steel,true);
    cyl(ink,0,0,-566,10.85,1.46,'z',24);
    // Field lamp on a small barrel clamp, clear of the wooden front cap.
    cyl(ink,0,0,-391,12.7,12,'z',18);
    box(oxide,18,3.3,-391,21,13.11,12,1.68,0,0,.29);
    lightPod(33,6,-398);
    cable(ink,1.53,[[33,6,-358],[31,16,-351],[25,20,-349],[18,25,-348],[12,30,-346],[8,31,-343]],poly,12);
    mould(carbon,1,31.68,-335,16.6,3.4,35,1.47);
    for(let i=0;i<5;i++)mould(park,1,33.31,-328-2.74*i,13,1.47,1.32,.48);
  }

  // The tangent leaf and the front post are the only sights on it. The top
  // of the leaf, the tip of the post and the eye share one line.
  function irons(){
    const line=47;
    cross([[-7.4,33],[-7.4,line-1.7],[-6,line],[-2.5,line],[-2.5,43.1],[-1.6,41.9],[1.6,41.9],
      [2.5,43.1],[2.5,line],[6,line],[7.4,line-1.7],[7.4,33]],-159,3.4,oxide,.42);
    cross([[-9.6,32.4],[-9.6,37.4],[-8.4,38.8],[8.4,38.8],[9.6,37.4],[9.6,32.4]],-161,5.4,blue,.6);
    for(const s of sides){
      box(0xc9c6b4,s*4.3,line-1.8,-157.2,1.15,1.15,.44,.2);
      cyl(ink,s*10.4,35.6,-162,3.2,3.2,'x',18);
      cyl(grey,s*12.2,35.6,-162,2.1,.7,'x',12);
      for(let j=0;j<3;j++)box(oxide,s*4.4,line-.3,-161.2-j*1.12,3.2,.52,.5,.12);
    }
    // A dab of white on the back of the post finds the notch in poor light.
    box(0xd8d6c6,0,line-2.2,-544.2,1.9,2.4,.42,.2);
    finishPart(sight);
    const lens=pane(new T.PlaneGeometry(.02,.02),line,-159);
    lens.visible=false;
    return lens;
  }

  controls();
  const magCenter=curvedMagazine();
  carrier();
  housing();dustCover();furniture();nose();
  finishPart(root);
  const glass=irons();
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,well:mag.position.clone(),
    port:new V(18.6,1,-137),muzzle:new V(0,0,-597)};
}
