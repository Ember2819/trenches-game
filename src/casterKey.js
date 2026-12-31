// Stable across reloads and WebGL restores. Geometry IDs alone depend on
// compile order and which operator was first to pick up a particular gun.
function casterKey(g){
  if(!g.index||g.index.count<900||g.attributes.position.count>=65535)return 0;
  const index=g.index.array;
  // A low-detail outfit shares the full vertex buffer but its indices
  // never reference the cosmetic trim appended after the bake.
  let h=Math.imul(index.length,16777619)^(g.casterVertices??g.attributes.position.count);
  for(let j=0;j<19;j++){
    const i=index[Math.floor((index.length-1)*j/18)];
    h=Math.imul(h^i,16777619);
  }
  return h>>>0||1;
}
