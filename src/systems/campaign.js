export class Campaign {
  constructor(game) {
    this.game = game;
    this.missions = [
      { id: '01', title: 'SHATTERED HORIZON', brief: 'Clear the hostile drone screen and secure the canyon approach.', target: 5 },
      { id: '02', title: 'IRON WRAITH', brief: 'Destroy all five exposed cores on the capital airship.', target: 1 },
      { id: '03', title: 'LAST LIGHT', brief: 'Hold the frontier and reach extraction.', target: 1 }
    ];
    this.reset();
  }

  reset() {
    this.index = 0;
    this.progress = 0;
    this.complete = false;
    this.startedAt = 0;
  }

  start() {
    this.reset();
    this.startedAt = this.game.clock.elapsedTime;
    this.render('MISSION 01 // DESTROY 5 HOSTILE DRONES');
  }

  render(message) {
    const objective = document.querySelector('#objective');
    const warning = document.querySelector('#warning');
    if (objective) objective.textContent = message;
    if (warning) warning.textContent = this.complete ? 'CAMPAIGN COMPLETE' : this.missions[this.index].title;
  }

  onDroneDestroyed() {
    if (this.complete || this.index !== 0) return;
    this.progress++;
    this.render('MISSION 01 // HOSTILES DESTROYED ' + this.progress + ' / ' + this.missions[0].target);
    if (this.progress >= this.missions[0].target) {
      this.index = 1;
      this.progress = 0;
      this.render('MISSION 02 // DESTROY THE CAPITAL AIRSHIP CORES');
    }
  }

  onBossDestroyed() {
    if (this.complete || this.index !== 1) return;
    this.index = 2;
    this.progress = 0;
    this.render('MISSION 03 // REACH EXTRACTION');
  }

  completeCampaign() {
    if (this.complete) return;
    this.complete = true;
    this.render('CAMPAIGN COMPLETE // FRONTIER SECURED');
    this.game.paused = true;
    dispatchEvent(new Event('game-pause'));
  }
}
