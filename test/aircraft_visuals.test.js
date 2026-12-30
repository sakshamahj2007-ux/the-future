import test from 'node:test';
import assert from 'node:assert/strict';
import { AIRCRAFT, createJet } from '../src/systems/aircraft.js';

test('every selectable airframe builds a layered aircraft with detailed flight surfaces', () => {
  for (const id of Object.keys(AIRCRAFT)) {
    const jet = createJet(id);
    const parts = jet.children.map(child => child.userData.part).filter(Boolean);
    assert.equal(jet.userData.aircraftId, id);
    assert.ok(parts.includes('fuselage-core'), id + ' has a fuselage core');
    assert.ok(parts.includes('armoured-upper-fuselage'), id + ' has an upper hull');
    assert.ok(parts.includes('ventral-keel'), id + ' has a ventral keel');
    assert.ok(parts.includes('bevelled-wing'), id + ' has bevelled wings');
    assert.ok(parts.includes('armoured-canopy'), id + ' has a canopy');
    assert.ok(parts.includes('engine-intake'), id + ' has engine intakes');
    assert.equal(jet.userData.engineCores.length, 2, id + ' has twin engine cores');
    assert.equal(jet.userData.flames.length, 2, id + ' has twin exhaust effects');
    assert.ok(jet.scale.x > 1, id + ' uses the updated presentation scale');
  }
});

test('unknown aircraft ids safely fall back to the Vanguard airframe', () => {
  const jet = createJet('not-a-real-aircraft');
  assert.equal(jet.userData.aircraftId, 'not-a-real-aircraft');
  assert.equal(jet.userData.engineCores.length, 2);
});
