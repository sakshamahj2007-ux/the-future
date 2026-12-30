const ABILITIES = {
  'riven-cross': { name:'ACE SYNCHRONY', duration:5, cooldown:24, modifiers:{weapon:1.3,damageTaken:.72}, briefing:'Balanced combat focus: stronger cannon fire and reduced incoming damage.' },
  'nyra-voss': { name:'VECTOR SURGE', duration:4, cooldown:22, modifiers:{speed:1.48,damageTaken:.72,boostDrain:.55}, briefing:'High-speed burst with a brief defensive envelope.' },
  'kade-mercer': { name:'RAZOR OVERDRIVE', duration:4.5, cooldown:25, modifiers:{weapon:1.75,fireRate:.62,damageTaken:1.12}, briefing:'Extreme cannon output; incoming damage is slightly increased.' },
  'talia-wren': { name:'GHOST VECTOR', duration:4.5, cooldown:23, modifiers:{speed:1.22,damageTaken:.35,weapon:1.12}, briefing:'Evasive phase: sharply reduces incoming damage while preserving precision.' },
  'cassian-holt': { name:'BASTION PROTOCOL', duration:5.5, cooldown:28, modifiers:{damageTaken:.28,speed:.82}, briefing:'Heavy defensive stance; incoming damage is greatly reduced.' },
  'lyra-senn': { name:'BLACKOUT PULSE', duration:3.5, cooldown:26, modifiers:{weapon:1.12,damageTaken:.65,enemyFireSuppressed:true}, briefing:'Electronic warfare pulse suppresses hostile fire and clears nearby shots.' }
};

export class PilotAbilityController {
  constructor(game) {
    this.game = game;
    this.pilotId = null;
    this.active = 0;
    this.cooldown = 0;
    this.ability = null;
  }

  assign(profile) {
    this.pilotId = profile?.id || null;
    this.ability = ABILITIES[this.pilotId] || ABILITIES['riven-cross'];
    this.active = 0;
    this.cooldown = 0;
    this.render();
  }

  activate() {
    if (!this.ability || this.cooldown > 0 || this.active > 0 || !this.game.running || this.game.paused) return false;
    this.active = this.ability.duration;
    this.cooldown = this.ability.cooldown;
    if (this.ability.modifiers.enemyFireSuppressed) {
      const disrupted = this.game.combat?.clearEnemyShots(26) || 0;
      this.game.pilotTrial?.record('empShots', disrupted);
    }
    this.game.pilotTrial?.record('ability');
    const warning = document.querySelector('#warning');
    if (warning) warning.textContent = this.ability.name + ' // ACTIVE';
    this.render();
    return true;
  }

  update(dt) {
    this.active = Math.max(0, this.active - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.render();
  }

  get modifiers() {
    return this.active > 0 ? this.ability?.modifiers || {} : {};
  }

  render() {
    const node = document.querySelector('#pilot-ability-status');
    if (!node) return;
    if (!this.ability) { node.textContent = 'PILOT SYSTEM // UNASSIGNED'; return; }
    node.textContent = this.ability.name + ' // ' + (this.active > 0
      ? 'ACTIVE ' + this.active.toFixed(1) + 's'
      : this.cooldown > 0 ? 'RECHARGE ' + this.cooldown.toFixed(1) + 's' : 'READY · Q');
  }

  reset() {
    this.active = 0;
    this.cooldown = 0;
    this.render();
  }
}

export function getPilotAbility(profileOrId) {
  const id = typeof profileOrId === 'string' ? profileOrId : profileOrId?.id;
  return ABILITIES[id] || ABILITIES['riven-cross'];
}
