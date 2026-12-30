import test from 'node:test';
import assert from 'node:assert/strict';
import { RelationshipSystem } from '../src/systems/relationships.js';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

test('crew trust persists and advances through relationship stages', () => {
  globalThis.localStorage = memoryStorage();
  const relationships = new RelationshipSystem();

  assert.equal(relationships.getRelationshipStage('nyra-voss'), 'UNTESTED');
  assert.equal(relationships.recordChoice('nyra-first-talk', 'nyra-voss', 3, 'protected-wingmate'), true);
  assert.equal(relationships.getTrust('nyra-voss'), 3);
  assert.equal(relationships.getRelationshipStage('nyra-voss'), 'RESPECTED');
  assert.equal(relationships.hasFlag('protected-wingmate'), true);

  const reloaded = new RelationshipSystem();
  assert.equal(reloaded.getTrust('nyra-voss'), 3);
  assert.equal(reloaded.getRelationshipStage('nyra-voss'), 'RESPECTED');
});

test('a choice cannot be applied twice and trust remains within bounds', () => {
  globalThis.localStorage = memoryStorage();
  const relationships = new RelationshipSystem();

  assert.equal(relationships.recordChoice('kane-briefing-choice', 'darius-kane', 10), true);
  assert.equal(relationships.recordChoice('kane-briefing-choice', 'darius-kane', 10), false);
  assert.equal(relationships.getTrust('darius-kane'), 10);
  relationships.recordChoice('kane-second-choice', 'darius-kane', 10);
  assert.equal(relationships.getTrust('darius-kane'), 10);
  relationships.recordChoice('kane-third-choice', 'darius-kane', -20);
  assert.equal(relationships.getTrust('darius-kane'), -5);
  assert.equal(relationships.getRelationshipStage('darius-kane'), 'STRAINED');
});

test('unknown crew and malformed storage fail safely', () => {
  globalThis.localStorage = { getItem: () => '{broken', setItem() { throw new Error('storage blocked'); } };
  const relationships = new RelationshipSystem();
  assert.equal(relationships.getTrust('unknown'), 0);
  assert.equal(relationships.recordChoice('unknown-choice', 'unknown', 2), false);
  assert.equal(relationships.recordChoice('valid-choice', 'elara-quinn', 1), true);
  assert.equal(relationships.getTrust('elara-quinn'), 1);
});
