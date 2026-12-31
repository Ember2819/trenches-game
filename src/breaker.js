// Breaker 12. The trigger and magazine are on the rifle rig. The much
// wider breech has an open port on the right and a shell keeper on the left.
function breaker(){
  root.name='Breaker 12';
  sight.name='Visor reflex';
  const phosphate=0x404647,iron=0x303436,graphite=0x272a2b,flat=0x141719,
    steelGrey=0x525655,raw=0x84847b,moss=0x68705c,sage=0x82866e,
    fern=0x4f5749,shadow=0x373d36,sole=0x262a28,oxide=0xc25432,
    chalk='#d7d4c1',faded='#b6b5a4';
  const billet=(p,w,c,b,x=0)=>slab(p,w,c,b,x,poly,.006);

  // Single-column box with a stepped spine and rubber bumper. Its pressed
  // ribs stop below the mouth of the well so the box can come straight out.
  function boxMagazine(){
    const wall=0x363b3b;
    slab([[-35.5,18],[-35.5,-44],[-33,-104],[-31,-149],[41,-149],
      [37.44,-82],[35.5,-35],[35.5,18]],26,wall,2.1);
    for(const s of sides){
      slab([[-35,13],[-35,21],[-32,24],[-5,24],[6,29],[31,29],[35,26],[35,14]],
        2.8,iron,.66,s*11.85);
      // Feed lips and the flared rim guide behind the brass.
      slab([[3,28],[9,31],[29.5,31],[31,30],[31,28]],4.2,steelGrey,.58,s*10.9);
      box(steelGrey,s*11.57,24,31.75,2.62,11,5.5,.78);
      for(let j=-1;j<=1;j++){
        const u=15*j;
        slab([[u+1,-134],[u+8,-134],[u+10,-131],[u+6,-44],[u+3,-40],[u-3,-40],
          [u-6,-43],[u-2,-130]],1.32,ink,.47,s*13.15);
        slab([[u+1,-132],[u+7,-132],[u+9,-129],[u+5,-45],[u+2,-42],[u-2,-42],
          [u-5,-45],[u-1,-129]],2.23,phosphate,.93,s*13.67);
      }
      for(const t of sides)box(steelGrey,s*13.2,-88.8,t*27.1-2.36,1.91,101,3.1,.74,.045);
      // Folded lips, wear on the two guide rails, latch notch and seam.
      slab([[-33,-31],[33,-31],[33,-27],[-33,-27]],1.2,steelGrey,.32,13.16*s);
      box(ink,13.1*s,-9,-18,1.2,8.32,13.42,.56);
      box(steelGrey,13.65*s,-13.31,-18,.58,1.43,13.36,.39);
      for(const t of sides)box(iron,13.08*s,-2,t*28.64,1.21,47,3.82,.56);
      for(let j=0;j<4;j++){
        const at=-53-j*22;
        cyl(dark,13.08*s,at,23.26+(at+37)*.043,2,.39,'x',10);
      }
    }
    box(dark,0,19,0,21.1,3,67,1.22);
    slab([[-36,18],[-35,-40],[-31,-139],[-28,-139],[-32,19]],10.8,iron,.69);
    box(steelGrey,0,-20,35.9,10.72,8.7,1.78,.63);
    box(ink,0,-88,34.38,10,94,1.64,.72,.046);
    mould(sole,0,-146.5,-5,32,11.8,78,3);
    mould(shadow,0,-142.5,-5,33,4.5,79,1.35);
    mould(fern,0,-152,-5,28,4,71,1.66);
    mould(oxide,0,-138.44,-4.6,30.4,3.84,75.5,.73);
    for(const t of sides)for(let j=0;j<6;j++)
      mould(ink,16*t,-147.27,19.33-j*9.55,1.66,4.66,4.41,.66,-.27);
    cyl(ink,0,-154,-3,4,1,'y',14);
    finishPart(mag);
    // The follower is part of the box. Only the round disappears on empty.
    shell(0,30.44,-.26);
    finishPart(cartridge);cartridge.visible=false;
    const center=new V(0,-56.8,-2.44);
    ejected.prepare(mag,center,.098,.0165);
    return center;
  }

  // This entire batch reciprocates. The extractor sits under the fixed
  // upper lip, so it can clear the front edge when the action locks open.
  function carrier(){
    box(flat,14.3,.7,-133,6,21.5,96,1.2);
    box(steelGrey,17.6,1,-134,3.8,20.2,94,1.3);
    box(0x686a65,19.05,1,-143,1.4,15,70,.65);
    box(raw,19.77,-6.1,-145,.37,1.19,64,.18);
    for(let i=0;i<6;i++)box(ink,19.77,1,-109-i*3.4,.83,11.6,1.44,.26,.31);
    box(iron,19.56,4.6,-167,1.32,6.6,19,.77);
    cyl(ink,20.23,4.8,-161,2,.64,'x',12);
    // Stubby operating handle rides in the slot behind the port.
    turned([[46,0,iron],[46,4,steelGrey],[45.5,6.6,phosphate,.02],[44.2,7,phosphate,.018,.83],
      [31.3,6.3,iron,.01,.83],[30,5.54,graphite],[29,4.28,steelGrey],[20,4.28,phosphate],[18,5.4]],
      {x:0,y:.36,z:-135,axis:'x',flutes:9,n:36});
    cyl(dark,46.16,.36,-135,2.7,.53,'x',6);
    finishPart(bolt);
  }

  function lower(){
    // Standard wrist angle. The heel is broad and swept back, the rubber
    // insert follows the fingers without changing the fitted contact points.
    skin([[-35,12,18,-22,shadow],[-44,13.6,17,-18,shadow],[-52,15.9,19,-17,moss],[-59,15.7,17,-18,fern],
      [-68,15.8,16.5,-19,moss],[-77,16.3,16.8,-17,fern],[-86,17.9,18,-13,fern],
      [-99,18,19,-6,fern],[-113,17.8,20,2,moss],[-131,17.1,21,13,moss],
      [-142,17,21,20,fern],[-145,17.5,22,21,sole],[-149,17,22,22,sole],
      [-150,13,17,22,graphite],[-150.3,.01,.01,22,ink]],true);
    mould(sole,0,-149.82,22,25,4,32,1.82,-.24);
    for(const s of sides){
      billet([[-30,-131],[-14,-140],[16,-92],[14,-86],[6,-85],[-3,-89]],2.74,shadow,1,s*16.48);
      for(let j=0;j<9;j++)mould(sole,s*18,-92-j*4.65,-9.59+j*3.16,1.3,1.99,12.11,.56,.39);
    }
    billet([[-5,-33],[6,-27],[18,-31],[30,-52],[7,-56],[1,-52]],26.2,fern,1.34);
    // Oversize winter guard with a flat in front of the trigger.
    billet([[24,-72],[37,-79],[71,-81],[84,-75],[89,-66],[88,-50],[96,-50],
      [96,-72],[87,-82],[75,-87],[38,-86],[24,-80]],15.4,shadow,1.16);
    billet([[-12,-16],[-11,-24],[5,-37],[11,-48],[24,-53],[78,-53],[91,-60],[95,-60],
      [95,-32],[171,-32],[176,-49],[184,-42],[201,-15]],27.4,fern,1.7);
    // This ledge carries the safety detent, hinge pins and the release tab.
    billet([[-8,-16],[-3,-26],[10,-34],[30,-34],[39,-31],[82,-31],[96,-39],
      [174,-39],[197,-22],[197,-16]],32.2,moss,1.18);

    // Chamfered well with an actual opening beneath the reload plane.
    for(const s of sides){
      billet([[92,-68],[103,-75],[167,-78],[174,-69],[174,-34],[92,-33]],5.72,fern,.96,s*16.7);
      billet([[90,-68],[101,-77],[168,-80],[176,-72],[176,-66],[173,-64],
        [163,-71],[105,-68],[96,-62],[90,-62]],7.5,shadow,.94,s*17.5);
      mould(ink,0,-52,-133+s*38.9,30,35,5.4,1.09);
      box(ink,s*14.09,-58,-133,.7,24,72,.23);
      billet([[105,-65],[163,-68],[170,-62],[170,-40],[103,-40],[98,-45],[98,-58]],1.83,moss,.66,s*19.7);
      for(let j=0;j<3;j++)mould(shadow,s*20.63,-54.7,-149-j*6,2.2,17,3.66,.92,-.22);
      pin(s*16,-24,-12,4.15);pin(s*13.67,-40.4,-66,2.84);
      pin(s*16.3,-28,-178,4);
      mould(shadow,s*14,-38,-38,2.58,20,31,.84);
      // Thumb catch on the skirt of the receiver.
      slab([[75,-29],[78,-43],[84,-48],[92,-47],[95,-29]],4.94,ink,.88,s*16);
      box(phosphate,19*s,-36,-85,3.56,11.6,16,1.1,.19);
      for(let j=0;j<4;j++)box(steelGrey,20.83*s,-39.5+j*2.16,-85,1.11,1.2,12,.31);
    }
    box(graphite,0,-32,-133,28.2,5,75,.29);
    box(oxide,-15.53,-36,-51,.73,2.2,4,.28);
    print(-20.74,-54,-123,35.47,12,['12 GA • 70','B – 10387'],chalk);
    print(20.74,-54,-123,36,12,['BR – 12','12 GA • 8'],faded);
    print(-16.38,-24.62,-41,32,5.2,['S    •    1'],chalk);
  }

  function breech(){
    // The crest has broad drawn shoulders. Plates either side of the
    // recoil slot leave the dark inside wall exposed as the action opens.
    cross([[-21.5,11],[21.5,11],[21.5,14.2],[20,17.8],[15.6,21.9],[8,24.6],
      [-8,24.6],[-15.6,21.9],[-20,17.8],[-21.5,14.2]],-94,219,phosphate,1.21);
    cross([[-21.5,-15],[-17.2,-20],[11,-20],[11,13],[-21.5,13]],-94,219,phosphate,1.52);
    box(flat,11.7,.66,-107,1.78,24,164,.73);
    // Two runners and a short rib show inside the port on an empty gun.
    for(const s of sides){
      box(ink,13.1,.72+s*8.33,-133,2.1,3.84,91,.55);
      box(iron,14.1,.72+s*8.33,-133,.46,.65,82,.2);
    }
    box(graphite,12.7,.82,-170,1.76,12.59,12.1,.56);
    box(ink,13.63,1,-173,1.16,8.72,3.2,.52);
    for(const p of [
      [[-15,-14],[42,-14],[42,14],[-15,14]],
      [[39,5.7],[89,5.7],[95,11.35],[111,11.35],[111,14],[39,14]],
      [[39,-16],[179,-16],[179,-10.55],[96,-10.55],[89,-5.16],[39,-5.16]],
      [[173,-16],[203,-16],[203,14],[173,14],[178,7],[178,-7]]
    ])slab(p,9,phosphate,.8,17.04);
    box(ink,16,-17,-91,10,4.72,212,1.18);
    // The keeper strip returns below the port. The stampings catch the sky
    // along one edge and darken into the seam below.
    for(const s of sides){
      slab([[-11,-13],[199,-13],[194,-18],[-6,-18]],4.3,iron,.77,s*19.56);
      box(steelGrey,s*21.35,-13.44,-96,1.39,1.78,201,.56);
      pin(21.5*s,1,-190,5.09);
      pin(21.5*s,1,2,4.64);
      box(iron,s*10.05,23.34,-96,4.4,2.39,182,.83,0,0,-s*.35);
    }
    // Short dovetail, cut in the bridge. The rear end carries a captive
    // lug with two socket heads and the yellow alignment stroke.
    box(graphite,0,25.95,-71,17.6,5.61,87,.71);
    for(let u=31;u<=111;u+=10)
      cross([[-7,25],[7,25],[10.7,28.23],[10.7,29.41],[8.6,31.29],
        [-8.6,31.29],[-10.7,29.41],[-10.7,28.23]],-u,5.7,phosphate,.29);
    box(iron,0,26.21,-17.42,23.4,4.83,15.6,1.36);
    box(ink,0,27.82,-17.42,12.4,3,12.77,.87);
    for(const s of sides){
      cyl(ink,s*8.65,28.72,-17.54,3.74,1.22,'y',16);
      screw(s*8.65,29.28,-17.54,2.66,'y');
    }
    for(let i=0;i<3;i++)box(phosphate,0,29.37,-13.37-i*3.58,8.82,.84,1.89,.41);
    box(0xdeb465,0,30.12,-17,1.59,.39,10.12,.12);
    box(0xdeb465,0,27.34,-10.82,1.59,3.38,1.19,.17);
    box(ink,0,24.86,-2.87,18.48,.79,9.9,.32);
    // Matched property number on the rear bridge.
    print(0,25.36,-2.87,15.73,4.92,['B10387'], '#a09e8e',null,0,'y');
    box(graphite,0,25.27,-149,9.32,2.23,63,.74);
    for(const z of [-127,-147,-168])screw(0,26.3,z,2.41,'y');
    // The maker’s mark sits in a pressed recess below the shoulder.
    slab([[78,-9],[170,-9],[181,-4],[181,4],[174,10],[93,10],[78,5]],1.16,iron,.42,-21.72);
    slab([[85,-7],[168,-7],[178,-3],[178,4],[171,8],[92,8],[85,5]],1.21,phosphate,.36,-22.17);
    stamps.push({x:-22.91,y:.4,z:-135.6,w:81.4,h:14.77,axis:'x',rot:0,paint(ctx){
      ctx.save();ctx.fillStyle='#c6c5b7';
      ctx.transform(1,0,-.18,1,10,0);
      ctx.font='900 52px sans-serif';
      ctx.fillText('BREAKER',7,54,242);
      ctx.fillStyle='#ef9463';ctx.fillRect(262,13,5,44);
      ctx.font='900 66px sans-serif';ctx.fillText('12',276,57,90);
      ctx.restore();ctx.fillStyle='#a9aa9f';ctx.fillRect(10,68,73,2.5);
      ctx.font='bold 16px monospace';ctx.fillText('M O D .   B    /    1 2 - 7 0',91,76,273);
    }});
    print(21.74,-.72,-22,23,8,['B / 12'],faded);
    patina(-21.68,-.4,-130,108,24,72131);
    patina(0,24.76,-1,14.3,24,6732,'y');
    patina(21.76,-13.05,-132,91,4,2556);
  }

  function saddle(){
    // One reserve shell clips onto a short saddle over the flat flank.
    slab([[4,-6],[9,-12],[65,-12],[74,-6],[74,7],[68,12],[10,12],[4,7]],3.6,ink,.91,-22.65);
    shell(-34.5,1.2,-40);
    // The head of the spare faces the eye. Emboss the type around the
    // primer, including its dark struck edge and a worn brass highlight.
    stamps.push({x:-34.5,y:1.2,z:-7.46,w:20,h:20,axis:'z',rot:0,paint(ctx){
      ctx.save();ctx.scale(376/88,1);ctx.translate(44,44);
      for(const [r,tone] of [[40,'#ac743e'],[38,'#ffdf85'],[16,'#6b421c']]){
        ctx.strokeStyle=tone;ctx.lineWidth=.8;
        ctx.beginPath();ctx.arc(0,0,r,0,2*PI);ctx.stroke();
      }
      ctx.font='900 12px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
      for(const [label,angle] of [['BREAKER',0],['12 • 70',PI],['✦',PI*.5],['✦',PI*1.5]]){
        [...label].forEach((ch,i)=>{
          ctx.save();ctx.rotate(angle+.346*(i-(label.length-1)/2));
          ctx.fillStyle='#ffda85';ctx.fillText(ch,.35,-26);
          ctx.fillStyle='#774826';ctx.fillText(ch,0,-27);ctx.restore();
        });
      }
      ctx.restore();
    }});
    // The stamped rings are concentric with the cup and separate the
    // soft primer from the hard case rim even under oblique light.
    turned([[32.41,2.22,0xc58745],[32.6,2.43,0x77401a],[32.62,2.64,0x9f5821],[32,2.92]],
      {x:-34.5,y:1.2,z:-40,n:24});
    turned([[32.41,9.07,0xaf762e],[32.62,9.18,0xf4c572],[32.69,9.57,0xe7b656],
      [32.39,9.85]],{x:-34.5,y:1.2,z:-40,n:28});
    for(const z of [-28,-57]){
      mould(sole,-26,1,z,9,21,12,1.8);
      for(const d of sides)cyl(fern,-34.5,1.2,z+4.23*d,12.44,1.21,'z',24,12.44,poly);
      turned([[6,9.7,ink],[6,11.54,shadow],[5,12.2,fern],[4,12.2,shadow],[-4,12.2,shadow],
        [-5,12.2,fern],[-6,11.5,ink],[-6,9.7]],{x:-34.5,y:1.2,z,n:20,mat:poly});
    }
    print(-44.58,1.2,-42.5,14.15,6.2,['00 BUCK'],'#e9c2a7');
    // Sling tab folded up behind the saddle, takedown pin on its axle.
    box(iron,-22,1,12.7,6.3,18,11,1.7);
    cable(iron,2.02,[[-24,6,11],[-31,8,12],[-34,8,17],[-33,7,28],[-30,7,31],[-21,6,30]]);
    pin(-25,1,12.8,3.65);
    pin(21.66,1,10.3,3.36);
  }

  function stock(){
    // Transverse latch through the heel. The narrow notch across the top
    // leaves the locking wedge and its two witness lines visible at the hip.
    const collar=[[-22,-14],[-16,-22],[16,-22],[22,-14],[22,11],
      [19,17],[13,22],[6,24],[-6,24],[-13,22],[-19,17],[-22,11]];
    cross(collar,17.4,7,ink,.71);
    cross(collar,26.5,15,iron,1.18);
    box(ink,0,20.8,24,25,7.4,12.65,1.8);
    box(phosphate,0,23.5,24,20.22,5.6,10.6,1.12);
    for(let j=0;j<5;j++)box(steelGrey,-7+j*3.5,26.3,24,2.11,1.32,8.21,.39);
    for(const s of sides){
      pin(22*s,-6,24,4.72);
      box(oxide,9.33*s,25.37,24,1.12,1.34,5,.22);
      box(steelGrey,12.7*s,20.29,24,3.49,2.7,10.5,.63,0,0,-s*.46);
    }
    // Open skeleton, rolled comb, drop at heel and thick recoil pad.
    billet([[-57,-24],[-31,-20],[-31,14],[-35,19],[-64,15],[-81,-4]],41,fern,2.33);
    billet([[-214,-19],[-111,-12],[-77,-21],[-55,-16],[-49,8],[-62,14],[-215,10]],34,shadow,2.56);
    skin([[183.6,.01,.01,8,shadow],[183.2,14,8,9,shadow],[182,18,9,9,shadow],[177,21.5,14,9,fern],[160,22.5,17,9,moss],
      [85,22.5,17,9,moss],[67,22.7,16,10,moss],[57,22,14,10,fern],
      [49,19,11,8,fern],[47,16,8,7,shadow],[46.7,.01,.01,6,shadow]]);
    billet([[-190,-9],[-176,6],[-163,18],[-84,18],[-64,11],[-62,1],[-73,-7]],41,fern,2.71);
    billet([[-236,-77],[-206,-74],[-172,-28],[-161,-9],[-181,9],[-215,10],[-224,3]],38,fern,2.47);
    billet([[-212,-63],[-197,-65],[-59,-26],[-49,-13],[-67,-15],[-94,-23],[-189,-46]],21,shadow,2.14);
    billet([[-247,-81],[-235,-84],[-219,-75],[-204,5],[-209,14],[-227,14]],42,moss,2.51);
    mould(sole,0,-36,239,43,108,19,4.8,-.19);
    for(let i=0;i<13;i++)mould(ink,0,-82+i*7.3,255.8-i*1.4,36,4.1,5,1.51,-.19);
    for(const s of sides){
      cyl(iron,20*s,-6.2,49,8.46,4.48,'x',18);
      cyl(dark,22.38*s,-6.2,49,5.79,1.03,'x',16);
      cyl(steelGrey,22.78*s,-6.2,49,4.1,1.31,'x',16);
      cyl(ink,23.47*s,-6.2,49,2.8,.71,'x',12);
      billet([[-209,-48],[-195,-39],[-178,-12],[-185,2],[-208,3]],2.11,shadow,.91,s*19);
      pin(s*20.12,-11,198,5.31);
      for(let j=0;j<3;j++)mould(shadow,s*21.4,-51+j*9.42,226-j*1.74,2,4.67,13.11,.79,-.19);
    }
  }

  function foreEnd(){
    // Nested sockets on a common axis, with the piston shroud below.
    turned([[-183,15,iron],[-231,15,flat],[-234,12.8,graphite],[-373,12.8,iron],
      [-390,12.8,phosphate],[-392,13.65,steelGrey,.018],[-398,13.65,iron],
      [-399,12.61,graphite],[-427,12.61,iron],[-429,14,phosphate],[-435,14,steelGrey],
      [-436,13,ink],[-456,13,iron],[-458,10,flat],[-422,10,flat],[-421,0]],{n:28});
    turned([[-197,11,graphite],[-355,11,iron],[-376,11,phosphate],[-378,12.2,graphite],
      [-392,12.2,phosphate],[-393,10.3,ink],[-397,10.3,iron],[-398,12,steelGrey,.016,1.12],
      [-409,12,iron,.016,1.12],[-410,10,phosphate],[-410,8,ink],[-409,0]],{n:32,flutes:8,y:-22});
    // Repeated hooked lips make deep finger channels around the underside.
    const guard=[[-191,19,17,-6,ink],[-199,22,20,-6.75,shadow],[-204,24.6,23,-6,fern],
      [-209,26,22,-8,moss],[-214,26,22,-8,moss],[-216,23.1,19,-8,shadow]];
    for(let i=0;i<11;i++){
      const z=-217-i*12.9,flare=i===10?1.3:i===0?.6:0;
      guard.push([z,22.7,19,-8,shadow],[z-2.6,26.5+flare,22+flare,-8,moss],
        [z-4.24,27+flare,22.4+flare,-8,sage],[z-7.3,27+flare,22.4+flare,-8,moss],
        [z-10.4,22.7,19,-8,shadow]);
    }
    guard.push([-359,23.2,19,-8,shadow],[-362,27,22.5,-8,moss],[-369,26,22,-8,fern],
      [-374,21,21,-6.4,fern],[-375,16,18,-6.4,shadow]);
    skin(guard);
    // Heat shield with a row of open oblique ports along each shoulder.
    cross([[-18,19],[18,19],[18,21],[13,25],[-13,25],[-18,21]],-293,183,iron,.7);
    for(const s of sides){
      box(iron,17.1*s,10.2,-292,4,6,182,.77);
      box(iron,18.76*s,10.74,-292,3.2,5.4,182,.62);
      for(let j=0;j<8;j++)box(phosphate,s*16.98,16,-208-j*24,4.06,9.38,8.32,.74,.29);
      for(const z of [-206,-366]){
        mould(shadow,s*22.8,-1.73,z,6.47,17.7,16.39,2.23);
        pin(s*26,-1.73,z,4.66);
      }
      slab([[372,-30],[389,-30],[394,-23],[394,9],[388,16],[377,16],[372,6]],4.11,iron,.78,s*12.15);
      screw(s*14.12,0,-383,3.53);
    }
    // Slim pressure pad where the left thumb wraps over the shroud.
    mould(sole,0,25.8,-275,22,5.9,87,2.46);
    mould(graphite,0,28.4,-274,17,3.51,78,1.6);
    for(let i=0;i<9;i++)mould(shadow,0,30.2,-262-i*5.19,15,1.21,2,.53);
    for(const z of [-217,-337,-362])screw(0,25.56,z,2.83,'y');
    lightPod(37,6,-359);
    cable(ink,1.69,[[37,6,-319],[37,12,-312],[30,21,-310],[22,29,-311],[15,30,-316],[8,29,-315]]);
    // Short bead ramp and folded protective ears ahead of the vent rib.
    slab([[361,23],[367,28],[384,32],[391,31],[391,14],[372,11]],16.2,iron,1);
    for(const s of sides)
      slab([[375,29],[382,37],[389,38],[390,28]],2.7,phosphate,.58,s*6.72);
    cyl(graphite,0,32.14,-385,2.4,11,'z',12);
    cyl(0xd19b51,0,32.1,-379.35,1.62,1.14,'z',12);
    // A ported sleeve leaves a real bore and scalloped crown. The flats
    // are part of the outer lip, with a dark return visible in each port.
    turned([[-431,13.6,ink],[-433,17,phosphate,.015,.66],[-443,17,iron,.02,.66],
      [-444,16.47,iron],[-446,16.47,phosphate],[-447,17.21,iron],[-451,17.21,iron],
      [-452,13,flat],[-452,10.36,flat],[-434,10.36]],{n:32,flutes:8});
    for(const z of [-462,-476]){
      turned([[2.6,10.47,ink],[2.6,16.73,phosphate],[1.91,17.27,iron,.02],
        [-2,17.27,iron],[-2.64,16.74,phosphate],[-2.64,10.47,flat],[2.6,10.47]],{n:24,z});
    }
    for(const s of sides){
      box(iron,0,s*13.4,-463,15,5.92,33.3,.94);
      for(const t of sides)box(phosphate,9.9*s,9.21*t,-480.32,6.4,6.5,11.35,.95,0,0,s*t*.75);
    }
  }

  function visor(){
    const y=67,z=-73;
    // Wide, swept trapezoid with a faceted crown and thick lower corners.
    // The clear aperture and the front seal follow the same contour.
    const bow=[[-18.15,-17],[-20.7,-14.4],[-23.4,5.6],[-23.2,9.5],[-21.4,12.1],
      [-15.5,14.88],[-8.7,15.7],[0,16.02]];
    const shape=scale=>[...bow,...bow.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
      .map(([x,t])=>[x*scale,t*scale+y]);
    function surround(a,b,d,offset,c,bevel,material=steel){
      cross([...shape(a),...shape(b).reverse()],z+offset,d,c,bevel,material);
    }
    surround(1.23,1.068,19,.37,phosphate,.58);
    surround(1.088,1.011,16.45,-.45,graphite,.33);
    surround(1.03,.974,11.18,-1.51,flat,.28,poly);
    surround(1.17,1.124,1.28,9.6,iron,.22);
    // Bolted riser with dovetail clamps and a small gap behind the emitter.
    cross([[-13,29],[13,29],[16.5,34],[16.5,38],[21.6,43],[21.6,48.9],
      [-21.6,48.9],[-21.6,43],[-16.5,38],[-16.5,34]],-71,61,iron,1.03);
    box(ink,0,47,-71,45,6.12,64,1.33);
    box(phosphate,0,49.3,-69.2,39,4.11,54,1);
    box(ink,0,50.91,-60.3,20,3.8,26.52,.83);
    box(flat,0,52.64,-54.6,14.8,2,11.6,.46);
    box(0x384947,0,53.86,-53.7,6.8,1.7,4.5,.56);
    for(const s of sides){
      box(graphite,s*13,29.93,-70,6.4,8.62,61,1.18,0,0,s*.245);
      for(const u of [49,91])socket(16.43*s,30,-u,3.68);
      // Protector wings stop well below the glass horizon.
      slab([[47,43],[49,51],[62,54],[68,57],[80,57],[85,54],[95,55],
        [102,49],[101,43]],6.58,phosphate,1.06,s*21.75);
      billet([[51,43],[53,49],[65,52],[69,55.8],[79,55.8],[83,52],
        [94,53],[98,47],[94,42]],2.3,fern,.71,s*25.16);
      pin(26.35*s,47,-58,2.82);
      pin(26.35*s,47,-90,2.82);
      box(iron,s*16.74,42,-40.32,7.85,15.9,5,1.06);
      turned([[2,1.3,ink],[2,2.1,steelGrey],[1.42,2.57,phosphate,.023],[1.35,2.88,dark],
        [1.7,3.06,iron],[1.62,3.39,phosphate,.018],[1.18,3.77,iron],[-.4,3.77]],
        {n:18,x:s*16.6,y:44.86,z:-38});
      cyl(ink,s*16.6,44.86,-36.2,1.56,.39,'z',6);
      screw(s*12.33,51.41,-89,2.5,'y');
      // Small paired alignment inlays on the foot of the arched frame.
      box(ink,s*22.91,56.9,-62.78,3.98,3.28,.86,.39);
      box(0xd1a258,s*22.91,56.94,-62.27,1.89,1.38,.41,.18);
      box(ink,s*16.57,39.39,-37.68,4.73,.88,.67,.31);
      for(let i=0;i<3;i++)box(phosphate,s*16.57,37.92-i*1.38,-37.57,4.73,.8,.78,.31);
    }
    // Recessed brightness keys face the shooter.
    box(flat,0,40.37,-39.91,25.89,13.33,5.76,1.47);
    for(const s of sides){
      mould(sole,s*6.11,40.7,-36.92,10.28,9.44,2.96,1.32);
      mould(iron,s*6.11,40.7,-35.48,8.26,7.4,1.58,.68);
      box(0xc1c0aa,s*6.11,40.9,-34.58,4.61,1,.31,.11);
    }
    box(0xc1c0aa,6.11,40.9,-34.58,1,4.66,.32,.11);
    // A small, replaceable emitter hood has an anodised return and
    // paired registration cuts behind the battery well.
    box(graphite,0,50.06,-43.4,18.84,2.46,5.23,.82);
    box(iron,0,51.09,-43.2,14.53,1.45,4.82,.64);
    for(const s of sides)box(ink,s*10.53,48.61,-38.94,4.08,1.59,.88,.34);
    box(black,0,48.36,-38.74,10.4,2.26,.85,.35);
    box(oxide,0,48.36,-38.22,3.4,1.18,.43,.14);
    // A broad, scalloped elevation wheel with engraved registration ticks.
    const dialX=-25.44,dialZ=-73.7;
    turned([[49,0,ink],[49,8,phosphate],[48,9.56,iron,.02],[46,9.62,graphite],[45,10.6,phosphate,.02,.91],
      [38,10.6,iron,.02,.91],[37.12,10.14,graphite],[36,9.3,steelGrey],[35.49,9.3,iron],
      [35,10.14,ink],[33,10,phosphate],[32,8,iron],[32,0]],
      {x:dialX,z:dialZ,n:48,flutes:12,axis:'y'});
    box(iron,-19.71,36.5,dialZ,13.84,9.69,24.82,1.6);
    cyl(graphite,dialX,49.27,dialZ,7.5,.74,'y',20);
    cyl(steelGrey,dialX,49.55,dialZ,6.54,1.38,'y',20);
    box(ink,dialX,50.32,dialZ,10.1,.37,1.42,.17,0,-.25);
    for(let i=-5;i<=5;i++){
      const a=i*PI/12;
      box(i===0?amber:nickel,dialX+sin(a)*9.52,35.6,dialZ+cos(a)*9.52,.69,i%3?1.74:2.89,.5,.15,0,a);
    }
    cyl(ink,25.7,50.6,-73,8.4,3.82,'x',24);
    cyl(steelGrey,27.18,50.6,-73,7.22,3.11,'x',24);
    box(ink,28.79,50.6,-73,.51,2.1,10.67,.2,-.73);
    // Two shallow flats flank the index on the upper arc.
    for(const s of sides)box(steelGrey,4*s,85.04,-62.74,3.18,.61,.83,.18);
    box(iron,0,85.08,-62.66,2.63,1.24,.8,.21);
    box(nickel,0,85.09,-62.12,1.4,.66,.37,.13);
    box(ink,0,32.01,-39.85,22.28,4.29,2.66,.86);
    print(0,32.39,-38.43,17.6,2.94,['V I S O R   1 ×'],faded,null,0,'z');
    patina(0,85.07,-63.04,24,2,522,'z');
    patina(0,40.2,-37.19,24.71,11.12,11,'z');
    finishPart(sight);
    // Keep the pane tight to the rubber even from an oblique angle. Its
    // UVs carry the coating falloff of the shared ring-dot shader.
    const aperture=shape(1.013);
    const g=new T.ShapeGeometry(new T.Shape(aperture.map(([u,v])=>new T.Vector2(u,v-y))));
    const {position,uv}=g.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/49,.5+position.getY(i)/35);
    const lens=pane(g,y,z);
    lens.material.uniforms.kind.value=1;
    return lens;
  }

  controls();
  const magCenter=boxMagazine();
  carrier();
  lower();breech();saddle();stock();foreEnd();
  finishPart(root);
  const glass=visor();
  lettering();
  return {root,mag,cartridge,bolt,selector,shoe,glass,magCenter,well:mag.position.clone(),
    port:new V(21,1,-135),muzzle:new V(0,0,-486)};
}
