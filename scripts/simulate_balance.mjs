#!/usr/bin/env node
/**
 * Valendor Evolaris — Monte Carlo Combat Balance Simulator
 *
 * Runs deterministic-seeded headless battles directly against the real combat
 * engine in public/play.html across all 7 races (including NG+ Paraloid),
 * evolution tiers (Lv 1..6), wild fauna, unmasked & ambushed Sense-Demons,
 * Wandering Horsemen, and the Secret Final Boss (Beme).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const PLAY_HTML = path.join(ROOT, 'public', 'play.html');

function createPlayEngine() {
  const html = fs.readFileSync(PLAY_HTML, 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim());
  const gameScript = scripts.reduce((a, b) => (b.length > a.length ? b : a), '');

  const els = new Map();
  const makeEl = (id) => ({
    id,
    innerHTML: '',
    textContent: '',
    className: '',
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener() {},
  });
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeEl(id));
    return els.get(id);
  };

  // Fast deterministic PRNG (Mulberry32) so reports are reproducible
  let seed = 20261224;
  const seededMath = Object.create(Math);
  seededMath.random = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const storage = new Map();
  const sandbox = {
    console,
    Math: seededMath,
    Number,
    String,
    Array,
    Object,
    JSON,
    Set,
    setTimeout,
    clearTimeout,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
    document: {
      documentElement: { lang: 'en', classList: { toggle() {}, contains: () => false } },
      getElementById: getEl,
      addEventListener() {},
      querySelectorAll: () => [],
    },
    window: {},
  };
  sandbox.window = sandbox;

  const ctx = vm.createContext(sandbox);
  vm.runInContext(
    `${gameScript}
    ;globalThis.__sim = {
      G, RACES, SENSE_DEMONS, HORSEMEN, REALM_BIOMES,
      getStats, getTierEnemyBaseline, startRun, startCombat, playCard, endPlayerTurn, challengeBeme,
      render: () => {}
    };
    render = () => {};`,
    ctx,
    { filename: 'play.html' }
  );
  return ctx.__sim;
}

/**
 * Smart baseline AI player policy:
 * - Always plays 0-cost cards first
 * - Uses race skill when available (unless dodge/summon already active)
 * - Plays highest damage/value affordable cards, avoiding Aroma Curse unless needed
 */
function playBattleToCompletion(sim, maxTurns = 40) {
  let guard = 0;
  while (sim.G.combat && sim.G.combat.status === 'fighting' && sim.G.combat.turn <= maxTurns && guard < 400) {
    guard++;
    const c = sim.G.combat;
    const playable = c.hand
      .map((card) => {
        let cost = card.cost;
        if (card.kind === 'heavy' && sim.G.relics.includes('war') && !c.heavyDiscountUsed) {
          cost = Math.max(0, cost - 1);
        }
        return { card, cost };
      })
      .filter((x) => x.cost <= c.energy);

    if (playable.length === 0) {
      sim.endPlayerTurn();
      continue;
    }

    // Score cards cleanly
    const isHeliark = sim.G.race.passive.id === 'order';
    const isBalanceCurse = c.enemy.demon && c.enemy.demon.curseType === 'balance' && c.sensoryImmuneTurns <= 0 && c.silenceCurseTurns <= 0;

    playable.sort((a, b) => {
      // Heliark prefers ascending Energy order (lowest cost > lastCardCost first)
      if (isHeliark) {
        const aAsc = a.cost > c.lastCardCost ? 1 : 0;
        const bAsc = b.cost > c.lastCardCost ? 1 : 0;
        if (aAsc !== bAsc) return bAsc - aAsc;
        if (aAsc && bAsc) return a.cost - b.cost;
      }
      // Avoid 2nd consecutive attack under Soolee'th balance curse
      if (isBalanceCurse && c.consecAttacks >= 1) {
        const aNonAtk = !(['atk', 'heavy', 'mag'].includes(a.card.kind) || (a.card.kind === 'sig' && a.card.power > 0)) ? 1 : 0;
        const bNonAtk = !(['atk', 'heavy', 'mag'].includes(b.card.kind) || (b.card.kind === 'sig' && b.card.power > 0)) ? 1 : 0;
        if (aNonAtk !== bNonAtk) return bNonAtk - aNonAtk;
      }
      const priority = (x) => {
        if (x.card.kind === 'aroma') return -10;
        if (x.cost === 0) return 100;
        if (x.card.kind === 'sig') {
          return 74 + (x.card.sigLv || 1) * 2 + (x.card.stun || x.card.shatter ? 4 : 0);
        }
        if (x.card.kind === 'skill') return 80;
        if (x.card.kind === 'heavy') return 70;
        if (x.card.kind === 'mag') return 68;
        if (x.card.kind === 'mount') return 62;
        return 50;
      };
      return priority(b) - priority(a);
    });

    sim.playCard(playable[0].card.uid);
  }
  const c = sim.G.combat;
  const st = sim.getStats();
  return {
    won: c && c.status === 'won',
    turns: c ? c.turn : maxTurns,
    hpPct: Math.round((sim.G.hp / Math.max(1, st.maxHp)) * 100),
  };
}

function runSuite(trialsPerMatchup = 60) {
  const sim = createPlayEngine();
  const races = Array.from(sim.RACES);
  const demons = Array.from(sim.SENSE_DEMONS);
  const horsemen = Array.from(sim.HORSEMEN);

  const raceSummary = [];

  for (const race of races) {
    const metrics = {
      race: race.name,
      id: race.id,
      fauna: { wins: 0, n: 0, turns: 0, hpPct: 0 },
      demonUnmasked: { wins: 0, n: 0, turns: 0, hpPct: 0 },
      demonAmbushed: { wins: 0, n: 0, turns: 0, hpPct: 0 },
      horseman: { wins: 0, n: 0, turns: 0, hpPct: 0 },
      beme: { wins: 0, n: 0, turns: 0, hpPct: 0 },
    };

    // 1. Wild Fauna across tiers 1..5
    for (let i = 0; i < trialsPerMatchup; i++) {
      sim.startRun(race.id);
      sim.G.level = (i % 5) + 1;
      if (sim.G.level >= 3) sim.G.alliance = true;
      const st = sim.getStats();
      sim.G.hp = st.maxHp;
      const fBase = sim.getTierEnemyBaseline('fauna');
      sim.startCombat({
        kind: 'fauna',
        name: 'Wild Fauna',
        subtitle: { hun: '', eng: '' },
        hp: fBase.hp,
        atk: fBase.atk,
        def: fBase.def,
        rewardMult: 1.05,
      });
      const r = playBattleToCompletion(sim);
      metrics.fauna.n++;
      if (r.won) metrics.fauna.wins++;
      metrics.fauna.turns += r.turns;
      metrics.fauna.hpPct += r.hpPct;
    }

    // 2. Sense-Demons (Unmasked vs Ambushed across tiers 2..5)
    for (const mode of ['unmasked', 'ambushed']) {
      const bucket = mode === 'unmasked' ? metrics.demonUnmasked : metrics.demonAmbushed;
      for (let i = 0; i < trialsPerMatchup; i++) {
        const demon = demons[i % demons.length];
        sim.startRun(race.id);
        sim.G.level = (i % 4) + 2; // Lv 2..5
        if (sim.G.level >= 3) sim.G.alliance = true;
        if (sim.G.level >= 4) sim.G.relics = ['pestilence', 'death']; // realistic midgame 2-set
        const st = sim.getStats();
        sim.G.hp = st.maxHp;
        const dBase = sim.getTierEnemyBaseline('demon');
        sim.startCombat({
          kind: 'demon',
          demon,
          name: demon.name,
          subtitle: { hun: '', eng: '' },
          hp: dBase.hp,
          atk: dBase.atk,
          def: dBase.def,
          rewardMult: 2.2,
          unmasked: mode === 'unmasked',
          ambushed: mode === 'ambushed',
          guiseUsed: i % 2 === 0 ? 'human' : 'other',
        });
        const r = playBattleToCompletion(sim);
        bucket.n++;
        if (r.won) bucket.wins++;
        bucket.turns += r.turns;
        bucket.hpPct += r.hpPct;
      }
    }

    // 3. Wandering Horsemen (Lv 3..5 with alliance)
    for (let i = 0; i < trialsPerMatchup; i++) {
      const h = horsemen[i % horsemen.length];
      sim.startRun(race.id);
      sim.G.level = (i % 3) + 3;
      sim.G.alliance = true;
      const st = sim.getStats();
      sim.G.hp = st.maxHp;
      const hBase = sim.getTierEnemyBaseline('horseman');
      sim.startCombat({
        kind: 'horseman',
        horseman: h,
        name: h.name.eng,
        subtitle: { hun: '', eng: '' },
        hp: hBase.hp,
        atk: hBase.atk,
        def: hBase.def,
        rewardMult: 2.6,
      });
      const r = playBattleToCompletion(sim);
      metrics.horseman.n++;
      if (r.won) metrics.horseman.wins++;
      metrics.horseman.turns += r.turns;
      metrics.horseman.hpPct += r.hpPct;
    }

    // 4. Secret Final Boss: Beme (Lv 6, Alliance + 2 Relics)
    for (let i = 0; i < trialsPerMatchup; i++) {
      sim.startRun(race.id);
      sim.G.level = 6;
      sim.G.alliance = true;
      sim.G.relics = ['pestilence', 'war'];
      const st = sim.getStats();
      sim.G.hp = st.maxHp;
      sim.challengeBeme();
      const r = playBattleToCompletion(sim);
      metrics.beme.n++;
      if (r.won) metrics.beme.wins++;
      metrics.beme.turns += r.turns;
      metrics.beme.hpPct += r.hpPct;
    }

    raceSummary.push(metrics);
  }

  // Also test per-demon win rate across all races (unmasked vs ambushed)
  const demonSummary = [];
  for (const demon of demons) {
    const dStat = { name: demon.name, latin: demon.latin, unmaskedWins: 0, ambushedWins: 0, n: 0 };
    for (const race of races) {
      for (let t = 0; t < 10; t++) {
        for (const mode of ['unmasked', 'ambushed']) {
          sim.startRun(race.id);
          sim.G.level = 4;
          sim.G.alliance = true;
          const st = sim.getStats();
          sim.G.hp = st.maxHp;
          const dBase = sim.getTierEnemyBaseline('demon');
          sim.startCombat({
            kind: 'demon',
            demon,
            name: demon.name,
            subtitle: { hun: '', eng: '' },
            hp: dBase.hp,
            atk: dBase.atk,
            def: dBase.def,
            rewardMult: 2.2,
            unmasked: mode === 'unmasked',
            ambushed: mode === 'ambushed',
            guiseUsed: 'human',
          });
          const r = playBattleToCompletion(sim);
          if (mode === 'unmasked') {
            dStat.n++;
            if (r.won) dStat.unmaskedWins++;
          } else {
            if (r.won) dStat.ambushedWins++;
          }
        }
      }
    }
    demonSummary.push(dStat);
  }

  const totalBattles =
    raceSummary.reduce((acc, m) => acc + m.fauna.n + m.demonUnmasked.n + m.demonAmbushed.n + m.horseman.n + m.beme.n, 0) +
    demonSummary.reduce((acc, d) => acc + d.n * 2, 0);

  const fmt = (b) => `${((b.wins / b.n) * 100).toFixed(0)}% (${(b.turns / b.n).toFixed(1)}t)`;
  console.log(`=== VALENDOR EVOLARIS MONTE CARLO BALANCE TELEMETRY (${totalBattles} battles) ===\n`);
  console.log('Race        | Fauna        | Demon(Unmsk) | Demon(Ambsh) | Horseman     | Beme (Lv6)');
  console.log('------------+--------------+--------------+--------------+--------------+-------------');
  for (const m of raceSummary) {
    console.log(
      `${m.race.padEnd(11)} | ${fmt(m.fauna).padEnd(12)} | ${fmt(m.demonUnmasked).padEnd(12)} | ${fmt(m.demonAmbushed).padEnd(12)} | ${fmt(m.horseman).padEnd(12)} | ${fmt(m.beme)}`
    );
  }

  console.log('\nSense-Demon | Sin       | Unmasked Win% | Ambushed Win% | Unmask Delta');
  console.log('------------+-----------+---------------+---------------+-------------');
  for (const d of demonSummary) {
    const u = Math.round((d.unmaskedWins / d.n) * 100);
    const a = Math.round((d.ambushedWins / d.n) * 100);
    console.log(`${d.name.padEnd(11)} | ${d.latin.padEnd(9)} | ${String(u + '%').padEnd(13)} | ${String(a + '%').padEnd(13)} | +${u - a}%`);
  }
}

runSuite(60);
