// Draw identical world poses with and without terrain culling. Read the
// scene before the lens pass so grain and resampling cannot hide missing pixels.
window.checkFieldVisibility=(samples=110,strict=true)=>{
  const restore={...selection},old=_muted,oldSeed=_seed,dark=afterDark.value;
  let gate,begin,end;
  const shots=[
    [0,18,0],[-.41,15.6,.032],[0,13.68,0],[0,10.6,1.49],[-2.94,10.62,.57],
    [-4.67,7.63,-1.36],[-4.06,3.79,-.41],[-.77,3.72,-.52],[4,-.8,-.4],
    [3.7,-1.72,2.4],[5.37,-1.63,-2.56],[.18,-5.1,.84],[-3.9,-5.1,.26],
    [-3.34,-11.2,-3.1],[-2.54,-14.8,.17],[-8.45,11.27,.06],[-6.8,10.2,-1.15],
    [-4.6,-13.83,-1.3],[.73,18,.64],[12.41,13.78,.9],[12,1.37,1.2],
    // Galleries, their doorways, both shafts and the ground above them.
    [16.5,8.5,0],[16.5,8.5,3.14],[12.5,13,1.57],[13.4,12.2,.6],[7,16.5,-1.57],[5.2,16.4,1.5],[3.2,16.3,1.57],[2,16.3,-1.5],[1.1,16.4,-1.57],
    [.6,17.2,-1.2],[5.6,11.6,0],[5.6,11.2,3.1],[5.2,9.9,3.2],[14.4,2.8,1.57],[13.2,2.9,-1.57],[16.9,16.9,-1.57],[18.4,16.9,1.57],[18.6,16.6,1.2],
    [-16.5,-8.5,3.1],[-12.4,-12.6,2.2],[-16.6,-14,0],[16.4,12.6,3.14,1.05],[16.4,15.9,0,1.05],
    [19.9,16.9,1.57,4.2],[20.3,15.1,2.2,4.2],[17.1,14.7,3.6,4.2],[12.6,20,.4,4.2],[2.9,14.8,-.9,4.2],[-19.8,-17,-1.4,4.2],
    [-20,-18,3.7],[-19,20,.66],[18,-18,-2.8]
  ];
  let failures=[],peak=0,changed=0,total=0,reduced=0,pre=0,post=0,probes=0,sectionTime=0;
  try{
    _seed=832;_muted=_inStep=true;releaseButtons();renderer.setAnimationLoop(null);
    chooseOperation(BREAKTHROUGH,ASHLINE);setDeployment(false);reset();state='playing';
    const {width:w,height:h}=target,A=new Uint8Array(w*h*4),B=new Uint8Array(A.length);
    gate=outdoors.visibility;begin=gate.begin;end=gate.end;
    const world=scene.getObjectByName('Ashline');
    // Ash falls through the roof of a gallery only when nothing is culled.
    world.getObjectByName('Falling ash').visible=false;
    const mesh=world.children.filter(m=>m.isMesh&&m.geometry.index);
    const fill=b=>renderer.readRenderTargetPixels(target,0,0,w,h,b);
    for(let i=0;i<samples;i++){
      const at=i<shots.length?shots[i]:[sampleSeed(i*11+7)*41-20.5,sampleSeed(i*2931+83)*41-20.5,sampleSeed(i*335+63)*6.28];
      const {x,z}=at[3]>3?{x:at[0],z:at[1]}:plan.snap({x:at[0],z:at[1]}),yaw=at[2];
      const pitch=i<shots.length?-.125:.32-sampleSeed(i*30+88)*.8;
      if(i===Math.floor(samples*.71))setDeployment(true);
      const deep=map.floors[0].under(x,z)>0,h0=at[3]||(deep?[1.47,.99,1.53,1.62,1.3,1.45,.8,1.86,1.06]:[1.47,.99,1.53,1.62,2.1,1.45,.23,2.68,1.06])[i%9];
      score=player.time=3+i*.021;
      Object.assign(player,{x,z,yaw,pitch,y:0,ads:+(i%5===2)});rememberPose(player);
      draw(.017,1);
      camera.position.set(x,h0,z);camera.rotation.set(pitch,yaw,.135*Math.sin(i),'YXZ');
      camera.updateMatrixWorld();weapons.visible=false;
      const indices=mesh.map(m=>[m.visible,m.geometry.index,m.geometry.drawRange.start,m.geometry.drawRange.count]);
      gate.begin=gate.end=()=>{};
      if(renderer.shadowMap.needsUpdate)renderLayers();
      renderLayers();pre+=renderer.info.render.triangles;fill(A);
      gate.begin=cam=>{const t=performance.now();begin(cam);sectionTime+=performance.now()-t};gate.end=end;
      renderLayers();post+=renderer.info.render.triangles;fill(B);
      mesh.forEach((m,j)=>{
        const [visible,index,start,count]=indices[j],g=m.geometry;
        if(visible!==m.visible||index!==g.index||start!==g.drawRange.start||count!==g.drawRange.count)
          throw Error('Visibility leaked after pass '+m.name);
      });
      let n=0,largest=0,px=0;
      for(let j=0;j<A.length;j+=4){
        const delta=Math.max(Math.abs(A[j]-B[j]),Math.abs(A[j+1]-B[j+1]),Math.abs(A[j+2]-B[j+2]));
        if(delta>largest){largest=delta;px=j>>2}
        if(delta>2)n++;
      }
      probes++;total+=w*h;peak=Math.max(peak,largest);changed+=n;
      if(n>5)failures.push([i,n,largest,px%w,(px/w)|0,x,z]);
    }
    reduced=1-post/pre;
    if(strict&&(reduced<.025||changed>total*.000005||failures.length))
      throw Error('Colour culling '+JSON.stringify({reduced,changed,failures:failures.slice(0,4)}));
    return {probes,changed,total,peak,failures:failures.slice(0,8),saved:+reduced.toFixed(3),
      before:Math.round(pre/probes),after:Math.round(post/probes),us:Math.round(sectionTime*1000/probes)};
  }finally{
    scene.getObjectByName('Falling ash').visible=true;
    if(gate){gate.begin=begin;gate.end=end}
    Object.assign(selection,restore);_muted=old;_inStep=false;
    setDeployment(dark);reset();_seed=oldSeed;show('title');
  }
};
