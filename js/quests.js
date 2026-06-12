import * as THREE from '../vendor/three.module.js';

const TOTAL_STEPS = 8;
const PICKUP_RADIUS = 2.4;
const TALK_RADIUS = 4.5;

/** Maszyna stanów zadań + przedmioty + znacznik celu + dialogi. */
export class Quests {
  constructor(scene, world, ui, audio) {
    this.scene = scene;
    this.world = world;
    this.ui = ui;
    this.audio = audio;
    this.step = -1;
    this.apples = [];
    this.carrots = [];
    this.applesTaken = 0;
    this.carrotsTaken = 0;
    this.onFinale = null;
    this.finished = false;

    // Świetlny znacznik celu.
    this.marker = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 16, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x4db8ff, transparent: true, opacity: 0.32,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    this.marker.position.y = 8;
    scene.add(this.marker);

    this._makeApples();
    this._makeCarrots();
  }

  start() {
    this._setStep(0);
  }

  _setStep(n) {
    this.step = n;
    const L = this.world.locations;
    switch (n) {
      case 0:
        this.ui.setMission(1, TOTAL_STEPS, 'Wyjdź z łąki przez bramę i dotrzyj na rynek Świdnika.');
        this._target = { x: L.rynekZone.x, z: L.rynekZone.z };
        break;
      case 1:
        this.ui.setMission(2, TOTAL_STEPS, 'Porozmawiaj z panią Krysią przy fontannie (naciśnij E).');
        this._target = { x: L.krysia.x, z: L.krysia.z };
        break;
      case 2:
        this.ui.setMission(3, TOTAL_STEPS, 'Pozbieraj jabłka rozsypane na rynku.');
        this.ui.setItems('Jabłka: 0/5');
        for (const a of this.apples) a.mesh.visible = true;
        break;
      case 3:
        this.ui.setMission(4, TOTAL_STEPS, 'Zanieś jabłka pani Krysi.');
        this.ui.setItems(null);
        this._target = { x: L.krysia.x, z: L.krysia.z };
        break;
      case 4:
        this.ui.setMission(5, TOTAL_STEPS, 'Dostarcz list inżynierowi Heńkowi pod bramę PZL-Świdnik (na wschód od rynku).');
        this._target = { x: L.heniek.x, z: L.heniek.z };
        break;
      case 5:
        this.ui.setMission(6, TOTAL_STEPS, 'Zbierz marchewki na działkach ROD „Relaks" (na południowy zachód).');
        this.ui.setItems('Marchewki: 0/3');
        for (const c of this.carrots) c.mesh.visible = true;
        break;
      case 6:
        this.ui.setMission(7, TOTAL_STEPS, 'Zanieś marchewki Heńkowi do PZL-Świdnik.');
        this.ui.setItems(null);
        this._target = { x: L.heniek.x, z: L.heniek.z };
        break;
      case 7:
        this.ui.setMission(8, TOTAL_STEPS, 'Galopuj na lotnisko (na północ) i stań przy pasie startowym!');
        this._target = { x: L.airportZone.x, z: L.airportZone.z };
        break;
      case 8:
        this.ui.setMission(8, TOTAL_STEPS, 'Patrz w niebo — pokaz śmigłowca właśnie trwa!');
        this.marker.visible = false;
        this.finished = true;
        if (this.onFinale) this.onFinale();
        break;
    }
  }

  update(dt, horsePos, t) {
    if (this.step < 0 || this.finished) return;
    const L = this.world.locations;

    // Strefy docelowe.
    if (this.step === 0 && dist(horsePos, L.rynekZone) < L.rynekZone.r) {
      this.audio.fanfare();
      this.ui.showToast('Witaj na rynku Świdnika!');
      this._setStep(1);
    } else if (this.step === 7 && dist(horsePos, L.airportZone) < L.airportZone.r) {
      this.audio.fanfare();
      this.ui.showToast('Zdążyłeś! Zaczyna się pokaz!');
      this._setStep(8);
    }

    // Zbieranie przedmiotów.
    if (this.step === 2) {
      for (const a of this.apples) {
        if (!a.taken && dist(horsePos, a) < PICKUP_RADIUS) {
          a.taken = true;
          a.mesh.visible = false;
          this.applesTaken++;
          this.audio.ding();
          this.ui.setItems(`Jabłka: ${this.applesTaken}/5`);
          this.ui.showToast(`Jabłko ${this.applesTaken}/5`);
        }
      }
      if (this.applesTaken >= 5) {
        this.audio.fanfare();
        this._setStep(3);
      }
    } else if (this.step === 5) {
      for (const c of this.carrots) {
        if (!c.taken && dist(horsePos, c) < PICKUP_RADIUS) {
          c.taken = true;
          c.mesh.visible = false;
          this.carrotsTaken++;
          this.audio.ding();
          this.ui.setItems(`Marchewki: ${this.carrotsTaken}/3`);
          this.ui.showToast(`Marchewka ${this.carrotsTaken}/3`);
        }
      }
      if (this.carrotsTaken >= 3) {
        this.audio.fanfare();
        this._setStep(6);
      }
    }

    // Znacznik celu: przy zbieraniu wskazuje najbliższy przedmiot.
    if (this.step === 2 || this.step === 5) {
      const items = this.step === 2 ? this.apples : this.carrots;
      let best = null;
      let bestD = Infinity;
      for (const it of items) {
        if (it.taken) continue;
        const d = dist(horsePos, it);
        if (d < bestD) { bestD = d; best = it; }
      }
      if (best) this._target = { x: best.x, z: best.z };
    }

    if (this._target) {
      this.marker.position.x = this._target.x;
      this.marker.position.z = this._target.z;
      this.marker.material.opacity = 0.22 + Math.sin(t * 3.2) * 0.12;
      this.marker.rotation.y += dt * 0.6;
    }

    // Animacja przedmiotów.
    for (const a of this.apples) {
      if (!a.taken) a.mesh.position.y = 0.6 + Math.sin(t * 2.4 + a.x) * 0.15;
    }
    for (const c of this.carrots) {
      if (!c.taken) c.mesh.rotation.y = t * 1.3;
    }
  }

  /** Czy z NPC można teraz porozmawiać w ramach zadania (świeci znacznik). */
  isQuestTalk(npcId) {
    return (
      (npcId === 'krysia' && (this.step === 1 || this.step === 3)) ||
      (npcId === 'heniek' && (this.step === 4 || this.step === 6))
    );
  }

  /** Zwraca dialog dla NPC w bieżącym stanie gry. */
  getDialog(npc) {
    const id = npc.id;
    if (id === 'krysia') {
      if (this.step === 1) {
        return {
          lines: [
            'Kasztan! Jak dobrze, że przyszedłeś.',
            'Niosłam jabłka z targu i wszystkie rozsypały mi się po rynku...',
            'Pozbieraj 5 sztuk, a czeka Cię słodka nagroda!',
          ],
          onDone: () => this._setStep(2),
        };
      }
      if (this.step === 3) {
        return {
          lines: [
            'Wszystkie pięć! Koń by tego lepiej nie zrobił... a, czekaj.',
            'Masz tu kostkę cukru. A skoro już tu jesteś...',
            'Zanieś ten list inżynierowi Heńkowi do PZL-Świdnik.',
            'To ta wielka fabryka na wschód od rynku. Tylko nie zjedz koperty!',
          ],
          onDone: () => this._setStep(4),
        };
      }
      if (this.step === 2) return { lines: ['Jabłka same się nie pozbierają, Kasztanie!'] };
      if (this.step >= 4) return { lines: ['Pozdrów Heńka! I udanego pokazu!'] };
      return { lines: ['Dzień dobry, Kasztanie!'] };
    }
    if (id === 'heniek') {
      if (this.step === 4) {
        return {
          lines: [
            'O, list od Krysi! Zobaczmy...',
            'Prosi o dwa bilety na dzisiejszy pokaz śmigłowców. Załatwione!',
            'Ale skoro już tak dzielnie galopujesz po mieście...',
            'Przynieś mi 3 marchewki z działek. Inżynier myśli lepiej po marchewce!',
          ],
          onDone: () => this._setStep(5),
        };
      }
      if (this.step === 6) {
        return {
          lines: [
            'Chrup... Doskonałe! Połowa dla Ciebie, rzecz jasna.',
            'Pokaz zaraz się zacznie — nasz Sokół już grzeje silnik!',
            'Galopuj na lotnisko, na północ od rynku. Nie spóźnij się!',
          ],
          onDone: () => this._setStep(7),
        };
      }
      if (this.step === 5) return { lines: ['Marchewki, Kasztanie! Działki są na południowy zachód od rynku.'] };
      if (this.step >= 7) return { lines: ['Leć... znaczy galopuj na lotnisko!'] };
      return { lines: ['Zajęty jestem! Śmigłowce same się nie zbudują.'] };
    }
    if (id === 'mietek') {
      return {
        lines: [
          'Kiedyś to były czasy, koniu...',
          'Śmigłowce latały nad rynkiem, a konie chodziły po ulicach.',
          'No, to drugie najwyraźniej wciąż aktualne. Wio!',
        ],
      };
    }
    return { lines: ['...'] };
  }

  /** Najbliższy NPC w zasięgu rozmowy. */
  nearestNpc(npcs, horsePos) {
    let best = null;
    let bestD = TALK_RADIUS;
    for (const npc of npcs) {
      const d = dist(horsePos, { x: npc.pos.x, z: npc.pos.z });
      if (d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }

  _makeApples() {
    const red = new THREE.MeshStandardMaterial({ color: 0xd9402e, roughness: 0.4 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a6a2a, roughness: 0.9 });
    for (const [x, z] of this.world.applesSpots) {
      const mesh = new THREE.Group();
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), red);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.25, 5), stemMat);
      stem.position.y = 0.45;
      fruit.castShadow = true;
      mesh.add(fruit, stem);
      mesh.position.set(x, 0.6, z);
      mesh.visible = false;
      this.scene.add(mesh);
      this.apples.push({ x, z, mesh, taken: false });
    }
  }

  _makeCarrots() {
    const orange = new THREE.MeshStandardMaterial({ color: 0xe07020, roughness: 0.6 });
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3d8a2d, roughness: 0.9 });
    for (const [x, z] of this.world.carrotSpots) {
      const mesh = new THREE.Group();
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8), orange);
      root.rotation.x = Math.PI;
      root.position.y = 0.45;
      root.castShadow = true;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 6), leaf);
      leaves.position.y = 1.1;
      mesh.add(root, leaves);
      mesh.position.set(x, 0.35, z);
      mesh.visible = false;
      this.scene.add(mesh);
      this.carrots.push({ x, z, mesh, taken: false });
    }
  }
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
