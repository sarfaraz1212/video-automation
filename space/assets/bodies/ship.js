// A sleek warm-white delta spaceship with a blue canopy, orange trim, twin canted fins and two large engines with blue-white plumes, made to be seen from behind.
export default (k) => {
  const T = k.THREE;
  const ship = new T.Group();

  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25, emissive: color, emissiveIntensity: 0.1, ...o });
  const white = mat('#e9e6df'), grey = mat('#8f96a3'), dark = mat('#333945', { side: T.DoubleSide }), orange = mat('#ff8a3d', { emissiveIntensity: 0.35 });
  const glass = mat('#14417f', { roughness: 0.08, emissive: '#2a66c4', emissiveIntensity: 0.45 });
  const light = (color, strength) => mat('#000000', { emissive: color, emissiveIntensity: strength });

  const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const along = (g) => g.rotateZ(-Math.PI / 2);      // a lathe or cylinder axis turned to +x (the nose)
  const lathe = (pts) => along(new T.LatheGeometry(pts.map(([r, x]) => new T.Vector2(r, x)), 48));
  const plate = (pts, depth) => new T.ExtrudeGeometry(new T.Shape(pts.map(([a, b]) => new T.Vector2(a, b))), { depth, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 });
  const bar = (parent, material, [x1, z1], [x2, z2], y, w) => {
    const m = add(parent, new T.BoxGeometry(Math.hypot(x2 - x1, z2 - z1), w, w), material, (x1 + x2) / 2, y, (z1 + z2) / 2);
    m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    return m;
  };

  // fuselage, a little flattened, with a closed dark stern
  add(ship, lathe([[0, -0.6], [0.17, -0.6], [0.21, -0.52], [0.225, -0.2], [0.2, 0.15], [0.14, 0.5], [0.07, 0.78], [0, 0.95]]), white).scale.y = 0.72;
  add(ship, new T.CircleGeometry(0.155, 40).rotateY(-Math.PI / 2), dark, -0.603, 0, 0).scale.y = 0.72;
  add(ship, new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0.08, 0.13, 0).scale.set(0.3, 0.13, 0.11);
  add(ship, new T.BoxGeometry(0.42, 0.035, 0.07), orange, -0.38, 0.157, 0);

  for (const s of [-1, 1]) {
    // wing, lifted a little toward its tip so that its face shows from behind
    const wing = new T.Group();
    wing.position.y = -0.04;
    wing.rotation.x = -s * 0.16;
    ship.add(wing);
    add(wing, plate([[0.28, s * 0.14], [-0.34, s * 0.92], [-0.6, s * 0.92], [-0.52, s * 0.14]], 0.035).rotateX(Math.PI / 2), white, 0, 0.018, 0);
    bar(wing, orange, [0.28, s * 0.14], [-0.34, s * 0.92], 0.03, 0.026);
    bar(wing, grey, [-0.53, s * 0.3], [-0.59, s * 0.86], 0.03, 0.05);
    add(wing, new T.BoxGeometry(0.3, 0.13, 0.025), orange, -0.47, 0.06, s * 0.925);
    add(wing, new T.SphereGeometry(0.024, 16, 12), light(s < 0 ? '#ff5a48' : '#58ff9a', 2.4), -0.62, 0.02, s * 0.925);

    // canted tail fin
    const fin = new T.Group();
    fin.position.set(0, 0.1, s * 0.13);
    fin.rotation.x = s * 0.45;
    ship.add(fin);
    add(fin, plate([[-0.16, 0], [-0.52, 0], [-0.64, 0.34], [-0.48, 0.34]], 0.022), white, 0, 0, -0.011);
    add(fin, new T.BoxGeometry(0.17, 0.035, 0.034), orange, -0.56, 0.34, 0);

    // engine: nacelle, collar, nozzle, glow and plume
    const z = s * 0.29, y = -0.04;
    add(ship, lathe([[0.1, -0.78], [0.138, -0.66], [0.14, -0.3], [0.1, -0.12], [0, -0.05]]), grey, 0, y, z);
    add(ship, new T.TorusGeometry(0.14, 0.014, 12, 48).rotateY(Math.PI / 2), orange, -0.5, y, z);
    add(ship, along(new T.CylinderGeometry(0.11, 0.135, 0.12, 40, 1, true)), dark, -0.82, y, z);
    add(ship, new T.TorusGeometry(0.1, 0.012, 12, 48).rotateY(Math.PI / 2), light('#58b8ff', 2), -0.87, y, z);
    add(ship, new T.CircleGeometry(0.095, 40).rotateY(-Math.PI / 2), light('#4aa0ff', 1.3), -0.8, y, z);
    add(ship, new T.CircleGeometry(0.045, 32).rotateY(-Math.PI / 2), light('#e8f8ff', 2.6), -0.803, y, z);
    const plume = new T.Group();
    plume.position.set(-0.86, y, z);
    ship.add(plume);
    for (const [r, len, color, opacity] of [[0.085, 0.55, '#2f7dff', 0.22], [0.055, 0.38, '#7fd0ff', 0.3], [0.03, 0.22, '#e8f8ff', 0.4]]) {
      add(plume, along(new T.CylinderGeometry(r, 0, len, 32, 1, true)), new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), -len / 2, 0, 0);
    }
    k.onFrame((t) => { plume.scale.x = 1 + 0.09 * Math.sin(23 * t + s) + 0.05 * Math.sin(37 * t); });
  }

  // centred between nose and nozzles
  ship.position.x = -0.02;
  const root = new T.Group();
  root.add(ship);
  return root;
};
