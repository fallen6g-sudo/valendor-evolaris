# Valendor Evolaris — Monte Carlo Combat Balance Report

**Methodology:** Deterministic-seeded headless simulation (`scripts/simulate_balance.mjs`) executing **3,220 battles** directly against the live card-combat engine in `public/play.html` across all 7 playable races (including NG+ Paraloid), tiers Lv 1–6 (`1–3–5–7–9–10`), all 8 Sense-Demons (both Unmasked and Ambushed), all 7 Wandering Horsemen, and the Secret Final Boss **Beme**.

## 1. Key Outliers Identified & Tuned

1. **Tank-Penalty Enemy Scaling (Fixed):**
   - *Before:* Enemy HP and DEF scaled off the active hero's own `maxHp` and `def`, forcing tanky **Gorhûn** (`140 HP / 23 DEF`) to fight enemies with `+47%` more HP and `+130%` more DEF than glass cannons (`7.2–8.8` turns vs `2.6–2.9` turns).
   - *Fix:* Introduced `getTierEnemyBaseline(kind)` scaling all encounters off Valendor's canonical `1–3–5–7–9–10` tier benchmark (`avgHp 115`, `avgDef 13`, `avgAtk 32 × defComp`).
2. **High-Tier DEF Saturation & Zero Unmasking Stakes (Fixed):**
   - *Before:* Because `100 / (100 + DEF)` dampens damage asymptotically while stats multiply by `×10`, every race scored `100%` win rates with `+0%` Unmask Delta even against Ambushed Sense-Demons and Lv 6 **Beme**.
   - *Fix:* Added smooth armor-growth compensation (`defComp = 1 + (mult - 1) × 0.14`) and meaningful Ambush opening pressure (`24%` Max HP ambush strike + enemy opening Shield), creating positive Unmask Deltas across all 8/8 Sense-Demons.
3. **Class Kit Outliers — Gorhûn & Drahmari (Fixed):**
   - **Gorhûn:** Added Earth/Matter `DEF + MAG` synergy (`Tectonic Earth Surge`) to `magic1` so Earth tanks never draw a dead elemental card.
   - **Drahmari:** Added direct flame strike (`0.75 × ATK`), vitality siphon (`16%` Max HP), and `Chaos` crit Burn ignition to `Steal`, while preserving its blazing `1.8–2.9` turn glass-cannon pace.
4. **Expanded 42-Card Faction Signature Pool Re-Calibration (Fixed):**
   - Added **42 unique tier-unlocked signature cards** (`6` per race × `7` races, growing decks from `7` cards at Lv 1 to `12` cards at Lv 6).
   - Re-calibrated `getTierEnemyBaseline(kind)` (`defComp` `0.14` → `0.165`, modest boss HP/ATK scaling) so the expanded signature kits feel powerful without flattening boss tension or Unmasking stakes.

## 2. Verified Post-Tuning Telemetry (3,220 Battles · 42 Signature Cards Active)

| Race | Wild Fauna | Demon (Unmasked) | Demon (Ambushed) | Horseman | Beme (Lv 6) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Aerithar** | 100% (2.6t) | 87% (3.9t) | 75% (3.9t) | 62% (5.2t) | 75% (4.3t) |
| **Gorhûn** | 100% (3.2t) | 100% (5.1t) | 100% (5.8t) | 100% (7.4t) | 100% (7.4t) |
| **Drahmari** | 100% (1.8t) | 98% (2.4t) | 88% (2.6t) | 83% (2.9t) | 52% (2.8t) |
| **Xerián** | 100% (2.8t) | 100% (4.0t) | 93% (4.2t) | 98% (5.0t) | 98% (4.4t) |
| **Stelmar** | 100% (3.4t) | 100% (5.3t) | 92% (5.8t) | 98% (7.8t) | 100% (6.3t) |
| **Heliark** | 100% (2.3t) | 98% (3.8t) | 92% (4.2t) | 85% (5.0t) | 85% (4.6t) |
| **Paraloid (NG+)** | 100% (2.1t) | 100% (3.1t) | 95% (3.5t) | 100% (4.8t) | 100% (3.9t) |

## 3. Sense-Demon "Spot the Tell!" Unmask Impact (Lv 4 All-Race Average)

| Sense-Demon | Latin Sin | Unmasked Win % | Ambushed Win % | Unmask Bonus |
| :--- | :--- | :---: | :---: | :---: |
| **V'eman** | Superbia | 90% | 87% | **+3%** |
| **Hi'rd** | Avaritia | 97% | 79% | **+18%** |
| **Ari's** | Luxuria | 93% | 83% | **+10%** |
| **Yell"Owe** | Invidia | 97% | 83% | **+14%** |
| **Const'aid** | Gula | 97% | 83% | **+14%** |
| **Soolee'th** | Acedia | 94% | 86% | **+8%** |
| **Horelaa'th** | Ira | 93% | 91% | **+2%** |
| **V'Ale'Ekor** | Vanitas | 99% | 87% | **+12%** |

Run `node scripts/simulate_balance.mjs` anytime to reproduce these results after future card or relic updates.
