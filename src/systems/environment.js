import * as THREE from 'three';

function seeded(seed) {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

function createCanyonTextures() {
  const size = 128;
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const grain = Math.sin(x * 1.71 + y * .83) * 8 + Math.sin(x * .31 - y * 1.37) * 6;
      const strata = Math.sin(y * .39 + Math.sin(x * .11) * 1.8) * 13;
      const fleck = ((x * 37 + y * 19) % 17) - 8;
      const value = 112 + grain + strata + fleck;
      colorData[index] = THREE.MathUtils.clamp(value * 1.08, 0, 255);
      colorData[index + 1] = THREE.MathUtils.clamp(value * .91, 0, 255);
      colorData[index + 2] = THREE.MathUtils.clamp(value * .76, 0, 255);
      colorData[index + 3] = 255;
      const rough = 188 + Math.sin(x * .23) * 22 + Math.sin(y * .51 + x * .13) * 18;
      roughData[index] = roughData[index + 1] = roughData[index + 2] = THREE.MathUtils.clamp(rough, 0, 255);
      roughData[index + 3] = 255;
    }
  }
  const color = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  color.colorSpace = THREE.SRGBColorSpace;
  color.wrapS = color.wrapT = THREE.RepeatWrapping;
  color.repeat.set(5, 8);
  color.generateMipmaps = true;
  color.minFilter = THREE.LinearMipmapLinearFilter;
  color.magFilter = THREE.LinearFilter;
  color.needsUpdate = true;
  const roughness = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(5, 8);
  roughness.generateMipmaps = true;
  roughness.minFilter = THREE.LinearMipmapLinearFilter;
  roughness.magFilter = THREE.LinearFilter;
  roughness.needsUpdate = true;
  return { color, roughness };
}

function buildWall(side, random, materials) {
  const segments = 92;
  const rows = 9;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const near = [];
  const far = [];
  for (let j = 0; j <= segments; j++) {
    const z = 55 - j * 13.2;
    const drift = Math.sin(j * .19 + side) * 5 + Math.sin(j * .047) * 7;
    const base = side * (31 + drift);
    const crest = 30 + random() * 30 + Math.sin(j * .12) * 9;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      const rough = (Math.sin(j * .71 + i * 2.4) + Math.sin(j * .21 - i * 1.7)) * 1.35;
      const x = base + side * (t * (8 + rough) + Math.sin(t * 7 + j * .3) * 1.7);
      const y = -10 + t * crest + Math.sin(j * .31 + t * 8) * (1.2 + t * 2.5);
      positions.push(x, y, z);
      uvs.push(j / 15, t * 3.2);
      const shade = THREE.MathUtils.clamp(.68 + t * .25 + Math.sin(j * .23 + i) * .09, .38, 1);
      colors.push(shade * (side < 0 ? .82 : 1), shade * (side < 0 ? .91 : .83), shade * (side < 0 ? .88 : .72));
      if (j < segments && i < rows) {
        const a = j * (rows + 1) + i, b = a + rows + 1;
        if (side < 0) indices.push(a, b, a + 1, b, b + 1, a + 1);
        else indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const wall = new THREE.Mesh(geometry, materials.wall);
  wall.castShadow = true; wall.receiveShadow = true;
  return wall;
}

export function buildCanyon(scene) {
  const random = seeded(731942);
  const group = new THREE.Group();
  scene.add(group);
  const rockTextures = createCanyonTextures();
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: rockTextures.color, roughnessMap: rockTextures.roughness,
    bumpMap: rockTextures.color, bumpScale: .11, vertexColors: true, roughness: .94, metalness: .015,
    flatShading: false
  });
  const strataMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x766657, map: rockTextures.color, bumpMap: rockTextures.color, bumpScale: .08, roughness: .96 }),
    new THREE.MeshStandardMaterial({ color: 0x4b5551, map: rockTextures.color, bumpMap: rockTextures.color, bumpScale: .1, roughness: .98 }),
    new THREE.MeshStandardMaterial({ color: 0x9b8065, map: rockTextures.color, bumpMap: rockTextures.color, bumpScale: .07, roughness: .94 })
  ];
  const materials = { wall: wallMaterial };
  group.add(buildWall(-1, random, materials), buildWall(1, random, materials));

  // Broad, broken sediment bands follow the cliff contours instead of repeating box ledges.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 42; i++) {
      const z = 38 - i * 27 + (random() - .5) * 13;
      const width = 7 + random() * 14;
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(width, .45 + random() * 1.1, 5 + random() * 14),
        strataMaterials[i % 3]
      );
      shelf.position.set(side * (29 + random() * 6), -1 + random() * 28, z);
      shelf.rotation.set((random() - .5) * .12, (random() - .5) * .3, side * (-.08 + random() * .16));
      shelf.castShadow = true; shelf.receiveShadow = true; group.add(shelf);
    }
  }

  // Talus fans and fractured boulders create a readable transition from wall to river.
  const rockMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x62594f, map: rockTextures.color, roughnessMap: rockTextures.roughness, roughness: .98 }),
    new THREE.MeshStandardMaterial({ color: 0x82705c, map: rockTextures.color, roughnessMap: rockTextures.roughness, roughness: .96 }),
    new THREE.MeshStandardMaterial({ color: 0x3c4948, map: rockTextures.color, roughnessMap: rockTextures.roughness, roughness: .98 })
  ];
  const rockGeometry = new THREE.IcosahedronGeometry(1, 1);
  const dummy = new THREE.Object3D();
  for (let m = 0; m < rockMaterials.length; m++) {
    const count = 100;
    const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterials[m], count);
    for (let i = 0; i < count; i++) {
      const side = random() < .5 ? -1 : 1;
      const scale = .8 + random() * 3.6;
      dummy.position.set(side * (15 + random() * 16), -7 + random() * 5, 35 - random() * 1180);
      dummy.scale.set(scale * (1.1 + random()), scale * (.45 + random() * .45), scale * (1.2 + random()));
      dummy.rotation.set(random() * .5, random() * Math.PI, random() * .5);
      dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.castShadow = true; rocks.receiveShadow = true; group.add(rocks);
  }

  // A shallow river with subtle animated normal ripples, not a featureless cyan slab.
  const waterMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x176c72, metalness: .12, roughness: .24, clearcoat: .9,
    clearcoatRoughness: .12, transparent: true, opacity: .96
  });
  let waterShader = null;
  waterMaterial.onBeforeCompile = shader => {
    waterShader = shader;
    shader.uniforms.uRiverTime = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>\\nuniform float uRiverTime;\\nvarying vec3 vRiverWorld;',
      '#include <common>\\nuniform float uRiverTime;\\nvarying vec3 vRiverWorld;'
    ).replace(
      '#include <begin_vertex>\\nvRiverWorld = (modelMatrix * vec4(position, 1.0)).xyz;\\ntransformed.z += sin(position.x * 0.34 + position.y * 0.2 - uRiverTime * 1.15) * 0.10 + sin(position.y * 0.16 + uRiverTime * .72) * 0.07;',
      '#include <begin_vertex>\\nvRiverWorld = (modelMatrix * vec4(position, 1.0)).xyz;\\ntransformed.z += sin(position.x * 0.34 + position.y * 0.2 - uRiverTime * 1.15) * 0.10 + sin(position.y * 0.16 + uRiverTime * .72) * 0.07;'
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>\\nuniform float uRiverTime;\\nvarying vec3 vRiverWorld;',
      '#include <common>\\nuniform float uRiverTime;\\nvarying vec3 vRiverWorld;'
    ).replace(
      '#include <color_fragment>\\nfloat riverRipple = sin(vRiverWorld.x * 0.48 + vRiverWorld.z * 0.17 - uRiverTime * 1.15) * sin(vRiverWorld.z * 0.31 + uRiverTime * .72);\\nfloat riverEdge = smoothstep(0.0, 1.0, abs(vRiverWorld.x) / 29.0);\\nvec3 deepRiver = vec3(0.025, 0.16, 0.19);\\nvec3 shallowRiver = vec3(0.12, 0.39, 0.39);\\ndiffuseColor.rgb *= mix(deepRiver, shallowRiver, riverEdge) * (0.96 + riverRipple * 0.075);',
      '#include <color_fragment>\\nfloat riverRipple = sin(vRiverWorld.x * 0.48 + vRiverWorld.z * 0.17 - uRiverTime * 1.15) * sin(vRiverWorld.z * 0.31 + uRiverTime * .72);\\nfloat riverEdge = smoothstep(0.0, 1.0, abs(vRiverWorld.x) / 29.0);\\nvec3 deepRiver = vec3(0.025, 0.16, 0.19);\\nvec3 shallowRiver = vec3(0.12, 0.39, 0.39);\\ndiffuseColor.rgb *= mix(deepRiver, shallowRiver, riverEdge) * (0.96 + riverRipple * 0.075);'
    );
  };
  waterMaterial.customProgramCacheKey = () => 'aegis-river-ripple-v2';
  const water = new THREE.Mesh(new THREE.PlaneGeometry(58, 1320, 48, 220), waterMaterial);
  water.rotation.x = -Math.PI / 2; water.position.set(0, -7.2, -555);
  water.receiveShadow = true; group.add(water);

  const foamMaterial = new THREE.MeshBasicMaterial({ color: 0x9ed8d0, transparent: true, opacity: .13, depthWrite: false });
  for (let i = 0; i < 38; i++) {
    const foam = new THREE.Mesh(new THREE.TorusGeometry(1.4 + random() * 2.5, .035, 5, 32), foamMaterial);
    foam.rotation.x = Math.PI / 2;
    foam.position.set((random() - .5) * 34, -7.08, 35 - random() * 1160);
    foam.scale.set(1.8 + random() * 2.4, .65 + random() * .5, 1);
    group.add(foam);
  }

  // Distant layered mesas and atmospheric ridges establish a much larger world.
  const farMaterial = new THREE.MeshStandardMaterial({ color: 0x667a78, roughness: 1, flatShading: true });
  const sunlitFar = new THREE.MeshStandardMaterial({ color: 0xa28d73, roughness: 1, flatShading: true });
  for (let i = 0; i < 34; i++) {
    const height = 35 + random() * 95;
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(16 + random() * 20, 28 + random() * 30, height, 7, 3), i % 4 === 0 ? sunlitFar : farMaterial);
    mesa.position.set((random() - .5) * 360, -9 + height * .38, -160 - random() * 1200);
    mesa.rotation.y = random() * Math.PI; mesa.castShadow = true; group.add(mesa);
  }

  const sun = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd7ad }));
  sun.position.set(105, 88, -430); scene.add(sun);
  const sunGlow = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffc58d, transparent: true, opacity: .1, depthWrite: false }));
  sunGlow.position.copy(sun.position); scene.add(sunGlow);

  const dustPositions = [];
  for (let i = 0; i < 700; i++) dustPositions.push((random() - .5) * 90, -5 + random() * 42, 35 - random() * 1200);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xf0d5b3, size: .13, transparent: true, opacity: .25, depthWrite: false }));
  group.add(dust);

  return {
    group, dust,
    update(dt) {
      if (waterShader) waterShader.uniforms.uRiverTime.value += dt;
    }
  };
}
