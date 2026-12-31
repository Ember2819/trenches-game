  // Slot zero uses the baked M4. The other primaries and the sidearms
  // follow the loadout order in both the peer rig and the operator shadow.
  function squadSlot(s){
    if(s.knife)return ladder.length;
    if(s.weapon===1||s.sidearm)return primaries.length+(sidearms[s.secondary]?s.secondary:0);
    return Number.isInteger(s.primary)&&s.primary>0&&s.primary<primaries.length?s.primary:0;
  }

  // Use the same index and attribute buffers in both modes. Only change
  // the tape when deploying. In a free-for-all each opponent wears a
  // different colour on the helmet, sleeves and water carrier.
  function identification(g,i){
    const {uv,color}=g.attributes,patch=[];
    for(let j=0;j<uv.count;j++){
      const x=uv.getX(j),y=uv.getY(j);
      if(x>.75&&y>.25&&y<.5)patch.push([j,x,y,color.getX(j),color.getY(j),color.getZ(j)]);
    }
    const dye=new T.Color([0xfe583c,0xf9bc41,0x9ae469,0xc28df7][i]);
    let changed=false;
    return versus=>{
      if(versus===changed)return;
      changed=versus;
      for(const [j,x,y,r,g,b] of patch){
        if(versus){
          uv.setXY(j,x-.75,y+.5);
          color.setXYZ(j,r*dye.r,g*dye.g,b*dye.b);
        }else{
          uv.setXY(j,x,y);color.setXYZ(j,r,g,b);
        }
      }
      uv.needsUpdate=color.needsUpdate=true;
    };
  }

  function fieldKit(b,i,bone,shift,joints){
    const strap=[0x827b5b,0x656754,0x917e5e,0x6b6959][i],edge=0x48493f;
    // The holster rides on the outside of the thigh with its own strap,
    // leaving room for the leg to fold through a full kneeling pose.
    const start=b.count;
    b.trim(()=>b.band(joints.RightUpLeg.pos,joints.RightLeg.pos,joints.Hips.abs,1,.118,strap,'UpLeg',2,.014));
    const mount=shift(joints.RightUpLeg.pos);
    mount.elements[12]-=.013;
    b.on(bone('RightUpLeg'),mount);
    b.form(.131,-.092,-.025,[[-.081,.019,.03,0,.49],[-.074,.027,.042,0,.72],
      [.024,.032,.048,.003],[.061,.028,.049,.007,.95],[.068,.024,.045,.007,.78]],
      10,edge,2,-.1,0,.063,.39);
    b.trim(()=>{
      b.box(.132,-.109,-.023,.06,.029,.097,strap,2,-.047);
      b.box(.157,-.055,-.025,.016,.066,.072,strap,2,-.1,0,.06);
      b.box(.166,-.066,-.024,.008,.028,.038,0x2d2e29,0,-.1);
      b.box(.171,-.067,-.024,.005,.014,.024,0x747365,0,-.1);
      b.tube([.15,-.14,-.019],[.16,-.14,-.019],.005,0x747365,0,6);
      // Hinged retention hood and the webbing loop behind it.
      b.box(.128,-.011,-.011,.058,.017,.084,edge,0,-.07);
      b.box(.099,.009,.029,.024,.102,.047,strap,2,-.135,0,.22);
      b.box(.155,-.009,-.031,.011,.04,.022,0x5f5d4d,0,-.09);
    });
    const swap=b.count;
    b.on(bone('Spine02'));
    b.box(0,.21,.295,.39,.33,.147,0x61604b,2);
    b.box(0,.21,.32,.402,.34,.015,edge);
    // Moulded ribs, webbing over the lid and the two orange catches.
    for(const k of [-1,1]){
      b.box(.12*k,.21,.37,.029,.334,.015,edge);
      b.box(.12*k,.076,.379,.048,.061,.013,0x2a2b27,0);
      b.box(.12*k,.092,.387,.036,.022,.009,0xe98720,0);
      b.trim(()=>{
        for(const x of [.054,.167])b.box(x*k,.21,.37,.019,.29,.016,0x696957,2);
        for(const y of [.047,.377])b.box(.12*k,y,.287,.029,.011,.17,edge);
        b.box(.198*k,.21,.294,.02,.135,.019,0x262726,0);
      });
    }
    b.trim(()=>{
      b.box(0,.25,.377,.142,.065,.015,0x252623,0);
      b.box(-.022,.257,.386,.07,.017,.004,0xb9af89,0);
      b.box(-.035,.237,.386,.044,.005,.004,0xe98720,0);
    });
    const end=b.count;
    // A two-cell belt pouch, elastic keepers and a pair of taped lights.
    b.on(bone('Hips'));
    b.form(-.19,-.035,.019,[[-.068,.019,.054,0,.46],[-.059,.04,.067,0,.88],
      [.031,.041,.07],[.051,.03,.063]],10,strap,3,0,.085,-.015,.43,.21);
    b.trim(()=>{
      for(const z of [-.018,.047]){
        b.box(-.198,.022,z,.036,.041,.041,edge,0,.072,.1);
        b.box(-.201,.04,z,.041,.01,.049,0x282a26,0,.072,.1);
        b.box(-.228,-.021,z,.012,.083,.051,strap,2,.045,.1);
        b.box(-.229,-.008,z,.016,.02,.055,edge,3,0,.1);
      }
      for(const k of [0,1]){
        const x=-.099+.019*k;
        b.tube([x,-.061,-.135],[x-.012,.05,-.148],.007,k?0x87a464:0xbb995e,0,5);
        b.tube([x,-.064,-.135],[x,-.052,-.135],.008,edge,2,5);
      }
      b.box(-.095,-.008,-.124,.064,.033,.063,strap,3,0,.27,.012);
      // Low-profile helmet beacon with a rubber mount, lens and keeper.
      b.on(bone('Head'),shift(joints.Head.pos));
      b.form(0,.189,.061,[[-.019,.025,.027,0,.4],[-.006,.028,.033],[.009,.022,.028]],
        8,edge,2,-.57,0,0,.41);
      b.box(0,.201,.068,.036,.01,.044,0x929381,0,-.57);
      b.box(0,.208,.054,.052,.007,.012,0x484538,2,-.57);
      // Wrist instruments are aligned to the cuff, not the turning palm.
      const wrist=joints.LeftHand.pos,fore=joints.LeftForeArm.pos;
      const q=new Quat().setFromUnitVectors(new V(0,1,0),fore.clone().sub(wrist).normalize());
      b.on(bone('LeftForeArm'),new T.Matrix4().compose(wrist,q,new V(1,1,1)));
      b.form(0,.035,0,[[-.012,.04,.04,0,.55],[.012,.042,.042]],12,0x292a26,2);
      b.box(-.041,.035,0,.013,.042,.044,edge,0);
      b.box(-.048,.035,0,.003,.031,.032,0x455358,0);
      b.box(-.05,.038,0,.001,.003,.019,0x8f9880,0);
    });
    return [start,swap,end];
  }

  // Narrow, turned edges catch light over a dark seam. The nylon is one
  // continuous ribbon, including the section that rolls over the shoulder.
  function wovenStrap(b,path,width,color){
    const rows=path.map(([x,y,z],j)=>{
      const p=path[Math.max(0,j-1)],q=path[Math.min(j+1,path.length-1)];
      const dy=q[1]-p[1],dz=q[2]-p[2],l=Math.hypot(dy,dz);
      return [-1,-.8,.8,1].map(f=>{
        const h=Math.abs(f)===1?-.005:.003;
        return [x+f*width*.5,y+h*dz/l,z-h*dy/l];
      });
    });
    const j=path.length>>1;
    b.panel(rows,[0,path[j][2]-path[j-1][2],path[j-1][1]-path[j][1]],color,3,
      (j,k)=>k===0||k===3?.38:1+.115*Math.sin(j*1.72+k));
  }
  function harness(b,bone,joints,i){
    const {box,tube,form,sweep}=b;
    const web=[0x978970,0x838477,0xab9877,0x948970][i],rubber=0x323431,clip=0x56574b;
    b.on(bone('Spine02'));
    // The ends of the plate bag are already sculpted into the scan.
    // Two locks and a radio switch take up the empty shoulder loops.
    for(const s of [-1,1]){
      const x=s*.105;
      wovenStrap(b,[[x,.316,-.164],[x,.353,-.175],[s*.114,.405,-.163],
        [s*.116,.451,-.138],[s*.116,.502,-.098],[s*.12,.529,-.056],[s*.119,.543,.008],
        [s*.121,.53,.079],[s*.119,.492,.148],[s*.116,.45,.177],[x,.404,.216],[x,.365,.228]],.045,web);
      for(const [y,z,h,w,d,t,c] of [[.374,-.171,.053,.047,.019,0,rubber],
        [.363,-.182,.023,.041,.009,0,clip],[.366,-.19,.008,.027,.004,0,0xada588],
        [.388,-.176,.023,.031,.01,2,web],[.431,-.151,.017,.051,.014,2,rubber]])
        box(x,y,z,w,h,d,c,t,.39,s*.21,-s*.14);
      // Folded loops seated in the two slots at the back of the plate bag.
      box(s*.116,.435,.195,.047,.035,.012,rubber,2,-.57);
      box(s*.116,.435,.202,.036,.019,.012,web,3,-.57);
      box(s*.116,.425,.21,.044,.007,.011,clip,0,-.57);
    }
    // A low profile admin pocket, elastic loops, zipper and pull cord.
    form(0,.35,-.16,[[-.044,.066,.009,0,.37],[-.033,.079,.022,0,.79],
      [.019,.076,.025],[.031,.068,.021,0,.83],[.034,.065,.013]],10,0x757266,2,0,0,.017,.31);
    box(0,.373,-.183,.131,.006,.006,rubber);
    box(-.048,.373,-.187,.015,.009,.005,0xa19880);
    box(0,.343,-.185,.119,.034,.008,0x3a3e38,2);
    box(.005,.342,-.19,.088,.017,.002,web,3);
    for(const s of [-1,1])tube([-.05,.373,-.191],[-.06+s*.004,.335,-.198],.0027,rubber,0,4);
    const side=i===2?1:-1;
    // Hose over the free shoulder. A rubber bite valve hangs beside the
    // chest pocket. A separate corrugated lead goes back to the radio.
    const route=[[.06,.405,.239],[.095,.465,.217],[.133,.51,.153],[.142,.537,.078],
      [.137,.544,0],[.14,.517,-.088],[.145,.466,-.126],[.14,.394,-.162],
      [.119,.348,-.174],[.077,.307,-.186],[.061,.28,-.222]];
    sweep(route.map(([x,y,z])=>[-side*x,y,z]),route.map(()=>.008),6,i===1?0x707355:0x928465,2);
    tube([-side*.064,.285,-.216],[-side*.056,.27,-.237],.011,clip,0,7);
    tube([-side*.056,.27,-.237],[-side*.036,.263,-.24],.009,0x545e51,0,7);
    const cable=route.slice(2,9).map(([x,y,z])=>[side*(x-.02),y+.008,z-.016]);
    sweep(cable,cable.map(()=>.0046),5,rubber,0);
    box(side*.091,.331,-.186,.04,.063,.023,0x303230,0,.13,side*.16,-side*.19);
    for(let j=0;j<4;j++)box(side*.091,.34-.008*j,-.2,.03,.004,.004,0x747365,0,0,side*.16,-side*.19);
    box(side*.09,.356,-.196,.016,.008,.006,0x9e613c);
    // Helmet accessories, kept clear of the eyes and microphone.
    b.on(bone('Head'),new T.Matrix4().makeTranslation(...joints.Head.pos.toArray()));
    for(const s of [-1,1]){
      const x=s*.12;
      box(x,.106,-.012,.015,.029,.115,clip,2,.027,s*.08);
      box(x+s*.009,.107,-.014,.008,.015,.095,rubber,0,.027,s*.08);
      for(const z of [-.046,-.031,-.016,-.001,.014])box(x+s*.013,.108,z,.005,.018,.009,0x85816f);
      for(const z of [-.061,.034]){
        tube([x,.105,z],[s*.135,.105,z],.008,rubber,0,7);
        tube([s*.135,.105,z],[s*.137,.105,z],.004,0xaaa58e,0,6);
      }
      const a=s*.023;
      box(a,.132,-.159,.01,.042,.016,clip,0,-.25,0,-s*.15);
      tube([a,.144,-.168],[a,.144,-.171],.003,0xa39e8c,0,5);
      // Stitched rear keeper and diagonally crossed shock cords.
      sweep([[s*.094,.117,.076],[s*.075,.156,.077],[s*.042,.18,.078],
        [-s*.037,.153,.107],[-s*.065,.119,.103]],Array(5).fill(.0037),5,0x857c65);
    }
    box(0,.153,.092,.088,.05,.019,0x3a3c33,2,-.54);
    box(0,.156,.103,.069,.034,.01,web,3,-.54);
    box(0,.155,.111,.038,.018,.008,rubber,0,-.54);
    retention(b,bone,joints,i);
  }

  function retention(b,bone,joints,i){
    // In the scan the helmet straps are painted black down each side of
    // the face. Seat a cupped pad under the chin, then split the webbing
    // around the ear. Everything above the collar turns with the skull.
    const {x,y,z}=joints.Hips.abs;
    const web=[0x605d50,0x494a43,0x6a614e,0x5c574a][i],rubber=0x302f2a;
    b.on(bone('Head'),new T.Matrix4().makeTranslation(-x,-y,-z));
    const arc=[[0,.132],[.017,.13],[.035,.113],[.05,.097],[.064,.078],[.073,.06]];
    const edge=arc.slice(1).reverse().map(([x,z])=>[-x,z]).concat(arc);
    const pad=[[1.547,-.004,.32],[1.547,.002,1.12],[1.544,.004,.74],[1.534,.004,.87],
      [1.528,.001,.65],[1.523,-.009,.4],[1.531,-.019,.3]];
    const cup=pad.map(([h,d])=>edge.map(([x,z])=>{
      const end=Math.abs(x)/.073;
      return [x,h+(1.535-h)*end**4+7.4*x*x,-z-d];
    }));
    b.panel(cup,[0,-.5,-1],web,3,(j,k)=>pad[j][2]*(k===0||k===10?.5:1));
    for(const s of [-1,1]){
      const band=(path,col)=>b.panel(path.map(([x,h,z,w])=>[-1,-.76,.76,1].map(f=>
        [s*(x+(Math.abs(f)<1?.003:-.001)),h,-z+f*w])),[s,0,0],col,3,(j,k)=>k%3?1:.45);
      band([[.065,1.552,.071,.009],[.074,1.577,.064,.012],[.079,1.598,.059,.01],
        [.084,1.622,.055,.01],[.091,1.661,.056,.012]],web);
      band([[.07,1.561,.069,.012],[.079,1.58,.036,.019],[.084,1.594,-.004,.019],
        [.087,1.62,-.025,.012],[.092,1.639,-.031,.013]],rubber);
      b.box(s*.079,1.578,-.059,.009,.023,.028,rubber,0,.14,0,-s*.18);
      b.box(s*.084,1.577,-.059,.006,.011,.021,web,3,.14,0,-s*.18);
      b.box(s*.087,1.581,-.06,.003,.003,.017,0x96927c,0,.14,0,-s*.18);
    }
    // A soft folded collar, slightly higher at the nape. Its upper turn
    // goes under the pad when the operator drops their head to the stock.
    const neck=joints.neck.pos;
    b.on(bone('neck'));
    b.form(neck.x,neck.y-.008,neck.z+.018,[
      [-.06,.087,.091,0,.42],[-.042,.105,.106,0,.81],[-.021,.102,.104,.003,.76],
      [-.012,.094,.093,.004,.55],[.001,.097,.099,.006,1],[.014,.089,.095,.005,.88],
      [.017,.081,.087,.005,.55],[.011,.074,.079,0,.28]
    ],16,i===2?0x88836a:0x6a6a60,2,-.17,0,-.04,1,.76);
  }

  function maskRim(b,bone,head,depth,bind){
    b.on(bone('Head'));
    // A turned edge runs over the bridge of the nose and below both
    // lower lids. Sample the same face the eyes were projected onto.
    const edge=[[.002,-.001,.38],[.001,.003,1.18],[-.002,.004,.87],[-.008,.002,.6],[-.011,-.001,.35]];
    const rim=edge.map(([off,d])=>Array.from({length:21},(_,k)=>{
      const t=k*.1-1,x=.075*t,y=1.619+off+.004*Math.cos(t*6)+.006*t**4;
      return bind([x,y,depth(x,y)+d+.002-.006*t**8]);
    }));
    b.panel(rim,[0,0,-1],0x49494a,3,(j,k)=>edge[j][2]*(.94+.1*Math.sin(k*2.6)));
    // The goggle strap holds both ear cups. Keep a short length of the
    // wire free between the slide and the swivel.
    b.on(bone('Head'),new T.Matrix4().makeTranslation(head.x,head.y,head.z-.078));
    for(const s of [-1,1]){
      b.form(s*.107,.116,.001,[[-.026,.005,.014,0,.49],[-.019,.011,.021],
        [.016,.012,.021],[.024,.006,.014]],8,0x454745,0,0,0,0,.67);
      b.box(s*.106,.187,0,.012,.025,.047,0x353534,2);
      for(const z of [-.016,.016]){
        b.sweep([[s*.108,.187,z],[s*.117,.166,z*1.45],[s*.119,.131,z*1.36],[s*.112,.112,z]],
          [.003,.002,.002,.003],5,0x50534f,0);
        b.tube([s*.111,.112,z],[s*.12,.112,z],.006,0x242625,0,6);
      }
    }
  }

  // The four jackets have the same shoulders. Fit one pattern to the
  // actual chest facets, keeping the mix of spine, collar and arm bones
  // at each station. A strap carried on the spine alone lifts off the
  // shoulder as soon as that arm reaches for the fore-end.
  const strapsBySide=new Map();
  function fitStrap(path,geometry,pelvis){
    const {position:p,skinIndex,skinWeight}=geometry.attributes,index=geometry.index.array;
    // Sample both edges independently. The outer one has much more arm
    // weight than the inner one, especially with the elbow raised.
    const guide=path.flatMap(([x,y,z])=>[-.021,-.016,.016,.021].map(dx=>
      new V(-x-pelvis.x+dx,y+pelvis.y,-z-pelvis.z)));
    const fit=guide.map(()=>({d:Infinity,at:new V(),weights:new V()}));
    const triangle=new T.Triangle(),point=new V(),normal=new V();
    for(let k=0;k<index.length;k+=3){
      const v=index[k];
      if(Math.abs(p.getX(v)-guide[0].x)>.12||p.getY(v)<1.16||p.getY(v)>1.54)continue;
      triangle.setFromAttributeAndIndices(p,v,index[k+1],index[k+2]);
      triangle.getNormal(normal);
      if(!normal.lengthSq())continue;
      for(let j=0;j<guide.length;j++){
        const q=fit[j],g=guide[j];
        triangle.closestPointToPoint(g,point);
        const d=point.distanceToSquared(g);
        if(d>=q.d)continue;
        const edge=j%4===0||j%4===3;
        q.d=d;q.face=k;q.at.copy(point).addScaledVector(normal,edge?-.001:.007);
        triangle.getBarycoord(point,q.weights);
      }
    }
    const line=fit.map(({at,face,weights})=>{
      const w={};
      for(let k=0;k<3;k++){
        const v=index[face+k]*4;
        for(let i=v;i<v+4;i++){
          const id=skinIndex.array[i];
          if(skinWeight.array[i])w[id]=(w[id]||0)+weights.getComponent(k)*skinWeight.array[i];
        }
      }
      const ids=Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,4);
      const mix=ids.map(id=>Math.round(w[id]));
      mix[0]+=255-mix.reduce((sum,v)=>sum+v,0);
      return {p:[-at.x-pelvis.x,at.y-pelvis.y,-at.z-pelvis.z],ids,mix};
    });
    return {line,rows:path.map((_,j)=>line.slice(j*4,j*4+4).map(v=>v.p))};
  }

  function chestStraps(b,i,bone,surface,geometry,pelvis){
    b.on(bone('Spine02'));
    const dark=0x2f302a,col=[0x746347,0x525451,0x67543a,0x58543b][i];
    for(const s of [-1,1]){
      // Lie on the bib between the buckles, round the shoulder and return
      // to the pack. The left shoulder on this rig sits slightly higher.
      if(!strapsBySide.has(s)){
        const guide=[[.105,.255],[.101,.283],[.099,.312],[.1,.331],[.099,.358],
          [.103,.377],[.109,.399],[.112,.418]].map(([x,y])=>[s*x,y,surface(s*x,y,-1)-.011]);
        const rise=s<0?.008:0;
        for(const [y,z] of [[.443,-.077],[.47,-.053],[.493,-.019],[.507,.02],[.5,.055],[.482,.085],[.453,.114]])
          guide.push([s*.116,y+rise,z]);
        for(const [x,y] of [[.108,.42],[.099,.385],[.084,.345],[.076,.298],[.069,.257]])
          guide.push([s*x,y,surface(s*x,y,1)+.009]);
        strapsBySide.set(s,fitStrap(guide,geometry,pelvis));
      }
      const {line,rows}=strapsBySide.get(s),start=b.count;
      b.panel(rows,[0,1,-.35],col,3,(j,k)=>k%3?1+.115*Math.sin(j*1.72+k):.38);
      for(let j=0;j<line.length;j++)b.sew(start+j,start+j+1,line[j]);
      for(const j of [1,5,7,16,18]){
        const [x,y,z]=rows[j][1].map((v,k)=>(v+rows[j][2][k])*.5),from=b.count;
        const dir=j<8?-1:1;
        b.box(x,y,z+dir*.005,.048,.014,.014,j===5||j===16?dark:col,3,-dir*.39,-dir*s*.18,-s*.11);
        if(j===5)b.box(x,y,z-.013,.027,.006,.005,0x8e846b,0,.35,s*.18);
        b.sew(from,b.count,line[j*4+1]);
      }
    }
  }
