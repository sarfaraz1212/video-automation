// A sleek warm-white spaceship with a grey nose, blue cockpit, orange stripe and fin, swept wings and twin engines with pale blue glow.
export default (k) => {
  const T = k.THREE;
  const root = new T.Group();
  const ship = new T.Group();
  root.add(ship);

  const mat = (color, o = {}) => new T.MeshStandardMaterial({
    color, roughness: 0.5, metalness: 0.15, emissive: color, emissiveIntensity: 0.14, ...o
  });
  const white = mat('#f4efe6');
  const grey = mat('#c3c6cc', { roughness: 0.4 });
  const dark = mat('#4a4f5a', { roughness: 0.45, metalness: 0.3, side: T.DoubleSide });
  const orange = mat('#ff8a3d', { emissiveIntensity: 0.25 });
  const glass = mat('#123a78', { roughness: 0.08, metalness: 0.3, emissive: '#1d4f9e', emissiveIntensity: 0.35 });

  const add = (geo, material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    ship.add(m);
    return m;
  };

  // Solid of revolution along x, from [radius, x] pairs ordered tail to front
  const lathe = (pts) => {
    const g = new T.LatheGeometry(pts.map(([r, x]) => new T.Vector2(r, x)), 48);
    g.rotateZ(-Math.PI / 2);
    return g;
  };

  // Hull: cylinder with rounded ends, 0.55 long and 0.16 across
  const hull = [[0, -0.275]];
  const f = 0.045;
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    hull.push([0.08 - f + f * Math.sin(a), -0.275 + f - f * Math.cos(a)]);
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    hull.push([0.08 - f + f * Math.cos(a), 0.275 - f + f * Math.sin(a)]);
  }
  hull.push([0, 0.275]);
  add(lathe(hull), white);

  // Nose: 0.22 long cone with a rounded tip
  const nose = [[0.069, 0.27], [0.064, 0.305], [0.05, 0.37], [0.034, 0.43], [0.024, 0.466]];
  for (let i = 1; i <= 5; i++) {
    const a = (i / 6) * Math.PI / 2;
    nose.push([0.024 * Math.cos(a), 0.466 + 0.029 * Math.sin(a)]);
  }
  nose.push([0, 0.495]);
  add(lathe(nose), grey);

  // Cockpit: half-ellipsoid on top, just behind the nose
  const cockpit = add(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0.18, 0.069, 0);
  cockpit.scale.set(0.07, 0.045, 0.04);

  // Stripe
  const stripe = new T.TorusGeometry(0.08, 0.007, 12, 64);
  stripe.rotateY(Math.PI / 2);
  add(stripe, orange);

  const plate = (pts) => {
    const s = new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b)));
    return new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  };

  // Tail fin
  const fin = plate([[-0.08, 0.07], [-0.265, 0.07], [-0.285, 0.235]]);
  fin.translate(0, 0, -0.01);
  add(fin, orange);

  // Wings and their tip lights
  const lamp = mat('#ffd9a0', { emissive: '#ffb45e', emissiveIntensity: 2 });
  for (const s of [-1, 1]) {
    const wing = plate([[0.0, s * 0.065], [-0.27, s * 0.065], [-0.37, s * 0.345]]);
    wing.rotateX(Math.PI / 2);
    wing.translate(0, -0.02, 0);
    add(wing, white);
    add(new T.SphereGeometry(0.014, 16, 12), lamp, -0.365, -0.03, s * 0.345);
  }

  // Engines, nozzles and glow
  const along = (rFront, rBack, len, open) => {
    const g = new T.CylinderGeometry(rFront, rBack, len, 32, 1, open);
    g.rotateZ(-Math.PI / 2);
    return g;
  };
  const disc = new T.CircleGeometry(0.036, 32);
  disc.rotateY(-Math.PI / 2);
  const discMat = mat('#cdeeff', { emissive: '#8fd4ff', emissiveIntensity: 2.2 });

  // Light cone, 0.3 long: short slices, each fainter than the one ahead of it
  const slices = 10;
  const step = 0.3 / slices;
  const glow = [];
  for (let i = 0; i < slices; i++) {
    const u0 = i / slices;
    const u1 = (i + 1) / slices;
    const fade = Math.pow(1 - (u0 + u1) / 2, 1.4);
    glow.push({
      geo: along(0.036 * (1 - u0), 0.036 * (1 - u1), step, true),
      material: new T.MeshStandardMaterial({
        color: '#000000', emissive: '#6fc3ff', emissiveIntensity: 1.5,
        transparent: true, opacity: 0.7 * fade, depthWrite: false
      }),
      x: -(i + 0.5) * step
    });
  }

  for (const s of [-1, 1]) {
    const y = -0.067, z = s * 0.096;
    add(along(0.04, 0.04, 0.2, false), dark, -0.35, y, z);
    add(along(0.031, 0.045, 0.056, true), dark, -0.477, y, z);
    add(disc, discMat, -0.482, y, z);
    for (const g of glow) add(g.geo, g.material, -0.49 + g.x, y, z);
  }

  // Centre the whole length (nose tip to glow end) and fill the unit sphere
  ship.scale.setScalar(1.52);
  ship.position.x = 0.1475 * 1.52;
  return root;
};
