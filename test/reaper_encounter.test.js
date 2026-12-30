import test from 'node:test';
import assert from 'node:assert/strict';
import { Combat } from '../src/systems/combat.js';

test('REAPER cycles through stalk, crossfire, and a vulnerable recovery window', () => {
  globalThis.document = { querySelector: () => ({ textContent: '' }) };
  const combat = Object.create(Combat.prototype);
  const target = {
    leaderId: 'silas-veyr',
    reaperPhase: 'stalk',
    reaperPhaseTime: 0.1,
    reaperVolleyCooldown: 1,
    reaperRecovery: false
  };

  assert.equal(combat.advanceReaperPhase(target, 0.1), true);
  assert.equal(target.reaperPhase, 'crossfire');
  assert.equal(target.reaperRecovery, false);
  assert.equal(combat.getReaperPhaseProfile('crossfire').duration, 2.4);

  target.reaperPhaseTime = 0.01;
  assert.equal(combat.advanceReaperPhase(target, 0.02), true);
  assert.equal(target.reaperPhase, 'recovery');
  assert.equal(target.reaperRecovery, true);
  assert.equal(combat.getReaperPhaseProfile('recovery').damageMultiplier, 1.6);

  target.reaperPhaseTime = 0.01;
  assert.equal(combat.advanceReaperPhase(target, 0.02), true);
  assert.equal(target.reaperPhase, 'stalk');
  assert.equal(target.reaperRecovery, false);
});

test('REAPER phase controller ignores non-REAPER leaders', () => {
  const combat = Object.create(Combat.prototype);
  const target = { leaderId: 'lucan-threx', reaperPhase: 'stalk', reaperPhaseTime: 0.01 };
  assert.equal(combat.advanceReaperPhase(target, 1), false);
  assert.equal(target.reaperPhase, 'stalk');
});

test('REAPER visuals telegraph crossfire lanes and highlight recovery', () => {
  const combat = Object.create(Combat.prototype);
  combat.game = { clock: { elapsedTime: 1 } };
  const makeColor = () => ({ value: 0, setHex(value) { this.value = value; } });
  const laneMarkers = [-1, 0, 1].map(() => ({
    visible: false, material: { opacity: 0 }, scale: { setScalar(value) { this.value = value; } }
  }));
  const engines = [0, 1].map(() => ({ material: { color: makeColor(), emissiveIntensity: 0 } }));
  const target = {
    reaperPhase: 'crossfire',
    reaperVisual: {
      phaseRing: { rotation: { z: 0 }, scale: { setScalar(value) { this.value = value; } }, material: { color: makeColor(), opacity: 0 } },
      laneMarkers,
      engines
    }
  };

  assert.equal(combat.updateReaperVisuals(target, 0.1), true);
  assert.ok(laneMarkers.every(marker => marker.visible));
  assert.equal(target.reaperVisual.phaseRing.material.color.value, 0xff5578);

  target.reaperPhase = 'recovery';
  combat.updateReaperVisuals(target, 0.1);
  assert.ok(laneMarkers.every(marker => !marker.visible));
  assert.equal(target.reaperVisual.phaseRing.material.color.value, 0x69f5d0);
  assert.ok(engines.every(engine => engine.material.emissiveIntensity > 0));
});
