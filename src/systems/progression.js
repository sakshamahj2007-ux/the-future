const STORAGE_KEY = 'future-progression-v1';
export const UPGRADE_DEFINITIONS = {
  engine: { name: 'ENGINE TUNING', costs: [250, 450, 700], description: '+5% cruise and boost speed per level' },
  armour: { name: 'REINFORCED ARMOUR', costs: [250, 450, 700], description: '+10% airframe integrity per level' },
  weapon: { name: 'WEAPON CALIBRATION', costs: [300, 500, 800], description: '+1 cannon damage per level' }
};
const fresh = () => ({ credits: 0, upgrades: { engine: 0, armour: 0, weapon: 0 }, missions: { drones: false, carrier: false, extraction: false } });
export function loadProgression() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return { ...fresh(), ...(saved || {}), upgrades: { ...fresh().upgrades, ...(saved?.upgrades || {}) }, missions: { ...fresh().missions, ...(saved?.missions || {}) } };
  } catch { return fresh(); }
}
export function saveProgression(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* Storage may be unavailable. */ }
}
export function nextUpgradeCost(data, key) {
  const level = data.upgrades[key] || 0;
  return UPGRADE_DEFINITIONS[key].costs[level] ?? null;
}
