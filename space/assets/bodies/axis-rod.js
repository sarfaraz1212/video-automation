// A thin pale cyan spin-axis rod with a north arrowhead.
export default (k) => {
  const { THREE } = k;

  const glow = (color, emissive, intensity, opacity = 1) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      metalness: 0.1,
      roughness: 0.45,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    });

  const rodMaterial = glow(0x6fc3ff, 0x6fc3ff, 0.6);
  const headMaterial = glow(0x8fe4ff, 0x6fc3ff, 0.8);

  // Built in the brief's own units (2.9 from end to end), then scaled into the unit sphere.
  const length = 2.9;
  const half = length / 2;
  const coneHeight = 0.12;
  const coneBase = half - coneHeight;

  const axis = new THREE.Group();

  // The rod reaches a little way into the cone so that no seam shows.
  const rodTop = coneBase + 0.02;
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, rodTop + half, 16),
    rodMaterial
  );
  rod.position.y = (rodTop - half) / 2;

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.04, coneHeight, 32), headMaterial);
  head.position.y = coneBase + coneHeight / 2;
  axis.add(rod, head);

  axis.scale.setScalar(1 / half);

  const object = new THREE.Group();
  object.add(axis);
  return object;
};
