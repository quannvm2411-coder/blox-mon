import * as THREE from 'three';
import { FORGOTTEN_ISLAND_POS } from '../data/gameData';

export interface ForgottenGravityVisuals {
  center: THREE.Vector3;
  floatingRocks: THREE.Mesh[];
  auraSphere: THREE.Mesh;
  auraRings: THREE.Mesh[];
  manGroup: THREE.Group;
  mistGroup: THREE.Group;
}

export interface Sea1BuilderDeps {
  world: THREE.Group;
  flags: THREE.Mesh[];
  gears: THREE.Mesh[];
  snowCrystals: THREE.Mesh[];
  sandMat: THREE.Material;
  grassMat: THREE.Material;
  stoneMat: THREE.Material;
  marbleMat: THREE.Material;
  goldMat: THREE.Material;
  brassMat: THREE.Material;
  darkSteelMat: THREE.Material;
  addShoreFoam: (cx: number, cz: number, innerR: number, outerR: number) => void;
  createDock: (withCrates?: boolean) => THREE.Group;
  createPalm: (scale: number) => THREE.Group;
  createJungleTree: (scale: number) => THREE.Group;
  createSnowPine: (scale: number) => THREE.Group;
  createWoodTex: () => THREE.CanvasTexture;
}

export function buildSea1AndForgottenWorld(deps: Sea1BuilderDeps): ForgottenGravityVisuals {
  const {
    world,
    flags,
    gears,
    snowCrystals,
    sandMat,
    grassMat,
    stoneMat,
    marbleMat,
    goldMat,
    brassMat,
    darkSteelMat,
    addShoreFoam,
    createDock,
    createPalm,
    createJungleTree,
    createSnowPine,
    createWoodTex,
  } = deps;

  const woodTex = createWoodTex();
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.86 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x2d1c10, map: woodTex, roughness: 0.94 });
  const redTileMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.68 });
  const marineBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
  const marineWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.22,
  });
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

  // ==================== 1. ĐẢO KHỞI ĐẦU (340, 120) ====================
  {
    const g = new THREE.Group();
    g.position.set(340, 0, 120);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(46, 51, 4.4, 24), sandMat);
    beach.position.y = 0.05;
    beach.receiveShadow = true;
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(36, 38, 3.2, 22), grassMat);
    grass.position.y = 1.65;
    grass.receiveShadow = true;

    // Classic Windmill Tower (Cối xay gió)
    const millTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 13, 12), marineWhiteMat);
    millTower.position.set(16, 9.6, -10);
    millTower.castShadow = true;
    const millRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 3.6, 12), redTileMat);
    millRoof.position.set(16, 17.8, -10);
    const bladeHub = new THREE.Group();
    bladeHub.position.set(16, 14.5, -6.2);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 0.14), woodMat);
      blade.position.set(Math.cos((b * Math.PI) / 2) * 3.1, Math.sin((b * Math.PI) / 2) * 3.1, 0);
      blade.rotation.z = (b * Math.PI) / 2 + Math.PI / 2;
      bladeHub.add(blade);
    }
    gears.push(bladeHub as unknown as THREE.Mesh);
    g.add(millTower, millRoof, bladeHub);

    // Starter Village Huts
    for (const [hx, hz] of [[-12, -12], [-18, 12], [12, 16]]) {
      const hut = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 5.5), marineWhiteMat);
      hut.position.set(hx, 5.2, hz);
      hut.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.8, 4), redTileMat);
      roof.position.set(hx, 8.6, hz);
      roof.rotation.y = Math.PI / 4;
      g.add(hut, roof);
    }
    for (const [px, pz] of [[-24, -4], [24, 6], [6, -24], [-6, 24]]) {
      const p = createPalm(0.95);
      p.position.set(px, 3.1, pz);
      g.add(p);
    }

    const dock = createDock(true);
    dock.position.set(-44, 0, 0);
    dock.rotation.y = -Math.PI / 2;
    g.add(beach, grass, dock);
    world.add(g);
    addShoreFoam(340, 120, 46.5, 52.5);
  }

  // ==================== 2. RỪNG RẬM JUNGLE (520, -40) ====================
  {
    const g = new THREE.Group();
    g.position.set(520, 0, -40);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(54, 59, 4.4, 24), sandMat);
    beach.position.y = 0.05;
    beach.receiveShadow = true;
    const jungleFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(42, 44, 3.6, 22),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.86 }),
    );
    jungleFloor.position.y = 1.7;
    jungleFloor.receiveShadow = true;

    // Ancient Jungle Stone Temple Ruins + Glowing Emerald Crystal
    const ruinBase = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 14), stoneMat);
    ruinBase.position.set(16, 4.5, -14);
    for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.5, 1.4), stoneMat);
      pil.position.set(16 + ox, 8.2, -14 + oz);
      pil.castShadow = true;
      g.add(pil);
    }
    const emerald = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.5, 0),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    emerald.position.set(16, 8.8, -14);
    snowCrystals.push(emerald);
    g.add(ruinBase, emerald);

    for (const [tx, tz, sc] of [
      [-18, -18, 1.15],
      [-26, 12, 1.05],
      [2, -26, 1.2],
      [28, 12, 1.1],
      [-8, 24, 1.0],
      [14, 26, 0.95],
    ] as Array<[number, number, number]>) {
      const jt = createJungleTree(sc);
      jt.position.set(tx, 3.3, tz);
      g.add(jt);
    }

    // Secret Underground Crypt for CDK Master Oden at local (-16, 1.6, -(-28)) -> local (-16, 1.6, 28) -> world (504, -12)
    const cryptStoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
    const cryptFloor = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.8, 1.0, 14), cryptStoneMat);
    cryptFloor.position.set(-16, 1.1, 28);
    cryptFloor.receiveShadow = true;
    const cryptRim = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.55, 6, 16, Math.PI * 1.45), cryptStoneMat);
    cryptRim.rotation.x = Math.PI / 2;
    cryptRim.rotation.z = Math.PI * 0.72;
    cryptRim.position.set(-16, 3.1, 28);
    for (let s = 0; s < 5; s++) {
      const tS = s / 4;
      const step = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.5, 1.6), cryptStoneMat);
      step.position.set(-16, THREE.MathUtils.lerp(3.25, 1.45, tS), THREE.MathUtils.lerp(17.5, 23.5, tS));
      g.add(step);
    }
    const cryptGlow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshBasicMaterial({ color: 0xe879f9 }),
    );
    cryptGlow.position.set(-16, 4.2, 33.5);
    g.add(cryptFloor, cryptRim, cryptGlow);

    const dock = createDock(false);
    dock.position.set(-52, 0, 0);
    dock.rotation.y = -Math.PI / 2;
    g.add(beach, jungleFloor, dock);
    world.add(g);
    addShoreFoam(520, -40, 54.5, 61.0);
  }

  // ==================== 3. LÀNG HẢI TẶC (-360, 110) ====================
  {
    const g = new THREE.Group();
    g.position.set(-360, 0, 110);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(54, 59, 4.4, 24), sandMat);
    beach.position.y = 0.05;
    beach.receiveShadow = true;
    const townFloor = new THREE.Mesh(new THREE.CylinderGeometry(42, 44, 3.5, 22), stoneMat);
    townFloor.position.y = 1.65;
    townFloor.receiveShadow = true;

    // Bobby's Red & White Circus Tent
    const tentBase = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.5, 6.0, 12),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 }),
    );
    tentBase.position.set(-24, 6.4, -14);
    const tentTop = new THREE.Mesh(
      new THREE.ConeGeometry(9.6, 7.5, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }),
    );
    tentTop.position.set(-24, 13.0, -14);
    g.add(tentBase, tentTop);

    // Pirate Village Town Buildings
    for (const [bx, bz, col] of [
      [-10, -24, 0x991b1b],
      [-22, 16, 0x78350f],
      [10, 22, 0x475569],
    ] as Array<[number, number, number]>) {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 6.2, 7.0),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }),
      );
      b.position.set(bx, 6.4, bz);
      b.castShadow = true;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.2, 4), redTileMat);
      rf.position.set(bx, 11.0, bz);
      rf.rotation.y = Math.PI / 4;
      g.add(b, rf);
    }

    const dock = createDock(true);
    dock.position.set(52, 0, 0);
    dock.rotation.y = Math.PI / 2;
    g.add(beach, townFloor, dock);
    world.add(g);
    addShoreFoam(-360, 110, 54.5, 61.0);
  }

  // ==================== 4. SA MẠC DESERT (640, 320) ====================
  {
    const g = new THREE.Group();
    g.position.set(640, 0, 320);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(58, 63, 4.4, 24), sandMat);
    base.position.y = 0.05;
    base.receiveShadow = true;
    const dune = new THREE.Mesh(new THREE.CylinderGeometry(44, 46, 3.6, 22), sandMat);
    dune.position.y = 1.7;
    dune.receiveShadow = true;

    // 2 Sandstone Pyramids
    const pyrMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
    const pyr1 = new THREE.Mesh(new THREE.ConeGeometry(15, 22, 4), pyrMat);
    pyr1.position.set(20, 14.2, -16);
    pyr1.rotation.y = Math.PI / 4;
    pyr1.castShadow = true;
    const pyr2 = new THREE.Mesh(new THREE.ConeGeometry(10, 15, 4), pyrMat);
    pyr2.position.set(16, 10.8, 22);
    pyr2.rotation.y = Math.PI / 4;
    pyr2.castShadow = true;

    // Desert Oasis Pool + Palms
    const oasis = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 8.5, 0.35, 18),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.15, metalness: 0.25 }),
    );
    oasis.position.set(-14, 3.4, 14);
    for (const [px, pz] of [[-22, 12], [-8, 22], [-18, -16]]) {
      const p = createPalm(1.0);
      p.position.set(px, 3.4, pz);
      g.add(p);
    }

    const dock = createDock(false);
    dock.position.set(-56, 0, 0);
    dock.rotation.y = -Math.PI / 2;
    g.add(base, dune, pyr1, pyr2, oasis, dock);
    world.add(g);
    addShoreFoam(640, 320, 58.5, 65.5);
  }

  // ==================== 5. LÀNG TUYẾT FROZEN (-620, -260) ====================
  {
    const g = new THREE.Group();
    g.position.set(-620, 0, -260);
    const iceBase = new THREE.Mesh(new THREE.CylinderGeometry(56, 61, 4.5, 24), iceMat);
    iceBase.position.y = 0.05;
    iceBase.receiveShadow = true;
    const snowDeck = new THREE.Mesh(new THREE.CylinderGeometry(44, 46, 3.8, 22), snowMat);
    snowDeck.position.y = 1.9;
    snowDeck.receiveShadow = true;

    // Yeti Ice Cavern Peak + Crystals
    const icePeak = new THREE.Mesh(new THREE.ConeGeometry(14, 24, 7), iceMat);
    icePeak.position.set(-24, 15, 0);
    icePeak.castShadow = true;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), iceMat);
      cr.position.set(Math.cos(a) * 28, 5.5, Math.sin(a) * 28);
      snowCrystals.push(cr);
      g.add(cr);
    }

    // Igloos + Snow Pines
    for (const [ix, iz] of [[12, -16], [16, 16]]) {
      const igloo = new THREE.Mesh(
        new THREE.SphereGeometry(4.8, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        snowMat,
      );
      igloo.position.set(ix, 3.6, iz);
      g.add(igloo);
    }
    for (const [px, pz, sc] of [[-12, -26, 1.1], [24, -4, 1.05], [-8, 26, 1.15]] as Array<[number, number, number]>) {
      const pine = createSnowPine(sc);
      pine.position.set(px, 3.7, pz);
      g.add(pine);
    }

    // Deep Ice Cave Arch for Death Step Master at local (-22, 3.8, -28) -> world (-642, -288)
    const caveGroup = new THREE.Group();
    caveGroup.position.set(-22, 3.8, -28);
    caveGroup.rotation.y = 0.4;
    for (const sx of [-3.4, 3.4]) {
      const wall = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8.2, 6), iceMat);
      wall.position.set(sx, 3.6, -1.2);
      caveGroup.add(wall);
    }
    const caveRoof = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.0, 5.2), iceMat);
    caveRoof.position.set(0, 6.2, -1.6);
    const emberTorch = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    emberTorch.position.set(0, 5.1, 0.8);
    caveGroup.add(caveRoof, emberTorch);
    g.add(caveGroup);

    const dock = createDock(false);
    dock.position.set(54, 0, 0);
    dock.rotation.y = Math.PI / 2;
    g.add(iceBase, snowDeck, icePeak, dock);
    world.add(g);
    addShoreFoam(-620, -260, 56.5, 63.5);
  }

  // ==================== 6. PHÁO ĐÀI HẢI QUÂN (-560, 420) ====================
  {
    const g = new THREE.Group();
    g.position.set(-560, 0, 420);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(62, 67, 4.8, 24), stoneMat);
    base.position.y = 0.05;
    base.receiveShadow = true;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(48, 50, 4.0, 22), marineWhiteMat);
    deck.position.y = 2.0;
    deck.receiveShadow = true;

    // Marine Citadel Keep & Watchtowers
    const citadel = new THREE.Mesh(new THREE.BoxGeometry(20, 16, 16), marineWhiteMat);
    citadel.position.set(-22, 11.5, 0);
    citadel.castShadow = true;
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(21, 2.2, 17), marineBlueMat);
    roofTrim.position.set(-22, 19.6, 0);
    g.add(citadel, roofTrim);

    for (const [tx, tz] of [[-32, -16], [-32, 16], [10, -28], [10, 28]]) {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 14, 10), marineWhiteMat);
      tw.position.set(tx, 10.5, tz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 3.2, 10), marineBlueMat);
      cap.position.set(tx, 19.0, tz);
      g.add(tw, cap);
    }

    const marineFlag = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.4, 0.15), marineBlueMat);
    marineFlag.position.set(-22, 23.5, 0);
    flags.push(marineFlag);
    g.add(marineFlag);

    const dock = createDock(true);
    dock.position.set(60, 0, 0);
    dock.rotation.y = Math.PI / 2;
    g.add(base, deck, dock);
    world.add(g);
    addShoreFoam(-560, 420, 62.5, 69.5);
  }

  // ==================== 7. ĐẢO TRÊN TRỜI SKYLANDS (540, -540) ====================
  {
    const g = new THREE.Group();
    g.position.set(540, 0, -540);

    // Sea-level dock (-48, 48) facing SW toward central sea
    const seaReef = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 4.0, 16), cloudMat);
    seaReef.position.set(-48, 0.05, 48);
    const dock = createDock(false);
    dock.position.set(-48, 0, 48);
    dock.rotation.y = Math.atan2(-0.71, 0.71);
    g.add(seaReef, dock);

    // Sloped Golden-Cloud Stairway Bridge rising from dock (-48, 1.75, 48) up to plateau (-22, 26, 22)
    const steps = 18;
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const sx = THREE.MathUtils.lerp(-47, -21, t);
      const sz = THREE.MathUtils.lerp(47, 21, t);
      const sy = THREE.MathUtils.lerp(1.75, 26.0, t);
      const step = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.4, 3.2), s % 3 === 0 ? goldMat : cloudMat);
      step.position.set(sx, sy - 0.65, sz);
      step.rotation.y = Math.atan2(-0.71, 0.71);
      step.receiveShadow = true;
      g.add(step);
    }

    // Elevated Cloud Island Plateau (y = 26)
    const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(52, 46, 5.2, 28), cloudMat);
    skyDeck.position.y = 23.4;
    skyDeck.receiveShadow = true;
    const bellMound = new THREE.Mesh(new THREE.CylinderGeometry(20, 22, 3.2, 20), marbleMat);
    bellMound.position.set(14, 26.0, -14);
    bellMound.receiveShadow = true;

    // Fluffy underside cloud puffs
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(9.2, 10, 8), cloudMat);
      puff.scale.set(1.4, 0.6, 1.4);
      puff.position.set(Math.cos(a) * 44, 21.0, Math.sin(a) * 44);
      g.add(puff);
    }

    // Giant Shandian Golden Bell Tower (Chuông Vàng)
    for (const [ox, oz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 18, 10), goldMat);
      pil.position.set(14 + ox, 36.5, -14 + oz);
      g.add(pil);
    }
    const bellBeam = new THREE.Mesh(new THREE.BoxGeometry(19, 1.8, 19), goldMat);
    bellBeam.position.set(14, 46.2, -14);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5.2, 6.5, 16), goldMat);
    bell.position.set(14, 41.2, -14);
    g.add(skyDeck, bellMound, bellBeam, bell);

    // Highest Sky Summit Sanctuary for TTK Master at local (-24, 38, -24) -> world (516, -564)
    const summitDeck = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.2, 2.2, 16), marbleMat);
    summitDeck.position.set(-24, 36.9, -24);
    summitDeck.receiveShadow = true;
    const summitRing = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.28, 6, 20), goldMat);
    summitRing.rotation.x = Math.PI / 2;
    summitRing.position.set(-24, 38.05, -24);
    for (let s = 0; s < 10; s++) {
      const tS = (s + 0.5) / 10;
      const sx = THREE.MathUtils.lerp(-12, -24, tS);
      const sz = THREE.MathUtils.lerp(-12, -24, tS);
      const sy = THREE.MathUtils.lerp(26.0, 38.0, tS);
      const stair = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 2.4), s % 2 === 0 ? goldMat : cloudMat);
      stair.position.set(sx, sy - 0.6, sz);
      stair.rotation.y = Math.PI / 4;
      g.add(stair);
    }
    g.add(summitDeck, summitRing);

    world.add(g);
    addShoreFoam(540 - 48, -540 + 48, 11.5, 15.5);
  }

  // ==================== 8. NHÀ TÙ IMPEL DOWN (280, 620) ====================
  {
    const g = new THREE.Group();
    g.position.set(280, 0, 620);
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
    const ironBarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(62, 67, 4.6, 24), darkStoneMat);
    base.position.y = 0.05;
    base.receiveShadow = true;
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(48, 50, 3.8, 22), stoneMat);
    deck.position.y = 1.7;
    deck.receiveShadow = true;

    // Central Prison Fortress Block + Iron Cell Bars
    const keep = new THREE.Mesh(new THREE.BoxGeometry(24, 18, 16), darkStoneMat);
    keep.position.set(0, 12.2, 22);
    keep.castShadow = true;
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 8, 6), ironBarMat);
      bar.position.set(i * 2.5, 7.6, 13.7);
      g.add(bar);
    }
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    beacon.position.set(0, 34.5, 30);

    // Highest Impel Down Tower Platform at local (0, 28, 30) -> world (280, 650) + West Stair Ramp
    const towerDeck = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 7.2, 14), darkStoneMat);
    towerDeck.position.set(0, 24.4, 30);
    towerDeck.receiveShadow = true;
    const bloodHalo = new THREE.Mesh(
      new THREE.TorusGeometry(7.4, 0.22, 6, 20),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    bloodHalo.rotation.x = Math.PI / 2;
    bloodHalo.position.set(0, 28.05, 30);
    for (let s = 0; s < 14; s++) {
      const tS = (s + 0.5) / 14;
      const stair = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.3, 2.2), darkStoneMat);
      stair.position.set(-11.5, THREE.MathUtils.lerp(3.6, 28.0, tS) - 0.65, THREE.MathUtils.lerp(6, 30, tS));
      g.add(stair);
    }

    // Gloomy Rear Graveyard Peninsula behind Impel Down for Hallow Scythe at local (0, 3.6, 56) -> world (280, 676)
    const graveBridge = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 16), darkStoneMat);
    graveBridge.position.set(0, 1.8, 42);
    const graveIsland = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 18.5, 4.2, 18), darkStoneMat);
    graveIsland.position.set(0, 1.5, 56);
    graveIsland.receiveShadow = true;
    const soulLanternMat = new THREE.MeshBasicMaterial({ color: 0xa855f7 });
    for (const [tx, tz] of [[-8, 52], [8, 52], [-10, 60], [10, 60], [-5, 65], [5, 65]]) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.8, 0.55), stoneMat);
      stone.position.set(tx, 5.0, tz);
      stone.rotation.z = (tx > 0 ? 1 : -1) * 0.1;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), soulLanternMat);
      orb.position.set(tx, 6.9, tz);
      g.add(stone, orb);
    }

    const dock = createDock(false);
    dock.position.set(0, 0, -60);
    dock.rotation.y = Math.PI;
    g.add(base, deck, keep, towerDeck, bloodHalo, graveBridge, graveIsland, beacon, dock);
    world.add(g);
    addShoreFoam(280, 620, 62.5, 69.5);
  }

  // ==================== 9. ĐẤU TRƯỜNG LA MÃ COLOSSEUM (-260, 620) ====================
  {
    const g = new THREE.Group();
    g.position.set(-260, 0, 620);
    const travertineMat = new THREE.MeshStandardMaterial({ color: 0xe7d3b0, roughness: 0.78 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(58, 63, 4.6, 28), stoneMat);
    base.position.y = 0.05;
    base.receiveShadow = true;
    const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(44, 46, 3.6, 28), sandMat);
    arenaFloor.position.y = 1.8;
    arenaFloor.receiveShadow = true;

    // Circular Tiered Colosseum Ring Wall with Open North Archway
    const segments = 16;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      // Leave wide north opening near dock (z < 0 in local space -> angle near -PI/2)
      const wz = Math.sin(a);
      const wx = Math.cos(a);
      if (wz < -0.78 && Math.abs(wx) < 0.62) continue;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(9.2, 12.5, 4.2), travertineMat);
      wall.position.set(wx * 36, 9.6, wz * 36);
      wall.rotation.y = -a + Math.PI / 2;
      wall.castShadow = true;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 14.5, 8), marbleMat);
      col.position.set(wx * 33.5, 10.6, wz * 33.5);
      g.add(wall, col);
    }

    const dock = createDock(false);
    dock.position.set(0, 0, -56);
    dock.rotation.y = Math.PI;
    g.add(base, arenaFloor, dock);
    world.add(g);
    addShoreFoam(-260, 620, 58.5, 65.5);
  }

  // ==================== 10. THÀNH PHỐ ĐÀI PHUN NƯỚC (740, -180) ====================
  {
    const g = new THREE.Group();
    g.position.set(740, 0, -180);
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
    const waterJetMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(62, 67, 4.6, 24), stoneMat);
    base.position.y = 0.05;
    base.receiveShadow = true;
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(48, 50, 3.8, 24), plazaMat);
    plaza.position.y = 1.9;
    plaza.receiveShadow = true;

    // Grand Central Water Fountain Monument
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.5, 2.2, 20), marbleMat);
    basin.position.y = 4.6;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 0.4, 20), waterJetMat);
    pool.position.y = 5.6;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.8, 12, 12), marbleMat);
    spire.position.y = 10.8;
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.4, 7.5, 12, 1, true), waterJetMat);
    jet.position.y = 17.5;

    // Galley Shipyard Halls
    for (const [bx, bz] of [[24, -22], [24, 22]]) {
      const hall = new THREE.Mesh(new THREE.BoxGeometry(12, 8.5, 10), marineWhiteMat);
      hall.position.set(bx, 8.0, bz);
      hall.castShadow = true;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(9.2, 4.0, 4), brassMat);
      rf.position.set(bx, 14.2, bz);
      rf.rotation.y = Math.PI / 4;
      g.add(hall, rf);
    }

    // Hidden Waterfall Grotto for Godhuman Master at local (-24, 3.8, -34) -> world (716, -214)
    const grottoCliff = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.8, 11.5, 10), stoneMat);
    grottoCliff.position.set(-27, 9.2, -38);
    const waterfallCurtain = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 10.2, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }),
    );
    waterfallCurtain.position.set(-22, 8.8, -37.5);
    waterfallCurtain.rotation.y = 0.65;
    const grottoPool = new THREE.Mesh(
      new THREE.CylinderGeometry(5.4, 5.4, 0.35, 16),
      waterJetMat,
    );
    grottoPool.position.set(-23.5, 3.9, -34);
    g.add(grottoCliff, waterfallCurtain, grottoPool);

    const dock = createDock(true);
    dock.position.set(-60, 0, 0);
    dock.rotation.y = -Math.PI / 2;
    g.add(base, plaza, basin, pool, spire, jet, dock);
    world.add(g);
    addShoreFoam(740, -180, 62.5, 69.5);
  }

  // ==================== 10B. BÃI ĐÁ SAN HÔ BIỂN SÂU SEA 4 (160, 175) ====================
  {
    const reef = new THREE.Group();
    reef.position.set(160, 0, 175);
    const reefRock = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 16.5, 5.2, 18), stoneMat);
    reefRock.position.y = 0.0;
    reefRock.receiveShadow = true;
    const coralMatA = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.65, roughness: 0.4 });
    const coralMatB = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.55, roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 6), i % 2 === 0 ? coralMatA : coralMatB);
      spire.position.set(Math.cos(ang) * 10.5, 3.8, Math.sin(ang) * 10.5);
      reef.add(spire);
    }
    reef.add(reefRock);
    world.add(reef);
    addShoreFoam(160, 175, 14.0, 17.5);
  }

  // ==================== 11. ĐẢO HOANG BỊ LÃNG QUÊN (-980, 880) ====================
  // STRICT RULE: NO monsters, NO NPCs, NO treasure chests, NO lush trees, NO extra buildings!
  // ONLY barren gloomy ground + 1 dilapidated wooden house + 1 chained Gravity Man inside!
  const fx = FORGOTTEN_ISLAND_POS.x;
  const fz = FORGOTTEN_ISLAND_POS.z;
  const fy = FORGOTTEN_ISLAND_POS.y;
  const forgottenGroup = new THREE.Group();
  forgottenGroup.position.set(fx, 0, fz);

  const ashGroundMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.96 });
  const barrenRimMat = new THREE.MeshStandardMaterial({ color: 0x14151b, roughness: 0.98 });
  const fShore = new THREE.Mesh(new THREE.CylinderGeometry(54, 60, 4.2, 24), barrenRimMat);
  fShore.position.y = 0.0;
  fShore.receiveShadow = true;
  const fPlateau = new THREE.Mesh(new THREE.CylinderGeometry(44, 46, 3.6, 22), ashGroundMat);
  fPlateau.position.y = 0.6; // top at y = 2.4
  fPlateau.receiveShadow = true;

  // Weathered old dock pointing NE toward open sea (dockX: -940, dockZ: 842)
  const fDock = createDock(false);
  fDock.position.set(40, 0, -38);
  fDock.rotation.y = Math.atan2(0.71, -0.71);
  forgottenGroup.add(fShore, fPlateau, fDock);

  // Thick enveloping atmospheric mist rings surrounding Forgotten Island
  const mistGroup = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let m = 0; m < 3; m++) {
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(62 + m * 14, 66 + m * 14, 24 + m * 8, 24, 1, true),
      mistMat,
    );
    wall.position.y = 10 + m * 3;
    mistGroup.add(wall);
  }
  forgottenGroup.add(mistGroup);

  // SINGLE OLD DILAPIDATED WOODEN HOUSE AT CENTER (local 0, 2.4, 0)
  // Wide open doorway toward NE (facing player spawn / dock) so player walks right inside smoothly!
  const cabin = new THREE.Group();
  cabin.position.set(0, fy, 0);
  cabin.rotation.y = Math.atan2(0.71, -0.71); // Front doorway faces NE (+X, -Z in world)

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.25, 11.6), darkWoodMat);
  cabinFloor.position.y = 0.12;
  cabinFloor.receiveShadow = true;
  cabin.add(cabinFloor);

  // 4 corner timber posts
  for (const px of [-5.5, 5.5]) {
    for (const pz of [-5.5, 5.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 0.45), darkWoodMat);
      post.position.set(px, 3.6, pz);
      post.castShadow = true;
      cabin.add(post);
    }
  }
  // Back wall & left/right slatted dilapidated walls (with gaps & crooked planks)
  for (let i = 0; i < 6; i++) {
    const backPlank = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.95, 0.24), darkWoodMat);
    backPlank.position.set(0, 0.8 + i * 1.12, -5.5);
    backPlank.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.025;
    cabin.add(backPlank);

    if (i !== 2) {
      const leftPlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 11.0), darkWoodMat);
      leftPlank.position.set(-5.5, 0.8 + i * 1.12, 0);
      leftPlank.rotation.x = (i % 2 === 0 ? -1 : 1) * 0.02;
      const rightPlank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 11.0), darkWoodMat);
      rightPlank.position.set(5.5, 0.8 + i * 1.12, 0);
      rightPlank.rotation.x = (i % 2 === 0 ? 1 : -1) * 0.02;
      cabin.add(leftPlank, rightPlank);
    }
  }
  // Front side wall panels leaving wide 4.8m open doorway in center
  for (const side of [-1, 1]) {
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 0.28), darkWoodMat);
    frontWall.position.set(side * 4.0, 3.2, 5.5);
    cabin.add(frontWall);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 0.36), darkWoodMat);
  lintel.position.set(0, 6.65, 5.5);
  cabin.add(lintel);

  // Slanted broken roof rafters + weathered roof slats
  for (const side of [-1, 1]) {
    const roofHalf = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 12.6), darkWoodMat);
    roofHalf.position.set(side * 2.9, 8.2, 0);
    roofHalf.rotation.z = -side * 0.42;
    roofHalf.castShadow = true;
    cabin.add(roofHalf);
  }
  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 11.6), darkWoodMat);
  ceilingBeam.position.set(0, 8.6, 0);
  cabin.add(ceilingBeam);

  // ==================== CHAINED MYSTERIOUS GRAVITY MAN INSIDE CABIN ====================
  const manGroup = new THREE.Group();
  manGroup.position.set(0, 1.45, 0); // Levitating kneeling in center of room

  const robeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const cowlMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.85 });
  const skinShadowMat = new THREE.MeshStandardMaterial({ color: 0xc29b82, roughness: 0.72 });

  // Kneeling / hovering torso & bent legs
  const manTorso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.18, 0.55), robeMat);
  manTorso.position.y = 0.25;
  const manHead = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), skinShadowMat);
  manHead.position.set(0, 1.1, 0.06);
  manHead.rotation.x = 0.25; // bowed head
  const blindfold = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.18, 16), cowlMat);
  blindfold.position.set(0, 1.13, 0.06);
  const cloakHood = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
    cowlMat,
  );
  cloakHood.position.set(0, 1.16, 0.02);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.55, 6, 10), robeMat);
    leg.position.set(side * 0.28, -0.45, 0.22);
    leg.rotation.x = Math.PI * 0.38;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.68, 6, 10), robeMat);
    arm.position.set(side * 0.72, 0.22, 0.18);
    arm.rotation.z = side * 0.52;
    arm.rotation.x = -0.35;
    manGroup.add(leg, arm);
  }
  manGroup.add(manTorso, manHead, blindfold, cloakHood);
  cabin.add(manGroup);

  // DENSE CRISS-CROSSING ANCIENT PITCH-BLACK METAL CHAINS (Single InstancedMesh -> 1 Draw Call!)
  const anchorPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
    // Neck collar chains straight up to ceiling rafters & down to floor
    [new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(-3.8, 7.6, -3.5)],
    [new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(3.8, 7.6, -3.5)],
    [new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(-3.8, 7.6, 3.5)],
    [new THREE.Vector3(0, 2.35, 0), new THREE.Vector3(3.8, 7.6, 3.5)],
    // Left & Right wrist shackles pinned down to floor + pulled up to ceiling
    [new THREE.Vector3(-0.95, 1.45, 0.28), new THREE.Vector3(-4.2, 0.15, 3.6)],
    [new THREE.Vector3(-0.95, 1.45, 0.28), new THREE.Vector3(-4.4, 0.15, -3.2)],
    [new THREE.Vector3(-0.95, 1.45, 0.28), new THREE.Vector3(-4.2, 7.2, 0)],
    [new THREE.Vector3(0.95, 1.45, 0.28), new THREE.Vector3(4.2, 0.15, 3.6)],
    [new THREE.Vector3(0.95, 1.45, 0.28), new THREE.Vector3(4.4, 0.15, -3.2)],
    [new THREE.Vector3(0.95, 1.45, 0.28), new THREE.Vector3(4.2, 7.2, 0)],
    // Torso criss-cross binding chains
    [new THREE.Vector3(-0.48, 1.75, 0), new THREE.Vector3(3.6, 0.15, -4.0)],
    [new THREE.Vector3(0.48, 1.75, 0), new THREE.Vector3(-3.6, 0.15, -4.0)],
    [new THREE.Vector3(-0.48, 1.55, 0.25), new THREE.Vector3(3.6, 0.15, 4.0)],
    [new THREE.Vector3(0.48, 1.55, 0.25), new THREE.Vector3(-3.6, 0.15, 4.0)],
    // Ankle chains straight to floor anchors
    [new THREE.Vector3(-0.32, 0.9, 0.25), new THREE.Vector3(-2.6, 0.15, 3.4)],
    [new THREE.Vector3(0.32, 0.9, 0.25), new THREE.Vector3(2.6, 0.15, 3.4)],
  ];
  const linksPerChain = 18;
  const totalChainLinks = anchorPairs.length * linksPerChain;
  const chainLinkGeo = new THREE.TorusGeometry(0.14, 0.048, 6, 10);
  const chainLinkMat = new THREE.MeshStandardMaterial({
    color: 0x050508,
    metalness: 0.92,
    roughness: 0.28,
  });
  const chainInstanced = new THREE.InstancedMesh(chainLinkGeo, chainLinkMat, totalChainLinks);
  const dummy = new THREE.Object3D();
  const dirVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  let linkIdx = 0;
  for (const [start, end] of anchorPairs) {
    dirVec.subVectors(end, start).normalize();
    for (let k = 0; k < linksPerChain; k++) {
      const t = k / (linksPerChain - 1);
      dummy.position.lerpVectors(start, end, t);
      dummy.quaternion.setFromUnitVectors(upVec, dirVec);
      if (k % 2 === 1) dummy.rotateY(Math.PI / 2);
      dummy.updateMatrix();
      chainInstanced.setMatrixAt(linkIdx++, dummy.matrix);
    }
  }
  chainInstanced.instanceMatrix.needsUpdate = true;
  cabin.add(chainInstanced);

  // Heavy iron anchor collars around torso/neck
  const torsoCollar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 8, 20), chainLinkMat);
  torsoCollar.rotation.x = Math.PI / 2;
  torsoCollar.position.set(0, 1.65, 0);
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 16), chainLinkMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 2.32, 0.05);
  cabin.add(torsoCollar, neckCollar);

  // DEEP PURPLE-BLACK GRAVITY AURA SEEPING FROM CHAIN GAPS
  const auraSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x4c1d95,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraSphere.position.set(0, 1.7, 0);
  cabin.add(auraSphere);

  const auraRings: THREE.Mesh[] = [];
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.6 + r * 0.85, 0.065, 6, 32),
      new THREE.MeshBasicMaterial({
        color: r % 2 === 0 ? 0x7e22ce : 0x1e0530,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2 + (r - 1) * 0.28;
    ring.position.set(0, 1.6 + r * 0.35, 0);
    cabin.add(ring);
    auraRings.push(ring);
  }

  // FLOATING ROCKS DEFYING GRAVITY AROUND HIM
  const rockGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.95 });
  const floatingRocks: THREE.Mesh[] = [];
  for (let r = 0; r < 14; r++) {
    const ang = (r / 14) * Math.PI * 2;
    const dist = 1.6 + (r % 3) * 0.95;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const sc = 0.55 + (r % 4) * 0.25;
    rock.scale.setScalar(sc);
    rock.position.set(Math.cos(ang) * dist, 1.0 + (r % 5) * 0.65, Math.sin(ang) * dist);
    rock.userData.phase = ang;
    rock.userData.dist = dist;
    rock.userData.baseY = rock.position.y;
    cabin.add(rock);
    floatingRocks.push(rock);
  }

  forgottenGroup.add(cabin);
  world.add(forgottenGroup);
  addShoreFoam(fx, fz, 54.5, 61.5);

  return {
    center: new THREE.Vector3(fx, fy, fz),
    floatingRocks,
    auraSphere,
    auraRings,
    manGroup,
    mistGroup,
  };
}
