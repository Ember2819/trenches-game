// Reduce only the colour pass. Keep complete static geometry for collision,
// reflections and sun shadows. All eligible meshes are in world coordinates.
function buildFieldVisibility(earth){
  const batches=[],gates=[],projected=[],testView=new THREE.Frustum(),vp=new THREE.Matrix4();
  const hidden=[],body=new THREE.Box3();
  const {floor,root}=earth,cuts=mapCuts(),banks=mapScreens(),lining=mapScreens();
  let screens;
  // The sloping quads closing the dug edges sit 13 to 29 cm back.
  // Looking through a mouth from below is handled by the portals.
  for(const {x,z,X,Z,nx,nz,under} of floor.backing){
    if(under)lining.add((x+X)*.5,(z+Z)*.5,Math.abs(X-x),Math.abs(Z-z),2.5,-.4);
    else banks.add((x+X)*.5-.21*nx,(z+Z)*.5-.21*nz,Math.abs(X-x),Math.abs(Z-z),2.39,-.15,nx||nz,.081);
  }
  // Doorways between the open trenches and the galleries. From one side,
  // nothing on the other can be drawn except through one of these.
  const doors=floor.mouths.map(m=>({m,alongZ:!m.nx,at:m.nx?m.x:m.z,l:0,r:0,up:0,down:0,sign:0,depth:0,open:false}));
  let inside=false,active=false;
  for(const s of floor.curtains||[])gates.push({...s,depth:0,sign:0,l:0,r:0,up:0,down:0});
  for(const m of root.children){
    const g=m.geometry,kind=m.name.split(' ')[0];
    if(!m.isMesh||!g.index||
      !['earth','debris','sack','Pines','Twigs','Ash','mud','timber','Standing','Broken','Hazy','Dressing'].includes(kind))continue;
    if(!g.boundingBox)g.computeBoundingBox();
    if(!g.boundingSphere)g.computeBoundingSphere();
    // The floor runs on under every threshold, so it belongs to both.
    m.userData.under=kind==='mud'||kind==='Dressing'?null:/ under/.test(m.name);
    // A ridge strip spans 136 triangles. Four sections give the banks
    // a chance to hide the far slopes. Allow for the shader widening
    // the line of a twig towards the screen edge.
    if(kind==='Twigs')cuts.prepare(m,128,.25);
    else if(!m.material.transparent&&['earth','debris','sack','Pines','mud','timber','Dressing','Ash'].includes(kind))
      cuts.prepare(m,kind==='mud'?48:kind==='Ash'?34:kind==='debris'?192:96);
    batches.push(m);
  }
  // A rectangle casts a convex volume behind it. Project all corners of
  // the tested box onto the same rectangle by taking slope extrema over
  // its near and far depths. Gaps between sections are never filled in.
  let x,y,z;
  function blocked(b){
    const lo=b.min,hi=b.max;
    if(hi.y>Math.max(2.46,y))return false;
    for(let i=0;i<projected.length;i++){
      const s=projected[i],axis=s.alongZ;
      const near=s.sign>0?(axis?lo.z-z:lo.x-x):(axis?z-hi.z:x-hi.x);
      if(near<=s.depth)continue;
      const far=s.sign>0?(axis?hi.z-z:hi.x-x):(axis?z-lo.z:x-lo.x);
      if(hi.y-y>=s.up*(s.up<0?far:near)||lo.y-y<=s.down*near)continue;
      if((axis?lo.x-x:lo.z-z)<=s.l*(s.l>0?far:near))continue;
      if((axis?hi.x-x:hi.z-z)>=s.r*(s.r<0?far:near))continue;
      return true;
    }
    return false;
  }
  const LOOSE=.55,sill=new THREE.Box3();
  // Can any part of the opening be seen past the walls in between?
  function reachable(m){
    for(let i=-4;i<=4;i++){
      // Aim for the near face of the frame, which stands out from the wall.
      const s=i*.21*m.w/1.4,k0=inside?-LOOSE:LOOSE,dx=m.x+m.nx*k0+m.nz*s-x,dz=m.z+m.nz*k0+m.nx*s-z;
      const d=Math.hypot(dx,dz),k=1/Math.max(.01,d);
      if(plan.trace(x,Math.min(y,1.9),z,dx*k,0,dz*k,d)>d-.3)return true;
    }
    return false;
  }
  function lookThrough(){
    let any=false;
    for(const d of doors){
      const {m}=d,delta=d.at-(d.alongZ?z:x),across=(d.alongZ?m.x:m.z)-(d.alongZ?x:z);
      const depth=Math.max(.12,Math.abs(delta)-LOOSE),half=m.w/2+LOOSE;
      sill.min.set(m.x-(m.nx?LOOSE:half),-.4,m.z-(m.nx?half:LOOSE));sill.max.set(m.x+(m.nx?LOOSE:half),2.75,m.z+(m.nx?half:LOOSE));
      // Standing in it, or with it to one side, everything is through it.
      d.within=Math.abs(delta)<1.5&&Math.abs(across)<half+.5;
      d.open=d.within||testView.intersectsBox(sill)&&!blocked(sill)&&(y>2.2||reachable(m));
      // Which way the far side lies from here.
      d.sign=Math.sign(delta)||1;d.depth=depth;
      const back=Math.abs(delta)+LOOSE,wide=(v,most)=>v/(v>0===most?depth:back);
      d.l=wide(across-half,false);d.r=wide(across+half,true);d.up=wide(2.75-y,true);d.down=wide(-.4-y,false);
      any||=d.open;
    }
    return any;
  }
  // The frame has thickness. Its slopes are the widest over all of it.
  function through(b){
    const lo=b.min,hi=b.max;
    for(const d of doors){
      if(!d.open)continue;
      if(d.within)return true;
      const axis=d.alongZ,far=d.sign>0?(axis?hi.z-z:hi.x-x):(axis?z-lo.z:x-lo.x);
      if(far<d.depth)continue;
      const near=Math.max(d.depth,d.sign>0?(axis?lo.z-z:lo.x-x):(axis?z-hi.z:x-hi.x));
      if((axis?lo.x-x:lo.z-z)>d.r*(d.r>0?far:near)||(axis?hi.x-x:hi.z-z)<d.l*(d.l<0?far:near))continue;
      if(lo.y-y>d.up*(d.up>0?far:near)||hi.y-y<d.down*(d.down<0?far:near))continue;
      return true;
    }
    return false;
  }
  // Birds, ash in the air and the rest of what only the open sky holds.
  const airy=root.children.filter(m=>/^(Rooks|Netting|Vegetation|Smoulder|Falling|Standing water)/.test(m.name)&&!batches.includes(m));
  function visible(b,m){
    return testView.intersectsBox(b)&&screens.clear(b)&&(m.userData.under!==!inside||through(b));
  }
  function begin(cam){
    active=true;
    const eye=cam.position;
    x=eye.x;y=eye.y;z=eye.z;
    cam.updateMatrixWorld();
    testView.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    projected.length=0;
    for(const s of gates){
      const delta=s.middle-(s.alongZ?z:x),d=Math.abs(delta),across=s.alongZ?x:z;
      // A falling camera can come to rest inside low loose spoil.
      // Let the actual depth buffer resolve that first-person view.
      if(d<.13||d>24||y<.67)continue;
      s.depth=d;s.sign=delta>0?1:-1;
      s.l=(s.left-across)/d;s.r=(s.right-across)/d;
      s.up=(s.top-y)/d;s.down=(-.108-y)/d;
      projected.push(s);
    }
    inside=y<2.2&&floor.under(x,z)>0;
    screens=inside?lining:banks;screens.project(eye);
    if(!lookThrough()&&inside)for(const m of airy)if(m.visible){m.visible=false;hidden.push(m)}
    for(const m of batches){
      const box=m.geometry.boundingBox;
      if(m.visible&&(!testView.intersectsBox(box)||blocked(box)||!m.material.transparent&&!screens.clear(box)||m.userData.under===!inside&&!through(box)||!cuts.select(m,visible))){
        m.visible=false;hidden.push(m);
      }
    }
    // The moving shadow and animation have already run. Keep elbows, the
    // carried weapon and a whole stride inside the operator's tested box.
    for(const a of actors){
      const m=a.model.root;
      if(!m.visible||!a.hp||a.riseTime>0||a.death>0||a.y>0)continue;
      const p=m.position;
      body.min.set(p.x-1.02,p.y-.055,p.z-1.02);
      body.max.set(p.x+1.02,p.y+2.06-.24*a.crouch,p.z+1.02);
      if(blocked(body)){m.visible=false;hidden.push(m)}
    }
  }
  function clear(b,item){
    return !active||(!blocked(b)&&screens.clear(b)&&(item.under===inside||through(b)));
  }
  function end(){
    active=false;
    cuts.restore();
    for(const m of hidden)m.visible=true;
    hidden.length=0;
  }
  return {begin,end,clear,get inside(){return inside}};
}
