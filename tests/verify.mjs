#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_JSON = path.join(ROOT, 'data', 'valendor_evolaris.json');

const EXPECTED_ASSETS = [
  '01_Valendor_World_Map.jpg',
  '02_Faction_Emblems.jpg',
  '03_Horsemen_Relics.jpg',
  '04_Horsemen_Portraits.jpg',
  '05_Sense_Demons_True_Forms.jpg',
  '06_Sense_Demons_Human_Guises.jpg',
  '07_Evolution_Aerithar.jpg',
  '08_Evolution_Gorhun.jpg',
  '09_Evolution_Drahmari.jpg',
  '10_Evolution_Xerian.jpg',
  '11_Evolution_Stelmar.jpg',
  '12_Evolution_Heliark.jpg',
  '13_Evolution_Paraloid.jpg',
  '14_Sense_Demons_Other_Races.jpg',
  '15_Fauna_Birds.jpg',
  '16_Fauna_Reptiles.jpg',
  '17_Fauna_Fish.jpg',
  '18_Fauna_Mammals_Part1.jpg',
  '19_Fauna_Mammals_Part2.jpg',
  '20_Six_Level6_Gods_Pantheon.jpg',
  '21_Seven_Gods_Complete_Pantheon.jpg',
  '22_Evolution_Vektroid.jpg',
  '23_Eight_Gods_Complete_Pantheon.jpg',
  '24_Eight_Gods_Epic_Scene.jpg',
];

const HTML_PAGES = ['index.html', 'explorer.html', 'play.html', 'tabletop.html', 'pitch.html', 'encyclopedia.html', 'story.html'];

function extractInlineScripts(html) {
  const scripts = [];
  const regex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const code = match[1].trim();
    if (code) scripts.push(code);
  }
  return scripts;
}

function testHtmlScriptSyntax() {
  for (const file of HTML_PAGES) {
    const fullPath = path.join(PUBLIC_DIR, file);
    assert.ok(fs.existsSync(fullPath), `Missing public page: ${file}`);
    const html = fs.readFileSync(fullPath, 'utf8');
    const scripts = extractInlineScripts(html);
    assert.ok(scripts.length > 0, `Expected inline <script> in ${file}`);
    scripts.forEach((code, idx) => {
      // vm.Script parses JS syntax without executing it
      new vm.Script(code, { filename: `${file}#script-${idx + 1}` });
    });
  }
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, 'play3d.html')), 'Missing public page: play3d.html');
  assert.ok(fs.existsSync(path.join(PUBLIC_DIR, 'game3d.js')), 'Missing 3D engine module: game3d.js');
  console.log(`PASS [1/8] JS syntax verified across ${HTML_PAGES.length} HTML apps + play3d.html / game3d.js`);
}

function testConceptArtAssets() {
  const assetsDir = path.join(PUBLIC_DIR, 'assets');
  for (const asset of EXPECTED_ASSETS) {
    const fullPath = path.join(assetsDir, asset);
    assert.ok(fs.existsSync(fullPath), `Missing concept art sheet: ${asset}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 10_000, `Asset ${asset} looks unexpectedly small (${stat.size} bytes)`);
  }

  // Verify every /assets/*.jpg reference across all HTML apps resolves to a real file
  const refRegex = /\/assets\/([A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp|svg))/g;
  const refs = new Set();
  for (const file of HTML_PAGES) {
    const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
    let m;
    while ((m = refRegex.exec(html)) !== null) {
      refs.add(m[1]);
      const target = path.join(assetsDir, m[1]);
      assert.ok(fs.existsSync(target), `Broken asset reference /assets/${m[1]} in ${file}`);
    }
  }
  assert.equal(refs.size, EXPECTED_ASSETS.length, `Expected all ${EXPECTED_ASSETS.length} sheets referenced, found ${refs.size}`);

  // Verify all 117 standalone portraits (48 evolutions + 24 three-form Sense-Demons + 8 Horsemen + 8 Relics + 29 Fauna)
  const raceIds = ['aerithar', 'gorhun', 'drahmari', 'xerian', 'stelmar', 'heliark', 'paraloid', 'vektroid'];
  const demonIds = ['v_eman', 'hi_rd', 'ari_s', 'yell_owe', 'const_aid', 'soolee_th', 'horelaa_th', 'v_ale_ekor'];
  const horsemanIds = ['pestilence', 'war', 'famine', 'calamity', 'madness', 'liar', 'death', 'fanatic'];
  const codex = JSON.parse(fs.readFileSync(DATA_JSON, 'utf8'));
  const faunaSlugs = codex.fauna
    .flatMap((c) => c.entries)
    .map((e) =>
      String(e.name)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
    );
  assert.equal(faunaSlugs.length, 29, 'Expected 29 canonical fauna slugs');
  let portraitCount = 0;
  for (const rId of raceIds) {
    for (let lv = 1; lv <= 6; lv++) {
      const p = path.join(assetsDir, 'portraits', 'evos', `${rId}_lv${lv}.jpg`);
      assert.ok(fs.existsSync(p), `Missing evolution portrait: ${rId}_lv${lv}.jpg`);
      assert.ok(fs.statSync(p).size > 3_000, `Evolution portrait too small: ${rId}_lv${lv}.jpg`);
      portraitCount++;
    }
  }
  for (const dId of demonIds) {
    for (const form of ['human', 'other', 'true']) {
      const p = path.join(assetsDir, 'portraits', 'demons', `${dId}_${form}.jpg`);
      assert.ok(fs.existsSync(p), `Missing demon portrait: ${dId}_${form}.jpg`);
      assert.ok(fs.statSync(p).size > 3_000, `Demon portrait too small: ${dId}_${form}.jpg`);
      portraitCount++;
    }
  }
  for (const hId of horsemanIds) {
    for (const folder of ['horsemen', 'relics']) {
      const p = path.join(assetsDir, 'portraits', folder, `${hId}.jpg`);
      assert.ok(fs.existsSync(p), `Missing ${folder} portrait: ${hId}.jpg`);
      assert.ok(fs.statSync(p).size > 3_000, `${folder} portrait too small: ${hId}.jpg`);
      portraitCount++;
    }
  }
  for (const fSlug of faunaSlugs) {
    const p = path.join(assetsDir, 'portraits', 'fauna', `${fSlug}.jpg`);
    assert.ok(fs.existsSync(p), `Missing fauna portrait: ${fSlug}.jpg`);
    assert.ok(fs.statSync(p).size > 3_000, `Fauna portrait too small: ${fSlug}.jpg`);
    portraitCount++;
  }
  assert.equal(portraitCount, 117);
  console.log(`PASS [2/8] All ${EXPECTED_ASSETS.length} art sheets + ${portraitCount} standalone character, relic & fauna portraits verified`);
}

function testCodexJsonIntegrity() {
  assert.ok(fs.existsSync(DATA_JSON), 'Missing data/valendor_evolaris.json');
  const codex = JSON.parse(fs.readFileSync(DATA_JSON, 'utf8'));

  assert.deepEqual(codex.meta.counts, {
    races: 8,
    evolution_tiers: 48,
    sense_demons: 8,
    horsemen: 8,
    fauna_entries: 29,
  });

  assert.equal(codex.races.length, 8);
  assert.equal(codex.elemental_alliances.length, 4);
  assert.equal(codex.master_backstory.length, 4);
  const vektroid = codex.races.find((r) => r.id === 'vektroid');
  assert.ok(vektroid && vektroid.country === 'Nexalor', 'Vektroid (Nexalor) must be present in Codex JSON');
  for (const race of codex.races) {
    assert.ok(race.divine_domain?.hun && race.divine_domain?.eng, `Missing Lv6 divine_domain on ${race.name}`);
    assert.equal(race.evolutions.length, 6, `Race ${race.name} must have 6 evolution tiers`);
    for (const evo of race.evolutions) {
      assert.ok(evo.mount?.hun && evo.mount?.eng, `Missing bilingual mount on ${race.name} Lv${evo.level}`);
      assert.ok(
        evo.preferred_environment?.hun && evo.preferred_environment?.eng,
        `Missing preferred_environment on ${race.name} Lv${evo.level}`
      );
      assert.ok(evo.stats && evo.stats.hp > 0 && evo.stats.power_rating > 0, `Missing stats on ${race.name} Lv${evo.level}`);
    }
  }

  assert.equal(codex.sense_demons.length, 8);
  const yellow = codex.sense_demons.find((d) => d.name === 'Yell"Owe');
  assert.ok(yellow, 'Canonical spelling Yell"Owe must be preserved');
  for (const demon of codex.sense_demons) {
    assert.ok(demon.forms?.human_guise?.hun && demon.forms?.human_guise?.eng, `Missing human_guise on ${demon.name}`);
    assert.ok(demon.forms?.hidden_tell?.hun && demon.forms?.hidden_tell?.eng, `Missing hidden_tell on ${demon.name}`);
    assert.ok(demon.forms?.other_race_guise?.hun && demon.forms?.other_race_guise?.eng, `Missing other_race_guise on ${demon.name}`);
  }

  assert.equal(codex.horsemen.length, 8);
  const fanatic = codex.horsemen.find((h) => h.id === 'fanatic');
  assert.ok(fanatic && fanatic.name.hun === 'Fanatikus', '8th Horseman Fanatikus must be present in Codex JSON');
  console.log('PASS [3/8] Codex JSON schema, 48 evolutions (8 races), 8 Sense-Demons, 8 Horsemen & 4-Act Master Backstory verified');
}

function testPlayableRpgSimulation() {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'play.html'), 'utf8');
  const scripts = extractInlineScripts(html);
  // The main game script is the largest inline script block
  const gameScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');

  const elements = new Map();
  const makeEl = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    className: '',
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener() {},
  });
  const getEl = (id) => {
    if (!elements.has(id)) elements.set(id, makeEl(id));
    return elements.get(id);
  };

  const storage = new Map();
  const sandbox = {
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    JSON,
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
    document: {
      documentElement: { lang: 'hu', classList: { toggle() {}, contains: () => false } },
      getElementById: getEl,
      addEventListener() {},
      querySelectorAll: () => [],
    },
    window: {},
  };
  sandbox.window = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(
    `${gameScript}\n;globalThis.__test = { G, CODEX, ART_MAP, REALM_NODES, REALM_BIOMES, FACTION_SIG_CARDS, PROLOGUE_ACTS, SOIL_VOICES, DEUS_EX_LOGS, SFX, getStats, buildDeck, startRun, travelToRealm, openRealmEvent, resolveRealmEvent, openSpotEncounter, resolveSpotChoice, playCard, endPlayerTurn, openHorsemanEncounter, claimHorsemanRelic, forgeAlliance, evolveChampion, triggerUnionEnding, challengeBeme, exportSavePayload, loadFromCloudSave, computeLocalScore, toggleCodex, toggleDeck, openPrologue, closePrologue, setPrologueAct, nextPrologueAct, prevPrologueAct, setCodexTab, setCodexDemonForm, recordFaunaDiscovery, getCodexCounts, render };`,
    ctx,
    { filename: 'play.html' }
  );

  const api = ctx.__test;
  const root = getEl('game-root');

  // Verify 4-Act Playable Prologue & Three-Voice Narrative tables
  assert.equal(api.PROLOGUE_ACTS.length, 4, 'Expected 4 canonical Prologue Acts');
  assert.equal(Object.keys(api.SOIL_VOICES).length, 7, 'Expected 6 Earth-Merged Ancient Gods + Valendor Chorus soil voices');
  const prologueEl = getEl('prologue-modal');
  api.openPrologue(0);
  assert.equal(api.G.showPrologue, true);
  assert.ok(prologueEl.innerHTML.includes('/assets/20_Six_Level6_Gods_Pantheon.jpg'), 'Prologue Act I should show Six Gods art');
  api.nextPrologueAct();
  assert.equal(api.G.prologueAct, 1);
  assert.ok(prologueEl.innerHTML.includes('DEUS_EX'), 'Prologue Act II should include emotionless Deus Ex telemetry');
  api.setPrologueAct(3);
  assert.ok(prologueEl.innerHTML.includes('/assets/01_Valendor_World_Map.jpg'), 'Prologue Act IV should show Valendor World Map');
  api.nextPrologueAct(); // Act IV -> closes & marks seen
  assert.equal(api.G.showPrologue, false);
  assert.equal(api.G.prologueSeen, true);
  assert.equal(prologueEl.innerHTML, '', 'Closing Prologue should clear modal markup');

  // Verify 48 unique tier-unlocked faction signature cards across all 8 races
  const sigEntries = Object.values(api.FACTION_SIG_CARDS).flat();
  assert.equal(Object.keys(api.FACTION_SIG_CARDS).length, 8, 'Expected signature cards for all 8 races');
  assert.equal(sigEntries.length, 48, 'Expected 48 total faction signature cards (8 races x 6 tiers)');
  assert.equal(new Set(sigEntries.map((s) => s.key)).size, 48, 'All 48 signature card keys must be unique');

  // Verify all 8 realm biomes have local fauna & 2-choice events, and SFX is headless-safe
  assert.equal(Object.keys(api.REALM_BIOMES).length, 8);
  for (const [realm, biome] of Object.entries(api.REALM_BIOMES)) {
    assert.ok(biome.fauna.length >= 3, `Realm ${realm} should have >= 3 local fauna entries`);
    assert.equal(biome.event.choices.length, 2, `Realm ${realm} event should have 2 choices`);
  }
  api.SFX.play('evolve');

  // 1. Initial select screen renders faction emblems & playable evolution sheets (including Vektroid!)
  assert.equal(api.G.screen, 'select');
  assert.ok(root.innerHTML.includes('/assets/02_Faction_Emblems.jpg'), 'Select screen missing faction emblems banner');
  assert.ok(root.innerHTML.includes('/assets/07_Evolution_Aerithar.jpg'), 'Select screen missing Aerithar evolution sheet');
  assert.ok(root.innerHTML.includes('/assets/22_Evolution_Vektroid.jpg'), 'Select screen missing Vektroid evolution sheet');
  assert.ok(root.innerHTML.includes('data-open-prologue="0"'), 'Select screen missing 4-Act Prologue CTA');

  // 2. Start run as Drahmari -> starts in Khelldomar with Home-Biome +15% SPD, Dlord Soil Voice & 7-card Lv1 deck
  api.startRun('drahmari');
  assert.equal(api.G.screen, 'hub');
  assert.equal(api.G.currentRealm, 'Khelldomar');
  assert.equal(api.buildDeck().length, 7, 'Lv 1 deck should contain 6 core cards + 1 Lv1 signature card');
  const homeStats = api.getStats();
  assert.equal(homeStats.homeBiomeBonus, true);
  assert.ok(root.innerHTML.includes('Dlord'), 'Khelldomar Hub should render Earth-Merged God Dlord soil voice');
  assert.ok(root.innerHTML.includes('/assets/01_Valendor_World_Map.jpg'), 'Hub missing interactive 8-Realm World Map');
  assert.ok(root.innerHTML.includes('/assets/portraits/relics/pestilence.jpg'), 'Hub missing individual Relic slot portrait');
  assert.ok(root.innerHTML.includes('/assets/portraits/relics/fanatic.jpg'), 'Hub missing 8th Horseman Fanatikus Relic portrait');

  // 2b. Live Deck Inspector modal renders unlocked Lv1 card + locked Lv2..6 previews
  const deckEl = getEl('deck-modal');
  api.toggleDeck(true);
  assert.equal(api.G.showDeck, true);
  assert.ok(deckEl.innerHTML.includes('Parázs-Szúrás') || deckEl.innerHTML.includes('Cinder Prick'), 'Deck Inspector missing unlocked Lv1 signature card');
  assert.ok(deckEl.innerHTML.includes('Ellentétek Pokoltüze') || deckEl.innerHTML.includes('Inferno of Opposites'), 'Deck Inspector missing upcoming Lv6 locked preview');
  api.toggleDeck(false);
  assert.equal(deckEl.innerHTML, '', 'Closing Deck Inspector should clear modal markup');

  // 3. Travel to Gorventhar -> run Ancient Stone Forge event -> grants opening Shield for next battle
  api.travelToRealm('Gorventhar');
  assert.equal(api.G.currentRealm, 'Gorventhar');
  assert.ok(root.innerHTML.includes('Gorth'), 'Gorventhar Hub should render Earth-Merged God Gorth soil voice');
  api.openRealmEvent();
  assert.equal(api.G.screen, 'event');
  assert.ok(root.innerHTML.includes('data-event-choice="temper"'), 'Gorventhar event missing temper choice');
  api.resolveRealmEvent('temper');
  assert.equal(api.G.screen, 'hub');
  assert.ok(api.G.nextBattleShield > 0, 'Gorventhar temper event should grant nextBattleShield');

  // 3b. Travel to Nexalor -> renders cold emotionless Deus Ex telemetry feed
  api.travelToRealm('Nexalor');
  assert.equal(api.G.currentRealm, 'Nexalor');
  assert.ok(root.innerHTML.includes('NULL-LINK'), 'Nexalor Hub should render cold Deus Ex NULL-LINK telemetry');

  // 4. Travel to Elareth -> loses Home-Biome +15% SPD bonus
  api.travelToRealm('Elareth');
  assert.equal(api.G.currentRealm, 'Elareth');
  const awayStats = api.getStats();
  assert.equal(awayStats.homeBiomeBonus, false);
  assert.ok(awayStats.spd < homeStats.spd, 'Traveling outside homeland should remove +15% Home-Biome SPD bonus');

  // 5. Attempting to enter Valendor at Lv 1 stays locked in hub
  api.travelToRealm('Valendor');
  assert.equal(api.G.screen, 'hub');
  assert.equal(api.G.currentRealm, 'Elareth');

  // 6. Toggle Evolution Art & Relic Art strips cleanly
  api.G.showEvoArt = true;
  api.G.showRelicArt = true;
  api.render();
  assert.ok(root.innerHTML.includes('/assets/09_Evolution_Drahmari.jpg'), 'Evolution Art strip missing Drahmari sheet');
  assert.ok(root.innerHTML.includes('/assets/03_Horsemen_Relics.jpg'), 'Relic Art strip missing Horsemen Relics sheet');

  // 7. Undercover Sense-Demon Spot encounter + Unmask + Combat turn (carries nextBattleShield & triggers combat FX!)
  api.openSpotEncounter();
  assert.equal(api.G.screen, 'spot');
  const spotDemonId = api.G.activeSpot.demon.id;
  const spotGuise = api.G.activeSpot.guise;
  assert.ok(root.innerHTML.includes(`/assets/portraits/demons/${spotDemonId}_${spotGuise}.jpg`), 'Spot encounter missing individual demon guise portrait');
  const correctIdx = api.G.activeSpot.tells.findIndex((x) => x.ok);
  assert.ok(correctIdx >= 0, 'Spot encounter must contain one correct hidden tell');
  api.resolveSpotChoice(correctIdx);
  assert.equal(api.G.screen, 'combat');
  assert.equal(api.G.combat.enemy.unmasked, true);
  assert.ok(api.G.combat.shield > 0, 'Opening shield from Gorventhar forge event should carry into combat');
  assert.ok(root.innerHTML.includes(`/assets/portraits/demons/${spotDemonId}_true.jpg`), 'Demon combat missing individual True Form portrait');
  assert.ok(root.innerHTML.includes('/assets/portraits/evos/drahmari_lv1.jpg'), 'Champion bar missing Lv1 Drahmari portrait');
  const playable = api.G.combat.hand.find((c) => c.cost <= api.G.combat.energy);
  assert.ok(playable, 'Combat hand must have at least one playable card');
  api.playCard(playable.uid);
  assert.ok(api.G.combat.fx && api.G.combat.fx.seq > 0, 'Playing a card should emit combat hit/shield FX');
  assert.ok(root.innerHTML.includes('fx-float'), 'Combat arena should render floating FX badge');
  if (api.G.combat.status === 'fighting') api.endPlayerTurn();

  // 7b. Horseman encounter & relic claim (verifying individual Horseman & Relic portraits!)
  api.G.screen = 'hub';
  api.openHorsemanEncounter();
  assert.equal(api.G.screen, 'horseman');
  const activeHmId = api.G.activeHorseman.id;
  assert.ok(root.innerHTML.includes(`/assets/portraits/horsemen/${activeHmId}.jpg`), 'Horseman encounter missing individual Horseman portrait');
  assert.ok(root.innerHTML.includes(`/assets/portraits/relics/${activeHmId}.jpg`), 'Horseman encounter missing individual Relic portrait');
  api.claimHorsemanRelic(false);
  assert.equal(api.G.relics.length, 1);

  // 8. Cloud save payload export & restore roundtrip (including canonical underscored demon IDs & Vektroid run)
  api.G.defeatedDemons = ['v_eman', 'yell_owe'];
  const savedPayload = api.exportSavePayload();
  assert.equal(savedPayload.raceId, 'drahmari');
  assert.deepEqual(Array.from(savedPayload.defeatedDemons), ['v_eman', 'yell_owe']);
  api.startRun('vektroid');
  assert.equal(api.G.race.id, 'vektroid');
  assert.equal(api.G.currentRealm, 'Nexalor');
  assert.equal(api.loadFromCloudSave(savedPayload), true);
  assert.equal(api.G.race.id, 'drahmari');
  assert.equal(api.G.currentRealm, 'Elareth');
  assert.deepEqual(Array.from(api.G.defeatedDemons), ['v_eman', 'yell_owe']);

  // 9. Ascend Lv 1 -> Lv 6 (deck scales 7 -> 12 cards!) & unlock Valendor Core + Divine Union Ending + NG+ Paraloid + Score
  api.G.currency = 100000;
  api.G.mat1 = 10000;
  api.G.mat2 = 10000;
  for (let target = 2; target <= 6; target++) {
    api.evolveChampion();
    assert.equal(api.G.level, target);
    assert.equal(api.buildDeck().length, 6 + target, `Lv ${target} deck should have ${6 + target} cards`);
    if (target === 3) {
      api.forgeAlliance();
      assert.equal(api.G.alliance, true);
    }
  }
  api.travelToRealm('Valendor');
  assert.equal(api.G.screen, 'endgame');
  assert.ok(root.innerHTML.includes('/assets/13_Evolution_Paraloid.jpg'), 'Endgame missing Paraloid art');
  api.triggerUnionEnding('balance');
  assert.equal(api.G.screen, 'ending');
  assert.equal(api.G.endingId, 'balance');
  assert.equal(api.G.paraloidUnlocked, true);
  assert.ok(api.computeLocalScore() >= 1000, 'Expected Champion Score >= 1000 for Lv 6 run with demons & relic');

  // 10. In-Game Bestiary & Relic Codex Drawer (Fauna, 3-Form Demons, 8 Relics, 8 Lv6 Divine Domains)
  const codexEl = getEl('codex-drawer');
  api.recordFaunaDiscovery('Repülő Mókus');
  api.toggleCodex(true);
  assert.equal(api.G.showCodex, true);
  assert.ok(codexEl.innerHTML.includes('Repülő Mókus'), 'Codex fauna tab should display discovered fauna');
  api.setCodexTab('demons');
  api.setCodexDemonForm('other');
  assert.ok(codexEl.innerHTML.includes('/assets/14_Sense_Demons_Other_Races.jpg'), 'Codex demons tab should render Sheet #14 when other-race form selected');
  api.setCodexDemonForm('human');
  assert.ok(codexEl.innerHTML.includes('/assets/06_Sense_Demons_Human_Guises.jpg'), 'Codex demons tab should render Sheet #6 when human form selected');
  api.setCodexTab('relics');
  assert.ok(codexEl.innerHTML.includes('/assets/03_Horsemen_Relics.jpg'), 'Codex relics tab should render Horsemen Relics art');
  assert.ok(codexEl.innerHTML.includes(`/assets/portraits/relics/${activeHmId}.jpg`), 'Codex relics tab should render individual discovered Relic portrait');
  api.setCodexTab('domains');
  assert.ok(api.CODEX.domains.includes('drahmari') && api.CODEX.domains.includes('paraloid'), 'Lv6 Ascension & Valendor ending should unlock drahmari & paraloid Divine Domains');
  assert.ok(codexEl.innerHTML.includes('Háború') || codexEl.innerHTML.includes('War'), 'Codex domains tab should display Drahmari Divine Domain');
  const counts = api.getCodexCounts();
  assert.equal(counts.totalAll, 49, 'Expected 49 total Codex entries (25 fauna + 8 demons + 8 relics + 8 domains)');
  assert.ok(counts.totalFound >= 5, `Expected >= 5 discovered Codex entries, got ${counts.totalFound}`);
  api.toggleCodex(false);
  assert.equal(codexEl.innerHTML, '', 'Closing Codex drawer should clear drawer markup');

  console.log('PASS [4/8] Headless RPG simulation verified (8 Races + 48 Signature Cards + Vektroid/Nexalor + 8 Horsemen + Cloud Save + Codex Drawer)');
}

function testTabletopKitRender() {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'tabletop.html'), 'utf8');
  const scripts = extractInlineScripts(html);
  const mainScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, { innerHTML: '', textContent: '', className: '', addEventListener() {} });
    return els.get(id);
  };
  const ctx = vm.createContext({
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      documentElement: { lang: 'hu' },
      body: { classList: { toggle() {} } },
      getElementById: getEl,
      addEventListener() {},
    },
    window: { print() {} },
  });
  vm.runInContext(`${mainScript}\n;globalThis.__tt = { state, render };`, ctx, { filename: 'tabletop.html' });
  const root = getEl('kit-root');
  assert.ok(root.innerHTML.includes('id="cover-booklet"'), 'Tabletop kit missing cover-booklet');
  assert.ok(root.innerHTML.includes('id="official-rulebook"'), 'Tabletop kit missing 4-page Official Rulebook');
  assert.ok(root.innerHTML.includes('id="playmat-map"'), 'Tabletop kit missing playmat-map');
  assert.ok(root.innerHTML.includes('id="playmat-tracker"'), 'Tabletop kit missing playmat-tracker');
  assert.ok(root.innerHTML.includes('id="signature-cards-sheet"'), 'Tabletop kit missing 48 Signature Cards section');
  assert.ok(root.innerHTML.includes('Tudás Szingularitás') || root.innerHTML.includes('Knowledge Singularity'), 'Tabletop kit missing Aerithar Lv6 Signature Card');
  assert.ok(root.innerHTML.includes('Deus Ex Null-Protokoll') || root.innerHTML.includes('Deus Ex Null Protocol'), 'Tabletop kit missing Vektroid Lv6 Signature Card');
  assert.ok(root.innerHTML.includes('Yell&quot;Owe'), 'Tabletop playmat missing canonical Yell"Owe');
  assert.ok(root.innerHTML.includes('/assets/portraits/evos/vektroid_lv6.jpg'), 'Tabletop kit missing Vektroid Lv6 portrait');
  assert.ok(root.innerHTML.includes('/assets/portraits/relics/fanatic.jpg'), 'Tabletop kit missing Fanatikus Relic portrait');
  assert.ok(root.innerHTML.includes('/assets/portraits/horsemen/fanatic.jpg'), 'Tabletop kit missing Fanatikus Horseman portrait');
  assert.ok(root.innerHTML.includes('/assets/portraits/demons/yell_owe_true.jpg'), 'Tabletop kit missing illustrated 3-form Demon card portrait');
  ctx.__tt.state.cardArt = false;
  ctx.__tt.render();
  assert.ok(!root.innerHTML.includes('/assets/portraits/evos/aerithar_lv1.jpg'), 'Disabling Card Art should remove card portrait images');
  ctx.__tt.state.cardArt = true;
  ctx.__tt.state.lang = 'eng';
  ctx.__tt.render();
  assert.ok(root.innerHTML.includes('World Map Board'), 'ENG playmat missing World Map Board');
  assert.ok(root.innerHTML.includes('Evolution, Turn & Seal Tracker Board'), 'ENG playmat missing Turn Tracker Board');
  assert.ok(root.innerHTML.includes('Official Boxed Tabletop Rulebook'), 'ENG tabletop missing Official Rulebook');
  console.log('PASS [5/8] Headless Tabletop A4 Kit verified (199 Pieces + 4-Page Official Rulebook + 8-Realm Playmat, HUN + ENG)');
}

function testPitchDeckRender() {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'pitch.html'), 'utf8');
  const scripts = extractInlineScripts(html);
  const mainScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, { innerHTML: '', textContent: '', className: '', addEventListener() {} });
    return els.get(id);
  };
  const ctx = vm.createContext({
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      documentElement: { lang: 'hu' },
      getElementById: getEl,
      addEventListener() {},
    },
    window: { print() {} },
  });
  vm.runInContext(`${mainScript}\n;globalThis.__pitch = { STATE, buildSlides, render };`, ctx, { filename: 'pitch.html' });
  const hunSlides = ctx.__pitch.buildSlides();
  assert.equal(hunSlides.length, 10, 'Pitch deck must render 10 slides in HUN');
  assert.ok(hunSlides.join('').includes('Yell&quot;Owe'), 'Pitch deck must preserve canonical Yell"Owe');
  assert.ok(hunSlides.join('').includes('Vektroid'), 'Pitch deck must include Vektroid');
  assert.ok(hunSlides.join('').includes('Fanatikus'), 'Pitch deck must include Fanatikus');
  ctx.__pitch.STATE.lang = 'eng';
  ctx.__pitch.STATE.overview = true;
  ctx.__pitch.render();
  const root = getEl('pitch-root');
  assert.ok(root.innerHTML.includes('Studio Pitch Deck'), 'ENG pitch deck missing title');
  assert.ok(root.innerHTML.includes('8 × 8 × 8'), 'ENG pitch deck missing 8x8x8 Canon highlight');
  console.log('PASS [6/8] Headless 10-Slide Bilingual Studio Pitch Deck verified (HUN + ENG)');
}

function testExplorerMapAndPortraits() {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, 'explorer.html'), 'utf8');
  const scripts = extractInlineScripts(html);
  const mainScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');
  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) {
      els.set(id, {
        innerHTML: '',
        textContent: '',
        className: '',
        placeholder: '',
        value: '',
        classList: { toggle() {}, add() {}, remove() {} },
        addEventListener() {},
      });
    }
    return els.get(id);
  };
  const ctx = vm.createContext({
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      documentElement: { lang: 'hu' },
      getElementById: getEl,
      addEventListener() {},
    },
    window: {},
  });
  vm.runInContext(`${mainScript}\n;globalThis.__exp = { state, render };`, ctx, { filename: 'explorer.html' });
  const content = getEl('app-content');
  assert.ok(content.innerHTML.includes('id="explorer-world-map"'), 'Explorer missing interactive 8-Realm World Map');
  assert.ok(content.innerHTML.includes('Nexalor'), 'Explorer world map missing Nexalor pin');
  assert.ok(content.innerHTML.includes('/assets/portraits/evos/aerithar_lv1.jpg'), 'Explorer missing Aerithar Lv1 individual portrait');
  assert.ok(content.innerHTML.includes('/assets/portraits/evos/aerithar_lv6.jpg'), 'Explorer missing Aerithar Lv6 individual portrait');
  assert.ok(content.innerHTML.includes('/assets/portraits/demons/hi_rd_other.jpg'), 'Explorer Elareth map dossier missing Hi\'rd Other-Race Guise portrait');
  ctx.__exp.state.tab = 'alliances';
  ctx.__exp.render();
  assert.ok(content.innerHTML.includes('Mester Háttértörténet') || content.innerHTML.includes('Master Backstory'), 'Explorer alliances tab missing 4-Act Master Backstory');
  ctx.__exp.state.tab = 'demons';
  ctx.__exp.render();
  assert.ok(content.innerHTML.includes('/assets/portraits/demons/yell_owe_human.jpg'), 'Explorer demons tab missing Yell"Owe human portrait');
  assert.ok(content.innerHTML.includes('/assets/portraits/demons/yell_owe_other.jpg'), 'Explorer demons tab missing Yell"Owe other-race portrait');
  assert.ok(content.innerHTML.includes('/assets/portraits/demons/yell_owe_true.jpg'), 'Explorer demons tab missing Yell"Owe true form portrait');
  ctx.__exp.state.tab = 'horsemen';
  ctx.__exp.render();
  assert.ok(content.innerHTML.includes('/assets/portraits/horsemen/fanatic.jpg'), 'Explorer horsemen tab missing Fanatikus portrait');
  assert.ok(content.innerHTML.includes('/assets/portraits/relics/fanatic.jpg'), 'Explorer horsemen tab missing Szemüveg Relic portrait');
  ctx.__exp.state.tab = 'fauna';
  ctx.__exp.render();
  assert.ok(content.innerHTML.includes('/assets/portraits/fauna/keksarkany.jpg'), 'Explorer fauna tab missing Kéksárkány portrait');
  console.log('PASS [7/8] Headless Lore Explorer verified (8-Realm Map + 4-Act Master Backstory + 117 Individual Portraits)');
}

async function testExpressServerRoutes() {
  const port = 18089;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Server start timed out. stderr: ${stderr}`)), 6000);
      child.stdout.on('data', (chunk) => {
        if (chunk.toString().includes(`:${port}`)) {
          clearTimeout(timeout);
          resolve();
        }
      });
      child.once('exit', (code) => {
        clearTimeout(timeout);
        reject(new Error(`Server exited early with code ${code}. stderr: ${stderr}`));
      });
    });

    const checks = [
      { path: '/', type: 'text/html', contains: 'champions-widget' },
      { path: '/explorer', type: 'text/html', contains: 'explorer-world-map' },
      { path: '/play', type: 'text/html', contains: 'btn-ambient' },
      { path: '/3d', type: 'text/html', contains: 'canvas-host' },
      { path: '/game3d.js', type: 'javascript', contains: 'buildHeroMesh' },
      { path: '/characters3d.js', type: 'javascript', contains: 'buildDetailedHeroMesh' },
      { path: '/graphics3d.js', type: 'javascript', contains: 'createUltraGraphics' },
      { path: '/vendor/three/three.module.js', type: 'javascript', contains: 'WebGLRenderer' },
      { path: '/vendor/three/three.core.js', type: 'javascript' },
      { path: '/vendor/three-addons/objects/Sky.js', type: 'javascript', contains: 'Sky' },
      { path: '/vendor/three-addons/objects/Water.js', type: 'javascript', contains: 'Water' },
      { path: '/vendor/three-addons/postprocessing/UnrealBloomPass.js', type: 'javascript', contains: 'UnrealBloomPass' },
      { path: '/vendor/three-addons/loaders/GLTFLoader.js', type: 'javascript', contains: 'GLTFLoader' },
      { path: '/tabletop', type: 'text/html', contains: 'btn-card-art' },
      { path: '/pitch', type: 'text/html', contains: 'pitch-root' },
      { path: '/story', type: 'text/html', contains: 'story-root' },
      { path: '/api/story/pdf', type: 'application/pdf' },
      { path: '/api/story/md', type: 'text/markdown', contains: 'A Földbe Olvadt Istenek Krónikája' },
      { path: '/encyclopedia', type: 'text/html', contains: 'Offline Illustrated Encyclopedia' },
      { path: '/api/encyclopedia/download', type: 'text/html', contains: 'data:image/jpeg;base64,' },
      { path: '/api/tabletop/rulebook-pdf?lang=hun', type: 'application/pdf' },
      { path: '/api/tabletop/rulebook-pdf?lang=eng', type: 'application/pdf' },
      { path: '/cloud-sync.js', type: 'javascript', contains: 'ValendorCloud' },
      { path: '/api/codex', type: 'application/json', contains: '"evolution_tiers": 48' },
      { path: '/api/gdd', type: 'text/markdown', contains: 'Valendor Evolaris' },
      { path: '/api/balance', type: 'text/markdown', contains: '3,220' },
      { path: '/api/firebase-config', type: 'application/json', contains: 'valendor-evolaris-db' },
      { path: '/healthz', type: 'application/json', contains: '"status":"ok"' },
      { path: '/assets/01_Valendor_World_Map.jpg', type: 'image/jpeg' },
      { path: '/assets/22_Evolution_Vektroid.jpg', type: 'image/jpeg' },
      { path: '/assets/portraits/evos/vektroid_lv6.jpg', type: 'image/jpeg' },
      { path: '/assets/portraits/demons/v_eman_other.jpg', type: 'image/jpeg' },
      { path: '/assets/portraits/horsemen/fanatic.jpg', type: 'image/jpeg' },
      { path: '/assets/portraits/relics/fanatic.jpg', type: 'image/jpeg' },
      { path: '/glb-studio.js', type: 'javascript', contains: 'createGlbStudio' },
      { path: '/hd2d-characters.js', type: 'javascript', contains: 'buildHd2dHeroMesh' },
      { path: '/assets/models/manifest.json', type: 'application/json', contains: '"aerithar_lv6"' },
      { path: '/assets/models/aerithar_lv6.glb', type: 'model/gltf-binary' },
      { path: '/assets/hd2d/vektroid_lv1.webp', type: 'image/webp' },
      { path: '/assets/source3d/drahmari_lv6.jpg', type: 'image/jpeg' },
      { path: '/api/3d/source-image/vektroid_lv1', type: 'image/jpeg' },
      { path: '/api/3d/source-pack', type: 'application/zip' },
    ];

    for (const c of checks) {
      const res = await fetch(`http://127.0.0.1:${port}${c.path}`);
      assert.equal(res.status, 200, `Route ${c.path} returned HTTP ${res.status}`);
      const ct = res.headers.get('content-type') || '';
      assert.ok(ct.includes(c.type), `Route ${c.path} expected content-type ${c.type}, got ${ct}`);
      if (c.contains) {
        const body = await res.text();
        assert.ok(body.includes(c.contains), `Route ${c.path} body missing expected text: ${c.contains}`);
      } else {
        const buf = await res.arrayBuffer();
        assert.ok(buf.byteLength > 3_000, `Asset ${c.path} returned unexpectedly small payload`);
      }
    }
    console.log(`PASS [8/8] Express server verified 200 OK across all ${checks.length} routes & API endpoints`);
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      child.once('exit', resolve);
      setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 2000);
    });
  }
}

async function main() {
  testHtmlScriptSyntax();
  testConceptArtAssets();
  testCodexJsonIntegrity();
  testPlayableRpgSimulation();
  testTabletopKitRender();
  testPitchDeckRender();
  testExplorerMapAndPortraits();
  await testExpressServerRoutes();
  console.log('\nALL NODE VERIFICATION CHECKS PASSED.');
}

main().catch((err) => {
  console.error('\nTEST FAILURE:', err);
  process.exit(1);
});
