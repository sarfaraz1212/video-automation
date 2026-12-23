import { scene } from '../lib/director.js';

scene('sc-00000001', (k) => {
  k.stars();
  k.sunlight({ from: [4, 1.5, 3] });
  const mars = k.planet('mars', { radius: 1 });
  return {
    update(t, b) {
      mars.rotation.y = 0.35 * t;
      k.camera.position.set(k.lerp(-0.6, 0.4, k.ease(b(0))), 0.3, k.lerp(8, 6, k.ease(b(0))));
      k.camera.lookAt(0, -0.2, 0);
    },
  };
});
