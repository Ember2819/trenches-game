function siteReceiver(mesh){
  return mesh.name!=='Blackpine treeline'&&!/ bulb |^glow |^print /.test(mesh.name);
}
// Reject stale UVs while authoring a level. Sample positions throughout
// the mesh so edits with identical vertex counts are caught as well.
function siteKey(mesh){
  const a=mesh.geometry.attributes.position.array;
  let code=a.length;
  const step=Math.max(1,Math.floor(a.length/127));
  for(let i=0;i<a.length;i+=step)code=Math.imul(code^Math.round(a[i]*1000),16777619);
  return mesh.name+' '+code;
}
