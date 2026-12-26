// Sixteen long, thin, soft, faintly blue-white cloud wisps racing along lines of latitude just above Neptune.
export default (k) => {
  const THREE = k.THREE;
  const R = 1.015; // deliberately just outside radius 1, to float over a planet of radius 1
  const DEG = Math.PI / 180;
  const TAU = Math.PI * 2;
  const r = k.rng(1846);
  const object = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: 0xeef4ff,
    emissive: 0x222e48,
    roughness: 1,
    metalness: 0,
    vertexColors: true,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });

  const smooth = (x) => {
    const c = Math.min(1, Math.max(0, x));
    return c * c * (3 - 2 * c);
  };

  // One flat ribbon on the sphere, centred on (lat, lon), running along its line of latitude.
  const wisp = (lat, lon, length, width) => {
    const along = 72;
    const across = 10;
    const count = (along + 1) * (across + 1);
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 4);
    const index = [];
    const span = length / (R * Math.cos(lat));
    const skew = 0.85 + 0.35 * r(); // puts the thickest part a little off centre
    const phase = r() * TAU;
    const knots = 1.8 + 1.2 * r();
    // Neptune's fierce winds: westward, fastest at the equator, so the wisps slide past one another.
    const speed = 0.85 - 0.3 * (lat / (40 * DEG)) ** 2 + 0.08 * (r() - 0.5);

    for (let i = 0; i < along; i++) {
      for (let j = 0; j < across; j++) {
        const a = i * (across + 1) + j;
        const b = a + across + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    geometry.setIndex(index);
    const mesh = new THREE.Mesh(geometry, material);

    // Everything that moves is a function of t: the drift, a ripple and knots of cloud running along the ribbon.
    const set = (t) => {
      let n = 0;
      for (let i = 0; i <= along; i++) {
        const u = i / along;
        const taper = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, skew))), 0.6);
        const fade = smooth(u / 0.2) * smooth((1 - u) / 0.2);
        const density = 0.72 + 0.28 * Math.sin(phase + u * knots * TAU - t * 5.5);
        const wave = 0.012 * taper * Math.sin(phase + u * 1.5 * TAU - t * 3.6);
        const o = lon + (u - 0.5) * span;

        for (let j = 0; j <= across; j++) {
          const v = (j / across) * 2 - 1;
          const a = lat + wave + (v * taper * width) / (2 * R);
          const x = Math.cos(a) * Math.cos(o);
          const y = Math.sin(a);
          const z = Math.cos(a) * Math.sin(o);
          positions.set([x * R, y * R, z * R], n * 3);
          normals.set([x, y, z], n * 3);
          colors.set([1, 1, 1, fade * density * (1 - smooth((Math.abs(v) - 0.4) / 0.6))], n * 4);
          n++;
        }
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
      mesh.rotation.y = -speed * t;
    };

    set(0);
    k.onFrame(set);
    return mesh;
  };

  // Loose groups: centre latitude and longitude in degrees, and each member's latitude offset.
  const groups = [
    { lat: 22, lon: 68, offsets: [0, -5.2, 4.8] },
    { lat: -33, lon: 108, offsets: [0, 5] },
    { lat: -8, lon: 163, offsets: [0, 5.4, -4.8] },
    { lat: 34, lon: 214, offsets: [0, -5.8] },
    { lat: -21, lon: 270, offsets: [0, -5, 5] },
    { lat: 7, lon: 332, offsets: [0, 5.2, -5.6] },
  ];

  for (const group of groups) {
    group.offsets.forEach((offset, n) => {
      const lat = group.lat + offset + (r() - 0.5) * 1.4;
      const lon = group.lon + (n === 0 ? 0 : (r() - 0.5) * 30);
      const length = n === 0 ? 0.55 + 0.05 * r() : 0.4 + 0.14 * r();
      const width = n === 0 ? 0.028 + 0.002 * r() : 0.021 + 0.008 * r();
      object.add(wisp(lat * DEG, lon * DEG, length, width));
    });
  }

  return object;
};
