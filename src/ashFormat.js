// Lighting uses the same spatial batches at export and in the game. A small
// signature prevents using a previous set of shadows after terrain edits.
function ashTileKey(mesh){
  if(!/^(mud|earth|sack|timber|debris|Pines) /.test(mesh.name))return 0;
  const v=mesh.geometry.attributes.position;
  let h=2166136261;
  for(let i=0;i<mesh.name.length;i++)h=Math.imul(h^mesh.name.charCodeAt(i),16777619);
  for(let j=0;j<=16;j++){
    const i=Math.floor((v.count-1)*j/16);
    h=Math.imul(h^Math.round(v.getX(i)*128),16777619);
    h=Math.imul(h^Math.round(v.getY(i)*128),16777619);
    h=Math.imul(h^Math.round(v.getZ(i)*128),16777619);
  }
  return (h^v.count)>>>0||1;
}
