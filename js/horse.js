import * as THREE from '../vendor/three.module.js';
import { isDown, consumePress } from './input.js';
import { resolveCollisions } from './collision.js';

const WALK_SPEED = 7;
const GALLOP_SPEED = 14;
const BACK_SPEED = 3.5;
const ACCEL = 16;
const TURN_RATE = 2.3;
const GRAVITY = 26;
const JUMP_VEL = 9;
const RADIUS = 1.4;

export class Horse {
  constructor(scene, audio) {
    this.audio = audio;
    this.group = new THREE.Group();
    this.speed = 0;
    this.yaw = 0;
    this.vy = 0;
    this.height = 0;
    this.phase = 0;
    this.stepAccum = 0;
    this._build();
    scene.add(this.group);
  }

  get pos() {
    return this.group.position;
  }

  setPose(x, z, yaw) {
    this.group.position.set(x, 0, z);
    this.yaw = yaw;
    this.group.rotation.y = yaw;
  }

  _build() {
    const coat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
    const darkHair = new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: 0.9 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.7 });

    // Korpus (przód konia w stronę +Z).
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 2.5), coat);
    body.position.y = 1.45;
    body.castShadow = true;
    this.group.add(body);

    const rump = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 0.7), coat);
    rump.position.set(0, 1.5, -1.45);
    rump.castShadow = true;
    this.group.add(rump);

    // Szyja i głowa.
    this.neck = new THREE.Group();
    this.neck.position.set(0, 1.95, 1.1);
    const neckMesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.35, 0.55), coat);
    neckMesh.position.y = 0.55;
    neckMesh.rotation.x = 0.5;
    neckMesh.castShadow = true;
    this.neck.add(neckMesh);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.95), coat);
    head.position.set(0, 1.15, 0.75);
    head.castShadow = true;
    this.neck.add(head);

    // Biała strzałka na pysku.
    const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.3), new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.8 }));
    blaze.position.set(0, 1.2, 1.18);
    this.neck.add(blaze);

    // Uszy.
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 5), coat);
      ear.position.set(s * 0.16, 1.5, 0.45);
      this.neck.add(ear);
    }

    // Grzywa.
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.3), darkHair);
    mane.position.set(0, 0.7, -0.28);
    mane.rotation.x = 0.5;
    this.neck.add(mane);
    this.group.add(this.neck);

    // Ogon.
    this.tail = new THREE.Group();
    this.tail.position.set(0, 1.95, -1.75);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.2, 6), darkHair);
    tailMesh.position.y = -0.55;
    tailMesh.rotation.x = 0.3;
    this.tail.add(tailMesh);
    this.group.add(this.tail);

    // Nogi (przegub na wysokości biodra).
    this.legs = [];
    const legPositions = [
      [-0.38, 0.95], [0.38, 0.95],   // przednie
      [-0.38, -1.15], [0.38, -1.15], // tylne
    ];
    for (const [x, z] of legPositions) {
      const leg = new THREE.Group();
      leg.position.set(x, 1.0, z);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.05, 0.32), coat);
      upper.position.y = -0.5;
      upper.castShadow = true;
      leg.add(upper);
      const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.34), hoofMat);
      hoof.position.y = -1.0;
      leg.add(hoof);
      this.legs.push(leg);
      this.group.add(leg);
    }
  }

  /**
   * @param {number} dt
   * @param {boolean} locked — true podczas dialogów: koń stoi.
   */
  update(dt, locked) {
    let throttle = 0;
    let steer = 0;
    let gallop = false;

    if (!locked) {
      if (isDown('KeyW', 'ArrowUp')) throttle = 1;
      else if (isDown('KeyS', 'ArrowDown')) throttle = -1;
      if (isDown('KeyA', 'ArrowLeft')) steer = 1;
      if (isDown('KeyD', 'ArrowRight')) steer -= 1;
      gallop = isDown('ShiftLeft', 'ShiftRight');

      if (consumePress('Space') && this.height <= 0.001) {
        this.vy = JUMP_VEL;
        this.audio.clop(true);
      }
    }

    // Prędkość docelowa i przyspieszenie.
    const maxFwd = gallop ? GALLOP_SPEED : WALK_SPEED;
    const target = throttle > 0 ? maxFwd : throttle < 0 ? -BACK_SPEED : 0;
    const accel = Math.abs(target) > Math.abs(this.speed) ? ACCEL : ACCEL * 1.4;
    if (this.speed < target) this.speed = Math.min(target, this.speed + accel * dt);
    else if (this.speed > target) this.speed = Math.max(target, this.speed - accel * dt);

    // Skręt (nieco wolniejszy w pełnym galopie).
    const turnScale = 1 - 0.35 * Math.min(1, Math.abs(this.speed) / GALLOP_SPEED);
    this.yaw += steer * TURN_RATE * turnScale * dt * (this.speed < -0.5 ? -1 : 1);
    this.group.rotation.y = this.yaw;

    // Ruch w płaszczyźnie XZ + kolizje.
    const fx = Math.sin(this.yaw);
    const fz = Math.cos(this.yaw);
    this.pos.x += fx * this.speed * dt;
    this.pos.z += fz * this.speed * dt;
    resolveCollisions(this.pos, RADIUS, this.colliders || []);

    // Skok / grawitacja.
    if (this.height > 0 || this.vy !== 0) {
      this.vy -= GRAVITY * dt;
      this.height += this.vy * dt;
      if (this.height <= 0) {
        this.height = 0;
        this.vy = 0;
        if (Math.abs(this.speed) > 1) this.audio.clop(gallop);
      }
    }
    this.pos.y = this.height;

    // Animacja chodu.
    const moving = Math.abs(this.speed) > 0.3;
    const speedNorm = Math.abs(this.speed) / GALLOP_SPEED;
    if (moving && this.height <= 0.001) {
      this.phase += dt * (4 + speedNorm * 9);
      const amp = 0.35 + speedNorm * 0.45;
      this.legs[0].rotation.x = Math.sin(this.phase) * amp;
      this.legs[3].rotation.x = Math.sin(this.phase) * amp;
      this.legs[1].rotation.x = Math.sin(this.phase + Math.PI) * amp;
      this.legs[2].rotation.x = Math.sin(this.phase + Math.PI) * amp;
      // Odgłos kopyt co krok.
      this.stepAccum += Math.abs(this.speed) * dt;
      const stride = this.speed > WALK_SPEED + 1 ? 3.4 : 2.2;
      if (this.stepAccum > stride) {
        this.stepAccum = 0;
        this.audio.clop(this.speed > WALK_SPEED + 1);
      }
    } else {
      for (const leg of this.legs) {
        leg.rotation.x *= Math.max(0, 1 - dt * 10);
      }
      if (this.height > 0.001) {
        // W locie nogi podkulone.
        this.legs[0].rotation.x = this.legs[1].rotation.x = -0.7;
        this.legs[2].rotation.x = this.legs[3].rotation.x = 0.7;
      }
    }

    // Głowa kiwa się w rytmie, ogon macha.
    const t = performance.now() / 1000;
    this.neck.rotation.x = moving ? Math.sin(this.phase) * 0.06 * (0.5 + speedNorm) : Math.sin(t * 1.2) * 0.04;
    this.tail.rotation.z = Math.sin(t * 2.1) * 0.25;
    this.tail.rotation.x = -speedNorm * 0.5;
  }
}
