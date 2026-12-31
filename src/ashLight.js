/*@@include(ashFormat.js)*/
// One byte per vertex for open sky, a finer contact layer at boot height,
// and a small volume of light through which operators can move. The rays
// are cast by tools/bake-ash-light.mjs, never by the player's browser.
const ashLight=(()=>{
  let grid,width,height,volume;
  // Hold only this slice after the loader releases the main asset pack.
  const packed=unpackCharacterBytes('@@asset(ash-light.bin)');
  function build(root,soil){
    const d=new DataView(packed.buffer,packed.byteOffset,packed.length);
    const count=d.getUint32(0,true),side=d.getUint32(12,true);
    width=d.getUint32(4,true);height=d.getUint32(8,true);
    let at=16+width*width*height*4;
    grid=packed.subarray(16,at);
    volume=new THREE.Data3DTexture(grid,width,width,height);
    volume.magFilter=volume.minFilter=THREE.LinearFilter;
    volume.needsUpdate=true;
    const beds=packed.subarray(at,at+side*side);
    at+=beds.length;
    const batches=new Map();
    for(let i=0;i<count;i++){
      const key=d.getUint32(at,true),n=d.getUint32(at+4,true);at+=8;
      batches.set(key,packed.subarray(at,at+n));at+=n;
    }
    for(let i=0;i<beds.length;i++){
      const k=2*i,v=beds[i]/255;
      // Retain a narrow contact core for needle-sized stones that are
      // smaller than the light texels. Don't double the broad penumbra.
      soil[k]=Math.round((.18+.87*v)*(.49+.51*soil[k]/255)*245);
    }
    let matched=0;
    for(const mesh of root.children){
      const id=ashTileKey(mesh);if(!id)continue;
      const g=mesh.geometry,c=g.attributes.color,weights=batches.get(id);
      if(!weights||weights.length!==c.count)continue;
      matched++;
      if(mesh.name.startsWith('mud '))continue;
      const pine=mesh.name.startsWith('Pines ');
      for(let i=0;i<c.count;i++){
        const k=weights[i]/255;
        const f=pine?.37+.79*k:.36+.84*k;
        c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f);
      }
    }
    if(matched!==count)console.warn('Rebuild skylight for the edited Ashline landscape.',matched,count);
    return matched;
  }
  // Identical sample centres to the GPU lighting lookup. Return the
  // direction and intensity of the window of sky between the banks.
  function sample(x,y,z,out){
    const u=clamp((x/46+.5)*width-.5,0,width-1.001);
    const v=clamp((z/46+.5)*width-.5,0,width-1.001);
    const w=clamp(y/.30-.5,0,height-1.001);
    const i=u|0,j=v|0,k=w|0;
    let r=0,g=0,b=0,a=0;
    for(let t=0;t<8;t++){
      const dx=t&1,dz=t>>1&1,dy=t>>2;
      const h=(dx?u-i:1-u+i)*(dz?v-j:1-v+j)*(dy?w-k:1-w+k)/255;
      const p=4*(i+dx+width*(j+dz+width*(k+dy)));
      r+=grid[p]*h;g+=grid[p+1]*h;b+=grid[p+2]*h;a+=grid[p+3]*h;
    }
    out.set((g-.5)*2.8,.79,(b-.5)*2.8,0).normalize();
    out.sun=a;return r;
  }
  return {build,sample,get volume(){return volume}};
})();
