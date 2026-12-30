import test from 'node:test';
import assert from 'node:assert/strict';
import { Campaign } from '../src/systems/campaign.js';
import { Combat } from '../src/systems/combat.js';

test('Mission 1 cannot advance until the REAPER and CROW ace encounters are cleared', () => {
  globalThis.document = { querySelector: () => null };

  const awards = [];
  const reaper = { namedAce: { callsign: 'REAPER' }, hp: 14 };
  const crow = { leaderId: 'lucan-threx', hp: 12 };
  const game = {
    scene: { remove() {} },
    clock: { elapsedTime: 0 },
    awardMission: (...args) => awards.push(args),
    combat: {
      targets: [],
      namedAceSpawned: false,
      crowEncounterStarted: false,
      spawnNamedAce() {
        this.namedAceSpawned = true;
        this.targets.push(reaper);
      }
    }
  };

  const campaign = new Campaign(game);
  campaign.start();

  for (let i = 0; i < 6; i++) campaign.onDroneDestroyed();
  assert.equal(campaign.index, 0, 'six ordinary takedowns must not skip the active ace encounters');
  assert.equal(awards.length, 0);

  reaper.hp = 0;
  game.combat.crowEncounterStarted = true;
  game.combat.targets.push(crow);
  campaign.onDroneDestroyed();

  assert.equal(campaign.index, 0, 'Mission 1 must remain active while CROW VECTOR is alive');
  crow.hp = 0;
  campaign.onDroneDestroyed();

  assert.equal(campaign.index, 1, 'Mission 2 should begin after the required takedowns and both ace defeats');
  assert.deepEqual(awards, [['drones', 150]]);
});

test('CROW VECTOR spawns only after REAPER is defeated and Mission 1 has enough progress', () => {
  const combat = Object.create(Combat.prototype);
  const reaper = { namedAce: { callsign: 'REAPER' }, hp: 14 };
  const spawned = [];
  combat.game = { campaign: { index: 0, progress: 4 } };
  combat.targets = [reaper];
  combat.namedAceSpawned = true;
  combat.crowEncounterStarted = false;
  combat.spawnLeaderCraft = id => spawned.push(id);

  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, [], 'CROW must not appear while REAPER is still alive');

  reaper.hp = 0;
  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, ['lucan-threx']);

  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, ['lucan-threx'], 'CROW must only spawn once');
});


test('Mission 1 fails if REAPER or CROW VECTOR escapes alive', () => {
  globalThis.document = { querySelector: () => null };
  let result = null;
  globalThis.dispatchEvent = event => {
    if (event.type === 'sortie-ended') result = event.detail;
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, options) { this.type = type; this.detail = options.detail; }
  };
  globalThis.Event = class Event { constructor(type) { this.type = type; } };

  const game = {
    scene: { remove() {} },
    clock: { elapsedTime: 42 },
    paused: false,
    aircraft: { name: 'VANGUARD' },
    combat: { targets: [], totalKills: 4, score: 200 },
    awardMission() {}
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();

  campaign.failLeaderEscape({ namedAce: { callsign: 'REAPER' } });
  assert.equal(campaign.ended, true);
  assert.equal(result?.success, false);
  assert.match(result?.reason || '', /REAPER ESCAPED/);

  campaign.failLeaderEscape({ leaderId: 'lucan-threx' });
  assert.match(result?.reason || '', /REAPER ESCAPED/, 'the first failure must remain authoritative');
});


test('an escaped Mission 1 leader survives and reinforces Mission 2 instead of ending the campaign', () => {
  globalThis.document = { querySelector: () => null };
  const game = {
    scene: { remove() {} }, clock: { elapsedTime: 18 }, paused: false,
    aircraft: { name: 'VANGUARD' }, combat: { targets: [], totalKills: 5, score: 450 },
    awardMission() {}
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();
  campaign.failLeaderEscape({ namedAce: { callsign: 'REAPER' }, leaderId: 'silas-veyr' });
  assert.equal(campaign.ended, false, 'leader escape must create a consequence, not a forced mission failure');
  assert.deepEqual(campaign.consequences.escapedLeaders, ['silas-veyr']);
  assert.deepEqual(campaign.getMissionTwoReinforcements(), ['silas-veyr']);
  campaign.onLeaderDefeated({ leaderId: 'silas-veyr' });
  assert.deepEqual(campaign.consequences.escapedLeaders, []);
  assert.deepEqual(campaign.consequences.defeatedLeaders, ['silas-veyr']);
});
