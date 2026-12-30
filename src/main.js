import './style.css';
import { Game } from './core/Game.js';
import { AIRCRAFT, createJet } from './systems/aircraft.js';
import { UPGRADE_DEFINITIONS, nextUpgradeCost, saveProgression } from './systems/progression.js';

const game = new Game(document.querySelector('#game'));
const menu = document.querySelector('#menu');
const hud = document.querySelector('#hud');
const pause = document.querySelector('#pause');
const brief = document.querySelector('#brief');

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
document.querySelector('#launch').addEventListener('click', () => {
  brief.classList.add('hidden'); menu.classList.add('hidden'); hud.classList.remove('hidden'); game.start();
});
document.querySelector('#hangar').addEventListener('click', () => brief.classList.remove('hidden'));
document.querySelector('#close-brief').addEventListener('click', () => brief.classList.add('hidden'));
document.querySelector('#resume').addEventListener('click', () => { game.resume(); pause.classList.add('hidden'); });
window.addEventListener('game-pause', () => pause.classList.remove('hidden'));
window.addEventListener('game-resume', () => pause.classList.add('hidden'));
