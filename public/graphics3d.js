import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ============================================================================
   VALENDOR EVOLARIS — NEXT-GEN "ULTRA HDR" GRAPHICS ENGINE
   Physical Preetham Sky · Planar Reflective Ocean Water · HDR Unreal Bloom
   PMREM Sky+Studio IBL · Wet Neon Asphalt & Magma PBR · Custom .GLB Importer
   ============================================================================ */

export const SKY_PRESETS = {
  sunset: {
    id: 'sunset',
    labelHun: '🌅 Aranyóra',
    labelEng: '🌅 Golden Hour',
    elevation: 6.5,
    azimuth: 118,
    rayleigh: 2.3,
    mieCoefficient: 0.0038,
    mieDirectionalG: 0.80,
    sunColor: 0xffb36b,
    sunIntensity: 1.85,
    hemiSky: 0xffcfa3,
    hemiGround: 0x261a36,
    hemiIntensity: 0.92,
    fogColor: 0x2a1c2e,
    fogDensity: 0.0020,
    waterColor: 0x072033,
    waterSunColor: 0xffaa55,
    bloomStrength: 0.16,
    bloomThreshold: 0.97,
    exposure: 0.62,
  },
  neon: {
    id: 'neon',
    labelHun: '🌃 Neon Éjszaka',
    labelEng: '🌃 Neon Night',
    elevation: -2.0,
    azimuth: 185,
    rayleigh: 0.9,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.80,
    sunColor: 0x818cf8,
    sunIntensity: 0.95,
    hemiSky: 0x38bdf8,
    hemiGround: 0x100b1e,
    hemiIntensity: 0.75,
    fogColor: 0x090d1c,
    fogDensity: 0.0030,
    waterColor: 0x040d1a,
    waterSunColor: 0x38bdf8,
    bloomStrength: 0.30,
    bloomThreshold: 0.94,
    exposure: 0.82,
  },
  day: {
    id: 'day',
    labelHun: '☀️ Napfényes',
    labelEng: '☀️ Sunlit Day',
    elevation: 28,
    azimuth: 130,
    rayleigh: 1.4,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.78,
    sunColor: 0xfff5dc,
    sunIntensity: 1.85,
    hemiSky: 0xbae6fd,
    hemiGround: 0x352e3c,
    hemiIntensity: 1.0,
    fogColor: 0x4b6b88,
    fogDensity: 0.0016,
    waterColor: 0x0a384d,
    waterSunColor: 0xfff0bb,
    bloomStrength: 0.16,
    bloomThreshold: 0.98,
    exposure: 0.68,
  },
};

function createWaterNormalTexture() {
  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  // Periodic trigonometric wave heights for seamless tileable normal map
  const h = (u, v) => {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return (
      Math.sin(a * 3 + b * 2) * 0.45 +
      Math.cos(a * 5 - b * 4) * 0.28 +
      Math.sin(a * 9 + b * 7) * 0.14 +
      Math.cos(a * 2 + b * 8) * 0.18
    );
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const eps = 1 / size;
      const dx = (h(u + eps, v) - h(u - eps, v)) * 2.4;
      const dy = (h(u, v + eps) - h(u, v - eps)) * 2.4;
      const len = Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRealmSurfaceMaterial(realm) {
  const size = 512;
  const col = document.createElement('canvas');
  col.width = size; col.height = size;
  const ctx = col.getContext('2d');

  const bump = document.createElement('canvas');
  bump.width = size; bump.height = size;
  const btx = bump.getContext('2d');

  const rough = document.createElement('canvas');
  rough.width = size; rough.height = size;
  const rtx = rough.getContext('2d');

  const emis = document.createElement('canvas');
  emis.width = size; emis.height = size;
  const etx = emis.getContext('2d');

  const base = new THREE.Color(realm.groundColor);
  const acc = new THREE.Color(realm.accentColor);
  const baseHex = `#${base.getHexString()}`;
  const accHex = `#${acc.getHexString()}`;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, size, size);
  rtx.fillStyle = '#c8c8c8';
  rtx.fillRect(0, 0, size, size);
  etx.fillStyle = '#000000';
  etx.fillRect(0, 0, size, size);

  if (realm.id === 'nexalor') {
    // GTA-6 / Cyberpunk Rain-Slicked Wet Neon Asphalt with Specular Puddles & Subtle Cyan Strips!
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3200; i++) {
      const gx = Math.random() * size;
      const gy = Math.random() * size;
      const shade = 12 + Math.floor(Math.random() * 20);
      ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 9})`;
      ctx.fillRect(gx, gy, 2, 2);
      btx.fillStyle = `rgb(${115 + (shade % 30)},${115 + (shade % 30)},${115 + (shade % 30)})`;
      btx.fillRect(gx, gy, 2, 2);
    }
    // Glossy rain puddles (mirror-like wet sheen on roughnessMap!)
    for (let p = 0; p < 16; p++) {
      const px = Math.random() * size;
      const py = Math.random() * size;
      const pr = 26 + Math.random() * 52;
      const pg = rtx.createRadialGradient(px, py, 2, px, py, pr);
      pg.addColorStop(0, '#0c0c0c');
      pg.addColorStop(0.65, '#202020');
      pg.addColorStop(1, 'rgba(200,200,200,0)');
      rtx.fillStyle = pg;
      rtx.beginPath(); rtx.arc(px, py, pr, 0, Math.PI * 2); rtx.fill();
    }
    // Thin crisp neon street conduits (high contrast, zero washout!)
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    etx.strokeStyle = '#0891b2';
    etx.lineWidth = 1.6;
    for (let g = 128; g < size; g += 256) {
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(size, g); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, size); ctx.stroke();
      etx.beginPath(); etx.moveTo(0, g); etx.lineTo(size, g); etx.stroke();
      etx.beginPath(); etx.moveTo(g, 0); etx.lineTo(g, size); etx.stroke();
    }
  } else if (realm.id === 'khelldomar') {
    // Cracked Volcanic Obsidian + Crisp Molten Magma Fissures
    ctx.fillStyle = '#191212';
    ctx.fillRect(0, 0, size, size);
    for (let c = 0; c < 12; c++) {
      let cx = Math.random() * size;
      let cy = Math.random() * size;
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 2.5;
      etx.strokeStyle = '#ea580c';
      etx.lineWidth = 2.5;
      btx.strokeStyle = '#181818';
      btx.lineWidth = 4;
      ctx.beginPath(); etx.beginPath(); btx.beginPath();
      ctx.moveTo(cx, cy); etx.moveTo(cx, cy); btx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (Math.random() - 0.5) * 85;
        cy += (Math.random() - 0.5) * 85;
        ctx.lineTo(cx, cy); etx.lineTo(cx, cy); btx.lineTo(cx, cy);
      }
      ctx.stroke(); etx.stroke(); btx.stroke();
    }
  } else {
    // Sculpted Ancient Flagstone / Organic Terrain with Subtle Engraved Rune Rings
    for (let i = 0; i < 1800; i++) {
      const gx = Math.random() * size;
      const gy = Math.random() * size;
      const rad = 2 + Math.random() * 8;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
      ctx.beginPath(); ctx.arc(gx, gy, rad, 0, Math.PI * 2); ctx.fill();
      btx.fillStyle = i % 2 === 0 ? '#969696' : '#656565';
      btx.beginPath(); btx.arc(gx, gy, rad, 0, Math.PI * 2); btx.fill();
    }
    ctx.strokeStyle = accHex;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    etx.strokeStyle = accHex;
    etx.globalAlpha = 0.25;
    etx.lineWidth = 1.8;
    for (let r = 80; r <= 220; r += 70) {
      ctx.beginPath(); ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2); ctx.stroke();
      etx.beginPath(); etx.arc(size / 2, size / 2, r, 0, Math.PI * 2); etx.stroke();
    }
    ctx.globalAlpha = 1;
    etx.globalAlpha = 1;
  }

  const makeTex = (canvas, isColor = false) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(realm.id === 'nexalor' ? 3 : 2, realm.id === 'nexalor' ? 3 : 2);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  return new THREE.MeshPhysicalMaterial({
    map: makeTex(col, true),
    bumpMap: makeTex(bump),
    bumpScale: 0.14,
    roughnessMap: makeTex(rough),
    roughness: realm.id === 'nexalor' ? 0.34 : 0.72,
    metalness: realm.id === 'nexalor' ? 0.35 : 0.16,
    clearcoat: realm.id === 'nexalor' ? 0.85 : realm.id === 'valendor' ? 0.40 : 0.12,
    clearcoatRoughness: realm.id === 'nexalor' ? 0.10 : 0.35,
    emissive: 0xffffff,
    emissiveMap: makeTex(emis, true),
    emissiveIntensity: realm.id === 'khelldomar' ? 0.65 : realm.id === 'nexalor' ? 0.45 : 0.25,
    envMapIntensity: realm.id === 'nexalor' ? 1.55 : 0.95,
  });
}

export function createSkyscraperWindowMaterial() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 512;
  const ctx = cv.getContext('2d');
  const em = document.createElement('canvas');
  em.width = 256; em.height = 512;
  const etx = em.getContext('2d');

  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 256, 512);
  etx.fillStyle = '#000000';
  etx.fillRect(0, 0, 256, 512);

  for (let y = 12; y < 500; y += 22) {
    for (let x = 12; x < 244; x += 24) {
      const lit = Math.random() > 0.36;
      const c = Math.random() > 0.25 ? '#38bdf8' : Math.random() > 0.5 ? '#f472b6' : '#fbbf24';
      ctx.fillStyle = lit ? c : '#152033';
      ctx.fillRect(x, y, 16, 12);
      if (lit) {
        etx.fillStyle = c;
        etx.fillRect(x, y, 16, 12);
      }
    }
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(em);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return new THREE.MeshPhysicalMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap,
    emissiveIntensity: 1.25,
    metalness: 0.85,
    roughness: 0.16,
    clearcoat: 0.9,
    envMapIntensity: 2.0,
  });
}

export function createUltraGraphics(renderer, scene, camera, dirLight, hemiLight) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  // 1. Physical Atmospheric Sky Dome (Preetham Rayleigh + Mie Sunset/Day/Night)
  const sky = new Sky();
  sky.scale.setScalar(1200);
  scene.add(sky);

  // 2. Real Planar-Reflective Ocean Water Shader!
  const waterGeo = new THREE.PlaneGeometry(760, 760);
  const waterNormals = createWaterNormalTexture();
  const water = new Water(waterGeo, {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals,
    sunDirection: new THREE.Vector3(0.4, 0.2, -0.8).normalize(),
    sunColor: 0xffb066,
    waterColor: 0x0a2538,
    distortionScale: 3.4,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = -4.6;
  scene.add(water);

  // 3. Volumetric Atmospheric Motes (Golden Sunset Dust / Neon Mist)
  const moteCount = 520;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 230;
    motePos[i * 3 + 1] = 1 + Math.random() * 44;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 230;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffd79a,
    size: 0.55,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // 4. HDR Cinematic Post-Processing Pipeline (EffectComposer + UnrealBloomPass + OutputPass)
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.24,
    0.32,
    0.96
  );
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  let currentPreset = 'sunset';
  let ultraEnabled = true;
  let envRT = null;

  // Also pre-blend RoomEnvironment so showcase metallic reflections stay crisp even at night
  const roomEnvScene = new RoomEnvironment();

  function applySkyPreset(presetId) {
    const p = SKY_PRESETS[presetId] || SKY_PRESETS.sunset;
    currentPreset = p.id;

    const u = sky.material.uniforms;
    u['rayleigh'].value = p.rayleigh;
    u['mieCoefficient'].value = p.mieCoefficient;
    u['mieDirectionalG'].value = p.mieDirectionalG;

    const phi = THREE.MathUtils.degToRad(90 - p.elevation);
    const theta = THREE.MathUtils.degToRad(p.azimuth);
    const sunVec = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    u['sunPosition'].value.copy(sunVec);

    dirLight.position.copy(sunVec).multiplyScalar(140);
    dirLight.position.y = Math.max(22, dirLight.position.y);
    dirLight.color.setHex(p.sunColor);
    dirLight.intensity = p.sunIntensity;

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    renderer.toneMappingExposure = p.exposure;

    water.material.uniforms['sunDirection'].value.copy(sunVec).normalize();
    water.material.uniforms['sunColor'].value.setHex(p.waterSunColor);
    water.material.uniforms['waterColor'].value.setHex(p.waterColor);

    bloomPass.strength = p.bloomStrength;
    bloomPass.threshold = p.bloomThreshold;

    moteMat.color.setHex(p.id === 'neon' ? 0x38bdf8 : 0xffd79a);

    // Rebuild live PMREM reflection environment map from Sky (or RoomEnvironment at night)
    if (envRT) envRT.dispose();
    if (p.id === 'neon') {
      envRT = pmrem.fromScene(roomEnvScene, 0.04);
    } else {
      const envScene = new THREE.Scene();
      const skyClone = new Sky();
      skyClone.scale.setScalar(100);
      Object.keys(u).forEach((k) => {
        if (skyClone.material.uniforms[k]) {
          skyClone.material.uniforms[k].value = u[k].value.clone ? u[k].value.clone() : u[k].value;
        }
      });
      envScene.add(skyClone);
      envRT = pmrem.fromScene(envScene, 0.02);
    }
    scene.environment = envRT.texture;
    return p;
  }

  applySkyPreset('sunset');

  return {
    sky,
    water,
    composer,
    bloomPass,
    getPreset: () => SKY_PRESETS[currentPreset],
    cyclePreset: () => {
      const order = ['sunset', 'neon', 'day'];
      const next = order[(order.indexOf(currentPreset) + 1) % order.length];
      return applySkyPreset(next);
    },
    setPreset: applySkyPreset,
    setUltra: (on) => {
      ultraEnabled = Boolean(on);
      water.visible = true;
      return ultraEnabled;
    },
    isUltra: () => ultraEnabled,
    resize: (w, h) => {
      composer.setSize(w, h);
      bloomPass.setSize(w, h);
    },
    update: (dt) => {
      if (water.material.uniforms['time']) {
        water.material.uniforms['time'].value += dt * 0.65;
      }
      motes.rotation.y += dt * 0.015;
    },
    render: () => {
      if (ultraEnabled) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    },
  };
}

export async function loadCustomGlbHero(file) {
  const loader = new GLTFLoader();
  const url = URL.createObjectURL(file);
  try {
    const gltf = await loader.loadAsync(url);
    const root = new THREE.Group();
    const model = gltf.scene;

    // Auto-normalize any external Blender/Unreal/Meshy/Tripo3D .GLB hero to Valendor scale (2.75 units tall)
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetH = 2.75;
    const sc = targetH / Math.max(0.01, size.y);
    model.scale.setScalar(sc);
    model.position.set(-center.x * sc, -box.min.y * sc, -center.z * sc);

    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          child.material.envMapIntensity = 1.6;
        }
      }
    });

    root.add(model);

    let mixer = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(gltf.animations[0]).play();
    }

    // Add invisible shieldDome placeholder so Skill 2 works seamlessly on custom .GLB heroes!
    const shieldDome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.85, 2),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.75,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );
    shieldDome.position.y = 1.4;
    shieldDome.visible = false;
    root.add(shieldDome);

    root.userData = { isCustomGlb: true, mixer, shieldDome };
    return root;
  } finally {
    URL.revokeObjectURL(url);
  }
}
