// Radiance and shelter depend only on the authored geometry. Decode them
// alongside the other assets. No new traversal or allocation on the stairs.
// See tools/bake-lighting.py for the six-direction solve and packing.
const roomLinear=Float32Array.from({length:256},(_,n)=>3.2*(n<11?n/(255*12.92):((n/255+.055)/1.055)**2.4));
const radiance=[],lightingReady=(async()=>{
  function volume(pixels,w,h,d,color=false){
    const t=new THREE.Data3DTexture(pixels,w,h,d);
    // Room illumination has no alpha. Use the sized sRGB format so the
    // GPU still linearizes the three channels before interpolation.
    if(color){t.format=THREE.RGBFormat;t.internalFormat='SRGB8'}
    else t.format=THREE.RGFormat;
    t.minFilter=t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    return t;
  }
  async function directionMap(encoded){
    const image=await decodeWebp(encoded);
    // Six columns of fourteen depth slices, one column per face.
    const width=image.width/6,height=image.height/14;
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const bytes=3*width*image.height,values=new Uint8Array(6*bytes);
    for(let i=0;i<6;i++){
      ctx.drawImage(image,-width*i,0);
      const rgba=ctx.getImageData(0,0,width,image.height).data;
      for(let j=0,k=i*bytes;j<rgba.length;j+=4){
        values[k++]=rgba[j];values[k++]=rgba[j+1];values[k++]=rgba[j+2];
      }
    }
    image.close();
    return volume(values,width,height,84,true);
  }
  const packed=unpackCharacterBytes('@@asset(light/contact.bin)');
  const ao=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
  const [contact,...rooms]=await Promise.all([new Response(ao).arrayBuffer(),
    directionMap('@@asset(light/reception.webp)'),directionMap('@@asset(light/ward.webp)'),
    directionMap('@@asset(light/offices.webp)'),directionMap('@@asset(light/suites.webp)'),
    directionMap('@@asset(light/night-reception.webp)'),directionMap('@@asset(light/night-ward.webp)'),
    directionMap('@@asset(light/night-offices.webp)'),directionMap('@@asset(light/night-suites.webp)')]);
  const count=160*210*24,pixels=new Uint8Array(contact);
  for(let i=0;i<5;i++){
    const rg=new Uint8Array(count*2);
    for(let j=0,k=i*count;j<count;j++,k++){
      rg[j*2]=pixels[k];rg[j*2+1]=pixels[k+5*count];
    }
    const day=rooms[i%4],night=rooms[i%4+4];
    radiance.push({shelter:volume(rg,160,210,24),day,night,room:afterDark.value?night:day});
  }
})();

// Derive a tiling aggregate and grazing-light response from the street atlas.
// Store both in one mipmapped RG texture. Mid-grey leaves the albedo unchanged.
function aggregateTexture(){
  const n=512,c=document.createElement('canvas');c.width=c.height=n;
  const ctx=c.getContext('2d'),w=mapAtlas.width*.5,h=mapAtlas.height*.5;
  ctx.drawImage(mapAtlas,w+3,3,w-6,h-6,0,0,n,n);
  const src=ctx.getImageData(0,0,n,n).data;
  const lum=(x,y)=>src[(((x&511)+(y&511)*n)<<2)+1];
  const data=new Uint8ClampedArray(n*n*2);
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++){
    const broad=(lum(x-8,y)+lum(x+8,y)+lum(x,y+8)+lum(x,y-8))*.25;
    const seam=Math.min(x,y,n-1-x,n-1-y)/4;
    const strength=Math.min(1,seam);
    data[k++]=128+(lum(x,y)-broad)*2.45*strength;
    data[k++]=128+(lum(x-1,y+1)-lum(x+1,y-1))*2.88*strength;
  }
  const texture=new THREE.DataTexture(new Uint8Array(data.buffer),n,n,THREE.RGFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}
