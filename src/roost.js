// Corvids settle on the scanned height of the actual cut bank. Only a
// startled flock animates. Its articulated bodies, pinions and tails share
// one vertex buffer and one draw, with no shadow map or texture passes.
function createRoosts(root,ground){
  const specs=[
    [[-2.3,8.06,1.04],[-1.2,8.11,-1.1],[.1,7.96,1.91],[.92,8.1,-1.89]],
    [[2.2,-8.08,-1.3],[1.1,-8.13,1.83],[-.2,-7.98,-1.12]],
  ];
  const groups=specs.map((sites,id)=>{
    const birds=sites.map(([x,z,yaw],i)=>({
      x,z,yaw,y:4.15-ground.shot(x,4.15,z,0,-1,0,5),
      delay:[.09,.263,0,.408][i],size:[.99,1.1,.93,1.06][i],
      course:[1.88,-1.17,1.21,-1.92][i]+id*.2,bank:[.41,-.26,-.5,.25][i]
    }));
    const g=new THREE.BufferGeometry();
    const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    mesh.name='Rooks '+id;mesh.frustumCulled=false;root.add(mesh);
    const focus=birds[1];
    const group={mesh,birds,id,x:focus.x,z:focus.z,at:-1,drawn:false};
    const points=[],tint=[],faces=[];
    let buf,idx,baseX,baseY,baseZ,sn,cs,sa,ca,sb,cb,scale;
    function vertex(x,y,z,t){
      const u=cb*x-sb*y,v=sb*x+cb*y;
      const h=ca*v+sa*z,w=ca*z-sa*v;
      const a=baseX+(sn*w+cs*u)*scale,b=baseY+h*scale,c=baseZ+(cs*w-sn*u)*scale;
      if(!buf){points.push(a,b,c);tint.push(.85*t,.94*t,t*1.06)}
      else{buf[idx*3]=a;buf[idx*3+1]=b;buf[idx*3+2]=c}
      return idx++;
    }
    function quad(a,b,c,d){if(!buf)faces.push(a,b,c,c,d,a)}
    function spindle(z,y,length,height,width,slope,tone){
      let start=idx;
      for(let j=0;j<=5;j++){
        const u=-Math.cos(j*Math.PI/5),r=Math.sin(j*Math.PI/5);
        for(let k=0;k<8;k++){
          const v=Math.sin(k*Math.PI/4);
          vertex(width*r*Math.cos(k*Math.PI/4),y+height*v*r+u*slope,z+length*u,tone*(.67+.4*v));
          if(!buf&&j){
            const a=start+(j-1)*8+k,b=start+(j-1)*8+(k+1)%8;
            quad(a,b,b+8,a+8);
          }
        }
      }
    }
    function pose(b,t){
      const time=Math.max(0,t-b.delay),open=smoothStep(time,0,.125),lift=smoothStep(time,.015,.195);
      const flight=time*Math.min(1,.47+1.35*time),angle=b.course+.45*b.bank*time;
      const wing=(time*(29/b.size-4*smoothStep(time,.4,1.2)));
      const flap=Math.sin(wing*.95-.46),wrist=Math.sin(wing*.95-1.02);
      const yaw=mix(b.yaw,angle,open),pitch=mix(.48,.26+.075*flap,open)-.226*smoothStep(time,.2,.92);
      const bank=b.bank*lift*Math.sin(time*3.85);
      scale=b.size;sn=Math.sin(yaw);cs=Math.cos(yaw);sa=Math.sin(pitch);ca=Math.cos(pitch);sb=Math.sin(bank);cb=Math.cos(bank);
      baseX=b.x+Math.sin(angle)*flight*4.86;
      baseY=b.y+.162*scale+flight*(3.44+.47*b.bank)+.036*lift*flap-.037*(open-lift);
      baseZ=b.z+Math.cos(angle)*flight*4.86;
      spindle(.005,0,.163,.073,.068,.015,.021);
      spindle(.135,.056-.029*open,.073,.057,.055,.004,.016);
      // Flat chisel bill and two fine legs that tuck against the belly.
      const h=.057-.032*open;
      let j=vertex(-.022,h,.168,.013);
      vertex(0,h+.023,.174,.027);vertex(.022,h,.168,.012);vertex(0,h-.034,.251,.009);
      quad(j,j+1,j+2,j+3);
      for(let side=-1;side<=1;side+=2){
        j=vertex(side*.016,-.046,-.006,.01);
        vertex(side*.026,-.046,-.006,.012);
        vertex(side*.027,-.16+.101*open,-.044-.08*open,.01);
        vertex(side*.021,-.16+.101*open,-.04-.08*open,.009);
        quad(j,j+1,j+2,j+3);
        j=vertex(0,.011,-.06,.019);vertex(.027*side,.009,-.066,.015);
        vertex((.053+.059*open)*side,-.009,-.237,.017);
        vertex(0,-.012,-.27,.012);
        quad(j,j+1,j+2,j+3);
        // Elbow rises ahead of the carpal joint. The outer flight
        // feathers lag, spread on the downstroke and fold on recovery.
        const half=.083+.153*open,top=.04+open*(.065+.158*flap),w=.022-.035*open;
        const curl=open*(.29+.84*wrist),outer=half+.225*Math.cos(curl)*open;
        const tip=top+.225*Math.sin(curl)*open;
        j=vertex(.031*side,.03,.077,.023);
        vertex(half*side,top,w+.093,.039);
        vertex((half-.016)*side,top-.054,w-.099,.022);
        vertex(.049*side,.007,-.135,.016);
        quad(j,j+1,j+2,j+3);
        for(let k=0;k<7;k++){
          const u=k/7,v=u+1/7,span=.86+.14*Math.sin(.68+k*.6)-.055*k;
          const z=mix(-.215,.071-.184*u,open);
          const x=mix(half,outer,span)-.02*(1-open);
          const y=mix(top,tip,span)-.043*u;
          j=vertex((half-.017*u)*side,top-.054*u,w+.093-.192*u,.028-.001*k);
          vertex(x*side,y,z,.019);
          vertex((x-.017*open)*side,y-.006,z-.017-.009*open,.013);
          vertex((half-.017*v)*side,top-.054*v,w+.093-.192*v,.017);
          quad(j,j+1,j+2,j+3);
        }
      }
    }
    idx=0;
    for(const b of birds)pose(b,0);
    buf=new Float32Array(points);
    g.setAttribute('position',new THREE.BufferAttribute(buf,3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));g.setIndex(faces);
    group.pose=t=>{
      idx=0;
      for(const b of birds)pose(b,t);
      g.attributes.position.needsUpdate=true;
    };
    return group;
  });
  function reset(){
    for(const g of groups){
      if(g.drawn)g.pose(0);
      g.at=-1;g.drawn=false;g.mesh.visible=true;
    }
  }
  function release(id,at){
    const b=groups[id];
    if(!b||b.at>=0)return;
    b.at=at;
    const ear=soundListener(),d=dist(ear,b);
    if(d>26||downTime>=0)return;
    const pan=stereo(b),k=1/(1+.091*d),loud=plan.sees(ear,b,1.48,b.birds[1].y+.22);
    const rate=id?1.154:.978;
    play('roost',k*(loud?1.18:.52),rate,0,2.77,pan,.015,loud?12500:1800,pan*.38+.22);
    play('roost',k*(loud?.46:.23),id?.91:1.018,2.8,id?.66:1.91,pan*.75,.21,loud?7200:2100,-.17);
    if(player.hp>0&&loud&&d<6.4){
      const scale=(1-.76*player.ads)*(1-.51*smoothStep(d,2.45,6.42));
      player.pitchV+=.48*scale;player.rollV-=.68*pan*scale;
    }
  }
  function sense(){
    if(score<.28)return;
    for(const b of groups){
      if(b.at>=0)continue;
      for(const a of squad){
        if(!a.hp||a.active===false)continue;
        const dx=a.x-b.x,dz=a.z-b.z;
        const reach=score-a.shotAt<.14?10.5:(b.id?4.18:5.14)-a.crouch*1.54;
        if(dx*dx+dz*dz>reach*reach)continue;
        release(b.id,score);
        if(lan.live)lan.flushBirds(b.id,score);
        break;
      }
    }
  }
  function draw(){
    for(const b of groups){
      if(b.at<0||!b.mesh.visible)continue;
      const t=Math.max(0,score-b.at);
      if(t>4.35)b.mesh.visible=false;
      else{b.pose(t);b.drawn=true}
    }
  }
  // Unlit feathers have to follow the hour by hand.
  const light=night=>{for(const {mesh} of groups)mesh.material.color.setScalar(night?.2:1)};
  return {reset,release,sense,draw,light};
}
