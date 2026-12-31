// Little direct sun reaches a gun indoors, so its metal has to mirror the room.
// Shape the light already gathered at each vertex into a bright band where the
// windows stand, a dim ceiling and a darker floor. Vertex alpha holds polish.
function gunMetal(material) {
  material.defines = {GUN_METAL: 1};
  material.figureLight = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      #ifdef USE_COLOR_ALPHA
        float polish = vColor.a;
      #else
        float polish = .5;
      #endif
      float square = clamp(dot(geometryNormal, geometryViewDir), 0., 1.), graze = 1. - square;
      float up = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix).y;
      float opening = max(0., 1. - 2.2 * abs(up - .38));
      float rubbed = polish * (.6 + 1.5 * sampledDiffuseColor.g);
      float mirror = .013 + .23 * rubbed * rubbed + .15 * polish * graze * graze * graze;
      reflectedLight.indirectSpecular += irradiance * mirror * (.04 + .09 * max(0., up + .3) + .84 * opening * opening);
      if (lampAxis.w > .001) reflectedLight.directSpecular += mirror * pow(square, 18.) * lambertBeam(geometryPosition, geometryNormal);
    `);
  };
  return material;
}

// The squad uses one reduced, indexed version of the inspection model. All
// instances share the GPU buffers and an atlas for the body and optic.
let squadCarbine;
const armoryReady = (async () => {
  const texture = decodeWebp('@@asset(armory.webp)');
  const bytes = unpackCharacterBytes('@@asset(armory.bin)');
  let offset = 0;
  function take(Type, length) {
    const data = new Type(bytes.buffer, bytes.byteOffset + offset, length);
    offset += data.byteLength;
    return data;
  }
  const [count, indices, mag, farMag] = take(Uint16Array, 4);
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(take(Uint16Array, indices), 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(take(Int16Array, count * 3), 3, true));
  geometry.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, count * 2), 2, true));
  geometry.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, count * 3), 3, true));
  geometry.computeBoundingSphere();
  geometry.userData.magazine = {mag, farMag};
  const map = new THREE.Texture(await texture);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  // The atlas is opaque. A small ambient floor keeps shadowed metal
  // just above the black point of the world camera.
  const finish = gunMetal(new THREE.MeshPhongMaterial({
    map, emissive: 0x060607, specular: 0x24272a, shininess: 30
  }));
  squadCarbine = new THREE.Mesh(geometry, finish);
  squadCarbine.receiveShadow = true;
})();

function makeSquadCarbine() {
  return squadCarbine.clone();
}

// Handling data, in metres from the butt plate with the muzzle along -Z.
// Butt and sight set the shoulder and cheek weld. Feed describes what
// the hand takes and the direction it leaves the well. Handle locates
// the control worked after loading. Finger poses live in actorHands.js.
const squadWeapon = (() => {
  let made;
  const spec = {
    name: 'M4', firearm: {bore: [0, 0, -.871], jet: .098, port: [.0164, .003, -.414], short: false},
    length: .868, mag: [0, -.19, -.36], recoil: .8,
    butt: [0, -.034, 0], sight: .069,
    feed: {kind: 'box', grip: [0, -.158, -.436], half: [.0125, .033], axis: [0, -.976, -.217], out: .15},
    handle: {hand: 'left', at: [-.026, -.004, -.372], pull: [.008, -.004, 0]}
  };
  // The magazine is last in both index buffers. Keep the full buffer
  // on the rifle and restrict the draw range while the well is empty.
  function split(near, far) {
    const {mag, farMag} = near.userData.magazine;
    function part(source, loose) {
      const g = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(source.attributes)) g.setAttribute(name, attribute);
      const end = source.index.count - (source === near ? mag : farMag);
      if (loose) {
        // The dropped-magazine solver uses the indices for its hull.
        g.setIndex(new THREE.BufferAttribute(source.index.array.subarray(end), 1));
      } else {
        g.setIndex(source.index);
        g.setDrawRange(0, end);
      }
      g.boundingSphere = source.boundingSphere;
      return g;
    }
    return {open: part(near, false), farOpen: part(far, false), loose: part(near, true)};
  }
  return (slot = 0) => {
    if (slot) return makeRivalWeapon(3 + slot);
    const mesh = makeSquadCarbine(), level = actorDetail(mesh, 2) || {near: mesh.geometry, far: mesh.geometry};
    made ??= split(level.near, level.far);
    const loose = new THREE.Mesh(made.loose, mesh.material);
    loose.receiveShadow = true;
    return {...spec, mesh, loose, detail: [{mesh, near: level.near, far: level.far, open: made.open, farOpen: made.farOpen}]};
  };
})();


// Field weapons. Profiles are cut from bevelled outlines and turned parts,
// then merged into one draw per weapon type. Four horizontal strips of a single
// sheet hold blued steel, worn parkerizing, oiled timber and moulded polymer, so
// grain and machining marks run along the bore at a constant physical scale. A
// narrow fifth strip is the finish rubbed through on exposed corners.
const makeRivalWeapon = (() => {
  const T = THREE, V = T.Vector3, tau = Math.PI * 2;
  const STEEL = 0, WORN = 1, WOOD = 2, POLY = 3, SATIN = 4, STAMP = 5, CHECKER = 6, SHEET = 576;
  let material, cache;
  function sheet() {
    const c = document.createElement('canvas'), w = c.width = 1024;
    c.height = SHEET;
    const g = c.getContext('2d');
    let seed = 71;
    const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const base = ['#575b60', '#6b6a64', '#cbb8a5', '#4a4d50'];
    for (let k = 0; k < 4; k++) {
      g.save(); g.beginPath(); g.rect(0, k * 128, w, 128); g.clip(); g.translate(0, k * 128);
      g.fillStyle = base[k]; g.fillRect(0, 0, w, 128);
      // Reuse the equipment atlas at load time. The scuffs and stipple go
      // into the same mip chain as the grain, with no extra shader lookup.
      if (k !== WOOD) {
        const size = gearAtlas.width / 2, start = k === POLY ? size : 0;
        g.globalCompositeOperation = 'lighter';
        for (let x = 0; x < w; x += 256) {
          const y = 5 + rnd() * 300;
          g.drawImage(gearAtlas, start + 4, y, size - 8, 300, x, 0, 256, 128);
        }
        g.globalCompositeOperation = 'source-over';
      } else {
        // Long, slightly wandering grain with darker pores and a rubbed sheen.
        for (let j = 0; j < 245; j++) {
          const y = rnd() * 132 - 2, a = rnd() * 4 + 1, b = y * .073 + rnd() * .8;
          g.strokeStyle = j % 3 ? `rgba(48,30,16,${.05 + rnd() * .18})` : `rgba(255,232,196,${.06 + rnd() * .12})`;
          g.lineWidth = .5 + rnd() * 1.05; g.beginPath();
          for (let x = 0; x <= w; x += 16) g.lineTo(x, y + a * Math.sin(x * .015 + b) + 2 * Math.sin(x * .031 + b) + rnd() * .6);
          g.stroke();
        }
        for (let j = 0; j < 70; j++) { g.fillStyle = '#2b120855'; g.fillRect(rnd() * w, rnd() * 128, 3 + rnd() * 9, 1); }
        // Hand grime soaked into the oil, then pale dents along the way.
        for (let j = 0; j < 26; j++) {
          const x = rnd() * w, y = rnd() * 128, r = 22 + rnd() * 48, soak = g.createRadialGradient(x, y, 2, x, y, r);
          soak.addColorStop(0, `rgba(30,19,12,${.12 + rnd() * .24})`); soak.addColorStop(1, 'rgba(30,19,12,0)');
          g.fillStyle = soak; g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
        for (let j = 0; j < 30; j++) {
          const x = rnd() * w, y = rnd() * 128, l = 2 + rnd() * 8;
          g.fillStyle = '#1c0f0890'; g.fillRect(x, y, l, 1.5); g.fillStyle = '#ffe9c870'; g.fillRect(x, y + 1.5, l, 1);
        }
      }
      if (k === STEEL || k === WORN) {
        for (let j = 0; j < (k ? 170 : 90); j++) {
          g.strokeStyle = `rgba(245,244,235,${.08 + rnd() * .33})`; g.lineWidth = .5 + rnd();
          const x = rnd() * w, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 26 - 8, y + rnd() * 5 - 2); g.stroke();
        }
        for (let j = 0; j < 34; j++) {
          g.fillStyle = j % 3 ? '#6b432a28' : '#f3f0e033';
          g.beginPath(); g.ellipse(rnd() * w, rnd() * 128, 2 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, tau); g.fill();
        }
      }
      g.restore();
    }
    // Holsters, slings and hands polish a corner in stretches. The finish holds
    // between them, so an edge is never one even outline.
    g.drawImage(c, 0, 24, w, 64, 0, 512, w, 64);
    for (let x = 0; x < w; x += 2) {
      const rub = Math.sin(x * .023 + 1) + .7 * Math.sin(x * .061) + .5 * Math.sin(x * .147 + 2) + rnd() * .8 - .45;
      g.fillStyle = rub > 0 ? `rgba(240,234,220,${Math.min(.8, rub * .42)})` : `rgba(16,17,19,${Math.min(.5, -rub * .36)})`;
      g.fillRect(x, 512, 2, 64);
    }
    // The left end of each strip is a receiver side, seen square on.
    // Press lines, witness marks and shadows under the cover survive LOD.
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(0, i * 128 + 41);
      g.drawImage(c, 565, i % 2 ? 0 : 128, 216, 128, 0, -41, 216, 128);
      const seam = (x, y, w, h) => {
        g.fillStyle = '#100e0b87'; g.fillRect(x, y, w, h);
        g.fillStyle = '#fff4dd90'; g.fillRect(x, y + h, w, 1);
      };
      const top = [-7, 7, -15, -15][i], bottom = [28, 38, 23, 26][i];
      const wash = g.createLinearGradient(0, top, 0, bottom);
      wash.addColorStop(0, '#181510ac'); wash.addColorStop(.25, '#eef4ff12');
      wash.addColorStop(.5, '#332a220b'); wash.addColorStop(1, '#17141772');
      g.fillStyle = wash; g.fillRect(0, top, 216, bottom - top);
      seam(12, bottom - 5, 190, 1);
      if (i === 0) { seam(30, -4, 138, 2); seam(138, 0, 2, 20); }
      if (i === 1) { seam(101, 13, 34, 2); seam(111, 18, 15, 10); }
      if (i === 2) { seam(48, -10, 77, 1); seam(140, -16, 2, 34); }
      if (i === 3) { seam(35, -8, 150, 3); seam(158, -1, 22, 3); seam(158, 6, 22, 3); }
      // Shallow proof stamp, interrupted strokes at this texel density.
      const x = [50, 107, 51, 56][i], y = [10, 22, 4, 5][i];
      for (let j = 0; j < 9; j++) {
        g.fillStyle = j % 3 ? '#fffbe3ad' : '#191511af';
        g.fillRect(x + j * 2, y, 1, 1 + rnd() * 3);
      }
      g.restore();
    }
    // The first 216 pixels of the rubbed strip are free. Keep the satin
    // pieces and the engraved flats on the same sheet as the other guns.
    eagleFinish(g,rnd);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace; map.anisotropy = 2;
    return gunMetal(new T.MeshPhongMaterial({map, vertexColors: true, emissive: 0x060607, specular: 0x24272a, shininess: 30}));
  }

  // Forge a gun once at full detail and again for distance, where a rifle is a
  // few dozen pixels long: fewer sides, square corners and its own small buffers.
  function smith(fine) {
    const sides = n => fine ? n : Math.max(6, Math.round(n * .56)), polish = [.7, .46, .3, .17, .82, .82, .09];
    const p = [], col = [], uv = [], id = [], eased = [], tint = new T.Color(), a = new V(), b = new V(), c = new V(), q = new T.Quaternion();
    let strip = 0, gloss = 0, rub = false, along = false;
    const paint = (hex, s) => { tint.set(hex); strip = s; gloss = hex === bright ? 1 : hex === brass ? .56 : hex === olive ? .24 : polish[s]; };
    function vertex(x, y, z, f = 1, s = y + x * .45, panel) {
      p.push(x, y, z); col.push(tint.r * f, tint.g * f, tint.b * f, rub ? gloss + .05 : gloss);
      if (strip === STAMP) uv.push((108 - Math.sign(x) * (z + .637) * 1450) / 1024, 1 - (529 - y * 1070) / SHEET);
      else if (strip === SATIN) uv.push((84 - (z + .4) * 405) / 1024, 1 - (558 - 11 * Math.sin(s * 71)) / SHEET);
      else if (strip === CHECKER) uv.push((-y * 650 - 12) / 1024, 1 - (560 + (z + .494 + .25 * y) * 440) / SHEET);
      else if (panel !== undefined) uv.push((8 - (z + .2) * 600) / 1024, 1 - (panel * 128 + 41 - y * 600) / SHEET);
      else if (rub) uv.push((224 + (z + 1.08) * 725) / 1024, 1 - (516 + 56 * Math.min(1, Math.max(0, (y + .25) / .36))) / SHEET);
      else uv.push((224 + (along ? (.12 - y) * 760 : (z + 1.08) * 725)) / 1024, 1 - (strip * 128 + 4 + 120 * Math.min(1, Math.max(0, .34 - s / .264))) / SHEET);
      return p.length / 3 - 1;
    }
    function face(points, f = 1) {
      const first = p.length / 3;
      for (const v of points) vertex(...v, f);
      for (let i = 2; i < points.length; i++) id.push(first, first + i - 1, first + i);
    }
    function facet(points, hex, s, f) {
      paint(hex, s);
      face(points, f);
    }
    // Side elevation [z, y], extruded across the bore with bright worn arrises.
    function plate(outline, half, hex, s, {x = 0, bevel = .0025, edge = 1.3, panel} = {}) {
      paint(hex, s);
      if (!fine) bevel = 0;
      let area = 0;
      const n = outline.length;
      for (let i = 0; i < n; i++) { const m = outline[i], k = outline[(i + 1) % n]; area += m[0] * k[1] - k[0] * m[1]; }
      const o = area < 0 ? outline.slice().reverse() : outline;
      const inner = o.map((m, i) => {
        const l = o[(i + n - 1) % n], r = o[(i + 1) % n];
        let ax = m[1] - l[1], ay = l[0] - m[0], bx = r[1] - m[1], by = m[0] - r[0];
        const al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1;
        ax /= al; ay /= al; bx /= bl; by /= bl;
        const k = bevel / Math.max(.45, 1 + ax * bx + ay * by);
        return [m[0] - (ax + bx) * k, m[1] - (ay + by) * k];
      });
      const tris = T.ShapeUtils.triangulateShape(inner.map(m => new T.Vector2(m[0], m[1])), []);
      for (const side of [-1, 1]) {
        const first = p.length / 3;
        for (const [z, y] of inner) vertex(x + side * half, y, z, 1, undefined, panel);
        for (const [i, j, k] of tris) side < 0 ? id.push(first + i, first + j, first + k) : id.push(first + i, first + k, first + j);
        if (!bevel) continue;
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, w = x + side * (half - bevel);
          const quad = [[w, o[i][1], o[i][0]], [w, o[j][1], o[j][0]], [x + side * half, inner[j][1], inner[j][0]], [x + side * half, inner[i][1], inner[i][0]]];
          // Roll the light from the flat over the corner to the rim.
          const out = o[j][1] - o[i][1], rise = o[i][0] - o[j][0], l = Math.hypot(out, rise) || 1;
          const rim = [0, rise / l, out / l], flat = [side, 0, 0], at = p.length / 3;
          (side < 0 ? [rim, rim, flat, flat] : [flat, flat, rim, rim]).forEach((v, k) => eased.push([at + k, v]));
          rub = s < WOOD && edge > 1.2;
          face(side < 0 ? quad : quad.reverse(), edge);
          rub = false;
        }
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, w = half - bevel;
        face([[x + w, o[i][1], o[i][0]], [x + w, o[j][1], o[j][0]], [x - w, o[j][1], o[j][0]], [x - w, o[i][1], o[i][0]]], .92);
      }
    }
    const block = (x, y, z, w, h, d, hex, s, bevel = Math.min(w, h, d) < .006 ? 0 : .0016) => plate(
      [[z - d / 2, y - h / 2], [z + d / 2, y - h / 2], [z + d / 2, y + h / 2], [z - d / 2, y + h / 2]], w / 2, hex, s, {x, bevel: Math.min(bevel, w * .3, h * .3, d * .3)});
    // Both kinds of tube use a right-handed frame. Join the last side to
    // the first for smooth normals, reserving hard edges for the end caps.
    // caps: 1 at the start, 2 at the end. Omit caps buried in other parts.
    function tube(first, count, n, caps) {
      for (let j = 1; j < count; j++) for (let i = 0; i < n; i++) {
        const row = first + (j - 1) * n, l = row + i, r = row + (i + 1) % n;
        id.push(l, r, l + n, l + n, r, r + n);
      }
      for (let end = 0; end < 2; end++) if (caps & (1 << end)) {
        const at = p.length / 3, src = first + end * (count - 1) * n;
        for (let i = 0; i < n; i++) {
          const k = (src + i) * 3;
          vertex(p[k], p[k + 1], p[k + 2], .78 * col[(src + i) * 4] / tint.r);
        }
        for (let i = 2; i < n; i++) end ? id.push(at, at + i - 1, at + i) : id.push(at, at + i, at + i - 1);
      }
    }
    // Sections from stock to muzzle [z, half width, half height, y, shade].
    function turn(x, rows, n, hex, s, power = 1, caps = 3) {
      paint(hex, s); n = sides(n);
      const first = p.length / 3;
      for (const [z, w, h = w, y = 0, f = 1] of rows) {
        for (let i = 0; i < n; i++) {
          const t = i / n * tau, sn = Math.sin(t), cs = Math.cos(t);
          const dx = w * Math.sign(sn) * Math.abs(sn) ** power, dy = h * Math.sign(cs) * Math.abs(cs) ** power;
          vertex(x + dx, y + dy, z, f, dy + dx * .4 + .54 * y);
        }
      }
      tube(first, rows.length, n, caps);
    }
    // Sections from the top down [z, y, half width, half depth, pitch, shade]
    // for grips and magazines, with the grain along their length.
    function stack(rows, n, hex, s, power = 1, caps = 3) {
      paint(hex, s); n = sides(n);
      const first = p.length / 3;
      along = true;
      for (const [z, y, w, d, pitch = 0, f = 1] of rows) for (let i = 0; i < n; i++) {
        const t = (i + .5) / n * tau, sn = Math.sin(t), cs = Math.cos(t);
        const dx = w * Math.sign(sn) * Math.abs(sn) ** power, du = d * Math.sign(cs) * Math.abs(cs) ** power;
        vertex(dx, y + du * Math.sin(pitch), z - du * Math.cos(pitch), f, du * 1.4 + dx * .5 - .03);
      }
      tube(first, rows.length, n, caps);
      along = false;
    }
    const rod = (x, y, z0, z1, r, hex, s = STEEL, n = 10, caps = 3) => turn(x, [[z0, r, r, y], [z1, r, r, y]], n, hex, s, 1, caps);
    function pipe(from, to, r, hex, s = STEEL, n = 6, flat = 1, caps = 3) {
      paint(hex, s);
      if (!fine) n = Math.max(4, n - 3);
      a.set(...from); b.set(...to).sub(a); const len = b.length();
      q.setFromUnitVectors(c.set(0, 1, 0), b.normalize());
      const first = p.length / 3;
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
        const t = i / n * tau;
        c.set(Math.sin(t) * r * flat, j * len, Math.cos(t) * r).applyQuaternion(q).add(a);
        vertex(c.x, c.y, c.z);
      }
      tube(first, 2, n, caps);
    }
    // An opening cut in a curved or flat wall, drawn as its dark interior.
    // t runs in right angles from the top, so 1 faces right and -1 left.
    function slot(x, y, r, t, z, w, d) {
      paint(0x0b0c0d, POLY); gloss = 0;
      const sn = Math.sin(t * Math.PI / 2), cs = Math.cos(t * Math.PI / 2), at = (u, v) => [x + r * sn + u * cs, y + r * cs - u * sn, z + v];
      w /= 2; d /= 2;
      face([at(w, d), at(w, -d), at(-w, -d), at(-w, d)]);
    }
    // A dark bore or coated glass just inside the lip. Tint the upper
    // edge of each lens to keep the reflection in the opaque weapon draw.
    function disc(x, y, z, r, hex, back = false) {
      paint(hex ?? 0x08090b, STEEL); gloss = hex ? 1 : 0;
      const first = p.length / 3;
      vertex(x, y, z, .36);
      const n = fine ? 12 : 6;
      for (let i = 0; i < n; i++) {
        const t = i * tau / n, h = Math.cos(t);
        vertex(x + r * Math.sin(t), y + r * h, z, 1 + .93 * h);
        const k = first + 1 + i, next = first + 1 + (i + 1) % n;
        if (back) id.push(first, next, k);
        else id.push(first, k, next);
      }
    }
    const path = (points, r, hex, s, n, flat) => { for (let i = 1; i < points.length; i++) pipe(points[i - 1], points[i], r, hex, s, n, flat, i === points.length - 1 ? 2 : 0); };
    // Woven strap on edge, its flat face outward, turning as it hangs.
    function strap(points, hex) {
      paint(hex, POLY); gloss = .08;
      const first = p.length / 3, last = points.length - 1;
      points.forEach((at, i) => {
        a.set(...points[Math.min(last, i + 1)]).sub(b.set(...points[Math.max(0, i - 1)])).normalize();
        const t = i / last, twist = .35 + .8 * Math.sin(t * 4.4 + .3), half = .0062 + .0056 * Math.min(1, 5 * t, 5 - 5 * t);
        b.set(1, 0, 0).cross(a).normalize().multiplyScalar(Math.cos(twist)).addScaledVector(c.set(1, 0, 0), Math.sin(twist));
        b.addScaledVector(a, -b.dot(a)).normalize(); c.crossVectors(a, b);
        for (const [n, w] of [[1, 1], [1, -1], [-1, -1], [-1, 1]])
          vertex(at[0] + n * .0011 * c.x + w * half * b.x, at[1] + n * .0011 * c.y + w * half * b.y, at[2] + n * .0011 * c.z + w * half * b.z, 1 - .22 * (i % 2), w * .02);
      });
      tube(first, points.length, 4, 0);
    }
    let ended = 0;
    const ranges = [], links = [];
    // Everything drawn inside loose() can leave the weapon during a reload.
    const loose = draw => { const from = id.length; draw(); ranges.push([from, id.length]); };
    const link = draw => { const from = id.length; draw(); links.push([from, id.length]); };
    return {fine, plate, block, turn, stack, rod, pipe, path, disc, slot, strap, loose, link, facet, simple() { if (!fine) ended = [id.length, p.length / 3]; }, finish() {
      // The distant forging stops at simple().
      const [last, count] = ended || [id.length, p.length / 3];
      const g = new T.BufferGeometry(), whole = id.slice(0, last), pack = (list, size) => {
        const out = new Uint16Array(count * size);
        for (let i = 0; i < out.length; i++) out[i] = Math.round(Math.max(0, Math.min(1, list[i])) * 65535);
        return new T.BufferAttribute(out, size, true);
      };
      // Keep the visible belt at the end of the draw, in feed order.
      // All remaining-ammunition states share the same GPU buffers.
      const strips = links.filter(([a]) => a < last);
      const leaves = new Uint8Array(last);
      for (const [a, b] of ranges) leaves.fill(1, a, b);
      for (const [a, b] of strips) leaves.fill(2, a, b);
      const fixed = strips.length ? whole.filter((_, i) => leaves[i] !== 2) : whole;
      const buffer = strips.length ? fixed.concat(whole.filter((_, i) => leaves[i] === 2)) : whole;
      g.setIndex(buffer);
      g.setAttribute('position', new T.Float32BufferAttribute(p.slice(0, count * 3), 3));
      g.setAttribute('color', pack(col, 4));
      g.setAttribute('uv', pack(uv, 2));
      g.computeVertexNormals(); g.computeBoundingSphere();
      for (const [i, v] of eased) if (i < count) g.attributes.normal.setXYZ(i, ...v);
      if (!ranges.length) return {whole: g};
      function part() {
        const out = new T.BufferGeometry();
        for (const [name, v] of Object.entries(g.attributes)) out.setAttribute(name, v);
        out.boundingSphere = g.boundingSphere;
        return out;
      }
      function section(mask) {
        const out = part();
        out.setIndex(whole.filter((_, i) => (1 << leaves[i]) & mask));
        return out;
      }
      const shape = {whole: g, open: section(1), loose: section(6)};
      if (strips.length) {
        shape.empty = section(2);
        let count = fixed.length;
        shape.belt = strips.map(([a, b]) => {
          const level = part();
          level.setIndex(g.index);
          level.setDrawRange(0, count);
          count += b - a;
          return level;
        });
      }
      return shape;
    }};
  }

  const steel = 0x585c60, dark = 0x43474b, black = 0x36393a, bright = 0x93928a, wood = 0x865a39, brass = 0xc49a4a, olive = 0x565a3a;
  function trigger(g, z, y, reach = .066) {
    g.path([[0, y, z + .012], [0, y - .026, z + .006], [0, y - .03, z - reach * .7], [0, y - .002, z - reach]], .0032, dark, STEEL, 5, 1.8);
    g.path([[0, y, z - .026], [0, y - .013, z - .031], [0, y - .023, z - .026]], .0028, bright, STEEL, 5, 1.3);
  }
  function sling(g, from, to, drop, hex) {
    const points = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, sag = Math.sin(t * Math.PI) ** .8;
      points.push([from[0] + (to[0] - from[0]) * t - .012 * sag, from[1] + (to[1] - from[1]) * t - drop * sag, from[2] + (to[2] - from[2]) * t]);
    }
    g.strap(points, hex);
    // Wire loops carry both ends.
    for (const [x, y, z] of [from, to]) g.block(x, y + .003, z, .004, .005, .018, dark, WORN);
  }
  // Clamped sight tower: a waisted post on a barrel band, open between two ears.
  function frontSight(g, z, bore, top, r) {
    g.turn(0, [[z + .017, r, r, bore], [z - .017, r, r, bore]], 10, dark, WORN);
    g.plate([[z + .015, bore + .006], [z - .016, bore + .006], [z - .008, top - .034], [z + .007, top - .034]], .0052, dark, WORN, {bevel: .0016});
    g.block(0, top - .033, z, .0215, .006, .017, dark, WORN);
    // The distant post stands in for the ears around it.
    g.pipe([0, top - .03, z], [0, top, z], g.fine ? .0021 : .0058, g.fine ? steel : dark, STEEL, 6);
  }
  function sightEars(g, z, top) {
    for (const s of [-1, 1]) g.plate([[z + .0085, top - .034], [z - .0085, top - .034], [z - .0095, top - .015], [z - .005, top - .003], [z + .004, top - .003], [z + .0085, top - .015]],
      .0014, dark, WORN, {x: s * .0098, bevel: 0});
  }
  function kalashnikov(g) {
    // Laminated stock with a drop heel, steel butt plate and tang.
    g.turn(0, [[-.004, .0165, .056, -.055, .7], [-.013, .0205, .0615, -.0545], [-.055, .021, .0565, -.0485], [-.105, .0202, .047, -.0385], [-.16, .0187, .0372, -.027], [-.205, .0176, .031, -.0205, .9], [-.232, .0164, .0275, -.0172, .62], [-.243, .0158, .0265, -.0165, .3]], 14, wood, WOOD, .74, 0);
    g.turn(0, [[0, .016, .057, -.055], [-.006, .0195, .0608, -.055]], 14, steel, WORN, .74);
    g.plate([[-.235, -.045], [-.235, .012], [-.455, .012], [-.475, .004], [-.475, -.043], [-.47, -.047], [-.238, -.047]], .0165, steel, WORN, {panel: 0, bevel: .003});
    // Pressed cover, springing from the receiver rails to a half round.
    g.turn(0, [[-.236, .0115, .0145, .0085, .5], [-.241, .0152, .0215, .0112, .8], [-.252, .0163, .0246, .0126], [-.424, .0163, .0246, .0126]], 12, dark, STEEL, .74, 1);
    g.stack([[-.271, -.043, .0135, .021, 0, .55], [-.27, -.056, .0142, .0185, .08], [-.265, -.08, .0158, .0178, .14], [-.2585, -.108, .0168, .019, .2], [-.2525, -.1355, .0158, .0196, .24, .85]], 10, 0x613f2a, WOOD, .8, 2);
    // Curved magazine drawn from tangent sections with a rounded spine.
    const mag = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; mag.push([-.352 - .062 * t * t - .01 * t, -.04 - .188 * t, .27 + .33 * t]); }
    const body = mag.map(([z, y, a]) => [z - .032 * Math.cos(a - .27), y + .024 * Math.sin(a - .27), .0125, .0318, a - .27]);
    g.loose(() => g.stack(body, 12, 0x3f4245, WORN, .5, 2));
    g.turn(0, [[-.4765, .021, .023, -.0135, .35], [-.484, .0252, .0268, -.0142, .85], [-.51, .0266, .0278, -.0148], [-.565, .0272, .0282, -.0152], [-.615, .0252, .0262, -.0128], [-.638, .0236, .0246, -.0112, .8], [-.6435, .0232, .0242, -.011, .4]], 14, wood, WOOD, .76, 0);
    g.turn(0, [[-.497, .0165, .0135, .034, .5], [-.504, .0185, .0165, .034], [-.6, .0182, .0165, .034], [-.608, .0165, .014, .034, .5]], 10, wood, WOOD, .85);
    g.rod(0, .004, -.47, -.895, .0086, steel, STEEL, 10, 0);
    g.rod(0, .034, -.486, -.7, .0092, steel, STEEL, 8, 1);
    // Slant-cut brake.
    g.turn(0, [[-.858, .0104, .0104, .004, .7], [-.8615, .012, .012, .004], [-.898, .012, .012, .004], [-.9178, .0112, .0086, .0004, .75]], 10, dark, WORN);
    // Gas block: a band round the barrel and a port raked up to the tube.
    g.turn(0, [[-.69, .0128, .0128, .004], [-.722, .0128, .0128, .004]], 10, dark, WORN);
    g.plate([[-.688, .0235], [-.69, .0435], [-.706, .0435], [-.731, .012], [-.728, .004], [-.704, .008]], .0082, dark, WORN);
    // Stepped rear sight base carrying the leaf.
    g.plate([[-.422, .004], [-.424, .037], [-.431, .0465], [-.462, .0465], [-.478, .0375], [-.504, .034], [-.506, .004]], .0128, dark, STEEL, {bevel: .003});
    frontSight(g, -.803, .004, .082, .0128);
    g.disc(0, .001, -.918, .006);
    g.simple();
    sightEars(g, -.803, .084);
    g.turn(0, [[-.683, .0098, .0098, .034, .7], [-.686, .0117, .0117, .034], [-.698, .0117, .0117, .034], [-.704, .009, .009, .034, .8]], 10, dark, WORN, 1, 2);
    // Steel ferrules close the wood at both ends.
    g.turn(0, [[-.4685, .0205, .024, -.0135, .6], [-.4705, .0238, .0268, -.0138], [-.4785, .0238, .0268, -.0138]], 14, dark, WORN, .72, 2);
    g.turn(0, [[-.6385, .0236, .0246, -.0112], [-.649, .0232, .0242, -.0112, .85], [-.657, .0135, .0145, -.006, .45]], 14, dark, WORN, .74);
    g.loose(() => g.plate([[-.4225, -.2285], [-.485, -.2115], [-.4825, -.206], [-.42, -.2225]], .0136, dark, WORN, {bevel: .0012}));
    for (let j = 0; j < 3; j++) g.turn(0, [[-.289 - j * .037, .0162, .0245, .0126, .6], [-.2925 - j * .037, .0168, .0253, .0127, 1.3], [-.296 - j * .037, .0162, .0245, .0126, .6]], 12, dark, STEEL, .74, 0);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const o = .018 + j * .014, line = mag.filter((_, i) => i % 2 === 0).map(([z, y, a]) => [s * .0124, y + o * Math.sin(a - .27) * .75, z - o * Math.cos(a - .27)]);
        g.loose(() => g.path(line, .0019, 0x4c4f51, WORN, 4));
      }
      for (const [z, y] of [[-.25, -.03], [-.25, -.008], [-.335, -.038], [-.345, -.008], [-.43, -.036], [-.462, -.01], [-.462, -.034]]) g.pipe([s * .016, y, z], [s * .0176, y, z], .0029, steel, WORN, 5, 1, 2);
      g.slot(0, .034, .0192, s, -.553, .0055, .05);
      // Stamped reinforcing dimple above the magazine.
      g.plate([[-.362, -.025], [-.374, -.02], [-.402, -.02], [-.414, -.026], [-.402, -.031], [-.374, -.031]],
        .0014, dark, WORN, {x: s * .0166, bevel: .0009});
    }
    // Selector, exposed bolt, reciprocating handle, sights and gas system.
    g.plate([[-.294, -.012], [-.294, .001], [-.31, .003], [-.398, -.0085], [-.402, -.0165], [-.392, -.018], [-.312, -.0085]], .0016, dark, WORN, {x: .0184, bevel: .0005});
    g.pipe([.017, -.005, -.302], [.0212, -.005, -.302], .0052, dark, WORN, 8, 1, 2);
    g.block(.0135, .017, -.362, .009, .013, .085, black, STEEL); g.block(.0146, .0175, -.35, .008, .0085, .052, 0x77787a, STEEL);
    g.pipe([.018, .017, -.388], [.036, .0185, -.387], .0036, bright, STEEL, 7, 1, 0);
    g.pipe([.033, .018, -.387], [.043, .0195, -.386], .0049, bright, STEEL, 7);
    g.plate([[-.42, .0605], [-.42, .0555], [-.476, .0455], [-.478, .049]], .0056, dark, STEEL, {bevel: 0});
    g.block(0, .0535, -.45, .017, .007, .011, dark, WORN);
    for (const s of [-1, 1]) g.block(s * .0052, .0632, -.424, .0056, .0085, .005, dark, WORN);
    g.rod(0, -.0135, -.65, -.85, .0026, steel, STEEL, 6);
    g.plate([[-.683, -.004], [-.699, -.004], [-.699, -.0265], [-.694, -.0335], [-.688, -.0335], [-.683, -.0265]], .0022, dark, WORN, {x: -.0115, bevel: 0});
    trigger(g, -.292, -.047); g.path([[0, -.05, -.336], [0, -.068, -.342]], .003, dark, WORN, 5, 1.8);
    sling(g, [-.02, -.062, -.07], [-.013, -.03, -.691], .13, 0x5d543b);
    return {length: .918, mag: [0, -.21, -.43], recoil: 1, butt: [0, -.05, 0], sight: .078,
      feed: {kind: 'box', grip: [0, -.166, -.436], half: [.0125, .033], axis: [0, -.94, -.34], out: .15, rock: .38},
      handle: {hand: 'right', at: [.047, .02, -.386], pull: [0, 0, .09]}};
  }
  function submachine(g) {
    // Compact roller-delayed gun: curved magazine, tubular receiver, slim forend.
    for (const s of [-1, 1]) g.rod(s * .012, .012, -.011, -.2, .0042, steel, STEEL, 8, 0);
    g.plate([[0, .022], [-.004, .0285], [-.013, .028], [-.0185, .012], [-.0165, -.03], [-.0195, -.072], [-.013, -.083], [-.003, -.084], [.0, -.076]], .0165, black, POLY, {bevel: .004, edge: 1.2});
    g.turn(0, [[-.186, .0185, .022, .0115, .6], [-.189, .0222, .0262, .0118, .9], [-.201, .0222, .0262, .0118, .9], [-.2025, .021, .025, .012, .55], [-.206, .021, .025, .012], [-.452, .0205, .0242, .012], [-.46, .0185, .022, .012, .6]], 12, dark, STEEL, .74);
    // Moulded trigger housing with the grip swept back out of it.
    g.plate([[-.2, -.01], [-.2, -.026], [-.214, -.043], [-.236, -.052], [-.29, -.0535], [-.345, -.046], [-.35, -.01]], .0163, black, POLY, {bevel: .005, edge: 1.2});
    g.stack([[-.262, -.045, .0148, .03, 0, .7], [-.261, -.06, .0155, .0258, .05], [-.258, -.084, .0172, .0238, .1], [-.253, -.108, .0168, .0228, .14], [-.248, -.135, .0158, .0232, .16, .85]], 10, black, POLY, .76, 2);
    g.plate([[-.344, -.004], [-.344, -.055], [-.347, -.0635], [-.4035, -.0685], [-.4085, -.062], [-.4145, -.018], [-.42, -.004]], .0152, dark, WORN, {panel: 1, bevel: .004});
    const back = [], front = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; back.push([-.357 - .042 * t * t, -.058 - .165 * t]); front.push([-.395 - .052 * t * t, -.058 - .152 * t]); }
    g.loose(() => g.stack(back.map(([z, y], i) => {
      const [u, v] = front[i];
      return [(z + u) / 2, (y + v) / 2, .0098, Math.hypot(z - u, v - y) / 2, Math.atan2(v - y, z - u)];
    }), 12, dark, WORN, .56, 2));
    g.turn(0, [[-.43, .0215, .025, -.009, .5], [-.44, .0262, .0305, -.011], [-.52, .0254, .0288, -.0098], [-.572, .0232, .0262, -.0066, .9], [-.582, .0185, .02, -.004, .6]], 12, black, POLY, .72);
    g.rod(0, .004, -.57, -.6548, .0085, steel, STEEL, 10, 2);
    g.rod(0, .034, -.45, -.585, .0095, dark, STEEL, 10, 2);
    g.turn(0, g.fine ? [[-.606, .0105, .0105, .004, .7], [-.609, .0125, .0125, .004], [-.62, .0122, .0122, .004, .7], [-.623, .0112, .0112, .004, .6], [-.646, .0124, .0124, .004], [-.652, .0115, .0115, .004, .9]] : [[-.606, .012, .012, .004], [-.652, .0115, .0115, .004]], 10, dark, WORN);
    g.plate([[-.58, .004], [-.583, .044], [-.598, .044], [-.604, .004]], .0062, dark, WORN, {bevel: .0018});
    g.disc(0, .004, -.655, .0055);
    // Low tube sight between two clamping rings.
    g.block(0, .041, -.36, .024, .011, .072, black, WORN, .002);
    g.turn(0, g.fine ? [[-.315, .0165, .0165, .063, .8], [-.318, .0188, .0188, .063, 1.2], [-.33, .0188, .0188, .063], [-.334, .0168, .0168, .063, .6], [-.379, .0168, .0168, .063, .8],
      [-.383, .0188, .0188, .063], [-.399, .0188, .0188, .063, 1.2], [-.402, .0165, .0165, .063, .8]] : [[-.315, .018, .018, .063], [-.402, .018, .018, .063]], 12, black, WORN, 1, g.fine ? 0 : 3);
    g.simple();
    // Ringed foresight: an open hood around the post.
    g.turn(0, [[-.582, .0126, .0126, .0535], [-.5995, .0126, .0126, .0535], [-.5995, .0104, .0104, .0535, .8], [-.582, .0104, .0104, .0535, .4], [-.582, .0126, .0126, .0535]], 10, dark, WORN, 1, 0);
    g.pipe([0, .043, -.591], [0, .0575, -.591], .0015, steel, STEEL, 5);
    g.loose(() => g.plate([[-.398, -.2245], [-.447, -.2105], [-.4455, -.2055], [-.396, -.219]], .0108, dark, WORN, {bevel: .0012}));
    for (const s of [-1, 1]) {
      g.slot(0, -.0545, .0158, s, -.375, .003, .05);
      g.block(s * .013, .012, -.024, .007, .013, .017, black, POLY);
      for (let j = 0; j < 6; j++) g.block(s * .0253, -.012, -.462 - j * .018, .003, .03, .0075, 0x3b3e40, POLY);
      // Pressed flutes stiffen the sheet receiver.
      g.slot(0, .0145, .0216, s, -.262, .0042, .104); g.slot(0, .002, .0212, s, -.29, .003, .16);
      g.pipe([s * .016, -.026, -.262], [s * .0192, -.026, -.262], .0055, steel, WORN, 8, 1, 2);
      g.loose(() => { for (let j = 0; j < 3; j++) g.path(back.filter((_, i) => i % 2 < 1).map(([z, y]) => [s * .0097, y, z - .0105 - j * .0085]), .0013, dark, WORN, 4); });
      for (let j = 0; j < 5; j++) g.slot(0, -.07 - j * .012, .0177, s, -.2595 + j * .002, .0035, .026);
    }
    g.slot(0, .017, .0218, 1, -.345, .014, .054);
    g.block(.021, .0168, -.343, .003, .0095, .038, 0x85868a, STEEL);
    g.block(.0227, .0168, -.35, .001, .0095, .002, black, STEEL);
    g.plate([[-.226, -.0255], [-.23, -.0225], [-.262, -.0215], [-.262, -.0305], [-.23, -.0285]], .0016, steel, WORN, {x: .0185, bevel: .0005});
    g.block(.0165, -.019, -.24, .001, .004, .006, 0xa8432c, POLY);
    g.pipe([-.008, .035, -.548], [-.026, .042, -.548], .0032, steel, STEEL, 7, 1, 0);
    g.pipe([-.023, .041, -.548], [-.034, .046, -.548], .0048, black, POLY, 7);
    // Drum rear sight and the optic's fittings.
    g.pipe([-.0085, .0495, -.236], [.0085, .0495, -.236], .0118, dark, WORN, 12); g.block(0, .04, -.236, .015, .012, .027, dark, WORN);
    g.pipe([.014, .063, -.356], [.0235, .063, -.356], .0083, dark, WORN, 10, 1, 2);
    g.block(.0236, .063, -.356, .001, .0016, .011, black, STEEL);
    for (const s of [-1, 1]) for (const z of [-.342, -.379]) g.pipe([s * .011, .041, z], [s * .0152, .041, z], .0038, steel, WORN, 6, 1, 2);
    g.disc(0, .063, -.4008, .0166, 0x5e3022);
    g.disc(0, .063, -.3162, .0166, 0x2b4350, true);
    // The light sits ahead of the support hand's index finger.
    g.turn(.031, [[-.52, .0088, .0088, .001, .7], [-.523, .0105, .0105, .001], [-.596, .0105, .0105, .001], [-.604, .0142, .0142, .001], [-.62, .0148, .0148, .001], [-.6225, .0138, .0138, .001, 1.2]], 10, black, WORN, 1, 1);
    g.block(.022, .001, -.553, .015, .015, .021, dark, WORN);
    g.disc(.031, .001, -.6226, .0126, 0x3f4a4e);
    trigger(g, -.292, -.049, .058);
    g.block(-.018, .012, -.57, .01, .022, .012, dark, WORN);
    sling(g, [-.019, .006, -.196], [-.021, .012, -.57], .19, 0x24272a);
    return {length: .655, mag: [0, -.2, -.4], recoil: .55, butt: [0, -.026, 0], sight: .064,
      feed: {kind: 'box', grip: [0, -.16, -.402], half: [.0098, .021], axis: [0, -.975, -.22], out: .14},
      handle: {hand: 'left', at: [-.04, .056, -.548], pull: [0, -.03, .012]}};
  }
  function shotgun(g, pump, shell) {
    const walnut = 0x674631;
    g.turn(0, [[-.004, .018, .058, -.058, .7], [-.02, .0215, .0615, -.0565], [-.07, .021, .0525, -.049], [-.13, .0195, .0385, -.0405], [-.185, .0184, .0255, -.0395], [-.225, .0192, .0256, -.031], [-.25, .0182, .0272, -.0185, .65], [-.262, .0172, .0265, -.0155, .3]], 14, walnut, WOOD, .84, 2);
    g.turn(0, [[.006, .0175, .0575, -.058, .8], [.002, .02, .0605, -.0575], [-.008, .0207, .0613, -.057, .9]], 14, black, POLY, .82);
    g.plate([[-.245, -.038], [-.246, .004], [-.254, .0165], [-.27, .026], [-.45, .026], [-.458, .02], [-.458, -.036], [-.454, -.04], [-.249, -.04]], .0185, steel, STEEL, {bevel: .0065, edge: 1.21, panel: 2});
    g.rod(0, .013, -.455, -1.0, .0118, steel, STEEL, 12, 2);
    g.rod(0, -.019, -.455, -.9, .0122, dark, STEEL, 12, 0);
    g.turn(0, [[-.892, .0122, .0122, -.019, .7], [-.895, .0145, .0145, -.019], [-.922, .0145, .0145, -.019], [-.928, .0125, .0125, -.019, 1.1], [-.93, .009, .009, -.019, .8]], 12, dark, WORN);
    // Barrel and magazine tube share one clamp.
    g.plate([[-.873, .013], [-.873, -.019], [-.888, -.019], [-.888, .013]], .0092, dark, WORN, {bevel: .0015});
    // Rolled heat shield, wrapped close around the barrel.
    g.turn(0, [[-.632, .0148, .0148, .0135, .6], [-.634, .0166, .0166, .0135], [-.868, .0166, .0166, .0135], [-.87, .0148, .0148, .0135, .6]], 12, dark, WORN);
    g.simple();
    for (const [y, r] of [[.013, .0145], [-.019, .0148]]) g.turn(0, [[-.872, r, r, y], [-.889, r, r, y]], 12, dark, WORN);
    g.slot(0, .008, .0192, 1, -.36, .021, .078);
    g.block(.0186, .0085, -.352, .003, .0145, .056, 0x808186, STEEL);
    g.block(.0202, .0085, -.372, .0008, .0145, .003, black, STEEL);
    g.block(0, -.0385, -.365, .023, .003, .08, black, STEEL);
    for (const s of [-1, 1]) for (let j = 0; j < 9; j++) for (const t of j % 2 ? [75] : [45, 105]) g.slot(0, .0135, .0168, s * t / 90, -.652 - j * .0245, .0046, .0165);
    g.turn(0, [[-.984, .0122, .0122, .013, .8], [-.986, .0134, .0134, .013], [-1.0, .0131, .0131, .013, 1.2]], 12, dark, WORN); g.disc(0, .013, -1.0012, .0094);
    g.pipe([0, .024, -.985], [0, .033, -.985], .0026, brass, WORN, 6);
    for (const [z, y] of [[-.29, -.025], [-.42, -.026]]) g.pipe([-.0192, y, z], [.0192, y, z], .003, steel, WORN, 6);
    g.block(-.0202, -.004, -.35, .004, .035, .13, black, POLY);
    g.block(-.037, -.01, -.351, .008, .015, .123, black, POLY);
    for (let j = 0; j < 5; j++) { const z = -.301 - j * .025; g.pipe([-.031, -.031, z], [-.031, .024, z], .0095, 0x8e2a1d, POLY, 8, 1, 2); g.pipe([-.031, -.038, z], [-.031, -.026, z], .0101, brass, WORN, 8); }
    trigger(g, -.27, -.038, .06);
    sling(g, [0, -.1, -.06], [0, -.036, -.882], .13, 0x4c3f2b);
    // Turned grooves are cut into the pump, not bands laid over it.
    const cuts = [[-.49, .0185, .0195, -.019, .45], [-.498, .0258, .0264, -.0198, .9]];
    for (let j = 0; j < 7; j++) { const z = -.517 - j * .019; cuts.push([z, .0285, .0291, -.0207, 1.1], [z - .0095, .0261, .0267, -.0205, .45]); }
    cuts.push([-.65, .0278, .0284, -.0205], [-.66, .0248, .0253, -.0198, .8], [-.6655, .0195, .0205, -.019, .4]);
    pump.turn(0, pump.fine ? cuts : [cuts[0], [-.5, .0268, .0274, -.02], [-.565, .0282, .0288, -.0207, .82], [-.655, .0262, .0268, -.02], [-.665, .02, .021, -.019, .7]], 12, walnut, WOOD, .86, 0);
    pump.simple();
    for (const s of [-1, 1]) pump.block(s * .013, -.012, -.462, .003, .009, .07, steel, STEEL);
    shell.pipe([0, -.049, -.338], [0, -.049, -.392], .0095, 0x8e2a1d, POLY, 9); shell.pipe([0, -.049, -.33], [0, -.049, -.343], .0102, brass, WORN, 9);
    return {length: 1.0, mag: [0, -.06, -.42], recoil: 2.1, butt: [0, -.055, 0], sight: .046,
      feed: {kind: 'shell', grip: [0, -.049, -.36], half: [.0095, .0095], axis: [0, -.8, .6], out: .06}};
  }
  function machineGun(g) {
    // Belt-fed squad gun: club butt, slab receiver, big drum and heavy barrel.
    g.turn(0, [[-.004, .02, .066, -.056, .7], [-.02, .0235, .0705, -.056], [-.07, .0236, .067, -.054], [-.125, .0217, .048, -.0395], [-.18, .02, .0322, -.0225, .95], [-.216, .019, .027, -.0155, .5], [-.226, .0185, .026, -.0145, .28]], 14, wood, WOOD, .76, 0);
    g.turn(0, [[0, .019, .066, -.056], [-.008, .0225, .0698, -.056]], 14, dark, WORN, .76);
    g.plate([[-.215, -.04], [-.215, .012], [-.25, .026], [-.5, .026], [-.51, .012], [-.51, -.039], [-.506, -.043], [-.218, -.043]], .021, steel, WORN, {bevel: .004, panel: 3});
    g.plate([[-.268, .022], [-.284, .0415], [-.296, .046], [-.432, .046], [-.445, .0425], [-.463, .022]], .0243, dark, STEEL, {bevel: .006, edge: 1.3});
    g.stack([[-.269, -.039, .0145, .022, 0, .55], [-.268, -.054, .0152, .0195, .08], [-.262, -.08, .0168, .0186, .14], [-.2545, -.108, .0176, .0195, .2], [-.248, -.1355, .0164, .0198, .24, .85]], 10, 0x613f2a, WOOD, .8, 2);
    // Pressed drum on the bore axis: two dished plates rolled into the rims of a
    // channelled wall. Each piece is turned apart, which keeps its edges crisp.
    // The belt belongs to the drum and leaves the feed port with it.
    const ring = (z, r, f = 1) => [z, r, r, -.121, f];
    // Rounds lie on one arc from the feed port into the mouth of the drum.
    const lay = j => { const t = 2.131 + j * .1695; return [.0111 + .0633 * Math.cos(t), -.0411 + .0633 * Math.sin(t)]; };
    g.loose(() => {
      if (!g.fine) {
        g.turn(-.006, [ring(-.348, .068, .74), ring(-.354, .0793, 1.08), ring(-.446, .0793, 1.08), ring(-.452, .068, .74)], 18, olive, WORN);
        g.link(() => g.path([0, 4, 7].map(j => [...lay(j), -.389]), .031, 0x5f4a2a, WORN, 4, .17));
        return;
      }
      g.turn(-.006, [ring(-.3515, .045, 1.16), ring(-.347, .0525, 1.2), ring(-.3535, .0757, .6)], 16, olive, WORN, 1, 1);
      g.turn(-.006, [ring(-.3535, .0735, .5), ring(-.3495, .0772, 1.35), ring(-.3555, .0795, 1.05)], 18, olive, WORN, 1, 0);
      g.turn(-.006, [ring(-.3555, .0778, .62), ring(-.388, .0778, 1.4), ring(-.3915, .0755, .5), ring(-.4085, .0755, .74), ring(-.412, .0778, 1.45), ring(-.4445, .0778, .58)], 18, olive, WORN, 1, 0);
      g.turn(-.006, [ring(-.4445, .0795, 1.05), ring(-.4505, .0772, 1.35), ring(-.4465, .0735, .5)], 18, olive, WORN, 1, 0);
      g.turn(-.006, [ring(-.4465, .0757, .55), ring(-.4475, .059, .95), ring(-.453, .0525, 1.25), ring(-.4485, .045, 1.16)], 16, olive, WORN, 1, 2);
    });
    g.turn(0, [[-.513, .022, .0235, -.0135, .35], [-.523, .0278, .0295, -.0155, .85], [-.56, .0304, .0318, -.0168], [-.63, .0292, .0304, -.0154], [-.688, .0252, .026, -.0112, .8], [-.695, .021, .021, -.009, .5]], 14, wood, WOOD, .77);
    g.rod(0, .011, -.51, -1.03, .0116, steel, STEEL, 12, 0); g.rod(0, -.021, -.69, -.85, .0108, dark, STEEL, 8, 0);
    g.turn(0, [[-.997, .0125, .0125, .011, .7], [-1.0, .0155, .0155, .011], [-1.035, .0148, .0148, .011], [-1.0598, .02, .02, .011, .85]], 12, dark, WORN);
    for (const s of [-1, 1]) g.path([[s * .015, -.012, -.93], [s * .035, -.04, -.79], [s * .036, -.047, -.6]], .0055, dark, WORN, 7);
    // Bipod yoke and gas block both wrap the barrel.
    g.turn(0, [[-.918, .0162, .0162, .011], [-.942, .0162, .0162, .011]], 12, dark, WORN);
    g.block(0, -.0095, -.93, .036, .015, .017, dark, WORN, .003);
    g.plate([[-.835, -.03], [-.835, .014], [-.86, .014], [-.866, -.012], [-.866, -.03]], .0092, dark, WORN);
    frontSight(g, -.976, .011, .084, .0152);
    g.disc(0, .011, -1.06, .0145);
    g.simple();
    sightEars(g, -.976, .088);
    for (const [y, r, z] of [[.011, .0152, -.837], [-.021, .0142, -.834]]) g.turn(0, [[z, r, r, y], [z - .028, r, r, y]], 12, dark, WORN);
    g.turn(0, [[-.507, .0215, .025, -.007, .6], [-.5095, .0232, .0275, -.008], [-.5195, .0232, .0275, -.008]], 14, dark, WORN, .66, 2);
    g.turn(0, [[-.683, .0258, .0266, -.0116], [-.694, .0252, .026, -.011], [-.701, .0145, .015, -.006, .45]], 14, dark, WORN, .77);
    g.plate([[-.444, .022], [-.45, .05], [-.481, .042], [-.495, .024]], .0125, dark, WORN);
    g.loose(() => {
      // Ribs pressed into the front plate, running under a riveted boss.
      for (let j = 0; j < 4; j++) { const t = (j + .5) * Math.PI / 4, x = Math.cos(t) * .046, y = Math.sin(t) * .046; g.pipe([-.006 - x, -.121 - y, -.4485], [-.006 + x, -.121 + y, -.4485], .002, olive, WORN, 4, 2.2, 0); }
      g.turn(-.006, [ring(-.448, .0185, .5), ring(-.4555, .0165, 1.1), ring(-.461, .0085, 1.3)], 10, dark, WORN, 1, 2);
      for (const s of [-1, 1]) g.pipe([-.038, -.121 - s * .032, -.3515], [.026, -.121 + s * .032, -.3515], .002, olive, WORN, 4, 2.2, 0);
      g.turn(-.006, [ring(-.3475, .0065, 1.2), ring(-.3515, .0085, .7)], 8, dark, WORN, 1, 1);
      // Bare metal where the front rim is set down, wearing out to nothing.
      g.turn(-.0054, [[-.4452, .0789, .0789, -.1216, .8], [-.4507, .0768, .0768, -.1216]], 18, 0x7b7a6c, WORN, 1, 0);
      // Saddle under the receiver and the hasp that holds the front plate shut.
      g.block(-.006, -.0468, -.4, .05, .0085, .058, dark, WORN, 0);
      g.plate([[-.4515, -.128], [-.4515, -.114], [-.424, -.1165], [-.424, -.1255]], .0014, dark, WORN, {x: .0721, bevel: .0008});
      g.pipe([.0711, -.1305, -.4425], [.0711, -.1115, -.4425], .0024, steel, WORN, 4);
      // Lapped joint along the wall with its row of spot welds.
      for (const [r, z, d] of [[.0781, -.3725, .029], [.0758, -.4, .017], [.0781, -.4275, .03]]) g.slot(-.006, -.121, r, 1.32, z, .0013, d);
      for (const z of [-.365, -.38, -.42, -.435]) g.slot(-.006, -.121, .0781, 1.275, z, .002, .0026);
      // Rolled lips around the mouth, dark behind the belt.
      g.slot(-.006, -.121, .0782, -.383, -.3905, .028, .07);
      for (const s of [-1, 1]) { const x = -.0506 + s * .0122, y = -.0561 + s * .0084; g.pipe([x, y, -.355], [x, y, -.4265], .0026, olive, WORN, 4); }
      // Bottlenecked rounds, each held to the next by a pressed link.
      for (let j = 0; j < 8; j++) g.link(() => {
        const [x, y] = lay(j);
        g.turn(x, [[-.357, .0056, .0056, y], [-.396, .0056, .0056, y], [-.402, .0034, .0034, y, .8]], 5, brass, WORN, 1, 1);
        g.turn(x, [[-.402, .0032, .0032, y], [-.424, .0007, .0007, y]], 5, 0x8a4c2c, WORN, 1, 0);
        g.rod(x, y, -.368, -.377, .0061, dark, WORN, 5, 0);
        if (j) g.pipe([...lay(j - 1), -.3725], [x, y, -.3725], .0022, dark, WORN, 4, 2.4, 0);
      });
    });
    // The open feed port stays with the receiver.
    g.slot(0, .011, .0213, -1, -.39, .018, .076);
    g.slot(0, -.005, .0218, 1, -.365, .018, .1);
    g.block(.0222, -.0045, -.39, .0024, .0105, .036, 0x77787a, STEEL);
    g.pipe([.02, -.006, -.41], [.041, -.006, -.408], .0039, steel, STEEL, 7, 1, 0);
    g.pipe([.038, -.006, -.408], [.05, -.006, -.407], .0062, steel, STEEL, 8);
    for (const s of [-1, 1]) {
      for (const [z, y] of [[-.235, -.03], [-.235, .004], [-.33, -.034], [-.44, -.034], [-.495, -.03], [-.495, .006]]) g.pipe([s * .0205, y, z], [s * .0224, y, z], .0032, steel, WORN, 5, 1, 2);
      g.path([[s * .036, -.047, -.606], [s * .038, -.056, -.578]], .0085, dark, WORN, 6);
      g.slot(0, .0335, .025, s, -.365, .004, .12);
    }
    g.plate([[-.45, .046], [-.5, .038], [-.5035, .0445], [-.455, .054]], .0078, dark, WORN, {bevel: 0});
    for (const s of [-1, 1]) g.block(s * .0064, .064, -.4545, .0074, .0165, .006, dark, WORN);
    g.block(0, .0565, -.4545, .0205, .006, .007, dark, WORN);
    for (let j = 0; j < 4; j++) g.turn(0, [[-.71 - j * .027, .0114, .0114, .011, .6], [-.7125 - j * .027, .0143, .0143, .011, 1.1], [-.7195 - j * .027, .0143, .0143, .011, 1.1], [-.722 - j * .027, .0114, .0114, .011, .6]], 9, steel, STEEL, 1, 0);
    trigger(g, -.287, -.043, .055);
    sling(g, [-.02, -.09, -.05], [-.0125, -.022, -.852], .16, 0x544b33);
    return {length: 1.06, mag: [0, -.195, -.4], recoil: 1.25, butt: [0, -.052, 0], sight: .08,
      feed: {kind: 'drum', grip: [-.006, -.2, -.4], half: [.05, .046], axis: [0, -.98, .2], out: .16},
      handle: {hand: 'right', at: [.054, -.006, -.407], pull: [0, 0, .1]}};
  }
  /*@@include(actorWeapons.js)*/
  /*@@include(actorEagle.js)*/
  /*@@include(actorSidearms.js)*/
  /*@@include(actorBow.js)*/
  const profiles = [kalashnikov, submachine, shotgun, machineGun, ...squadPrimaries, strungBow, sidearm, eagle, fortyfive, machinePistol, revolver, flipper];
  return variant => {
    material ??= sheet();
    // Generate the shared buffers when the cast is built, so swapping to
    // a new weapon during play doesn't run the geometry builders.
    cache ??= profiles.map(profile => {
      const [near, far] = [true, false].map(fine => {
        const g = smith(fine), slide = [shotgun, warden, sidearm, eagle, fortyfive, machinePistol, revolver].includes(profile) ? smith(fine) : null;
        const shell = profile === shotgun || profile === warden ? smith(fine) : null;
        const spec = profile(g, slide, shell);
        return {spec, body: g.finish(), slide: slide?.finish(), shell: shell?.finish()};
      });
      const pair = key => near[key] && {
        near: near[key].whole, far: far[key].whole, open: near[key].open, farOpen: far[key].open,
        belt: near[key].belt, farBelt: far[key].belt, loose: near[key].loose, farLoose: far[key].loose,
        empty: near[key].empty, farEmpty: far[key].empty
      };
      return {...near.spec, body: pair('body'), slide: pair('slide'), shell: pair('shell')};
    });
    const spec = cache[variant], detail = [];
    const part = shape => {
      const mesh = new T.Mesh(shape.near, material);
      mesh.receiveShadow = true; detail.push({...shape, mesh});
      return mesh;
    };
    // A magazine, drum or single shell for the hand, hidden outside a reload.
    const loose = new T.Mesh(spec.body.loose || spec.shell.near, material);
    const barrelled = {...spec, mesh: part(spec.body), slide: spec.slide && part(spec.slide), loose, detail};
    if (spec.wheel) { barrelled.slide.position.set(...spec.wheel.axis, 0); barrelled.mesh.geometry = spec.body.open; }
    if(spec.bow)fieldBow(barrelled);
    loose.receiveShadow = true;
    return barrelled;
  };
})();
