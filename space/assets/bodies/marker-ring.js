// A thin glowing amber ring lying flat (normal +y), outer radius 1, with bright arcs racing round it and pulses closing in on its centre.
export default (k) => {
  const { THREE } = k;
  const tube = 0.03;
  const radius = 1 - tube;

  const group = new THREE.Group();

  const glow = (color, emissive, intensity, opacity = 1) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness: 0.6,
      metalness: 0,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity >= 1,
    });

  const flat = (mesh) => {
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  };

  // Dim base ring, so that the moving arcs stand out clearly against it.
  const baseMaterial = glow(0x2a1406, 0xff8a3d, 0.45);
  group.add(flat(new THREE.Mesh(new THREE.TorusGeometry(radius, tube * 0.7, 12, 192), baseMaterial)));

  // Three bright arcs with fading tails, circling the ring.
  const runner = new THREE.Group();
  const arcs = 3;
  const pieces = 6;
  const piece = 0.13;
  for (let j = 0; j < pieces; j++) {
    const fade = 1 - j / pieces;
    const material = glow(0x3a1c08, j === 0 ? 0xffd09a : 0xff8a3d, 0.5 + 2.2 * fade);
    const geometry = new THREE.TorusGeometry(radius, tube * (0.5 + 0.5 * fade), 12, 16, piece);
    for (let i = 0; i < arcs; i++) {
      const arc = flat(new THREE.Mesh(geometry, material));
      // The arc runs toward growing angle, so the tail sits at smaller angles.
      arc.rotation.z = (i / arcs) * Math.PI * 2 - j * piece;
      runner.add(arc);
    }
  }
  group.add(runner);

  // Flat pulses that start at the rim and close in on the marked spot.
  const pulseGeometry = new THREE.TorusGeometry(radius, tube * 0.8, 8, 128);
  const pulses = [0, 1, 2].map((i) => {
    const material = glow(0x3a1c08, 0xff8a3d, 1.8, 0.8);
    const mesh = flat(new THREE.Mesh(pulseGeometry, material));
    group.add(mesh);
    return { mesh, material, offset: i / 3 };
  });

  const animate = (t) => {
    // Turning about +y in the negative sense moves the arcs head first.
    runner.rotation.y = -2.6 * t;
    baseMaterial.emissiveIntensity = 0.45 + 0.25 * Math.sin(4 * t);
    for (const p of pulses) {
      const x = (((t / 1.5 + p.offset) % 1) + 1) % 1;
      p.mesh.scale.setScalar(1 - 0.78 * x);
      p.material.opacity = 0.85 * Math.sin(Math.PI * x);
    }
  };

  animate(0);
  k.onFrame(animate);

  return group;
};
