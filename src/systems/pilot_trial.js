const TRIALS = {
  'riven-cross': { title:'ROOK // ADAPTIVE ACE TRIAL', tasks:[['maneuver',3,'Sustain evasive flight for 3 seconds'],['boost',3,'Manage afterburner for 3 seconds'],['ability',1,'Activate ACE SYNCHRONY']] },
  'nyra-voss': { title:'NOVA // VECTOR DUELLIST TRIAL', tasks:[['boost',8,'Accumulate 8 seconds of afterburner'],['maneuver',5,'Hold evasive flight for 5 seconds'],['ability',1,'Activate VECTOR SURGE']] },
  'kade-mercer': { title:'RAZOR // STRIKE ACE TRIAL', tasks:[['cannonKill',4,'Destroy 4 hostiles with cannon fire'],['aceDamage',5,'Land 5 cannon hits on an enemy ace'],['ability',1,'Activate RAZOR OVERDRIVE']] },
  'talia-wren': { title:'KESTREL // RECON INTERCEPT TRIAL', tasks:[['lock',2,'Acquire 2 valid target locks'],['missile',2,'Launch 2 guided missiles'],['ability',1,'Activate GHOST VECTOR']] },
  'cassian-holt': { title:'ANVIL // BASTION TRIAL', tasks:[['damage',18,'Absorb 18 points of damage and remain airborne'],['cannonKill',3,'Destroy 3 hostiles with cannon fire'],['ability',1,'Activate BASTION PROTOCOL']] },
  'lyra-senn': { title:'STATIC // ELECTRONIC WARFARE TRIAL', tasks:[['empShots',2,'Disrupt 2 incoming shots with BLACKOUT PULSE'],['cannonKill',3,'Destroy 3 hostiles with cannon fire'],['ability',1,'Activate BLACKOUT PULSE']] }
};

export class PilotTrial {
  constructor() {
    this.profile = null;
    this.progress = {};
    this.completed = false;
  }

  assign(profile) {
    this.profile = profile || null;
    this.progress = {};
    this.completed = false;
    for (const [action] of TRIALS[this.profile?.id]?.tasks || []) this.progress[action] = 0;
    this.render();
  }

  record(action, amount = 1) {
    if (!this.profile || this.completed) return;
    const trial = TRIALS[this.profile.id];
    if (!trial) return;
    const task = trial.tasks.find(([key]) => key === action);
    if (!task) return;
    this.progress[action] = Math.min(task[1], (this.progress[action] || 0) + amount);
    this.completed = trial.tasks.every(([key, target]) => (this.progress[key] || 0) >= target);
    this.render();
  }

  reset() {
    for (const key of Object.keys(this.progress)) this.progress[key] = 0;
    this.completed = false;
    this.render();
  }

  getResult() {
    const trial = TRIALS[this.profile?.id];
    if (!trial) return { title:'NO PILOT TRIAL ASSIGNED', complete:false, tasks:[] };
    return {
      title:trial.title,
      complete:this.completed,
      tasks:trial.tasks.map(([action,target,label])=>({label,progress:Math.min(target,this.progress[action]||0),target,complete:(this.progress[action]||0)>=target}))
    };
  }

  render() {
    const node = document.querySelector('#pilot-trial-status');
    if (!node) return;
    const result = this.getResult();
    node.replaceChildren();
    const heading = document.createElement('b');
    heading.textContent = result.title + (result.complete ? ' // QUALIFIED' : ' // IN PROGRESS');
    node.append(heading);
    for (const task of result.tasks) {
      const line = document.createElement('div');
      line.textContent = (task.complete ? '✓ ' : '· ') + task.label + ' (' + Math.floor(task.progress) + '/' + task.target + ')';
      node.append(line);
    }
  }
}

export function getPilotTrial(profileOrId) {
  const id = typeof profileOrId === 'string' ? profileOrId : profileOrId?.id;
  const trial = TRIALS[id];
  return trial ? { title:trial.title, tasks:trial.tasks.map(([action,target,label])=>({action,target,label})) } : null;
}
