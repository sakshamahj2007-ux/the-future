import * as THREE from 'three';

export const AIRCRAFT = {
  vanguard: { name: 'VANGUARD // A-01', role: 'BALANCED INTERCEPTOR', color: 0x6ce7dc, maxHealth: 100, cruiseSpeed: 145, boostSpeed: 230, boostDrain: 35, boostRecharge: 17, class: 'STANDARD' },
  phantom: { name: 'PHANTOM // X-02', role: 'HIGH-SPEED INTERCEPTOR', color: 0x9c8cff, maxHealth: 82, cruiseSpeed: 165, boostSpeed: 265, boostDrain: 42, boostRecharge: 15, class: 'SPEED' },
  bulwark: { name: 'BULWARK // H-03', role: 'HEAVY ASSAULT CRAFT', color: 0xffa36d, maxHealth: 135, cruiseSpeed: 125, boostSpeed: 195, boostDrain: 27, boostRecharge: 20, class: 'HEAVY' },
  tempest: { name: 'TEMPEST // F-04', role: 'AGILE DOGFIGHTER', color: 0xff5d68, maxHealth: 92, cruiseSpeed: 158, boostSpeed: 248, boostDrain: 37, boostRecharge: 18, class: 'AGILITY' },
  wraith: { name: 'WRAITH // S-05', role: 'LOW-OBSERVABLE STRIKER', color: 0x9aacc4, maxHealth: 88, cruiseSpeed: 152, boostSpeed: 242, boostDrain: 36, boostRecharge: 17, class: 'STEALTH' },
  talon: { name: 'TALON // D-06', role: 'CLOSE-RANGE INTERCEPTOR', color: 0xe9b85e, maxHealth: 96, cruiseSpeed: 150, boostSpeed: 238, boostDrain: 34, boostRecharge: 19, class: 'CLOSE COMBAT' },
  spectre: { name: 'SPECTRE // I-07', role: 'ADVANCED INTERCEPTOR', color: 0x65a8ff, maxHealth: 105, cruiseSpeed: 160, boostSpeed: 250, boostDrain: 38, boostRecharge: 17, class: 'INTERCEPTOR' },
  valkyrie: { name: 'VALKYRIE // V-08', role: 'PRECISION STRIKE FIGHTER', color: 0xe7e5d9, maxHealth: 112, cruiseSpeed: 142, boostSpeed: 225, boostDrain: 32, boostRecharge: 18, class: 'STRIKE' },
  revenant: { name: 'REVENANT // R-09', role: 'EXPERIMENTAL ASSAULT', color: 0xb65d86, maxHealth: 125, cruiseSpeed: 148, boostSpeed: 235, boostDrain: 33, boostRecharge: 18, class: 'EXPERIMENTAL' },
  eclipse: { name: 'ECLIPSE // AEGIS-0', role: 'CLASSIFIED PROTOTYPE', color: 0x65f4ed, maxHealth: 190, cruiseSpeed: 205, boostSpeed: 330, boostDrain: 24, boostRecharge: 25, class: 'LEGENDARY' }
};

function surface(points, material) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (const point of points.slice(1)) shape.lineTo(point[0], point[1]);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .16, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .055, bevelThickness: .045, curveSegments: 4 }), material);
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
  const bodyLength = ['bulwark','revenant','eclipse'].includes(aircraftId) ? 7.1 : ['phantom','wraith','spectre'].includes(aircraftId) ? 6.8 : 6.2;
  const body = new THREE.Mesh(new THREE.ConeGeometry(aircraftId === 'bulwark' ? .92 : .68, bodyLength, 10), dark);
  body.rotation.x = -Math.PI / 2; body.position.z = -1; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.3, aircraftId === 'phantom' ? 2.1 : 1.55, 10), edge);
  nose.rotation.x = -Math.PI / 2; nose.position.z = -4.65; g.add(nose);

  const wingProfiles = {
    vanguard: [[0,-.2],[.8,-1.0],[3.1,1.0],[2.85,1.75],[.55,1.2],[0,.8]],
    phantom: [[0,-.25],[.55,-1.2],[4.1,1.15],[3.55,1.55],[.45,.65],[0,.55]],
    bulwark: [[0,-.25],[1.0,-1.35],[3.55,.15],[3.45,1.85],[1.0,1.5],[0,1.1]],
    tempest: [[0,-.25],[.55,-1.0],[3.65,.1],[2.9,1.55],[.55,1.0],[0,.65]],
    wraith: [[0,-.2],[.4,-1.5],[4.0,.85],[3.25,1.25],[.4,.7],[0,.5]],
    talon: [[0,-.25],[.9,-.85],[3.45,.7],[3.1,1.9],[.7,1.15],[0,.7]],
    spectre: [[0,-.25],[.65,-1.3],[3.8,.65],[3.25,1.85],[.5,1.15],[0,.7]],
    valkyrie: [[0,-.2],[1.05,-1.05],[3.7,.2],[3.5,1.65],[.75,1.25],[0,.75]],
    revenant: [[0,-.3],[1.1,-1.45],[3.35,.0],[3.8,1.8],[.8,1.35],[0,.8]],
    eclipse: [[0,-.2],[.45,-1.65],[4.35,.9],[3.8,1.9],[.45,.9],[0,.65]]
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
    const engineX = side * (aircraftId === 'bulwark' ? .62 : .43);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(.27, .38, .88, 20, 2), armour);
    engine.rotation.x = Math.PI / 2; engine.position.set(engineX, -.12, 2.25); engine.userData.part = 'turbofan-housing'; g.add(engine);
    // Recessed turbine throat, machined nozzle lip and inner ignition core.
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(.205, .245, .2, 16), dark);
    nozzle.rotation.x = Math.PI / 2; nozzle.position.set(engineX, -.12, 2.64); g.add(nozzle);
    const nozzleLip = new THREE.Mesh(new THREE.TorusGeometry(.255, .045, 8, 18), armour);
    nozzleLip.position.set(engineX, -.12, 2.67); g.add(nozzleLip);
    const ignitionCore = new THREE.Mesh(new THREE.SphereGeometry(.145, 12, 8), new THREE.MeshBasicMaterial({ color: aircraft.color }));
    ignitionCore.position.set(engineX, -.12, 2.69); g.add(ignitionCore);
    g.userData.engineCores ||= []; g.userData.engineCores.push(ignitionCore);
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
  } else if (['tempest','talon','spectre','valkyrie','revenant','wraith','eclipse'].includes(aircraftId)) {
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(aircraftId === 'eclipse' ? .72 : .42, .2, aircraftId === 'eclipse' ? 3.1 : 2.2), aircraftId === 'eclipse' ? edge : armour);
    dorsal.position.set(0, aircraftId === 'eclipse' ? .55 : .46, -.8); g.add(dorsal);
    if (['tempest','talon','spectre','valkyrie','revenant','eclipse'].includes(aircraftId)) {
      for (const side of [-1,1]) {
        const canard = surface([[0,-.15],[.42,-.48],[1.15,.05],[.28,.3]], aircraftId === 'eclipse' ? edge : armour);
        canard.position.set(side * .52, .02, -2.55); g.add(canard);
      }
    }
    if (aircraftId === 'wraith' || aircraftId === 'eclipse') {
      const spine = new THREE.Mesh(new THREE.BoxGeometry(aircraftId === 'eclipse' ? .32 : .18,.2,3.6), edge);
      spine.position.set(0,.56,-1.0); g.add(spine);
      const sensor = new THREE.Mesh(new THREE.SphereGeometry(.22,12,10), edge);
      sensor.position.set(0,.58,-3.05); g.add(sensor);
    }
    if (aircraftId === 'valkyrie' || aircraftId === 'revenant' || aircraftId === 'eclipse') {
      for (const side of [-1,1]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,1.8,12), dark);
        pod.rotation.x = Math.PI/2; pod.position.set(side * (aircraftId === 'eclipse' ? 1.35 : 1.75), -.08, -.2); g.add(pod);
      }
    }
    if (aircraftId === 'eclipse') {
      for (const side of [-1,1]) {
        const stabilizer = surface([[0,-.1],[.4,-.8],[1.25,.45],[.35,.7]], edge);
        stabilizer.position.set(side * .48,.08,1.2); g.add(stabilizer);
      }
    }
  } else {
    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(.42,.18,2.2), armour);
    dorsal.position.set(0,.46,-.8); g.add(dorsal);
  }

  // Flush service panels, heat vents and access seams break up the broad
  // procedural surfaces so the airframes read as engineered machines.
  const panelMaterial = new THREE.MeshStandardMaterial({ color: 0x718590, metalness: .72, roughness: .38 });
  const seamMaterial = new THREE.MeshStandardMaterial({ color: 0x142832, metalness: .48, roughness: .55 });
  for (const side of [-1, 1]) {
    const wingPanel = new THREE.Mesh(new THREE.BoxGeometry(1.05, .035, .58), panelMaterial);
    wingPanel.position.set(side * 2.15, .015, .52);
    wingPanel.rotation.y = side * -.12;
    g.add(wingPanel);
    const panelSeam = new THREE.Mesh(new THREE.BoxGeometry(.035, .045, .62), seamMaterial);
    panelSeam.position.set(side * 2.15, .038, .52);
    panelSeam.rotation.y = side * -.12;
    g.add(panelSeam);
    for (let vent = 0; vent < 3; vent++) {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(.055, .035, .28), seamMaterial);
      intake.position.set(side * .53, .12, -.65 + vent * .22);
      intake.rotation.y = side * -.18;
      g.add(intake);
    }
    const serviceLatch = new THREE.Mesh(new THREE.BoxGeometry(.22, .045, .12), edge);
    serviceLatch.position.set(side * .72, .055, -.05);
    g.add(serviceLatch);
  }
  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(.12, .055, 1.15), panelMaterial);
  dorsalSpine.position.set(0, .47, .72);
  g.add(dorsalSpine);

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
  g.scale.setScalar(1.22);\n  g.userData.aircraftId = aircraftId;\n  g.position.set(0, 2, 0);
  return g;
}
