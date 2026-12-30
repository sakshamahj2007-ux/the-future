import * as THREE from 'three';
import { ENEMY_LEADER_AIRCRAFT } from './enemy_leader_aircraft.js';

export class Combat {
  constructor(game) {
    this.game = game;
    this.cooldown = 0;
    this.shots = [];
    this.enemyShots = [];
    this.targets = [];
    this.spawn = 0;
    this.missionOneSpawnIndex = 0;
    this.enemyFire = 1.5;
    this.boss = null;
    this.bossHp = 0;
    this.bossMaxHp = 0;
    this.bossTimer = 0;
    this.score = 0;
    this.effects = [];
    this.totalKills = 0;
    this.missiles = [];
    this.missileAmmo = this.game.missileCapacity || 6;
    this.lockedTarget = null;
    this.flareCooldown = 0;
    this.wingmen = [];
    this.wingmanShots = [];
    this.wingmenSpawned = false;
    this.wingmanAssists = 0;
    this.wingmanTactic = 'balanced';
    this.lockDisruption = 0;
    this.vexaEncounterStarted = false;
    this.crowEncounterStarted = false;
    this.frostEncounterStarted = false;
    this.vesperEncounterStarted = false;
    this.torvanEncounterStarted = false;
    this.ciraEncounterStarted = false;
  }

  addEnemyShot(shot) {
    const maxEnemyShots = 48;
    if (this.enemyShots.length >= maxEnemyShots) {
      const oldest = this.enemyShots.shift();
      if (oldest) {
        oldest.userData.dead = true;
        this.game.scene.remove(oldest);
      }
    }
    this.enemyShots.push(shot);
  }

  clearEnemyShots(radius = 16) {
    const origin = this.game.jet.position;
    let cleared = 0;
    for (const shot of this.enemyShots) {
      if (!shot.userData.dead && shot.position.distanceTo(origin) < radius) {
        shot.userData.dead = true;
        this.game.scene.remove(shot);
        cleared++;
      }
    }
    this.enemyShots = this.enemyShots.filter(shot => !shot.userData.dead);
    return cleared;
  }

  deployFlares() {
    if (this.flareCooldown > 0) { document.querySelector('#warning').textContent = 'COUNTERMEASURES RECHARGING'; return; }
    this.flareCooldown = 5;
    const origin = this.game.jet.position.clone();
    for (let i = 0; i < 14; i++) {
      const flare = new THREE.Mesh(new THREE.SphereGeometry(.16, 6, 6), new THREE.MeshBasicMaterial({color:0xffc477}));
      flare.position.copy(origin).add(new THREE.Vector3(THREE.MathUtils.randFloatSpread(2),THREE.MathUtils.randFloatSpread(2),THREE.MathUtils.randFloat(0,2)));
      flare.userData.velocity = new THREE.Vector3(THREE.MathUtils.randFloatSpread(10),THREE.MathUtils.randFloat(2,9),THREE.MathUtils.randFloat(3,12));
      flare.userData.life = 1.15; this.game.scene.add(flare); this.effects.push({group:flare, flare:true, age:0, duration:1.15});
    }
    let cleared = 0;
    for (const shot of this.enemyShots) if (shot.position.distanceTo(origin) < 16) { shot.userData.dead = true; this.game.scene.remove(shot); cleared++; }
    this.enemyShots = this.enemyShots.filter(shot => !shot.userData.dead);
    document.querySelector('#warning').textContent = cleared ? 'FLARES DEPLOYED // '+cleared+' THREATS DISRUPTED' : 'FLARES DEPLOYED // BREAK MISSILE TRACK';
  }

  toggleLock() {
    if (this.lockDisruption > 0) { document.querySelector('#warning').textContent = 'VEIL EMPRESS // TARGETING SYSTEM JAMMED'; return; }
    if (this.lockedTarget) { this.lockedTarget = null; document.querySelector('#warning').textContent = 'TARGET LOCK RELEASED'; return; }
    const candidates = [];
    for (const target of this.targets) if (target.hp > 0 && target.group.position.z < -8 && !(target.leaderId === 'vexa-rhyne' && target.cloakTime > 0)) candidates.push({kind:'drone',target,distance:target.group.position.distanceTo(this.game.jet.position) + (target.decoy ? -5 : 0)});
    if (this.boss) for (const point of this.boss.userData.weakpoints) if (point.visible) candidates.push({kind:'core',target:point,distance:point.getWorldPosition(new THREE.Vector3()).distanceTo(this.game.jet.position)});
    candidates.sort((a,b)=>a.distance-b.distance);
    this.lockedTarget = candidates[0] || null;
    if (this.lockedTarget) this.game.pilotTrial?.record('lock');
    document.querySelector('#warning').textContent = this.lockedTarget ? 'MISSILE LOCK // TARGET ACQUIRED' : 'NO VALID TARGET IN RANGE';
  }

  launchMissile() {
    if (!this.lockedTarget || this.missileAmmo <= 0) { document.querySelector('#warning').textContent = this.missileAmmo <= 0 ? 'MISSILES DEPLETED // RETURN TO HANGAR TO REARM' : 'MISSILE LAUNCH DENIED // ACQUIRE LOCK'; return; }
    const missile = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,1.35,8), new THREE.MeshStandardMaterial({color:0xc9d8df,metalness:.75,roughness:.28}));
    body.rotation.x = Math.PI/2; missile.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.13,.38,8), new THREE.MeshStandardMaterial({color:0xff7653,emissive:0x7d1d0d,emissiveIntensity:1.2}));
    nose.rotation.x = -Math.PI/2; nose.position.z = -.82; missile.add(nose);
    const exhaust = new THREE.PointLight(0xff9b62,2.4,7); exhaust.position.z = .8; missile.add(exhaust);
    missile.position.copy(this.game.jet.position); missile.position.x += this.missiles.length % 2 ? .8 : -.8; missile.position.z -= 2.8;
    this.game.scene.add(missile);
    this.missiles.push({mesh:missile,lock:this.lockedTarget,age:0});
    this.missileAmmo--; this.lockedTarget = null;
    this.game.pilotTrial?.record('missile');
    document.querySelector('#warning').textContent = 'FOX THREE // GUIDED MISSILE AWAY · '+this.missileAmmo+' REMAINING';
  }

  createExplosion(position, color = 0xffa36d, scale = 1) {
    const group = new THREE.Group();
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85 }));
    flash.scale.setScalar(.7 * scale); group.add(flash);
    const shockwave = new THREE.Mesh(
      new THREE.TorusGeometry(.62 * scale, .055 * scale, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd8ad, transparent: true, opacity: .82, depthWrite: false })
    );
    shockwave.rotation.set(Math.PI * .5, 0, THREE.MathUtils.randFloat(0, Math.PI));
    group.add(shockwave);
    const smoke = new THREE.Mesh(
      new THREE.SphereGeometry(.8 * scale, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x4c5358, roughness: 1, transparent: true, opacity: .32, depthWrite: false })
    );
    smoke.scale.set(.55, .42, .55);
    group.add(smoke);
    const light = new THREE.PointLight(color, 5.5 * scale, 18 * scale);
    group.add(light);
    const sparks = new THREE.BufferGeometry();
    const count = 24;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = positions[i * 3 + 1] = positions[i * 3 + 2] = 0;
      velocities.push(new THREE.Vector3(THREE.MathUtils.randFloatSpread(1), THREE.MathUtils.randFloatSpread(1), THREE.MathUtils.randFloatSpread(1)).normalize().multiplyScalar(THREE.MathUtils.randFloat(7, 19) * scale));
    }
    sparks.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(sparks, new THREE.PointsMaterial({ color: 0xffd5a0, size: .22 * scale, transparent: true, opacity: 1 }));
    group.add(points); group.position.copy(position); this.game.scene.add(group);
    this.effects.push({ group, flash, shockwave, smoke, light, points, velocities, age: 0, duration: .62 });
  }

  reset() {
    for (const item of [...this.shots, ...this.enemyShots, ...this.targets.map(t => t.group)]) this.game.scene.remove(item);
    if (this.boss) this.game.scene.remove(this.boss);
    for (const effect of this.effects) this.game.scene.remove(effect.group);
    this.shots = [];
    this.enemyShots = [];
    this.targets = [];
    this.effects = [];
    this.boss = null;
    this.bossHp = 0;
    this.bossMaxHp = 0;
    this.bossTimer = 0;
    this.spawn = 0;
    this.missionOneSpawnIndex = 0;
    this.enemyFire = 1.5;
    this.cooldown = 0;
    this.flareCooldown = 0;
    this.lockDisruption = 0;
    this.score = 0;
    this.totalKills = 0;
    for (const missile of this.missiles) this.game.scene.remove(missile.mesh);
    this.missiles = []; this.missileAmmo = this.game.missileCapacity || 6; this.lockedTarget = null;
    for (const wingman of this.wingmen) this.game.scene.remove(wingman.group);
    for (const shot of this.wingmanShots) this.game.scene.remove(shot);
    this.wingmen = []; this.wingmanShots = []; this.wingmenSpawned = false; this.wingmanAssists = 0; this.namedAceSpawned = false; this.serenEncounterStarted = false; this.vexaEncounterStarted = false; this.crowEncounterStarted = false; this.frostEncounterStarted = false; this.vesperEncounterStarted = false; this.torvanEncounterStarted = false; this.ciraEncounterStarted = false;
  }

  setWingmanTactic(tactic) {
    const tactics = ['balanced', 'attack', 'guard'];
    if (!tactics.includes(tactic)) return false;
    this.wingmanTactic = tactic;
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = 'SQUADRON ORDERS // ' + tactic.toUpperCase() + ' PROTOCOL';
    return true;
  }

  cycleWingmanTactic() {
    const tactics = ['balanced', 'attack', 'guard'];
    const index = tactics.indexOf(this.wingmanTactic);
    this.setWingmanTactic(tactics[(index + 1) % tactics.length]);
    return this.wingmanTactic;
  }

  selectWingmanTarget(wingman) {
    const maxEngagementRange = 145;
    const leaderPriority = (wingman.role === 'hunter' ? 28 : 18) + (this.wingmanTactic === 'attack' ? 24 : 0);
    const playerPosition = this.game?.jet?.position || wingman.group.position;
    const candidates = this.targets
      .filter(target =>
        target.hp > 0 &&
        !target.decoy &&
        target.group.position.z < -12 &&
        target.group.position.distanceTo(wingman.group.position) <= maxEngagementRange
      )
      .map(target => {
        const distance = target.group.position.distanceTo(wingman.group.position);
        const playerThreatDistance = target.group.position.distanceTo(playerPosition);
        const leaderBonus = target.leaderId || target.namedAce ? leaderPriority : 0;
        const guardBonus = this.wingmanTactic === 'guard'
          ? Math.max(0, 55 - playerThreatDistance) * 1.05
          : wingman.role === 'guardian' ? Math.max(0, 32 - playerThreatDistance) * .8 : 0;
        const attackBonus = this.wingmanTactic === 'attack' ? Math.max(0, 145 - distance) * .08 : 0;
        return { target, score: distance - leaderBonus - guardBonus - attackBonus };
      });
    candidates.sort((a, b) => a.score - b.score);
    return candidates[0]?.target || null;
  }

  calculateWingmanAttackOffset(wingman, target, playerPosition) {
    if (!target) return new THREE.Vector3();
    const formationX = playerPosition.x + wingman.side * wingman.offset;
    const attackScale = this.wingmanTactic === 'attack' ? 1.55 : this.wingmanTactic === 'guard' ? .45 : 1;
    const lateral = THREE.MathUtils.clamp((target.group.position.x - formationX) * .28 * attackScale, -6.5, 6.5);
    const forward = THREE.MathUtils.clamp((playerPosition.z + 5.5 - target.group.position.z) * .12 * attackScale, 0, 6);
    return new THREE.Vector3(lateral, 0, -forward);
  }

  spawnWingmen() {
    const roster = [
      {name:'Nyra Voss',callsign:'NOVA',role:'guardian',color:0xb58cff,side:-1,offset:6.5,fireInterval:2.45,evasionStrength:1.35},
      {name:'Kade Mercer',callsign:'RAZOR',role:'hunter',color:0xff8068,side:1,offset:8,fireInterval:1.85,evasionStrength:0.9}
    ];
    for (const pilot of roster) {
      const group = new THREE.Group();
      const hull = new THREE.MeshStandardMaterial({color:pilot.color,metalness:.72,roughness:.28,emissive:pilot.color,emissiveIntensity:.22});
      const body = new THREE.Mesh(new THREE.ConeGeometry(.48,2.7,6),hull);
      body.rotation.x=-Math.PI/2; group.add(body);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(3.2,.12,.85),hull);
      wings.position.z=.12; group.add(wings);
      for (const side of [-1,1]) {
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,.65,8),new THREE.MeshBasicMaterial({color:pilot.color}));
        engine.rotation.x=Math.PI/2; engine.position.set(side*.72,.02,.85); group.add(engine);
      }
      this.game.scene.add(group);
      this.wingmen.push({group,...pilot,fire:1.2+Math.random(),phase:Math.random()*6,shotsFired:0,kills:0,hp:3,respawnTimer:0,evasionX:0,evasionTimer:0,active:true});
    }
    this.wingmenSpawned = true;
    const warning=document.querySelector('#warning');
    if(warning) warning.textContent='SQUADRON CHECK // NOVA AND RAZOR ON YOUR WING';
  }

  findIncomingWingmanThreat(wingman, lookAhead = .72) {
    let threat = null;
    let closestDistance = Infinity;
    const position = wingman.group.position;
    for (const shot of this.enemyShots) {
      if (shot.userData.dead) continue;
      const velocity = shot.userData.velocity;
      const relative = shot.position.clone().sub(position);
      let time = 0;
      if (velocity && velocity.lengthSq() > 1e-6) {
        time = THREE.MathUtils.clamp(-relative.dot(velocity) / velocity.lengthSq(), 0, lookAhead);
      }
      const closest = relative.clone();
      if (velocity) closest.addScaledVector(velocity, time);
      const distance = closest.length();
      if (distance < 6.5 && distance < closestDistance) {
        closestDistance = distance;
        threat = { shot, closestPoint: position.clone().add(closest), time, distance };
      }
    }
    return threat;
  }

  calculateWingmanEvasion(wingman, incoming) {
    const separation = wingman.group.position.x - (incoming.closestPoint?.x ?? incoming.position.x);
    const velocitySide = incoming.userData?.velocity ? -Math.sign(incoming.userData.velocity.x) : 0;
    const side = Math.sign(separation) || velocitySide || wingman.side || 1;
    const leaderThreatBonus = incoming.shot?.userData?.sourceLeaderId
      ? (wingman.role === 'guardian' ? 1.45 : 1.2)
      : 1;
    return THREE.MathUtils.clamp(side * 4.2 * (wingman.evasionStrength || 1) * leaderThreatBonus, -7.5, 7.5);
  }

  damageWingman(wingman, damage = 1) {
    if (!wingman || !wingman.active || damage <= 0) return false;
    wingman.hp = Math.max(0, (wingman.hp ?? 3) - damage);
    if (wingman.hp === 0) {
      wingman.active = false;
      wingman.respawnTimer = 10;
      wingman.group.visible = false;
      const warning = document.querySelector('#warning');
      if (warning) warning.textContent = wingman.callsign + ' // AIRCRAFT DISABLED · RESERVE PILOT INBOUND';
      return true;
    }
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = wingman.callsign + ' // WINGMAN HIT · ' + wingman.hp + ' ARMOUR';
    return false;
  }

  getReaperPhaseProfile(phase) {
    const profiles = {
      stalk: { duration: 3.2, damageMultiplier: 1, label: 'REAPER // STALKING RUN · WATCH ITS APPROACH' },
      crossfire: { duration: 2.4, damageMultiplier: 1, label: 'REAPER // CROSS-FIRE PATTERN · BREAK LATERALLY' },
      recovery: { duration: 2.1, damageMultiplier: 1.6, label: 'REAPER // ENGINE RECOVERY · STRIKE NOW' }
    };
    return profiles[phase] || profiles.stalk;
  }

  advanceReaperPhase(target, dt) {
    if (!target || target.leaderId !== 'silas-veyr') return false;
    target.reaperPhaseTime = Math.max(0, (target.reaperPhaseTime ?? 3.2) - dt);
    if (target.reaperPhaseTime > 0) return false;
    const phases = ['stalk', 'crossfire', 'recovery'];
    const current = Math.max(0, phases.indexOf(target.reaperPhase || 'stalk'));
    target.reaperPhase = phases[(current + 1) % phases.length];
    const profile = this.getReaperPhaseProfile(target.reaperPhase);
    target.reaperPhaseTime = profile.duration;
    target.reaperRecovery = target.reaperPhase === 'recovery';
    target.reaperVolleyCooldown = 0;
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = profile.label;
    return true;
  }

  updateReaperVisuals(target, dt) {
    const visual = target?.reaperVisual;
    if (!visual) return false;
    const crossfire = target.reaperPhase === 'crossfire';
    const recovery = target.reaperPhase === 'recovery';
    visual.phaseRing.rotation.z += dt * (recovery ? 2.8 : crossfire ? 1.9 : .8);
    const pulse = .92 + Math.sin(this.game.clock.elapsedTime * (crossfire ? 10 : 4)) * .12;
    visual.phaseRing.scale.setScalar(pulse * (recovery ? 1.18 : 1));
    visual.phaseRing.material.color.setHex(recovery ? 0x69f5d0 : crossfire ? 0xff5578 : 0x9b4967);
    visual.phaseRing.material.opacity = recovery ? .95 : crossfire ? .9 : .38;
    visual.laneMarkers.forEach((marker, index) => {
      marker.visible = crossfire;
      marker.material.opacity = .55 + Math.sin(this.game.clock.elapsedTime * 12 + index) * .3;
      marker.scale.setScalar(.9 + Math.sin(this.game.clock.elapsedTime * 12 + index) * .12);
    });
    visual.engines.forEach(engine => {
      engine.material.color.setHex(recovery ? 0x65ffe0 : crossfire ? 0xff456d : 0xff9b62);
      engine.material.emissiveIntensity = recovery ? 2.8 : crossfire ? 2.2 : 1.2;
    });
    return true;
  }

  fireReaperCrossfire(target) {
    const player = this.game.jet.position.clone();
    for (const lane of [-1, 0, 1]) {
      const muzzle = target.group.localToWorld(new THREE.Vector3(lane * 1.35, -.12, 3.5));
      const aim = player.clone().add(new THREE.Vector3(lane * 5.2, 0, 0));
      const shot = new THREE.Mesh(new THREE.SphereGeometry(.25, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5475 }));
      shot.position.copy(muzzle);
      shot.userData.velocity = aim.sub(muzzle).normalize().multiplyScalar(82);
      shot.userData.damage = 8;
      shot.userData.sourceLeaderId = 'silas-veyr';
      this.game.scene.add(shot);
      this.addEnemyShot(shot);
    }
  }

  recordLeaderDefeat(target) {
    if (!target || (!target.leaderId && !target.namedAce)) return false;
    this.game.campaign?.onLeaderDefeated(target);
    return true;
  }

  addScore(points) {
    this.score += points;
    this.game.score = this.score;
    const score = document.querySelector('#score');
    if (score) score.textContent = String(this.score).padStart(6, '0');
  }

  fire(dt) {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    const fireRate = this.game.pilotAbility?.modifiers.fireRate || 1;
    this.cooldown = 0.105 * fireRate;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x7affed })
    );
    mesh.position.copy(this.game.jet.position);
    mesh.position.z -= 4;
    this.game.scene.add(mesh);
    this.shots.push(mesh);
  }

  getMissionOneWaveArchetype(index) {
    const wave = ['RAPTOR','VIPER','VIPER','MARAUDER','WRAITH','RAPTOR','MARAUDER','VIPER'];
    return wave[Math.max(0, index) % wave.length];
  }

  spawnDrone(archetypeId = null) {
    const group = new THREE.Group();
    const archetypes = [
      { id:'RAPTOR', hp:3, speed:17, fireRate:[1.7,3.0], color:0xb54e3d, emissive:0x3b1008, scale:1.0, style:'interceptor' },
      { id:'VIPER', hp:2, speed:20, fireRate:[1.4,2.5], color:0x8d5bc4, emissive:0x281044, scale:.82, style:'agile' },
      { id:'MARAUDER', hp:6, speed:9, fireRate:[1.5,2.6], color:0x657d8a, emissive:0x152a36, scale:1.35, style:'heavy' },
      { id:'WRAITH', hp:3, speed:13, fireRate:[2.0,3.4], color:0x4d7181, emissive:0x102d39, scale:.95, style:'stealth' },
      { id:'REAPER', hp:4, speed:16, fireRate:[1.1,2.0], color:0xa43e56, emissive:0x4c0c20, scale:1.08, style:'ace' }
    ];
    const archetype = archetypes.find(item => item.id === archetypeId) || archetypes[Math.floor(Math.random() * archetypes.length)];
    const mat = new THREE.MeshStandardMaterial({
      color: archetype.color, metalness: .78, roughness: archetype.style === 'stealth' ? .18 : .3,
      emissive: archetype.emissive, emissiveIntensity: 1.1
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: archetype.color });
    const coreGeometry = archetype.style === 'heavy'
      ? new THREE.BoxGeometry(2.0, 1.25, 2.8)
      : archetype.style === 'stealth'
        ? new THREE.TetrahedronGeometry(1.45, 0)
        : new THREE.OctahedronGeometry(1.2, archetype.style === 'ace' ? 1 : 0);
    const core = new THREE.Mesh(coreGeometry, mat);
    core.scale.setScalar(archetype.scale);
    group.add(core);

    // Each hostile class has a distinct silhouette rather than a recoloured shared drone.
    if (archetype.style === 'interceptor' || archetype.style === 'ace') {
      for (const side of [-1,1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.9 * archetype.scale,.16,.85),mat);
        wing.position.set(side * 1.35 * archetype.scale,0,.15);
        wing.rotation.z = side * -.12;
        group.add(wing);
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,.8,8),glowMat);
        engine.rotation.x = Math.PI / 2; engine.position.set(side * .72 * archetype.scale,0,1.25 * archetype.scale); group.add(engine);
      }
    } else if (archetype.style === 'agile') {
      for (const side of [-1,1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(.5,2.5,4),mat);
        wing.rotation.z = side * Math.PI / 2; wing.position.set(side * 1.15,0,.15); group.add(wing);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35,.07,8,20),glowMat);
      group.add(ring);
    } else if (archetype.style === 'heavy') {
      for (const side of [-1,1]) {
        const pod = new THREE.Mesh(new THREE.BoxGeometry(.75,.8,2.6),mat);
        pod.position.set(side * 1.55,0,.15); group.add(pod);
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,1.1,8),glowMat);
        turret.rotation.x = Math.PI / 2; turret.position.set(side * 1.55,.55,-.5); group.add(turret);
      }
    } else {
      const stealthWing = new THREE.Mesh(new THREE.ConeGeometry(1.5,3.8,4),mat);
      stealthWing.rotation.x = Math.PI / 2; stealthWing.scale.set(1,.55,1); group.add(stealthWing);
      const sensor = new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),glowMat);
      sensor.position.set(0,.1,-1.0); group.add(sensor);
    }
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.7 * archetype.scale, .055, 8, 20),
      glowMat
    );
    if (archetype.style !== 'agile') group.add(ring);
    group.position.set(THREE.MathUtils.randFloat(-13,13),THREE.MathUtils.randFloat(-2,10),-180);
    this.game.scene.add(group);
    this.targets.push({
      group, hp:archetype.hp, maxHp:archetype.hp, archetype,
      fire:THREE.MathUtils.randFloat(...archetype.fireRate),
      phase:Math.random()*6, maneuver:Math.random()*Math.PI*2,
      maneuverTimer:THREE.MathUtils.randFloat(1.5,3.5),
      strafeDir:Math.random()>.5?1:-1, evasion:0,
      attackRun:Math.random()>.5
    });
  }

  spawnCampaignReinforcements(leaderIds = []) {
    if (leaderIds.length) this.game.dialogue?.show('ELARA QUINN // INTELLIGENCE', 'Confirmed. The hostile pilots who escaped are regrouping. Their flight paths overlap. They are coordinating.', 6500);
    for (const leaderId of leaderIds) {
      if (this.targets.some(target => target.leaderId === leaderId && target.hp > 0)) continue;
      if (leaderId === 'silas-veyr') this.spawnNamedAce(true);
      else this.spawnLeaderCraft(leaderId);
    }
  }

  spawnNamedAce(force = false) {
    if (this.namedAceSpawned && !force) return;
    this.namedAceSpawned = true;
    const group = new THREE.Group();
    const craft = ENEMY_LEADER_AIRCRAFT['silas-veyr'];
    const hullMat = new THREE.MeshStandardMaterial({ color: craft.palette.primary, metalness: .86, roughness: .2, emissive: craft.palette.emissive, emissiveIntensity: 1.35 });
    const edgeMat = new THREE.MeshBasicMaterial({ color: craft.palette.accent });
    const fuselage = new THREE.Mesh(new THREE.ConeGeometry(.92, 4.8, 6), hullMat);
    fuselage.rotation.x = -Math.PI / 2;
    group.add(fuselage);
    const sweptWing = new THREE.Mesh(new THREE.BoxGeometry(6.8, .18, 1.15), hullMat);
    sweptWing.position.set(0, -.05, .25);
    sweptWing.rotation.y = .12;
    group.add(sweptWing);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(.18, .95, 1.8), hullMat);
      fin.position.set(side * 2.45, .48, .85);
      fin.rotation.z = side * -.18;
      group.add(fin);
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(.27, .34, 1.15, 10), edgeMat);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(side * .72, -.08, 1.85);
      group.add(engine);
    }
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(.48, 12, 8), new THREE.MeshStandardMaterial({ color: 0x162c3b, metalness: .7, roughness: .12, emissive: 0x163e58, emissiveIntensity: .8 }));
    canopy.scale.set(1, .62, 1.65);
    canopy.position.set(0, .53, -.45);
    group.add(canopy);
    const insignia = new THREE.Mesh(new THREE.TorusGeometry(2.35, .075, 8, 32), edgeMat);
    insignia.rotation.x = Math.PI / 2;
    group.add(insignia);
    const phaseRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, .095, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0x9b4967, transparent: true, opacity: .38, depthWrite: false })
    );
    phaseRing.rotation.x = Math.PI / 2;
    group.add(phaseRing);
    const laneMarkers = [-1, 0, 1].map(lane => {
      const marker = new THREE.Mesh(
        new THREE.TorusGeometry(.52, .055, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xff5578, transparent: true, opacity: .7, depthWrite: false })
      );
      marker.position.set(lane * 5.2, -1.05, 1.1);
      marker.visible = false;
      group.add(marker);
      return marker;
    });
    group.position.set(0, 7, -185);
    this.game.scene.add(group);
    const archetype = { id:craft.id, hp:craft.combat.health, speed:craft.combat.speed, fireRate:craft.combat.fireRate, color:craft.palette.accent, emissive:craft.palette.emissive, scale:1.15, style:'ace' };
    this.targets.push({
      group, hp:craft.combat.health, maxHp:craft.combat.health, archetype, leaderId:'silas-veyr', leaderName:'Silas Veyr', namedAce:{name:'Silas Veyr',callsign:'REAPER',craft:craft.name},
      fire:.8, phase:1.7, maneuver:0, maneuverTimer:1.15,
      strafeDir:1, evasion:0, attackRun:true, aceBreak:0,
      reaperPhase:'stalk', reaperPhaseTime:3.2, reaperVolleyCooldown:0, reaperRecovery:false,
      reaperVisual:{ phaseRing, laneMarkers, engines:group.children.filter(child => child.geometry?.type === 'CylinderGeometry') }
    });
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = 'HOSTILE ACE // SILAS VEYR · REAPER // '+craft.name+' INBOUND';
    const objective = document.querySelector('#objective');
    if (objective) objective.textContent = 'MISSION 01 // REAPER ACE INTERCEPTED · DESTROY 6 HOSTILES · CROW VECTOR INBOUND';
  }

  updateMissionOneLeaderEncounters() {
    const missionOneActive = this.game.campaign.index === 0;
    const reaperResolved = this.game.campaign.isLeaderResolved('silas-veyr');
    if (missionOneActive && this.namedAceSpawned && this.game.campaign.progress >= 4 && reaperResolved && !this.crowEncounterStarted) {
      this.crowEncounterStarted = true;
      this.spawnLeaderCraft('lucan-threx');
      this.game.dialogue?.show('LUCAN THREX // CROW VECTOR', 'Reaper taught you to chase. I am going to teach you what happens when you chase the wrong target.');
    }
  }

  spawnLeaderCraft(characterId) {
    const craft = ENEMY_LEADER_AIRCRAFT[characterId];
    if (!craft || this.targets.some(target => target.leaderId === characterId)) return;
    const group = new THREE.Group();
    if (characterId === 'seren-valk') {
      const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.9,roughness:.2,emissive:craft.palette.emissive,emissiveIntensity:.9});
      const trim = new THREE.MeshBasicMaterial({color:0x64d7c8});
      const fuselage = new THREE.Mesh(new THREE.ConeGeometry(.72,7.8,6),hull);
      fuselage.rotation.x=-Math.PI/2; group.add(fuselage);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(.52,12,8),new THREE.MeshStandardMaterial({color:0x171a2c,metalness:.8,roughness:.12,emissive:0x423b70,emissiveIntensity:.8}));
      canopy.scale.set(.8,.55,2.1); canopy.position.set(0,.48,-.75); group.add(canopy);
      for (const side of [-1,1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(4.7,.16,1.15),hull);
        wing.position.set(side*2.15,0,.55); wing.rotation.y=side*.32; group.add(wing);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(.16,1.2,1.9),hull);
        fin.position.set(side*1.05,.55,2.15); fin.rotation.z=side*-.2; group.add(fin);
        const channel = new THREE.Mesh(new THREE.BoxGeometry(.22,.12,3.2),trim);
        channel.position.set(side*.52,-.28,1.15); group.add(channel);
      }
      const jammer = new THREE.Mesh(new THREE.TorusGeometry(4.1,.07,8,48),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.42}));
      jammer.rotation.x=Math.PI/2; group.add(jammer);
      group.position.set(0,8,-145);
      this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.1,style:'stealth'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Seren Valk',namedAce:{name:'Seren Valk',callsign:'VEIL',craft:craft.name},fire:1.3,phase:1.4,maneuver:0,maneuverTimer:1.5,strafeDir:1,evasion:0,attackRun:true,jamCooldown:2.5,jamPulse:0});
      const warning=document.querySelector('#warning');
      if(warning) warning.textContent='ELECTRONIC WARFARE // SEREN VALK · VEIL EMPRESS INBOUND';
      const objective=document.querySelector('#objective');
      if(objective) objective.textContent='MISSION 03 // BREAK VEIL EMPRESS JAMMING TO RESTORE MISSILE LOCK';
      return;
    }
    if (characterId === 'lucan-threx') {
      const hull=new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.88,roughness:.24,emissive:craft.palette.emissive,emissiveIntensity:.8});
      const trim=new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.68,roughness:.22,emissive:craft.palette.emissive,emissiveIntensity:1.15});
      const fuselage=new THREE.Mesh(new THREE.ConeGeometry(.78,7.2,5),hull); fuselage.rotation.x=-Math.PI/2; group.add(fuselage);
      const wing=new THREE.Mesh(new THREE.BoxGeometry(7.8,.2,1.25),hull); wing.position.set(0,-.08,.45); wing.rotation.y=.08; group.add(wing);
      for(const side of [-1,1]){
        const feather=new THREE.Mesh(new THREE.BoxGeometry(1.45,.14,2.25),trim); feather.position.set(side*3.25,.02,1.35); feather.rotation.y=side*.34; group.add(feather);
        const tail=new THREE.Mesh(new THREE.BoxGeometry(.18,1.25,2.1),trim); tail.position.set(side*.85,.55,2.75); tail.rotation.z=side*-.18; group.add(tail);
        const engine=new THREE.Mesh(new THREE.CylinderGeometry(.28,.36,1.25,10),trim); engine.rotation.x=Math.PI/2; engine.position.set(side*.9,-.05,3.4); group.add(engine);
      }
      const dorsal=new THREE.Mesh(new THREE.BoxGeometry(.3,.55,2.8),trim); dorsal.position.set(0,.55,1.8); group.add(dorsal);
      const sensorRing=new THREE.Mesh(new THREE.TorusGeometry(2.8,.045,6,32),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.45})); sensorRing.rotation.x=Math.PI/2; group.add(sensorRing);
      group.position.set(0,7,-155); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.2,style:'ace'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Lucan Threx',namedAce:{name:'Lucan Threx',callsign:'CROW',craft:craft.name},fire:1.5,phase:2.7,maneuver:0,maneuverTimer:1.1,strafeDir:1,evasion:0,attackRun:true,crowCooldown:3.2,crowWindup:0,lastPlayerX:this.game.jet.position.x,playerTrend:0,trendSign:0,trendRepeats:0});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='FORMATION ACE // LUCAN THREX · CROW VECTOR INBOUND';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 01 // BREAK CROW VECTOR’S ADAPTIVE PINCER ATTACKS';
      return;
    }
    if (characterId === 'cira-dorne') {
      const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.9,roughness:.2,emissive:craft.palette.emissive,emissiveIntensity:1.1});
      const hot = new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.65,roughness:.22,emissive:craft.palette.emissive,emissiveIntensity:2.1});
      const fuselage = new THREE.Mesh(new THREE.ConeGeometry(.72,7.8,6),hull);
      fuselage.rotation.x=-Math.PI/2; group.add(fuselage);
      const noseSensor = new THREE.Mesh(new THREE.OctahedronGeometry(.34,1),hot);
      noseSensor.position.set(0,.08,-4.1); group.add(noseSensor);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(.46,12,8),new THREE.MeshStandardMaterial({color:0x301b1b,metalness:.8,roughness:.12,emissive:0x6d2918,emissiveIntensity:.65}));
      canopy.scale.set(.9,.55,1.8); canopy.position.set(0,.5,-.75); group.add(canopy);
      for(const side of [-1,1]){
        const wing = new THREE.Mesh(new THREE.BoxGeometry(4.1,.2,1.75),hull);
        wing.position.set(side*2.1,-.08,.15); wing.rotation.y=side*.22; group.add(wing);
        const coolingFin = new THREE.Mesh(new THREE.BoxGeometry(.2,1.1,2.4),hot);
        coolingFin.position.set(side*1.15,.7,2.2); coolingFin.rotation.z=side*-.18; group.add(coolingFin);
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.36,.52,1.8,12),hot);
        engine.rotation.x=Math.PI/2; engine.position.set(side*.95,-.12,3.25); group.add(engine);
        const glow = new THREE.PointLight(craft.palette.accent,2.2,13);
        glow.position.set(side*.95,-.12,4.05); group.add(glow);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(.24,.12,2.2),hot);
        vent.position.set(side*1.55,-.3,1.9); group.add(vent);
      }
      const spine = new THREE.Mesh(new THREE.BoxGeometry(.32,.52,3.5),hot);
      spine.position.set(0,.62,1.25); group.add(spine);
      const heatRing = new THREE.Mesh(new THREE.TorusGeometry(3.4,.07,8,40),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.18}));
      heatRing.rotation.x=Math.PI/2; group.add(heatRing);
      group.position.set(0,8,-155); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.18,style:'ace'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Cira Dorne',namedAce:{name:'Cira Dorne',callsign:'REDSHIFT',craft:craft.name},fire:1.1,phase:2.1,maneuver:0,maneuverTimer:1.15,strafeDir:1,evasion:0,attackRun:true,heatRing,redlineCooldown:2.2,redlineBurst:0,redlineHeat:0,redlineShotCooldown:0});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='EXPERIMENTAL CONTACT // CIRA DORNE · REDLINE PROTOTYPE';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 02 // SURVIVE REDLINE OVERDRIVE · STRIKE DURING HEAT RECOVERY';
      return;
    }
    if (characterId === 'ilyra-kade') {
      const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.88,roughness:.23,emissive:craft.palette.emissive,emissiveIntensity:.8});
      const trim = new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.68,roughness:.2,emissive:craft.palette.emissive,emissiveIntensity:1.25});
      const fuselage = new THREE.Mesh(new THREE.ConeGeometry(.78,7.2,6),hull);
      fuselage.rotation.x=-Math.PI/2; group.add(fuselage);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(.5,12,8),new THREE.MeshStandardMaterial({color:0x172a3b,metalness:.8,roughness:.13,emissive:0x315b7b,emissiveIntensity:.75}));
      canopy.scale.set(.9,.58,1.9); canopy.position.set(0,.5,-.65); group.add(canopy);
      for (const side of [-1,1]) {
        const wingRoot = new THREE.Mesh(new THREE.BoxGeometry(3.2,.28,2.5),hull);
        wingRoot.position.set(side*1.65,-.05,.55); wingRoot.rotation.y=side*.14; group.add(wingRoot);
        const outerWing = new THREE.Mesh(new THREE.BoxGeometry(2.3,.16,1.35),trim);
        outerWing.position.set(side*3.35,-.02,.95); outerWing.rotation.y=side*.28; group.add(outerWing);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(.2,1.55,1.9),trim);
        fin.position.set(side*1.2,.7,2.55); fin.rotation.z=side*-.12; group.add(fin);
        const sensor = new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),new THREE.MeshBasicMaterial({color:craft.palette.accent}));
        sensor.position.set(side*2.2,.22,-.1); group.add(sensor);
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,1.35,10),trim);
        engine.rotation.x=Math.PI/2; engine.position.set(side*.92,-.08,3.25); group.add(engine);
      }
      const commandArray = new THREE.Mesh(new THREE.OctahedronGeometry(.48,1),trim);
      commandArray.position.set(0,1.05,-1.45); group.add(commandArray);
      const linkRing = new THREE.Mesh(new THREE.TorusGeometry(7.5,.055,8,48),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.18}));
      linkRing.rotation.x=Math.PI/2; group.add(linkRing);
      group.position.set(0,8,-155); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.15,style:'ace'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Ilyra Kade',namedAce:{name:'Ilyra Kade',callsign:'VESPER',craft:craft.name},fire:1.25,phase:2.4,maneuver:0,maneuverTimer:1.7,strafeDir:1,evasion:0,attackRun:false,linkRing,commandCooldown:2.4,commandTime:0});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='SQUADRON COMMAND // ILYRA KADE · VESPER WING INBOUND';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 02 // BREAK VESPER WING’S FORMATION LINK TO EXPOSE ITS ESCORTS';
      return;
    }
    if (characterId === 'helena-frost') {
      const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.9,roughness:.22,emissive:craft.palette.emissive,emissiveIntensity:.85});
      const trim = new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.62,roughness:.2,emissive:craft.palette.emissive,emissiveIntensity:1.35});
      const fuselage = new THREE.Mesh(new THREE.ConeGeometry(.76,7.4,6),hull);
      fuselage.rotation.x=-Math.PI/2; group.add(fuselage);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(.48,12,8),new THREE.MeshStandardMaterial({color:0x203744,metalness:.8,roughness:.14,emissive:0x32617a,emissiveIntensity:.7}));
      canopy.scale.set(.9,.55,1.9); canopy.position.set(0,.48,-.65); group.add(canopy);
      for (const side of [-1,1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(4.5,.22,2.2),hull);
        wing.position.set(side*2.15,-.05,.45); wing.rotation.y=side*.2; group.add(wing);
        const leadingEdge = new THREE.Mesh(new THREE.BoxGeometry(4.6,.09,.22),trim);
        leadingEdge.position.set(side*2.15,.12,-.48); leadingEdge.rotation.y=side*.2; group.add(leadingEdge);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(.2,1.5,1.9),trim);
        fin.position.set(side*1.15,.72,2.45); fin.rotation.z=side*-.12; group.add(fin);
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.3,.4,1.35,10),trim);
        engine.rotation.x=Math.PI/2; engine.position.set(side*.9,-.05,3.25); group.add(engine);
        const glow = new THREE.PointLight(craft.palette.accent,1.8,10);
        glow.position.set(side*.9,-.05,3.8); group.add(glow);
      }
      const guard = new THREE.Group();
      for (let i=0;i<3;i++) {
        const plate = new THREE.Mesh(new THREE.OctahedronGeometry(1.15,0),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.78,wireframe:true}));
        const angle=i*Math.PI*2/3;
        plate.position.set(Math.cos(angle)*3.6,Math.sin(angle)*1.45,.2);
        plate.scale.set(.75,1.25,.18);
        guard.add(plate);
      }
      group.add(guard);
      group.position.set(0,8,-155); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.15,style:'ace'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Helena Frost',namedAce:{name:'Helena Frost',callsign:'ICEVEIL',craft:craft.name},fire:1.35,phase:1.9,maneuver:0,maneuverTimer:1.8,strafeDir:1,evasion:0,attackRun:false,guard,guardCooldown:2.2,guardTime:0});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='DEFENSIVE ACE // HELENA FROST · FROST LANCE INBOUND';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 03 // BREAK FROST LANCE’S ROTATING DEFENCE WINDOW';
      return;
    }
    if (characterId === 'vexa-rhyne') {
      const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.92,roughness:.16,emissive:craft.palette.emissive,emissiveIntensity:.55,transparent:true,opacity:1});
      const trim = new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.9});
      const wing = new THREE.Mesh(new THREE.ConeGeometry(5.4,8.8,4),hull);
      wing.rotation.x=-Math.PI/2; wing.scale.set(1,.16,1.1); group.add(wing);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(1.15,.7,9.4),hull); spine.position.y=.35; group.add(spine);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(.7,4.8,5),hull); nose.rotation.x=-Math.PI/2; nose.position.z=-6.1; group.add(nose);
      for(const side of [-1,1]){
        const fin=new THREE.Mesh(new THREE.BoxGeometry(.18,1.5,2.4),hull); fin.position.set(side*2.4,.7,2.7); fin.rotation.z=side*.24; group.add(fin);
        const aperture=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,3.1),trim); aperture.position.set(side*.65,-.12,2.1); group.add(aperture);
      }
      const sensor=new THREE.Mesh(new THREE.OctahedronGeometry(.42,1),trim); sensor.position.set(0,.55,-1.6); group.add(sensor);
      group.position.set(0,7,-165); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.2,style:'stealth'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Vexa Rhyne',namedAce:{name:'Vexa Rhyne',callsign:'NIGHTJAR',craft:craft.name},fire:1.4,phase:2.2,maneuver:0,maneuverTimer:1.4,strafeDir:1,evasion:0,attackRun:true,cloakCooldown:4,cloakTime:0,ambushCooldown:3.5});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='LOW OBSERVABLE CONTACT // VEXA RHYNE · NIGHTJAR';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 03 // TRACK NIGHTJAR THROUGH ITS CLOAK AND AMBUSH RUNS';
      return;
    }
    if (characterId === 'torvan-kreel') {
      const armour = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.86,roughness:.34,emissive:craft.palette.emissive,emissiveIntensity:.7});
      const hot = new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.55,roughness:.28,emissive:craft.palette.emissive,emissiveIntensity:1.6});
      const body = new THREE.Mesh(new THREE.BoxGeometry(5.2,1.9,8.5),armour); group.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.65,4.2,5),armour); nose.rotation.x=-Math.PI/2; nose.position.z=-6; group.add(nose);
      for (const side of [-1,1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(5.4,.55,3.8),armour); wing.position.set(side*4.1,-.1,.1); wing.rotation.y=side*.12; group.add(wing);
        const pod = new THREE.Mesh(new THREE.BoxGeometry(1.5,1.25,4.8),armour); pod.position.set(side*3.5,-1.1,1.7); group.add(pod);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.34,.46,3.4,12),hot); barrel.rotation.x=Math.PI/2; barrel.position.set(side*3.5,-1.2,-2.1); group.add(barrel);
        const engine = new THREE.Mesh(new THREE.CylinderGeometry(.48,.68,2.1,12),hot); engine.rotation.x=Math.PI/2; engine.position.set(side*1.55,.1,4.6); group.add(engine);
        const glow = new THREE.PointLight(craft.palette.accent,2.6,15); glow.position.set(side*1.55,.1,5.2); group.add(glow);
      }
      const dorsal = new THREE.Mesh(new THREE.BoxGeometry(2.2,.9,4.6),hot); dorsal.position.set(0,1.25,.7); group.add(dorsal);
      group.position.set(0,9,-175); this.game.scene.add(group);
      const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.5,style:'heavy'};
      this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Torvan Kreel',namedAce:{name:'Torvan Kreel',callsign:'WARLORD',craft:craft.name},fire:2.2,phase:2.8,maneuver:0,maneuverTimer:3.2,strafeDir:1,evasion:0,attackRun:false,siegeCooldown:4.5});
      const warning=document.querySelector('#warning'); if(warning) warning.textContent='SIEGE GUNSHIP // TORVAN KREEL · IRON TYRANT INBOUND';
      const objective=document.querySelector('#objective'); if(objective) objective.textContent='MISSION 02 // DESTROY IRON TYRANT TO STOP AREA-DENIAL VOLLEYS';
      return;
    }
    const hull = new THREE.MeshStandardMaterial({color:craft.palette.primary,metalness:.88,roughness:.26,emissive:craft.palette.emissive,emissiveIntensity:.75});
    const trim = new THREE.MeshStandardMaterial({color:craft.palette.accent,metalness:.72,roughness:.24,emissive:craft.palette.emissive,emissiveIntensity:1.2});
    // DREAD SOVEREIGN: broad command fuselage, raised twin fins and armoured shoulder nacelles.
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.8,1.25,6.4),hull);
    group.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.25,3.2,5),hull);
    nose.rotation.x=-Math.PI/2; nose.position.z=-4.45; group.add(nose);
    for (const side of [-1,1]) {
      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(2.3,1.15,3.8),hull);
      shoulder.position.set(side*2.75,.05,.15); shoulder.rotation.y=side*.12; group.add(shoulder);
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(.48,.62,2.2,10),trim);
      nacelle.rotation.x=Math.PI/2; nacelle.position.set(side*2.55,.05,2.35); group.add(nacelle);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(.24,2.3,2.2),trim);
      fin.position.set(side*1.15,1.55,1.1); fin.rotation.z=side*-.13; group.add(fin);
      const engineGlow = new THREE.PointLight(craft.palette.accent,2.2,12);
      engineGlow.position.set(side*2.55,.05,3.1); group.add(engineGlow);
    }
    const commandArray = new THREE.Mesh(new THREE.OctahedronGeometry(.82,1),trim);
    commandArray.position.set(0,1.05,-.65); group.add(commandArray);
    const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(4.6,.09,8,48),new THREE.MeshBasicMaterial({color:craft.palette.accent,transparent:true,opacity:.7}));
    shieldRing.rotation.x=Math.PI/2; group.add(shieldRing);
    group.position.set(0,10,-195);
    this.game.scene.add(group);
    const archetype={id:craft.id,hp:craft.combat.health,speed:craft.combat.speed,fireRate:craft.combat.fireRate,color:craft.palette.accent,emissive:craft.palette.emissive,scale:1.35,style:'command'};
    this.targets.push({group,hp:craft.combat.health,maxHp:craft.combat.health,archetype,leaderId:characterId,leaderName:'Admiral Kael Draven',namedAce:{name:'Admiral Kael Draven',callsign:'THE ARCHON',craft:craft.name},fire:1.5,phase:2.2,maneuver:0,maneuverTimer:2.4,strafeDir:1,evasion:0,attackRun:false});
    const warning=document.querySelector('#warning');
    if(warning) warning.textContent='DOMINION COMMAND // ADMIRAL KAEL DRAVEN · DREAD SOVEREIGN INBOUND';
    const objective=document.querySelector('#objective');
    if(objective) objective.textContent='COMMAND SHIP // DESTROY DREAD SOVEREIGN TO DROP CARRIER SHIELD';
  }

  update(dt) {
    this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    this.lockDisruption = Math.max(0, this.lockDisruption - dt);
    const missileStatus = document.querySelector('#missile-status');
    if (missileStatus) missileStatus.textContent = 'MISSILES '+this.missileAmmo+'/'+(this.game.missileCapacity||6)+' · FLARES '+(this.flareCooldown > 0 ? this.flareCooldown.toFixed(1)+'s' : 'READY');
    for (const effect of this.effects) {
      effect.age += dt;
      if (effect.flare) {
        if (effect.smoke) { effect.group.scale.multiplyScalar(1 + dt * 2.2); effect.group.material.opacity = .5 * (1 - effect.age / effect.duration); }
        else { effect.group.position.addScaledVector(effect.group.userData.velocity, dt); effect.group.scale.setScalar(Math.max(.1, 1 - effect.age / effect.duration)); }
        if (effect.age >= effect.duration) { this.game.scene.remove(effect.group); effect.dead = true; }
        continue;
      }
      const positions = effect.points.geometry.attributes.position;
      for (let i = 0; i < effect.velocities.length; i++) {
        positions.array[i * 3] += effect.velocities[i].x * dt;
        positions.array[i * 3 + 1] += effect.velocities[i].y * dt;
        positions.array[i * 3 + 2] += effect.velocities[i].z * dt;
      }
      positions.needsUpdate = true;
      const t = Math.min(effect.age / effect.duration, 1);
      effect.flash.scale.setScalar((.7 + t * 2.2));
      effect.flash.material.opacity = 1 - t;
      effect.shockwave.scale.setScalar(.35 + t * 4.2);
      effect.shockwave.material.opacity = Math.max(0, .82 * (1 - t));
      effect.shockwave.rotation.z += dt * 1.8;
      effect.smoke.scale.set(.55 + t * 2.2, .42 + t * 1.7, .55 + t * 2.2);
      effect.smoke.position.y += dt * 1.6;
      effect.smoke.material.opacity = .32 * (1 - t);
      effect.light.intensity = Math.max(0, 5.5 * (1 - t * 1.8));
      effect.points.material.opacity = 1 - t;
      if (t >= 1) { this.game.scene.remove(effect.group); effect.dead = true; }
    }
    this.effects = this.effects.filter(effect => !effect.dead);
    if (this.game.running && !this.wingmenSpawned) this.spawnWingmen();
    for (const wingman of this.wingmen) {
      if (!wingman.active) {
        wingman.respawnTimer = Math.max(0, wingman.respawnTimer - dt);
        if (wingman.respawnTimer > 0) continue;
        wingman.active = true;
        wingman.hp = 3;
        wingman.group.visible = true;
        const warning = document.querySelector('#warning');
        if (warning) warning.textContent = wingman.callsign + ' // RESERVE AIRCRAFT REJOINING FORMATION';
      }
      const p=this.game.jet.position;
      const t=this.game.clock.elapsedTime+wingman.phase;
      // Predict the projectile's closest approach instead of reacting only to its current distance.
      wingman.evasionTimer = Math.max(0, wingman.evasionTimer - dt);
      const threat = this.findIncomingWingmanThreat(wingman);
      if (threat && wingman.evasionTimer <= 0) {
        wingman.evasionX = this.calculateWingmanEvasion(wingman, threat);
        wingman.evasionTimer = THREE.MathUtils.clamp(.38 + threat.time * .55, .38, .78);
      }
      if (wingman.evasionTimer <= 0) wingman.evasionX = THREE.MathUtils.damp(wingman.evasionX, 0, 2.8, dt);
      const formationX = p.x + wingman.side * (wingman.offset + Math.sin(t * .8) * 1.2);
      const target = this.selectWingmanTarget(wingman);
      const attackOffset = this.calculateWingmanAttackOffset(wingman, target, p);
      wingman.attackX = THREE.MathUtils.damp(wingman.attackX || 0, attackOffset.x, target ? 3.2 : 2.1, dt);
      wingman.attackZ = THREE.MathUtils.damp(wingman.attackZ || 0, attackOffset.z, target ? 2.8 : 1.8, dt);
      const guardOffset = this.wingmanTactic === 'guard' ? 2.2 : 0;
      const desired = new THREE.Vector3(
        THREE.MathUtils.clamp(formationX + wingman.attackX + wingman.evasionX, p.x - 22, p.x + 22),
        p.y + Math.sin(t * 1.4) * .55,
        p.z + 5.5 + guardOffset + Math.cos(t) * .6 + wingman.attackZ
      );
      wingman.group.position.lerp(desired,Math.min(1,dt*(target ? 4.2 : 3.6)));
      const attackBank = target ? THREE.MathUtils.clamp(-wingman.attackX * .025, -.22, .22) : -wingman.side*.08;
      wingman.group.rotation.z=THREE.MathUtils.damp(wingman.group.rotation.z,attackBank,3.5,dt);
      wingman.fire-=dt;
      if(wingman.active && target && wingman.fire<=0){
        wingman.fire=(wingman.fireInterval || 2.1)+Math.random()*.45;
        const shot=new THREE.Mesh(new THREE.SphereGeometry(.11,6,5),new THREE.MeshBasicMaterial({color:wingman.color}));
        shot.position.copy(wingman.group.position); shot.userData.target=target; shot.userData.owner=wingman; shot.userData.velocity=target.group.position.clone().sub(shot.position).normalize().multiplyScalar(150); wingman.shotsFired++;
        this.game.scene.add(shot); this.wingmanShots.push(shot);
      }
    }
    for(const shot of this.wingmanShots){
      shot.position.addScaledVector(shot.userData.velocity,dt);
      const target=shot.userData.target;
      if(!target||target.hp<=0||!this.targets.includes(target)||shot.position.distanceTo(target.group.position)<2.4){
        if(target&&target.hp>0&&this.targets.includes(target)&&shot.position.distanceTo(target.group.position)<2.4){
          if(target.commandShielded){
            this.createExplosion(shot.position.clone(),0xb9d5e8,.22);
            this.game.scene.remove(shot); shot.userData.dead=true;
            continue;
          }
          target.hp-=1;
          target.group.children[0].material.emissiveIntensity=2.1;
          this.wingmanAssists++;
          if(target.hp<=0){
            this.createExplosion(target.group.position.clone(),0x9b8cff,.7);
            this.game.scene.remove(target.group);
            if(target.decoy){this.addScore(10);}else{shot.userData.owner.kills++; this.addScore(50); this.totalKills++; if(target.leaderId || target.namedAce) this.recordLeaderDefeat(target); this.game.campaign.onDroneDestroyed();}
          }
        }
        this.game.scene.remove(shot); shot.userData.dead=true;
      } else if(shot.userData.life>2.2 || shot.position.distanceTo(this.game.jet.position)>260){
        this.game.scene.remove(shot); shot.userData.dead=true;
      }
    }
    this.wingmanShots=this.wingmanShots.filter(shot=>!shot.userData.dead);
    const squadStatus=document.querySelector('#squad-status');
    if(squadStatus) squadStatus.textContent=this.wingmen.length ? 'SQUADRON // '+this.wingmanTactic.toUpperCase()+' // '+this.wingmen.map(w=>w.callsign+' '+w.kills+' KILLS').join(' · ') : 'SQUADRON // NO WINGMEN';
    this.spawn += dt;
    if (this.game.campaign.index === 0 && this.spawn > (this.missionOneSpawnIndex === 0 ? 1.8 : 3.7) && this.targets.length < 7 && this.game.campaign.progress < 6) {
      this.spawn = 0;
      const waveIndex = this.missionOneSpawnIndex++;
      const archetypeId = this.getMissionOneWaveArchetype(waveIndex);
      this.spawnDrone(archetypeId);
      if (waveIndex === 0) {
        this.game.dialogue?.show('NOVA // WINGMAN', 'First hostile element ahead. Raptors are quick—keep your spacing and let us split their formation.', 4800);
      } else if (waveIndex === 3) {
        this.game.dialogue?.show('RAZOR // WINGMAN', 'Heavy Marauder in the next group. Its armour is thicker; concentrate fire and do not waste a missile.', 5200);
      } else if (waveIndex === 5) {
        this.game.dialogue?.show('COMMANDER DARIUS KANE', 'Hostile formation is breaking. Keep pressure on them. The enemy ace is moving to intercept.', 5200);
      }
    }

    for (const target of this.targets) target.commandShielded = false;
    for (const target of this.targets) {
      if (target.hp <= 0) continue;
      if (target.decoy) {
        target.decoyLife -= dt;
        target.group.position.x += target.strafeDir * 2.2 * dt;
        target.group.position.y += Math.sin(this.game.clock.elapsedTime * 5 + target.phase) * dt * 1.4;
        target.group.rotation.y += dt * 1.8;
        target.group.children.forEach(child => { if (child.material) child.material.opacity = .22 + Math.sin(this.game.clock.elapsedTime * 9) * .12; });
        if (target.decoyLife <= 0) { target.hp = 0; this.game.scene.remove(target.group); }
        continue;
      }
      target.group.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 9));
      // Drones cycle between formation drift, lateral attack runs and evasive breaks.
      target.maneuverTimer -= dt;
      if (target.maneuverTimer <= 0) {
        target.maneuver = THREE.MathUtils.randFloat(0, Math.PI * 2);
        target.strafeDir *= -1;
        target.attackRun = Math.random() > .32;
        target.maneuverTimer = target.namedAce ? THREE.MathUtils.randFloat(.85, 1.45) : THREE.MathUtils.randFloat(1.8, 3.8);
      }
      let incoming = false;
      for (const playerShot of this.shots) {
        if (!playerShot.userData.dead && playerShot.position.distanceTo(target.group.position) < 10) { incoming = true; break; }
      }
      if (incoming && target.evasion <= 0) target.evasion = target.namedAce ? .82 : .48;
      target.evasion = Math.max(0, target.evasion - dt);
      if (target.leaderId === 'silas-veyr' && target.hp > 0) {
        this.advanceReaperPhase(target, dt);
        target.reaperVolleyCooldown = Math.max(0, target.reaperVolleyCooldown - dt);
        if (target.reaperPhase === 'crossfire' && target.reaperVolleyCooldown <= 0 && target.group.position.z < -28) {
          this.fireReaperCrossfire(target);
          target.reaperVolleyCooldown = 1.15;
        }
        target.group.position.z += (target.reaperPhase === 'recovery' ? -5 : target.reaperPhase === 'crossfire' ? 5 : 0) * dt;
        this.updateReaperVisuals(target, dt);
      }
      if(target.leaderId==='cira-dorne' && target.hp>0){
        target.redlineCooldown-=dt;
        target.redlineBurst=Math.max(0,target.redlineBurst-dt);
        target.redlineHeat=Math.max(0,target.redlineHeat-dt);
        if(target.redlineCooldown<=0 && target.redlineBurst<=0 && target.redlineHeat<=0){
          target.redlineBurst=2.8; target.redlineCooldown=12.5; target.redlineShotCooldown=0;
          const warning=document.querySelector('#warning'); if(warning) warning.textContent='REDLINE // OVERDRIVE IGNITION · BREAK ITS ATTACK LANE';
        }
        if(target.redlineBurst<=0 && target.redlineCooldown<10 && target.redlineHeat<=0 && target.redlineCooldown>9.6){
          target.redlineHeat=3.6;
          const warning=document.querySelector('#warning'); if(warning) warning.textContent='REDLINE // THERMAL SATURATION · PROTOTYPE COOLING';
        }
        target.heatRing.material.opacity=target.redlineBurst>0?1:target.redlineHeat>0?.72:.18;
        target.heatRing.scale.setScalar(target.redlineBurst>0?1.28:target.redlineHeat>0?.88:1);
        target.heatRing.rotation.z+=dt*(target.redlineBurst>0?5:1.1);
        if(target.redlineBurst>0){
          target.group.position.z+=27*dt;
          target.group.position.x=THREE.MathUtils.clamp(target.group.position.x+Math.sin(this.game.clock.elapsedTime*9)*10*dt,-18,18);
          target.redlineShotCooldown-=dt;
          if(target.redlineShotCooldown<=0 && target.group.position.z<-28){
            target.redlineShotCooldown=.72;
            const player=this.game.jet.position.clone();
            for(const spread of [-1,0,1]){
              const muzzle=target.group.localToWorld(new THREE.Vector3(spread*.8,-.12,3.6));
              const shot=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshBasicMaterial({color:target.archetype.color}));
              shot.position.copy(muzzle);
              shot.userData.velocity=player.clone().add(new THREE.Vector3(spread*4,0,0)).sub(muzzle).normalize().multiplyScalar(94);
              shot.userData.damage=8; shot.userData.sourceLeaderId=target.leaderId; this.game.scene.add(shot); this.addEnemyShot(shot);
            }
          }
        } else if(target.redlineHeat>0){
          target.group.position.z-=8*dt;
        }
      }
      const formationPhase = this.game.clock.elapsedTime * 1.15 + target.phase;
      const formationDrift = Math.sin(formationPhase) * 2.4;
      const agility = target.leaderId === 'lucan-threx' ? 1.65 : target.leaderId === 'vexa-rhyne' ? 1.8 : target.leaderId === 'torvan-kreel' ? .38 : target.leaderId ? .72 : target.namedAce ? 2.05 : target.archetype?.style === 'agile' || target.archetype?.style === 'ace' ? 1.45 : target.archetype?.style === 'heavy' ? .62 : 1;
      const attackStrafe = Math.sin(this.game.clock.elapsedTime * (2.1 * agility) + target.maneuver) * (target.attackRun ? (target.namedAce ? 8.2 : 5.5) * agility : 2.8 * agility);
      const evadeOffset = target.evasion > 0 ? target.strafeDir * 9 : 0;
      const desiredX = THREE.MathUtils.clamp(formationDrift + attackStrafe + evadeOffset, -15, 15);
      target.group.position.x = THREE.MathUtils.damp(target.group.position.x, desiredX, target.evasion > 0 ? 8 : 2.2, dt);
      target.group.position.y = THREE.MathUtils.damp(target.group.position.y, 3.5 + Math.sin(formationPhase * .8) * 3 + (target.evasion > 0 ? 2.5 : 0), 2.4, dt);
      const reaperSpeed = target.leaderId === 'silas-veyr' && target.reaperPhase === 'recovery' ? .45 : 1;
      target.group.position.z += (target.attackRun ? 15.5 : 10.5) * (target.archetype?.speed || 1) / 15.5 * reaperSpeed * dt;
      if (target.namedAce) target.group.position.x = THREE.MathUtils.clamp(target.group.position.x + Math.sin(this.game.clock.elapsedTime * 4.2) * 3.2 * dt, -17, 17);
      target.group.rotation.y += dt * (target.evasion > 0 ? 4.2 : 1.7) * agility;
      target.group.rotation.z = THREE.MathUtils.damp(target.group.rotation.z, -target.strafeDir * (target.evasion > 0 ? .55 : .2), 4, dt);
      if (target.leaderId === 'ilyra-kade' && target.hp > 0) {
        target.commandCooldown -= dt;
        target.commandTime = Math.max(0,target.commandTime-dt);
        if (target.commandCooldown <= 0 && target.commandTime <= 0) {
          target.commandCooldown = 10.5;
          target.commandTime = 3.8;
          const warning=document.querySelector('#warning');
          if(warning) warning.textContent='VESPER WING // FORMATION LINK ACTIVE · ISOLATE THE ESCORTS';
        }
        target.linkRing.material.opacity = target.commandTime > 0 ? .88 : .16;
        target.linkRing.scale.setScalar(target.commandTime > 0 ? 1.12 : 1);
        for (const ally of this.targets) {
          if (ally !== target && ally.hp > 0 && !ally.decoy) ally.commandShielded = target.commandTime > 0 && ally.group.position.distanceTo(target.group.position) < 34;
        }
      }
      if (target.leaderId === 'helena-frost' && target.hp > 0) {
        target.guardCooldown -= dt;
        target.guardTime = Math.max(0,target.guardTime-dt);
        if (target.guardCooldown <= 0 && target.guardTime <= 0) {
          target.guardCooldown = 9.2;
          target.guardTime = 2.7;
          const warning=document.querySelector('#warning');
          if(warning) warning.textContent='FROST LANCE // AEGIS SCREEN ACTIVE · HOLD FIRE, REPOSITION';
        }
        target.guard.rotation.z += dt * (target.guardTime > 0 ? 2.8 : .65);
        target.guard.children.forEach((plate,index)=>{
          plate.material.opacity = target.guardTime > 0 ? .95 : .24;
          plate.position.z = Math.sin(this.game.clock.elapsedTime*1.8+index*2.1)*.35;
        });
      }
      if (target.leaderId === 'seren-valk' && target.hp > 0) {
        target.jamCooldown -= dt;
        target.jamPulse = Math.max(0, (target.jamPulse || 0) - dt);
        if (target.jamCooldown <= 0 && target.group.position.distanceTo(this.game.jet.position) < 95) {
          target.jamCooldown = 7.5;
          target.jamPulse = 1.8;
          this.lockDisruption = 1.8;
          // VEIL projects false contacts that can attract player missile locks.
          for (const side of [-1, 1]) {
            const ghost = new THREE.Group();
            const ghostMat = new THREE.MeshBasicMaterial({ color: 0xa68bdf, transparent: true, opacity: .38, wireframe: true });
            const shell = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 1), ghostMat);
            shell.scale.set(1.8, .45, 2.7);
            ghost.add(shell);
            ghost.add(new THREE.Mesh(new THREE.BoxGeometry(5.2, .08, 1.1), ghostMat));
            ghost.position.copy(target.group.position).add(new THREE.Vector3(side * 9, side * 2.5, -THREE.MathUtils.randFloat(3, 10)));
            this.game.scene.add(ghost);
            this.targets.push({ group: ghost, hp: 1, maxHp: 1, archetype: { id: 'VEIL-DECOY', speed: 13, fireRate: [99, 99], color: 0xa68bdf, style: 'decoy' }, decoy: true, fire: 999, phase: Math.random() * 6, maneuver: Math.random() * 6, maneuverTimer: 1.2, strafeDir: side, evasion: 0, attackRun: false, decoyLife: 3.8 });
          }
          this.lockedTarget = null;
          const warning = document.querySelector('#warning');
          if (warning) warning.textContent = 'VEIL EMPRESS // ELECTRONIC ATTACK · TARGET LOCK LOST';
        }
        const jammerRing = target.group.children.find(child => child.geometry?.type === 'TorusGeometry');
        if (jammerRing) { jammerRing.material.opacity = target.jamPulse > 0 ? .95 : .28; jammerRing.scale.setScalar(target.jamPulse > 0 ? 1.18 : 1); }
      }
      if (target.leaderId === 'lucan-threx' && target.hp > 0) {
        const playerX=this.game.jet.position.x;
        const lateralVelocity=THREE.MathUtils.clamp((playerX-target.lastPlayerX)/Math.max(dt,.001),-12,12);
        target.playerTrend=THREE.MathUtils.damp(target.playerTrend,lateralVelocity,2.8,dt);
        if(Math.abs(lateralVelocity)>1.1){
          const sign=Math.sign(lateralVelocity);
          if(sign===target.trendSign) target.trendRepeats=Math.min(4,target.trendRepeats+dt);
          else {target.trendSign=sign;target.trendRepeats=0;}
        } else target.trendRepeats=Math.max(0,target.trendRepeats-dt*.6);
        target.lastPlayerX=playerX;
        target.crowCooldown-=dt;
        if(target.crowCooldown<=0 && target.crowWindup<=0){
          target.crowWindup=.95;
          target.crowCooldown=7.4;
          const warning=document.querySelector('#warning');
          if(warning) warning.textContent=target.trendRepeats>1.1?'CROW VECTOR // PATTERN READ · PINCER VOLLEY INBOUND':'CROW VECTOR // FORMATION LOCK · BREAK LATERALLY';
        }
        if(target.crowWindup>0){
          target.crowWindup-=dt;
          if(target.crowWindup<=0){
            const lead=THREE.MathUtils.clamp(target.playerTrend*.72,-5.5,5.5);
            const predictedX=THREE.MathUtils.clamp(playerX+lead,-17,17);
            for(const offset of [-4.2,0,4.2]){
              const muzzle=target.group.localToWorld(new THREE.Vector3(offset*.62,-.15,3.1));
              const aim=new THREE.Vector3(predictedX+offset,this.game.jet.position.y, this.game.jet.position.z);
              const shot=new THREE.Mesh(new THREE.SphereGeometry(.24,8,6),new THREE.MeshBasicMaterial({color:0xc4d0d5}));
              shot.position.copy(muzzle); shot.userData.velocity=aim.sub(muzzle).normalize().multiplyScalar(78); shot.userData.damage=7; shot.userData.sourceLeaderId=target.leaderId;
              this.game.scene.add(shot); this.addEnemyShot(shot);
            }
          }
        }
      }
      if (target.leaderId === 'vexa-rhyne' && target.hp > 0) {
        target.cloakCooldown -= dt;
        target.cloakTime = Math.max(0,target.cloakTime-dt);
        if(target.cloakCooldown<=0 && target.cloakTime<=0){
          target.cloakCooldown=11.5; target.cloakTime=2.1;
          target.group.position.x=THREE.MathUtils.clamp(-this.game.jet.position.x*1.35+THREE.MathUtils.randFloatSpread(5),-17,17);
          target.group.position.y=THREE.MathUtils.clamp(this.game.jet.position.y+THREE.MathUtils.randFloat(2,7),2,14);
          target.group.position.z=Math.max(-125,target.group.position.z-18);
          target.ambushCooldown=0;
          const warning=document.querySelector('#warning'); if(warning) warning.textContent='NIGHTJAR // RADAR CONTACT LOST · WATCH YOUR FLANKS';
          if(this.lockedTarget?.target===target) this.lockedTarget=null;
        }
        const opacity=target.cloakTime>0 ? .13 : 1;
        target.group.children.forEach(child=>{ if(child.material){child.material.transparent=true; child.material.opacity=opacity; child.material.emissiveIntensity=target.cloakTime > 0 ? .12 : .9;} });
        target.ambushCooldown-=dt;
        if(target.cloakTime<=0 && target.ambushCooldown<=0 && target.group.position.z<-25){
          target.ambushCooldown=6.8;
          const warning=document.querySelector('#warning'); if(warning) warning.textContent='NIGHTJAR // AMBUSH FIRE · BREAK AND COUNTERATTACK';
          const player=this.game.jet.position.clone();
          for(const side of [-1,0,1]){
            const muzzle=target.group.localToWorld(new THREE.Vector3(side*1.2,-.1,3.4));
            const shot=new THREE.Mesh(new THREE.SphereGeometry(.23,8,6),new THREE.MeshBasicMaterial({color:craft.palette.accent}));
            shot.position.copy(muzzle);
            shot.userData.velocity=player.clone().add(new THREE.Vector3(side*3.5,0,0)).sub(muzzle).normalize().multiplyScalar(76);
            shot.userData.damage=8; this.game.scene.add(shot); this.addEnemyShot(shot);
          }
        }
      }
      if (target.leaderId === 'torvan-kreel' && target.hp > 0) {
        target.siegeCooldown -= dt;
        if (target.siegeCooldown <= 0 && target.group.position.z < -35) {
          target.siegeCooldown = 8.5;
          const player = this.game.jet.position.clone();
          const warning = document.querySelector('#warning');
          if (warning) warning.textContent = 'IRON TYRANT // SIEGE VOLLEY INBOUND · BREAK LATERALLY';
          for (const side of [-1,0,1]) {
            const muzzle = target.group.localToWorld(new THREE.Vector3(side*3.5,-1.2,-3.8));
            const shot = new THREE.Mesh(new THREE.SphereGeometry(.48,10,8),new THREE.MeshBasicMaterial({color:0xff764e}));
            shot.position.copy(muzzle);
            const aim = player.clone().add(new THREE.Vector3(side*4.2,0,0));
            shot.userData.velocity = aim.sub(muzzle).normalize().multiplyScalar(58);
            shot.userData.damage = 13; shot.userData.heavy = true; shot.userData.sourceLeaderId=target.leaderId;
            this.game.scene.add(shot); this.addEnemyShot(shot);
          }
        }
      }
      target.fire -= dt;
      if (target.fire <= 0 && target.group.position.z < -20 && !(target.leaderId === 'silas-veyr' && target.reaperPhase === 'recovery') && !this.game.pilotAbility?.modifiers.enemyFireSuppressed) {
        target.fire = THREE.MathUtils.randFloat(...(target.archetype?.fireRate || [1.8,3.4]));
        const shot = new THREE.Mesh(
          new THREE.SphereGeometry(target.archetype?.style === 'heavy' ? .32 : .22, 8, 6),
          new THREE.MeshBasicMaterial({ color: target.archetype?.color || 0xff694f })
        );
        shot.position.copy(target.group.position);
        shot.userData.velocity = this.game.jet.position.clone().sub(shot.position).normalize().multiplyScalar(target.archetype?.style === 'heavy' ? 62 : target.archetype?.style === 'ace' ? 88 : 75);
        shot.userData.damage = target.archetype?.style === 'heavy' ? 12 : target.archetype?.style === 'ace' ? 9 : 7;
        shot.userData.sourceLeaderId = target.leaderId || null;
        this.game.scene.add(shot);
        this.addEnemyShot(shot);
      }
      if (!target.decoy && target.hp > 0 && target.group.position.distanceTo(this.game.jet.position) < 2.5) {
        target.hp = 0;
        this.createExplosion(target.group.position.clone(), 0xff8a62, .7);
        this.game.scene.remove(target.group);
        this.game.damage(12);
      }
    }

    for (const shot of this.shots) {
      shot.position.z -= 360 * dt;
      if (shot.position.z < -260) {
        this.game.scene.remove(shot);
        shot.userData.dead = true;
        continue;
      }
      for (const target of this.targets) {
        if (target.hp > 0 && shot.position.distanceTo(target.group.position) < 2.3) {
          if (target.commandShielded) {
            this.createExplosion(shot.position.clone(),0xb9d5e8,.3);
            const warning=document.querySelector('#warning'); if(warning) warning.textContent='VESPER LINK // ESCORT SHIELD ABSORBED THE HIT';
            shot.userData.dead=true; this.game.scene.remove(shot); break;
          }
          if (target.leaderId === 'helena-frost' && target.guardTime > 0) {
            this.createExplosion(shot.position.clone(),0x9ce4f2,.28);
            const warning=document.querySelector('#warning'); if(warning) warning.textContent='FROST LANCE // SHOTS ABSORBED BY AEGIS SCREEN';
            shot.userData.dead=true; this.game.scene.remove(shot); break;
          }
          const reaperOpening = target.leaderId === 'silas-veyr' && target.reaperPhase === 'recovery' ? this.getReaperPhaseProfile('recovery').damageMultiplier : 1;
          target.hp -= (1 + this.game.weaponLevel) * (this.game.pilotAbility?.modifiers.weapon || 1) * (target.leaderId === 'cira-dorne' && target.redlineHeat > 0 ? 1.6 : 1) * reaperOpening;
          if (target.leaderId || target.namedAce) this.game.pilotTrial?.record('aceDamage');
          target.group.children[0].material.emissiveIntensity = 2.6;
          if (target.namedAce) { const warning = document.querySelector('#warning'); if (warning) warning.textContent = 'REAPER ACE // '+target.namedAce.name+' · ARMOUR '+Math.max(0,target.hp)+'/'+target.maxHp; }
          target.group.scale.setScalar(.94);
          shot.userData.dead = true;
          this.game.scene.remove(shot);
          if (target.hp <= 0) {
            if (!target.decoy) this.game.pilotTrial?.record('cannonKill');
            this.createExplosion(target.group.position.clone(), 0xff8a62, .85);
            this.game.scene.remove(target.group);
            if (target.decoy) this.addScore(10); else { this.addScore(target.namedAce ? 500 : 100); this.totalKills++; }
            if (target.leaderId || target.namedAce) {
              this.recordLeaderDefeat(target);
              const warning=document.querySelector('#warning');
              if(warning) warning.textContent=target.leaderId==='kael-draven' ? 'COMMAND SHIELD DOWN // DREAD SOVEREIGN DESTROYED' : target.leaderId==='torvan-kreel' ? 'SIEGE BATTERIES SILENCED // IRON TYRANT DESTROYED' : target.leaderId==='seren-valk' ? 'VEIL JAMMER DOWN // FALSE CONTACTS CLEARED' : target.leaderId==='vexa-rhyne' ? 'NIGHTJAR EXPOSED // VEXA RHYNE DEFEATED' : target.leaderId==='lucan-threx' ? 'FORMATION BROKEN // CROW VECTOR DEFEATED' : target.leaderId==='cira-dorne' ? 'REDLINE COLD // CIRA DORNE DEFEATED' : 'ACE DOWN // SILAS VEYR · REAPER';
            }
            if (!target.decoy) this.game.campaign.onDroneDestroyed();
            if (!target.decoy && this.game.campaign.index === 0) document.querySelector('#objective').textContent = 'HOSTILE DRONE DESTROYED // +100';
          }
          break;
        }
      }
      if (this.boss && !shot.userData.dead) {
        for (const point of this.boss.userData.weakpoints) {
          if (point.visible && shot.position.distanceTo(point.getWorldPosition(new THREE.Vector3())) < 2.4) {
            if (this.targets.some(target => target.leaderId === 'kael-draven' && target.hp > 0)) {
              const warning=document.querySelector('#warning');
              if(warning) warning.textContent='DREAD SOVEREIGN COMMAND SHIELD // ELIMINATE KAEL DRAVEN';
              shot.userData.dead=true; this.game.scene.remove(shot); break;
            }
            point.userData.hp -= (1 + this.game.weaponLevel) * (this.game.pilotAbility?.modifiers.weapon || 1);
            shot.userData.dead = true;
            this.game.scene.remove(shot);
            if (point.userData.hp <= 0) {
              point.visible = false;
              this.bossHp -= 3;
              document.querySelector('#objective').textContent = 'BOSS WEAKPOINT DESTROYED';
              if (this.bossHp <= 0) this.destroyBoss();
            }
            break;
          }
        }
      }
    }

    this.shots = this.shots.filter(s => !s.userData.dead);
    this.targets = this.targets.filter(t => {
      const escaped = t.hp > 0 && t.group.position.z >= 22;
      if (escaped && (t.namedAce || t.leaderId)) {
        this.game.campaign.failLeaderEscape(t);
      }
      const active = t.hp > 0 && !escaped;
      if (!active) this.game.scene.remove(t.group);
      return active;
    });


    for (const missile of this.missiles) {
      missile.age += dt;
      const lock = missile.lock;
      let targetPosition = null;
      if (lock.kind === 'drone' && lock.target.hp > 0 && this.targets.includes(lock.target)) targetPosition = lock.target.group.position.clone();
      if (lock.kind === 'core' && this.boss && lock.target.visible) targetPosition = lock.target.getWorldPosition(new THREE.Vector3());
      if (!targetPosition || missile.age > 7) { this.game.scene.remove(missile.mesh); missile.dead = true; continue; }
      missile.trailTimer = (missile.trailTimer || 0) - dt;
      if (missile.trailTimer <= 0) {
        missile.trailTimer = .035;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(.12,5,5),new THREE.MeshBasicMaterial({color:0xb8d9df,transparent:true,opacity:.5}));
        puff.position.copy(missile.mesh.position); puff.scale.setScalar(THREE.MathUtils.randFloat(.7,1.5));
        this.game.scene.add(puff); this.effects.push({group:puff,flare:true,age:0,duration:.42,smoke:true});
      }
      const direction = targetPosition.sub(missile.mesh.position).normalize();
      missile.mesh.position.addScaledVector(direction, 105 * dt);
      missile.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1), direction);
      if (missile.mesh.position.distanceTo(lock.kind === 'drone' ? lock.target.group.position : lock.target.getWorldPosition(new THREE.Vector3())) < 2.2) {
        if (lock.kind === 'drone' && lock.target.hp > 0) {
          if (lock.target.commandShielded) {
            const warning=document.querySelector('#warning'); if(warning) warning.textContent='VESPER LINK // MISSILE DEFLECTED · DESTROY ILYRA OR WAIT OUT THE PULSE';
            this.createExplosion(missile.mesh.position.clone(),0xb9d5e8,.9);
            this.game.scene.remove(missile.mesh); missile.dead=true; continue;
          }
          if (lock.target.leaderId === 'helena-frost' && lock.target.guardTime > 0) {
            const warning=document.querySelector('#warning'); if(warning) warning.textContent='FROST LANCE // GUIDED MISSILE DEFLECTED · WAIT FOR SCREEN TO DROP';
            this.createExplosion(missile.mesh.position.clone(),0x9ce4f2,.95);
            this.game.scene.remove(missile.mesh); missile.dead=true; continue;
          }
          lock.target.hp = 0; this.game.scene.remove(lock.target.group);
          if (lock.target.leaderId || lock.target.namedAce) this.recordLeaderDefeat(lock.target);
          this.createExplosion(lock.target.group.position.clone(),0xff8a62,1.25);
          if(lock.target.decoy){this.addScore(10);}else{this.addScore(100); this.totalKills++; this.game.campaign.onDroneDestroyed();}
        } else if (lock.kind === 'core' && this.boss && lock.target.visible) {
          if (this.targets.some(target => target.leaderId === 'kael-draven' && target.hp > 0)) {
            const warning=document.querySelector('#warning');
            if(warning) warning.textContent='MISSILE DEFLECTED // DREAD SOVEREIGN COMMAND SHIELD ACTIVE';
            this.createExplosion(missile.mesh.position.clone(),0xd4a84f,.8);
            this.game.scene.remove(missile.mesh); missile.dead=true; continue;
          }
          lock.target.userData.hp = 0; lock.target.visible = false; this.bossHp -= 3;
          this.createExplosion(targetPosition,0xff684e,.9);
          if (this.bossHp <= 0) this.destroyBoss();
        }
        this.createExplosion(missile.mesh.position.clone(),0xffb47b,.65);
        this.game.scene.remove(missile.mesh); missile.dead = true;
      }
    }
    this.missiles = this.missiles.filter(m => !m.dead);
    if (this.lockedTarget && this.lockedTarget.kind === 'drone' && (!this.targets.includes(this.lockedTarget.target) || this.lockedTarget.target.hp <= 0)) this.lockedTarget = null;
    if (this.lockedTarget && this.lockedTarget.kind === 'core' && (!this.boss || !this.lockedTarget.target.visible)) this.lockedTarget = null;

    for (const shot of this.enemyShots) {
      shot.position.addScaledVector(shot.userData.velocity, dt);
      const wingmanHit = this.wingmen.find(wingman => wingman.active && shot.position.distanceTo(wingman.group.position) < 1.8);
      if (wingmanHit) {
        this.damageWingman(wingmanHit, Math.max(1, Math.ceil((shot.userData.damage || 7) / 10)));
        shot.userData.dead = true;
      } else if (shot.position.distanceTo(this.game.jet.position) < 1.7) {
        this.game.damage(shot.userData.damage || 7);
        shot.userData.dead = true;
      } else if (shot.position.z > 24) {
        shot.userData.dead = true;
      }
      if (shot.userData.dead) this.game.scene.remove(shot);
    }
    this.enemyShots = this.enemyShots.filter(s => !s.userData.dead);

    this.updateMissionOneLeaderEncounters();
    if (this.game.campaign.index === 2 && !this.targets.some(target => target.leaderId === 'seren-valk' && target.hp > 0)) {
      if (!this.serenEncounterStarted) { this.serenEncounterStarted = true; this.spawnLeaderCraft('seren-valk'); }
    }
    if (this.game.campaign.index === 2 && this.serenEncounterStarted && !this.targets.some(target => target.leaderId === 'seren-valk' && target.hp > 0) && !this.vexaEncounterStarted) {
      this.vexaEncounterStarted = true;
      this.spawnLeaderCraft('vexa-rhyne');
    }
    if (this.game.campaign.index === 2 && this.vexaEncounterStarted && !this.targets.some(target => target.leaderId === 'vexa-rhyne' && target.hp > 0) && !this.frostEncounterStarted) {
      this.frostEncounterStarted = true;
      this.spawnLeaderCraft('helena-frost');
    }
    if (this.game.campaign.index === 1 && this.boss && this.torvanEncounterStarted && !this.targets.some(target => target.leaderId === 'torvan-kreel' && target.hp > 0) && !this.vesperEncounterStarted) {
      this.vesperEncounterStarted = true;
      this.spawnLeaderCraft('ilyra-kade');
    }
    if (this.game.campaign.index === 1 && this.vesperEncounterStarted && !this.targets.some(target => target.leaderId === 'ilyra-kade' && target.hp > 0) && !this.ciraEncounterStarted) {
      this.ciraEncounterStarted = true;
      this.spawnLeaderCraft('cira-dorne');
    }
    if (this.game.campaign.index === 1) {
      this.bossTimer += dt;
      if (!this.boss && this.bossTimer > 4) {
        this.spawnBoss();
        this.spawnLeaderCraft('kael-draven');
        this.spawnLeaderCraft('torvan-kreel');
        this.torvanEncounterStarted = true;
        this.spawnCampaignReinforcements(this.game.campaign.getMissionTwoReinforcements());
      }
    }
    if (this.boss) {
      this.boss.position.z += 15 * dt;
      this.boss.position.x = Math.sin(this.bossTimer * 0.72) * 7;
      this.boss.position.y = 8 + Math.sin(this.bossTimer * 1.1) * 1.2;
      this.boss.rotation.z = Math.sin(this.bossTimer * 0.72) * .055;
      this.boss.userData.fireCooldown -= dt;
      if (this.boss.userData.fireCooldown <= 0 && this.boss.position.z < -35) {
        this.boss.userData.fireCooldown = THREE.MathUtils.randFloat(2.4, 3.3);
        const playerPosition = this.game.jet.position.clone();
        for (const side of [-1, 1]) {
          const muzzle = this.boss.localToWorld(new THREE.Vector3(side * 7, -1.1, 2.5));
          const shot = new THREE.Mesh(
            new THREE.SphereGeometry(.34, 10, 8),
            new THREE.MeshBasicMaterial({color:0xff4d42})
          );
          shot.position.copy(muzzle);
          shot.userData.velocity = playerPosition.clone().sub(muzzle).normalize().multiplyScalar(88);
          shot.userData.damage = 10;
          shot.userData.heavy = true;
          this.game.scene.add(shot);
          this.addEnemyShot(shot);
        }
        document.querySelector('#warning').textContent = 'CARRIER BATTERIES // INCOMING HEAVY VOLLEY';
      }
      if (this.boss.position.z > 18) {
        this.game.damage(25);
        this.game.scene.remove(this.boss);
        this.boss = null;
        this.bossTimer = 0;
        document.querySelector('#objective').textContent = 'CARRIER BREACHED THE DEFENCE LINE // RE-ENGAGE';
      }
    }
  }

  spawnBoss() {
    const b = new THREE.Group();
    const hull = new THREE.MeshStandardMaterial({ color: 0x344653, metalness: 0.85, roughness: 0.32 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(17, 5, 27), hull);
    body.castShadow = true;
    b.add(body);
    for (const x of [-7, 7]) {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 2, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x273d4a, emissive: 0x164e62 })
      );
      pod.rotation.z = Math.PI / 2;
      pod.position.set(x, 0, 1);
      b.add(pod);
      const glow = new THREE.PointLight(0x54ddff, 4, 25);
      glow.position.set(x, 0, 2);
      b.add(glow);
    }

    const weakpoints = [];
    for (let i = 0; i < 5; i++) {
      const point = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.05, 1),
        new THREE.MeshStandardMaterial({
          color: 0xff684e, emissive: 0xff2d16, emissiveIntensity: 2.4,
          metalness: 0.35, roughness: 0.2
        })
      );
      point.position.set(-6 + i * 3, 0, -13.8);
      point.userData.hp = 3;
      b.add(point);
      weakpoints.push(point);
    }
    b.userData.weakpoints = weakpoints;
    b.userData.fireCooldown = 2.2;
    for (const x of [-7, 7]) {
      const turret = new THREE.Group();
      turret.position.set(x, -1.1, 2.5);
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(.75, .95, .65, 12), new THREE.MeshStandardMaterial({color:0x172b35,metalness:.85,roughness:.3}));
      turret.add(mount);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,2.2,10), new THREE.MeshStandardMaterial({color:0x526a73,metalness:.9,roughness:.25}));
      barrel.rotation.x = Math.PI / 2; barrel.position.z = 1.15; turret.add(barrel);
      const muzzle = new THREE.PointLight(0xff493d,1.8,8); muzzle.position.z = 2.3; turret.add(muzzle);
      b.add(turret);
    }
    b.position.set(0, 8, -220);
    this.game.scene.add(b);
    this.boss = b;
    this.bossHp = this.bossMaxHp = 15;
    document.querySelector('#objective').textContent = 'BOSS // DESTROY ALL FIVE CORE NODES';
    document.querySelector('#warning').textContent = 'HOSTILE CAPITAL AIRSHIP // TARGET ITS RED CORES';
  }

  destroyBoss() {
    if (!this.boss) return;
    this.createExplosion(this.boss.position.clone(), 0x6ce7dc, 3.2);
    this.game.scene.remove(this.boss);
    this.boss = null;
    this.bossTimer = 0;
    this.addScore(2000);
    this.game.campaign.onBossDestroyed();
    if (this.game.campaign.index !== 2) document.querySelector('#objective').textContent = 'CAPITAL AIRSHIP DESTROYED // +2000';
    document.querySelector('#warning').textContent = 'SECTOR THREAT REDUCED';
  }
}