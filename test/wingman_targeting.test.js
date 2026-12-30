import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Combat } from '../src/systems/combat.js';

test('wingmen prioritise a nearby named ace over a slightly closer ordinary drone', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  const drone = { hp: 3, group: { position: new THREE.Vector3(8, 0, -30) } };
  const ace = { hp: 14, leaderId: 'silas-veyr', group: { position: new THREE.Vector3(22, 0, -30) } };
  combat.targets = [drone, ace];
  assert.equal(combat.selectWingmanTarget(wingman), ace);
});

test('wingmen ignore holographic decoys and destroyed targets', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  const decoy = { hp: 1, decoy: true, group: { position: new THREE.Vector3(2, 0, -20) } };
  const destroyed = { hp: 0, leaderId: 'silas-veyr', group: { position: new THREE.Vector3(3, 0, -20) } };
  const valid = { hp: 3, group: { position: new THREE.Vector3(10, 0, -25) } };
  combat.targets = [decoy, destroyed, valid];
  assert.equal(combat.selectWingmanTarget(wingman), valid);
});

test('wingmen return no target when every hostile is outside engagement range', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  combat.targets = [
    { hp: 3, group: { position: new THREE.Vector3(0, 0, -8) } },
    { hp: 1, decoy: true, group: { position: new THREE.Vector3(0, 0, -30) } }
  ];
  assert.equal(combat.selectWingmanTarget(wingman), null);
});

test('wingmen do not chase targets beyond their engagement range', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  combat.targets = [
    { hp: 14, leaderId: 'silas-veyr', group: { position: new THREE.Vector3(0, 0, -170) } },
    { hp: 3, group: { position: new THREE.Vector3(0, 0, -30) } }
  ];
  assert.equal(combat.selectWingmanTarget(wingman), combat.targets[1]);
});

test('leader priority cannot pull wingmen away from a much closer valid target', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  const drone = { hp: 3, group: { position: new THREE.Vector3(0, 0, -18) } };
  const distantAce = { hp: 14, leaderId: 'silas-veyr', group: { position: new THREE.Vector3(0, 0, -55) } };
  combat.targets = [distantAce, drone];
  assert.equal(combat.selectWingmanTarget(wingman), drone);
});
