import * as THREE from 'three';

export class Campaign {
  constructor(game) {
    this.game = game;
    this.missions = [
      { id: '01', title: 'SHATTERED HORIZON', brief: 'Destroy six hostile targets and eliminate REAPER and CROW VECTOR to secure the canyon approach.', target: 6 },
      { id: '02', title: 'IRON WRAITH', brief: 'Destroy all five exposed cores on the capital airship.', target: 1 },
      { id: '03', title: 'LAST LIGHT', brief: 'Escort the civilian evacuation transport to the extraction gate.', target: 1 }
    ];
    this.introTimers = [];
    this.reset();
  }

  reset() {
    for (const timer of this.introTimers || []) clearTimeout(timer);
    this.introTimers = [];
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.clearRescueConvoy();
    this.index = 0;
    this.progress = 0;
    this.complete = false;
    this.startedAt = 0;
    this.extraction = null;
    this.rescueConvoy = null;
    this.kills = 0;
    this.ended = false;
    this.aceIntroduced = false;
    this.consequences = { escapedLeaders: [], defeatedLeaders: [], missionOutcomes: {} };
  }

  isLeaderResolved(leaderId) {
    return this.consequences.defeatedLeaders.includes(leaderId) || this.consequences.escapedLeaders.includes(leaderId);
  }

  renderMissionOneStatus() {
    if (this.index !== 0 || this.ended) return;
    const status = id => this.consequences.defeatedLeaders.includes(id)
      ? 'DEFEATED'
      : this.consequences.escapedLeaders.includes(id)
        ? 'ESCAPED'
        : 'ACTIVE';
    const reaper = this.game.combat.namedAceSpawned ? status('silas-veyr') : 'NOT YET ENGAGED';
    const crow = this.game.combat.crowEncounterStarted ? status('lucan-threx') : 'AWAITING REAPER';
    this.render('MISSION 01 // HOSTILES DESTROYED ' + Math.min(this.progress, 6) + ' / 6');
  }

  onLeaderDefeated(target) {
    const leaderId = target.leaderId || (target.namedAce?.callsign === 'REAPER' ? 'silas-veyr' : null);
    if (!leaderId || this.consequences.defeatedLeaders.includes(leaderId)) return;
    this.consequences.escapedLeaders = this.consequences.escapedLeaders.filter(id => id !== leaderId);
    this.consequences.defeatedLeaders.push(leaderId);
    this.renderMissionOneStatus();
  }

  getMissionTwoReinforcements() {
    return this.consequences.escapedLeaders.filter(id => id === 'silas-veyr' || id === 'lucan-threx');
  }

  getMissionThreeReinforcements() {
    return [...this.consequences.escapedLeaders];
  }

  start() {
    this.reset();
    this.startedAt = this.game.clock.elapsedTime;
    this.ended = false;
    this.kills = 0;
    this.renderMissionOneStatus();
    this.playOpeningSequence();
  }

  getOpeningSequence() {
    const pilot = this.game.pilotProfile;
    if (!pilot) return [
      { speaker:'COMMANDER DARIUS KANE', line:'Six hostiles. Two enemy aces. Bring the squadron home. That is the mission—not the body count.' }
    ];
    const briefings = {
      'riven-cross':'Read the whole fight, ROOK. You have the tools to adapt—prove you can use all of them.',
      'nyra-voss':'Stay ahead of their guns, ROOK. Turn speed into survival, not just a fast exit.',
      'kade-mercer':'Make every burst count. Those aces will punish a careless firing window.',
      'talia-wren':'Build the picture before you strike. Lock, assess, then commit.',
      'cassian-holt':'Hold your line when the formation breaks. Keep the squadron alive and hit back.',
      'lyra-senn':'Their targeting network is the weak point. Blackout first, then dismantle their formation.'
    };
    const wingmate = {
      'riven-cross': ['NYRA VOSS // NOVA','I will cover your blind side. Call the threat and I will pull it off you.'],
      'nyra-voss': ['KADE MERCER // RAZOR','I will take the high lane. You keep them busy; I will make the opening count.'],
      'kade-mercer': ['NYRA VOSS // NOVA','Do not chase the kill so hard you lose the formation. I have your six.'],
      'talia-wren': ['KADE MERCER // RAZOR','Feed me a clean target and I will make sure it does not get away.'],
      'cassian-holt': ['NYRA VOSS // NOVA','I will stay close. If their line breaks, we hold ours together.'],
      'lyra-senn': ['KADE MERCER // RAZOR','I will watch their flank. Disrupt their lock and I will punish the gap.']
    };
    const partner = wingmate[pilot.id] || ['NOVA // WINGMAN','Squadron checks green. We are with you.'];
    return [
      { speaker:'COMMANDER DARIUS KANE', line:'AEGIS flight, this is the canyon approach. Six hostile contacts, two enemy aces. Bring the squadron home.' },
      { speaker:pilot.name.toUpperCase()+' // '+pilot.callsign, line:briefings[pilot.id] || 'Flight systems checked. I am ready for the intercept.' },
      { speaker:partner[0], line:partner[1] }
    ];
  }

  playOpeningSequence() {
    const dialogue = this.game.dialogue;
    if (!dialogue) return;
    const sequence = this.getOpeningSequence();
    sequence.forEach((transmission, index) => {
      const timer = setTimeout(() => {
        if (!this.ended && this.index === 0) dialogue.show(transmission.speaker, transmission.line, 5400);
        if (index === sequence.length - 1) this.introTimers = [];
      }, index * 5900);
      this.introTimers.push(timer);
    });
  }

  render(message) {
    const objective = document.querySelector('#objective');
    const warning = document.querySelector('#warning');
    if (objective) {
      const missionOne = this.index === 0 && !this.ended;
      if (missionOne) {
        const status = id => this.consequences.defeatedLeaders.includes(id)
          ? 'DEFEATED'
          : this.consequences.escapedLeaders.includes(id)
            ? 'ESCAPED'
            : 'ACTIVE';
        const reaper = this.game.combat?.namedAceSpawned ? status('silas-veyr') : 'NOT YET ENGAGED';
        const crow = this.game.combat?.crowEncounterStarted ? status('lucan-threx') : 'AWAITING REAPER';
        objective.textContent = message + ' · REAPER ' + reaper + ' · CROW VECTOR ' + crow;
      } else {
        objective.textContent = message;
      }
    }
    if (warning) warning.textContent = this.complete ? 'CAMPAIGN COMPLETE' : this.missions[this.index].title;
  }

  onDroneDestroyed() {
    if (this.complete || this.index !== 0) return;
    this.progress++;
    this.kills++;
    this.renderMissionOneStatus();
    if (this.progress === 3 && !this.aceIntroduced) {
      this.aceIntroduced = true;
      this.game.combat.spawnNamedAce();
      this.game.dialogue?.show('SILAS VEYR // REAPER', 'There you are. I was beginning to think AEGIS had run out of pilots worth hunting.');
    }
    this.render('MISSION 01 // HOSTILES DESTROYED ' + Math.min(this.progress, this.missions[0].target) + ' / ' + this.missions[0].target);
    this.advanceMissionOneIfReady();
  }

  advanceMissionOneIfReady() {
    if (this.ended || this.index !== 0 || this.progress < this.missions[0].target) return false;
    const reaperResolved = this.game.combat.namedAceSpawned && this.isLeaderResolved('silas-veyr');
    const crowResolved = this.game.combat.crowEncounterStarted && this.isLeaderResolved('lucan-threx');
    if (!reaperResolved || !crowResolved) {
      this.render('MISSION 01 // SIX HOSTILES CLEARED · RESOLVE REAPER + CROW VECTOR');
      return false;
    }
    this.game.awardMission('drones', 150);
    this.consequences.missionOutcomes['01'] = this.consequences.escapedLeaders.some(id => id === 'silas-veyr' || id === 'lucan-threx') ? 'HOSTILE_LEADER_ESCAPED' : 'ALL_LEADERS_DEFEATED';
    this.index = 1;
    this.progress = 0;
    this.render('MISSION 02 // DESTROY THE CAPITAL AIRSHIP CORES');
    this.game.dialogue?.show('COMMANDER DARIUS KANE', 'The carrier is shielding its cores. Break its command screen, then take the heart out of that machine.');
    return true;
  }

  failLeaderEscape(target) {
    if (this.complete) return;
    const leaderId = target.leaderId || (target.namedAce?.callsign === 'REAPER' ? 'silas-veyr' : null);
    const callsign = target.namedAce?.callsign || target.leaderName || (leaderId === 'lucan-threx' ? 'CROW VECTOR' : null);
    if (!leaderId || !callsign) return;
    if (!this.consequences.escapedLeaders.includes(leaderId)) this.consequences.escapedLeaders.push(leaderId);
    this.consequences.missionOutcomes[this.missions[this.index].id] = 'LEADER_ESCAPED';
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = callsign + ' ESCAPED // INTELLIGENCE REPORTS A FUTURE JOINT ATTACK';
    if (this.index === 0) {
      this.renderMissionOneStatus();
      this.advanceMissionOneIfReady();
    } else this.render('MISSION ' + this.missions[this.index].id + ' // ' + callsign + ' ESCAPED · SURVIVE THE CONSEQUENCES');
    const escapeLines = {
      'silas-veyr': 'Keep the victory speech. We are not finished.',
      'lucan-threx': 'You broke the formation. You did not break the plan.',
      'kael-draven': 'A retreat is not surrender. It is the next move.',
      'seren-valk': 'You chased a shadow and called it a victory. Listen carefully—the real war is still ahead.'
    };
    this.game.dialogue?.show(callsign + ' // ENEMY TRANSMISSION', escapeLines[leaderId] || 'Remember this encounter. We will meet again.', 6200);
  }

  onBossDestroyed() {
    if (this.complete || this.index !== 1) return;
    this.game.awardMission('carrier', 350);
    this.index = 2;
    this.progress = 0;
    this.game.combat.spawnCampaignReinforcements(this.getMissionThreeReinforcements());
    this.game.dialogue?.show('NYRA VOSS // NOVA', this.consequences.escapedLeaders.length ? 'Multiple enemy signatures are converging. They remember us—and they came prepared.' : 'Carrier is down. Stay sharp. The evacuation corridor is still exposed.');
    this.render('MISSION 03 // REACH THE EXTRACTION GATE');
    this.extraction = { z: -185, x: 0 };
    const gate = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8, 0.42, 14, 64), new THREE.MeshStandardMaterial({ color: 0x6bf5e8, emissive: 0x18b9aa, emissiveIntensity: 2.2, metalness: 0.45, roughness: 0.22 }));
    gate.add(ring);
    const beacon = new THREE.PointLight(0x48eadd, 8, 38);
    gate.add(beacon);
    gate.position.set(0, 4, this.extraction.z);
    this.game.scene.add(gate);
    this.extraction.group = gate;

    // Civilian evacuation transport: a visible mission-critical allied craft.
    const convoy = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x718b91, metalness: 0.62, roughness: 0.38 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x183b49, emissive: 0x1b8190, emissiveIntensity: 0.65, metalness: 0.55, roughness: 0.2 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.15, 7.2), hullMat);
    convoy.add(hull);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 6), hullMat);
    nose.rotation.x = -Math.PI / 2; nose.position.z = -4.5; convoy.add(nose);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.35, .72, 2.6), canopyMat);
    cabin.position.set(0, .78, -.65); convoy.add(cabin);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, .2, 1.5), hullMat);
    wing.position.z = .45; convoy.add(wing);
    for (const side of [-1, 1]) {
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(.34, .48, 1.5, 10), new THREE.MeshStandardMaterial({ color: 0x243d47, emissive: 0x164c5c, emissiveIntensity: 1.1 }));
      engine.rotation.x = Math.PI / 2; engine.position.set(side * 3.65, -.15, 1.5); convoy.add(engine);
      const nav = new THREE.PointLight(side < 0 ? 0xff554f : 0x55dfff, 1.4, 9);
      nav.position.set(side * 5.1, .15, .3); convoy.add(nav);
    }
    const convoyBeacon = new THREE.PointLight(0x6bf5e8, 2.4, 18);
    convoyBeacon.position.y = 1.6; convoy.add(convoyBeacon);
    convoy.position.set(-11, 5, -170);
    this.game.scene.add(convoy);
    const escorts = [];
    for (const side of [-1, 1]) {
      const escort = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(.38, 2.1, 5), new THREE.MeshStandardMaterial({ color: side < 0 ? 0x5bb9d8 : 0xd6b56c, metalness: .7, roughness: .3 }));
      body.rotation.x = -Math.PI / 2; escort.add(body);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(2.1, .1, .6), body.material); escort.add(wings);
      this.game.scene.add(escort); escorts.push({ group: escort, side });
    }
    this.rescueConvoy = { group: convoy, escorts, status: 'INBOUND' };
    const objective = document.querySelector('#objective');
    if (objective) objective.textContent = 'MISSION 03 // ESCORT EVACUATION TRANSPORT TO EXTRACTION';
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = 'CIVILIAN TRANSPORT // TWO ESCORTS ASSIGNED';
  }

  update(dt) {
    if (this.complete || this.index !== 2 || !this.extraction) return;
    this.extraction.z += 24 * dt;
    this.extraction.group.position.z = this.extraction.z;
    if (this.rescueConvoy) {
      const convoy = this.rescueConvoy.group;
      const targetX = Math.sin(this.game.clock.elapsedTime * .34) * 4;
      convoy.position.x = THREE.MathUtils.damp(convoy.position.x, targetX, 1.1, dt);
      convoy.position.z = this.extraction.z - 18;
      convoy.position.y = 5 + Math.sin(this.game.clock.elapsedTime * .8) * .45;
      convoy.rotation.z = THREE.MathUtils.damp(convoy.rotation.z, -Math.cos(this.game.clock.elapsedTime * .34) * .08, 2, dt);
      for (const escort of this.rescueConvoy.escorts) {
        const p = convoy.position;
        const t = this.game.clock.elapsedTime;
        escort.group.position.set(p.x + escort.side * (8 + Math.sin(t) * .7), p.y + Math.sin(t * 1.3 + escort.side) * .8, p.z + 5 + Math.cos(t * .8) * 1.4);
        escort.group.rotation.z = -escort.side * .1;
      }
    }
    this.extraction.group.rotation.z += dt * 0.45;
    const gateDistance = this.extraction.group.position.distanceTo(this.game.jet.position);
    if (gateDistance < 11) {
      this.completeCampaign();
      return;
    }
    if (this.extraction.z > 10) {
      this.failExtraction();
      return;
    }
    const objective = document.querySelector('#objective');
    if (objective) objective.textContent = 'MISSION 03 // KEEP FORMATION · REACH EXTRACTION GATE';
  }

  failExtraction() {
    if (this.complete) return;
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.extraction = null;
    this.clearRescueConvoy();
    this.finish(false, 'EVACUATION LOST // EXTRACTION MISSED');
  }

  clearRescueConvoy() {
    if (!this.rescueConvoy) return;
    this.game.scene.remove(this.rescueConvoy.group);
    for (const escort of this.rescueConvoy.escorts) this.game.scene.remove(escort.group);
    this.rescueConvoy = null;
  }

  finish(success, reason) {
    if (this.ended) return;
    this.ended = true;
    const pilotTrial = this.game.pilotTrial?.getResult() || null;
    const pilotQualified = Boolean(success && pilotTrial?.complete);
    if (pilotQualified) this.game.awardMission('pilotQualification', 200);
    if (!success) this.clearRescueConvoy();
    this.game.paused = true;
    const seconds = Math.max(0, Math.floor(this.game.clock.elapsedTime - this.startedAt));
    const result = { success, reason, mission: this.missions[Math.min(this.index, 2)].title, missionTutorial: this.game.missionTutorial?.getResult() || null, kills: this.game.combat.totalKills, score: this.game.combat.score, seconds, aircraft: this.game.aircraft.name, escapedLeaders: [...this.consequences.escapedLeaders], defeatedLeaders: [...this.consequences.defeatedLeaders], missionOutcomes: { ...this.consequences.missionOutcomes }, pilotTrial, pilotId: this.game.pilotProfile?.id || null, pilotQualified, relationships: Object.fromEntries(['nyra-voss','razor-wing','elara-quinn','darius-kane'].map(id => [id, { trust: this.game.relationships?.getTrust(id) || 0, stage: this.game.relationships?.getRelationshipStage(id) || 'UNTESTED' }])) };
    dispatchEvent(new CustomEvent('sortie-ended', { detail: result }));
    dispatchEvent(new Event('game-pause'));
  }

  completeCampaign() {
    if (this.complete) return;
    this.complete = true;
    this.game.awardMission('extraction', 500);
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.clearRescueConvoy();
    this.game.dialogue?.show('COMMANDER DARIUS KANE', 'You brought them through. Remember their faces, pilot. That is what all this fighting is for.', 7000);
    this.finish(true, 'CIVILIAN EVACUATION SECURED // FRONTIER SECURED');
  }
}
