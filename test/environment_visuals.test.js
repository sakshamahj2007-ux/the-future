import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCanyon } from '../src/systems/environment.js';

test('canyon terrain uses tiled rock albedo and roughness textures with valid UVs', () => {
  const scene = { children: [], add(object) { this.children.push(object); } };
  const canyon = buildCanyon(scene);
  const walls = canyon.group.children.filter(child => child.isMesh && child.geometry?.attributes?.uv);
  assert.equal(walls.length, 2, 'both canyon walls should expose texture coordinates');
  for (const wall of walls) {
    assert.equal(wall.geometry.attributes.uv.count, wall.geometry.attributes.position.count);
    assert.ok(wall.material.map, 'wall should use a procedural rock albedo map');
    assert.ok(wall.material.roughnessMap, 'wall should vary surface roughness');
    assert.ok(wall.material.bumpMap, 'wall should have small-scale surface relief');
  }
  const water = canyon.group.children.find(child => child.isMesh && child.material?.isMeshPhysicalMaterial);
  assert.ok(water, 'river should retain a physically based water material');
  assert.ok(canyon.dust.isPoints, 'environment should retain its atmospheric dust layer');
});
