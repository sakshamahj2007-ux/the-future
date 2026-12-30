import test from 'node:test';
import assert from 'node:assert/strict';
import { PilotAbilityController, getPilotAbility } from '../src/systems/pilot_abilities.js';

test('each starting pilot has a distinct active ability with a real combat modifier', () => {
  const ids = ['riven-cross','nyra-voss','kade-mercer','talia-wren','cassian-holt','lyra-senn'];
  const names = ids.map(id => getPilotAbility(id).name);
  assert.equal(new Set(names).size, ids.length);
  for (const id of ids) assert.ok(Object.keys(getPilotAbility(id).modifiers).length > 0);
});

test('pilot ability activates once, applies modifiers, and recharges after its duration', () => {
  const warnings = { textContent:'' };
  const game = { running:true, paused:false, combat:{ clearEnemyShots() {} } };
  globalThis.document = { querySelector: selector => selector === '#warning' ? warnings : null };
  const controller = new PilotAbilityController(game);
  controller.assign({id:'kade-mercer'});
  assert.equal(controller.activate(), true);
  assert.equal(controller.activate(), false);
  assert.equal(controller.modifiers.weapon, 1.75);
  controller.update(5);
  assert.deepEqual(controller.modifiers, {});
  assert.equal(controller.activate(), false);
  controller.update(21);
  assert.equal(controller.activate(), true);
});

test('Lyra ability clears nearby hostile shots when activated', () => {
  let radius = 0;
  const game = { running:true, paused:false, combat:{ clearEnemyShots(value){ radius=value; } } };
  globalThis.document = { querySelector: () => null };
  const controller = new PilotAbilityController(game);
  controller.assign({id:'lyra-senn'});
  assert.equal(controller.activate(), true);
  assert.equal(radius, 26);
  assert.equal(controller.modifiers.enemyFireSuppressed, true);
});
