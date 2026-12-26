import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/* ============================================================================
   VALENDOR EVOLARIS — .GLB 3D CHARACTER MODEL STUDIO & ANIMATION ENGINE
   - IndexedDB Persistent Local Storage (survives reloads!)
   - Server-Hosted Permanent Manifest (/assets/models/manifest.json)
   - Smart Filename Auto-Slot Detection (vektroid_lv1.glb, horseman_fanatic.glb...)
   - SkeletonUtils.clone() for Rigged Meshy / Tripo3D / Mixamo / Blender .GLB
   - Skeletal Animation State Machine (Idle / Walk / Run / Attack + static motion)
   ============================================================================ */

const DB_NAME = 'valendor_glb_studio_v1';
const STORE_NAME = 'models';

const RACE_IDS = ['aerithar', 'drahmari', 'gorhun', 'xerian', 'stelmar', 'heliark', 'paraloid', 'vektroid'];
const HORSEMAN_IDS = ['war', 'famine', 'pestilence', 'death', 'madness', 'calamity', 'liar', 'fanatic'];
const DEMON_IDS = ['ari_s', 'const_aid', 'hi_rd', 'horelaa_th', 'soolee_th', 'v_ale_ekor', 'v_eman', 'yell_owe'];

const FORM_NAME_ALIASES = {
  siri: 'vektroid_lv1',
  alexa: 'vektroid_lv2',
  vektor: 'vektroid_lv3',
  gemini: 'vektroid_lv4',
  xtray: 'vektroid_lv5',
  deusex: 'vektroid_lv6',
  dlord: 'drahmari_lv6',
  gorth: 'gorhun_lv6',
  rezh: 'xerian_lv6',
  still: 'stelmar_lv6',
  fhadark: 'heliark_lv6',
  beme: 'boss_beme',
  fanatikus: 'horseman_fanatic',
  yellowe: 'demon_yell_owe',
};

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotKey' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll() {
  try {
    const db = await openDb();
    if (!db) return [];
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (_) {
    return [];
  }
}

async function idbPut(record) {
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {
    // Non-fatal in private browsing
  }
}

async function idbDelete(slotKey) {
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slotKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

async function idbClear() {
  try {
    const db = await openDb();
    if (!db) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (_) {}
}

export function inferSlotFromFilename(filename, fallbackSlot = 'hero_any') {
  const base = String(filename || '')
    .replace(/\.(glb|gltf)$/i, '')
    .toLowerCase()
    .replace(/['"\s-]+/g, '_');

  // Exact <race>_lv<1-6>
  for (const r of RACE_IDS) {
    const m = base.match(new RegExp(`${r}[_]?lv[_]?([1-6])`));
    if (m) return `${r}_lv${m[1]}`;
    const m2 = base.match(new RegExp(`^${r}[_]?([1-6])$`));
    if (m2) return `${r}_lv${m2[1]}`;
  }
  for (const h of HORSEMAN_IDS) {
    if (base === h || base === `horseman_${h}` || base.includes(`horseman_${h}`)) {
      return `horseman_${h}`;
    }
  }
  for (const d of DEMON_IDS) {
    if (base === d || base === `demon_${d}` || base.includes(`demon_${d}`)) {
      return `demon_${d}`;
    }
  }
  if (base.includes('boss_beme') || base === 'beme') return 'boss_beme';
  if (base.includes('boss_deus_ex')) return 'boss_deus_ex';

  const compact = base.replace(/[^a-z0-9]/g, '');
  if (FORM_NAME_ALIASES[compact]) return FORM_NAME_ALIASES[compact];

  return fallbackSlot;
}

function classifyAnimations(clips) {
  const map = { idle: null, walk: null, run: null, attack: null, jump: null, fallback: clips[0] || null };
  for (const clip of clips) {
    const n = (clip.name || '').toLowerCase();
    if (!map.idle && /idle|stand|breath|wait|pose/.test(n)) map.idle = clip;
    else if (!map.run && /run|sprint|jog|dash/.test(n)) map.run = clip;
    else if (!map.walk && /walk|strut|march|move/.test(n)) map.walk = clip;
    else if (!map.attack && /attack|slash|punch|shoot|cast|strike|swing|fire|hit/.test(n)) map.attack = clip;
    else if (!map.jump && /jump|leap|air/.test(n)) map.jump = clip;
  }
  if (!map.idle) map.idle = map.fallback;
  if (!map.walk) map.walk = map.run || map.fallback;
  if (!map.run) map.run = map.walk || map.fallback;
  return map;
}

export function createGlbStudio() {
  const loader = new GLTFLoader();
  // slotKey -> { gltf, fileName, source: 'local'|'server', flipY180: boolean, scaleMult: number }
  const cache = new Map();

  async function parseArrayBuffer(buffer) {
    return new Promise((resolve, reject) => {
      loader.parse(buffer, '', (gltf) => resolve(gltf), (err) => reject(err));
    });
  }

  async function loadServerManifest() {
    try {
      const res = await fetch('/assets/models/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return 0;
      const manifest = await res.json();
      const slots = manifest && manifest.slots ? manifest.slots : {};
      let loaded = 0;
      for (const [slotKey, entry] of Object.entries(slots)) {
        if (cache.has(slotKey)) continue; // Local override takes priority
        const url = typeof entry === 'string' ? entry : entry.url;
        if (!url) continue;
        try {
          const gltf = await loader.loadAsync(url);
          cache.set(slotKey, {
            gltf,
            fileName: (typeof entry === 'object' && entry.name) || url.split('/').pop(),
            source: 'server',
            flipY180: Boolean(typeof entry === 'object' && entry.flipY180),
            scaleMult: Number(typeof entry === 'object' && entry.scaleMult) || 1.0,
          });
          loaded++;
        } catch (err) {
          console.warn(`[GLB Studio] Failed server model ${slotKey}:`, err);
        }
      }
      return loaded;
    } catch (_) {
      return 0;
    }
  }

  async function init() {
    const records = await idbGetAll();
    let localCount = 0;
    for (const rec of records) {
      if (!rec || !rec.slotKey || !rec.buffer) continue;
      try {
        // Clone ArrayBuffer so parse never detaches stored view
        const gltf = await parseArrayBuffer(rec.buffer.slice(0));
        cache.set(rec.slotKey, {
          gltf,
          fileName: rec.fileName || `${rec.slotKey}.glb`,
          source: 'local',
          flipY180: Boolean(rec.flipY180),
          scaleMult: Number(rec.scaleMult) || 1.0,
          rawBuffer: rec.buffer,
        });
        localCount++;
      } catch (err) {
        console.warn(`[GLB Studio] Corrupted cached GLB ${rec.slotKey}:`, err);
      }
    }
    const serverCount = await loadServerManifest();
    return { localCount, serverCount, total: cache.size };
  }

  async function importFile(file, slotKey) {
    const buffer = await file.arrayBuffer();
    const gltf = await parseArrayBuffer(buffer.slice(0));
    const entry = {
      gltf,
      fileName: file.name,
      source: 'local',
      flipY180: false,
      scaleMult: 1.0,
      rawBuffer: buffer,
    };
    cache.set(slotKey, entry);
    await idbPut({
      slotKey,
      fileName: file.name,
      buffer,
      flipY180: false,
      scaleMult: 1.0,
      updatedAt: Date.now(),
    });
    return {
      slotKey,
      fileName: file.name,
      clipCount: (gltf.animations || []).length,
      clipNames: (gltf.animations || []).map((c) => c.name || 'Clip'),
    };
  }

  async function toggleFlip180(slotKey) {
    const entry = cache.get(slotKey);
    if (!entry) return false;
    entry.flipY180 = !entry.flipY180;
    if (entry.source === 'local' && entry.rawBuffer) {
      await idbPut({
        slotKey,
        fileName: entry.fileName,
        buffer: entry.rawBuffer,
        flipY180: entry.flipY180,
        scaleMult: entry.scaleMult,
        updatedAt: Date.now(),
      });
    }
    return entry.flipY180;
  }

  async function removeSlot(slotKey) {
    cache.delete(slotKey);
    await idbDelete(slotKey);
  }

  async function clearAllLocal() {
    for (const [k, v] of Array.from(cache.entries())) {
      if (v.source === 'local') cache.delete(k);
    }
    await idbClear();
    await loadServerManifest();
  }

  function resolveHeroSlot(raceId, level) {
    const candidates = [`${raceId}_lv${level}`, `${raceId}_any`, 'hero_any'];
    for (const key of candidates) {
      if (cache.has(key)) return key;
    }
    return null;
  }

  function resolveEnemySlot(kind, extraId) {
    if (kind === 'horseman' && extraId && cache.has(`horseman_${extraId}`)) return `horseman_${extraId}`;
    if ((kind === 'demon' || kind === 'demon_true') && extraId) {
      const clean = String(extraId).replace(/^demon_/, '');
      if (cache.has(`demon_${clean}`)) return `demon_${clean}`;
    }
    if (extraId && cache.has(extraId)) return extraId;
    if ((kind === 'beme' || extraId === 'boss_beme') && cache.has('boss_beme')) return 'boss_beme';
    if ((kind === 'deus_ex' || extraId === 'boss_deus_ex') && cache.has('boss_deus_ex')) return 'boss_deus_ex';
    return null;
  }

  function instantiate(slotKey, targetHeight = 2.75, scaleFactor = 1.0) {
    const entry = cache.get(slotKey);
    if (!entry) return null;

    const root = new THREE.Group();
    const pivot = new THREE.Group();
    const cloned = SkeletonUtils.clone(entry.gltf.scene);

    // Measure unscaled model cleanly
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const sc = (targetHeight * scaleFactor * (entry.scaleMult || 1.0)) / Math.max(0.01, size.y);
    cloned.scale.setScalar(sc);
    cloned.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);

    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (m && 'envMapIntensity' in m) {
            m.envMapIntensity = 1.55;
            m.needsUpdate = true;
          }
        });
      }
    });

    pivot.add(cloned);
    if (entry.flipY180) pivot.rotation.y = Math.PI;
    root.add(pivot);

    // Skeletal Animation State Machine
    const clips = entry.gltf.animations || [];
    let mixer = null;
    let activeAction = null;
    let activeState = 'idle';
    const clipMap = classifyAnimations(clips);
    const actions = {};

    if (clips.length > 0) {
      mixer = new THREE.AnimationMixer(cloned);
      ['idle', 'walk', 'run', 'attack', 'jump'].forEach((st) => {
        if (clipMap[st]) {
          actions[st] = mixer.clipAction(clipMap[st]);
        }
      });
      if (actions.idle) {
        actions.idle.play();
        activeAction = actions.idle;
      }
    }

    const setAnimState = (nextState) => {
      if (!mixer || !actions[nextState]) return;
      if (activeState === nextState && activeAction) return;
      const nextAct = actions[nextState];
      if (nextAct === activeAction) {
        activeState = nextState;
        return;
      }
      nextAct.reset().setEffectiveTimeScale(nextState === 'run' ? 1.25 : 1.0).setEffectiveWeight(1.0).play();
      if (activeAction) {
        activeAction.crossFadeTo(nextAct, 0.18, true);
      }
      activeAction = nextAct;
      activeState = nextState;
    };

    const updateGlbAnim = (dt, time, moving, attacking) => {
      if (mixer) {
        if (clips.length === 1) {
          // Single-clip GLB (common from Meshy/Tripo): gentle speed modulation
          mixer.timeScale = attacking ? 1.5 : moving ? 1.15 : 0.45;
        } else {
          setAnimState(attacking ? 'attack' : moving ? 'run' : 'idle');
        }
        mixer.update(dt);
      } else {
        // Static unrigged GLB: subtle living breathing, stride bob & lean so it feels alive!
        const bob = moving ? Math.abs(Math.sin(time * 9.5)) * 0.14 : Math.sin(time * 2.4) * 0.035;
        pivot.position.y = bob;
        pivot.rotation.x = attacking ? 0.22 : moving ? 0.10 : 0;
        pivot.rotation.z = moving ? Math.sin(time * 9.5) * 0.045 : 0;
      }
    };

    // Shield Dome placeholder for Skill 2
    const shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(targetHeight * 0.65, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    shieldDome.position.y = targetHeight * 0.52;
    shieldDome.visible = false;
    root.add(shieldDome);

    root.userData = {
      isCustomGlb: true,
      slotKey,
      fileName: entry.fileName,
      mixer,
      clipCount: clips.length,
      updateGlbAnim,
      shieldDome,
    };
    return root;
  }

  function listLoaded() {
    return Array.from(cache.entries()).map(([slotKey, v]) => ({
      slotKey,
      fileName: v.fileName,
      source: v.source,
      flipY180: v.flipY180,
      clipCount: (v.gltf.animations || []).length,
    }));
  }

  return {
    init,
    importFile,
    toggleFlip180,
    removeSlot,
    clearAllLocal,
    resolveHeroSlot,
    resolveEnemySlot,
    instantiate,
    listLoaded,
    hasSlot: (k) => cache.has(k),
    getEntry: (k) => cache.get(k),
  };
}
