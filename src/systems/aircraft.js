import * as THREE from 'three';

export const AIRCRAFT = {
  vanguard: { name: 'VANGUARD // A-01', role: 'BALANCED INTERCEPTOR', color: 0x6ce7dc, maxHealth: 100, cruiseSpeed: 145, boostSpeed: 230, boostDrain: 35, boostRecharge: 17 },
  phantom: { name: 'PHANTOM // X-02', role: 'HIGH-SPEED INTERCEPTOR', color: 0x9c8cff, maxHealth: 82, cruiseSpeed: 165, boostSpeed: 265, boostDrain: 42, boostRecharge: 15 },
  bulwark: { name: 'BULWARK // H-03', role: 'HEAVY ASSAULT CRAFT', color: 0xffa36d, maxHealth: 135, cruiseSpeed: 125, boostSpeed: 195, boostDrain: 27, boostRecharge: 20 }
};

function surface(points, material) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) shape.lineTo(point[0], point[1]);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

export function createJet(aircraftId = 'vanguard') {
  const aircraft = AIRCRAFT[aircraftId] || AIRCRAFT.vanguard;
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x263d4a, metalness: .84, roughness: .27 });
  const armour = new THREE.MeshStandardMaterial({ color: 0x526b78, metalness: .78, roughness: .32 });
  const edge = new THREE.MeshStandardMaterial({ color: aircraft.color, metalness: .62, roughness: .2, emissive: aircraft.color, emissiveIntensity: 1.25 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x173b50, metalness: .55, roughness: .1, transparent: true, opacity: .9 });
  const bodyLength = aircraftId === 'bulwark' ? 7.1 : aircraftId === 'phantom' ? 6.8 : 6.2;
  const body = new THREE.Mesh(new THREE.ConeGeometry(aircraftId === 'bulwark' ? .92 : .68, bodyLength, 10), dark);
  body.rotation.x = -Math.PI / 2; body.position.z = -1; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.3, aircraftId === 'phantom' ? 2.1 : 1.55, 10), edge);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -4.65; g.add(nose);

  const wingProfiles = {
    vanguard: [[0,-.2],[.8,-1.0],[3.1,1.0],[2.85,1.75],[.55,1.2],[0,.8]],
    phantom: [[0,-.25],[.55,-1.2],[4.1,1.15],[3.55,1.55],[.45,.65],[0,.55]],
    bulwark: [[0,-.25],[1.0,-1.35],[3.55,.15],[3.45,1.85],[1.0,1.5],[0,1.1]]
  };
  const profile = wingProfiles[aircraftId] || wingProfiles.vanguard;
  for (const side of [-1, 1]) {
    const points = profile.map(([x,z]) => [x * side, z]);
    if (side < 0) points.reverse();
    const wing = surface(points, dark);
    wing.position.set(0, -.05, -.35); g.add(wing);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(aircraftId === 'bulwark' ? 2.0 : 1.5, .035, .12), edge);
    stripe.position.set(side * (aircraftId === 'phantom' ? 2.1 : 1.65), .035, .1); stripe.rotation.y = side * -.2; g.add(stripe);

    const wingRail = new THREE.Mesh(new THREE.BoxGeometry(.055, .075, aircraftId === 'bulwark' ? 2.35 : 2.0), edge);
    wingRail.position.set(side * (aircraftId === 'bulwark' ? 2.45 : aircraftId === 'phantom' ? 2.75 : 2.1), .045, -.05);
    wingRail.rotation.y = side * -.12; g.add(wingRail);
    const hardpoint = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 1.15, 10), armour);
    hardpoint.rotation.x = Math.PI / 2; hardpoint.position.set(side * (aircraftId === 'bulwark' ? 2.65 : 2.05), -.13, .25); g.add(hardpoint);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(.13, aircraftId === 'bulwark' ? 1.1 : .78, aircraftId === 'phantom' ? 1.5 : 1.15), armour);
    fin.position.set(side * .5, .48, 1.35); fin.rotation.z = side * .12; g.add(fin);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(.24, .34, .75, 14), edge);
    engine.rotation.x = Math.PI / 2; engine.position.set(side * (aircraftId === 'bulwark' ? .62 : .43), -.12, 2.25); g.add(engine);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(.22, 1.5, 12), new THREE.MeshBasicMaterial({ color: aircraft.color, transparent: true, opacity: .72 }));
    flame.rotation.x = Math.PI / 2; flame.position.set(engine.position.x, -.12, 3.15); flame.scale.set(.65, .6, .65); g.add(flame);
    g.userData.flames ||= []; g.userData.flames.push(flame);
  }

  if (aircraftId === 'phantom') {
    for (const side of [-1, 1]) {
      const canard = surface([[0,-.2],[.55,-.55],[1.35,.15],[.3,.35]], edge);
      canard.position.set(side * .45, .05, -2.45); g.add(canard);
    }
    const spine = new THREE.Mesh(new THREE.BoxGeometry(.16,.16,3.1), edge);
    spine.position.set(0,.52,-1.2); g.add(spine);
  } else if (aircraftId === 'bulwark') {
    const turret = new THREE.Mesh(new THREE.BoxGeometry(1.5,.38,1.25), armour);
    turret.position.set(0,.48,-.1); g.add(turret);
    for (const side of [-1,1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,2.5,12), dark);
      pod.rotation.x = Math.PI/2; pod.position.set(side*2.45,-.02,-.1); g.add(pod);
      const muzzle = new THREE.Mesh(new THREE.TorusGeometry(.23,.055,8,14), edge);
      muzzle.position.set(side*2.45,-.02,-1.38); g.add(muzzle);
    }
  } else {
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(.42,.18,2.2), armour);
    dorsal.position.set(0,.46,-.8); g.add(dorsal);
  }

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(.55, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.scale.set(1, 1.1, 2); canopy.position.set(0, .48, -1.7); g.add(canopy);
  // Small navigation lamps and an armoured canopy frame add readable scale.
  for (const side of [-1, 1]) {
    const nav = new THREE.Mesh(new THREE.SphereGeometry(.105, 10, 8), new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff5b50 : 0x54f2c2 }));
    nav.position.set(side * (aircraftId === 'bulwark' ? 3.25 : 2.9), .08, -.05); g.add(nav);
    const lamp = new THREE.PointLight(side < 0 ? 0xff4c43 : 0x47eac4, 1.1, 5);
    lamp.position.copy(nav.position); g.add(lamp);
  }
  const canopyFrame = new THREE.Mesh(new THREE.TorusGeometry(.48, .045, 8, 20, Math.PI), edge);
  canopyFrame.rotation.x = Math.PI / 2; canopyFrame.scale.set(1, 1.7, 1); canopyFrame.position.set(0, .53, -1.75); g.add(canopyFrame);
  const glow = new THREE.PointLight(aircraft.color, 3.2, 10);
  glow.position.set(0, 0, 2.8); g.add(glow);
  g.userData.glow = glow;
  g.position.set(0, 2, 0);
  return g;
}
