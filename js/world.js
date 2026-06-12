import * as THREE from '../vendor/three.module.js';
import { makeTextTexture, makeGrassTexture, makeWindowsTexture, makeRunwayTexture, makeClockTexture } from './util.js';

/**
 * Buduje proceduralny, low-poly Świdnik.
 * Zwraca { group, colliders, locations, helicopter, update(dt) }.
 */
export function buildWorld(scene) {
  const group = new THREE.Group();
  const colliders = [];
  const animated = [];

  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...extra });

  // ---------- Podłoże ----------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(560, 560),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // ---------- Drogi i place ----------
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.95 });
  const plazaMat = new THREE.MeshStandardMaterial({ color: 0x9a8f7d, roughness: 0.9 });

  function flat(w, d, x, z, material, y = 0.04) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  }

  flat(64, 64, 0, 0, plazaMat, 0.03);            // rynek
  flat(8, 114, 0, 89, roadMat);                  // droga południowa (łąka -> rynek)
  flat(8, 110, 14, -87, roadMat);                // droga północna (rynek -> lotnisko)
  flat(80, 7, 72, -18, roadMat);                 // droga wschodnia (do PZL)
  flat(105, 7, -84, 20, roadMat);                // droga zachodnia (osiedle)
  flat(5, 82, -90, 61, roadMat);                 // ścieżka na działki

  // ---------- Fontanna na rynku ----------
  {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.8, 1, 20), mat(0xb9b1a2));
    basin.position.set(0, 0.5, 0);
    basin.castShadow = basin.receiveShadow = true;
    group.add(basin);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(4.1, 4.1, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: 0x3aa7d9, roughness: 0.25, metalness: 0.1 })
    );
    water.position.set(0, 0.95, 0);
    group.add(water);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 2.6, 12), mat(0xb9b1a2));
    column.position.set(0, 2.1, 0);
    column.castShadow = true;
    group.add(column);
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.9, 1.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x9fd9f2, transparent: true, opacity: 0.7 })
    );
    jet.position.set(0, 4.1, 0);
    group.add(jet);
    animated.push((dt, t) => {
      water.rotation.y += dt * 0.4;
      jet.scale.y = 1 + Math.sin(t * 3) * 0.12;
    });
    colliders.push({ type: 'circle', x: 0, z: 0, r: 5.2 });
  }

  // ---------- Pomocnik: budynek z oknami ----------
  function building(w, h, d, x, z, color, { windows = true, lit = 0.35, roof = 'flat', roofColor = 0x6b4434 } = {}) {
    let materials;
    if (windows) {
      const wallTex = makeWindowsTexture('#' + color.toString(16).padStart(6, '0'), { cols: Math.max(2, Math.round(w / 4)), rows: Math.max(2, Math.round(h / 3)), lit });
      const wallTexD = makeWindowsTexture('#' + color.toString(16).padStart(6, '0'), { cols: Math.max(2, Math.round(d / 4)), rows: Math.max(2, Math.round(h / 3)), lit });
      const side = (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
      const top = mat(roofColor);
      materials = [side(wallTexD), side(wallTexD), top, top, side(wallTex), side(wallTex)];
    } else {
      materials = mat(color);
    }
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials);
    box.position.set(x, h / 2, z);
    box.castShadow = box.receiveShadow = true;
    group.add(box);
    if (roof === 'pyramid') {
      const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, Math.min(w, d) * 0.45, 4), mat(roofColor));
      r.rotation.y = Math.PI / 4;
      r.position.set(x, h + Math.min(w, d) * 0.225, z);
      r.castShadow = true;
      group.add(r);
    }
    colliders.push({ type: 'rect', x, z, hw: w / 2, hd: d / 2 });
    return box;
  }

  // ---------- Ratusz ----------
  building(24, 12, 13, -8, -46, 0xd8c49a, { lit: 0.45, roof: 'flat', roofColor: 0x8a4a3a });
  {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 21, 6), mat(0xe2d2ac));
    tower.position.set(-8, 10.5, -46);
    tower.castShadow = true;
    group.add(tower);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5, 5, 4), mat(0x8a4a3a));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-8, 23.5, -46);
    roof.castShadow = true;
    group.add(roof);
    const clock = new THREE.Mesh(
      new THREE.CircleGeometry(1.8, 24),
      new THREE.MeshBasicMaterial({ map: makeClockTexture() })
    );
    clock.position.set(-8, 17.5, -42.9);
    group.add(clock);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 1.8),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('RATUSZ MIASTA ŚWIDNIK', { font: 'bold 44px "Segoe UI", sans-serif', bg: '#5a3326', fg: '#ffe9b8' }) })
    );
    sign.position.set(-8, 10.6, -39.4);
    group.add(sign);
  }

  // ---------- Kościół ----------
  {
    const nave = building(13, 10, 22, 50, 16, 0xe8e0d0, { windows: false, roofColor: 0x7d4a3a });
    nave.material = mat(0xe8e0d0);
    const naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 7.4, 5, 4, 1), mat(0x7d4a3a));
    naveRoof.rotation.y = Math.PI / 4;
    naveRoof.position.set(50, 12.5, 16);
    naveRoof.scale.z = 2.1;
    naveRoof.castShadow = true;
    group.add(naveRoof);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 18, 6), mat(0xe8e0d0));
    tower.position.set(50, 9, 1);
    tower.castShadow = true;
    group.add(tower);
    colliders.push({ type: 'rect', x: 50, z: 1, hw: 3, hd: 3 });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8, 8), mat(0x5d7a8c));
    spire.position.set(50, 22, 1);
    spire.castShadow = true;
    group.add(spire);
    const cross = new THREE.Group();
    const cm = mat(0xd9c87a, { metalness: 0.6, roughness: 0.3 });
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 0.25), cm);
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 0.25), cm);
    hbar.position.y = 0.5;
    cross.add(v, hbar);
    cross.position.set(50, 27.2, 1);
    group.add(cross);
  }

  // ---------- Kamienice wokół rynku ----------
  const pastel = [0xd98f6a, 0xc9b96a, 0x9ab8d1, 0xb8d19a, 0xd1a3b8, 0xc7a37a];
  const kamienice = [
    [-43, -16], [-43, 0], [-43, 16],
    [-18, 45], [18, 45], [43, -22],
  ];
  kamienice.forEach(([x, z], i) => {
    building(12, 9 + (i % 3), 10, x, z, pastel[i % pastel.length], { lit: 0.4, roof: 'pyramid' });
  });

  // ---------- Bloki osiedla (wielka płyta) ----------
  building(30, 16, 10, -110, -16, 0xb8bcc2, { lit: 0.3 });
  building(10, 19, 28, -145, 8, 0xc9c2b4, { lit: 0.3 });
  building(30, 13, 10, -110, 44, 0xaab4ba, { lit: 0.3 });

  // ---------- Fabryka PZL-Świdnik ----------
  {
    building(44, 13, 26, 138, -18, 0x8d99a6, { lit: 0.25, roofColor: 0x55606c });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 3),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('PZL-ŚWIDNIK', { font: 'bold 76px "Segoe UI", sans-serif', bg: '#16314e', fg: '#ffffff' }) })
    );
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(115.8, 10, -18);
    group.add(sign);
    // Brama wjazdowa.
    const gateMat = mat(0x2d4a66);
    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.5, 0.8), gateMat);
    post1.position.set(112, 2.25, -24);
    const post2 = post1.clone();
    post2.position.set(112, 2.25, -12);
    group.add(post1, post2);
    // Hangar — połówka walca.
    const hangar = new THREE.Mesh(
      new THREE.CylinderGeometry(9, 9, 26, 18, 1, false, 0, Math.PI),
      mat(0x9aa6b2)
    );
    hangar.rotation.z = Math.PI / 2;
    hangar.rotation.y = Math.PI / 2;
    hangar.position.set(138, 0, -52);
    hangar.castShadow = hangar.receiveShadow = true;
    group.add(hangar);
    colliders.push({ type: 'rect', x: 138, z: -52, hw: 13, hd: 9.5 });
    // Komin.
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 24, 10), mat(0x8c5a4a));
    chimney.position.set(158, 12, -34);
    chimney.castShadow = true;
    group.add(chimney);
    colliders.push({ type: 'circle', x: 158, z: -34, r: 2.2 });
  }

  // ---------- Lotnisko ----------
  {
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 16),
      new THREE.MeshStandardMaterial({ map: makeRunwayTexture(), roughness: 0.95 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(10, 0.04, -150);
    runway.receiveShadow = true;
    group.add(runway);
    flat(40, 24, 30, -132, new THREE.MeshStandardMaterial({ color: 0x565a60, roughness: 0.95 }));
    // Wieża kontroli lotów.
    const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.4, 12, 10), mat(0xd8d8d2));
    towerBase.position.set(-45, 6, -128);
    towerBase.castShadow = true;
    group.add(towerBase);
    const towerTop = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.4, 3, 10),
      new THREE.MeshStandardMaterial({ color: 0x6db4d9, roughness: 0.2, metalness: 0.3 })
    );
    towerTop.position.set(-45, 13.5, -128);
    towerTop.castShadow = true;
    group.add(towerTop);
    colliders.push({ type: 'circle', x: -45, z: -128, r: 3 });
    // Rękaw wiatrowy.
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8, 6), mat(0xcccccc));
    pole.position.set(-20, 4, -138);
    group.add(pole);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 8), mat(0xe06a3a));
    sock.rotation.z = Math.PI / 2;
    sock.position.set(-18.4, 7.6, -138);
    group.add(sock);
    animated.push((dt, t) => { sock.rotation.y = Math.sin(t * 0.7) * 0.5; });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 2.4),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('LOTNISKO ŚWIDNIK', { font: 'bold 60px "Segoe UI", sans-serif', bg: '#1d4a2c', fg: '#ffffff' }) })
    );
    sign.rotation.y = 0.35;
    sign.position.set(34, 3.4, -122);
    group.add(sign);
    const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 6), mat(0x888888));
    signPostL.position.set(27.5, 1.7, -119.9);
    const signPostR = signPostL.clone();
    signPostR.position.set(40.5, 1.7, -124.7);
    group.add(signPostL, signPostR);
    colliders.push({ type: 'rect', x: 34, z: -122, hw: 7.5, hd: 1 });
  }

  // ---------- Śmigłowiec (inspirowany PZL Sokół) ----------
  const helicopter = buildHelicopter();
  helicopter.group.position.set(30, 0, -138);
  helicopter.group.rotation.y = -0.5;
  group.add(helicopter.group);
  colliders.push({ type: 'circle', x: 30, z: -138, r: 5 });

  // ---------- Łąka startowa ze stajnią i płotem ----------
  {
    // Stajnia.
    const stable = new THREE.Mesh(new THREE.BoxGeometry(11, 5, 8), mat(0x8a5a3a));
    stable.position.set(16, 2.5, 170);
    stable.castShadow = stable.receiveShadow = true;
    group.add(stable);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 6.4, 3, 4, 1), mat(0x5a3a26));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(16, 6.5, 170);
    roof.scale.z = 1.5;
    roof.castShadow = true;
    group.add(roof);
    colliders.push({ type: 'rect', x: 16, z: 170, hw: 5.5, hd: 4 });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 1.4),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('STAJNIA KASZTANA', { font: 'bold 52px "Segoe UI", sans-serif', bg: '#3a2415', fg: '#ffe9b8' }) })
    );
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(10.4, 3.6, 170);
    group.add(sign);

    // Płot z bramą od północy (przerwa x: -6..6 przy z=142).
    fenceLine(-40, 142, -6, 142);
    fenceLine(6, 142, 40, 142);
    fenceLine(40, 142, 40, 205);
    fenceLine(40, 205, -40, 205);
    fenceLine(-40, 205, -40, 142);

    // Bele siana.
    for (const [hx, hz] of [[-15, 175], [-18, 180], [-12, 181]]) {
      const hay = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.2, 10), mat(0xd9b35c));
      hay.rotation.z = Math.PI / 2;
      hay.position.set(hx, 1.3, hz);
      hay.castShadow = true;
      group.add(hay);
      colliders.push({ type: 'circle', x: hx, z: hz, r: 1.6 });
    }
  }

  function fenceLine(x1, z1, x2, z2) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const railMat = mat(0x9a7048);
    for (const h of [0.6, 1.2]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, len), railMat);
      rail.position.set((x1 + x2) / 2, h, (z1 + z2) / 2);
      rail.rotation.y = angle;
      group.add(rail);
    }
    const posts = Math.max(2, Math.round(len / 4));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.22), railMat);
      post.position.set(x1 + dx * t, 0.75, z1 + dz * t);
      post.castShadow = true;
      group.add(post);
    }
    // Collider: cienki prostokąt wzdłuż linii (płoty są osiowe w tym świecie).
    if (Math.abs(dx) > Math.abs(dz)) {
      colliders.push({ type: 'rect', x: (x1 + x2) / 2, z: z1, hw: len / 2, hd: 0.4 });
    } else {
      colliders.push({ type: 'rect', x: x1, z: (z1 + z2) / 2, hw: 0.4, hd: len / 2 });
    }
  }

  // ---------- Ogródki działkowe ----------
  {
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 });
    const plots = [
      [-104, 100], [-92, 112], [-84, 98],
      [-104, 112], [-84, 110], [-94, 96],
    ];
    for (const [px, pz] of plots) {
      const soil = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 4), soilMat);
      soil.position.set(px, 0.15, pz);
      soil.receiveShadow = true;
      group.add(soil);
    }
    const shed = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 3), mat(0x6a8a4a));
    shed.position.set(-78, 1.5, 104);
    shed.castShadow = true;
    group.add(shed);
    colliders.push({ type: 'rect', x: -78, z: 104, hw: 2, hd: 1.5 });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 1.6),
      new THREE.MeshBasicMaterial({ map: makeTextTexture('ROD "RELAKS"', { font: 'bold 52px "Segoe UI", sans-serif', bg: '#2c4a1d', fg: '#ffffff' }) })
    );
    sign.position.set(-94, 2.6, 88);
    group.add(sign);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 6), mat(0x888888));
    sp.position.set(-94, 1.3, 88.1);
    group.add(sp);
  }

  // ---------- Drzewa ----------
  const treeSpots = [
    [-26, -38], [26, -40], [34, 34], [-34, 34], [60, 34], [64, -2],
    [22, 60], [-22, 60], [10, 100], [-12, 118], [12, 130], [-10, 86],
    [30, -70], [-2, -70], [30, -100], [-4, -108], [-30, -60], [-56, -30],
    [-60, 44], [-66, 6], [-120, 70], [-70, 80], [-118, 100], [-60, 110],
    [70, -40], [90, -44], [70, 6], [96, 6], [120, 10], [50, -120],
    [-80, -80], [-110, -50], [60, 70], [90, 50], [120, 60], [150, 20],
    [170, -60], [-160, -30], [-170, 60], [60, 130], [100, 110], [-40, 110],
  ];
  treeSpots.forEach(([x, z], i) => {
    const tree = makeTree(i % 3 === 0);
    tree.position.set(x, 0, z);
    tree.rotation.y = (i * 2.39996) % (Math.PI * 2);
    group.add(tree);
    colliders.push({ type: 'circle', x, z, r: 0.9 });
  });

  function makeTree(conifer) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, conifer ? 2 : 2.6, 7), mat(0x6a4a30));
    trunk.position.y = conifer ? 1 : 1.3;
    trunk.castShadow = true;
    t.add(trunk);
    if (conifer) {
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 8), mat(0x2f6033));
      c1.position.y = 3.3;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.8, 8), mat(0x37703b));
      c2.position.y = 5.2;
      c1.castShadow = c2.castShadow = true;
      t.add(c1, c2);
    } else {
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 9, 7), mat(0x4d8a3d));
      s1.position.y = 3.7;
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), mat(0x5d9a48));
      s2.position.set(1.1, 4.5, 0.4);
      s1.castShadow = s2.castShadow = true;
      t.add(s1, s2);
    }
    return t;
  }

  // ---------- Latarnie ----------
  const lampSpots = [
    [5, 40], [-5, 70], [5, 100], [-5, 130],
    [19, -40], [9, -70], [19, -100],
    [40, -14], [70, -14], [100, -14],
    [-40, 24], [-70, 24], [-100, 24],
    [-28, -28], [28, 28], [28, -28], [-28, 28],
  ];
  for (const [x, z] of lampSpots) {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5, 6), mat(0x3c4248));
    pole.position.y = 2.5;
    pole.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffd87f, emissiveIntensity: 0.7 })
    );
    head.position.y = 5.1;
    lamp.add(pole, head);
    lamp.position.set(x, 0, z);
    group.add(lamp);
    colliders.push({ type: 'circle', x, z, r: 0.5 });
  }

  // ---------- Ławki na rynku ----------
  for (const [x, z, ry] of [[-14, 18, 0.3], [14, 18, -0.3], [-14, -16, 2.8], [16, -14, -2.6]]) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.8), mat(0x8a5a3a));
    seat.position.y = 0.55;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 0.14), mat(0x8a5a3a));
    back.position.set(0, 1.05, -0.36);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.55, 0.7), mat(0x3c4248));
    legL.position.set(-1.1, 0.27, 0);
    const legR = legL.clone();
    legR.position.x = 1.1;
    bench.add(seat, back, legL, legR);
    bench.position.set(x, 0, z);
    bench.rotation.y = ry;
    seat.castShadow = true;
    group.add(bench);
    colliders.push({ type: 'circle', x, z, r: 1.3 });
  }

  // ---------- Chmury ----------
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
  const clouds = [];
  for (let i = 0; i < 7; i++) {
    const cloud = new THREE.Group();
    const n = 3 + (i % 3);
    for (let j = 0; j < n; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(5 + (j % 3) * 2.4, 8, 6), cloudMat);
      puff.position.set(j * 6 - n * 2.4, (j % 2) * 1.6, ((j * 7) % 5) - 2);
      puff.scale.y = 0.55;
      cloud.add(puff);
    }
    cloud.position.set(-260 + i * 85, 64 + (i % 3) * 9, -180 + i * 55);
    group.add(cloud);
    clouds.push(cloud);
  }
  animated.push((dt) => {
    for (const c of clouds) {
      c.position.x += dt * 2.2;
      if (c.position.x > 290) c.position.x = -290;
    }
  });

  // ---------- Granice świata ----------
  const B = 230;
  colliders.push(
    { type: 'rect', x: 0, z: -B - 10, hw: B + 30, hd: 10 },
    { type: 'rect', x: 0, z: B + 10, hw: B + 30, hd: 10 },
    { type: 'rect', x: -B - 10, z: 0, hw: 10, hd: B + 30 },
    { type: 'rect', x: B + 10, z: 0, hw: 10, hd: B + 30 },
  );

  scene.add(group);

  return {
    group,
    colliders,
    helicopter,
    locations: {
      start: { x: 0, z: 168, yaw: Math.PI },
      rynekZone: { x: 0, z: 14, r: 11 },
      krysia: { x: 7, z: 9 },
      mietek: { x: -16, z: 19 },
      heniek: { x: 108, z: -12 },
      pzlGate: { x: 110, z: -18 },
      dzialki: { x: -94, z: 104 },
      airportZone: { x: 10, z: -131, r: 10 },
      heliBase: { x: 30, y: 0, z: -138 },
      airportCenter: { x: 10, z: -135 },
    },
    applesSpots: [[-10, -10], [13, -15], [21, 9], [-23, 12], [6, 26]],
    carrotSpots: [[-104, 100], [-92, 112], [-84, 98]],
    update(dt, t) {
      for (const fn of animated) fn(dt, t);
    },
  };
}

/** Low-poly śmigłowiec w barwach PZL Sokół. */
function buildHelicopter() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xeef0f2, roughness: 0.4, metalness: 0.15 });
  const red = new THREE.MeshStandardMaterial({ color: 0xc23b2e, roughness: 0.45, metalness: 0.1 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23282e, roughness: 0.6 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x6db4d9, roughness: 0.15, metalness: 0.4 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.3, 2.2), white);
  body.position.y = 2;
  body.castShadow = true;
  g.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.5, 2.25), red);
  stripe.position.y = 1.6;
  g.add(stripe);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 2), glass);
  nose.position.set(3.1, 2, 0);
  nose.castShadow = true;
  g.add(nose);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.6, 0.5), white);
  tail.position.set(-4.6, 2.5, 0);
  tail.castShadow = true;
  g.add(tail);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.8, 0.3), red);
  fin.position.set(-6.7, 3.3, 0);
  g.add(fin);

  // Płozy.
  for (const s of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 0.2), dark);
    skid.position.set(0.3, 0.25, s * 1.1);
    g.add(skid);
    for (const xo of [-1.3, 1.6]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), dark);
      strut.position.set(xo, 0.75, s * 1.05);
      g.add(strut);
    }
  }

  // Wirnik główny.
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.7, 8), dark);
  hub.position.set(0.4, 3.45, 0);
  g.add(hub);
  const mainRotor = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.08, 0.42), dark);
    blade.position.x = 3.5;
    const arm = new THREE.Group();
    arm.rotation.y = (i / 4) * Math.PI * 2;
    arm.add(blade);
    mainRotor.add(arm);
  }
  mainRotor.position.set(0.4, 3.85, 0);
  g.add(mainRotor);

  // Wirnik ogonowy.
  const tailRotor = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.2), dark);
    blade.position.x = 0.65;
    const arm = new THREE.Group();
    arm.rotation.z = (i / 3) * Math.PI * 2;
    arm.add(blade);
    tailRotor.add(arm);
  }
  tailRotor.position.set(-6.7, 2.6, 0.35);
  g.add(tailRotor);

  return { group: g, mainRotor, tailRotor };
}
