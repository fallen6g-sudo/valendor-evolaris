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
   - **Drahmari:** Added direct flame strike (`0.75 × ATK`), vitality siphon (`16%` Max HP), and `Chaos` crit Burn ignition to `Steal`, raising Drahmari from `13%` vs Beme / `17%` vs Horsemen to `72%` / `83%` while preserving its blazing `1.7–3.1` turn glass-cannon pace.

## 2. Verified Post-Tuning Telemetry (3,220 Battles)

| Race | Wild Fauna | Demon (Unmasked) | Demon (Ambushed) | Horseman | Beme (Lv 6) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Aerithar** | 100% (2.9t) | 97% (4.3t) | 82% (4.7t) | 55% (6.2t) | 72% (4.7t) |
| **Gorhûn** | 100% (3.3t) | 100% (5.5t) | 98% (6.0t) | 100% (7.7t) | 98% (7.5t) |
| **Drahmari** | 100% (1.7t) | 97% (2.5t) | 87% (2.8t) | 83% (3.1t) | 72% (3.1t) |
| **Xerián** | 100% (3.2t) | 100% (4.4t) | 98% (4.6t) | 100% (5.9t) | 98% (5.0t) |
| **Stelmar** | 100% (3.4t) | 100% (5.2t) | 100% (5.5t) | 97% (7.6t) | 100% (6.0t) |
| **Heliark** | 100% (2.8t) | 100% (4.2t) | 83% (4.3t) | 87% (5.8t) | 85% (4.9t) |
| **Paraloid (NG+)** | 100% (2.4t) | 100% (3.4t) | 98% (4.0t) | 95% (5.5t) | 100% (4.2t) |

## 3. Sense-Demon "Spot the Tell!" Unmask Impact (Lv 4 All-Race Average)

| Sense-Demon | Latin Sin | Unmasked Win % | Ambushed Win % | Unmask Bonus |
| :--- | :--- | :---: | :---: | :---: |
| **V'eman** | Superbia | 94% | 86% | **+8%** |
| **Hi'rd** | Avaritia | 89% | 84% | **+5%** |
| **Ari's** | Luxuria | 90% | 76% | **+14%** |
| **Yell"Owe** | Invidia | 91% | 74% | **+17%** |
| **Const'aid** | Gula | 93% | 86% | **+7%** |
| **Soolee'th** | Acedia | 91% | 86% | **+5%** |
| **Horelaa'th** | Ira | 91% | 74% | **+17%** |
| **V'Ale'Ekor** | Vanitas | 91% | 83% | **+8%** |

Run `node scripts/simulate_balance.mjs` anytime to reproduce these results after future card or relic updates.
