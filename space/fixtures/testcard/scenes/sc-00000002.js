import { scene } from '../lib/director.js';

scene('sc-00000002', (k) => {
  k.stars();
  k.sunlight({ from: [-4, 2, 4] });
  const earth = k.planet('earth', { radius: 1 });
  const moon = k.planet('moon', { radius: 0.2727 });      // 1737.4 km / 6371.0 km
  return {
    update(t, b) {
      earth.rotation.y = 0.3 * t;
      moon.rotation.y = 0.1 * t;
      moon.position.set(k.lerp(1.6, 0.95, k.ease(b(0))), 1.45, 0.4);
      k.camera.position.set(0, 0.3, k.lerp(8.5, 7.5, b(0)));
      k.camera.lookAt(0.2, 0.2, 0);
    },
  };
});
