import './style.css';
import { Game } from './core/Game.js';
import { CHARACTERS, FACTIONS, PLAYABLE_PILOTS } from './systems/characters.js';
import { AIRCRAFT, createJet } from './systems/aircraft.js';
import { getPilotAbility } from './systems/pilot_abilities.js';
import { UPGRADE_DEFINITIONS, nextUpgradeCost, saveProgression, recordSortie, pilotRank } from './systems/progression.js';

const game = new Game(document.querySelector('#game'));
const menu = document.querySelector('#menu');
const hud = document.querySelector('#hud');
const pause = document.querySelector('#pause');
const brief = document.querySelector('#brief');
const pilotSelection = document.querySelector('#pilot-selection');
const pilotGrid = document.querySelector('#pilot-choice-grid');
const pilotDetail = document.querySelector('#pilot-choice-detail');
const confirmPilot = document.querySelector('#confirm-pilot');
const PILOT_LOCK_KEY = 'future-pilot-lock-v1';
let pendingPilotId = null;
const lockedPilotId = localStorage.getItem(PILOT_LOCK_KEY);
const lockedPilot = PLAYABLE_PILOTS.find(pilot => pilot.id === lockedPilotId) || null;

function pilotStatsText(pilot) {
  const s=pilot.stats;
  const parts=[`ARMOUR ${Math.round(s.health*100)}%`,`SPEED ${Math.round(s.speed*100)}%`,`BOOST ${Math.round(s.boost*100)}%`,`CANNON +${s.weapon}`];
  return parts.join(' · ') + ' · Q: ' + getPilotAbility(pilot).name;
}
function renderPilotChoices() {
  if(!pilotGrid) return;
  pilotGrid.replaceChildren();
  for(const pilot of PLAYABLE_PILOTS) {
    const card=document.createElement('button');
    card.type='button'; card.className='pilot-choice'; card.dataset.pilot=pilot.id;
    const top=document.createElement('span'); top.className='pilot-choice-top'; top.textContent=pilot.role;
    const name=document.createElement('b'); name.textContent=pilot.name;
    const callsign=document.createElement('strong'); callsign.textContent='// '+pilot.callsign;
    const craft=document.createElement('small'); craft.textContent=pilot.craft;
    const stats=document.createElement('small'); stats.className='pilot-choice-stats'; stats.textContent=pilotStatsText(pilot);
    card.append(top,name,callsign,craft,stats);
    card.addEventListener('click',()=> {
      if(lockedPilot) return;
      pendingPilotId=pilot.id;
      pilotGrid.querySelectorAll('.pilot-choice').forEach(item=>item.classList.toggle('selected',item===card));
      pilotDetail.textContent=pilot.name+' // '+pilot.callsign+' — '+pilot.strengths+'. TRADE-OFF: '+pilot.weakness+'. ABILITY: '+getPilotAbility(pilot).briefing+' “'+pilot.quote+'”';
      confirmPilot.disabled=false;
    });
    pilotGrid.append(card);
  }
}
function applyPilot(pilot) {
  if(!pilot) return;
  game.setPilotProfile(pilot);
  const current=document.querySelector('#pilot-current');
  if(current) current.textContent='ASSIGNED PILOT // '+pilot.name.toUpperCase()+' · '+pilot.callsign+' · LOCKED TO THIS SAVE';
  const careerHeading=document.querySelector('.pilot-career-panel .eyebrow');
  if(careerHeading) careerHeading.textContent=pilot.callsign+' // SERVICE RECORD';
}
renderPilotChoices();
if(lockedPilot) {
  applyPilot(lockedPilot);
  pilotSelection.classList.add('hidden');
} else {
  menu.classList.add('hidden');
  pilotSelection.classList.remove('hidden');
}
confirmPilot.addEventListener('click',()=>{
  const pilot=PLAYABLE_PILOTS.find(item=>item.id===pendingPilotId);
  if(!pilot||lockedPilot) return;
  localStorage.setItem(PILOT_LOCK_KEY,pilot.id);
  applyPilot(pilot);
  pilotSelection.classList.add('hidden');
  menu.classList.remove('hidden');
});

function selectAircraft(id) {
  const aircraft = AIRCRAFT[id];
  if (!aircraft || game.running) return;
  game.selectedAircraftId = id;
  game.aircraft = aircraft;
  game.applyUpgrades();
  localStorage.setItem('future-aircraft', id);
  game.scene.remove(game.jet);
  game.jet = createJet(id);
  game.scene.add(game.jet);
  document.querySelectorAll('.aircraft-card').forEach(card => card.classList.toggle('selected', card.dataset.aircraft === id));
  const status = document.querySelector('#aircraft-status');
  if (status) status.textContent = 'SELECTED // ' + aircraft.name;
}
document.querySelectorAll('.aircraft-card').forEach(card => card.addEventListener('click', () => selectAircraft(card.dataset.aircraft)));
selectAircraft(game.selectedAircraftId);

function renderCharacterDossier() {
  const root = document.querySelector('#character-dossier');
  if (!root) return;
  const groups = [
    { title:'AEGIS FLIGHT PERSONNEL', faction:FACTIONS.AEGIS, ids:['riven-cross','nyra-voss','kade-mercer','darius-kane','elara-quinn','adrian-sol'] },
    { title:'KNOWN DOMINION ACES', faction:FACTIONS.DOMINION, ids:['kael-draven','silas-veyr','seren-valk','vexa-rhyne','helena-frost'] }
  ];
  root.replaceChildren();
  for (const group of groups) {
    const section = document.createElement('section');
    section.className = 'dossier-group';
    const heading = document.createElement('h3');
    heading.textContent = group.title;
    section.append(heading);
    const grid = document.createElement('div');
    grid.className = 'dossier-grid';
    for (const id of group.ids) {
      const person = CHARACTERS.find(entry => entry.id === id);
      if (!person) continue;
      const card = document.createElement('article');
      card.className = 'dossier-card';
      const name = document.createElement('b');
      name.textContent = person.name;
      const callsign = document.createElement('span');
      callsign.textContent = person.callsign;
      const role = document.createElement('small');
      role.textContent = person.role;
      card.append(name, callsign, role);
      grid.append(card);
    }
    section.append(grid);
    root.append(section);
  }
}

function renderProgression() {
  const balance = document.querySelector('#credit-balance');
  if (balance) balance.textContent = String(game.progression.credits).padStart(4, '0');
  document.querySelectorAll('[data-upgrade]').forEach(button => {
    const key = button.dataset.upgrade;
    const level = game.progression.upgrades[key] || 0;
    const cost = nextUpgradeCost(game.progression, key);
    const levelNode = document.querySelector('#' + key + '-level');
    if (levelNode) levelNode.textContent = 'LEVEL ' + level + ' / 3';
    button.disabled = cost === null || game.progression.credits < cost;
    button.textContent = cost === null ? 'MAX LEVEL' : 'UPGRADE // ' + cost + ' CR';
  });
}

document.querySelectorAll('[data-upgrade]').forEach(button => button.addEventListener('click', () => {
  const key = button.dataset.upgrade;
  const cost = nextUpgradeCost(game.progression, key);
  if (cost === null || game.progression.credits < cost) return;
  game.progression.credits -= cost;
  game.progression.upgrades[key]++;
  saveProgression(game.progression);
  game.applyUpgrades();
  renderProgression();
}));
window.addEventListener('progression-updated', renderProgression);
renderProgression();
function renderPilotCareer() {
  const node=document.querySelector('#pilot-career');
  if(!node) return;
  const career=game.progression.career;
  const rank=pilotRank(career.experience);
  const hours=Math.floor(career.flightSeconds/3600);
  const minutes=Math.floor((career.flightSeconds%3600)/60);
  const awards=(career.commendations||[]);
  node.innerHTML=`<div class="career-rank"><span>PILOT RANK</span><b>${rank.name}</b><small>${career.experience.toLocaleString()} XP · NEXT ${rank.nextName}</small><div class="career-xp"><i style="width:${rank.progress}%"></i></div></div>
    <div class="career-stat"><span>SORTIES</span><b>${career.sorties}</b></div>
    <div class="career-stat"><span>VICTORIES</span><b>${career.victories}</b></div>
    <div class="career-stat"><span>HOSTILES</span><b>${career.totalKills}</b></div>
    <div class="career-stat"><span>BEST SCORE</span><b>${String(career.bestScore).padStart(6,'0')}</b></div>
    <div class="career-stat"><span>QUALIFIED PILOTS</span><b>${(career.qualifiedPilots||[]).length}/6</b></div>
    <div class="career-stat"><span>AIR TIME</span><b>${hours}H ${minutes}M</b></div>
    <div class="career-awards"><span>COMMENDATIONS</span><div>${awards.length ? awards.map(award=>`<b>${award}</b>`).join('') : '<small>NO COMMENDATIONS EARNED</small>'}</div></div>`;
}
renderPilotCareer();
const hqScreen = document.querySelector('#headquarters');
document.querySelector('#open-hq').addEventListener('click', () => {
  menu.classList.add('hidden');
  brief.classList.add('hidden');
  hqScreen.classList.remove('hidden');
  game.enterHeadquarters();
});
document.querySelector('#hq-return').addEventListener('click', () => {
  hqScreen.classList.add('hidden');
  game.leaveHeadquarters();
  menu.classList.remove('hidden');
});
const hqDeckNames = {
  bridge: 'COMMAND BRIDGE // Fleet command, navigation and strategic control.',
  hangar: 'MAIN FLEET HANGAR // Three launch lanes and maintenance gantries.',
  engineering: 'ENGINEERING CORE // Reactor housings, power conduits and propulsion systems.',
  quarters: 'PILOT QUARTERS // Crew bunks, rest spaces and squadron living deck.',
  operations: 'OPERATIONS / INTELLIGENCE // Tactical displays and mission analysis stations.'
};
document.querySelectorAll('[data-hq-room]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-hq-room]').forEach(item => item.classList.toggle('selected', item === button));
  document.querySelector('#hq-deck-detail').textContent = hqDeckNames[button.dataset.hqRoom];
  game.enterHeadquartersRoom(button.dataset.hqRoom);
}));
document.querySelector('#hq-exterior').addEventListener('click', () => {
  game.viewHeadquartersExterior();
  document.querySelector('#hq-deck-detail').textContent = 'EXTERIOR // AEGIS-PRIME flight deck overview.';
  document.querySelectorAll('[data-hq-room]').forEach(item => item.classList.toggle('selected', item.dataset.hqRoom === 'bridge'));
});
document.querySelector('#hq-console-action').addEventListener('click', () => {
  const kind=game.hqLastConsoleKind;
  if(!kind) return;
  if(kind==='command'){
    hqScreen.classList.add('hidden'); game.leaveHeadquarters();
    brief.classList.add('hidden'); menu.classList.add('hidden'); hud.classList.remove('hidden'); game.start();
    return;
  }
  hqScreen.classList.add('hidden'); game.leaveHeadquarters(); brief.classList.remove('hidden');
  const target=kind==='hangar' ? document.querySelector('.aircraft-grid') : kind==='engineering' ? document.querySelector('.upgrade-bay') : kind==='intel' ? document.querySelector('#character-dossier') : document.querySelector('.briefing-heading');
  target?.scrollIntoView({block:'start',behavior:'smooth'});
});
document.querySelector('#hq-hangar').addEventListener('click', () => {
  hqScreen.classList.add('hidden');
  game.leaveHeadquarters();
  brief.classList.remove('hidden');
});
const regionDetails = {
  ashen: 'ASHEN CANYON // The frontline training and fighter operations hub.',
  frostline: 'FROSTLINE // A hardened arctic complex specialising in stealth sorties and cold-weather systems.',
  solaris: 'SOLARIS REACH // A desert aviation complex supporting heavy aircraft, weapons trials and long-range strike missions.',
  tempest: 'TEMPEST OCEAN // A floating naval-air base coordinating maritime patrols and carrier operations.',
  orbital: 'ORBITAL FRONTIER // A high-altitude station for advanced technology, orbital defence and late-campaign operations.'
};
document.querySelectorAll('.hq-region').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.hq-region').forEach(item => item.classList.toggle('selected', item === button));
  document.querySelector('#hq-region-detail').textContent = regionDetails[button.dataset.region];
}));
const missionBriefing = document.querySelector('#mission-briefing');
const briefingPilot = document.querySelector('#mission-briefing-pilot');
document.querySelector('#launch').addEventListener('click', () => {
  brief.classList.add('hidden');
  const pilot = game.pilotProfile;
  if (briefingPilot) briefingPilot.textContent = pilot
    ? 'PILOT ASSIGNMENT // ' + pilot.name.toUpperCase() + ' · ' + pilot.callsign + ' · ' + pilot.craft.toUpperCase()
    : 'PILOT ASSIGNMENT // FLIGHT PROFILE UNCONFIRMED';
  missionBriefing?.classList.remove('hidden');
});
document.querySelector('#cancel-mission-briefing')?.addEventListener('click', () => {
  missionBriefing?.classList.add('hidden');
});
document.querySelector('#confirm-mission-launch')?.addEventListener('click', () => {
  missionBriefing?.classList.add('hidden');
  menu.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start();
});
document.querySelector('#hangar').addEventListener('click', () => brief.classList.remove('hidden'));
document.querySelector('#close-brief').addEventListener('click', () => brief.classList.add('hidden'));
document.querySelector('#resume').addEventListener('click', () => { game.resume(); pause.classList.add('hidden'); });
window.addEventListener('game-pause', () => pause.classList.remove('hidden'));
window.addEventListener('game-resume', () => pause.classList.add('hidden'));

const results = document.querySelector('#results');
const resultTitle = document.querySelector('#result-title');
const resultDetails = document.querySelector('#result-details');
window.addEventListener('sortie-ended', event => {
  const r = event.detail;
  recordSortie(game.progression,r);
  renderPilotCareer();
  resultTitle.textContent = r.success ? 'FRONTIER SECURED' : 'SORTIE FAILED';
  const reportRows = [
    ['MISSION', r.mission || 'UNKNOWN OPERATION'],
    ['OUTCOME', r.reason],
    ['AIRFRAME', r.aircraft],
    ['HOSTILES DESTROYED', r.kills],
    ['FINAL SCORE', String(r.score).padStart(6, '0')],
    ['FLIGHT TIME', Math.floor(r.seconds / 60) + ':' + String(r.seconds % 60).padStart(2, '0')],
    ['FLIGHT TUTORIAL', r.missionTutorial?.complete ? 'COMPLETE' : 'INCOMPLETE'],
    ['PILOT QUALIFICATION', (r.pilotTrial?.complete ? 'QUALIFIED // ' : 'INCOMPLETE // ') + (r.pilotTrial?.title || 'NO TRIAL')],
    ['ENEMY LEADERS DEFEATED', (r.defeatedLeaders || []).join(', ') || 'NONE'],
    ['ENEMY LEADERS ESCAPED', (r.escapedLeaders || []).join(', ') || 'NONE'],
    ['MISSION CONSEQUENCES', Object.entries(r.missionOutcomes || {}).map(([id, outcome]) => id + ': ' + outcome).join(' · ') || 'NO RECORDED OUTCOME'],
    ...(r.pilotQualified ? [['QUALIFICATION REWARD', '+200 CREDITS // PILOT RECORD UPDATED']] : [])
  ];
  resultDetails.replaceChildren();
  for (const [label, value] of reportRows) {
    const row = document.createElement('div');
    const heading = document.createElement('span');
    const detail = document.createElement('b');
    heading.textContent = label;
    detail.textContent = String(value ?? '—');
    row.append(heading, detail);
    resultDetails.append(row);
  }
  pause.classList.add('hidden');
  results.classList.remove('hidden');
});
document.querySelector('#replay').addEventListener('click', () => {
  results.classList.add('hidden');
  pause.classList.add('hidden');
  game.resetSortie();
  hud.classList.remove('hidden');
  game.start();
});
document.querySelector('#return-menu').addEventListener('click', () => {
  results.classList.add('hidden');
  pause.classList.add('hidden');
  hud.classList.add('hidden');
  menu.classList.remove('hidden');
  game.resetSortie();
});
