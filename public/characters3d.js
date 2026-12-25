import * as THREE from 'three';

/* ============================================================================
   VALENDOR EVOLARIS 3D — SCULPTED ANATOMICAL 3D CHARACTER & BOSS ENGINE
   Uses LatheGeometry contoured anatomy, TubeGeometry curved horns & wing bones,
   procedural 512x512 PBR bump/roughness/rune textures, layered pauldrons,
   hollow Al'exa ribcage core, Gem'ini twin droids, and detailed race weapons.
   ============================================================================ */

const texCache = new Map();

function getArmorTextures(style, baseHex, accentHex) {
  const key = `${style}_${baseHex}_${accentHex}`;
  if (texCache.has(key)) return texCache.get(key);

  const size = 256;
  const colCv = document.createElement('canvas');
  colCv.width = size; colCv.height = size;
  const ctx = colCv.getContext('2d');

  const bumpCv = document.createElement('canvas');
  bumpCv.width = size; bumpCv.height = size;
  const btx = bumpCv.getContext('2d');

  const cBase = new THREE.Color(baseHex);
  const cAcc = new THREE.Color(accentHex);
  const baseStr = `#${cBase.getHexString()}`;
  const accStr = `#${cAcc.getHexString()}`;

  // Base gradient metallic finish
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, baseStr);
  grad.addColorStop(0.5, `#${cBase.clone().multiplyScalar(1.22).getHexString()}`);
  grad.addColorStop(1, `#${cBase.clone().multiplyScalar(0.75).getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, size, size);

  if (style === 'cyber') {
    // Hexagonal carbon-titanium paneling + glowing cyan circuit traces
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    btx.strokeStyle = '#303030';
    btx.lineWidth = 3;
    for (let y = 0; y < size; y += 32) {
      for (let x = 0; x < size; x += 32) {
        ctx.strokeRect(x + 2, y + 2, 28, 28);
        btx.strokeRect(x + 2, y + 2, 28, 28);
      }
    }
    ctx.strokeStyle = accStr;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    btx.strokeStyle = '#e5e5e5';
    for (let i = 16; i < size; i += 48) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(i, i); ctx.lineTo(i + 24, i + 24); ctx.lineTo(size, i + 24); ctx.stroke();
      btx.beginPath(); btx.moveTo(0, i); btx.lineTo(i, i); btx.lineTo(i + 24, i + 24); btx.lineTo(size, i + 24); btx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style === 'scales') {
    // Dragon / Aquatic overlapping scales
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 10; col++) {
        const cx = col * 28 + (row % 2) * 14;
        const cy = row * 22;
        ctx.strokeStyle = 'rgba(0,0,0,0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI); ctx.stroke();
        btx.fillStyle = '#a8a8a8';
        btx.beginPath(); btx.arc(cx, cy, 13, 0, Math.PI); btx.fill();
        btx.strokeStyle = '#252525';
        btx.stroke();
      }
    }
    ctx.strokeStyle = accStr;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < size; i += 64) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else {
    // Engraved Gothic / Celestial Plate Filigree & Rivets
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 3;
    btx.strokeStyle = '#303030';
    btx.lineWidth = 4;
    for (let y = 32; y < size; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
      btx.beginPath(); btx.moveTo(0, y); btx.lineTo(size, y); btx.stroke();
    }
    ctx.strokeStyle = accStr;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 2;
    btx.strokeStyle = '#dfdfdf';
    btx.lineWidth = 2;
    for (let x = 32; x < size; x += 64) {
      for (let y = 32; y < size; y += 64) {
        ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x + 14, y); ctx.lineTo(x, y + 16); ctx.lineTo(x - 14, y); ctx.closePath(); ctx.stroke();
        btx.beginPath(); btx.moveTo(x, y - 16); btx.lineTo(x + 14, y); btx.lineTo(x, y + 16); btx.lineTo(x - 14, y); btx.closePath(); btx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  const map = new THREE.CanvasTexture(colCv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCv);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  const pack = { map, bumpMap };
  texCache.set(key, pack);
  return pack;
}

function matArmor(color, accent, style = 'plate', opts = {}) {
  const { map, bumpMap } = getArmorTextures(style, color, accent);
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map,
    bumpMap,
    bumpScale: opts.bumpScale ?? 0.055,
    metalness: opts.metalness ?? 0.78,
    roughness: opts.roughness ?? 0.24,
    clearcoat: opts.clearcoat ?? 0.85,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.14,
    envMapIntensity: 1.9,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });
}

function matStd(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: opts.metalness ?? 0.52,
    roughness: opts.roughness ?? 0.30,
    clearcoat: opts.emissiveIntensity ? 0.6 : 0.42,
    clearcoatRoughness: 0.18,
    iridescence: opts.transparent ? 0.55 : 0.0,
    envMapIntensity: 1.65,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

/* ============================================================================
   SCULPTED LATHE ANATOMY HELPERS (NO BLOCKY CYLINDERS OR BALL HEADS!)
   ============================================================================ */
function makeLathe(pointsXY, segments = 18) {
  const pts = pointsXY.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, segments);
}

function buildSculptedTorso(raceId, level, armorMat, darkMetal, trimMat, glowMat) {
  const g = new THREE.Group();
  const isVek = raceId === 'vektroid';
  const isFem = isVek || raceId === 'heliark';
  const isBrute = raceId === 'gorhun';

  if (isVek && level === 2) {
    // ICONIC AL'EXA: Feminine HOLLOW SILVER-TITANIUM ARMOR SHELL with floating cyan data-core inside!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 24), armorMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.42;
    const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 10, 24), trimMat);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = -0.36;

    // Sculpted curved ribs framing the empty hollow chest!
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.27, 0.4, 0.02),
        new THREE.Vector3(side * 0.36, 0.12, 0.14),
        new THREE.Vector3(side * 0.28, -0.14, 0.08),
        new THREE.Vector3(side * 0.21, -0.36, 0.0),
      ]);
      const rib = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 8, false), armorMat);
      rib.castShadow = true;
      g.add(rib);

      const backCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.22, 0.38, -0.16),
        new THREE.Vector3(side * 0.28, 0.08, -0.22),
        new THREE.Vector3(side * 0.18, -0.35, -0.14),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(backCurve, 10, 0.045, 7, false), darkMetal));
    }

    // Floating glowing cyan data-core suspended inside empty chest cavity
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), glowMat);
    core.position.set(0, 0.08, 0.02);
    core.userData.spin = 2.8;
    const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 24), glowMat);
    coreHalo.position.set(0, 0.08, 0.02);
    coreHalo.userData.orbitRing = 1.6;
    g.add(collar, waistRing, core, coreHalo);
    return g;
  }

  // Contoured anatomical torso via LatheGeometry
  const wTop = isBrute ? 0.52 : isFem ? 0.35 : 0.43;
  const wChest = isBrute ? 0.56 : isFem ? 0.39 : 0.46;
  const wWaist = isBrute ? 0.36 : isFem ? 0.22 : 0.29;
  const wHip = isBrute ? 0.40 : isFem ? 0.31 : 0.33;

  const torsoGeo = makeLathe([
    [0.01, -0.42],
    [wHip, -0.38],
    [wWaist, -0.15],
    [wWaist * 1.06, 0.05],
    [wChest, 0.28],
    [wTop * 0.85, 0.42],
    [0.16, 0.48],
    [0.01, 0.49],
  ], 20);
  const torsoMesh = new THREE.Mesh(torsoGeo, armorMat);
  torsoMesh.scale.set(1.0, 1.0, isFem ? 0.72 : 0.78);
  torsoMesh.castShadow = true;
  g.add(torsoMesh);

  // Sculpted Pectoral Cuirass Plates (Left & Right beveled plates)
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.BoxGeometry(wChest * 0.66, 0.24, 0.14), trimMat);
    pec.position.set(side * wChest * 0.34, 0.22, wChest * 0.54);
    pec.rotation.y = -side * 0.26;
    pec.rotation.x = -0.12;
    g.add(pec);
  }

  // Segmented Abdominal Armor Plates (3 stacked plates)
  for (let i = 0; i < 3; i++) {
    const ab = new THREE.Mesh(new THREE.BoxGeometry(wWaist * (1.28 - i * 0.12), 0.11, 0.12), darkMetal);
    ab.position.set(0, 0.02 - i * 0.13, wWaist * 0.68);
    g.add(ab);
  }

  // Spine Ridge on Back
  for (let i = 0; i < 4; i++) {
    const vert = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), trimMat);
    vert.position.set(0, 0.32 - i * 0.16, -wChest * 0.68);
    g.add(vert);
  }

  // Glowing Elemental Chest Core / Medallion
  const coreFrame = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.024, 6, 6), trimMat);
  coreFrame.position.set(0, 0.20, wChest * 0.64);
  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowMat);
  coreGem.position.set(0, 0.20, wChest * 0.66);
  g.add(coreFrame, coreGem);

  // Sculpted Collar / Gorget
  const gorget = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 20), trimMat);
  gorget.rotation.x = Math.PI / 2 + 0.12;
  gorget.position.set(0, 0.44, 0.02);
  g.add(gorget);

  return g;
}

function buildSculptedHead(raceId, level, armorMat, darkMetal, trimMat, glowMat, skinMat) {
  const h = new THREE.Group();
  const isVek = raceId === 'vektroid';

  // Sculpted Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.22, 12), isVek && level === 2 ? glowMat : darkMetal);
  neck.position.y = -0.14;
  h.add(neck);

  // Anatomically Contoured Head (Tapered jaw & chin, NOT a round ball!)
  const craniumGeo = makeLathe([
    [0.01, -0.22],
    [0.10, -0.19], // Chin
    [0.17, -0.10], // Jawline
    [0.21, 0.04],  // Cheekbones
    [0.22, 0.16],  // Forehead
    [0.17, 0.26],  // Crown
    [0.01, 0.30],
  ], 18);

  const headMat = isVek && level === 6
    ? matStd(0xf8fafc, { metalness: 0.92, roughness: 0.08 }) // Deus Ex featureless mirror mask
    : isVek && level === 3
    ? skinMat // Vek'tor 1/4 pale silent human shell face
    : isVek
    ? armorMat
    : (raceId === 'stelmar' || raceId === 'paraloid') && level >= 4
    ? darkMetal
    : skinMat;

  const cranium = new THREE.Mesh(craniumGeo, headMat);
  cranium.scale.set(0.96, raceId === 'aerithar' && level >= 6 ? 1.18 : 1.0, 1.08);
  cranium.castShadow = true;
  h.add(cranium);

  // Sculpted Brow Ridge + Nose Bridge + Cheek Armor (gives real facial depth!)
  if (!(isVek && level === 6)) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.12), isVek ? darkMetal : trimMat);
    brow.position.set(0, 0.08, 0.19);
    h.add(brow);

    if (isVek) {
      // Sleek Angular Cyberpunk Visor + Armored Helmet Crown & Side Ear-Pods
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.065, 0.11), glowMat);
      visor.position.set(0, 0.03, 0.20);
      const helmCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), armorMat);
      helmCap.scale.set(0.98, 1.05, 1.12);
      helmCap.position.set(0, 0.05, -0.01);
      h.add(visor, helmCap);

      for (const side of [-1, 1]) {
        const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 10), trimMat);
        earPod.rotation.z = Math.PI / 2;
        earPod.position.set(side * 0.22, 0.04, 0.0);
        h.add(earPod);
      }

      if (level === 5) {
        // X-tray colorful mecha V-fin crest!
        for (const side of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.042, 0.03), matStd(0xec4899, { emissive: 0xec4899, emissiveIntensity: 0.7 }));
          fin.position.set(side * 0.16, 0.24, 0.22);
          fin.rotation.z = side * 0.42;
          h.add(fin);
        }
      }
    } else {
      // Glowing Fierce Angled Eyes + Jaw Guard / Chin Guard
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.028, 0.04), glowMat);
        eye.position.set(side * 0.08, 0.03, 0.22);
        eye.rotation.z = -side * 0.14;
        h.add(eye);
      }
      const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.12), darkMetal);
      chinGuard.position.set(0, -0.12, 0.16);
      h.add(chinGuard);
    }
  } else {
    // Deus Ex Lv 6: Sleek Obsidian Head-Frame framing smooth emotionless mirror mask
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20), darkMetal);
    frame.scale.set(0.95, 1.15, 1.0);
    frame.position.set(0, 0.04, 0.04);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 4), glowMat);
    crest.position.set(0, 0.38, -0.02);
    h.add(frame, crest);
  }

  // RACE-SPECIFIC HEADGEAR, CURVED TUBE HORNS, CROWNS & HOODS
  if (raceId === 'drahmari') {
    // Curved Sweeping Multi-Segment Devil / Dragon Horns (TubeGeometry!)
    const hScale = 0.75 + level * 0.14;
    for (const side of [-1, 1]) {
      const hornCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.15, 0.18, 0.04),
        new THREE.Vector3(side * 0.34 * hScale, 0.34 * hScale, -0.04),
        new THREE.Vector3(side * 0.44 * hScale, 0.56 * hScale, -0.18),
        new THREE.Vector3(side * 0.36 * hScale, 0.74 * hScale, -0.10),
      ]);
      const horn = new THREE.Mesh(new THREE.TubeGeometry(hornCurve, 14, 0.048, 8, false), level >= 5 ? glowMat : darkMetal);
      h.add(horn);
    }
    // Fiery obsidian crown spikes at Lv 4+
    if (level >= 4) {
      for (let i = -2; i <= 2; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18 + (2 - Math.abs(i)) * 0.05, 5), glowMat);
        sp.position.set(i * 0.08, 0.28, 0.12 - Math.abs(i) * 0.04);
        h.add(sp);
      }
    }
  } else if (raceId === 'gorhun') {
    // Forged Horned Titan War-Helm with Faceplate Grill
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), darkMetal);
    helm.position.y = 0.05;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.46), glowMat);
    ridge.position.set(0, 0.26, 0.0);
    h.add(helm, ridge);
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 6), trimMat);
      tusk.position.set(side * 0.24, 0.16, 0.08);
      tusk.rotation.z = -side * 0.85;
      tusk.rotation.x = 0.4;
      h.add(tusk);
    }
  } else if (raceId === 'heliark') {
    // Sunburst Angelic Crown + Flowing Light Plumes
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 24), glowMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.20;
    h.add(crown);
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.28;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.26 - Math.abs(i) * 0.03, 4), glowMat);
      spike.position.set(Math.sin(a) * 0.24, 0.30, Math.cos(a) * 0.24);
      spike.rotation.z = -a * 0.6;
      h.add(spike);
    }
  } else if (raceId === 'stelmar') {
    // Deep Pointed Reaper Cowl + Crown of Thorns
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 10), darkMetal);
    cowl.position.set(0, 0.24, -0.07);
    cowl.rotation.x = -0.28;
    const collarH = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.28, 10, 1, true, Math.PI * 0.65, Math.PI * 1.7), armorMat);
    collarH.position.set(0, 0.04, -0.04);
    h.add(cowl, collarH);
  } else if (raceId === 'xerian') {
    // Swept Aquatic Fin Crest / Storm-Falcon Beak Helm
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.32 - i * 0.05, 4), glowMat);
      fin.position.set(0, 0.28 - i * 0.05, -0.04 - i * 0.12);
      fin.rotation.x = -0.65 - i * 0.15;
      h.add(fin);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 5), trimMat);
    beak.rotation.x = Math.PI / 2 + 0.15;
    beak.position.set(0, -0.02, 0.28);
    h.add(beak);
  } else if (raceId === 'aerithar') {
    if (level <= 2) {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.40, 0.035, 16), trimMat);
      brim.position.y = 0.20;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 12), armorMat);
      cone.position.set(0, 0.46, -0.04);
      cone.rotation.x = -0.15;
      h.add(brim, cone);
    } else {
      // Pointed Elven / Cosmic Ears + Floating Mind Diadem
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 5), skinMat);
        ear.position.set(side * 0.24, 0.06, -0.02);
        ear.rotation.z = -side * 1.15;
        h.add(ear);
      }
      const diadem = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 20), glowMat);
      diadem.rotation.x = Math.PI / 2;
      diadem.position.y = 0.18;
      h.add(diadem);
    }
  } else if (raceId === 'paraloid') {
    // Floating Fractured-Crystal Crown Shards
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
      shard.scale.set(0.6, 1.9, 0.6);
      shard.position.set(Math.cos(a) * 0.28, 0.30, Math.sin(a) * 0.28);
      h.add(shard);
    }
  }

  return h;
}

function buildSculptedLimb(upperLen, lowerLen, radius, armorMat, darkMetal, trimMat, glowMat, isLeg = false) {
  const pivot = new THREE.Group();

  // Contoured upper thigh / bicep via LatheGeometry
  const upGeo = makeLathe([
    [0.01, 0],
    [radius * 1.12, -upperLen * 0.15],
    [radius * 1.05, -upperLen * 0.55],
    [radius * 0.84, -upperLen],
    [0.01, -upperLen - 0.02],
  ], 14);
  const upMesh = new THREE.Mesh(upGeo, armorMat);
  upMesh.castShadow = true;
  pivot.add(upMesh);

  // Sculpted Knee-Cop / Elbow-Cop Joint Plate
  const cop = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 1.06, 1), trimMat);
  cop.scale.set(0.95, 1.1, 0.9);
  cop.position.set(0, -upperLen - 0.02, isLeg ? radius * 0.42 : -radius * 0.28);
  pivot.add(cop);

  // Lower Shin / Forearm Pivot
  const lower = new THREE.Group();
  lower.position.y = -upperLen - 0.04;
  const lowGeo = makeLathe([
    [0.01, 0],
    [radius * 0.94, -lowerLen * 0.12],
    [radius * 0.98, -lowerLen * 0.38], // Calf / Bracer flare
    [radius * 0.72, -lowerLen * 0.92],
    [0.01, -lowerLen],
  ], 14);
  const lowMesh = new THREE.Mesh(lowGeo, armorMat);
  lowMesh.castShadow = true;
  lower.add(lowMesh);

  const cuff = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.94, radius * 0.12, 6, 16), glowMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = -lowerLen * 0.22;
  lower.add(cuff);

  if (isLeg) {
    // Sleek Tapered Armored Greave Boot (No blocky shoes!)
    const footCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -lowerLen - 0.02, -0.04),
      new THREE.Vector3(0, -lowerLen - 0.06, 0.16),
      new THREE.Vector3(0, -lowerLen - 0.05, 0.30),
    ]);
    const boot = new THREE.Mesh(new THREE.TubeGeometry(footCurve, 8, radius * 0.76, 8, false), darkMetal);
    boot.scale.set(1.05, 0.75, 1.0);
    boot.castShadow = true;
    const spur = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.42, 0.14, 5), trimMat);
    spur.rotation.x = Math.PI / 2;
    spur.position.set(0, -lowerLen - 0.06, 0.36);
    lower.add(boot, spur);
  } else {
    // Articulated Armored Gauntlet
    const glove = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.4, radius * 1.5, radius * 1.3), darkMetal);
    glove.position.y = -lowerLen - radius * 0.55;
    lower.add(glove);
  }

  pivot.add(lower);
  pivot.userData.lower = lower;
  return pivot;
}

function buildLayeredPauldron(side, trimMat, armorMat, glowMat, level) {
  // Sleek overlapping curved armor lamellae (NO giant balloon spheres!)
  const p = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 + i * 0.03, 0.22 + i * 0.04, 0.15, 10, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      i === 0 ? trimMat : armorMat
    );
    plate.rotation.z = -side * (0.55 + i * 0.18);
    plate.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    plate.position.set(side * (0.04 + i * 0.05), 0.05 - i * 0.09, 0);
    p.add(plate);
  }
  if (level >= 4) {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.24, 5), glowMat);
    crest.position.set(side * 0.18, 0.16, 0);
    crest.rotation.z = -side * 0.65;
    p.add(crest);
  }
  return p;
}

function buildSculptedWings(sideCount, span, glowMat, trimMat, darkMetal, style = 'angel') {
  const wings = new THREE.Group();
  for (const side of [-1, 1]) {
    const wingSide = new THREE.Group();
    wingSide.position.set(side * 0.24, 1.88, -0.26);

    // Curved anatomical wing bone arch (TubeGeometry!)
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * span * 0.35, span * 0.34, -0.18),
      new THREE.Vector3(side * span * 0.82, span * 0.28, -0.34),
      new THREE.Vector3(side * span * 1.05, span * 0.05, -0.42),
    ]);
    const spar = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 14, 0.045, 7, false), style === 'demon' ? darkMetal : trimMat);
    wingSide.add(spar);

    for (let i = 0; i < sideCount; i++) {
      const frac = i / Math.max(1, sideCount - 1);
      const pt = archCurve.getPoint(0.22 + frac * 0.72);
      const fLen = span * (0.95 - frac * 0.22);
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(style === 'cyber' ? 0.08 : 0.11, fLen, 4),
        i % 2 === 0 ? glowMat : trimMat
      );
      blade.scale.set(1.1, 1.0, 0.22);
      blade.position.set(pt.x + side * fLen * 0.26, pt.y - fLen * 0.34, pt.z - 0.04);
      blade.rotation.z = side * (2.15 + frac * 0.55);
      blade.rotation.y = -side * 0.22;
      wingSide.add(blade);
    }
    wings.add(wingSide);
  }
  return wings;
}

function buildDetailedWeapon(raceId, level, glowMat, darkMetal, goldTrim) {
  const g = new THREE.Group();
  const scale = 0.96 + (level - 1) * 0.08;

  if (raceId === 'gorhun') {
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.85, 8), darkMetal);
    haft.rotation.x = Math.PI / 2;
    haft.position.z = 0.45;
    const headCore = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.38), darkMetal);
    headCore.position.z = 1.28;
    for (const sx of [-0.30, 0.30]) {
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.40, 0.42), glowMat);
      face.position.set(sx, 0, 1.28);
      g.add(face);
    }
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.36, 6), goldTrim);
    spike.rotation.x = Math.PI / 2;
    spike.position.z = 1.62;
    g.add(haft, headCore, spike);
  } else if (raceId === 'drahmari') {
    // Sleek Tapered Volcanic Flame Greatsword
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.42, 8), darkMetal);
    grip.rotation.x = Math.PI / 2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.11), goldTrim);
    guard.position.z = 0.22;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 1.38), darkMetal);
    spine.position.z = 0.95;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.55, 4), glowMat);
    blade.rotation.x = Math.PI / 2;
    blade.scale.set(1.25, 0.28, 1);
    blade.position.z = 1.02;
    g.add(grip, guard, spine, blade);
  } else if (raceId === 'xerian') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 2.05, 8), darkMetal);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.55;
    const cross = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.038, 6, 16, Math.PI), goldTrim);
    cross.rotation.x = Math.PI / 2;
    cross.position.z = 1.45;
    const mid = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 6), glowMat);
    mid.rotation.x = Math.PI / 2;
    mid.position.z = 1.80;
    for (const sx of [-0.24, 0.24]) {
      const side = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.46, 6), glowMat);
      side.rotation.x = Math.PI / 2;
      side.position.set(sx, 0, 1.70);
      g.add(side);
    }
    g.add(pole, cross, mid);
  } else if (raceId === 'stelmar') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 2.18, 8), darkMetal);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.62;
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.055, 6, 18, Math.PI * 0.78), glowMat);
    crescent.rotation.x = Math.PI / 2;
    crescent.rotation.z = -0.3;
    crescent.position.set(-0.40, 0, 1.54);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
    lantern.position.set(0.18, -0.16, 1.50);
    g.add(pole, crescent, lantern);
  } else if (raceId === 'heliark') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 2.1, 8), goldTrim);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.6;
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 8, 22), goldTrim);
    sunRing.position.z = 1.64;
    const sunCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), glowMat);
    sunCore.position.z = 1.64;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 6), glowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 2.04;
    g.add(pole, sunRing, sunCore, tip);
  } else if (raceId === 'paraloid') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.044, 1.85, 6), darkMetal);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.5;
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), glowMat);
    prism.position.z = 1.60;
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 20), goldTrim);
    orbit.position.z = 1.60;
    orbit.rotation.y = Math.PI / 3;
    g.add(pole, prism, orbit);
  } else if (raceId === 'vektroid') {
    // Sleek Detailed Cyberpunk Pulse Pistol / Railgun
    const len = level >= 4 ? 0.96 : 0.68;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, len), darkMetal);
    chassis.position.z = len * 0.46;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.045, len * 1.04), glowMat);
    railTop.position.set(0, 0.08, len * 0.48);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), goldTrim);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.13, len * 0.35);
    const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 14), glowMat);
    muzzle.position.z = len * 0.96;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.12), darkMetal);
    grip.position.set(0, -0.14, 0.06);
    grip.rotation.x = 0.30;
    g.add(chassis, railTop, scope, muzzle, grip);
  } else {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 2.02, 8), darkMetal);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.58;
    const crook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.038, 6, 18, Math.PI * 1.4), goldTrim);
    crook.position.set(0, 0.05, 1.60);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), glowMat);
    orb.position.set(0, 0.05, 1.60);
    g.add(pole, crook, orb);
  }

  g.scale.setScalar(scale);
  return g;
}

export function buildDetailedHeroMesh(raceId, level, raceConfig) {
  const cfg = raceConfig[raceId] || raceConfig.aerithar;
  const root = new THREE.Group();
  const scale = 0.88 + (level - 1) * 0.145;

  const isVek = raceId === 'vektroid';
  const texStyle = isVek ? 'cyber' : (raceId === 'drahmari' || raceId === 'xerian') ? 'scales' : 'plate';

  const primaryColor = isVek
    ? (level === 1 ? 0x8b6745 : level === 2 ? 0xdbe4ef : level === 3 ? 0x1e293b : level === 5 ? 0xf8fafc : level === 6 ? 0xffffff : 0x334155)
    : cfg.metal;
  const trimColor = isVek
    ? (level === 1 ? 0xd97706 : level === 5 ? 0xec4899 : level === 6 ? 0x38bdf8 : 0x64748b)
    : cfg.accent;
  const glowColor = isVek && level === 5 ? 0x38bdf8 : cfg.color;

  const armorMat = matArmor(primaryColor, glowColor, texStyle, {
    metalness: isVek ? 0.80 : 0.56,
    roughness: isVek ? 0.24 : 0.34,
  });
  const darkMetal = matStd(isVek && level === 6 ? 0x0f172a : 0x1b1e2b, { metalness: 0.72, roughness: 0.32 });
  const trimMat = matStd(trimColor, { metalness: 0.72, roughness: 0.25, emissive: cfg.color, emissiveIntensity: 0.18 });
  const glowMat = matStd(glowColor, { metalness: 0.2, roughness: 0.16, emissive: glowColor, emissiveIntensity: 0.85 + level * 0.14 });
  const skinMat = matStd(
    raceId === 'gorhun' ? 0x5c7a49 : raceId === 'drahmari' ? 0x8c2318 : raceId === 'xerian' ? 0x2b877c : raceId === 'aerithar' && level >= 6 ? 0xdbeafe : 0xe4c6ae,
    { metalness: 0.08, roughness: 0.58 }
  );

  // 1. SCULPTED ARTICULATED LEGS (Boot soles sit cleanly flush at y = 0!)
  const leftLeg = buildSculptedLimb(0.47, 0.47, 0.135, armorMat, darkMetal, trimMat, glowMat, true);
  leftLeg.position.set(-0.20, 1.14, 0);
  const rightLeg = buildSculptedLimb(0.47, 0.47, 0.135, armorMat, darkMetal, trimMat, glowMat, true);
  rightLeg.position.set(0.20, 1.14, 0);

  if (raceId === 'stelmar' && level === 1) {
    leftLeg.visible = false;
    rightLeg.visible = false;
    const wraithTail = new THREE.Mesh(
      makeLathe([[0.01, 0.08], [0.22, 0.42], [0.42, 0.92], [0.34, 1.22], [0.01, 1.25]], 14),
      matStd(0x2e1065, { emissive: 0xa855f7, emissiveIntensity: 0.55, transparent: true, opacity: 0.84 })
    );
    root.add(wraithTail);
  } else {
    root.add(leftLeg, rightLeg);
  }

  // 2. PELVIS, BELT & ARMORED TASSET SKIRT
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.25, 0.24, 12), darkMetal);
  pelvis.position.y = 1.18;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 22), trimMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.29;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
  buckle.position.set(0, 1.29, 0.31);
  root.add(pelvis, belt, buckle);

  if (level >= 2) {
    for (const side of [-1, 1]) {
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.40, 0.28), armorMat);
      tasset.position.set(side * 0.31, 1.08, 0.0);
      tasset.rotation.z = -side * 0.16;
      root.add(tasset);
    }
    const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.04), trimMat);
    frontTabard.position.set(0, 1.02, 0.25);
    frontTabard.rotation.x = -0.10;
    root.add(frontTabard);
  }

  // 3. SCULPTED CONTOURED TORSO
  const torso = buildSculptedTorso(raceId, level, armorMat, darkMetal, trimMat, glowMat);
  torso.position.set(0, 1.72, 0);
  root.add(torso);

  // 4. FLOWING SCULPTED CAPE
  let cape = null;
  if (level >= 2 && (!isVek || level >= 5)) {
    cape = new THREE.Group();
    cape.position.set(0, 2.08, -0.26);
    const capeMat = matStd(
      raceId === 'heliark' ? 0xfef3c7 : raceId === 'drahmari' ? 0x7f1d1d : raceId === 'stelmar' ? 0x1b0e36 : primaryColor,
      { emissive: cfg.color, emissiveIntensity: 0.15, roughness: 0.72, side: THREE.DoubleSide }
    );
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.35, 0.04), capeMat);
    cloth.position.set(0, -0.68, -0.06);
    cloth.rotation.x = 0.14;
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 0.05), glowMat);
    hem.position.set(0, -1.32, -0.15);
    cape.add(cloth, hem);
    root.add(cape);
  }

  // 5. SCULPTED ANATOMICAL HEAD & RACE HEADGEAR
  const head = buildSculptedHead(raceId, level, armorMat, darkMetal, trimMat, glowMat, skinMat);
  head.position.set(0, 2.40, 0);
  root.add(head);

  // 6. ARTICULATED ARMS, LAYERED PAULDRONS, SHIELD & WEAPONS
  const armX = raceId === 'gorhun' ? 0.56 : isVek ? 0.45 : 0.49;
  const leftArm = buildSculptedLimb(0.41, 0.37, 0.11, armorMat, darkMetal, trimMat, glowMat, false);
  leftArm.position.set(-armX, 2.06, 0);
  const rightArm = buildSculptedLimb(0.41, 0.37, 0.11, armorMat, darkMetal, trimMat, glowMat, false);
  rightArm.position.set(armX, 2.06, 0);

  if (level >= 2) {
    leftArm.add(buildLayeredPauldron(-1, trimMat, armorMat, glowMat, level));
    rightArm.add(buildLayeredPauldron(1, trimMat, armorMat, glowMat, level));
  }

  // Offhand Hexagonal Energy Shield or Twin Flame Blade
  if (isVek || raceId === 'gorhun' || raceId === 'heliark') {
    const shield = new THREE.Group();
    const hex = new THREE.Mesh(
      new THREE.CylinderGeometry(0.40, 0.40, 0.045, 6),
      isVek ? matStd(0x00e5ff, { emissive: 0x00e5ff, emissiveIntensity: 0.72, transparent: true, opacity: 0.55 }) : armorMat
    );
    hex.rotation.z = Math.PI / 2;
    const sRim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.032, 6, 6), glowMat);
    sRim.rotation.y = Math.PI / 2;
    shield.add(hex, sRim);
    shield.position.set(-0.16, -0.64, 0.22);
    leftArm.add(shield);
  } else if (raceId === 'drahmari') {
    const offBlade = buildDetailedWeapon('drahmari', level, glowMat, darkMetal, trimMat);
    offBlade.scale.multiplyScalar(0.82);
    offBlade.position.set(-0.06, -0.78, 0.24);
    leftArm.add(offBlade);
  }

  const mainWeapon = buildDetailedWeapon(raceId, level, glowMat, darkMetal, trimMat);
  mainWeapon.position.set(0.06, -0.80, 0.24);
  rightArm.add(mainWeapon);
  root.add(leftArm, rightArm);

  // 7. LV 4+ COMPANION DRONES (Vektroid Gem'ini = Blue-White Comms Assistant + Grey-Orange Warbot!)
  const drones = new THREE.Group();
  if (level >= 4) {
    if (isVek) {
      // Drone 1: Sleek Blue-White Communications Assistant Droid
      const comms = new THREE.Group();
      const cBody = new THREE.Mesh(
        makeLathe([[0.01, -0.22], [0.16, -0.14], [0.23, 0.02], [0.19, 0.18], [0.01, 0.24]], 16),
        matStd(0xf8fafc, { metalness: 0.65, roughness: 0.18 })
      );
      const cVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.14), matStd(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.2 }));
      cVisor.position.set(0, 0.04, 0.17);
      const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 8, 24), matStd(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.95 }));
      cRing.rotation.x = Math.PI / 2.2;
      const cAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 6), matStd(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.0 }));
      cAnt.position.set(0.12, 0.28, 0);
      comms.add(cBody, cVisor, cRing, cAnt);
      comms.position.set(-1.12, 2.52, -0.08);

      // Drone 2: Chunky Armored Grey-Orange Combat Warbot
      const warbot = new THREE.Group();
      const wTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.38), matArmor(0x475569, 0xf97316, 'cyber', { metalness: 0.85 }));
      const wVisor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.40), matStd(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.3 }));
      wVisor.position.y = 0.06;
      for (const sx of [-0.26, 0.26]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 10), darkMetal);
        pod.rotation.x = Math.PI / 2;
        pod.position.set(sx, 0.10, 0.16);
        const tip = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 12), matStd(0xf97316, { emissive: 0xf97316, emissiveIntensity: 1.2 }));
        tip.position.set(sx, 0.10, 0.39);
        warbot.add(pod, tip);
      }
      warbot.add(wTorso, wVisor);
      warbot.position.set(1.16, 2.40, -0.08);
      drones.add(comms, warbot);
    } else {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat);
        orb.position.set(Math.cos(a) * 1.05, 2.38 + (i % 2) * 0.22, Math.sin(a) * 0.55 - 0.18);
        drones.add(orb);
      }
    }
  }
  root.add(drones);

  // 8. SCULPTED CURVED ANATOMICAL WINGS
  let wings = new THREE.Group();
  if (level >= 5 || (raceId === 'heliark' && level >= 1) || (raceId === 'drahmari' && level >= 4)) {
    const style = isVek ? 'cyber' : (raceId === 'drahmari' || raceId === 'stelmar') ? 'demon' : 'angel';
    const count = level >= 6 ? 6 : level >= 5 ? 5 : 3;
    const span = level >= 6 ? 1.85 : level >= 5 ? 1.45 : 0.85;
    wings = buildSculptedWings(count, span, glowMat, trimMat, darkMetal, style);
  }
  root.add(wings);

  // 9. LV 6 ASCENDED GOD CELESTIAL HALO (PROPERLY CENTERED AT HEAD HEIGHT SO IT ROTATES IN PLACE!)
  const halo = new THREE.Group();
  halo.position.set(0, 2.45, -0.34);
  if (level >= 6) {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.042, 8, 40), glowMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.028, 8, 40), trimMat);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.30, 4), glowMat);
      ray.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0);
      ray.rotation.z = a - Math.PI / 2;
      halo.add(ray);
    }
    halo.add(r1, r2);
  }
  root.add(halo);

  // 10. ELEMENTAL SHIELD DOME
  const shieldDome = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.78, 2),
    matStd(cfg.color, { emissive: cfg.color, emissiveIntensity: 0.75, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  shieldDome.position.y = 1.4;
  shieldDome.visible = false;
  root.add(shieldDome);

  root.scale.setScalar(scale);
  root.userData = { leftLeg, rightLeg, leftArm, rightArm, wings, drones, halo, shieldDome, cape };
  return root;
}

export function buildDetailedEnemyMesh(kind, colorHex, scale = 1.0, extraId = '') {
  const g = new THREE.Group();
  const darkArmor = matArmor(0x1f1d2e, colorHex, 'plate', { metalness: 0.68, roughness: 0.32 });
  const trim = matStd(0x94a3b8, { metalness: 0.75, roughness: 0.28 });
  const glow = matStd(colorHex, { emissive: colorHex, emissiveIntensity: 1.0, roughness: 0.2 });

  if (kind === 'horseman') {
    // Detailed Armored Spectral Warhorse + Cloaked Mounted Horseman!
    const horse = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.3, 8, 14), darkArmor);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.45, 0);
    barrel.castShadow = true;
    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.6), trim);
    chestArmor.position.set(0, 1.5, 0.86);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.05, 10), darkArmor);
    neck.position.set(0, 2.08, 1.02);
    neck.rotation.x = 0.45;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.85), darkArmor);
    head.position.set(0, 2.52, 1.42);
    head.rotation.x = 0.22;
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.22), glow);
    mane.position.set(0, 2.25, 0.82);
    mane.rotation.x = 0.45;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), glow);
    tail.position.set(0, 1.25, -1.25);
    tail.rotation.x = -0.45;
    horse.add(barrel, chestArmor, neck, head, mane, tail);

    for (const [lx, lz] of [[-0.4, 0.78], [0.4, 0.78], [-0.4, -0.78], [0.4, -0.78]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 1.35, 8), darkArmor);
      leg.position.set(lx, 0.68, lz);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), glow);
      hoof.position.set(lx, 0.09, lz);
      horse.add(leg, hoof);
    }
    g.add(horse);

    // Mounted Horseman Rider
    const rider = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 1.25, 12), darkArmor);
    rider.position.set(0, 2.58, -0.05);
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.08), matStd(colorHex, { emissive: colorHex, emissiveIntensity: 0.25, roughness: 0.8 }));
    cloak.position.set(0, 2.4, -0.52);
    cloak.rotation.x = 0.25;
    const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), darkArmor);
    helm.position.set(0, 3.45, -0.05);

    // Special Canon Touch: 8th Horseman FANATIKUS wears glowing BLUE SPECTACLES!
    if (extraId === 'fanatic') {
      for (const sx of [-0.14, 0.14]) {
        const lens = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), matStd(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.6 }));
        lens.position.set(sx, 3.48, 0.26);
        g.add(lens);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 6, 16), glow);
      crown.rotation.x = Math.PI / 2;
      crown.position.set(0, 3.62, -0.05);
      g.add(crown);
    }

    const lance = new THREE.Mesh(new THREE.ConeGeometry(0.11, 3.6, 6), glow);
    lance.rotation.x = Math.PI / 2 - 0.22;
    lance.position.set(0.66, 2.75, 0.95);
    g.add(rider, cloak, helm, lance);
  } else if (kind === 'demon_disguise') {
    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.05, 12), matStd(0x312e42, { roughness: 0.72 }));
    cloak.position.y = 1.02;
    const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.44), darkArmor);
    shoulders.position.y = 1.78;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), matStd(0xd8c3aa));
    head.position.y = 2.15;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.48, 10), matStd(0x272436));
    hood.position.set(0, 2.34, -0.05);
    const tellHalo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.04, 8, 24), glow);
    tellHalo.position.y = 2.72;
    tellHalo.rotation.x = Math.PI / 2;
    g.add(cloak, shoulders, head, hood, tellHalo);
  } else if (kind === 'demon_true') {
    const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), glow);
    torso.position.y = 2.2;
    const cage = new THREE.Mesh(new THREE.TorusKnotGeometry(0.78, 0.14, 48, 8), darkArmor);
    cage.position.y = 2.2;
    const dWings = buildSculptedWings(5, 1.95, glow, trim, darkArmor, 'demon');
    dWings.position.y = 0.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glow);
      orb.position.set(Math.cos(a) * 1.65, 2.3 + Math.sin(i * 2) * 0.4, Math.sin(a) * 1.65);
      g.add(orb);
    }
    g.add(torso, cage, dWings);
  } else if (kind === 'god_boss') {
    const isDeus = extraId === 'boss_deus_ex';
    const body = new THREE.Mesh(
      makeLathe([[0.01, 1.8], [0.42, 2.0], [0.34, 2.7], [0.76, 3.8], [0.45, 4.35], [0.01, 4.45]], 18),
      isDeus ? matArmor(0xf8fafc, 0x00e5ff, 'cyber', { metalness: 0.88, roughness: 0.18 }) : darkArmor
    );
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), glow);
    core.position.set(0, 3.45, 0.56);
    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 1), isDeus ? matStd(0xf8fafc, { metalness: 0.92, roughness: 0.08 }) : glow);
    head.position.y = 4.95;
    const wings = buildSculptedWings(6, 2.85, glow, trim, darkArmor, isDeus ? 'cyber' : 'angel');
    wings.position.y = 2.1;
    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.09, 10, 40), glow);
    halo1.position.set(0, 4.1, -0.35);
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.065, 10, 40), trim);
    halo2.position.set(0, 4.1, -0.4);
    halo2.rotation.y = Math.PI / 2;
    g.add(body, core, head, wings, halo1, halo2);
  } else {
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.85, 8, 12), darkArmor);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.92, 0);
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.75, 8), trim);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 1.15, 0.88);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.72), glow);
    crest.position.set(0, 1.48, 0.15);
    for (const [lx, lz] of [[-0.36, 0.45], [0.36, 0.45], [-0.36, -0.45], [0.36, -0.45]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.82, 8), darkArmor);
      leg.position.set(lx, 0.41, lz);
      g.add(leg);
    }
    g.add(torso, head, crest);
  }

  const hpRing = new THREE.Mesh(
    new THREE.RingGeometry(1.02, 1.24, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
  );
  hpRing.rotation.x = -Math.PI / 2;
  hpRing.position.y = 0.08;
  g.add(hpRing);

  g.scale.setScalar(scale);
  return g;
}
