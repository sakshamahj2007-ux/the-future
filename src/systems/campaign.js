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
    this.index = 0;
    this.progress = 0;
    this.complete = false;
    this.startedAt = 0;
    this.extraction = null;
  }

  start() {
    this.reset();
    this.startedAt = this.game.clock.elapsedTime;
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
    this.game.paused = true;
    this.render('EXTRACTION MISSED // SORTIE FAILED');
    dispatchEvent(new Event('game-pause'));
  }

  completeCampaign() {
    if (this.complete) return;
    this.complete = true;
    this.game.awardMission('extraction', 500);
    if (this.extraction?.group) this.game.scene.remove(this.extraction.group);
    this.render('CAMPAIGN COMPLETE // FRONTIER SECURED');
    this.game.paused = true;
    dispatchEvent(new Event('game-pause'));
  }
}
