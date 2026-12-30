const STORAGE_KEY = 'future-progression-v1';
export const UPGRADE_DEFINITIONS = {
  engine: { name: 'ENGINE TUNING', costs: [250, 450, 700], description: '+5% cruise and boost speed per level' },
  armour: { name: 'REINFORCED ARMOUR', costs: [250, 450, 700], description: '+10% airframe integrity per level' },
  weapon: { name: 'WEAPON CALIBRATION', costs: [300, 500, 800], description: '+1 cannon damage per level' }
};
const fresh = () => ({
  credits: 0,
  upgrades: { engine: 0, armour: 0, weapon: 0 },
  missions: { drones: false, carrier: false, extraction: false },
  career: { sorties: 0, victories: 0, defeats: 0, totalKills: 0, totalScore: 0, bestScore: 0, flightSeconds: 0, experience: 0, commendations: [], qualifiedPilots: [] }
});
export function loadProgression() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return { ...fresh(), ...(saved || {}), upgrades: { ...fresh().upgrades, ...(saved?.upgrades || {}) }, missions: { ...fresh().missions, ...(saved?.missions || {}) }, career: { ...fresh().career, ...(saved?.career || {}), commendations: [...(saved?.career?.commendations || [])], qualifiedPilots: [...(saved?.career?.qualifiedPilots || [])] } };
  } catch { return fresh(); }
}
export function saveProgression(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* Storage may be unavailable. */ }
}
export function nextUpgradeCost(data, key) {
  const level = data.upgrades[key] || 0;
  return UPGRADE_DEFINITIONS[key].costs[level] ?? null;
}

export function recordSortie(data, result) {
  const career = data.career || (data.career = fresh().career);
  const kills = Math.max(0, Number(result.kills) || 0);
  const score = Math.max(0, Number(result.score) || 0);
  const seconds = Math.max(0, Number(result.seconds) || 0);
  career.sorties++;
  career.victories += result.success ? 1 : 0;
  career.defeats += result.success ? 0 : 1;
  career.totalKills += kills;
  career.totalScore += score;
  career.bestScore = Math.max(career.bestScore, score);
  career.flightSeconds += seconds;
  career.experience += (result.success ? 250 : 60) + kills * 15 + Math.floor(score / 100);
  if (result.pilotTrial?.complete && result.pilotId) {
    career.qualifiedPilots = [...new Set([...(career.qualifiedPilots || []), result.pilotId])];
  }
  const awards = [
    ['FIRST SORTIE', career.sorties >= 1],
    ['PILOT QUALIFIED', Boolean(result.pilotTrial?.complete)],
    ['CARRIER BREAKER', result.success],
    ['ACE HUNTER', career.totalKills >= 10],
    ['VETERAN WING', career.sorties >= 10],
    ['FRONTIER LEGEND', career.experience >= 6000]
  ];
  career.commendations = [...new Set([...(career.commendations || []), ...awards.filter(([,earned])=>earned).map(([name])=>name)])];
  saveProgression(data);
  return career;
}
export function pilotRank(experience = 0) {
  const ranks = [
    { name:'CADET', threshold:0 },
    { name:'WINGMAN', threshold:250 },
    { name:'FLIGHT OFFICER', threshold:700 },
    { name:'SQUADRON LEADER', threshold:1500 },
    { name:'ACE PILOT', threshold:3000 },
    { name:'FRONTIER LEGEND', threshold:6000 }
  ];
  const index=[...ranks].reverse().findIndex(rank => experience >= rank.threshold);
  const current=ranks[Math.max(0,ranks.length-1-index)];
  const next=ranks[ranks.indexOf(current)+1] || null;
  return { ...current, nextName:next?.name || 'MAX RANK', nextThreshold:next?.threshold ?? current.threshold, progress:next ? Math.min(100,Math.round(((experience-current.threshold)/(next.threshold-current.threshold))*100)) : 100 };
}
