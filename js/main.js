import * as THREE from '../vendor/three.module.js';
import { buildWorld } from './world.js';
import { Horse } from './horse.js';
import { Person } from './people.js';
import { Quests } from './quests.js';
import { UI } from './ui.js';
import { GameAudio } from './audio.js';
import { initInput, consumePress, endFrame } from './input.js';

// Rejestr błędów do automatycznych testów (ukryty element DOM).
const errlog = document.getElementById('errlog');
window.addEventListener('error', (e) => { errlog.textContent += `[ERROR] ${e.message}\n`; });
window.addEventListener('unhandledrejection', (e) => { errlog.textContent += `[REJECTION] ${e.reason}\n`; });

const params = new URLSearchParams(location.search);

// ---------- Renderer i scena ----------
const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ed1ff);
scene.fog = new THREE.Fog(0xaed9f2, 140, 420);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 900);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- Światła ----------
scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x6a7f4f, 0.85));
const sun = new THREE.DirectionalLight(0xfff2cc, 1.6);
sun.position.set(90, 140, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -240;
sun.shadow.camera.right = 240;
sun.shadow.camera.top = 240;
sun.shadow.camera.bottom = -240;
sun.shadow.camera.far = 500;
sun.shadow.bias = -0.0008;
scene.add(sun);
scene.add(sun.target);

// ---------- Obiekty gry ----------
initInput();
const audio = new GameAudio();
const ui = new UI();
const world = buildWorld(scene);
const horse = new Horse(scene, audio);
horse.colliders = world.colliders;

const L = world.locations;
horse.setPose(L.start.x, L.start.z, L.start.yaw);

const npcs = [
  new Person(scene, {
    id: 'krysia', name: 'Pani Krysia', x: L.krysia.x, z: L.krysia.z,
    faceYaw: Math.atan2(-L.krysia.x, -L.krysia.z),
    shirt: 0xb04a7a, pants: 0x5a4a66, hat: 'beret',
  }),
  new Person(scene, {
    id: 'heniek', name: 'Inż. Heniek', x: L.heniek.x, z: L.heniek.z,
    faceYaw: -Math.PI / 2,
    shirt: 0x3a6ea8, pants: 0x37414d, hat: 'helmet',
  }),
  new Person(scene, {
    id: 'mietek', name: 'Pan Mietek', x: L.mietek.x, z: L.mietek.z,
    faceYaw: Math.atan2(-L.mietek.x, -L.mietek.z),
    shirt: 0x6a7a52, pants: 0x4a4038, hat: 'cap',
  }),
];

const quests = new Quests(scene, world, ui, audio);

// ---------- Finał: pokaz śmigłowca ----------
const finale = {
  active: false,
  t: 0,
  ended: false,
  audioHandle: null,
  center: { x: L.airportCenter.x, z: L.airportCenter.z - 25 },
  basePos: new THREE.Vector3(L.heliBase.x, 0, L.heliBase.z),
  angle0: 0,
  radius: 1,
};

quests.onFinale = () => {
  finale.active = true;
  // Przewinięcie finału do testów: ?ffwd=sekundy
  finale.t = Number(params.get('ffwd')) || 0;
  finale.radius = Math.hypot(finale.basePos.x - finale.center.x, finale.basePos.z - finale.center.z);
  finale.angle0 = Math.atan2(finale.basePos.z - finale.center.z, finale.basePos.x - finale.center.x);
  finale.audioHandle = audio.heliLoop();
  world.helicopter.group.rotation.order = 'YXZ';
};

const SPINUP = 4;
const LIFT = 4;
const OMEGA = 0.38;

function updateFinale(dt) {
  if (!finale.active) return;
  finale.t += dt;
  const heli = world.helicopter;
  const t = finale.t;

  // Rozkręcanie wirników.
  const rotorSpeed = Math.min(1, t / SPINUP);
  heli.mainRotor.rotation.y += dt * 28 * rotorSpeed;
  heli.tailRotor.rotation.x += dt * 46 * rotorSpeed;
  if (finale.audioHandle) finale.audioHandle.setIntensity(rotorSpeed);

  if (t < SPINUP) return;

  if (t < SPINUP + LIFT) {
    // Pionowy start.
    const k = (t - SPINUP) / LIFT;
    const ease = k * k * (3 - 2 * k);
    heli.group.position.y = ease * 32;
    return;
  }

  // Krążenie nad miastem.
  const ct = t - SPINUP - LIFT;
  const angle = finale.angle0 + ct * OMEGA;
  heli.group.position.x = finale.center.x + Math.cos(angle) * finale.radius;
  heli.group.position.z = finale.center.z + Math.sin(angle) * finale.radius;
  heli.group.position.y = 32 + Math.sin(ct * 0.5) * 4;
  // Nos modelu wskazuje +X; kierunek lotu to styczna okręgu.
  const vx = -Math.sin(angle);
  const vz = Math.cos(angle);
  heli.group.rotation.y = Math.atan2(-vz, vx);
  heli.group.rotation.x = 0.16; // lekki przechył w zakręcie

  // Po pełnym okrążeniu — ekran końcowy.
  if (!finale.ended && ct * OMEGA > Math.PI * 2) {
    finale.ended = true;
    audio.fanfare();
    ui.showEnd(formatTime(elapsed));
  }
}

// ---------- Kamera ----------
const camOffsetBack = 9.5;
const camHeight = 4.6;
const lookTarget = new THREE.Vector3();

/** Ustawia kamerę dokładnie za koniem (start gry, teleport). */
function snapCamera() {
  camera.position.set(
    horse.pos.x - Math.sin(horse.yaw) * camOffsetBack,
    horse.pos.y + camHeight,
    horse.pos.z - Math.cos(horse.yaw) * camOffsetBack
  );
  lookTarget.set(horse.pos.x, horse.pos.y + 2.4, horse.pos.z);
  camera.lookAt(lookTarget);
}
snapCamera();

function updateCamera(dt) {
  const back = new THREE.Vector3(-Math.sin(horse.yaw), 0, -Math.cos(horse.yaw));
  const desired = new THREE.Vector3(
    horse.pos.x + back.x * camOffsetBack,
    horse.pos.y + camHeight,
    horse.pos.z + back.z * camOffsetBack
  );
  const k = 1 - Math.exp(-dt * 4.5);
  camera.position.lerp(desired, k);

  const lookDesired = new THREE.Vector3(horse.pos.x, horse.pos.y + 2.4, horse.pos.z);
  if (finale.active && finale.t > SPINUP) {
    // Podczas pokazu kamera zerka na śmigłowiec.
    lookDesired.lerp(world.helicopter.group.position, 0.55);
    desired.y += 2;
  }
  lookTarget.lerp(lookDesired, k);
  camera.lookAt(lookTarget);
}

// ---------- Start gry ----------
let started = false;
let elapsed = 0;

function startGame() {
  if (started) return;
  started = true;
  audio.ensure();
  ui.hideStart();
  quests.start();
  audio.neigh();
}

ui.onStart(startGame);
window.addEventListener('keydown', () => audio.ensure(), { once: true });

if (params.get('autostart') === '1') {
  startGame();
  // Skok do zadania n (testy): ?step=n
  const step = Number(params.get('step'));
  if (Number.isInteger(step) && step > 0 && step <= 8) quests._setStep(step);
}

// Teleport do testów: ?tp=x,z,yaw
if (params.has('tp')) {
  const [x, z, yaw] = params.get('tp').split(',').map(Number);
  if (Number.isFinite(x) && Number.isFinite(z)) {
    horse.setPose(x, z, Number.isFinite(yaw) ? yaw : 0);
    snapCamera();
  }
}

// ---------- Pętla gry ----------
const clock = new THREE.Clock();

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  world.update(dt, t);

  if (started) {
    if (!finale.ended) {
      elapsed += dt;
      ui.setClock(elapsed);
    }

    horse.update(dt, ui.dialogOpen);
    quests.update(dt, horse.pos, t);
    for (const npc of npcs) npc.update(dt, horse.pos);
    updateFinale(dt);

    // Interakcje z NPC.
    if (ui.dialogOpen) {
      if (consumePress('KeyE')) ui.advanceDialog();
    } else if (!finale.ended) {
      const npc = quests.nearestNpc(npcs, horse.pos);
      if (npc) {
        ui.showPrompt(`E — porozmawiaj: ${npc.name}`);
        if (consumePress('KeyE')) {
          const d = quests.getDialog(npc);
          ui.startDialog(npc.name, d.lines, d.onDone);
        }
      } else {
        ui.hidePrompt();
      }
    }
  }

  updateCamera(dt);
  renderer.render(scene, camera);
  endFrame();
}

frame();

function formatTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(Math.floor(seconds % 60)).padStart(2, '0');
  return `${m}:${s}`;
}
