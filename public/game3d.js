import * as THREE from 'three';
import { buildHd2dHeroMesh, buildHd2dEnemyMesh } from '/hd2d-characters.js';
import { createUltraGraphics, createRealmSurfaceMaterial, createSkyscraperWindowMaterial } from '/graphics3d.js';
import { createGlbStudio, inferSlotFromFilename } from '/glb-studio.js';

const glbStudio = createGlbStudio();

/* ============================================================================
   VALENDOR EVOLARIS 3D — THIRD-PERSON ACTION-RPG ENGINE
   8 Realms · 8 Playable Races (Lv 1 -> Lv 6) · 8 Horsemen · 8 Sense-Demons
   ============================================================================ */

const REALMS = [
  {
    id: 'valendor',
    name: { hun: 'Valendor Magja', eng: 'Valendor Core' },
    raceId: 'paraloid',
    element: { hun: 'Lélek / Lét', eng: 'Soul / Being' },
    x: 0, z: 0, radius: 26, height: 0.4,
    groundColor: 0x262138, accentColor: 0xc084fc, skyTint: 0x161126,
    whisper: {
      hun: '„Minden út ide vezet. A kristály alatt a hat ősi hang a te nevedet visszhangozza.”',
      eng: '"All roads lead here. Beneath the crystal, six ancient voices echo your name."',
    },
    horsemanId: 'liar',
    demonId: 'v_ale_ekor',
    faunaNames: ['Álmosmadár', 'Kéksárkány'],
  },
  {
    id: 'cealmyra',
    name: { hun: 'Cealmyra', eng: 'Cealmyra' },
    raceId: 'heliark',
    element: { hun: 'Fény', eng: 'Light' },
    x: 0, z: -76, radius: 23, height: 0.2,
    groundColor: 0x3b331d, accentColor: 0xfacc15, skyTint: 0x241f11,
    whisper: {
      hun: 'F\'hadark visszhangja: „A tiszta rend minden hamis álcát leleplez.”',
      eng: 'Echo of F\'hadark: "Pure order unmasks every false guise."',
    },
    horsemanId: 'pestilence',
    demonId: 'v_eman',
    faunaNames: ['Ibisz', 'Okapi'],
  },
  {
    id: 'elareth',
    name: { hun: 'Elareth', eng: 'Elareth' },
    raceId: 'aerithar',
    element: { hun: 'Levegő', eng: 'Air' },
    x: 66, z: -38, radius: 23, height: 0.6,
    groundColor: 0x1d3b32, accentColor: 0x38bdf8, skyTint: 0x10232b,
    whisper: {
      hun: 'E visszhangja: „Ne érd be azzal, aki ma vagy. Emelkedj a súly fölé.”',
      eng: 'Echo of E: "Never settle for who you are today. Rise above the weight."',
    },
    horsemanId: 'madness',
    demonId: 'hi_rd',
    faunaNames: ['Repülő Mókus', 'Kakapo'],
  },
  {
    id: 'khelldomar',
    name: { hun: 'Khelldomar', eng: 'Khelldomar' },
    raceId: 'drahmari',
    element: { hun: 'Tűz', eng: 'Fire' },
    x: 76, z: 16, radius: 23, height: 0.3,
    groundColor: 0x331614, accentColor: 0xf97316, skyTint: 0x26100d,
    whisper: {
      hun: 'Dlord visszhangja: „Az ellentétek feszültségéből pattan ki a valódi erő.”',
      eng: 'Echo of Dlord: "True power ignites from the tension of opposites."',
    },
    horsemanId: 'war',
    demonId: 'ari_s',
    faunaNames: ['Hydrosaurus', 'Ocelot'],
  },
  {
    id: 'evoxira',
    name: { hun: 'Evoxira', eng: 'Evoxira' },
    raceId: 'xerian',
    element: { hun: 'Víz', eng: 'Water' },
    x: 52, z: 66, radius: 23, height: 0.0,
    groundColor: 0x12383b, accentColor: 0x2dd4bf, skyTint: 0x0b2229,
    whisper: {
      hun: 'Re\'zh visszhangja: „Alakulj át minden seb után. Az árapály sosem törik meg.”',
      eng: 'Echo of Re\'zh: "Adapt after every wound. The tide never breaks."',
    },
    horsemanId: 'famine',
    demonId: 'yell_owe',
    faunaNames: ['Axolotl', 'Szíjhal'],
  },
  {
    id: 'nexalor',
    name: { hun: 'Nexalor', eng: 'Nexalor' },
    raceId: 'vektroid',
    element: { hun: 'Energia', eng: 'Energy' },
    x: 0, z: 82, radius: 25, height: 0.5,
    groundColor: 0x101826, accentColor: 0x00e5ff, skyTint: 0x071320,
    whisper: {
      hun: '[NEXALOR // DEUS_EX]: ÉRZELMI_INDEX: 0.00. ADATGYŰJTÉS AKTÍV.',
      eng: '[NEXALOR // DEUS_EX]: EMOTION_INDEX: 0.00. DATA COLLECTION ACTIVE.',
    },
    horsemanId: 'fanatic',
    demonId: 'horelaa_th',
    faunaNames: ['Repülőhal', 'Gaviál'],
  },
  {
    id: 'drahquloth',
    name: { hun: 'Drahquloth', eng: 'Drahquloth' },
    raceId: 'stelmar',
    element: { hun: 'Sötét', eng: 'Dark' },
    x: -64, z: 46, radius: 23, height: 0.1,
    groundColor: 0x1c1729, accentColor: 0xa855f7, skyTint: 0x110d1c,
    whisper: {
      hun: 'Still visszhangja: „A mozdulatlan kitartás túléli még magát az időt is.”',
      eng: 'Echo of Still: "Unmoving persistence outlives time itself."',
    },
    horsemanId: 'death',
    demonId: 'soolee_th',
    faunaNames: ['Repülőkutya', 'Hermelin'],
  },
  {
    id: 'gorventhar',
    name: { hun: 'Gorventhar', eng: 'Gorventhar' },
    raceId: 'gorhun',
    element: { hun: 'Föld', eng: 'Earth' },
    x: -70, z: -28, radius: 23, height: 0.5,
    groundColor: 0x30251c, accentColor: 0xd97706, skyTint: 0x1f1710,
    whisper: {
      hun: 'Gorth visszhangja: „A kő nem hátrál meg a vihar elől. Harcolj becsülettel.”',
      eng: 'Echo of Gorth: "Stone does not retreat before the storm. Fight with honor."',
    },
    horsemanId: 'calamity',
    demonId: 'const_aid',
    faunaNames: ['Sörényes Farkas', 'Vörös Panda'],
  },
];

// Bridges: connect Valendor to all 7 outer realms + outer ring bridges for seamless 3D travel
const BRIDGES = [
  ['valendor', 'cealmyra'],
  ['valendor', 'elareth'],
  ['valendor', 'khelldomar'],
  ['valendor', 'evoxira'],
  ['valendor', 'nexalor'],
  ['valendor', 'drahquloth'],
  ['valendor', 'gorventhar'],
  ['cealmyra', 'elareth'],
  ['elareth', 'khelldomar'],
  ['khelldomar', 'evoxira'],
  ['evoxira', 'nexalor'],
  ['nexalor', 'drahquloth'],
  ['drahquloth', 'gorventhar'],
  ['gorventhar', 'cealmyra'],
];

const RACE_CONFIG = {
  aerithar: {
    color: 0x38bdf8, accent: 0xe0f2fe, metal: 0x94a3b8, realm: 'elareth',
    weapon: 'staff', currency: { hun: 'Mágia', eng: 'Magic' },
    skillName: { hun: 'Szélörvény', eng: 'Gale Cyclone' },
    style: { hun: 'Gyors mágia & szél-lökéshullám', eng: 'Swift magic & wind shockwave' },
    evos: ['Tear', 'Earl', 'Eathan', 'Ean', 'Ea', 'E'],
    baseHp: 105, baseAtk: 17, baseSpd: 14.5,
  },
  gorhun: {
    color: 0xd97706, accent: 0xfef3c7, metal: 0x57534e, realm: 'gorventhar',
    weapon: 'hammer', currency: { hun: 'Erő', eng: 'Power' },
    skillName: { hun: 'Bazalt Rengetés', eng: 'Seismic Slam' },
    style: { hun: 'Súlyos páncél, pöröly & földrepesztés', eng: 'Heavy armor, warhammer & quake' },
    evos: ['Gobh', 'Gorh', 'Gollh', 'Gogh', 'Giah', 'Gorth'],
    baseHp: 145, baseAtk: 19, baseSpd: 12.2,
  },
  drahmari: {
    color: 0xf97316, accent: 0xfef08a, metal: 0x451a03, realm: 'khelldomar',
    weapon: 'twinblade', currency: { hun: 'Feszültség', eng: 'Tension' },
    skillName: { hun: 'Parázs Nóva', eng: 'Inferno Nova' },
    style: { hun: 'Kettős lángpenge & robbanó tűzkör', eng: 'Twin flame blades & fire nova' },
    evos: ['Domp', 'Dorm', 'Doma', 'Drohma', 'Drahma', 'Dlord'],
    baseHp: 118, baseAtk: 22, baseSpd: 13.8,
  },
  xerian: {
    color: 0x14b8a6, accent: 0x99f6e4, metal: 0x134e4a, realm: 'evoxira',
    weapon: 'trident', currency: { hun: 'Víz', eng: 'Tide' },
    skillName: { hun: 'Árapály Dárda', eng: 'Tidal Lance' },
    style: { hun: 'Lándzsás roham & öngyógyító hullám', eng: 'Spear thrust & healing tide' },
    evos: ['zZil', 'sSup', "Wulg'n", 'Xie Xie', "Kil'ex", "Re'zh"],
    baseHp: 128, baseAtk: 18, baseSpd: 14.0,
  },
  stelmar: {
    color: 0xa855f7, accent: 0xf3e8ff, metal: 0x2e1065, realm: 'drahquloth',
    weapon: 'scythe', currency: { hun: 'Lélek', eng: 'Soul' },
    skillName: { hun: 'Árnykasza', eng: 'Soul Scythe' },
    style: { hun: 'Életelszívó kasza & árnyék-hullám', eng: 'Lifesteal scythe & shadow wave' },
    evos: ['Stel', 'Scell', 'Sthoul', 'Shatall', 'Stain', 'Still'],
    baseHp: 115, baseAtk: 20, baseSpd: 13.6,
  },
  heliark: {
    color: 0xfacc15, accent: 0xffffff, metal: 0xca8a04, realm: 'cealmyra',
    weapon: 'spear', currency: { hun: 'Fény', eng: 'Light' },
    skillName: { hun: 'Napfény Ítélet', eng: 'Solar Judgment' },
    style: { hun: 'Szent fénysugár & démon-leleplező aura', eng: 'Radiant beam & demon-purge aura' },
    evos: ['Fe', 'Fa', 'Feather', 'Fel', 'Fal', "F'hadark"],
    baseHp: 120, baseAtk: 19, baseSpd: 13.8,
  },
  paraloid: {
    color: 0xc084fc, accent: 0xf5d0fe, metal: 0x3b0764, realm: 'valendor',
    weapon: 'orb', currency: { hun: 'Tér', eng: 'Space' },
    skillName: { hun: 'Asztrális Hasadás', eng: 'Astral Rift' },
    style: { hun: 'Tér-kristály lövedékek & kozmikus erő', eng: 'Space-crystal bolts & cosmic rift' },
    evos: ["Noiz'se", "Qion'Tues", 'Aure', 'Shadow', "Mean'swer", 'Beme'],
    baseHp: 122, baseAtk: 21, baseSpd: 14.2,
  },
  vektroid: {
    color: 0x00e5ff, accent: 0xf8fafc, metal: 0x1e293b, realm: 'nexalor',
    weapon: 'blaster', currency: { hun: 'Adat', eng: 'Data' },
    skillName: { hun: "Gem'ini Drón-Sortűz", eng: "Gem'ini Drone Barrage" },
    style: { hun: 'Üres páncél (Al\'exa) · Gem\'ini drónok · Lézer', eng: 'Hollow armor (Al\'exa) · Gem\'ini drones · Laser' },
    evos: ["Si'ri", "Al'exa", "Vek'tor", "Gem'ini", 'X-tray', 'Deus Ex'],
    baseHp: 125, baseAtk: 21, baseSpd: 14.4,
  },
};

const HORSEMAN_COLORS = {
  pestilence: 0xe5e7eb,
  war: 0xef4444,
  famine: 0x374151,
  calamity: 0x92400e,
  madness: 0x9333ea,
  liar: 0x94a3b8,
  death: 0x86efac,
  fanatic: 0x2563eb,
};

const HORSEMAN_FALLBACK = {
  pestilence: { hun: 'Pestis', eng: 'Pestilence', relicHun: 'Fehér Nyaklánc', relicEng: 'White Necklace', buff: '+15% HP Reg.' },
  war: { hun: 'Háború', eng: 'War', relicHun: 'Vörös Gyűrű', relicEng: 'Red Ring', buff: '+18% ATK' },
  famine: { hun: 'Ínség', eng: 'Famine', relicHun: 'Fekete Öv', relicEng: 'Black Belt', buff: '+20% Esszencia' },
  calamity: { hun: 'Vész', eng: 'Calamity', relicHun: 'Barna Csizma', relicEng: 'Brown Boots', buff: '+15% Pajzs' },
  madness: { hun: 'Őrült', eng: 'Madness', relicHun: 'Lila Karkötő', relicEng: 'Purple Bracelet', buff: '+22% Kritikus' },
  liar: { hun: 'Hazug', eng: 'Liar', relicHun: 'Szürke Kalap', relicEng: 'Grey Hat', buff: '-15% CD' },
  death: { hun: 'Halál', eng: 'Death', relicHun: 'Zöld Köpeny', relicEng: 'Pale Green Cloak', buff: '+12% Életlopás' },
  fanatic: { hun: 'Fanatikus', eng: 'Fanatic', relicHun: 'Kék Szemüveg', relicEng: 'Blue Spectacles', buff: '+25% Démon Sebzés' },
};

const DEMON_FALLBACK = {
  v_eman: { name: "V'eman", senseHun: 'Látás (Kevélység)', senseEng: 'Sight (Pride)', tellHun: 'Arany prizma-szem tetoválás és monokli', tellEng: 'Golden prism-eye tattoo & monocle', color: 0xfacc15 },
  hi_rd: { name: "Hi'rd", senseHun: 'Hallás (Harag)', senseEng: 'Hearing (Wrath)', tellHun: 'Üreges ezüst fülgyűrű visszhang-rúnával', tellEng: 'Hollow silver ear-cuff with echo rune', color: 0x38bdf8 },
  ari_s: { name: "Ari's", senseHun: 'Tapintás (Bujaság)', senseEng: 'Touch (Lust)', tellHun: 'Parázsló vörös ujjlenyomat-minta a kesztyűn', tellEng: 'Ember-red fingerprint weave on gloves', color: 0xf43f5e },
  yell_owe: { name: 'Yell"Owe', senseHun: 'Ízlelés (Irigység)', senseEng: 'Taste (Envy)', tellHun: 'Arany kígyónyelv-nyakék & halványzöld pikkely-henna', tellEng: 'Golden serpent-tongue necklace & pale-green scale henna', color: 0x22c55e },
  const_aid: { name: "Const'aid", senseHun: 'Szaglás (Falánkság)', senseEng: 'Smell (Gluttony)', tellHun: 'Fekete füstölő-medál a köpeny alatt', tellEng: 'Black censer pendant beneath the cloak', color: 0xd97706 },
  soolee_th: { name: "Soolee'th", senseHun: 'Egyensúly (Restség)', senseEng: 'Balance (Sloth)', tellHun: 'Billenő mérleg-hímzés a csizmaszáron', tellEng: 'Tilted scales embroidery on boot cuffs', color: 0xa855f7 },
  horelaa_th: { name: "Horelaa'th", senseHun: 'Idő (Kapzsiság)', senseEng: 'Time (Greed)', tellHun: 'Visszafelé járó zsebóra-lánc', tellEng: 'Backwards-ticking pocket watch chain', color: 0x06b6d4 },
  v_ale_ekor: { name: "V'Ale'Ekor", senseHun: 'Térérzék (Hiúság)', senseEng: 'Spatial Sense (Vanity)', tellHun: 'Ezüst bábzsinór-kesztyű & tükörszilánk tű', tellEng: 'Silver puppet-string gloves & mirror-shard pin', color: 0xe879f9 },
};

const EVO_THRESHOLDS = [0, 100, 260, 480, 760, 1120];

/* ============================================================================
   WEB AUDIO PROCEDURAL SFX ENGINE
   ============================================================================ */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.ambientGain = null;
    this.ambientOsc = null;
  }
  init() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      osc2.type = 'triangle';
      osc2.frequency.value = 82.4;
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      gain.gain.value = 0.035;
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc2.start();
      this.ambientOsc = osc;
      this.ambientGain = gain;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.enabled ? 0.035 : 0, this.ctx.currentTime, 0.1);
    }
    return this.enabled;
  }
  tone(freq, dur, type = 'triangle', vol = 0.12, slideTo = null) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(this.ctx.destination);
    o.start(now);
    o.stop(now + dur + 0.02);
  }
  slash(combo = 0) {
    this.tone(240 + combo * 70, 0.12, 'sawtooth', 0.08, 95);
  }
  hit() {
    this.tone(130, 0.1, 'square', 0.09, 52);
  }
  skill() {
    this.tone(320, 0.28, 'sawtooth', 0.1, 640);
    setTimeout(() => this.tone(520, 0.22, 'triangle', 0.09, 260), 70);
  }
  shield() {
    this.tone(440, 0.25, 'sine', 0.1, 660);
  }
  dash() {
    this.tone(380, 0.14, 'triangle', 0.07, 140);
  }
  evolve() {
    const notes = [261.6, 329.6, 392.0, 523.2, 659.2];
    notes.forEach((n, idx) => setTimeout(() => this.tone(n, 0.42, 'triangle', 0.12), idx * 95));
  }
  pickup() {
    this.tone(587, 0.12, 'sine', 0.08, 880);
  }
}

/* ============================================================================
   MAIN GAME STATE & GLOBALS
   ============================================================================ */
const sfx = new SoundEngine();
let codex = null;
let lang = localStorage.getItem('valendor_lang') || 'hun';
const t = (obj) => (obj ? (obj[lang] ?? obj.hun ?? obj.eng ?? '') : '');

let selectedRaceId = 'aerithar';
let previewLevel = 1;
let showcaseGroup = null;
let showcaseHero = null;
let showcaseYaw = 0.4;
let closeCam = false;
let gameStarted = false;
let creationLoopDone = false;
let cinematicTimer = 0;

// Three.js core
let scene, camera, renderer, clock;
let dirLight, hemiLight, heroLight;
let waterMesh, starPoints;
let ultraGfx = null;
let customGlbTemplate = null;
let customGlbName = '';
let realmMap = new Map();
let bridgeSegments = [];

// Entities
let player = null;
let enemies = [];
let crystals = [];
let projectiles = [];
let particles = [];
let slashEffects = [];
let telegraphs = [];
let godPillars = [];
let activeBoss = null;

// Input & Camera
const keys = {};
let camYaw = 0;
let camPitch = 0.26;
let camDist = 11.2;
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let dragDistAccum = 0;
let screenShake = 0;
let joyVec = { x: 0, y: 0 };

// DOM cache
const $ = (id) => document.getElementById(id);

/* ============================================================================
   TERRAIN & BRIDGE WALKABILITY MATH
   ============================================================================ */
function pointToSegmentDistSq(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const lenSq = abx * abx + abz * abz || 1;
  const u = Math.max(0, Math.min(1, (apx * abx + apz * abz) / lenSq));
  const cx = ax + abx * u;
  const cz = az + abz * u;
  const dx = px - cx;
  const dz = pz - cz;
  return { distSq: dx * dx + dz * dz, u };
}

function getGroundInfo(x, z) {
  let bestRealm = null;
  let insideRealm = false;
  let groundY = 0;

  for (const r of REALMS) {
    const dx = x - r.x;
    const dz = z - r.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= r.radius - 0.8) {
      insideRealm = true;
      bestRealm = r;
      // Gentle dome elevation near center
      const dome = Math.max(0, 1 - dist / r.radius) * 0.7;
      groundY = r.height + dome;
      break;
    }
  }

  if (insideRealm) {
    return { walkable: true, y: groundY, realm: bestRealm };
  }

  for (const b of bridgeSegments) {
    const { distSq, u } = pointToSegmentDistSq(x, z, b.ax, b.az, b.bx, b.bz);
    if (distSq <= b.halfWidth * b.halfWidth) {
      const y = b.ay + (b.by - b.ay) * u + Math.sin(u * Math.PI) * 1.1;
      const nearest = u < 0.5 ? b.from : b.to;
      return { walkable: true, y, realm: nearest };
    }
  }

  return { walkable: false, y: 0, realm: getNearestRealm(x, z) };
}

function getNearestRealm(x, z) {
  let best = REALMS[0];
  let minD = Infinity;
  for (const r of REALMS) {
    const d = Math.hypot(x - r.x, z - r.z);
    if (d < minD) {
      minD = d;
      best = r;
    }
  }
  return best;
}

/* ============================================================================
   THREE.JS WORLD BUILDER (8 REALMS + BRIDGES + LANDMARKS)
   ============================================================================ */
function initThree() {
  const host = $('canvas-host');
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 1600);
  camera.position.set(0, 26, 48);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  host.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  hemiLight = new THREE.HemisphereLight(0xffcfa3, 0x2a1d3d, 1.25);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xffb36b, 2.6);
  dirLight.position.set(45, 85, 35);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 10;
  dirLight.shadow.camera.far = 320;
  const d = 120;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  heroLight = new THREE.PointLight(0xfbbf24, 3.0, 28);
  scene.add(heroLight);

  ultraGfx = createUltraGraphics(renderer, scene, camera, dirLight, hemiLight);
  buildSkyAndOcean();
  buildEightRealms();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (ultraGfx) ultraGfx.resize(window.innerWidth, window.innerHeight);
  });
}

function buildSkyAndOcean() {
  // Night Starfield Dome (visible in Neon Night mode!)
  const starGeo = new THREE.BufferGeometry();
  const count = 1400;
  const pos = new Float32Array(count * 3);
  const cols = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const rad = 260 + Math.random() * 180;
    pos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = Math.abs(rad * Math.cos(phi)) + 18;
    pos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    const c = new THREE.Color().setHSL(0.55 + Math.random() * 0.25, 0.55, 0.82);
    cols[i * 3] = c.r;
    cols[i * 3 + 1] = c.g;
    cols[i * 3 + 2] = c.b;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const starMat = new THREE.PointsMaterial({ size: 1.5, vertexColors: true, transparent: true, opacity: 0.9 });
  starPoints = new THREE.Points(starGeo, starMat);
  starPoints.visible = false; // Shown automatically in Neon Night preset!
  scene.add(starPoints);
}

function buildEightRealms() {
  realmMap.clear();
  REALMS.forEach((r) => realmMap.set(r.id, r));

  // Build islands with high-res PBR terrain / wet neon asphalt / volcanic magma fissures!
  for (const r of REALMS) {
    const group = new THREE.Group();
    group.position.set(r.x, 0, r.z);

    // Sculpted floating island top + rocky underside
    const topGeo = new THREE.CylinderGeometry(r.radius, r.radius * 0.88, 3.2, 36);
    const topMat = createRealmSurfaceMaterial(r);
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.y = r.height - 1.6;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    const underGeo = new THREE.ConeGeometry(r.radius * 0.84, 14, 16);
    const underMat = new THREE.MeshStandardMaterial({ color: 0x151824, roughness: 0.92, metalness: 0.2 });
    const underMesh = new THREE.Mesh(underGeo, underMat);
    underMesh.rotation.x = Math.PI;
    underMesh.position.y = r.height - 9.8;
    group.add(underMesh);

    // Glowing realm rim ring (feeds HDR Unreal Bloom!)
    const rimGeo = new THREE.TorusGeometry(r.radius - 0.35, 0.32, 12, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: r.accentColor,
      emissive: r.accentColor,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.5,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.rotation.x = Math.PI / 2;
    rimMesh.position.y = r.height + 0.15;
    group.add(rimMesh);

    // Realm beacon light
    const rLight = new THREE.PointLight(r.accentColor, 3.2, 46);
    rLight.position.set(0, r.height + 10, 0);
    group.add(rLight);

    // Signature Realm Landmarks
    buildRealmLandmarks(group, r);
    scene.add(group);
  }

  // Build glowing 3D bridges
  bridgeSegments = [];
  for (const [idA, idB] of BRIDGES) {
    const a = realmMap.get(idA);
    const b = realmMap.get(idB);
    const dir = new THREE.Vector2(b.x - a.x, b.z - a.z);
    dir.normalize();
    const ax = a.x + dir.x * (a.radius - 2.2);
    const az = a.z + dir.y * (a.radius - 2.2);
    const bx = b.x - dir.x * (b.radius - 2.2);
    const bz = b.z - dir.y * (b.radius - 2.2);
    const span = Math.hypot(bx - ax, bz - az);
    if (span < 1) continue;

    bridgeSegments.push({
      from: a, to: b, ax, az, bx, bz, ay: a.height, by: b.height, halfWidth: 3.1,
    });

    const steps = Math.max(8, Math.floor(span / 3.4));
    const angle = Math.atan2(bx - ax, bz - az);
    const mixColor = new THREE.Color(a.accentColor).lerp(new THREE.Color(b.accentColor), 0.5);
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a2033,
      emissive: mixColor,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.25,
      clearcoat: 0.75,
    });
    const railMat = new THREE.MeshStandardMaterial({
      color: mixColor,
      emissive: mixColor,
      emissiveIntensity: 1.35,
    });

    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const px = ax + (bx - ax) * u;
      const pz = az + (bz - az) * u;
      const py = a.height + (b.height - a.height) * u + Math.sin(u * Math.PI) * 1.1;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.36, span / steps + 0.4), deckMat);
      plank.position.set(px, py - 0.18, pz);
      plank.rotation.y = angle;
      plank.receiveShadow = true;
      scene.add(plank);

      if (s % 2 === 0) {
        for (const side of [-2.4, 2.4]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 0.18), railMat);
          post.position.set(
            px + Math.cos(angle) * side,
            py + 0.4,
            pz - Math.sin(angle) * side
          );
          scene.add(post);
        }
      }
    }
  }
}

function buildRealmLandmarks(group, r) {
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: r.accentColor,
    emissive: r.accentColor,
    emissiveIntensity: 1.35,
    metalness: 0.55,
    roughness: 0.15,
    clearcoat: 0.9,
  });

  if (r.id === 'valendor') {
    // Central Floating Astral Spire + Rotating Rings
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(4.2, 0), accentMat);
    spire.scale.set(0.75, 2.4, 0.75);
    spire.position.set(0, r.height + 12.5, 0);
    spire.userData.spin = 0.6;
    group.add(spire);

    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(6.5 + i * 2.4, 0.22, 12, 56),
        new THREE.MeshStandardMaterial({
          color: i === 0 ? 0xfbbf24 : 0xc084fc,
          emissive: i === 0 ? 0xfbbf24 : 0xc084fc,
          emissiveIntensity: 1.4,
        })
      );
      ring.position.set(0, r.height + 11.5, 0);
      ring.rotation.x = i === 0 ? 1.1 : -0.8;
      ring.userData.orbitRing = i + 1;
      group.add(ring);
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 5.5, 1.4),
        new THREE.MeshPhysicalMaterial({ color: 0x2e264a, metalness: 0.6, roughness: 0.3, clearcoat: 0.6 })
      );
      pillar.position.set(Math.cos(a) * 16, r.height + 2.7, Math.sin(a) * 16);
      pillar.castShadow = true;
      group.add(pillar);
    }
  } else if (r.id === 'nexalor') {
    // Next-Gen Cyberpunk Glass Skyscrapers with Lit City Windows + Neon Pylons + Hologram Ring!
    const winMat = createSkyscraperWindowMaterial();
    const magentaNeon = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xf472b6, emissiveIntensity: 1.6 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dist = 14.5 + (i % 2) * 4.5;
      const h = 11 + (i % 3) * 6;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.2), winMat);
      tower.position.set(Math.cos(a) * dist, r.height + h / 2, Math.sin(a) * dist);
      tower.castShadow = true;
      group.add(tower);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 3.4), i % 2 === 0 ? accentMat : magentaNeon);
      stripe.position.set(Math.cos(a) * dist, r.height + h - 0.7, Math.sin(a) * dist);
      group.add(stripe);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.5, 6), accentMat);
      antenna.position.set(Math.cos(a) * dist, r.height + h + 1.75, Math.sin(a) * dist);
      group.add(antenna);
    }
    const holo = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.18, 10, 56), accentMat);
    holo.position.set(0, r.height + 14, 0);
    holo.rotation.x = Math.PI / 2;
    holo.userData.orbitRing = 1;
    group.add(holo);
  } else {
    const stoneMat = new THREE.MeshPhysicalMaterial({
      color: r.id === 'khelldomar' ? 0x1c1917 : r.id === 'cealmyra' ? 0xfef9c3 : 0x334155,
      roughness: 0.48,
      metalness: 0.35,
      clearcoat: 0.35,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const dist = 14.5 + (i % 2) * 3;
      const h = 5.0 + (i % 3) * 2.8;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, h, 6), stoneMat);
      spire.position.set(Math.cos(a) * dist, r.height + h / 2, Math.sin(a) * dist);
      spire.castShadow = true;
      group.add(spire);

      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), accentMat);
      cap.position.set(Math.cos(a) * dist, r.height + h + 0.9, Math.sin(a) * dist);
      cap.userData.spin = 1.1;
      group.add(cap);
    }
  }
}

/* ============================================================================
   HIGH-DETAIL 3D HERO & ENEMY WRAPPERS + 3D HERO TURNTABLE SHOWCASE
   ============================================================================ */
function buildHeroMesh(raceId, level) {
  const slotKey = glbStudio.resolveHeroSlot(raceId, level);
  if (slotKey) {
    const scaleFactor = 0.92 + (level - 1) * 0.11;
    const glbMesh = glbStudio.instantiate(slotKey, 2.75, scaleFactor);
    if (glbMesh) return glbMesh;
  }
  return buildHd2dHeroMesh(raceId, level, RACE_CONFIG);
}

function buildEnemyMesh(kind, colorHex, scale = 1.0, extraId = '') {
  const slotKey = glbStudio.resolveEnemySlot(kind, extraId);
  if (slotKey) {
    const baseH = kind === 'horseman' ? 3.35 : (kind === 'god_boss' || kind === 'beme' || kind === 'deus_ex') ? 3.9 : 2.95;
    const glbMesh = glbStudio.instantiate(slotKey, baseH, scale);
    if (glbMesh) return glbMesh;
  }
  return buildHd2dEnemyMesh(kind, colorHex, scale, extraId);
}

function buildShowcaseStage() {
  if (showcaseGroup) scene.remove(showcaseGroup);
  showcaseGroup = new THREE.Group();
  // Position elevated above Valendor's astral skyline so the 8-realm archipelago glows behind the hero!
  showcaseGroup.position.set(0, 62, 0);

  const pedMat = new THREE.MeshStandardMaterial({ color: 0x1b2136, metalness: 0.72, roughness: 0.28 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 0.55, 28), pedMat);
  ped.position.y = -0.28;
  ped.receiveShadow = true;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(2.9, 0.08, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 1.1 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.045, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = -0.05;
  outerRing.userData.spin = 0.5;

  // Dedicated 3-point studio lighting for the close-up 3D Hero Showcase!
  const keyL = new THREE.PointLight(0xfff4d4, 4.2, 22);
  keyL.position.set(4.5, 6.2, 5.5);
  const rimL = new THREE.PointLight(0x38bdf8, 3.6, 22);
  rimL.position.set(-5.0, 4.8, -4.2);
  const underL = new THREE.PointLight(0xc084fc, 2.0, 14);
  underL.position.set(0, 1.2, 3.5);

  showcaseGroup.add(ped, rim, outerRing, keyL, rimL, underL);
  scene.add(showcaseGroup);
  refreshShowcaseHero();
}

function refreshShowcaseHero() {
  if (!showcaseGroup) return;
  if (showcaseHero) showcaseGroup.remove(showcaseHero);
  showcaseHero = buildHeroMesh(selectedRaceId, previewLevel);
  showcaseHero.position.set(0, 0.02, 0);
  showcaseHero.rotation.y = showcaseYaw;
  showcaseGroup.add(showcaseHero);

  const cfg = RACE_CONFIG[selectedRaceId] || RACE_CONFIG.aerithar;
  const evoName = cfg.evos[previewLevel - 1] || '';
  const cap = $('showcase-caption');
  if (cap) {
    const special = selectedRaceId === 'vektroid' && previewLevel === 2
      ? (lang === 'hun' ? ' · Üres Páncél + Adatmag' : ' · Hollow Armor + Core')
      : selectedRaceId === 'vektroid' && previewLevel === 4
      ? (lang === 'hun' ? " · Gem'ini Iker-Drónok" : " · Gem'ini Twin Drones")
      : previewLevel === 6
      ? (lang === 'hun' ? ' · 6. Szintű Isteni Alak' : ' · Level 6 God Form')
      : '';
    const modeTag = (showcaseHero && showcaseHero.userData && showcaseHero.userData.isCustomGlb)
      ? (lang === 'hun' ? '💎 Valódi 3D .GLB — Húzd az egeret a 360° forgatáshoz!' : '💎 True 3D .GLB — Drag to rotate 360°!')
      : (lang === 'hun' ? '🎨 HD-2D Realisztikus karakter (kész a .GLB-re)' : '🎨 HD-2D Realistic Character (ready for .GLB)');
    cap.textContent = `Lv ${previewLevel} · ${evoName}${special} — ${modeTag}`;
  }
}

/* ============================================================================
   POPULATE LIVING 8-REALM WORLD (FAUNA, 8 SENSE-DEMONS, 8 HORSEMEN, BEME & DEUS EX)
   ============================================================================ */
function populateWorld() {
  // Clear old entities
  for (const e of enemies) scene.remove(e.mesh);
  for (const c of crystals) scene.remove(c.mesh);
  for (const p of projectiles) scene.remove(p.mesh);
  for (const fx of slashEffects) scene.remove(fx.mesh);
  for (const tg of telegraphs) scene.remove(tg.mesh);
  enemies = [];
  crystals = [];
  projectiles = [];
  slashEffects = [];
  telegraphs = [];
  activeBoss = null;

  for (const r of REALMS) {
    // 1. Harvestable Elemental Crystals (3 per realm)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const dist = 7.5 + (i % 2) * 5;
      const cx = r.x + Math.cos(a) * dist;
      const cz = r.z + Math.sin(a) * dist;
      const gy = getGroundInfo(cx, cz).y;
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({
          color: r.accentColor,
          emissive: r.accentColor,
          emissiveIntensity: 1.0,
          roughness: 0.15,
        })
      );
      mesh.scale.set(0.75, 1.5, 0.75);
      mesh.position.set(cx, gy + 1.1, cz);
      scene.add(mesh);
      crystals.push({ mesh, x: cx, z: cz, baseY: gy + 1.1, realm: r.id, respawn: 0, collected: false });
    }

    // 2. Realm Fauna (2 per realm)
    r.faunaNames.forEach((fname, idx) => {
      const a = idx * 3.1 + 0.9;
      const fx = r.x + Math.cos(a) * 11;
      const fz = r.z + Math.sin(a) * 11;
      const gy = getGroundInfo(fx, fz).y;
      const mesh = buildEnemyMesh('fauna', r.accentColor, 1.0, r.id);
      mesh.position.set(fx, gy, fz);
      scene.add(mesh);
      enemies.push({
        id: `fauna_${r.id}_${idx}`,
        kind: 'fauna',
        name: { hun: fname, eng: fname },
        sub: { hun: `${r.name.hun} Faunája`, eng: `${r.name.eng} Fauna` },
        realmId: r.id,
        mesh,
        homeX: fx, homeZ: fz,
        x: fx, z: fz, y: gy,
        hp: 75, maxHp: 75, atk: 9, speed: 5.5,
        essence: 45, score: 120,
        aggroRange: 13, attackRange: 2.5, cd: 0,
        color: r.accentColor,
        portrait: `/assets/portraits/evos/${r.raceId}_lv1.jpg`,
        dead: false, respawn: 0,
      });
    });

    // 3. Disguised Sense-Demon (1 per realm!)
    const dMeta = getDemonMeta(r.demonId);
    const dx = r.x + Math.cos(2.2) * 13;
    const dz = r.z + Math.sin(2.2) * 13;
    const dgy = getGroundInfo(dx, dz).y;
    const dMesh = buildEnemyMesh('demon_disguise', dMeta.color, 1.05, r.demonId);
    dMesh.position.set(dx, dgy, dz);
    scene.add(dMesh);
    enemies.push({
      id: `demon_${r.demonId}`,
      demonId: r.demonId,
      kind: 'demon_disguise',
      unmasked: false,
      name: { hun: `Gyanús Vándor (${r.name.hun})`, eng: `Suspicious Traveler (${r.name.eng})` },
      trueName: { hun: `${dMeta.name} · ${dMeta.senseHun}`, eng: `${dMeta.name} · ${dMeta.senseEng}` },
      tell: { hun: dMeta.tellHun, eng: dMeta.tellEng },
      sub: { hun: 'Érzék-Démon (Álcázva · [F] Leleplezés)', eng: 'Sense-Demon (Disguised · [F] Unmask)' },
      realmId: r.id,
      mesh: dMesh,
      homeX: dx, homeZ: dz,
      x: dx, z: dz, y: dgy,
      hp: 210, maxHp: 210, atk: 18, speed: 6.8,
      essence: 145, score: 450,
      aggroRange: 0, attackRange: 3.4, cd: 0,
      color: dMeta.color,
      portrait: `/assets/portraits/demons/${r.demonId}_true.jpg`,
      dead: false, respawn: 0,
    });

    // 4. Mounted 3D Horseman World Boss (1 per realm!)
    const hMeta = getHorsemanMeta(r.horsemanId);
    const hColor = HORSEMAN_COLORS[r.horsemanId] || 0xf59e0b;
    const hx = r.x + Math.cos(-0.8) * 14.5;
    const hz = r.z + Math.sin(-0.8) * 14.5;
    const hgy = getGroundInfo(hx, hz).y;
    const hMesh = buildEnemyMesh('horseman', hColor, 1.18, r.horsemanId);
    hMesh.position.set(hx, hgy, hz);
    scene.add(hMesh);
    enemies.push({
      id: `horseman_${r.horsemanId}`,
      horsemanId: r.horsemanId,
      kind: 'horseman',
      name: { hun: `${hMeta.hun} (Lovas)`, eng: `${hMeta.eng} (Horseman)` },
      sub: { hun: `Relikvia: ${hMeta.relicHun} (${hMeta.buff})`, eng: `Relic: ${hMeta.relicEng} (${hMeta.buff})` },
      relicName: { hun: hMeta.relicHun, eng: hMeta.relicEng },
      relicBuff: hMeta.buff,
      realmId: r.id,
      mesh: hMesh,
      homeX: hx, homeZ: hz,
      x: hx, z: hz, y: hgy,
      hp: 320, maxHp: 320, atk: 24, speed: 7.4,
      essence: 210, score: 750,
      aggroRange: 14, attackRange: 4.0, cd: 0,
      color: hColor,
      portrait: `/assets/portraits/horsemen/${r.horsemanId}.jpg`,
      relicPortrait: `/assets/portraits/relics/${r.horsemanId}.jpg`,
      dead: false, respawn: 0,
    });
  }

  // 5. Apex Boss #1: BEME in Valendor Core (Far North Altar — never ambushes Lv 1 spawns!)
  const bemeY = getGroundInfo(0, -14).y;
  const bemeMesh = buildEnemyMesh('god_boss', 0xc084fc, 1.3, 'boss_beme');
  bemeMesh.position.set(0, bemeY, -14);
  scene.add(bemeMesh);
  enemies.push({
    id: 'boss_beme',
    kind: 'god_boss',
    name: { hun: 'Beme — A 8 Lovas Teremtője', eng: 'Beme — Creator of the 8 Horsemen' },
    sub: { hun: 'Valendor Magja · 6. Szintű Teremtés-Hurok Finálé', eng: 'Valendor Core · Level 6 Creation Loop Climax' },
    realmId: 'valendor',
    mesh: bemeMesh,
    homeX: 0, homeZ: -14,
    x: 0, z: -14, y: bemeY,
    hp: 780, maxHp: 780, atk: 34, speed: 7.6,
    essence: 400, score: 2500,
    aggroRange: 7.5, attackRange: 5.2, cd: 0, aoeCd: 4.5,
    color: 0xc084fc,
    portrait: '/assets/portraits/evos/paraloid_lv6.jpg',
    dead: false, respawn: 0,
  });

  // 6. Apex Boss #2: DEUS EX in Nexalor Southern Citadel Apex
  const deusY = getGroundInfo(0, 97).y;
  const deusMesh = buildEnemyMesh('god_boss', 0x00e5ff, 1.25, 'boss_deus_ex');
  deusMesh.position.set(0, deusY, 97);
  scene.add(deusMesh);
  enemies.push({
    id: 'boss_deus_ex',
    kind: 'god_boss',
    name: { hun: 'Deus Ex — Az Érzelemmentes Gépisten', eng: 'Deus Ex — Emotionless Machine God' },
    sub: { hun: 'Nexalor Csúcsa · A 8 Érzék-Démon Teremtője', eng: 'Nexalor Apex · Creator of the 8 Sense-Demons' },
    realmId: 'nexalor',
    mesh: deusMesh,
    homeX: 0, homeZ: 97,
    x: 0, z: 97, y: deusY,
    hp: 680, maxHp: 680, atk: 32, speed: 7.8,
    essence: 350, score: 2000,
    aggroRange: 7.5, attackRange: 5.5, cd: 0, aoeCd: 4.0,
    color: 0x00e5ff,
    portrait: '/assets/portraits/evos/vektroid_lv6.jpg',
    dead: false, respawn: 0,
  });
}

function getHorsemanMeta(id) {
  const fb = HORSEMAN_FALLBACK[id] || { hun: id, eng: id, relicHun: 'Relikvia', relicEng: 'Relic', buff: '+15%' };
  if (codex && Array.isArray(codex.horsemen)) {
    const found = codex.horsemen.find((h) => h.id === id);
    if (found) {
      return {
        hun: found.name?.hun || fb.hun,
        eng: found.name?.eng || fb.eng,
        relicHun: `${found.item_color?.hun || ''} ${found.wearable_item?.hun || ''}`.trim() || fb.relicHun,
        relicEng: `${found.item_color?.eng || ''} ${found.wearable_item?.eng || ''}`.trim() || fb.relicEng,
        buff: fb.buff,
      };
    }
  }
  return fb;
}

function getDemonMeta(id) {
  const fb = DEMON_FALLBACK[id] || { name: id, senseHun: 'Érzék', senseEng: 'Sense', tellHun: 'Rejtett jel', tellEng: 'Hidden tell', color: 0xef4444 };
  if (codex && Array.isArray(codex.sense_demons)) {
    const found = codex.sense_demons.find((d) => d.id === id);
    if (found) {
      return {
        name: found.name || fb.name,
        senseHun: `${found.sense?.hun || ''} (${found.latin || ''})`,
        senseEng: `${found.sense?.eng || ''} (${found.latin || ''})`,
        tellHun: found.forms?.hidden_tell?.hun || fb.tellHun,
        tellEng: found.forms?.hidden_tell?.eng || fb.tellEng,
        color: fb.color,
      };
    }
  }
  return fb;
}

/* ============================================================================
   SPAWN / EVOLVE PLAYER
   ============================================================================ */
function spawnPlayer(raceId) {
  if (player && player.mesh) scene.remove(player.mesh);
  const cfg = RACE_CONFIG[raceId] || RACE_CONFIG.aerithar;
  const startRealm = realmMap.get(cfg.realm) || REALMS[0];
  const sx = startRealm.x;
  const sz = startRealm.id === 'nexalor' ? startRealm.z - 8 : startRealm.id === 'valendor' ? startRealm.z + 10 : startRealm.z + 2;
  const sy = getGroundInfo(sx, sz).y;

  const mesh = buildHeroMesh(raceId, 1);
  mesh.position.set(sx, sy, sz);
  scene.add(mesh);

  player = {
    raceId,
    level: 1,
    x: sx, z: sz, y: sy,
    yaw: Math.PI,
    hp: cfg.baseHp, maxHp: cfg.baseHp,
    mp: 100, maxMp: 100,
    essence: 0,
    atk: cfg.baseAtk,
    speed: cfg.baseSpd,
    score: 0,
    combo: 0,
    atkCd: 0,
    s1Cd: 0, s2Cd: 0, s3Cd: 0,
    shieldTimer: 0,
    dashTimer: 0,
    dashDirX: 0, dashDirZ: 0,
    invulnTimer: 0,
    walkPhase: 0,
    relics: [],
    defeatedHorsemen: new Set(),
    defeatedDemons: new Set(),
    currentRealmId: startRealm.id,
    mesh,
  };

  camYaw = 0;
  camPitch = 0.24;
  camDist = 11.2;
  camera.position.set(
    sx + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
    sy + 2.4 + Math.sin(camPitch) * camDist,
    sz + Math.cos(camYaw) * Math.cos(camPitch) * camDist
  );
  camera.lookAt(sx, sy + 1.8, sz);
  updateHeroHud();
  announceRealm(startRealm);
}

function evolvePlayer() {
  if (!player || player.level >= 6) return;
  const nextReq = EVO_THRESHOLDS[player.level];
  if (player.essence < nextReq) return;

  player.level += 1;
  const cfg = RACE_CONFIG[player.raceId];
  player.maxHp = Math.round(cfg.baseHp * (1 + (player.level - 1) * 0.42));
  player.hp = player.maxHp;
  player.maxMp = 100 + (player.level - 1) * 20;
  player.mp = player.maxMp;
  player.atk = Math.round(cfg.baseAtk * (1 + (player.level - 1) * 0.45));
  player.speed = cfg.baseSpd + (player.level - 1) * 0.55;
  player.score += 350 * player.level;

  // Rebuild physically upgraded 3D hero mesh!
  const oldY = player.y;
  scene.remove(player.mesh);
  player.mesh = buildHeroMesh(player.raceId, player.level);
  player.mesh.position.set(player.x, oldY, player.z);
  player.mesh.rotation.y = player.yaw;
  scene.add(player.mesh);

  // Pillar of light + shockwave VFX
  spawnShockwave(player.x, player.y + 0.3, player.z, cfg.color, 9.5, 0.85);
  spawnBurstParticles(player.x, player.y + 1.8, player.z, cfg.color, 34, 8);
  screenShake = 0.55;
  sfx.evolve();

  const evoName = cfg.evos[player.level - 1];
  const msg = player.level === 6
    ? (lang === 'hun'
      ? `✨ 6. SZINTŰ ISTENI ÁTLÉNYEGÜLÉS: ${evoName}! Lépj be Valendor Magjába és nézz szembe Bemével!`
      : `✨ LEVEL 6 DIVINE ASCENSION: ${evoName}! Enter Valendor's Core to confront Beme!`)
    : (lang === 'hun'
      ? `⬆️ EVOLÚCIÓ! Lv ${player.level} — ${evoName} (${player.raceId === 'vektroid' && player.level === 2 ? 'Üres Páncél aktív!' : player.raceId === 'vektroid' && player.level === 4 ? "Gem'ini iker-drónok aktívak!" : 'Új 3D forma feloldva!'})`
      : `⬆️ EVOLUTION! Lv ${player.level} — ${evoName} (${player.raceId === 'vektroid' && player.level === 2 ? 'Hollow Armor active!' : player.raceId === 'vektroid' && player.level === 4 ? "Gem'ini Twin Drones online!" : 'New 3D form unlocked!'})`);
  showToast(msg, player.raceId === 'vektroid' ? 'cyan' : 'gold', 4200);
  updateHeroHud();
}

/* ============================================================================
   COMBAT ACTIONS, VFX & PROJECTILES
   ============================================================================ */
function getRelicBonus(type) {
  let bonus = 0;
  if (!player) return 0;
  if (type === 'atk' && player.defeatedHorsemen.has('war')) bonus += 0.18;
  if (type === 'essence' && player.defeatedHorsemen.has('famine')) bonus += 0.20;
  if (type === 'crit' && player.defeatedHorsemen.has('madness')) bonus += 0.22;
  if (type === 'cd' && player.defeatedHorsemen.has('liar')) bonus += 0.15;
  if (type === 'lifesteal' && player.defeatedHorsemen.has('death')) bonus += 0.12;
  if (type === 'demon' && player.defeatedHorsemen.has('fanatic')) bonus += 0.25;
  if (type === 'def' && player.defeatedHorsemen.has('calamity')) bonus += 0.15;
  if (type === 'regen' && player.defeatedHorsemen.has('pestilence')) bonus += 0.15;
  return bonus;
}

function performPrimaryAttack() {
  if (!player || !gameStarted || player.atkCd > 0) return;
  const cfg = RACE_CONFIG[player.raceId];
  player.atkCd = 0.28;
  player.combo = (player.combo + 1) % 3;
  sfx.slash(player.combo);

  // Auto-face nearest enemy in range if close
  let nearest = null;
  let minD = 9.5;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < minD) { minD = d; nearest = e; }
  }
  if (nearest) {
    player.yaw = Math.atan2(nearest.x - player.x, nearest.z - player.z);
  }

  // Glowing 3D slash arc in front of player
  const slashGeo = new THREE.RingGeometry(1.1, 2.8 + player.level * 0.22, 18, 1, -Math.PI * 0.45, Math.PI * 0.9);
  const slashMat = new THREE.MeshBasicMaterial({
    color: player.combo === 2 ? 0xfef08a : cfg.color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const slash = new THREE.Mesh(slashGeo, slashMat);
  slash.position.set(player.x, player.y + 1.35, player.z);
  slash.rotation.x = Math.PI / 2 + (player.combo === 1 ? 0.35 : -0.25);
  slash.rotation.z = -player.yaw + Math.PI / 2;
  scene.add(slash);
  slashEffects.push({ mesh: slash, life: 0.22, maxLife: 0.22 });

  // Ranged projectile on combo finisher OR for ranged races (Aerithar, Paraloid, Vektroid)
  const fx = Math.sin(player.yaw);
  const fz = Math.cos(player.yaw);
  if (player.combo === 2 || ['aerithar', 'paraloid', 'vektroid'].includes(player.raceId)) {
    spawnProjectile(player.x + fx * 1.1, player.y + 1.4, player.z + fz * 1.1, fx, fz, 34, cfg.color, Math.round(player.atk * 0.9), true);
  }

  // Melee cone hit check
  const reach = 4.2 + player.level * 0.32;
  for (const e of enemies) {
    if (e.dead) continue;
    const dx = e.x - player.x;
    const dz = e.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= reach) {
      const dot = (dx * fx + dz * fz) / (dist || 1);
      if (dot > 0.1 || dist < 2.2) {
        if (e.kind === 'demon_disguise') {
          unmaskDemon(e);
        }
        const mult = player.combo === 2 ? 1.45 : 1.0;
        damageEnemy(e, Math.round(player.atk * mult));
      }
    }
  }
}

function performSkill1() {
  if (!player || !gameStarted || player.s1Cd > 0) return;
  if (player.mp < 25) {
    showToast(lang === 'hun' ? 'Nincs elég energiád!' : 'Not enough energy!', 'gold', 1500);
    return;
  }
  const cfg = RACE_CONFIG[player.raceId];
  player.mp = Math.max(0, player.mp - 25);
  player.s1Cd = 4.5 * (1 - getRelicBonus('cd'));
  sfx.skill();
  screenShake = 0.42;

  const fx = Math.sin(player.yaw);
  const fz = Math.cos(player.yaw);

  // Race-tailored 3D Signature Skill!
  spawnShockwave(player.x, player.y + 0.35, player.z, cfg.color, 9.0 + player.level * 0.8, 0.55);
  spawnBurstParticles(player.x, player.y + 1.5, player.z, cfg.color, 26, 10);

  if (player.raceId === 'vektroid') {
    // Gem'ini Dual-Drone 5-Bolt Fan Barrage!
    for (let i = -2; i <= 2; i++) {
      const a = player.yaw + i * 0.18;
      spawnProjectile(player.x, player.y + 1.8, player.z, Math.sin(a), Math.cos(a), 40, i % 2 === 0 ? 0x00e5ff : 0xf97316, Math.round(player.atk * 1.45), true);
    }
  } else {
    // Elemental AoE Blast + 3 Forward Bolts
    for (let i = -1; i <= 1; i++) {
      const a = player.yaw + i * 0.24;
      spawnProjectile(player.x, player.y + 1.5, player.z, Math.sin(a), Math.cos(a), 32, cfg.color, Math.round(player.atk * 1.35), true);
    }
  }

  // AoE damage around hero
  const rad = 8.5 + player.level * 0.7;
  for (const e of enemies) {
    if (e.dead) continue;
    const dist = Math.hypot(e.x - player.x, e.z - player.z);
    if (dist <= rad) {
      if (e.kind === 'demon_disguise') unmaskDemon(e);
      damageEnemy(e, Math.round(player.atk * 2.1));
    }
  }

  // Xerián Tidal heal bonus
  if (player.raceId === 'xerian' || player.raceId === 'heliark') {
    const heal = Math.round(player.maxHp * 0.18);
    player.hp = Math.min(player.maxHp, player.hp + heal);
    spawnFloatingText(player.x, player.y + 2.5, player.z, `+${heal} HP`, '#34d399');
  }
}

function performSkill2() {
  if (!player || !gameStarted || player.s2Cd > 0) return;
  player.s2Cd = 7.0 * (1 - getRelicBonus('cd'));
  player.shieldTimer = 3.6;
  sfx.shield();
  spawnShockwave(player.x, player.y + 0.5, player.z, 0x34d399, 5.5, 0.4);
  const heal = Math.round(player.maxHp * 0.14);
  player.hp = Math.min(player.maxHp, player.hp + heal);
  spawnFloatingText(player.x, player.y + 2.5, player.z, lang === 'hun' ? `PAJZS +${heal}` : `SHIELD +${heal}`, '#34d399');
}

function performDash() {
  if (!player || !gameStarted || player.s3Cd > 0) return;
  player.s3Cd = 2.6 * (1 - getRelicBonus('cd'));
  player.dashTimer = 0.22;
  player.invulnTimer = 0.4;
  player.dashDirX = Math.sin(player.yaw);
  player.dashDirZ = Math.cos(player.yaw);
  sfx.dash();
  spawnBurstParticles(player.x, player.y + 1.1, player.z, RACE_CONFIG[player.raceId].color, 14, 5);
}

function performInteract() {
  if (!player || !gameStarted) return;
  // 1. Evolve if ready!
  if (player.level < 6 && player.essence >= EVO_THRESHOLDS[player.level]) {
    evolvePlayer();
    return;
  }
  // 2. Unmask nearby disguised Sense-Demon
  for (const e of enemies) {
    if (!e.dead && e.kind === 'demon_disguise') {
      if (Math.hypot(e.x - player.x, e.z - player.z) < 9.5) {
        unmaskDemon(e);
        return;
      }
    }
  }
  // 3. Challenge Beme if near Valendor Core
  const beme = enemies.find((e) => e.id === 'boss_beme' && !e.dead);
  if (beme && Math.hypot(beme.x - player.x, beme.z - player.z) < 15) {
    activeBoss = beme;
    beme.aggroRange = 40;
    showToast(
      lang === 'hun'
        ? '„Megérkeztél. Hat különböző út, egyetlen sors — nézzünk szembe Valendor Magjában!”'
        : '"You have arrived. Six paths, one fate — face me in Valendor\'s Core!"',
      'beme',
      4500
    );
  }
}

function unmaskDemon(e) {
  if (e.unmasked) return;
  e.unmasked = true;
  e.kind = 'demon_true';
  e.name = e.trueName;
  e.sub = {
    hun: `Leleplezve! Rejtett jel: ${e.tell.hun}`,
    eng: `Unmasked! Hidden tell: ${e.tell.eng}`,
  };
  e.aggroRange = 28;

  // Replace mesh with towering True Sense-Demon!
  scene.remove(e.mesh);
  e.mesh = buildEnemyMesh('demon_true', e.color, 1.32, e.demonId);
  e.mesh.position.set(e.x, e.y, e.z);
  scene.add(e.mesh);

  spawnShockwave(e.x, e.y + 0.6, e.z, e.color, 8.5, 0.7);
  spawnBurstParticles(e.x, e.y + 2.0, e.z, e.color, 28, 9);
  screenShake = 0.45;
  sfx.skill();
  activeBoss = e;

  showToast(
    lang === 'hun'
      ? `👁️ ÁLCA LELEPLEZVE! ${e.trueName.hun} — Jel: ${e.tell.hun}!`
      : `👁️ DISGUISE UNMASKED! ${e.trueName.eng} — Tell: ${e.tell.eng}!`,
    'gold',
    4800
  );
}

function damageEnemy(e, rawDmg) {
  if (e.dead) return;
  let dmg = rawDmg * (1 + getRelicBonus('atk'));
  if ((e.kind === 'demon_true' || e.kind === 'demon_disguise') && getRelicBonus('demon') > 0) {
    dmg *= 1 + getRelicBonus('demon');
  }
  const isCrit = Math.random() < (0.14 + getRelicBonus('crit'));
  if (isCrit) dmg *= 1.65;
  dmg = Math.max(1, Math.round(dmg));

  e.hp = Math.max(0, e.hp - dmg);
  e.aggroRange = Math.max(e.aggroRange, 28);
  sfx.hit();

  // Knockback
  const kbDir = new THREE.Vector2(e.x - player.x, e.z - player.z).normalize();
  const nextX = e.x + kbDir.x * (e.kind === 'god_boss' ? 0.35 : 0.9);
  const nextZ = e.z + kbDir.y * (e.kind === 'god_boss' ? 0.35 : 0.9);
  if (getGroundInfo(nextX, nextZ).walkable) {
    e.x = nextX;
    e.z = nextZ;
  }

  // Lifesteal
  const ls = getRelicBonus('lifesteal') + (player.raceId === 'stelmar' ? 0.08 : 0);
  if (ls > 0) {
    player.hp = Math.min(player.maxHp, player.hp + Math.max(1, Math.round(dmg * ls)));
  }

  spawnBurstParticles(e.x, e.y + 1.5, e.z, isCrit ? 0xfef08a : e.color, isCrit ? 14 : 7, 5);
  spawnFloatingText(e.x, e.y + 2.4, e.z, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? '#fde047' : '#f8fafc');

  if (e.kind !== 'fauna') {
    activeBoss = e;
  }

  if (e.hp <= 0) {
    onEnemyDefeated(e);
  }
}

function onEnemyDefeated(e) {
  e.dead = true;
  e.mesh.visible = false;
  spawnShockwave(e.x, e.y + 0.5, e.z, e.color, 7.5, 0.6);
  spawnBurstParticles(e.x, e.y + 1.8, e.z, e.color, 32, 9);
  screenShake = e.kind === 'fauna' ? 0.2 : 0.55;

  const essGain = Math.round(e.essence * (1 + getRelicBonus('essence')));
  player.essence += essGain;
  player.score += e.score;
  player.mp = Math.min(player.maxMp, player.mp + 24);
  spawnFloatingText(e.x, e.y + 3.0, e.z, `+${essGain} ESS`, '#fbbf24');

  if (e.kind === 'fauna') {
    e.respawn = 18;
  } else if (e.kind === 'demon_true') {
    player.defeatedDemons.add(e.demonId);
    showToast(
      `[NEXALOR // DEUS_EX :: NULL-LINK] ${e.trueName.eng.toUpperCase()} — ${lang === 'hun' ? 'ÁLCA MEGSZŰNT. ÉRZELMI_INDEX: 0.00. ADAT RÖGZÍTVE.' : 'GUISE TERMINATED. EMOTION_INDEX: 0.00. DATA LOGGED.'}`,
      'cyan',
      4800
    );
  } else if (e.kind === 'horseman') {
    player.defeatedHorsemen.add(e.horsemanId);
    player.relics.push({
      id: e.horsemanId,
      name: e.relicName,
      buff: e.relicBuff,
      img: e.relicPortrait,
    });
    sfx.evolve();
    showToast(
      lang === 'hun'
        ? `🏆 LOVAS LEGYŐZVE! Megszerezted: ${e.relicName.hun} (${e.relicBuff})`
        : `🏆 HORSEMAN DEFEATED! Relics equipped: ${e.relicName.eng} (${e.relicBuff})`,
      'gold',
      5000
    );
  } else if (e.id === 'boss_deus_ex') {
    sfx.evolve();
    showToast(
      `[DEUS_EX :: NULL-LINK] ${lang === 'hun' ? 'A GÉPISTEN VISSZAVONULT NEXALOR MAGJÁBA. +2000 PONT!' : 'MACHINE GOD RETREATED TO NEXALOR CORE. +2000 PTS!'}`,
      'cyan',
      5200
    );
  } else if (e.id === 'boss_beme') {
    triggerCreationLoopVictory();
  }

  if (activeBoss === e) activeBoss = null;
  updateHeroHud();
}

function damagePlayer(amount) {
  if (!player || player.invulnTimer > 0) return;
  let dmg = amount * (1 - getRelicBonus('def'));
  if (player.shieldTimer > 0) {
    dmg *= 0.22;
    // Counter-blast!
    spawnShockwave(player.x, player.y + 0.8, player.z, 0x34d399, 6.2, 0.35);
    for (const e of enemies) {
      if (!e.dead && Math.hypot(e.x - player.x, e.z - player.z) < 6.5) {
        damageEnemy(e, Math.round(player.atk * 1.15));
      }
    }
  }
  dmg = Math.max(1, Math.round(dmg));
  player.hp = Math.max(0, player.hp - dmg);
  player.invulnTimer = 0.45;
  screenShake = 0.3;
  spawnFloatingText(player.x, player.y + 2.6, player.z, `-${dmg}`, '#f87171');

  if (player.hp <= 0) {
    // Respawn safely at current realm center with 100% HP (no frustrating hard-wipe!)
    const r = realmMap.get(player.currentRealmId) || REALMS[0];
    player.x = r.x;
    player.z = r.z + 4;
    player.y = getGroundInfo(player.x, player.z).y;
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    player.invulnTimer = 2.0;
    spawnShockwave(player.x, player.y + 0.5, player.z, 0x38bdf8, 6.5, 0.5);
    showToast(
      lang === 'hun'
        ? 'A földbe olvadt istenek hangja talpra állított! (HP feltöltve)'
        : 'The Earth-Merged Gods pull you back from the brink! (HP restored)',
      'beme',
      3500
    );
  }
}

/* ============================================================================
   CREATION LOOP 3D CINEMATIC FINALE
   ============================================================================ */
function triggerCreationLoopVictory() {
  creationLoopDone = true;
  cinematicTimer = 6.0;
  sfx.evolve();

  // Raise 6 colossal light pillars from the 6 primordial realms into the sky!
  const sixIds = ['cealmyra', 'elareth', 'khelldomar', 'evoxira', 'drahquloth', 'gorventhar'];
  for (const id of sixIds) {
    const r = realmMap.get(id);
    if (!r) continue;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 3.8, 120, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: r.accentColor,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    beam.position.set(r.x, 58, r.z);
    scene.add(beam);
    godPillars.push(beam);
  }

  const cfg = RACE_CONFIG[player.raceId];
  const evoName = cfg.evos[player.level - 1];
  $('end-kicker').textContent = lang === 'hun' ? `Lv ${player.level} · ${evoName} · 3D Finálé` : `Lv ${player.level} · ${evoName} · 3D Climax`;
  $('end-title').textContent = lang === 'hun' ? 'A Tragikus Teremtés-Hurok Bezárult' : 'The Tragic Creation Loop Closes';
  $('end-desc').textContent = lang === 'hun'
    ? `Amikor ${evoName} ereje összeért Bemével Valendor kristályos magjában, a hat ősi birodalom fényoszlopai az égbe törtek. Az idő visszafordult a Kezdetbe, hogy megszülessen Valendor — a világ azonban tovább él, és a föld alatt immár a te hangod is ott lüktet.`
    : `As ${evoName}'s power collided with Beme in Valendor's crystal Core, six pillars of light erupted across the realms. Time folded back to Genesis to birth Valendor — yet the world endures, and your voice now echoes forever beneath its soil.`;

  $('end-stats').innerHTML = `
    <div><div class="text-slate-400">${lang === 'hun' ? 'Pontszám' : 'Score'}</div><div class="text-lg font-black text-amber-300 font-mono">${player.score}</div></div>
    <div><div class="text-slate-400">${lang === 'hun' ? 'Lovasok' : 'Horsemen'}</div><div class="text-lg font-black text-emerald-300 font-mono">${player.defeatedHorsemen.size} / 8</div></div>
    <div><div class="text-slate-400">${lang === 'hun' ? 'Démonok' : 'Demons'}</div><div class="text-lg font-black text-sky-300 font-mono">${player.defeatedDemons.size} / 8</div></div>
  `;

  // Submit to shared Cloud Hall of Champions if signed in
  const cloudMsg = $('end-cloud-msg');
  if (window.ValendorCloud && typeof window.ValendorCloud.submitLeaderboardScore === 'function') {
    window.ValendorCloud.init().then(async () => {
      const u = window.ValendorCloud.getUser && window.ValendorCloud.getUser();
      if (u) {
        try {
          await window.ValendorCloud.submitLeaderboardScore({
            raceId: player.raceId,
            raceName: `${evoName} (3D)`,
            endingId: 'creation_loop_3d',
            endingTitle: lang === 'hun' ? '3D Teremtés-Hurok' : '3D Creation Loop',
            score: player.score,
            turns: Math.max(1, player.defeatedHorsemen.size + player.defeatedDemons.size + player.level),
            paraloidRun: player.raceId === 'paraloid',
          });
          cloudMsg.textContent = lang === 'hun' ? '☁️ 3D bajnoki eredmény rögzítve a Bajnokok Csarnokában!' : '☁️ 3D champion run recorded in the Hall of Champions!';
        } catch (_e) {
          cloudMsg.textContent = '';
        }
      }
    }).catch(() => {});
  }

  setTimeout(() => {
    $('end-modal').classList.remove('hidden');
  }, 1600);
}

/* ============================================================================
   VFX HELPERS (PROJECTILES, PARTICLES, SHOCKWAVES, FLOATING NUMBERS)
   ============================================================================ */
function spawnProjectile(x, y, z, dx, dz, speed, color, dmg, fromPlayer) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(fromPlayer ? 0.34 : 0.42, 10, 8),
    new THREE.MeshBasicMaterial({ color })
  );
  mesh.position.set(x, y, z);
  scene.add(mesh);
  projectiles.push({ mesh, x, y, z, dx, dz, speed, dmg, fromPlayer, color, life: 1.4 });
}

function spawnShockwave(x, y, z, color, maxRadius, dur) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.9, 32),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  scene.add(mesh);
  slashEffects.push({ mesh, life: dur, maxLife: dur, expandTo: maxRadius });
}

function spawnBurstParticles(x, y, z, color, count, speed) {
  const geo = new THREE.OctahedronGeometry(0.16, 0);
  const mat = new THREE.MeshBasicMaterial({ color });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    scene.add(m);
    particles.push({
      mesh: m,
      vx: Math.cos(a) * sp,
      vy: 2 + Math.random() * speed * 0.7,
      vz: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.35,
    });
  }
}

function spawnBossTelegraph(x, y, z, radius, color, delay, dmg) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.2, radius, 32),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.14, z);
  scene.add(mesh);
  telegraphs.push({ mesh, x, y, z, radius, color, timer: delay, maxTimer: delay, dmg });
}

function spawnFloatingText(wx, wy, wz, text, color) {
  const v = new THREE.Vector3(wx, wy, wz).project(camera);
  if (v.z > 1) return;
  const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
  const el = document.createElement('div');
  el.className = 'dmg-float text-sm sm:text-base';
  el.style.left = `${sx}px`;
  el.style.top = `${sy}px`;
  el.style.color = color;
  el.textContent = text;
  $('float-layer').appendChild(el);
  requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -44px) scale(1.12)';
    el.style.opacity = '0';
  });
  setTimeout(() => el.remove(), 780);
}

/* ============================================================================
   MAIN 60FPS UPDATE LOOP
   ============================================================================ */
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  // Ambient world & Ultra HDR water/motes animation
  if (ultraGfx) ultraGfx.update(dt);
  if (starPoints) starPoints.rotation.y += dt * 0.008;
  scene.traverse((obj) => {
    if (obj.userData.spin) obj.rotation.y += dt * obj.userData.spin;
    if (obj.userData.orbitRing) {
      obj.rotation.z += dt * 0.45 * obj.userData.orbitRing;
      obj.rotation.y += dt * 0.3;
    }
  });

  if (!gameStarted || !player) {
    // Live Close-Up Rotating 3D Hero Pedestal framed cleanly in the open left stage!
    if (showcaseGroup) {
      showcaseGroup.visible = true;
      if (showcaseHero) {
        const sud = showcaseHero.userData || {};
        if (sud.isHd2d) {
          showcaseHero.rotation.y = 0;
          const hHover = previewLevel >= 6 ? 0.35 + Math.sin(elapsed * 2.8) * 0.14 : 0.04;
          showcaseHero.position.y = hHover;
          if (sud.updateHd2dAnim) sud.updateHd2dAnim(dt, elapsed, false, false, camera);
        } else {
          if (!isDragging) showcaseYaw += dt * 0.55;
          showcaseHero.rotation.y = showcaseYaw;
          const hHover = previewLevel >= 6 ? 0.45 + Math.sin(elapsed * 2.8) * 0.16 : 0.04;
          showcaseHero.position.y = hHover;
          if (sud.updateGlbAnim) sud.updateGlbAnim(dt, elapsed, false, false);
          else if (sud.mixer) sud.mixer.update(dt);
          if (sud.wings) sud.wings.rotation.y = Math.sin(elapsed * 3.6) * 0.14;
          if (sud.drones) sud.drones.position.y = Math.sin(elapsed * 3.0) * 0.16;
          if (sud.halo) sud.halo.rotation.z = elapsed * 0.85;
          if (sud.cape) sud.cape.rotation.x = 0.08 + Math.sin(elapsed * 2.4) * 0.08;
        }
      }
      const dist = 5.6 + (previewLevel - 1) * 0.42;
      const focusY = 63.65 + (previewLevel - 1) * 0.25;
      const xShift = window.innerWidth >= 1024 ? 1.45 : 0;
      camera.position.set(xShift, focusY + 0.75, dist);
      camera.lookAt(xShift, focusY, 0);
    }
    if (ultraGfx) ultraGfx.render(); else renderer.render(scene, camera);
    return;
  }

  updatePlayer(dt, elapsed);
  updateCrystals(dt, elapsed);
  updateEnemies(dt, elapsed);
  updateProjectilesAndVfx(dt);
  updateCamera(dt, elapsed);
  drawMinimap();
  updateLiveHud();

  if (ultraGfx) ultraGfx.render(); else renderer.render(scene, camera);
}

function updatePlayer(dt, elapsed) {
  // Cooldowns & regeneration
  player.atkCd = Math.max(0, player.atkCd - dt);
  player.s1Cd = Math.max(0, player.s1Cd - dt);
  player.s2Cd = Math.max(0, player.s2Cd - dt);
  player.s3Cd = Math.max(0, player.s3Cd - dt);
  player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.mp = Math.min(player.maxMp, player.mp + dt * 9.5);
  player.hp = Math.min(player.maxHp, player.hp + dt * (1.2 + getRelicBonus('regen') * 12));

  // Keyboard camera rotation
  if (keys['KeyQ']) camYaw += dt * 2.1;
  if (keys['KeyE']) camYaw -= dt * 2.1;

  // Movement input (camera-relative WASD + Touch joystick)
  let inX = joyVec.x;
  let inZ = joyVec.y;
  if (keys['KeyW'] || keys['ArrowUp']) inZ -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) inZ += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) inX += 1;

  let moveX = 0;
  let moveZ = 0;
  let moving = false;

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    moveX = player.dashDirX * player.speed * 2.55 * dt;
    moveZ = player.dashDirZ * player.speed * 2.55 * dt;
    moving = true;
  } else if (Math.hypot(inX, inZ) > 0.08) {
    const len = Math.hypot(inX, inZ);
    inX /= len;
    inZ /= len;
    // Rotate input by camYaw
    const sinY = Math.sin(camYaw);
    const cosY = Math.cos(camYaw);
    const wx = inX * cosY + inZ * sinY;
    const wz = -inX * sinY + inZ * cosY;
    moveX = wx * player.speed * dt;
    moveZ = wz * player.speed * dt;
    const targetYaw = Math.atan2(wx, wz);
    let diff = targetYaw - player.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.yaw += diff * Math.min(1, dt * 14);
    moving = true;
  }

  // Slide collision against island/bridge edges
  const tryFull = getGroundInfo(player.x + moveX, player.z + moveZ);
  if (tryFull.walkable) {
    player.x += moveX;
    player.z += moveZ;
    player.y = THREE.MathUtils.lerp(player.y, tryFull.y, Math.min(1, dt * 14));
  } else {
    const tryX = getGroundInfo(player.x + moveX, player.z);
    if (tryX.walkable) {
      player.x += moveX;
      player.y = THREE.MathUtils.lerp(player.y, tryX.y, Math.min(1, dt * 14));
    } else {
      const tryZ = getGroundInfo(player.x, player.z + moveZ);
      if (tryZ.walkable) {
        player.z += moveZ;
        player.y = THREE.MathUtils.lerp(player.y, tryZ.y, Math.min(1, dt * 14));
      }
    }
  }

  // Realm transition detection
  const curRealm = getGroundInfo(player.x, player.z).realm;
  if (curRealm && curRealm.id !== player.currentRealmId) {
    player.currentRealmId = curRealm.id;
    announceRealm(curRealm);
  }

  // Animate articulated 3D hero mesh
  const hover = player.level >= 6 ? 0.55 + Math.sin(elapsed * 3.2) * 0.22 : 0;
  player.mesh.position.set(player.x, player.y + hover, player.z);
  player.mesh.rotation.y = player.yaw;
  heroLight.position.set(player.x, player.y + 3.2, player.z);
  heroLight.color.setHex(RACE_CONFIG[player.raceId].color);

  const ud = player.mesh.userData;
  if (ud) {
    if (ud.updateHd2dAnim) {
      ud.updateHd2dAnim(dt, elapsed, moving, player.atkCd > 0.12, camera);
    } else if (ud.updateGlbAnim) {
      ud.updateGlbAnim(dt, elapsed, moving, player.atkCd > 0.12);
    } else if (ud.mixer) {
      ud.mixer.update(dt);
    }
    if (!ud.isCustomGlb && ud.leftLeg && ud.rightLeg && ud.leftArm && ud.rightArm) {
      if (moving && player.level < 6) {
        player.walkPhase += dt * 11;
        const swing = Math.sin(player.walkPhase);
        ud.leftLeg.rotation.x = swing * 0.65;
        ud.rightLeg.rotation.x = -swing * 0.65;
        if (ud.leftLeg.userData.lower) ud.leftLeg.userData.lower.rotation.x = Math.max(0, -swing * 0.55);
        if (ud.rightLeg.userData.lower) ud.rightLeg.userData.lower.rotation.x = Math.max(0, swing * 0.55);
        ud.leftArm.rotation.x = -swing * 0.45;
        ud.rightArm.rotation.x = player.atkCd > 0.12 ? -1.45 : swing * 0.45;
        if (ud.cape) ud.cape.rotation.x = 0.34 + Math.abs(swing) * 0.18;
      } else {
        ud.leftLeg.rotation.x *= 0.85;
        ud.rightLeg.rotation.x *= 0.85;
        if (ud.leftLeg.userData.lower) ud.leftLeg.userData.lower.rotation.x *= 0.85;
        if (ud.rightLeg.userData.lower) ud.rightLeg.userData.lower.rotation.x *= 0.85;
        ud.leftArm.rotation.x *= 0.85;
        ud.rightArm.rotation.x = player.atkCd > 0.12 ? -1.45 : ud.rightArm.rotation.x * 0.85;
        if (ud.cape) ud.cape.rotation.x = 0.08 + Math.sin(elapsed * 2.2) * 0.06;
      }
    }
    if (ud.wings) ud.wings.rotation.y = Math.sin(elapsed * 4.5) * 0.16;
    if (ud.drones) ud.drones.position.y = Math.sin(elapsed * 3.5) * 0.18;
    if (ud.halo) ud.halo.rotation.z = elapsed * 0.9;
    if (ud.shieldDome) ud.shieldDome.visible = player.shieldTimer > 0;
  }
}

function updateCrystals(dt, elapsed) {
  for (const c of crystals) {
    if (c.collected) {
      c.respawn -= dt;
      if (c.respawn <= 0) {
        c.collected = false;
        c.mesh.visible = true;
      }
      continue;
    }
    c.mesh.rotation.y += dt * 1.6;
    c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.5 + c.x) * 0.25;
    if (Math.hypot(player.x - c.x, player.z - c.z) < 2.4) {
      c.collected = true;
      c.mesh.visible = false;
      c.respawn = 24;
      const ess = Math.round(35 * (1 + getRelicBonus('essence')));
      player.essence += ess;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2));
      player.mp = Math.min(player.maxMp, player.mp + 35);
      player.score += 50;
      sfx.pickup();
      spawnBurstParticles(c.x, c.baseY, c.z, 0xfbbf24, 12, 4.5);
      spawnFloatingText(c.x, c.baseY + 1.2, c.z, `+${ess} ESS`, '#fde047');
      updateHeroHud();
    }
  }
}

function updateEnemies(dt, elapsed) {
  let nearbyPrompt = null;

  for (const e of enemies) {
    if (e.dead) {
      if (e.respawn > 0) {
        e.respawn -= dt;
        if (e.respawn <= 0) {
          e.dead = false;
          e.hp = e.maxHp;
          e.x = e.homeX;
          e.z = e.homeZ;
          e.mesh.position.set(e.x, e.y, e.z);
          e.mesh.visible = true;
        }
      }
      continue;
    }

    const dx = player.x - e.x;
    const dz = player.z - e.z;
    const dist = Math.hypot(dx, dz);

    // Check interactable prompts
    if (e.kind === 'demon_disguise' && dist < 9.5) {
      nearbyPrompt = lang === 'hun'
        ? `[F] Rejtett jel vizsgálata — ${e.name.hun}`
        : `[F] Inspect Hidden Tell — ${e.name.eng}`;
    } else if (e.id === 'boss_beme' && dist < 15 && activeBoss !== e) {
      nearbyPrompt = lang === 'hun'
        ? (player.level >= 6 ? '[F] Szembesülés Bemével (6. Szintű Finálé!)' : '[F] Beme kihívása (Ajánlott: Lv 6)')
        : (player.level >= 6 ? '[F] Confront Beme (Level 6 Climax!)' : '[F] Challenge Beme (Recommended: Lv 6)');
    }

    // Idle hover / spin for divine bosses & demons
    if (e.kind === 'god_boss' || e.kind === 'demon_true') {
      e.mesh.position.y = e.y + Math.sin(elapsed * 2.4 + e.homeX) * 0.35;
    }
    if (e.mesh.userData && (e.mesh.userData.updateHd2dAnim || e.mesh.userData.updateGlbAnim)) {
      const chasing = (e.kind !== 'demon_disguise' && dist < e.aggroRange && dist > e.attackRange * 0.85) || e.kind === 'fauna';
      const striking = e.cd > 1.1;
      if (e.mesh.userData.updateHd2dAnim) {
        e.mesh.userData.updateHd2dAnim(dt, elapsed, chasing, striking, camera);
      } else {
        e.mesh.userData.updateGlbAnim(dt, elapsed, chasing, striking);
      }
    }

    // AI chase & combat
    if (e.kind !== 'demon_disguise' && dist < e.aggroRange) {
      if (e.kind !== 'fauna' && dist < 24) activeBoss = e;
      const angle = Math.atan2(dx, dz);
      e.mesh.rotation.y = angle;

      if (dist > e.attackRange * 0.85) {
        const nx = e.x + (dx / (dist || 1)) * e.speed * dt;
        const nz = e.z + (dz / (dist || 1)) * e.speed * dt;
        const gInfo = getGroundInfo(nx, nz);
        if (gInfo.walkable) {
          e.x = nx;
          e.z = nz;
          e.y = gInfo.y;
        }
      }

      e.cd = Math.max(0, e.cd - dt);
      if (dist <= e.attackRange && e.cd <= 0) {
        e.cd = e.kind === 'god_boss' ? 1.45 : 1.75;
        damagePlayer(e.atk);
      }

      // Boss ranged bolts & ground AoE telegraphs
      if (e.kind === 'horseman' || e.kind === 'demon_true' || e.kind === 'god_boss') {
        e.aoeCd = (e.aoeCd ?? 3.5) - dt;
        if (e.aoeCd <= 0 && dist < 22) {
          e.aoeCd = e.kind === 'god_boss' ? 3.2 : 4.6;
          spawnBossTelegraph(player.x, player.y, player.z, e.kind === 'god_boss' ? 4.4 : 3.2, e.color, 1.15, Math.round(e.atk * 1.35));
          const ux = dx / (dist || 1);
          const uz = dz / (dist || 1);
          spawnProjectile(e.x, e.y + 2.1, e.z, ux, uz, 22, e.color, Math.round(e.atk * 0.9), false);
        }
      }
    } else if (e.kind === 'fauna') {
      // Gentle patrol around home
      const pa = elapsed * 0.6 + e.homeX;
      const tx = e.homeX + Math.cos(pa) * 3.2;
      const tz = e.homeZ + Math.sin(pa) * 3.2;
      if (getGroundInfo(tx, tz).walkable) {
        e.mesh.rotation.y = Math.atan2(tx - e.x, tz - e.z);
        e.x = THREE.MathUtils.lerp(e.x, tx, dt * 1.5);
        e.z = THREE.MathUtils.lerp(e.z, tz, dt * 1.5);
      }
    }

    e.mesh.position.x = e.x;
    e.mesh.position.z = e.z;
    if (e.kind !== 'god_boss' && e.kind !== 'demon_true') {
      e.mesh.position.y = e.y;
    }
  }

  // Show Evolve prompt with top priority if ready!
  const evolveReady = player.level < 6 && player.essence >= EVO_THRESHOLDS[player.level];
  const promptWrap = $('interact-prompt');
  const promptBtn = $('btn-interact-float');
  if (evolveReady) {
    const nextName = RACE_CONFIG[player.raceId].evos[player.level];
    promptBtn.textContent = lang === 'hun' ? `⬆️ [F] EVOLÚCIÓ → Lv ${player.level + 1} (${nextName})` : `⬆️ [F] EVOLVE → Lv ${player.level + 1} (${nextName})`;
    promptWrap.classList.remove('hidden');
  } else if (nearbyPrompt) {
    promptBtn.textContent = nearbyPrompt;
    promptWrap.classList.remove('hidden');
  } else {
    promptWrap.classList.add('hidden');
  }
}

function updateProjectilesAndVfx(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.dx * p.speed * dt;
    p.z += p.dz * p.speed * dt;
    p.mesh.position.set(p.x, p.y, p.z);

    let hit = false;
    if (p.fromPlayer) {
      for (const e of enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - p.x, e.z - p.z) < 2.2) {
          if (e.kind === 'demon_disguise') unmaskDemon(e);
          damageEnemy(e, p.dmg);
          hit = true;
          break;
        }
      }
    } else {
      if (Math.hypot(player.x - p.x, player.z - p.z) < 1.6) {
        damagePlayer(p.dmg);
        hit = true;
      }
    }

    if (hit || p.life <= 0) {
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vy -= 14 * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.4));
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      particles.splice(i, 1);
    }
  }

  for (let i = slashEffects.length - 1; i >= 0; i--) {
    const fx = slashEffects[i];
    fx.life -= dt;
    const progress = 1 - Math.max(0, fx.life / fx.maxLife);
    if (fx.expandTo) {
      const sc = 1 + progress * fx.expandTo;
      fx.mesh.scale.set(sc, sc, 1);
    }
    fx.mesh.material.opacity = (1 - progress) * 0.9;
    if (fx.life <= 0) {
      scene.remove(fx.mesh);
      slashEffects.splice(i, 1);
    }
  }

  for (let i = telegraphs.length - 1; i >= 0; i--) {
    const tg = telegraphs[i];
    tg.timer -= dt;
    const p = 1 - Math.max(0, tg.timer / tg.maxTimer);
    tg.mesh.material.opacity = 0.25 + p * 0.55;
    if (tg.timer <= 0) {
      spawnShockwave(tg.x, tg.y + 0.3, tg.z, tg.color, tg.radius * 1.2, 0.4);
      if (Math.hypot(player.x - tg.x, player.z - tg.z) <= tg.radius) {
        damagePlayer(tg.dmg);
      }
      scene.remove(tg.mesh);
      telegraphs.splice(i, 1);
    }
  }
}

function updateCamera(dt, elapsed) {
  if (cinematicTimer > 0) {
    cinematicTimer -= dt;
    const a = elapsed * 0.55;
    camera.position.set(Math.sin(a) * 58, 28, Math.cos(a) * 58);
    camera.lookAt(0, 8, 0);
    return;
  }

  const targetX = player.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
  const targetY = player.y + 2.4 + Math.sin(camPitch) * camDist;
  const targetZ = player.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, Math.min(1, dt * 10));
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, Math.min(1, dt * 10));
  camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, Math.min(1, dt * 10));

  if (screenShake > 0) {
    screenShake = Math.max(0, screenShake - dt * 1.8);
    camera.position.x += (Math.random() - 0.5) * screenShake;
    camera.position.y += (Math.random() - 0.5) * screenShake;
  }

  camera.lookAt(player.x, player.y + 1.8, player.z);
}

/* ============================================================================
   HUD, MINIMAP, PORTALS & TOASTS
   ============================================================================ */
let toastTimeout = null;
function showToast(text, style = 'gold', duration = 3500) {
  const box = $('toast-box');
  const inner = $('toast-inner');
  inner.className = style === 'cyan'
    ? 'hud-cyan rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm leading-relaxed'
    : style === 'beme'
    ? 'hud-glass rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm leading-relaxed italic text-amber-100 border-violet-400/70'
    : 'hud-glass rounded-xl px-4 py-2.5 text-center text-xs sm:text-sm leading-relaxed font-semibold text-amber-200 border-amber-400/70';
  inner.textContent = text;
  box.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => box.classList.add('hidden'), duration);
}

function announceRealm(r) {
  $('realm-name').textContent = t(r.name);
  $('realm-elem').textContent = t(r.element);
  $('realm-whisper').textContent = t(r.whisper);
}

function updateHeroHud() {
  if (!player) return;
  const cfg = RACE_CONFIG[player.raceId];
  const evoName = cfg.evos[player.level - 1];
  $('hero-portrait').src = `/assets/portraits/evos/${player.raceId}_lv${player.level}.jpg`;
  $('hero-lvl-badge').textContent = `Lv ${player.level}`;
  $('hero-title').textContent = `${evoName} · ${player.raceId.charAt(0).toUpperCase() + player.raceId.slice(1)}`;
  $('hero-score').textContent = `${player.score} pt`;
  $('mp-label').textContent = t(cfg.currency);
  $('lbl-s1').textContent = t(cfg.skillName);

  // Equipped Horsemen Relics strip
  $('relic-strip').innerHTML = player.relics
    .map((rel) => `<img src="${rel.img}" title="${t(rel.name)} (${rel.buff})" class="w-6 h-6 rounded border border-amber-400/80 object-cover bg-black" />`)
    .join('');

  $('stat-horsemen').textContent = `${lang === 'hun' ? 'Lovasok' : 'Horsemen'}: ${player.defeatedHorsemen.size}/8`;
  $('stat-demons').textContent = `${lang === 'hun' ? 'Démonok' : 'Demons'}: ${player.defeatedDemons.size}/8`;

  const obj = $('obj-text');
  if (creationLoopDone) {
    obj.textContent = lang === 'hun'
      ? '✨ Teremtés-Hurok teljesítve! Szabadon felfedezheted mind a 8 birodalmat vagy kihívhatod Deus Ex-et Nexalorban.'
      : '✨ Creation Loop complete! Roam all 8 realms freely or challenge Deus Ex in Nexalor.';
  } else if (player.level >= 6) {
    obj.textContent = lang === 'hun'
      ? '⚡ 6. szint elérve! Lépj be Valendor Magjába (0,0) és nézz szembe Bemével!'
      : '⚡ Level 6 reached! Enter Valendor Core (0,0) and confront Beme!';
  } else {
    const req = EVO_THRESHOLDS[player.level];
    obj.textContent = lang === 'hun'
      ? `Gyűjts ${req} Esszenciát (jelenleg: ${player.essence}) a(z) ${player.level + 1}. szintű evolúcióhoz!`
      : `Gather ${req} Essence (now: ${player.essence}) to evolve to Level ${player.level + 1}!`;
  }
}

function updateLiveHud() {
  if (!player) return;
  $('hp-txt').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  $('hp-bar').style.width = `${(player.hp / player.maxHp) * 100}%`;
  $('mp-txt').textContent = `${Math.floor(player.mp)} / ${player.maxMp}`;
  $('mp-bar').style.width = `${(player.mp / player.maxMp) * 100}%`;

  const req = player.level < 6 ? EVO_THRESHOLDS[player.level] : EVO_THRESHOLDS[5];
  const pct = player.level >= 6 ? 100 : Math.min(100, (player.essence / req) * 100);
  $('evo-txt').textContent = player.level >= 6 ? 'MAX (Lv 6)' : `${player.essence} / ${req}`;
  $('evo-bar').style.width = `${pct}%`;

  const evoBtn = $('btn-evolve');
  if (player.level < 6 && player.essence >= req) {
    evoBtn.classList.remove('hidden');
  } else {
    evoBtn.classList.add('hidden');
  }

  // Cooldown masks
  const setCd = (id, val) => {
    const el = $(id);
    if (val > 0.05) {
      el.textContent = val.toFixed(1);
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  };
  setCd('cd-1', player.s1Cd);
  setCd('cd-2', player.s2Cd);
  setCd('cd-3', player.s3Cd);

  // Active Boss Bar
  const bossHud = $('boss-hud');
  if (activeBoss && !activeBoss.dead && Math.hypot(activeBoss.x - player.x, activeBoss.z - player.z) < 34) {
    bossHud.classList.remove('hidden');
    $('boss-portrait').src = activeBoss.portrait;
    $('boss-name').textContent = t(activeBoss.name);
    $('boss-sub').textContent = t(activeBoss.sub);
    $('boss-hp-txt').textContent = `${Math.ceil(activeBoss.hp)} / ${activeBoss.maxHp}`;
    $('boss-hp-bar').style.width = `${(activeBoss.hp / activeBoss.maxHp) * 100}%`;
  } else {
    bossHud.classList.add('hidden');
  }
}

function drawMinimap() {
  const cv = $('minimap');
  if (!cv || !player) return;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  const scale = 0.62;
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, w, h);

  // Bridges
  ctx.strokeStyle = 'rgba(212, 175, 95, 0.35)';
  ctx.lineWidth = 2;
  for (const [aId, bId] of BRIDGES) {
    const a = realmMap.get(aId);
    const b = realmMap.get(bId);
    ctx.beginPath();
    ctx.moveTo(cx + a.x * scale, cy + a.z * scale);
    ctx.lineTo(cx + b.x * scale, cy + b.z * scale);
    ctx.stroke();
  }

  // Realms
  for (const r of REALMS) {
    const rx = cx + r.x * scale;
    const ry = cy + r.z * scale;
    ctx.fillStyle = '#' + r.accentColor.toString(16).padStart(6, '0') + '44';
    ctx.strokeStyle = '#' + r.accentColor.toString(16).padStart(6, '0');
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(rx, ry, r.radius * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Enemies
  for (const e of enemies) {
    if (e.dead) continue;
    ctx.fillStyle = e.kind === 'horseman' ? '#f97316' : e.kind === 'god_boss' ? '#e879f9' : e.kind.startsWith('demon') ? '#38bdf8' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(cx + e.x * scale, cy + e.z * scale, e.kind === 'fauna' ? 1.8 : 2.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot + facing arrow
  const px = cx + player.x * scale;
  const py = cy + player.z * scale;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, 3.6, 0, Math.PI * 2);
  ctx.fill();
}

function teleportToRealm(realmId) {
  const r = realmMap.get(realmId);
  if (!r || !player) return;
  player.x = r.x;
  player.z = r.z + 5;
  player.y = getGroundInfo(player.x, player.z).y;
  player.currentRealmId = r.id;
  spawnShockwave(player.x, player.y + 0.5, player.z, r.accentColor, 7, 0.55);
  sfx.shield();
  announceRealm(r);
  $('map-modal').classList.add('hidden');
}

/* ============================================================================
   UI RENDERING & EVENT BINDING
   ============================================================================ */
function renderStartScreen() {
  const isHun = lang === 'hun';
  $('start-hun').className = `px-2.5 py-1 text-xs font-bold rounded-md ${isHun ? 'bg-amber-500 text-black' : 'text-slate-300'}`;
  $('start-eng').className = `px-2.5 py-1 text-xs font-bold rounded-md ${!isHun ? 'bg-amber-500 text-black' : 'text-slate-300'}`;
  $('btn-lang-hud').textContent = isHun ? 'HUN' : 'ENG';
  $('start-title').textContent = isHun ? 'A 8 Birodalom 3D Világa' : 'The 3D World of the 8 Realms';
  $('start-sub').textContent = isHun
    ? 'Válassz egyet a 8 kanonikus faj közül! Harcolj valós időben 3D-ben, lépj szintet 1→6. szintig (Isteni / Deus Ex forma), győzd le a 8 Lovast és leplezd le a 8 Érzék-Démont!'
    : 'Choose any of the 8 canonical races! Fight in real-time 3D, evolve Lv 1→6 (God / Deus Ex form), defeat the 8 mounted Horsemen, and unmask the 8 Sense-Demons!';
  $('btn-start-3d').textContent = isHun ? '⚔️ Belépés a 3D Világba →' : '⚔️ Enter 3D World →';

  $('lbl-atk').textContent = isHun ? 'Támadás' : 'Strike';
  $('lbl-s2').textContent = isHun ? 'Pajzs' : 'Shield';
  $('lbl-s3').textContent = isHun ? 'Kitérés' : 'Dash';
  $('lbl-evo-btn').textContent = isHun ? 'Evolúció!' : 'Evolve!';
  $('btn-map').textContent = isHun ? '🗺️ Birodalmak (M)' : '🗺️ Realms (M)';
  $('btn-help').textContent = isHun ? '⌨️ Irányítás' : '⌨️ Controls';
  $('obj-title').textContent = isHun ? 'Küldetés' : 'Objective';

  const RACE_LABELS = { aerithar: 'Aerithar', gorhun: 'Gorhûn', drahmari: 'Drahmari', xerian: 'Xerián', stelmar: 'Stelmar', heliark: 'Heliark', paraloid: 'Paraloid', vektroid: 'Vektroid' };
  const grid = $('race-grid');
  grid.innerHTML = Object.entries(RACE_CONFIG).map(([id, cfg]) => {
    const selected = id === selectedRaceId;
    const realm = realmMap.get(cfg.realm) || REALMS[0];
    const rLabel = RACE_LABELS[id] || id;
    return `
      <button type="button" data-pick-race="${id}" class="text-left rounded-xl p-2 border transition-all flex items-center gap-2.5 ${
        selected ? 'bg-amber-500/20 border-amber-400 ring-2 ring-amber-400/50' : 'bg-black/45 border-white/15 hover:border-amber-400/60'
      }">
        <img src="/assets/portraits/evos/${id}_lv1.jpg" alt="${rLabel}" class="w-12 h-12 rounded-lg object-cover border border-amber-400/50 shrink-0 bg-black" />
        <div class="min-w-0">
          <div class="text-xs font-black text-amber-100 uppercase tracking-wide truncate">${rLabel}</div>
          <div class="text-[10px] text-amber-300 truncate">${t(realm.name)} · ${t(realm.element)}</div>
          <div class="text-[10px] text-slate-300 truncate">${cfg.evos[0]} → ${cfg.evos[5]}</div>
        </div>
      </button>
    `;
  }).join('');

  const cur = RACE_CONFIG[selectedRaceId];
  const curRealm = realmMap.get(cur.realm) || REALMS[0];
  $('selected-summary').innerHTML = `
    <div class="font-bold text-amber-200">${(RACE_LABELS[selectedRaceId] || selectedRaceId).toUpperCase()} — ${cur.evos.join(' → ')}</div>
    <div class="text-slate-300">${t(cur.style)} · <b>${t(cur.skillName)}</b> · ${t(curRealm.name)}</div>
  `;

  // Populate Fast-Travel Portal Modal
  $('portal-grid').innerHTML = REALMS.map((r) => `
    <button type="button" data-warp="${r.id}" class="text-left rounded-xl p-3 bg-black/50 border border-white/15 hover:border-amber-400 transition-all space-y-1">
      <div class="flex items-center justify-between gap-1">
        <span class="font-bold text-xs text-amber-200">${t(r.name)}</span>
        <span class="w-2.5 h-2.5 rounded-full" style="background:#${r.accentColor.toString(16).padStart(6, '0')}"></span>
      </div>
      <div class="text-[10px] text-slate-300">${t(r.element)}</div>
      <div class="text-[10px] text-amber-400/90">${lang === 'hun' ? 'Ugrás →' : 'Warp →'}</div>
    </button>
  `).join('');

  if (player) {
    updateHeroHud();
    announceRealm(realmMap.get(player.currentRealmId) || REALMS[0]);
  }
  // Sync Lv 1-6 preview tier button highlight & 3D showcase model
  const tierWrap = $('preview-tier-btns');
  if (tierWrap) {
    tierWrap.querySelectorAll('[data-preview-lvl]').forEach((b) => {
      const lv = Number(b.dataset.previewLvl);
      const on = lv === previewLevel;
      b.className = on
        ? 'px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500 text-black shadow'
        : 'px-2.5 py-1 rounded-lg text-xs font-bold bg-white/10 text-slate-200 hover:bg-white/20';
    });
  }
  refreshShowcaseHero();
}

function toggleCloseCam() {
  closeCam = !closeCam;
  camDist = closeCam ? 5.6 : 11.2;
  camPitch = closeCam ? 0.18 : 0.26;
  const btn = $('btn-cam-zoom');
  if (btn) {
    btn.textContent = closeCam
      ? (lang === 'hun' ? '🔭 Akció Kamera (C)' : '🔭 Action Cam (C)')
      : (lang === 'hun' ? '🔍 Közelkép (C)' : '🔍 Close-Up (C)');
  }
}

function startGameNow(raceId, startLevel = 1) {
  selectedRaceId = RACE_CONFIG[raceId] ? raceId : selectedRaceId;
  sfx.init();
  gameStarted = true;
  creationLoopDone = false;
  if (showcaseGroup) showcaseGroup.visible = false;
  $('start-overlay').classList.add('hidden');
  $('hud-top').classList.remove('hidden');
  $('hud-bottom').classList.remove('hidden');
  populateWorld();
  spawnPlayer(selectedRaceId);
  if (startLevel > 1 && startLevel <= 6) {
    for (let lv = 2; lv <= startLevel; lv++) {
      player.essence = Math.max(player.essence, EVO_THRESHOLDS[lv - 1]);
      evolvePlayer();
    }
  }
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    $('touch-joy').classList.remove('hidden');
  }
}

function bindEvents() {
  // Start screen race selection & Lv 1-6 3D preview
  $('race-grid').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-pick-race]');
    if (!btn) return;
    selectedRaceId = btn.dataset.pickRace;
    renderStartScreen();
  });

  const tierWrap = $('preview-tier-btns');
  if (tierWrap) {
    tierWrap.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-preview-lvl]');
      if (!btn) return;
      previewLevel = Math.max(1, Math.min(6, Number(btn.dataset.previewLvl) || 1));
      renderStartScreen();
    });
  }

  const switchLang = (l) => {
    lang = l;
    localStorage.setItem('valendor_lang', l);
    renderStartScreen();
  };
  $('start-hun').addEventListener('click', () => switchLang('hun'));
  $('start-eng').addEventListener('click', () => switchLang('eng'));
  $('btn-lang-hud').addEventListener('click', () => switchLang(lang === 'hun' ? 'eng' : 'hun'));

  $('btn-start-3d').addEventListener('click', () => startGameNow(selectedRaceId));

  // Top bar, Ultra Graphics & Modals
  const syncSkyButtons = (preset) => {
    if (!preset) return;
    const lbl = lang === 'hun' ? preset.labelHun : preset.labelEng;
    if ($('btn-sky')) $('btn-sky').textContent = lbl;
    if ($('btn-sky-start')) $('btn-sky-start').textContent = lbl;
    if (starPoints) starPoints.visible = preset.id === 'neon';
  };
  const onCycleSky = () => {
    if (!ultraGfx) return;
    syncSkyButtons(ultraGfx.cyclePreset());
  };
  if ($('btn-sky')) $('btn-sky').addEventListener('click', onCycleSky);
  if ($('btn-sky-start')) $('btn-sky-start').addEventListener('click', onCycleSky);

  if ($('btn-quality')) {
    $('btn-quality').addEventListener('click', () => {
      if (!ultraGfx) return;
      const on = ultraGfx.setUltra(!ultraGfx.isUltra());
      $('btn-quality').textContent = on
        ? (lang === 'hun' ? '⚡ Ultra HDR' : '⚡ Ultra HDR')
        : (lang === 'hun' ? '⚙️ Közepes' : '⚙️ Medium');
    });
  }

  // Full Interactive .GLB 3D Character Model Studio (Multi-Slot, Persistent IndexedDB, Drag & Drop)
  const getActiveHeroSlotKey = () => {
    const r = (player && player.raceId) || selectedRaceId || 'vektroid';
    const l = (player && player.level) || previewLevel || 1;
    return `${r}_lv${l}`;
  };

  const hotSwapActiveMeshes = () => {
    refreshShowcaseHero();
    if (player) {
      const oldY = player.y;
      const oldYaw = player.yaw;
      scene.remove(player.mesh);
      player.mesh = buildHeroMesh(player.raceId, player.level);
      player.mesh.position.set(player.x, oldY, player.z);
      player.mesh.rotation.y = oldYaw;
      scene.add(player.mesh);
    }
    enemies.forEach((e) => {
      if (!e || e.dead) return;
      const extraId = e.kind === 'horseman'
        ? (e.id || '').replace(/^horseman_/, '')
        : e.kind === 'god_boss'
          ? e.id
          : (e.demonId || '');
      const slot = glbStudio.resolveEnemySlot(e.kind, extraId);
      if (slot || (e.mesh && e.mesh.userData && e.mesh.userData.isCustomGlb)) {
        const pos = e.mesh.position.clone();
        const rotY = e.mesh.rotation.y;
        scene.remove(e.mesh);
        const sc = e.kind === 'horseman' ? 1.18 : e.kind === 'god_boss' ? 1.3 : 1.32;
        e.mesh = buildEnemyMesh(e.kind, e.color, sc, extraId);
        e.mesh.position.copy(pos);
        e.mesh.rotation.y = rotY;
        scene.add(e.mesh);
      }
    });
  };

  const renderGlbStudioModal = () => {
    const heroKey = getActiveHeroSlotKey();
    if ($('glb-source-preview')) $('glb-source-preview').src = `/assets/source3d/${heroKey}.jpg`;
    if ($('glb-source-label')) {
      $('glb-source-label').textContent = lang === 'hun'
        ? `Aktuális hős: ${heroKey}`
        : `Active Hero: ${heroKey}`;
    }
    if ($('btn-dl-hero-source')) {
      $('btn-dl-hero-source').href = `/api/3d/source-image/${heroKey}`;
      $('btn-dl-hero-source').setAttribute('download', `${heroKey}.jpg`);
    }

    const loaded = glbStudio.listLoaded();
    if ($('glb-count-pill')) {
      if (loaded.length > 0) {
        $('glb-count-pill').textContent = `${loaded.length} .GLB`;
        $('glb-count-pill').classList.remove('hidden');
      } else {
        $('glb-count-pill').classList.add('hidden');
      }
    }
    if ($('btn-glb-clear-all')) {
      $('btn-glb-clear-all').classList.toggle('hidden', loaded.length === 0);
    }
    const listEl = $('glb-loaded-list');
    if (!listEl) return;
    if (loaded.length === 0) {
      listEl.innerHTML = `<div class="text-[11px] text-slate-400 italic py-2 text-center bg-white/5 rounded-lg">${
        lang === 'hun'
          ? 'Még nincs betöltött .GLB modell. Töltsd le balra az első karakterképet és próbáld ki Tripo3D-ben!'
          : 'No .GLB models loaded yet. Download your hero image on the left and try Tripo3D!'
      }</div>`;
      return;
    }
    listEl.innerHTML = loaded.map((item) => `
      <div class="flex items-center justify-between gap-2 bg-white/5 border border-cyan-400/25 rounded-lg px-2.5 py-1.5">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-cyan-200 truncate text-[11px]">${item.slotKey} <span class="text-slate-400 font-normal">(${item.fileName})</span></div>
          <div class="text-[10px] text-slate-400">${item.clipCount > 0 ? `🎬 ${item.clipCount} animáció` : '🗿 Statikus + élő mozgás'} · ${item.source === 'server' ? 'Szerver' : 'Helyi'}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-glb-flip="${item.slotKey}" class="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold text-amber-200" title="180° forgatás">🔄 180°</button>
          <button type="button" data-glb-del="${item.slotKey}" class="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/35 text-[10px] font-bold text-rose-200" title="Törlés">🗑️</button>
        </div>
      </div>
    `).join('');
  };

  const openGlbStudio = () => {
    renderGlbStudioModal();
    if ($('glb-studio-modal')) $('glb-studio-modal').classList.remove('hidden');
  };

  const handleGlbFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => /\.(glb|gltf)$/i.test(f.name));
    if (!files.length) {
      showToast(lang === 'hun' ? 'Kérlek .GLB vagy .GLTF fájlt válassz!' : 'Please drop a .GLB or .GLTF file!', 'gold', 3200);
      return;
    }
    const selVal = ($('glb-slot-select') && $('glb-slot-select').value) || 'active_hero';
    const fallbackSlot = selVal === 'active_hero' ? getActiveHeroSlotKey() : selVal;
    let okCount = 0;
    let lastInfo = null;
    for (const file of files) {
      try {
        const targetSlot = selVal === 'active_hero'
          ? inferSlotFromFilename(file.name, fallbackSlot)
          : (files.length > 1 ? inferSlotFromFilename(file.name, fallbackSlot) : fallbackSlot);
        lastInfo = await glbStudio.importFile(file, targetSlot);
        okCount++;
      } catch (err) {
        showToast(lang === 'hun' ? `Hiba (${file.name}): ${err.message}` : `Error (${file.name}): ${err.message}`, 'gold', 4200);
      }
    }
    if (okCount > 0) {
      hotSwapActiveMeshes();
      renderGlbStudioModal();
      const msg = okCount === 1 && lastInfo
        ? (lang === 'hun'
            ? `📦 3D .GLB betöltve → ${lastInfo.slotKey} (${lastInfo.clipCount} animáció)`
            : `📦 3D .GLB loaded → ${lastInfo.slotKey} (${lastInfo.clipCount} clips)`)
        : (lang === 'hun' ? `📦 ${okCount} db 3D .GLB modell betöltve és elmentve!` : `📦 Loaded & saved ${okCount} .GLB models!`);
      showToast(msg, 'cyan', 3800);
    }
  };

  if ($('btn-glb-upload')) $('btn-glb-upload').addEventListener('click', openGlbStudio);
  if ($('btn-glb-studio-hud')) $('btn-glb-studio-hud').addEventListener('click', openGlbStudio);
  if ($('btn-close-glb')) {
    $('btn-close-glb').addEventListener('click', () => $('glb-studio-modal').classList.add('hidden'));
  }
  if ($('glb-dropzone') && $('glb-file-input')) {
    $('glb-dropzone').addEventListener('click', () => $('glb-file-input').click());
    $('glb-dropzone').addEventListener('dragover', (ev) => {
      ev.preventDefault();
      $('glb-dropzone').classList.add('border-amber-400', 'bg-cyan-900/40');
    });
    $('glb-dropzone').addEventListener('dragleave', () => {
      $('glb-dropzone').classList.remove('border-amber-400', 'bg-cyan-900/40');
    });
    $('glb-dropzone').addEventListener('drop', (ev) => {
      ev.preventDefault();
      $('glb-dropzone').classList.remove('border-amber-400', 'bg-cyan-900/40');
      handleGlbFiles(ev.dataTransfer && ev.dataTransfer.files);
    });
    $('glb-file-input').addEventListener('change', (ev) => {
      handleGlbFiles(ev.target.files);
      ev.target.value = '';
    });
  }
  if ($('glb-loaded-list')) {
    $('glb-loaded-list').addEventListener('click', async (ev) => {
      const flipBtn = ev.target.closest('[data-glb-flip]');
      if (flipBtn) {
        await glbStudio.toggleFlip180(flipBtn.dataset.glbFlip);
        hotSwapActiveMeshes();
        renderGlbStudioModal();
        return;
      }
      const delBtn = ev.target.closest('[data-glb-del]');
      if (delBtn) {
        await glbStudio.removeSlot(delBtn.dataset.glbDel);
        hotSwapActiveMeshes();
        renderGlbStudioModal();
      }
    });
  }
  if ($('btn-glb-clear-all')) {
    $('btn-glb-clear-all').addEventListener('click', async () => {
      await glbStudio.clearAllLocal();
      hotSwapActiveMeshes();
      renderGlbStudioModal();
      showToast(lang === 'hun' ? 'Helyi .GLB modellek törölve.' : 'Local .GLB models cleared.', 'gold', 2600);
    });
  }

  $('btn-map').addEventListener('click', () => $('map-modal').classList.toggle('hidden'));
  if ($('btn-cam-zoom')) $('btn-cam-zoom').addEventListener('click', toggleCloseCam);
  $('minimap').addEventListener('click', () => $('map-modal').classList.remove('hidden'));
  $('btn-close-map').addEventListener('click', () => $('map-modal').classList.add('hidden'));
  $('portal-grid').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-warp]');
    if (btn) teleportToRealm(btn.dataset.warp);
  });

  $('btn-help').addEventListener('click', () => $('help-modal').classList.toggle('hidden'));
  $('btn-close-help').addEventListener('click', () => $('help-modal').classList.add('hidden'));

  $('btn-audio').addEventListener('click', () => {
    sfx.init();
    const on = sfx.toggle();
    $('btn-audio').textContent = on ? (lang === 'hun' ? '🔊 Hang: BE' : '🔊 Audio: ON') : (lang === 'hun' ? '🔇 Hang: KI' : '🔇 Audio: OFF');
  });

  // Action Bar buttons
  $('skill-atk').addEventListener('click', performPrimaryAttack);
  $('skill-1').addEventListener('click', performSkill1);
  $('skill-2').addEventListener('click', performSkill2);
  $('skill-3').addEventListener('click', performDash);
  $('btn-evolve').addEventListener('click', evolvePlayer);
  $('btn-interact-float').addEventListener('click', performInteract);

  // Endgame buttons
  $('btn-continue-roam').addEventListener('click', () => $('end-modal').classList.add('hidden'));
  $('btn-restart-3d').addEventListener('click', () => {
    $('end-modal').classList.add('hidden');
    for (const b of godPillars) scene.remove(b);
    godPillars = [];
    creationLoopDone = false;
    populateWorld();
    spawnPlayer(selectedRaceId);
  });

  // Keyboard Controls
  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (!gameStarted) return;
    if (e.code === 'Space' || e.code === 'KeyJ') { e.preventDefault(); performPrimaryAttack(); }
    if (e.code === 'Digit1') performSkill1();
    if (e.code === 'Digit2') performSkill2();
    if (e.code === 'Digit3' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') performDash();
    if (e.code === 'KeyF') performInteract();
    if (e.code === 'KeyC') toggleCloseCam();
    if (e.code === 'KeyM') $('map-modal').classList.toggle('hidden');
    if (e.code === 'Escape') {
      $('map-modal').classList.add('hidden');
      $('help-modal').classList.add('hidden');
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Mouse Orbit (Works both on Start Showcase Turntable AND In-Game!) & Click Attack
  const canvas = renderer.domElement;
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (gameStarted) sfx.init();
    isDragging = true;
    dragDistAccum = 0;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    dragDistAccum += Math.hypot(dx, dy);
    if (!gameStarted) {
      showcaseYaw += dx * 0.012;
    } else {
      camYaw -= dx * 0.007;
      camPitch = Math.max(0.14, Math.min(1.15, camPitch + dy * 0.006));
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });
  window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (gameStarted && e.button === 0 && dragDistAccum < 8 && e.target === canvas) {
      performPrimaryAttack();
    }
  });
  canvas.addEventListener('wheel', (e) => {
    if (!gameStarted) return;
    camDist = Math.max(4.6, Math.min(28, camDist + e.deltaY * 0.012));
  }, { passive: true });

  // Touch Virtual Joystick
  const joyBase = $('joy-base');
  const joyKnob = $('joy-knob');
  let joyId = null;
  joyBase.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId;
    joyBase.setPointerCapture(e.pointerId);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyId) return;
    const rect = joyBase.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxR = rect.width * 0.36;
    const d = Math.min(maxR, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx);
    joyKnob.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px)`;
    joyVec.x = (Math.cos(a) * d) / maxR;
    joyVec.y = (Math.sin(a) * d) / maxR;
  });
  const resetJoy = () => {
    joyId = null;
    joyVec.x = 0;
    joyVec.y = 0;
    joyKnob.style.transform = 'translate(0, 0)';
  };
  joyBase.addEventListener('pointerup', resetJoy);
  joyBase.addEventListener('pointercancel', resetJoy);

  return { syncSkyButtons, openGlbStudio, renderGlbStudioModal, hotSwapActiveMeshes };
}

/* ============================================================================
   BOOT
   ============================================================================ */
async function boot() {
  try {
    const res = await fetch('/api/codex');
    if (res.ok) codex = await res.json();
  } catch (_e) {
    codex = null;
  }
  initThree();
  buildShowcaseStage();
  const params = new URLSearchParams(window.location.search);
  const pRace = (params.get('preview') || '').toLowerCase();
  const pLvl = Number(params.get('lvl') || 0);
  const pSky = (params.get('sky') || '').toLowerCase();
  if (pRace && RACE_CONFIG[pRace]) selectedRaceId = pRace;
  if (pLvl >= 1 && pLvl <= 6) previewLevel = pLvl;
  renderStartScreen();
  const ui = bindEvents();
  ui.renderGlbStudioModal();
  if (pSky && ultraGfx) {
    ui.syncSkyButtons(ultraGfx.setPreset(pSky));
  }
  const autoRace = (params.get('race') || '').toLowerCase();
  if (autoRace && RACE_CONFIG[autoRace]) {
    startGameNow(autoRace, pLvl >= 1 && pLvl <= 6 ? pLvl : 1);
  }
  if (params.get('studio') === '1') {
    ui.openGlbStudio();
  }
  animate();

  // Hydrate persistent IndexedDB + server-hosted .GLB models without blocking initial frame
  glbStudio.init().then((info) => {
    if (info && info.total > 0) {
      ui.hotSwapActiveMeshes();
      ui.renderGlbStudioModal();
    }
  }).catch(() => {});
}

boot();
