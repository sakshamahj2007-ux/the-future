const STORAGE_KEY = 'aegis-relationships-v1';

const CREW = {
  'nyra-voss': { name: 'Nyra Voss', role: 'NOVA', trust: 0 },
  'razor-wing': { name: 'Razor Wing', role: 'RAZOR', trust: 0 },
  'elara-quinn': { name: 'Elara Quinn', role: 'INTELLIGENCE', trust: 0 },
  'darius-kane': { name: 'Darius Kane', role: 'COMMAND', trust: 0 }
};

export class RelationshipSystem {
  constructor() {
    this.state = this.load();
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        trust: { ...Object.fromEntries(Object.keys(CREW).map(id => [id, 0])), ...(saved.trust || {}) },
        flags: saved.flags || {},
        choices: saved.choices || []
      };
    } catch {
      return {
        trust: Object.fromEntries(Object.keys(CREW).map(id => [id, 0])),
        flags: {},
        choices: []
      };
    }
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state)); } catch { /* Storage may be unavailable. */ }
  }

  recordChoice(choiceId, characterId, trustDelta = 0, flag = null) {
    if (!CREW[characterId] || !choiceId) return false;
    if (this.state.choices.some(choice => choice.id === choiceId)) return false;
    this.state.choices.push({ id: choiceId, characterId, at: Date.now() });
    this.state.trust[characterId] = Math.max(-5, Math.min(10, (this.state.trust[characterId] || 0) + trustDelta));
    if (flag) this.state.flags[flag] = true;
    this.save();
    return true;
  }

  getTrust(characterId) {
    return this.state.trust[characterId] || 0;
  }

  getRelationshipStage(characterId) {
    const trust = this.getTrust(characterId);
    if (trust >= 7) return 'TRUSTED';
    if (trust >= 3) return 'RESPECTED';
    if (trust <= -2) return 'STRAINED';
    return 'UNTESTED';
  }

  hasFlag(flag) {
    return Boolean(this.state.flags[flag]);
  }

  hasChoice(choiceId) {
    return this.state.choices.some(choice => choice.id === choiceId);
  }

  getCharacter(characterId) {
    return CREW[characterId] ? { ...CREW[characterId], trust: this.getTrust(characterId), stage: this.getRelationshipStage(characterId) } : null;
  }
}
