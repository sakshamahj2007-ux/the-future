import test from 'node:test';
import assert from 'node:assert/strict';
import { PilotTrial, getPilotTrial } from '../src/systems/pilot_trial.js';

test('all six starting pilots have a distinct trial and pilot-specific objectives', () => {
  const ids=['riven-cross','nyra-voss','kade-mercer','talia-wren','cassian-holt','lyra-senn'];
  const trials=ids.map(getPilotTrial);
  assert.ok(trials.every(Boolean));
  assert.equal(new Set(trials.map(trial=>trial.title)).size,6);
  assert.ok(trials.every(trial=>trial.tasks.some(task=>task.action==='ability')));
});

test('trial progress is capped and qualification requires every pilot-specific task', () => {
  globalThis.document={querySelector:()=>null};
  const trial=new PilotTrial();
  trial.assign({id:'talia-wren'});
  trial.record('lock',2);
  trial.record('missile',2);
  assert.equal(trial.getResult().complete,false);
  trial.record('ability');
  assert.equal(trial.getResult().complete,true);
  trial.record('missile',20);
  assert.equal(trial.getResult().tasks.find(task=>task.label.startsWith('Launch')).progress,2);
});
