import './style.css';
import { Game } from './core/Game.js';
import { AIRCRAFT, createJet } from './systems/aircraft.js';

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
document.querySelector('#launch').addEventListener('click', () => {
  brief.classList.add('hidden'); menu.classList.add('hidden'); hud.classList.remove('hidden'); game.start();
});
document.querySelector('#hangar').addEventListener('click', () => brief.classList.remove('hidden'));
document.querySelector('#close-brief').addEventListener('click', () => brief.classList.add('hidden'));
document.querySelector('#resume').addEventListener('click', () => { game.resume(); pause.classList.add('hidden'); });
window.addEventListener('game-pause', () => pause.classList.remove('hidden'));
window.addEventListener('game-resume', () => pause.classList.add('hidden'));
