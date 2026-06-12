import * as THREE from '../vendor/three.module.js';
import { makeLabelSprite } from './util.js';

/** Prosta proceduralna postać NPC z etykietą imienia. */
export class Person {
  constructor(scene, { id, name, x, z, faceYaw = 0, shirt = 0x4a7ab5, pants = 0x37414d, skin = 0xe8b890, hat = null }) {
    this.id = id;
    this.name = name;
    this.baseYaw = faceYaw;
    this.group = new THREE.Group();

    const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.26), mat(pants));
    legL.position.set(-0.15, 0.42, 0);
    const legR = legL.clone();
    legR.position.x = 0.15;
    this.group.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.36), mat(shirt));
    torso.position.y = 1.27;
    torso.castShadow = true;
    this.group.add(torso);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.18), mat(shirt));
    armL.position.set(-0.42, 1.28, 0);
    const armR = armL.clone();
    armR.position.x = 0.42;
    this.group.add(armL, armR);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), mat(skin));
    head.position.y = 1.98;
    head.castShadow = true;
    this.group.add(head);

    if (hat === 'beret') {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.1, 10), mat(0x8c2f2f));
      beret.position.y = 2.2;
      this.group.add(beret);
    } else if (hat === 'helmet') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe8e0d0));
      helmet.position.y = 2.02;
      this.group.add(helmet);
    } else if (hat === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 10), mat(0x35506b));
      cap.position.y = 2.18;
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.24), mat(0x35506b));
      brim.position.set(0, 2.12, 0.32);
      this.group.add(cap, brim);
    }

    this.label = makeLabelSprite(name);
    this.label.position.y = 2.75;
    this.group.add(this.label);

    this.group.position.set(x, 0, z);
    this.group.rotation.y = faceYaw;
    scene.add(this.group);
  }

  get pos() {
    return this.group.position;
  }

  /** Obraca się w stronę konia, gdy ten jest blisko. */
  update(dt, horsePos) {
    const dx = horsePos.x - this.pos.x;
    const dz = horsePos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const targetYaw = dist < 9 ? Math.atan2(dx, dz) : this.baseYaw;
    let diff = targetYaw - this.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y += diff * Math.min(1, dt * 5);
  }
}
