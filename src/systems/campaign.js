import * as THREE from 'three';

export class Campaign {
  constructor(game) {
    this.game = game;
    this.missions = [
      { id: '01', title: 'SHATTERED HORIZON', brief: 'Clear the hostile drone screen and secure the canyon approach.', target: 5 },
      { id: '02', title: 'IRON WRAITH', brief: 'Destroy all five exposed cores on the capital airship.', target: 1 },
      { id: '03', title: 'LAST LIGHT', brief: 'Hold the frontier and reach extraction.', target: 1 }
    ];
    this.reset();
  }

  reset() {
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.index = 0;
    this.progress = 0;
    this.complete = false;
    this.startedAt = 0;
    this.extraction = null;
    this.kills = 0;
    this.ended = false;
  }

  start() {
    this.reset();
    this.startedAt = this.game.clock.elapsedTime;
    this.ended = false;
    this.kills = 0;
    this.render('MISSION 01 // DESTROY 5 HOSTILE DRONES');
  }

  render(message) {
    const objective = document.querySelector('#objective');
    const warning = document.querySelector('#warning');
    if (objective) objective.textContent = message;
    if (warning) warning.textContent = this.complete ? 'CAMPAIGN COMPLETE' : this.missions[this.index].title;
  }

  onDroneDestroyed() {
    if (this.complete || this.index !== 0) return;
    this.progress++;
    this.kills++;
    this.render('MISSION 01 // HOSTILES DESTROYED ' + this.progress + ' / ' + this.missions[0].target);
    if (this.progress >= this.missions[0].target) {
      this.game.awardMission('drones', 150);
      this.index = 1;
      this.progress = 0;
      this.render('MISSION 02 // DESTROY THE CAPITAL AIRSHIP CORES');
    }
  }

  onBossDestroyed() {
    if (this.complete || this.index !== 1) return;
    this.game.awardMission('carrier', 350);
    this.index = 2;
    this.progress = 0;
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
  }

  update(dt) {
    if (this.complete || this.index !== 2 || !this.extraction) return;
    this.extraction.z += 24 * dt;
    this.extraction.group.position.z = this.extraction.z;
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
    if (objective) objective.textContent = 'MISSION 03 // INTERCEPT EXTRACTION GATE';
  }

  failExtraction() {
    if (this.complete) return;
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.extraction = null;
    this.finish(false, 'EXTRACTION MISSED');
  }

  finish(success, reason) {
    if (this.ended) return;
    this.ended = true;
    this.game.paused = true;
    const seconds = Math.max(0, Math.floor(this.game.clock.elapsedTime - this.startedAt));
    const result = { success, reason, mission: this.missions[Math.min(this.index, 2)].title, kills: this.game.combat.totalKills, score: this.game.combat.score, seconds, aircraft: this.game.aircraft.name };
    dispatchEvent(new CustomEvent('sortie-ended', { detail: result }));
    dispatchEvent(new Event('game-pause'));
  }

  completeCampaign() {
    if (this.complete) return;
    this.complete = true;
    this.game.awardMission('extraction', 500);
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.finish(true, 'FRONTIER SECURED');
  }
}
