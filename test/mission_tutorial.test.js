import test from 'node:test';
import assert from 'node:assert/strict';
import { MissionTutorial } from '../src/systems/mission_tutorial.js';

test('Mission 1 tutorial tracks real flight actions and completes only after all basics', () => {
  globalThis.document = { querySelector: () => null };
  const tutorial = new MissionTutorial();
  tutorial.assign({ id:'riven-cross', callsign:'ROOK' });
  tutorial.record('maneuver', 2);
  tutorial.record('boost', 2);
  tutorial.record('ability');
  tutorial.record('weapon');
  assert.equal(tutorial.getResult().complete, false);
  tutorial.record('lock');
  assert.equal(tutorial.getResult().complete, true);
  assert.equal(tutorial.getResult().tasks.every(task => task.complete), true);
});

test('tutorial progress is capped, pilot directives are distinct, and reset clears progress', () => {
  globalThis.document = { querySelector: () => null };
  const a = new MissionTutorial();
  const b = new MissionTutorial();
  a.assign({ id:'nyra-voss', callsign:'NOVA' });
  b.assign({ id:'kade-mercer', callsign:'RAZOR' });
  assert.notEqual(a.getResult().directive, b.getResult().directive);
  a.record('boost', 99);
  assert.equal(a.getResult().tasks.find(task => task.action==='boost').progress, 2);
  a.reset();
  assert.equal(a.getResult().complete, false);
  assert.equal(a.getResult().tasks.find(task => task.action==='boost').progress, 0);
});

test('unassigned tutorial ignores actions safely', () => {
  const tutorial = new MissionTutorial();
  tutorial.record('ability');
  assert.equal(tutorial.getResult().complete, false);
  assert.equal(tutorial.getResult().tasks.length, 5);
});

test('tutorial emits each milestone once and announces full qualification', () => {
  const tutorial = new MissionTutorial();
  tutorial.assign({ id:'lyra-senn', callsign:'LYRA' });
  const completed = [];
  tutorial.onTaskComplete = action => completed.push(action);
  tutorial.record('maneuver', 2);
  tutorial.record('maneuver', 2);
  tutorial.record('boost', 2);
  tutorial.record('ability');
  tutorial.record('weapon');
  tutorial.record('lock');
  assert.deepEqual(completed, ['maneuver','boost','ability','weapon','lock','tutorial-complete']);
});
