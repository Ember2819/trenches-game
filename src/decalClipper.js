// Clip a triangle against a shallow oriented box. A boot track can cross
// uneven boards and a chip can wrap around an edge without filling holes.
// Each plane can add one vertex. Reuse both polygon buffers between calls.
function createDecalClipper(){
  const V=THREE.Vector3,point=new V();
  const polygon=()=>Array.from({length:10},()=>new V());
  let poly=polygon(),scratch=polygon();
  function clip(n,axis,sign){
    let k=0;
    let prev=poly[n-1],d=sign*prev.getComponent(axis)-1;
    for(let i=0;i<n;i++){
      const p=poly[i],e=sign*p.getComponent(axis)-1;
      if((d>0)!==(e>0))scratch[k++].lerpVectors(prev,p,d/(d-e));
      if(e<=0)scratch[k++].copy(p);
      prev=p;d=e;
    }
    const t=poly;poly=scratch;scratch=t;
    return k;
  }
  function polygonAt(a,b,c,hit,across,along,normal,w,h,d){
    for(let i=0;i<3;i++){
      point.subVectors(i===0?a:i===1?b:c,hit);
      poly[i].set(point.dot(across)/w,point.dot(along)/h,point.dot(normal)/d);
    }
    let n=3;
    for(let axis=0;axis<3&&n>=3;axis++){
      n=clip(n,axis,1);
      if(n>=3)n=clip(n,axis,-1);
    }
    return n;
  }
  return {polygonAt,get vertices(){return poly}};
}
