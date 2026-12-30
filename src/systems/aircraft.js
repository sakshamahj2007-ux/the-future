import * as THREE from 'three';

export const AIRCRAFT = {
  vanguard: { name: 'VANGUARD // A-01', role: 'BALANCED INTERCEPTOR', color: 0x6ce7dc, maxHealth: 100, cruiseSpeed: 145, boostSpeed: 230, boostDrain: 35, boostRecharge: 17 },
  phantom: { name: 'PHANTOM // X-02', role: 'HIGH-SPEED INTERCEPTOR', color: 0x9c8cff, maxHealth: 82, cruiseSpeed: 165, boostSpeed: 265, boostDrain: 42, boostRecharge: 15 },
  bulwark: { name: 'BULWARK // H-03', role: 'HEAVY ASSAULT CRAFT', color: 0xffa36d, maxHealth: 135, cruiseSpeed: 125, boostSpeed: 195, boostDrain: 27, boostRecharge: 20 }
};

export function createJet(aircraftId = 'vanguard') {
  const aircraft = AIRCRAFT[aircraftId] || AIRCRAFT.vanguard;
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x263d4a, metalness: .82, roughness: .3 });
  const edge = new THREE.MeshStandardMaterial({ color: aircraft.color, metalness: .65, roughness: .24, emissive: aircraft.color, emissiveIntensity: 1.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x173b50, metalness: .55, roughness: .12, transparent: true, opacity: .88 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(.72, 6.2, 8), dark);
  body.rotation.x = -Math.PI / 2; body.position.z = -1; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.34, 1.5, 8), edge);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -4.6; g.add(nose);
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(4.1, .13, 1.65), dark);
    wing.position.set(side * 1.5, 0, -.7); wing.rotation.y = side * .12; wing.castShadow = true; g.add(wing);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(.12, .85, 1.15), dark);
    fin.position.set(side * .45, .45, 1.4); fin.rotation.z = side * .15; g.add(fin);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .65, 12), edge);
    engine.rotation.x = Math.PI / 2; engine.position.set(side * .43, -.08, 2.15); g.add(engine);
  }
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(1, 1.1, 2); canopy.position.set(0, .48, -1.7); g.add(canopy);
  const glow = new THREE.PointLight(aircraft.color, 3, 9);
  glow.position.set(0, 0, 2.6); g.add(glow);
  g.position.set(0, 2, 0);
  return g;
}
