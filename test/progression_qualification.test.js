import test from 'node:test';
import assert from 'node:assert/strict';
import { recordSortie } from '../src/systems/progression.js';

test('successful pilot qualification persists a unique pilot record and commendation', () => {
  const data = { career: { sorties:0, victories:0, defeats:0, totalKills:0, totalScore:0, bestScore:0, flightSeconds:0, experience:0, commendations:[], qualifiedPilots:[] } };
  const result = { success:true, kills:8, score:1200, seconds:540, pilotId:'talia-wren', pilotTrial:{ complete:true, title:'KESTREL // RECON INTERCEPT TRIAL' } };
  const career = recordSortie(data, result);
  assert.deepEqual(career.qualifiedPilots, ['talia-wren']);
  assert.ok(career.commendations.includes('PILOT QUALIFIED'));
  recordSortie(data, result);
  assert.deepEqual(career.qualifiedPilots, ['talia-wren'], 'replays must not duplicate the pilot qualification record');
});

test('incomplete pilot trial does not unlock qualification commendation', () => {
  const data = { career: { sorties:0, victories:0, defeats:0, totalKills:0, totalScore:0, bestScore:0, flightSeconds:0, experience:0, commendations:[], qualifiedPilots:[] } };
  const career = recordSortie(data, { success:false, kills:2, score:100, seconds:90, pilotId:'cassian-holt', pilotTrial:{ complete:false } });
  assert.deepEqual(career.qualifiedPilots, []);
  assert.ok(!career.commendations.includes('PILOT QUALIFIED'));
});
