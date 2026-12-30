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
