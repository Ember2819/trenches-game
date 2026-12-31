// Fire through the same cover index as live rounds, then replay the hit
// using only its network coordinates. Each position aims at a different
// scanned surface. No special draw mesh or collision proxy in this test.
window.checkEquipment=()=>{
  const targets=[
    [['divider','stone',12.211,19.977,-.53,-1,.43,1.13]],
    [['trunk','wood',-1,-1,1,.53,.62,1.1],['water','plastic',5.22,17.98,1,-.58,.39,.79]],
    [['tyre','rubber',4.858,16.49,.3,1,.52,1.24],['box','paper',3.203,16.843,-.4,1,.43,1.17]],
    [['suitcase','cloth',-1,2.55,1,.11,.54,1.14],['wet','plastic',-4.1,7.28,.81,.72,.4,1.36],
      ['extinguisher','metal',-.962,6.37,1,-.11,.37,.98]],
    [['chest','wood',-3.6,9.43,.42,1,.51,1.47],['bottle','metal',-8.6,9.81,.34,1,.48,1.47]],
    [['hydrant','metal',5,11,-1,.49,.28,1.38]]
  ][theatre];
  const floor=map.floors[level],V=THREE.Vector3;
  const marks=scene.getObjectByName('Equipment marks'),sparks=scene.getObjectByName('Sparks and tracers');
  const p=marks.geometry.attributes.position,tri=new THREE.Triangle(),nearest=new V();
  for(const [name,surface,x,z,dx,dz,h,d] of targets){
    const check=(v,s)=>{if(!v)throw Error(locations[theatre].name+' '+name+' '+s)};
    const dist=b=>(b.x-x)**2+(b.z-z)**2;
    const prop=floor.scenery.items.filter(b=>b.name===name).sort((a,b)=>dist(a)-dist(b))[0];
    check(prop.surface===surface,'material');
    const aim=prop.center.clone();
    aim.y=prop.y+h*prop.box.getSize(new V()).y;
    const dir=new V(-dx,-.22,-dz).normalize(),eye=aim.clone().addScaledVector(dir,-d);
    const ray=[...eye.toArray(),...dir.toArray()],face={normal:new V()};
    resetEffects();
    composeView([eye.x,eye.z,Math.atan2(-dir.x,-dir.z),Math.asin(dir.y),level,25,eye.y-1.57],false);
    const t=plan.shot(...ray,d+.5,false,face);
    check(t<d+.5&&face.prop===prop,'first surface '+face.kind+' '+face.prop?.name);
    check(prop.detail===2&&face.offset>=0&&face.offset<prop.high.length,'triangle');
    const point=eye.clone().addScaledVector(dir,t);
    const seed=_seed;
    for(const local of [true,false]){
      impact(...point.toArray(),false,true,...dir.toArray(),local?face:undefined);
      effects(STEP);shotFX.equipmentHits.select();
      check(sparks.visible===(surface==='metal'),'spark selection');
      const count=marks.geometry.drawRange.count;
      check(marks.visible&&count>0&&count%3===0&&count<=108,'mark count '+count);
      let gap=Infinity;
      for(let i=0;i<count;i+=3){
        tri.setFromAttributeAndIndices(p,i,i+1,i+2);
        gap=Math.min(gap,tri.closestPointToPoint(point,nearest).distanceTo(point));
      }
      check(gap<.001,'missing centre '+gap);
      prop.detail=1;shotFX.equipmentHits.select();
      check(!marks.visible,'floating on coarse geometry');
      prop.detail=2;shotFX.equipmentHits.select();
      check(marks.visible,'mark lost');
      check(t===plan.shot(...ray,d+.5),'collision changed');
      resetEffects();
      check(!marks.visible&&!marks.geometry.drawRange.count,'reset');
    }
    check(_seed===seed,'simulation randomness');
  }
  return targets.map(t=>t[0]);
};
true
