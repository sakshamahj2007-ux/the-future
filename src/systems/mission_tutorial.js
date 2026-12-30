const PILOT_DIRECTIVES = {
  'riven-cross':'Adapt under pressure: manoeuvre, boost, then synchronise your systems.',
  'nyra-voss':'Turn speed into survival: sustain a lateral break and use Vector Surge.',
  'kade-mercer':'Create a firing window: manoeuvre, boost into range, then overdrive.',
  'talia-wren':'Build a clean attack picture: manoeuvre, acquire a lock and use Ghost Vector.',
  'cassian-holt':'Hold the line: demonstrate controlled movement and activate Bastion Protocol.',
  'lyra-senn':'Disrupt their rhythm: manoeuvre, acquire a lock and trigger Blackout Pulse.'
};

export class MissionTutorial {
  constructor() {
    this.profile = null;
    this.progress = { maneuver:0, boost:0, ability:0, weapon:0, lock:0 };
    this.complete = false;
    this.onTaskComplete = null;
  }

  assign(profile) {
    this.profile = profile || null;
    this.reset();
  }

  reset() {
    this.progress = { maneuver:0, boost:0, ability:0, weapon:0, lock:0 };
    this.complete = false;
    this.render();
  }

  record(action, amount = 1) {
    if (!this.profile || this.complete || !(action in this.progress)) return;
    const targets = { maneuver:2, boost:2, ability:1, weapon:1, lock:1 };
    const wasComplete = this.progress[action] >= targets[action];
    this.progress[action] = Math.min(targets[action], this.progress[action] + amount);
    const taskComplete = !wasComplete && this.progress[action] >= targets[action];
    this.complete = Object.keys(targets).every(key => this.progress[key] >= targets[key]);
    if (taskComplete) this.onTaskComplete?.(action, this.getResult());
    if (this.complete && taskComplete) this.onTaskComplete?.('tutorial-complete', this.getResult());
    this.render();
  }

  getResult() {
    const tasks = [
      { action:'maneuver', label:'Execute a lateral manoeuvre', target:2, unit:'s' },
      { action:'boost', label:'Use afterburner', target:2, unit:'s' },
      { action:'ability', label:'Activate your pilot ability', target:1, unit:'' },
      { action:'weapon', label:'Fire your cannon', target:1, unit:'' },
      { action:'lock', label:'Acquire a hostile target lock', target:1, unit:'' }
    ];
    return {
      title:'FLIGHT QUALIFICATION // '+(this.profile?.callsign || 'UNASSIGNED'),
      directive:PILOT_DIRECTIVES[this.profile?.id] || 'Learn your aircraft systems and prepare for the hostile intercept.',
      complete:this.complete,
      tasks:tasks.map(task=>({...task,progress:this.progress[task.action],complete:this.progress[task.action]>=task.target}))
    };
  }

  render() {
    if (typeof document === 'undefined') return;
    const node = document.querySelector('#mission-tutorial-status');
    if (!node) return;
    const result = this.getResult();
    node.replaceChildren();
    const heading = document.createElement('b');
    heading.textContent = result.title + (result.complete ? ' // COMPLETE' : ' // LIVE');
    const directive = document.createElement('p');
    directive.textContent = result.directive;
    const list = document.createElement('div');
    list.className = 'mission-tutorial-tasks';
    for (const task of result.tasks) {
      const line = document.createElement('div');
      line.textContent = (task.complete ? '✓ ' : '· ') + task.label + ' (' + (task.unit ? Math.floor(task.progress)+'/'+task.target+' '+task.unit : task.progress+'/'+task.target) + ')';
      list.append(line);
    }
    node.append(heading,directive,list);
  }
}
