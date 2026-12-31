// Two displays directly on the existing angled coaming. Both halves share
// one texture and one draw. Redraw the gauges at instrument refresh rate.
function makePanel(){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=128;
  const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  const geometry=new T.BufferGeometry();
  const positions=[],uv=[],indices=[];
  for(let side=0;side<2;side++){
    const x=.627+(side?1:-1)*.162;
    // The bezel belongs to the fixed cockpit. Only the two active LCDs
    // cover its standby markings while this player has the controls.
    const face=positions.length/3;
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const v=.086*t;
      positions.push(x+.113*s,1.834+v*.974,-3.072-v*.228);
      uv.push((side+.5+s*.5)*.5,.5+t*.5);
    }
    indices.push(face,face+1,face+2,face,face+2,face+3);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const panel=new T.Mesh(geometry,new T.MeshBasicMaterial({map:tex,fog:false}));
  panel.name='Flight instruments';panel.frustumCulled=false;
  bird.root.add(panel);
  let tick=-1;
  const white='#d2eee2',green='#68dea1',amber='#fbc36b';
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  function label(word,x,y,size=14,color=white){
    c.font='bold '+size+'px monospace';c.fillStyle=color;c.fillText(word,x,y);
  }
  function paint(t,state,dx,dy,dz,pad){
    if(tick===Math.floor(t*12))return;
    tick=Math.floor(t*12);
    const height=state.y-sea,course=(Math.round(-state.yaw*180/PI)%360+360)%360;
    c.textAlign='center';
    rect(0,0,384,128,'#081011');
    for(const x of [6,186,198,378])for(const y of [6,122]){
      c.fillStyle='#555952';c.beginPath();c.arc(x,y,3,0,PI*2);c.fill();
      rect(x-2,y-1,4,1,'#202622');
    }
    c.save();c.beginPath();c.rect(29,21,134,86);c.clip();
    c.translate(96,64);c.rotate(state.bank);c.translate(0,state.tilt*164);
    rect(-120,-140,240,140,'#306a92');rect(-120,0,240,140,'#835c40');
    rect(-120,-1,240,2,white);
    for(let j=-4;j<=4;j++)if(j){
      const length=j%2?14:28;
      rect(-length/2,j*15,length,2,white);
    }
    c.restore();
    for(const s of [-1,1]){
      rect(96+21*s-12,63,24,3,amber);
      rect(96+9*s-1,63,3,8,amber);
    }
    label(String(course).padStart(3,'0')+'°',96,16,17);
    label(Math.round(Math.hypot(dx,dz)*1.944)+' KT',46,123,15,green);
    label(Math.round(height*3.28)+' FT',146,123,15,green);
    label(pad.name,288,21,18,green);
    label(Math.round(dist(pad,state))+' M',288,116,17,green);
    for(let i=0;i<24;i++){
      c.save();c.translate(288,63);c.rotate(i*PI/12);
      rect(-1,-36,2,i%3?4:9,white);c.restore();
    }
    c.save();c.translate(288,63);c.rotate(wrap(state.yaw-angle(state,pad)));
    rect(-2,-23,4,40,amber);
    for(const s of [-1,1]){
      c.save();c.translate(0,-23);c.rotate(.55*s);rect(-2,0,4,17,amber);c.restore();
    }
    c.restore();
    label('V/S',353,42,13);label(Math.round(dy*3.28),353,61,16,green);
    label('ASL',223,42,13);label(Math.round(height),223,61,16,green);
    tex.needsUpdate=true;
  }
  return {panel,paint};
}
