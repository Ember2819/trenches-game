  // The trim is continuous through the bays, including behind the
  // advertising frames. Survey the walls from the public side (+Z).
  function tiles(x,z,w,h,base=0,clad=MOSAIC){
    const across=Math.ceil(w/.78),up=Math.ceil(h/.72);
    for(let j=0;j<up;j++)for(let i=0;i<across;i++){
      panel(x+w*((i+.5)/across-.5),base+h*(j+.5)/up,z,w/across,h/up,0xd3cbbf,clad);
    }
    if(base)return;
    for(const [y,a,t] of [[.37,.74,teal],[.105,.21,coal],[.71,.05,gold],[2.43,.37,teal],[2.68,.036,gold]])
      panel(x,y,z+.009+y*.001,w,a,t,MOSAIC);
    box(x,.773,z+.018,w,.065,.063,iron);
  }
  function wall(x,z,w,d,h,base=0){
    block(x,z,w,d,h,base);
    floor.occlusion.add(x,z,w,d,h+base,base);
    if(base>0)top(x,base,z,-w,d,0x99978f,CEMENT);
    for(const s of sides){
      place(x,z+d/2*s,s>0?0:pi,()=>tiles(0,0,w,h,base));
      place(x+w/2*s,z,s*pi/2,()=>tiles(0,0,d,h,base));
    }
  }
  function hanging(x,z,y,rect,w,h,back,roof=5.2){
    block(x,z,w,.13,h,y-h/2);
    box(x,y,z,w,h,.11,coal);
    for(const s of sides){
      rod([x+s*w*.37,y+h/2,z],[x+s*w*.37,roof,z],.017,iron,4);
      place(x,z,s>0?0:pi,()=>sign(s>0?rect:back||rect,0,y,.058,w-.045,h-.04,.59));
    }
  }
  function showcase(x,z,y,w,h,art){
    box(x,y,z+.04,w,h,.08,iron);
    box(x,y,z+.09,w-.045,h-.045,.028,chrome);
    box(x,y,z+.108,w-.061,h-.061,.011,coal);
    sign(art,x,y,z+.117,w-.112,h-.117,.49);
    lampAt(x,y,z+.35,art===MAP?coldLight:brassLight,.64,.15,3,.22,w);
  }
  function fluorescent(x,z,h,len,roof,on=true,backup=.09,tone=coldLight,power=5.1){
    box(x,h+.067,z,.29,.12,len+.1,iron);
    box(x,h+.017,z,.26,.06,len,chrome);
    if(on)lampAt(x,h-.14,z,tone,power,backup,7.7,len,.25);
    for(const s of sides){
      if(roof>h+.16)rod([x,h+.12,z+len*.39*s],[x,roof,z+len*.39*s],.014,iron,4);
      box(x+s*.059,h-.024,z,.084,.061,len-.08,on?tone:chrome,STEEL,on?(backup<.04?-2.9:2.8):0);
      box(x,h-.04,z+len*.485*s,.26,.045,.035,coal);
    }
  }
  function cable(a,b,dip,r,t=coal){
    const at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-4*u*(1-u)*dip,a[2]+(b[2]-a[2])*u];
    for(let j=0;j<6;j++)rod(at(j/6),at((j+1)/6),r,t,4);
  }
  // Twin rails below the nose and under the north inspection crossing.
  kind='tile';
  function pavement(x0,x1,z0,z1,y,t,m){
    const nx=Math.ceil((x1-x0)/.49),nz=Math.ceil((z1-z0)/.49),w=(x1-x0)/nx,d=(z1-z0)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)top(x0+(i+.5)*w,y,z0+(j+.5)*d,w,d,t,m);
  }
  for(const s of sides){
    pavement(s<0?-13.2:1.55,s<0?-1.55:13.2,-21,21,0,0xb0ae9f,STONE);
    for(let i=-13;i<10;i++){
      const z=i+.5;
      top(1.775*s,.003,z,.45,1,iron,STEEL);
      top(2.09*s,.006,z,.21,.993,0xffc116,CEMENT);
      top(2.284*s,.003,z,.058,1,enamel,STEEL);
      top(1.612*s,.006,z,.096,.98,enamel,CEMENT);
      for(let j=-1;j<=1;j++)top(2.09*s,.009,z+j*.3,.146,.036,0xb98414,STEEL);
    }
    box(1.66*s,-.55,-5.5,.22,1.1,31,coal,CEMENT);
  }
  pavement(-1.55,1.55,10,21,0,0xb0ae9f,STONE);
  pavement(-1.55,1.55,-21,-13,0,0x69645e,STEEL);
  box(0,-.55,-1.5,3.1,.11,23,iron,CEMENT);
  kind='solid';
  for(let i=-21;i<10;i++)for(const x of [-.765,.765]){
    box(x,i>=-13?-.75:-.038,i+.5,.084,.093,1,chrome);
    if(i>=-13)box(x,-.877,i+.5,.22,.17,1,coal);
  }
  for(let i=0;i<20;i++)box(0,-.067,-13.2-i*.4,3.03,.14,.379,iron);
  // Structural shell. Closing the boundary behind the arch also seals
  // sight and weapon traces at the spring line and above the tunnel.
  kind='wall';
  for(const s of sides)block(13.45*s,0,.5,42,8);
  block(0,21.25,26.4,.5,8);block(0,-21.25,26.4,.5,8);
  for(const s of sides){
    for(const [a,b] of [[-13.4,-12.1],[-9.1,-1.45],[1.45,9.55],[12.45,21]])
      wall(8.25*s,(a+b)/2,.5,b-a,3.74);
    for(const [a,b] of [[-12.1,-9.1],[-1.45,1.45],[9.55,12.45]]){
      wall(8.25*s,(a+b)/2,.5,b-a,1.01,2.73);
      place(8*s,(a+b)/2,-s*pi/2,()=>sign(s<0?board[1]:board[2],0,2.98,.021,1.95,.35,.59));
    }
    wall(s*10.6,15.75,4.8,.5,3.55);
    block(s*10.6,18.25,4.8,5.5,8);
    for(const [a,b] of [[1.9,3.45],[6.55,9.55],[12.05,13.2]])wall(s*(a+b)/2,-13.22,b-a,.44,3.56);
    wall(s*5,-13.22,3.1,.44,.86,2.7);
    place(5*s,-13,0,()=>sign(board[9],0,3,.035,1.85,.342,.49));
  }
  // Barrel vault with a rib every five metres. Tile coordinates use
  // arc length, including where the curve rolls overhead.
  const arc=(i,z,r=0)=>{
    const a=i*pi/24;
    return [-(8-r)*cos(a),3.6+(3.5-r)*sin(a),z];
  };
  const seams=[-13,-8,-3,2,7,12,17,21];
  for(let k=0;k<24;k++){
    for(let j=0;j<34;j++){
      const z=j-13;
      quad(arc(k,z),arc(k+1,z),arc(k+1,z+1),arc(k,z+1),0xc4bbaa,CEMENT,0,[k*.84,z,k*.84+.84,z+1]);
    }
    for(const z of seams){
      for(const side of sides){
        const f=z+.139*side,a=k+(side<0?1:0),b=2*k+1-a;
        quad(arc(a,f),arc(b,f),arc(b,f,.21),arc(a,f,.21),slate);
      }
      quad(arc(k,z-.14,.21),arc(k+1,z-.14,.21),arc(k+1,z+.14,.21),arc(k,z+.14,.21),iron);
      quad(arc(k,z-.047,.215),arc(k+1,z-.047,.215),arc(k+1,z+.047,.215),arc(k,z+.047,.215),0x90775b);
    }
  }
  block(0,4,16,34,.2,6.94);
  for(const s of sides){
    block(7.75*s,4,.5,34,.9,3.7);
    block(6.95*s,4,1.1,34,.9,4.53);
    block(5.4*s,4,2,34,.9,5.44);
    block(3.5*s,4,2,34,.72,6.26);
  }
  place(0,21,pi,()=>tiles(0,0,16,7.35));
  tiles(0,-13.03,16,4.2,3.5,CEMENT);
  block(0,-13.22,16,.42,4.2,3.5);
  for(const s of sides){
    for(const x of [7.64,7.82]){
      rod([x*s,3.42,-13],[x*s,3.42,21],.075,iron,8);
      rod([x*s,3.23,-13],[x*s,3.23,21],.043,0x99572c);
    }
    for(const [j,z] of seams.entries()){
      if(j===0||j===7)continue;
      const x=s*5;
      block(x,z,1.03,1.03,6.27);
      floor.occlusion.add(x,z,.886,0,4.35);floor.occlusion.add(x,z,0,.886,4.35);
      for(let i=0;i<4;i++)place(x,z,i*pi/2,()=>{
        tiles(0,.443,.886,4.35);
        panel(0,2.03,.455,.883,1.47,teal,MOSAIC);
        sign(parts[+(s>0)],0,2.05,.458,.59,.59,.14);
        panel(0,4.78,.444,.886,1.13,slate);
        for(const side of sides)panel(.391*side,2.75,.458,.039,3.54,0xdbb067);
      });
      for(const [y,w,h,c] of [[.151,1.04,.302,coal],[.338,.97,.072,iron],[1.23,.934,.065,gold],[2.844,.94,.08,gold],
        [4.18,.96,.14,iron],[4.34,1.08,.18,teal],[5.25,1.24,.22,iron],[5.47,1.52,.23,slate],[5.73,1.82,.31,iron]])
        box(x,y,z,w,h,w,c);
      box(x,6,z,1.32,.65,1.32,slate);
    }
    for(const z of [-10.5,-5.5,-.5,4.5,9.5,14.5,19]){
      fluorescent(s*3.23,z,3.95,3.7,6.82,z!==(s<0?-5.5:4.5),z===-.5||z===9.5?.18:.02,coldLight,5.42);
      if(z===-.5||z===9.5)flare(s*3.23,3.9,z,.066,.099,.115,.88);
      rod([s*3.23,4.14,z-2.45],[s*3.23,4.14,z+2.45],.048,iron);
      place(s*7.96,z,-s*pi/2,()=>{
        if(z===-.5||z===9.5||z===-10.5)return;
        const n=z===14.5?0:z===4.5?1:2;
        showcase(-1.25,0,1.58,1.23,1.83,posters[(n+(s<0))%3]);
        showcase(1.22,0,1.59,1.38,1.77,z===4.5||z===-5.5?MAP:posters[(n+2)%3]);
      });
    }
    for(const z of [-8,-3,2,7,12,17]){
      place(s*7.98,z,-s*pi/2,()=>{
        if(z!==12)sign(VESPER,0,2.43,.04,2.32,.456,.22);
        box(0,3.06,.083,.93,.14,.31,coal);
        box(0,3.01,.141,.79,.085,.24,0xffde90,STEEL,2);
        lampAt(0,2.77,.39,brassLight,1.88,.28,4.95,.15,.81);
      });
    }
    for(const z of [-3,7]){
      hanging(s*3.14,z,2.997,LED,2.13,.62,ENTRY);
      lampAt(s*3.14,2.92,z+.33,0xff710d,.6,.47,2);
    }
    for(const z of [-8,2])hanging(s*6.54,z,2.97,TRACK,2.25,.43,ENTRY);
  }
  hanging(0,14.74,3,TRACK,4.28,.734,ENTRY,7.15);
  hanging(0,10.18,4.28,VESPER,4.2,.88,VESPER,7.12);
  hanging(0,-12.85,3.95,VESPER,4.2,.88,VESPER,7.1);
  for(const s of sides)lampAt(0,5.35,s*10,brassLight,4,.1,6,1,2);
  // Arched support ribs are caught by grazing light from below.
  for(const z of [-8,-3,2,7,12,17])for(const s of sides){
    box(s*5,5.65,z,.69,.16,2.32,iron);
    for(const e of sides){
      lampAt(5*s,6.12,z+1.09*e,brassLight,1.02,.016,4.3,1,1);
      top(s*5,5.75,z+1.03*e,.45,.16,0xffba58,STEEL,-1.9);
    }
  }
