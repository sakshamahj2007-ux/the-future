import * as THREE from 'three';

export class Combat {
  constructor(game) {
    this.game = game;
    this.cooldown = 0;
    this.shots = [];
    this.enemyShots = [];
    this.targets = [];
    this.spawn = 0;
    this.enemyFire = 1.5;
    this.boss = null;
    this.bossHp = 0;
    this.bossMaxHp = 0;
    this.bossTimer = 0;
    this.score = 0;
  }

  addScore(points) {
    this.score += points;
    this.game.score = this.score;
    const score = document.querySelector('#score');
    if (score) score.textContent = String(this.score).padStart(6, '0');
  }

  fire(dt) {
    this.cooldown -= dt;
    if (this.cooldown > 0) return;
    this.cooldown = 0.105;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x7affed })
    );
    mesh.position.copy(this.game.jet.position);
    mesh.position.z -= 4;
    this.game.scene.add(mesh);
    this.shots.push(mesh);
  }

  spawnDrone() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb54e3d, metalness: 0.7, roughness: 0.3,
      emissive: 0x3b1008, emissiveIntensity: 1.1
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 1), mat);
    group.add(core);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.7, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xff7653 })
    );
    group.add(ring);
    group.position.set(
      THREE.MathUtils.randFloat(-13, 13),
      THREE.MathUtils.randFloat(-2, 10),
      -180
    );
    this.game.scene.add(group);
    this.targets.push({ group, hp: 3, fire: THREE.MathUtils.randFloat(1.2, 3.2), phase: Math.random() * 6 });
  }

  update(dt) {
    this.spawn += dt;
    if (this.game.campaign.index === 0 && this.spawn > 3.5 && this.targets.length < 7) {
      this.spawn = 0;
      this.spawnDrone();
    }

    for (const target of this.targets) {
      target.group.position.z += 13 * dt;
      target.group.position.x += Math.sin(this.game.clock.elapsedTime * 1.4 + target.phase) * dt * 2.2;
      target.group.rotation.y += dt * 1.7;
      target.fire -= dt;
      if (target.fire <= 0 && target.group.position.z < -20) {
        target.fire = THREE.MathUtils.randFloat(2.2, 4.2);
        const shot = new THREE.Mesh(
          new THREE.SphereGeometry(0.22, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xff694f })
        );
        shot.position.copy(target.group.position);
        shot.userData.velocity = new THREE.Vector3(
          (this.game.jet.position.x - shot.position.x) * 0.12,
          (this.game.jet.position.y - shot.position.y) * 0.12,
          75
        );
        this.game.scene.add(shot);
        this.enemyShots.push(shot);
      }
      if (target.group.position.distanceTo(this.game.jet.position) < 2.5) {
        target.hp = 0;
        this.game.damage(12);
      }
    }

    for (const shot of this.shots) {
      shot.position.z -= 360 * dt;
      if (shot.position.z < -260) {
        this.game.scene.remove(shot);
        shot.userData.dead = true;
        continue;
      }
      for (const target of this.targets) {
        if (target.hp > 0 && shot.position.distanceTo(target.group.position) < 2.3) {
          target.hp -= 1 + this.game.weaponLevel;
          shot.userData.dead = true;
          this.game.scene.remove(shot);
          if (target.hp <= 0) {
            this.game.scene.remove(target.group);
            this.addScore(100);
            this.game.campaign.onDroneDestroyed();
            if (this.game.campaign.index === 0) document.querySelector('#objective').textContent = 'HOSTILE DRONE DESTROYED // +100';
          }
          break;
        }
      }
      if (this.boss && !shot.userData.dead) {
        for (const point of this.boss.userData.weakpoints) {
          if (point.visible && shot.position.distanceTo(point.getWorldPosition(new THREE.Vector3())) < 2.4) {
            point.userData.hp--;
            shot.userData.dead = true;
            this.game.scene.remove(shot);
            if (point.userData.hp <= 0) {
              point.visible = false;
              this.bossHp -= 1 + this.game.weaponLevel;
              document.querySelector('#objective').textContent = 'BOSS WEAKPOINT DESTROYED';
              if (this.bossHp <= 0) this.destroyBoss();
            }
            break;
          }
        }
      }
    }

    this.shots = this.shots.filter(s => !s.userData.dead);
    this.targets = this.targets.filter(t => {
      const active = t.hp > 0 && t.group.position.z < 22;
      if (!active) this.game.scene.remove(t.group);
      return active;
    });

    for (const shot of this.enemyShots) {
      shot.position.addScaledVector(shot.userData.velocity, dt);
      if (shot.position.distanceTo(this.game.jet.position) < 1.7) {
        this.game.damage(7);
        shot.userData.dead = true;
      } else if (shot.position.z > 24) {
        shot.userData.dead = true;
      }
      if (shot.userData.dead) this.game.scene.remove(shot);
    }
    this.enemyShots = this.enemyShots.filter(s => !s.userData.dead);

    if (this.game.campaign.index === 1 && !this.boss) {
      this.bossTimer += dt;
      if (this.bossTimer > 4) this.spawnBoss();
    }
    if (this.boss) {
      this.boss.position.z += 18 * dt;
      this.boss.position.x = Math.sin(this.bossTimer * 0.7) * 5;
      if (this.boss.position.z > 18) {
        this.game.damage(25);
        this.game.scene.remove(this.boss);
        this.boss = null;
        this.bossTimer = 0;
        document.querySelector('#objective').textContent = 'CARRIER BREACHED THE DEFENCE LINE // RE-ENGAGE';
      }
    }
  }

  spawnBoss() {
    const b = new THREE.Group();
    const hull = new THREE.MeshStandardMaterial({ color: 0x344653, metalness: 0.85, roughness: 0.32 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(17, 5, 27), hull);
    body.castShadow = true;
    b.add(body);
    for (const x of [-7, 7]) {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 2, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x273d4a, emissive: 0x164e62 })
      );
      pod.rotation.z = Math.PI / 2;
      pod.position.set(x, 0, 1);
      b.add(pod);
      const glow = new THREE.PointLight(0x54ddff, 4, 25);
      glow.position.set(x, 0, 2);
      b.add(glow);
    }

    const weakpoints = [];
    for (let i = 0; i < 5; i++) {
      const point = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.05, 1),
        new THREE.MeshStandardMaterial({
          color: 0xff684e, emissive: 0xff2d16, emissiveIntensity: 2.4,
          metalness: 0.35, roughness: 0.2
        })
      );
      point.position.set(-6 + i * 3, 0, -13.8);
      point.userData.hp = 1 + this.game.weaponLevel;
      b.add(point);
      weakpoints.push(point);
    }
    b.userData.weakpoints = weakpoints;
    b.position.set(0, 8, -220);
    this.game.scene.add(b);
    this.boss = b;
    this.bossHp = this.bossMaxHp = 5 * (1 + this.game.weaponLevel);
    document.querySelector('#objective').textContent = 'BOSS // DESTROY ALL FIVE CORE NODES';
    document.querySelector('#warning').textContent = 'HOSTILE CAPITAL AIRSHIP // TARGET ITS RED CORES';
  }

  destroyBoss() {
    if (!this.boss) return;
    this.game.scene.remove(this.boss);
    this.boss = null;
    this.bossTimer = 0;
    this.addScore(2000);
    this.game.campaign.onBossDestroyed();
    if (this.game.campaign.index !== 2) document.querySelector('#objective').textContent = 'CAPITAL AIRSHIP DESTROYED // +2000';
    document.querySelector('#warning').textContent = 'SECTOR THREAT REDUCED';
  }
}