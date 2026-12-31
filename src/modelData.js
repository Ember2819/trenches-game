// CC0 Grab3D characters and MPFB head meshes, reduced offline and stored in metres. Each pack has
// a little-endian JSON length, a padded UTF-8 skeleton and counts, tightly
// packed mesh attributes, optional expression offsets and one WebP albedo.
// Each actor has its own skeleton. Expressions deform private copies of the
// two civilian position and UV buffers, leaving the shared geometry intact.
function unpackCharacterBytes(encoded) {
  if (encoded instanceof Uint8Array) return encoded;
  return Uint8Array.fromBase64
    ? Uint8Array.fromBase64(encoded)
    : Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
}

// Offline meshoptimizer reductions of the soldier, insurgent and carbine, in
// that order. The index buffers refer directly to the full models. Textures,
// normals, skin weights and vertex buffers stay resident and shared at both
// distances. Each Uint16 record starts with source counts and a new index count.
const actorDetail = (() => {
  const bytes = unpackCharacterBytes('@@asset(character-lod.bin)');
  const words = new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
  const levels = [], cache = new WeakMap();
  for (let i = 0; i < words.length;) {
    const vertices = words[i++], source = words[i++], count = words[i++];
    levels.push({vertices, source, indices: words.subarray(i, i + count)});
    i += count;
  }
  return (mesh, id) => {
    const near = mesh.geometry, level = levels[id];
    // A replacement asset with different topology can still use its full mesh.
    if (level.vertices !== near.attributes.position.count || level.source !== near.index.count) return null;
    if (!cache.has(near)) {
      const far = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(near.attributes)) far.setAttribute(name, attribute);
      far.setIndex(new THREE.BufferAttribute(level.indices, 1));
      far.boundingSphere = near.boundingSphere;
      cache.set(near, far);
    }
    return {mesh, near, far: cache.get(near)};
  };
})();

const characterModels = [];
const characterReady = Promise.all([
  '@@asset(soldier.rig)',
  '@@asset(man-in-t-shirt.rig)',
  '@@asset(teacher.rig)',
  '@@asset(business-woman.rig)'
].map(async (encoded, index) => {
  const bytes = unpackCharacterBytes(encoded);
  let offset = 0;
  function take(Type, length) {
    const a = new Type(bytes.buffer, bytes.byteOffset + offset, length);
    offset += a.byteLength;
    return a;
  }
  const size = take(Uint32Array, 1)[0];
  const { count, indices, bones, face: motion } = JSON.parse(new TextDecoder().decode(take(Uint8Array, size)));
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(take(Uint16Array, indices), 1));
  const positions = Float32Array.from(take(Int16Array, count * 3), p => p / 16000);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, count * 2), 2, true));
  geometry.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, count * 3), 3, true));
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, count * 4), 4));
  geometry.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, count * 4), 4, true));
  let face;
  if (motion) {
    // Head vertices with expression deltas form one range, ending in the eyes.
    const [start,count,eyes] = motion;
    face={start,count,eyes,deltas:take(Int8Array,15*count)};
  }
  const image = await createImageBitmap(new Blob([bytes.subarray(offset)], { type: 'image/webp' }));
  const map = new THREE.Texture(image);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  const material = new THREE.MeshLambertMaterial({ map });
  characterModels[index] = { geometry, material, bones, face };
}));

function makeCharacter(kind, variant = 0) {
  const index = kind === 'ally' ? 0 : kind === 'enemy' ? 1 : 2 + variant % 2;
  const { geometry, material, bones } = characterModels[index];
  const mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.userData.outfit = variant & 3;
  const joints = bones.map(data => {
    const b = new THREE.Bone();
    b.name = data[0];
    b.position.fromArray(data, 2);
    b.quaternion.fromArray(data, 5).normalize();
    return b;
  });
  bones.forEach(([, parent], i) => (joints[parent] ?? mesh).add(joints[i]));
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(joints));
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .84, 0), 1.52);
  mesh.receiveShadow = true;
  return mesh;
}

// Decode the uniform maps and the shared 1024 × 512 equipment atlas with the rigs.
const combatCloth=[];
const clothReady=Promise.all(['@@asset(outfits/0.webp)','@@asset(outfits/1.webp)',
  '@@asset(outfits/2.webp)','@@asset(outfits/3.webp)','@@asset(outfits/webbing.webp)'].map(async(encoded,i)=>{
  combatCloth[i]=await decodeWebp(encoded,i===4);
}));

// Packed ambient occlusion from tools/bake-outfits.py. Skip a stale bake if a
// kit is being remodelled, so changes to its topology are safe to preview.
const garmentShade=(()=>{
  const raw=unpackCharacterBytes('@@asset(outfits/shade.bin)'),records=[];
  for(let offset=0;offset<raw.length;){
    const body=raw[offset]|raw[offset+1]<<8,kit=raw[offset+2]|raw[offset+3]<<8;
    offset+=4;
    records.push([raw.subarray(offset,offset+body),raw.subarray(offset+body,offset+body+kit)]);
    offset+=body+kit;
  }
  return (i,gear,n)=>{
    const values=records[i]?.[gear?1:0];
    return values?.length===n?values:null;
  };
})();
