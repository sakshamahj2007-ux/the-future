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
  campaign.onLeaderDefeated(reaper);
  game.combat.crowEncounterStarted = true;
  game.combat.targets.push(crow);
  campaign.onDroneDestroyed();

  assert.equal(campaign.index, 0, 'Mission 1 must remain active while CROW VECTOR is alive');
  crow.hp = 0;
  campaign.onLeaderDefeated(crow);
  campaign.onDroneDestroyed();

  assert.equal(campaign.index, 1, 'Mission 2 should begin after the required takedowns and both ace defeats');
  assert.deepEqual(awards, [['drones', 150]]);
});

test('CROW VECTOR spawns only after REAPER is defeated and Mission 1 has enough progress', () => {
  const combat = Object.create(Combat.prototype);
  const reaper = { namedAce: { callsign: 'REAPER' }, hp: 14 };
  const spawned = [];
  combat.game = { campaign: { index: 0, progress: 4, isLeaderResolved: () => false } };
  combat.targets = [reaper];
  combat.namedAceSpawned = true;
  combat.crowEncounterStarted = false;
  combat.spawnLeaderCraft = id => spawned.push(id);

  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, [], 'CROW must not appear while REAPER is still alive');

  reaper.hp = 0;
  combat.game.campaign.isLeaderResolved = id => id === 'silas-veyr';
  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, ['lucan-threx']);

  combat.updateMissionOneLeaderEncounters();
  assert.deepEqual(spawned, ['lucan-threx'], 'CROW must only spawn once');
});


test('Mission 1 leader escapes are recorded as future threats, not forced failures', () => {
  globalThis.document = { querySelector: () => null };
  const game = {
    scene: { remove() {} }, clock: { elapsedTime: 42 }, paused: false,
    aircraft: { name: 'VANGUARD' }, combat: { targets: [], totalKills: 4, score: 200 },
    awardMission() {}
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();
  campaign.failLeaderEscape({ namedAce: { callsign: 'REAPER' }, leaderId: 'silas-veyr' });
  assert.equal(campaign.ended, false);
  assert.deepEqual(campaign.consequences.escapedLeaders, ['silas-veyr']);
  campaign.failLeaderEscape({ leaderId: 'lucan-threx' });
  assert.deepEqual(campaign.consequences.escapedLeaders, ['silas-veyr', 'lucan-threx']);
  assert.deepEqual(campaign.getMissionTwoReinforcements(), ['silas-veyr', 'lucan-threx']);
  campaign.index = 1;
  campaign.failLeaderEscape({ leaderId: 'kael-draven', leaderName: 'Admiral Kael Draven', namedAce: { callsign: 'THE ARCHON' } });
  assert.equal(campaign.consequences.missionOutcomes['02'], 'LEADER_ESCAPED');
  assert.deepEqual(campaign.getMissionThreeReinforcements(), ['silas-veyr', 'lucan-threx', 'kael-draven']);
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


test('Mission 1 objective HUD reports live takedown and ace states', () => {
  const objective = { textContent: '' };
  globalThis.document = { querySelector: selector => selector === '#objective' ? objective : null };
  const game = {
    scene: { remove() {} },
    clock: { elapsedTime: 0 },
    aircraft: { name: 'VANGUARD' },
    combat: {
      targets: [], totalKills: 0, score: 0,
      namedAceSpawned: false, crowEncounterStarted: false,
      spawnNamedAce() { this.namedAceSpawned = true; }
    },
    awardMission() {}
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();
  assert.match(objective.textContent, /HOSTILES DESTROYED 0 \/ 6/);
  assert.match(objective.textContent, /REAPER NOT YET ENGAGED/);
  assert.match(objective.textContent, /CROW VECTOR AWAITING REAPER/);

  campaign.onDroneDestroyed();
  campaign.onDroneDestroyed();
  campaign.onDroneDestroyed();
  assert.match(objective.textContent, /HOSTILES DESTROYED 3 \/ 6/);
  assert.match(objective.textContent, /REAPER ACTIVE/);

  campaign.onLeaderDefeated({ leaderId: 'silas-veyr' });
  game.combat.crowEncounterStarted = true;
  campaign.onLeaderDefeated({ leaderId: 'lucan-threx' });
  assert.match(objective.textContent, /REAPER DEFEATED/);
  assert.match(objective.textContent, /CROW VECTOR DEFEATED/);
});

test('all leader defeat sources record leaderId-only encounters', () => {
  const recorded = [];
  const combat = Object.create(Combat.prototype);
  combat.game = { campaign: { onLeaderDefeated: target => recorded.push(target.leaderId) } };
  const leader = { leaderId:'lucan-threx', hp:0 };
  assert.equal(combat.recordLeaderDefeat(leader), true);
  assert.deepEqual(recorded, ['lucan-threx']);
  assert.equal(combat.recordLeaderDefeat({ hp:0 }), false);
  assert.deepEqual(recorded, ['lucan-threx']);
});

test('defeating an escaped leader replaces its escape with a defeat record', () => {
  globalThis.document = { querySelector: () => null };
  const game = {
    scene: { remove() {} }, clock: { elapsedTime: 0 },
    aircraft: { name: 'VANGUARD' }, combat: { targets: [], totalKills:0, score:0 },
    awardMission() {}
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();
  campaign.failLeaderEscape({ leaderId:'lucan-threx', leaderName:'Lucan Threx' });
  const combat = Object.create(Combat.prototype);
  combat.game = game;
  combat.recordLeaderDefeat({ leaderId:'lucan-threx', hp:0 });
  assert.deepEqual(campaign.consequences.escapedLeaders, []);
  assert.deepEqual(campaign.consequences.defeatedLeaders, ['lucan-threx']);
});


test('Mission 1 advances when both aces escape after the six-takedown threshold', () => {
  globalThis.document = { querySelector: () => null };
  const awards = [];
  const game = {
    scene: { remove() {} },
    clock: { elapsedTime: 0 },
    aircraft: { name: 'VANGUARD' },
    combat: {
      targets: [], totalKills: 6, score: 600,
      namedAceSpawned: false, crowEncounterStarted: false,
      spawnNamedAce() { this.namedAceSpawned = true; }
    },
    awardMission: (...args) => awards.push(args)
  };
  const campaign = new Campaign(game);
  game.campaign = campaign;
  campaign.start();

  for (let i = 0; i < 6; i++) campaign.onDroneDestroyed();
  assert.equal(campaign.index, 0, 'six takedowns alone must not bypass unresolved aces');

  campaign.failLeaderEscape({ leaderId: 'silas-veyr', namedAce: { callsign: 'REAPER' } });
  assert.equal(campaign.index, 0, 'CROW must still be resolved after REAPER escapes');

  game.combat.crowEncounterStarted = true;
  campaign.failLeaderEscape({ leaderId: 'lucan-threx', namedAce: { callsign: 'CROW' } });
  assert.equal(campaign.index, 1, 'Mission 1 should advance as soon as its final ace escapes');
  assert.equal(campaign.consequences.missionOutcomes['01'], 'HOSTILE_LEADER_ESCAPED');
  assert.deepEqual(awards, [['drones', 150]]);
});

test('Mission 1 opening sequence addresses the selected pilot and assigns a distinct wingmate', () => {
  const pilotIds = ['riven-cross','nyra-voss','kade-mercer','talia-wren','cassian-holt','lyra-senn'];
  const sequences = pilotIds.map(id => {
    const pilot = { id, name:id.toUpperCase(), callsign:id.split('-')[0].toUpperCase() };
    const game = {
      scene:{remove(){}}, clock:{elapsedTime:0}, pilotProfile:pilot,
      combat:{targets:[],totalKills:0,score:0}, dialogue:{show(){}}
    };
    const campaign = new Campaign(game);
    return campaign.getOpeningSequence();
  });
  for (const sequence of sequences) {
    assert.equal(sequence.length, 3);
    assert.match(sequence[0].speaker, /COMMANDER DARIUS KANE/);
    assert.match(sequence[1].speaker, /\/\//);
    assert.ok(sequence[1].line.length > 20);
    assert.match(sequence[2].speaker, /NOVA|RAZOR/);
    assert.ok(sequence[2].line.length > 20);
  }
  assert.equal(new Set(sequences.map(sequence => sequence[2].speaker)).size, 2,
    'wingmate assignment should use both named squadron partners');
});

test('Mission 1 hostile wave plan escalates from interceptors to heavy and stealth contacts', () => {
  const combat = Object.create(Combat.prototype);
  assert.deepEqual(
    Array.from({length:6}, (_, index) => combat.getMissionOneWaveArchetype(index)),
    ['RAPTOR','VIPER','VIPER','MARAUDER','WRAITH','RAPTOR']
  );
  assert.equal(combat.getMissionOneWaveArchetype(6), 'MARAUDER');
});
