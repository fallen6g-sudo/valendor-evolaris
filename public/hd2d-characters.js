import * as THREE from 'three';

/* ============================================================================
   VALENDOR EVOLARIS — HD-2D REALISTIC CHARACTER RENDERER FOR 3D WORLD
   Replaces geometric primitives with background-removed painted full-body
   Valendor characters standing in the real 3D Ultra HDR world with:
     - Soft 3D ground contact shadow + subtle elemental rune floor ring
     - Smooth Y-axis cylindrical camera facing (never looks flat!)
     - Living breathing, stride bounce/tilt, attack lunge & Lv 6 levitation
     - Automatically yields priority to any real 3D .GLB model in glb-studio.js
   ============================================================================ */

const texLoader = new THREE.TextureLoader();
const texCache = new Map();

let cachedShadowTex = null;
let cachedAuraTex = null;

function getShadowTexture() {
  if (cachedShadowTex) return cachedShadowTex;
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.30)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  cachedShadowTex = new THREE.CanvasTexture(cv);
  return cachedShadowTex;
}

function getAuraTexture() {
  if (cachedAuraTex) return cachedAuraTex;
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.lineTo(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116);
    ctx.stroke();
  }
  cachedAuraTex = new THREE.CanvasTexture(cv);
  return cachedAuraTex;
}

function getSpriteTexture(spriteKey, onReady) {
  const url = `/assets/hd2d/${spriteKey}.webp`;
  if (texCache.has(url)) {
    const cached = texCache.get(url);
    if (onReady && cached.image) onReady(cached);
    return cached;
  }
  const tex = texLoader.load(
    url,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.needsUpdate = true;
      if (onReady) onReady(loaded);
    },
    undefined,
    (err) => {
      console.warn(`[HD-2D] Failed to load ${url}:`, err);
    }
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(url, tex);
  return tex;
}

function buildHd2dStandee(spriteKey, height, colorHex, opts = {}) {
  const root = new THREE.Group();
  const isBoss = Boolean(opts.isBoss);
  const isGod = Boolean(opts.isGod);
  const aspect = opts.aspect || 1.0;

  // 1. Soft 3D Ground Contact Shadow
  const shadowRad = height * (opts.shadowScale || 0.42);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRad * 2.2, shadowRad * 2.2),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // 2. Subtle Elemental Rune Ring on Ground (stronger for Lv 5-6 Gods & Bosses)
  const aura = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowRad * 2.55, shadowRad * 2.55),
    new THREE.MeshBasicMaterial({
      map: getAuraTexture(),
      color: colorHex,
      transparent: true,
      opacity: isGod || isBoss ? 0.62 : 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.055;
  root.add(aura);

  // 3. Cylindrical Camera-Facing Pivot + Painted Transparent Character Plane
  const billboard = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.14,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  mat.map = getSpriteTexture(spriteKey, () => {
    mat.needsUpdate = true;
  });
  const planeW = height * aspect;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(planeW, height), mat);
  plane.position.y = height * 0.5;
  plane.castShadow = false;
  plane.receiveShadow = false;
  billboard.add(plane);
  root.add(billboard);

  // 4. Optional Shield Dome (for Hero Skill 2)
  let shieldDome = null;
  if (opts.withShield) {
    shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(height * 0.58, 2),
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    shieldDome.position.y = height * 0.5;
    shieldDome.visible = false;
    root.add(shieldDome);
  }

  const tmpPos = new THREE.Vector3();
  const camPos = new THREE.Vector3();

  const updateHd2dAnim = (dt, elapsed, moving, attacking, camera) => {
    // Rotate billboard around Y-axis cleanly toward active camera (cylindrical billboard!)
    if (camera) {
      root.getWorldPosition(tmpPos);
      camera.getWorldPosition(camPos);
      const targetWorldYaw = Math.atan2(camPos.x - tmpPos.x, camPos.z - tmpPos.z);
      // Cancel parent's Y rotation so billboard stays cleanly camera-facing regardless of movement yaw
      billboard.rotation.y = targetWorldYaw - root.rotation.y;
    }

    // Slow spin on floor rune aura
    aura.rotation.z += dt * (isGod || isBoss ? 0.55 : 0.22);

    // Living HD-2D motion: breathing, stride bounce/tilt, attack lunge!
    if (attacking) {
      plane.scale.set(1.08, 1.05, 1);
      plane.rotation.z = -0.14;
      plane.position.y = height * 0.5 + 0.14;
    } else if (moving) {
      const stride = Math.sin(elapsed * 11.5);
      plane.position.y = height * 0.5 + Math.abs(stride) * 0.18;
      plane.rotation.z = stride * 0.055;
      plane.scale.set(1.0 + Math.abs(stride) * 0.025, 1.0 - Math.abs(stride) * 0.02, 1);
    } else {
      const breath = Math.sin(elapsed * 2.5 + (opts.seed || 0));
      plane.position.y = height * 0.5 + (isGod ? 0.16 + breath * 0.12 : 0);
      plane.rotation.z *= 0.85;
      plane.scale.set(1.0 - breath * 0.01, 1.0 + breath * 0.018, 1);
    }
  };

  root.userData = {
    isHd2d: true,
    spriteKey,
    billboard,
    plane,
    shieldDome,
    updateHd2dAnim,
  };
  return root;
}

export function buildHd2dHeroMesh(raceId, level, raceConfig) {
  const cfg = (raceConfig && raceConfig[raceId]) || { color: 0x38bdf8 };
  const lvl = Math.max(1, Math.min(6, Number(level) || 1));
  const height = 2.65 + (lvl - 1) * 0.28; // Feels noticeably larger & grander as you evolve Lv 1 -> Lv 6!
  return buildHd2dStandee(`${raceId}_lv${lvl}`, height, cfg.color, {
    isGod: lvl >= 6,
    withShield: true,
    shadowScale: 0.40,
  });
}

export function buildHd2dEnemyMesh(kind, colorHex, scale = 1.0, extraId = '') {
  let spriteKey = 'fauna_valendor';
  let baseH = 2.1;
  let isBoss = false;
  let isGod = false;
  let shadowScale = 0.44;

  if (kind === 'horseman') {
    spriteKey = `horseman_${extraId || 'fanatic'}`;
    baseH = 3.55;
    isBoss = true;
    shadowScale = 0.52;
  } else if (kind === 'demon_true') {
    spriteKey = `demon_${extraId || 'yell_owe'}`;
    baseH = 3.35;
    isBoss = true;
    shadowScale = 0.46;
  } else if (kind === 'demon_disguise') {
    spriteKey = `demon_${extraId || 'yell_owe'}_human`;
    baseH = 2.65;
    shadowScale = 0.38;
  } else if (kind === 'god_boss') {
    if (extraId === 'boss_deus_ex') {
      spriteKey = 'vektroid_lv6';
    } else {
      spriteKey = 'paraloid_lv6'; // Beme, Creator Sovereign
    }
    baseH = 4.35;
    isBoss = true;
    isGod = true;
    shadowScale = 0.52;
  } else if (kind === 'fauna') {
    spriteKey = `fauna_${extraId || 'valendor'}`;
    baseH = 1.95;
    shadowScale = 0.46;
  }

  return buildHd2dStandee(spriteKey, baseH * (scale || 1.0), colorHex || 0xfbbf24, {
    isBoss,
    isGod,
    shadowScale,
    seed: (extraId || '').length * 1.7,
  });
}
