import * as THREE from 'three';

export function buildCanyon(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const rock = new THREE.MeshStandardMaterial({ color: 0x695d52, roughness: .94, metalness: .04 });
  const sunlitRock = new THREE.MeshStandardMaterial({ color: 0x927e6b, roughness: .96 });
  const shadowRock = new THREE.MeshStandardMaterial({ color: 0x394b50, roughness: .9 });
  const mineral = new THREE.MeshStandardMaterial({ color: 0x277d7c, emissive: 0x0a3439, emissiveIntensity: .55, roughness: .42 });
  const water = new THREE.MeshPhysicalMaterial({ color: 0x1d8390, metalness: .25, roughness: .2, transparent: true, opacity: .88, clearcoat: .8, clearcoatRoughness: .16 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(52, 1400, 12, 90), water);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -8, -570);
  group.add(floor);

  // Layered cliff faces replace the repeated simple cone silhouette.
  for (let z = 28; z > -1120; z -= 34) {
    for (const side of [-1, 1]) {
      const h = THREE.MathUtils.randFloat(28, 62);
      const width = THREE.MathUtils.randFloat(14, 25);
      const cliff = new THREE.Mesh(new THREE.ConeGeometry(width, h, 5, 3), Math.random() > .5 ? rock : sunlitRock);
      cliff.position.set(side * (27 + Math.random() * 7), h / 2 - 8, z - THREE.MathUtils.randFloat(0, 18));
      cliff.rotation.z = side * THREE.MathUtils.randFloat(.04, .24);
      cliff.castShadow = true;
      cliff.receiveShadow = true;
      group.add(cliff);

      // Angular boulders and strata give the canyon a less procedural outline.
      for (let layer = 0; layer < 3; layer++) {
        const boulder = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), layer === 1 ? shadowRock : rock);
        boulder.scale.set(
          THREE.MathUtils.randFloat(5, 11),
          THREE.MathUtils.randFloat(3, 8),
          THREE.MathUtils.randFloat(7, 15)
        );
        boulder.position.set(
          side * (THREE.MathUtils.randFloat(19, 31)),
          THREE.MathUtils.randFloat(-3, 15),
          z - layer * 8 - THREE.MathUtils.randFloat(0, 12)
        );
        boulder.rotation.set(Math.random() * .5, Math.random() * Math.PI, Math.random() * .35);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        group.add(boulder);
      }

      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(THREE.MathUtils.randFloat(4, 9), 1.4, THREE.MathUtils.randFloat(15, 30)),
        shadowRock
      );
      ledge.position.set(side * 20, THREE.MathUtils.randFloat(2, 14), z - 8);
      ledge.rotation.z = side * -.06;
      ledge.castShadow = true;
      group.add(ledge);

      if (Math.random() > .48) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(.12, THREE.MathUtils.randFloat(2, 6), THREE.MathUtils.randFloat(5, 12)), mineral);
        seam.position.set(side * THREE.MathUtils.randFloat(18, 23), THREE.MathUtils.randFloat(3, 12), z - 12);
        seam.rotation.z = side * .2;
        group.add(seam);
      }
    }
  }

  // Distant mesas establish scale beyond the immediate canyon walls.
  for (let i = 0; i < 22; i++) {
    const mesa = new THREE.Mesh(
      new THREE.CylinderGeometry(THREE.MathUtils.randFloat(12, 28), THREE.MathUtils.randFloat(20, 38), THREE.MathUtils.randFloat(28, 75), 6, 2),
      i % 3 === 0 ? sunlitRock : shadowRock
    );
    mesa.position.set(THREE.MathUtils.randFloatSpread(340), -5, -180 - Math.random() * 1050);
    mesa.castShadow = true;
    group.add(mesa);
  }

  const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffd4a1 }));
  sun.position.set(45, 42, -280);
  scene.add(sun);

  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x8eafb8, transparent: true, opacity: .045, side: THREE.BackSide, depthWrite: false })
  );
  haze.scale.set(420, 190, 720);
  haze.position.set(0, 45, -440);
  scene.add(haze);

  const dustPositions = [];
  for (let i = 0; i < 900; i++) dustPositions.push(THREE.MathUtils.randFloatSpread(90), THREE.MathUtils.randFloat(-7, 34), -Math.random() * 1100);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xffd7ad, size: .16, transparent: true, opacity: .38, depthWrite: false }));
  group.add(dust);


  // Layered geological shelves and scattered basalt provide stronger scale cues
  // without introducing hundreds of independently animated draw calls.
  const strataMaterial = new THREE.MeshStandardMaterial({
    color: 0x806f61, roughness: .92, metalness: .02
  });
  const strataDark = new THREE.MeshStandardMaterial({
    color: 0x34464b, roughness: .88, metalness: .04
  });
  for (let i = 0; i < 92; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 12 - Math.floor(i / 2) * 24 - THREE.MathUtils.randFloat(0, 13);
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(THREE.MathUtils.randFloat(5, 13), THREE.MathUtils.randFloat(.7, 1.8), THREE.MathUtils.randFloat(10, 23)),
      i % 4 === 0 ? strataDark : strataMaterial
    );
    shelf.position.set(side * THREE.MathUtils.randFloat(20, 29), THREE.MathUtils.randFloat(-1, 20), z);
    shelf.rotation.set(THREE.MathUtils.randFloat(-.08, .08), THREE.MathUtils.randFloat(-.12, .12), side * THREE.MathUtils.randFloat(-.16, .16));
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
  }

  // Instanced talus rocks add close-range detail at a controlled draw-call cost.
  const talusGeometry = new THREE.IcosahedronGeometry(1, 1);
  const talus = new THREE.InstancedMesh(talusGeometry, strataDark, 260);
  const talusLight = new THREE.InstancedMesh(talusGeometry, strataMaterial, 180);
  const dummy = new THREE.Object3D();
  let darkIndex = 0;
  let lightIndex = 0;
  for (let i = 0; i < 440; i++) {
    const side = Math.random() > .5 ? -1 : 1;
    dummy.position.set(
      side * THREE.MathUtils.randFloat(13, 32),
      THREE.MathUtils.randFloat(-7, 9),
      THREE.MathUtils.randFloat(-1100, 40)
    );
    const scale = THREE.MathUtils.randFloat(0.35, 1.8);
    dummy.scale.set(scale * THREE.MathUtils.randFloat(1, 2.2), scale * .55, scale * THREE.MathUtils.randFloat(1.2, 2.8));
    dummy.rotation.set(Math.random() * .7, Math.random() * Math.PI, Math.random() * .6);
    dummy.updateMatrix();
    if (i % 3 === 0) talusLight.setMatrixAt(lightIndex++, dummy.matrix);
    else talus.setMatrixAt(darkIndex++, dummy.matrix);
  }
  talus.count = darkIndex;
  talusLight.count = lightIndex;
  talus.castShadow = true;
  talus.receiveShadow = true;
  talusLight.castShadow = true;
  talusLight.receiveShadow = true;
  group.add(talus, talusLight);

  // Mineral seams now have small crystal clusters that catch the canyon light.
  const crystalMaterial = new THREE.MeshStandardMaterial({
    color: 0x42d9d0, emissive: 0x087c83, emissiveIntensity: 1.15,
    metalness: .42, roughness: .24
  });
  const crystalGeometry = new THREE.OctahedronGeometry(.55, 0);
  const crystals = new THREE.InstancedMesh(crystalGeometry, crystalMaterial, 84);
  for (let i = 0; i < 84; i++) {
    const side = i % 2 ? 1 : -1;
    dummy.position.set(side * THREE.MathUtils.randFloat(17, 24), THREE.MathUtils.randFloat(2, 13), THREE.MathUtils.randFloat(-1080, 25));
    dummy.scale.set(THREE.MathUtils.randFloat(.5, 1.5), THREE.MathUtils.randFloat(1, 2.8), THREE.MathUtils.randFloat(.5, 1.4));
    dummy.rotation.set(Math.random() * .4, Math.random() * Math.PI, Math.random() * .4);
    dummy.updateMatrix();
    crystals.setMatrixAt(i, dummy.matrix);
  }
  crystals.castShadow = true;
  group.add(crystals);

  // Long low-opacity cloud banks soften the far horizon and add depth separation.
  const cloudMaterial = new THREE.MeshBasicMaterial({
    color: 0xc2d7d7, transparent: true, opacity: .055,
    depthWrite: false, side: THREE.DoubleSide
  });
  for (let i = 0; i < 9; i++) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), cloudMaterial);
    cloud.scale.set(THREE.MathUtils.randFloat(38, 85), THREE.MathUtils.randFloat(5, 12), THREE.MathUtils.randFloat(18, 36));
    cloud.position.set(THREE.MathUtils.randFloatSpread(190), THREE.MathUtils.randFloat(22, 55), -180 - i * 112);
    group.add(cloud);
  }

  return { group, dust };
}
