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

test('hostile projectile pool stays capped and removes the oldest shot', () => {
  const removed = [];
  const combat = Object.create(Combat.prototype);
  combat.game = { scene: { remove: shot => removed.push(shot) } };
  combat.enemyShots = [];
  const shots = Array.from({ length: 49 }, () => ({ userData: {} }));
  for (const shot of shots) combat.addEnemyShot(shot);
  assert.equal(combat.enemyShots.length, 48);
  assert.equal(combat.enemyShots[0], shots[1]);
  assert.equal(combat.enemyShots.at(-1), shots[48]);
  assert.equal(shots[0].userData.dead, true);
  assert.deepEqual(removed, [shots[0]]);
});

test('wingmen can take hits and are disabled until their reserve respawn', () => {
  const combat = Object.create(Combat.prototype);
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => ({ textContent: '' }) };
  const wingman = {
    callsign: 'NOVA',
    active: true,
    hp: 3,
    group: { visible: true }
  };
  try {
    assert.equal(combat.damageWingman(wingman, 1), false);
    assert.equal(wingman.hp, 2);
    assert.equal(wingman.active, true);
    assert.equal(combat.damageWingman(wingman, 2), true);
    assert.equal(wingman.hp, 0);
    assert.equal(wingman.active, false);
    assert.equal(wingman.respawnTimer, 10);
    assert.equal(wingman.group.visible, false);
    assert.equal(combat.damageWingman(wingman, 1), false);
    assert.equal(wingman.hp, 0);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('wingman evasive break moves away from a nearby projectile', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: { x: -5 } }, side: -1, evasionStrength: 1.35 };
  const incoming = { position: { x: -3 } };
  assert.ok(Math.abs(combat.calculateWingmanEvasion(wingman, incoming) - -5.67) < 1e-9);
  const mirrored = { group: { position: { x: 5 } }, side: 1, evasionStrength: 0.9 };
  assert.ok(Math.abs(combat.calculateWingmanEvasion(mirrored, { position: { x: 3 } }) - 3.78) < 1e-9);
});


test('wingmen evade the predicted closest approach of a fast incoming projectile', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) } };
  const crossing = { position: new THREE.Vector3(-8, 0, 0), userData: { velocity: new THREE.Vector3(20, 0, 0) } };
  const receding = { position: new THREE.Vector3(2, 0, 0), userData: { velocity: new THREE.Vector3(20, 0, 0) } };
  combat.enemyShots = [receding, crossing];
  const threat = combat.findIncomingWingmanThreat(wingman);
  assert.equal(threat.shot, crossing);
  assert.ok(threat.time > 0 && threat.time <= .72);
  assert.ok(threat.distance < 1e-9);
  assert.ok(Math.abs(combat.calculateWingmanEvasion(wingman, threat)) > 4);
});

test('wingman evasion is bounded and the threat scan ignores expired projectiles', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) }, side: 1, evasionStrength: 9 };
  const expired = { position: new THREE.Vector3(0, 0, 0), userData: { dead: true, velocity: new THREE.Vector3(0, 0, 1) } };
  combat.enemyShots = [expired];
  assert.equal(combat.findIncomingWingmanThreat(wingman), null);
  assert.equal(combat.calculateWingmanEvasion(wingman, { position: new THREE.Vector3(-1, 0, 0) }), 7.5);
});

test('NOVA guardian prioritises hostiles threatening the player', () => {
  const combat = Object.create(Combat.prototype);
  combat.game = { jet: { position: new THREE.Vector3(0, 0, 0) } };
  const wingman = { role: 'guardian', group: { position: new THREE.Vector3(-10, 0, 0) } };
  const threat = { hp: 3, group: { position: new THREE.Vector3(2, 0, -35) } };
  const distant = { hp: 3, group: { position: new THREE.Vector3(-12, 0, -65) } };
  combat.targets = [distant, threat];
  assert.equal(combat.selectWingmanTarget(wingman), threat);
});

test('RAZOR hunter gives enemy leaders stronger engagement priority', () => {
  const combat = Object.create(Combat.prototype);
  combat.game = { jet: { position: new THREE.Vector3(0, 0, 0) } };
  const wingman = { role: 'hunter', group: { position: new THREE.Vector3(0, 0, 0) } };
  const drone = { hp: 3, group: { position: new THREE.Vector3(0, 0, -24) } };
  const leader = { hp: 14, leaderId: 'silas-veyr', group: { position: new THREE.Vector3(0, 0, -42) } };
  combat.targets = [drone, leader];
  assert.equal(combat.selectWingmanTarget(wingman), leader);
});

test('wingman attack positioning pulls toward a target while staying within safe lateral and forward limits', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { side: -1, offset: 7 };
  const player = new THREE.Vector3(0, 0, 0);
  const target = { group: { position: new THREE.Vector3(100, 0, -100) } };
  const offset = combat.calculateWingmanAttackOffset(wingman, target, player);
  assert.equal(offset.x, 6.5);
  assert.equal(offset.y, 0);
  assert.equal(offset.z, -6);
});

test('wingman attack positioning returns to formation when no target is available', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { side: 1, offset: 8 };
  const offset = combat.calculateWingmanAttackOffset(wingman, null, new THREE.Vector3());
  assert.deepEqual(offset.toArray(), [0, 0, 0]);
});

test('squadron tactical orders cycle through balanced, attack and guard', () => {
  const combat = Object.create(Combat.prototype);
  combat.wingmanTactic = 'balanced';
  const previousDocument = globalThis.document;
  globalThis.document = { querySelector: () => ({ textContent: '' }) };
  try {
    assert.equal(combat.cycleWingmanTactic(), 'attack');
    assert.equal(combat.cycleWingmanTactic(), 'guard');
    assert.equal(combat.cycleWingmanTactic(), 'balanced');
    assert.equal(combat.setWingmanTactic('invalid'), false);
  } finally {
    globalThis.document = previousDocument;
  }
});

test('attack orders increase attack-run positioning and guard orders reduce it', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { side: 1, offset: 7 };
  const player = new THREE.Vector3();
  const target = { group: { position: new THREE.Vector3(20, 0, -50) } };
  combat.wingmanTactic = 'attack';
  const attack = combat.calculateWingmanAttackOffset(wingman, target, player);
  combat.wingmanTactic = 'guard';
  const guard = combat.calculateWingmanAttackOffset(wingman, target, player);
  assert.ok(Math.abs(attack.x) > Math.abs(guard.x));
  assert.ok(Math.abs(attack.z) > Math.abs(guard.z));
});

test('NOVA makes a stronger evasive break against tagged enemy leader fire', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) }, side: 1, evasionStrength: 1, role: 'guardian' };
  const ordinary = { position: new THREE.Vector3(-2, 0, 0) };
  const leaderShot = { position: new THREE.Vector3(-2, 0, 0), shot: { userData: { sourceLeaderId: 'torvan-kreel' } } };
  assert.ok(Math.abs(combat.calculateWingmanEvasion(wingman, leaderShot)) > Math.abs(combat.calculateWingmanEvasion(wingman, ordinary)));
});

test('RAZOR gets a measured defensive boost against enemy leader fire', () => {
  const combat = Object.create(Combat.prototype);
  const wingman = { group: { position: new THREE.Vector3(0, 0, 0) }, side: 1, evasionStrength: 1, role: 'hunter' };
  const ordinary = { position: new THREE.Vector3(-2, 0, 0) };
  const leaderShot = { position: new THREE.Vector3(-2, 0, 0), shot: { userData: { sourceLeaderId: 'lucan-threx' } } };
  assert.ok(Math.abs(combat.calculateWingmanEvasion(wingman, leaderShot)) > Math.abs(combat.calculateWingmanEvasion(wingman, ordinary)));
});
