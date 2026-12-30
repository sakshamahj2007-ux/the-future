import * as THREE from 'three';
import { AIRCRAFT, createJet } from '../systems/aircraft.js';
import { buildCanyon } from '../systems/environment.js';
import { Weather } from '../systems/weather.js';
import { Combat } from '../systems/combat.js';
import { FrontierSystems } from '../systems/frontier.js';
import { Campaign } from '../systems/campaign.js';
import { RadioDialogue } from '../systems/dialogue.js';
import { RelationshipSystem } from '../systems/relationships.js';
import { loadProgression, saveProgression } from '../systems/progression.js';
import { buildHeadquarters } from '../systems/headquarters.js';
import { PilotAbilityController } from '../systems/pilot_abilities.js';
import { PilotTrial } from '../systems/pilot_trial.js';
import { MissionTutorial } from '../systems/mission_tutorial.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x657d86);
    this.scene.fog = new THREE.FogExp2(0x71858a, 0.0028);
    this.camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 1600);
    this.camera.position.set(0, 5, 15);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.isTouchDevice = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.isTouchDevice ? 1.25 : innerWidth < 900 ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = !this.isTouchDevice;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = true;
    this.clock = new THREE.Clock();
    this.keys = {};
    this.running = false;
    this.paused = false;
    this.mobileControls?.classList.remove('active');
    this.deploymentIntroRemaining = 0;
    this.deploymentIntroDuration = 4.2;
    this.selectedAircraftId = localStorage.getItem('future-aircraft') || 'vanguard';
    this.aircraft = AIRCRAFT[this.selectedAircraftId] || AIRCRAFT.vanguard;
    this.progression = loadProgression();
    try {
      this.crewRelationships = JSON.parse(localStorage.getItem('future-crew-relationships-v1') || '{}');
    } catch {
      this.crewRelationships = {};
    }
    this.pilotProfile = null;
    this.pilotAbility = new PilotAbilityController(this);
    this.pilotTrial = new PilotTrial();
    this.missionTutorial = new MissionTutorial();
    const tutorialHud = document.createElement('div');
    tutorialHud.id = 'mission-tutorial-status';
    Object.assign(tutorialHud.style, { position:'absolute', left:'18px', top:'72px', zIndex:'8', width:'min(340px,46vw)', padding:'10px 12px', color:'#d8edf0', background:'rgba(4,17,27,.88)', border:'1px solid rgba(107,229,219,.42)', font:'600 10px/1.55 Rajdhani, sans-serif', letterSpacing:'.35px', pointerEvents:'none' });
    (document.querySelector('#hud') || document.body).append(tutorialHud);
    const trialHud = document.createElement('div');
    trialHud.id = 'pilot-trial-status';
    Object.assign(trialHud.style, { position:'absolute', left:'18px', bottom:'18px', zIndex:'8', width:'min(320px,42vw)', padding:'9px 11px', color:'#cce4e8', background:'rgba(4,17,27,.84)', border:'1px solid rgba(107,229,219,.32)', font:'600 10px/1.55 Rajdhani, sans-serif', letterSpacing:'.35px', pointerEvents:'none' });
    (document.querySelector('#hud') || document.body).append(trialHud);
    const abilityHud = document.createElement('div');
    abilityHud.id = 'pilot-ability-status';
    abilityHud.textContent = 'PILOT SYSTEM // UNASSIGNED';
    Object.assign(abilityHud.style, { position:'absolute', right:'18px', bottom:'18px', zIndex:'8', padding:'8px 11px', color:'#9cf8ed', background:'rgba(4,17,27,.82)', border:'1px solid rgba(107,229,219,.4)', font:'700 10px Rajdhani, sans-serif', letterSpacing:'1.1px', pointerEvents:'none' });
    (document.querySelector('#hud') || document.body).append(abilityHud);
    this.applyUpgrades();
    this.health = this.maxHealth;
    this.speed = 0;
    this.boost = 100;
    this.cameraMode = 0;
    this.hitShake = 0;
    this.scene.add(new THREE.HemisphereLight(0xc6d9df, 0x1b2425, 1.35));
    const canyonFill = new THREE.DirectionalLight(0x8bb7c0, 0.72);
    canyonFill.position.set(90, 42, -160);
    this.scene.add(canyonFill);
    const sun = new THREE.DirectionalLight(0xffd2a0, 2.65);
    sun.position.set(-80, 130, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -180;
    sun.shadow.camera.right = 180;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -110;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 520;
    sun.shadow.bias = -0.00012;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 3;
    this.scene.add(sun);
    this.jet = createJet(this.selectedAircraftId);
    this.scene.add(this.jet);
    this.world = buildCanyon(this.scene);
    this.weather = new Weather(this);
    this.combat = new Combat(this);
    this.frontier = new FrontierSystems(this);
    this.campaign = new Campaign(this);
    this.dialogue = new RadioDialogue();
    this.missionTutorial.onTaskComplete = (action, result) => {
      const callsign = this.pilotProfile?.callsign || 'PILOT';
      const prompts = {
        maneuver: 'Lateral manoeuvre verified. Keep changing your vector under fire.',
        boost: 'Afterburner response confirmed. Watch your remaining reserve.',
        ability: 'Pilot ability online. Use its effect when the threat window matters.',
        weapon: 'Cannon systems confirmed. Control your firing window.',
        lock: 'Target lock acquired. Confirm the threat before committing a missile.',
        'tutorial-complete': 'Flight basics complete. You are cleared to handle the hostile aces.'
      };
      this.dialogue.show(callsign + ' // FLIGHT TRAINING', prompts[action] || result.directive, action === 'tutorial-complete' ? 5200 : 3000);
    };
    this.relationships = new RelationshipSystem();
    this.headquarters = buildHeadquarters(this.scene);
    this.headquarters.group.visible = false;
    this.inHeadquarters = false;
    this.hqRoomActive = false;
    this.hqYaw = 0;
    this.hqPitch = -0.08;
    this.hqInteractLatch = false;
    this.bind();
    this.createMobileControls();
    this.resize();
    addEventListener('resize', () => this.resize());
    this.animate();
  }

  enterHeadquarters() {
    if (this.running) return;
    this.inHeadquarters = true;
    this.world.group.visible = false;
    this.jet.visible = false;
    this.hqRoomActive = false;
    this.headquarters.showExterior();
    this.headquarters.group.visible = true;
    this.camera.far = 1800;
    this.camera.position.set(105, 75, 165);
    this.camera.lookAt(0, 0, 0);
    this.camera.far = 1800;
    this.camera.updateProjectionMatrix();
  }

  enterHeadquartersRoom(roomId) {
    if (!this.inHeadquarters) return;
    this.headquarters.showRoom(roomId);
    this.hqLastConsoleKind=null;
    const action=document.querySelector('#hq-console-action'); if(action) action.classList.add('hidden');
    const panel=document.querySelector('#hq-interaction'); if(panel) panel.textContent='WASD MOVE · MOUSE LOOK · E INTERACT';
    this.hqRoomActive = true;
    this.hqYaw = 0;
    this.hqPitch = -0.08;
    this.camera.far = 300;
    this.camera.position.set(0, 1.7, 12);
    this.camera.lookAt(0, 1.4, 0);
    this.camera.updateProjectionMatrix();
  }

  viewHeadquartersExterior() {
    if (!this.inHeadquarters) return;
    this.hqRoomActive = false;
    this.hqLastConsoleKind=null;
    const action=document.querySelector('#hq-console-action'); if(action) action.classList.add('hidden');
    this.headquarters.showExterior();
    this.camera.far = 1800;
    this.camera.position.set(105, 75, 165);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
  }

  leaveHeadquarters() {
    this.inHeadquarters = false;
    this.hqRoomActive = false;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.headquarters.showExterior();
    this.headquarters.group.visible = false;
    this.world.group.visible = true;
    this.jet.visible = true;
    this.camera.far = 1600;
    this.camera.position.set(0, 5, 15);
    this.camera.lookAt(0, 2, -24);
    this.camera.updateProjectionMatrix();
  }

  updateHeadquarters(dt) {
    if (!this.hqRoomActive) return;
    const k=this.keys;
    const forward=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0);
    const strafe=(k.KeyD?1:0)-(k.KeyA?1:0);
    const speed=10*dt;
    const dx=Math.sin(this.hqYaw)*forward*speed+Math.cos(this.hqYaw)*strafe*speed;
    const dz=-Math.cos(this.hqYaw)*forward*speed+Math.sin(this.hqYaw)*strafe*speed;
    this.camera.position.x=THREE.MathUtils.clamp(this.camera.position.x+dx,-18.5,18.5);
    this.camera.position.z=THREE.MathUtils.clamp(this.camera.position.z+dz,-12.5,13.5);
    if(k.ArrowLeft) this.hqYaw+=dt*1.7;
    if(k.ArrowRight) this.hqYaw-=dt*1.7;
    const look=new THREE.Vector3(Math.sin(this.hqYaw),this.hqPitch,-Math.cos(this.hqYaw));
    this.camera.lookAt(this.camera.position.clone().add(look));
    if(k.KeyE&&!this.hqInteractLatch){
      this.hqInteractLatch=true;
      const person=this.headquarters.findNearbyCrew(this.camera.position,3.6);
      const station=person ? null : this.headquarters.findNearbyConsole(this.camera.position,4.5);
      const panel=document.querySelector('#hq-interaction');
      const consoleReports={
        command:'STRATEGIC COMMAND // Sector 07 remains contested. Regional command links are online; await mission authorisation from the bridge.',
        hangar:'FLEET SERVICE // Selected airframe: '+this.aircraft.name+'. Armour '+Math.round(this.health)+' / '+this.maxHealth+'. Hangar crew report all launch lanes ready.',
        engineering:'REACTOR DIAGNOSTICS // Main propulsion stable. ECLIPSE adaptive-core readings remain classified; engineering recommends continued monitoring.',
        intel:'INTELLIGENCE ARCHIVE // Dominion activity is rising near Frostline. An unidentified signal appears in several intercepted transmissions.',
        quarters:'PERSONAL CREW TERMINAL // Pilot records synced. Current aircraft: '+this.aircraft.name+'. Squadron status: active.'
      };
      const action=document.querySelector('#hq-console-action');
      this.hqLastConsoleKind=station?.userData.kind||null;
      if(person) {
        const key=person.userData.name;
        const record=this.crewRelationships[key]||{meetings:0,trust:0,flags:[],lastTalkAt:0};
        const now=Date.now();
        const meaningfulVisit=now-(record.lastTalkAt||0)>30000;
        if(meaningfulVisit){
          record.meetings+=1;
          record.trust=Math.min(5,record.trust+1);
          record.lastTalkAt=now;
          const relationshipIds = {
            'Commander Darius Kane':'darius-kane',
            'Elara Quinn':'elara-quinn',
            'Nyra Voss':'nyra-voss',
            'Razor Wing':'razor-wing'
          };
          const relationshipId = relationshipIds[key];
          if (relationshipId) this.relationships.recordChoice('hq-meeting-'+relationshipId+'-'+record.meetings, relationshipId, 1, 'met-'+relationshipId);
          if(!record.flags.includes('MET')) record.flags.push('MET');
          if(record.meetings>=2&&!record.flags.includes('RECOGNISED')) record.flags.push('RECOGNISED');
          if(record.meetings>=4&&!record.flags.includes('TRUSTED')) record.flags.push('TRUSTED');
          this.crewRelationships[key]=record;
          localStorage.setItem('future-crew-relationships-v1',JSON.stringify(this.crewRelationships));
        }
        const followUps={
          'Commander Darius Kane':'The bridge has your record. I expect you to protect the people behind every order.',
          'Elara Quinn':'I have added a restricted signal fragment to your intelligence file. We will compare it after your next sortie.',
          'Nyra Voss':'You do not have to prove you can fly alone. A wingmate is there for the moments you cannot see coming.',
          'Riven Cross':'Every pilot has a reason for staying in this fight. I hope you remember yours when the sky turns against us.',
          'Lyra Senn':'The signal is repeating in groups of three. I have marked the pattern, but I do not yet know who is transmitting.',
          'Dr Adrian Sol':'The ECLIPSE core reacted to the last flight telemetry. I need more data before I can explain why.'
        };
        const line=record.meetings===1?person.userData.dialogue:(followUps[key]||'Good to see you again. The deck is holding, and the crew knows you are making time to listen.');
        const relationshipIds = {
          'Commander Darius Kane':'darius-kane',
          'Elara Quinn':'elara-quinn',
          'Nyra Voss':'nyra-voss',
          'Razor Wing':'razor-wing'
        };
        const relationshipId = relationshipIds[key];
        const standing = relationshipId
          ? this.relationships.getRelationshipStage(relationshipId)+' CONTACT'
          : record.trust>=4?'TRUSTED CONTACT':record.trust>=2?'RECOGNISED':'NEW CONTACT';
        if(panel) panel.textContent=key+' // '+person.userData.role+' // '+person.userData.schedule+' — “'+line+'” // RELATIONSHIP: '+standing+' · VISITS '+record.meetings;
      } else if(panel) {
        panel.textContent=station ? station.userData.label+' — '+consoleReports[station.userData.kind] : 'NO INTERACTION IN RANGE // Move closer to a crew member or glowing terminal.';
      }
      if(action){ action.classList.toggle('hidden',!station); action.textContent=station ? ({command:'AUTHORISE SORTIE',hangar:'OPEN FLEET HANGAR',engineering:'OPEN UPGRADE BAY',intel:'OPEN CHARACTER DOSSIER',quarters:'OPEN PILOT RECORD'})[station.userData.kind] : 'OPEN SYSTEM'; }
    }
    if(!k.KeyE) this.hqInteractLatch=false;
  }

  setPilotProfile(profile) {
    if (!profile) return false;
    this.pilotProfile = profile;
    this.pilotAbility?.assign(profile);
    this.pilotTrial?.assign(profile);
    this.missionTutorial?.assign(profile);
    this.applyUpgrades();
    this.health = this.maxHealth;
    if (this.combat) {
      this.combat.missileAmmo = this.missileCapacity;
      this.combat.updateHUD?.();
    }
    return true;
  }

  applyUpgrades() {
    const levels = this.progression.upgrades;
    const pilot=this.pilotProfile?.stats || {health:1,speed:1,boost:1,weapon:0,missiles:0};
    this.maxHealth = Math.round(this.aircraft.maxHealth * (1 + levels.armour * 0.1) * pilot.health);
    this.cruiseSpeed = this.aircraft.cruiseSpeed * (1 + levels.engine * 0.05) * pilot.speed;
    this.boostSpeed = this.aircraft.boostSpeed * (1 + levels.engine * 0.05) * pilot.speed * pilot.boost;
    this.weaponLevel = levels.weapon + (pilot.weapon || 0);
    this.missileCapacity = 6; // Missile capacity belongs to the selected aircraft/loadout, never pilot skill.
    this.health = Math.min(this.health || this.maxHealth, this.maxHealth);
  }

  awardMission(key, credits) {
    this.progression.missions[key] = (this.progression.missions[key] || 0) + 1;
    this.progression.credits += credits;
    saveProgression(this.progression);
    dispatchEvent(new Event('progression-updated'));
    return true;
  }

  bind() {
    addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (this.running && this.deploymentIntroRemaining > 0 && (e.code === 'Enter' || e.code === 'Space')) { this.deploymentIntroRemaining = 0; if (e.code === 'Space') this.keys.Space = false; }
      if (e.code === 'KeyM' && this.running && !this.paused) { this.combat.toggleLock(); if (this.combat.lockedTarget) this.missionTutorial?.record('lock'); }
      if (e.code === 'KeyF' && this.running && !this.paused) this.combat.launchMissile();
      if (e.code === 'KeyG' && this.running && !this.paused) this.combat.deployFlares();
      if (e.code === 'KeyQ' && this.running && !this.paused) { if (this.pilotAbility.activate()) this.missionTutorial?.record('ability'); }
      if (e.code === 'KeyV' && this.running && !this.paused) this.combat.cycleWingmanTactic();
      if (e.code === 'Escape' && this.running) {
        this.paused = !this.paused;
        dispatchEvent(new Event(this.paused ? 'game-pause' : 'game-resume'));
      }
    });
    addEventListener('keyup', e => this.keys[e.code] = false);
    this.canvas.addEventListener('click', () => { if (this.inHeadquarters && this.hqRoomActive && document.pointerLockElement !== this.canvas) this.canvas.requestPointerLock?.(); });
    addEventListener('mousemove', e => { if (this.inHeadquarters && this.hqRoomActive && document.pointerLockElement === this.canvas) { this.hqYaw -= e.movementX * .0022; this.hqPitch = THREE.MathUtils.clamp(this.hqPitch - e.movementY * .0018, -0.48, 0.38); } });
  }

  createMobileControls() {
    const root = document.createElement('div');
    root.id = 'mobile-flight-controls';
    root.setAttribute('aria-label', 'Touch flight controls');
    const movement = document.createElement('div');
    movement.className = 'mobile-movement';
    const actions = document.createElement('div');
    actions.className = 'mobile-actions';
    const addButton = (parent, label, key, mode = 'hold') => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mobile-control';
      button.textContent = label;
      button.setAttribute('aria-label', label);
      button.addEventListener('contextmenu', event => event.preventDefault());
      if (mode === 'hold') {
        const down = event => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); this.keys[key] = true; button.classList.add('pressed'); };
        const up = event => { event.preventDefault(); this.keys[key] = false; button.classList.remove('pressed'); };
        button.addEventListener('pointerdown', down);
        button.addEventListener('pointerup', up);
        button.addEventListener('pointercancel', up);
        button.addEventListener('lostpointercapture', up);
      } else {
        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          if (key === 'Enter') { if (this.running && this.deploymentIntroRemaining > 0) this.deploymentIntroRemaining = 0; return; }
          if (key === 'Escape') { if (this.running) { this.paused = !this.paused; dispatchEvent(new Event(this.paused ? 'game-pause' : 'game-resume')); } return; }
          if (!this.running || this.paused || this.deploymentIntroRemaining > 0) return;
          if (key === 'KeyM') { this.combat.toggleLock(); if (this.combat.lockedTarget) this.missionTutorial?.record('lock'); }
          if (key === 'KeyF') this.combat.launchMissile();
          if (key === 'KeyG') this.combat.deployFlares();
          if (key === 'KeyQ' && this.pilotAbility.activate()) this.missionTutorial?.record('ability');
          if (key === 'KeyV') this.combat.cycleWingmanTactic();
        });
      }
      parent.append(button);
      return button;
    };
    addButton(movement, '◀', 'KeyA');
    addButton(movement, '▲', 'KeyW');
    addButton(movement, '▼', 'KeyS');
    addButton(movement, '▶', 'KeyD');
    addButton(actions, 'CANNON', 'Space');
    addButton(actions, 'BOOST', 'ShiftLeft');
    addButton(actions, 'MISSILE', 'KeyF', 'tap');
    addButton(actions, 'LOCK', 'KeyM', 'tap');
    addButton(actions, 'FLARE', 'KeyG', 'tap');
    addButton(actions, 'ABILITY', 'KeyQ', 'tap');
    addButton(actions, 'SQUAD', 'KeyV', 'tap');
    addButton(actions, 'SKIP', 'Enter', 'tap');
    addButton(actions, 'PAUSE', 'Escape', 'tap');
    root.append(movement, actions);
    document.body.append(root);
    this.mobileControls = root;
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  start() {
    this.running = true;
    this.paused = false;
    this.mobileControls?.classList.add('active');
    this.deploymentIntroRemaining = this.deploymentIntroDuration;
    this.camera.position.set(this.jet.position.x + 13, this.jet.position.y + 9, this.jet.position.z + 23);
    this.health = this.maxHealth;
    this.boost = 100;
    const health = document.querySelector('#health');
    const label = document.querySelector('#health-text');
    if (health) health.style.width = '100%';
    if (label) label.textContent = '100%';
    this.pilotAbility?.reset();
    this.pilotTrial?.reset();
    this.missionTutorial?.reset();
    this.campaign.start();
    this.clock.getDelta();
  }

  resetSortie() {
    this.running = false;
    this.paused = false;
    this.deploymentIntroRemaining = 0;
    this.health = this.maxHealth;
    this.boost = 100;
    this.speed = 0;
    this.jet.position.set(0, 2, 0);
    this.jet.rotation.set(0, 0, 0);
    this.world.group.position.z = 0;
    this.camera.position.set(0, 5, 15);
    this.cameraMode = 0;
    this.hitShake = 0;
    this.keys = {};
    this.combat.reset();
    this.frontier.reset();
    this.campaign.reset();
    this.pilotAbility?.reset();
    const bar = document.querySelector('#health');
    const label = document.querySelector('#health-text');
    if (bar) { bar.style.width = '100%'; bar.style.background = '#6be5db'; }
    if (label) label.textContent = '100%';
    const score = document.querySelector('#score');
    if (score) score.textContent = '000000';
  }

  resume() {
    this.paused = false;
  }

  damage(amount) {
    if (!this.running || this.paused || this.health <= 0) return;
    const incomingMultiplier = this.pilotAbility?.modifiers.damageTaken ?? 1;
    this.pilotTrial?.record('damage', amount * incomingMultiplier);
    this.health = Math.max(0, this.health - amount * incomingMultiplier);
    this.hitShake = Math.min(1, this.hitShake + .48);
    const bar = document.querySelector('#health');
    const label = document.querySelector('#health-text');
    const healthPercent = Math.round((this.health / this.maxHealth) * 100);
    if (bar) {
      bar.style.width = healthPercent + '%';
      bar.style.background = healthPercent < 30 ? '#ff684e' : '#6be5db';
    }
    if (label) label.textContent = healthPercent + '%';
    if (this.health <= 0) {
      this.campaign.finish(false, 'AIRFRAME LOST');
    }
  }

  update(dt) {
    if (!this.running || this.paused) return;
    if (this.deploymentIntroRemaining > 0) {
      this.deploymentIntroRemaining = Math.max(0, this.deploymentIntroRemaining - dt);
      const elapsed = this.deploymentIntroDuration - this.deploymentIntroRemaining;
      const t = THREE.MathUtils.clamp(elapsed / this.deploymentIntroDuration, 0, 1);
      const eased = t * t * (3 - 2 * t);
      const start = new THREE.Vector3(this.jet.position.x + 13, this.jet.position.y + 9, this.jet.position.z + 23);
      const finish = new THREE.Vector3(this.jet.position.x + 0.5, this.jet.position.y + 5.2, this.jet.position.z + 15.5);
      this.camera.position.copy(start.lerp(finish, eased));
      this.camera.lookAt(this.jet.position.x * 0.2, this.jet.position.y, this.jet.position.z - 16);
      this.world.group.position.z += 7 * dt;
      this.weather.update(dt);
      const warning = document.querySelector('#warning');
      if (warning) warning.textContent = 'AEGIS FLIGHT // DEPLOYMENT IN PROGRESS · ENTER / SPACE TO SKIP';
      if (this.deploymentIntroRemaining === 0) {
        this.camera.position.set(this.jet.position.x * 0.32, this.jet.position.y + 5, this.jet.position.z + 15);
        if (warning) warning.textContent = this.campaign.missions[this.campaign.index].title;
      }
      return;
    }
    const k = this.keys;
    const boosting = (k.ShiftLeft || k.ShiftRight) && this.boost > 0;
    this.pilotAbility?.update(dt);
    const ability = this.pilotAbility?.modifiers || {};
    if (boosting) { this.pilotTrial?.record('boost', dt); this.missionTutorial?.record('boost', dt); }
    const targetX = ((k.KeyD || k.ArrowRight) ? 1 : 0) - ((k.KeyA || k.ArrowLeft) ? 1 : 0);
    if (Math.abs(targetX) > .5) { this.pilotTrial?.record('maneuver', dt); this.missionTutorial?.record('maneuver', dt); }
    this.boost = THREE.MathUtils.clamp(this.boost + (boosting ? -this.aircraft.boostDrain * (ability.boostDrain || 1) : this.aircraft.boostRecharge) * dt, 0, 100);
    const targetY = ((k.KeyW || k.ArrowUp) ? 1 : 0) - ((k.KeyS || k.ArrowDown) ? 1 : 0);
    this.jet.position.x = THREE.MathUtils.damp(this.jet.position.x, targetX * 7, 2.7, dt);
    this.jet.position.y = THREE.MathUtils.damp(this.jet.position.y, 2 + targetY * 3, 2.7, dt);
    this.jet.rotation.z = THREE.MathUtils.damp(this.jet.rotation.z, -targetX * 0.48, 4, dt);
    this.jet.rotation.x = THREE.MathUtils.damp(this.jet.rotation.x, targetY * 0.16, 3, dt);
    this.speed = THREE.MathUtils.damp(this.speed, (boosting ? this.boostSpeed : this.cruiseSpeed) * (ability.speed || 1), 1.4, dt);
    if (this.jet.userData.flames) this.jet.userData.flames.forEach((flame, index) => { flame.visible = boosting; flame.scale.y = boosting ? 1.25 + Math.sin(this.clock.elapsedTime * 28 + index) * .18 : .6; });
    if (this.jet.userData.engineCores) this.jet.userData.engineCores.forEach((core, index) => {
      core.visible = boosting;
      core.scale.setScalar(boosting ? 1 + Math.sin(this.clock.elapsedTime * 32 + index) * .16 : 1);
    });
    if (this.jet.userData.glow) this.jet.userData.glow.intensity = boosting ? 5.5 : 2.4;
    this.world.group.position.z += this.speed * dt * 0.12;
    if (this.world.group.position.z > 80) this.world.group.position.z = 0;
    if (k.Space) { this.combat.fire(dt); this.missionTutorial?.record('weapon'); }
    this.combat.update(dt);
    const desired = new THREE.Vector3(this.jet.position.x * 0.32, this.jet.position.y + 5, this.jet.position.z + 15);
    if (k.KeyC && !this._c) {
      this.cameraMode = (this.cameraMode + 1) % 2;
      this._c = true;
    }
    if (!k.KeyC) this._c = false;
    if (this.cameraMode === 1) desired.set(this.jet.position.x * 0.15, this.jet.position.y + 1.3, this.jet.position.z + 2.4);
    this.camera.position.lerp(desired, 1 - Math.exp(-3 * dt));
    this.hitShake = Math.max(0, this.hitShake - dt * 2.8);
    if (this.hitShake > 0) {
      const shake = this.hitShake * this.hitShake;
      this.camera.position.x += Math.sin(this.clock.elapsedTime * 58) * shake * .28;
      this.camera.position.y += Math.cos(this.clock.elapsedTime * 47) * shake * .18;
    }
    this.camera.lookAt(this.jet.position.x * 0.25, this.jet.position.y, -24);
    this.weather.update(dt);
    this.frontier.update(dt);
    this.campaign.update(dt);
    document.querySelector('#speed').textContent = 'SPEED ' + String(Math.round(this.speed)).padStart(3, '0');
    document.querySelector('#altitude').textContent = String(Math.round(1200 + this.jet.position.y * 35));
    document.querySelector('#boost').textContent = boosting ? 'AFTERBURNER ACTIVE' : 'AFTERBURNER ' + Math.round(this.boost) + '%';
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.04);
    this.update(dt);
    this.world?.update?.(dt);
    if (this.inHeadquarters) { this.headquarters.update(dt); this.updateHeadquarters(dt); }
    this.renderer.render(this.scene, this.camera);
  }
}