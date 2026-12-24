# Valendor Evolaris — Game Design Document & Lore Bible

> **Genre:** Hybrid Realm-Exploration & Card-Driven RPG *(Dual-designed for Solo/Indie Digital RPG & Physical Tabletop/Card Play)*  
> **Language Style:** English Design Specification with Canonical Hungarian (`HUN`) Terms & Lore  
> **Visual Bible:** Mature painterly cel-shaded indie-RPG — see [concept_art_gallery.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/19f60688-0ae4-438d-baa7-a7e01c79f517/concept_art_gallery.md)  
> **Canonical Data Sources:** [Valendor_Evolaris_Cleaned.xlsx](file:///home/antigravity/Valendor_Evolaris_Cleaned.xlsx) · [valendor_evolaris.json](file:///home/antigravity/exports/valendor_evolaris.json)

---

## 1. High Concept & Design Pillars

**Valendor Evolaris** is a mythic evolution RPG set across six elemental realms orbiting a translucent, starlit nexus called **Valendor**. You begin as a humble Level 1 mortal—a cunning `Domp` (Imp), a nimble `Tear` (Gnome), a drifting `Stel` (Ghost)—and journey across biomes, forge alliances, harvest rare materials, and ascend through **six dramatic physical evolutions** (`Lv 1 → Lv 6`) following the **1–3–5–7–9–10** power curve.

Along the road to godhood, you face two cosmic threats: the **Eight Sense-Demons** (`A 8 Érzék-Démon`), whose encounters literally corrupt the senses and rules of the game, and the **Seven Horsemen** (`A 7 Lovas`), whose seven cursed wearable artifacts—Necklace, Ring, Belt, Boots, Bracelet, Hat/Hood, and Cloak—tempt you with immense power at a steep cost. Unbeknownst to you, the calm voice guiding your chronicle from the very first turn is **Paraloid** (`Létté Lét — Lenni`), the hidden seventh race waiting at the center of reality to merge with your Level 6 divine form and rewrite the World Order.

### Four Core Design Pillars
1. **Visceral Evolution (`Evolúció`):** Every tier (1–6) transforms your character's silhouette, stats (`×1` to `×10`), lifespan rules, mount, and deck cards—making ascension feel unmistakable both visually and mechanically.
2. **Sensory Rule-Bending (`Érzék-Korrupció`):** The 8 Sense-Demons aren't mere stat sponges; each warps a specific sensory channel or interface rule (sight hides cards, balance punishes symmetry, time rewinds damage).
3. **Temptation via Wearable Relics (`A 7 Lovas Tárgyai`):** The 7 Horsemen correspond 1-to-1 with seven classic wearable gear slots, creating a thrilling risk-reward buildcraft puzzle.
4. **The Unmarked Narrator (`A Titkos Narrátor`):** Every realm event, card flavor line, and omen is subtly voiced by `Paraloid`, culminating in a meta-narrative endgame revelation where your faction's evolution chooses the fate of Valendor.

---

## 2. Core Gameplay Loop

The game flows seamlessly between **Overworld Realm Exploration** (riding mounts across the 7 realms, trading materials, triggering narrative encounters) and **Card-Driven Tactical Encounters** (fast, readable turns powered by your faction's weapons, skills, and relics).

```mermaid
flowchart LR
    Explore["1. Realm Exploration\n(Move nodes · Mount traversal\n· Home-Biome bonus)"]
    Gather["2. Economy & Trade\n(Earn Currency +\nPrimary/Secondary Materials)"]
    Combat["3. Card-Driven Combat\n(Light/Heavy Weapons · Main Skill\n· Passive · Horsemen Relics)"]
    Evolve["4. Ascension (Lv 1→6)\n(Spend Currency & Materials\n· Unlock new Form & Mount)"]
    Trials["5. Sense-Demons & Horsemen\n(Defeat 8 Sensory Bosses\n· Claim 7 Wearable Relics)"]
    Endgame["6. Valendor Endgame\n(Unite Lv 6 Form with Paraloid\n· Forge Order / Balance / Chaos)"]

    Explore --> Gather --> Combat --> Evolve
    Evolve --> Explore
    Combat --> Trials --> Evolve
    Evolve -->|"Reach Lv 6"| Endgame
```

### 2.1 Exploration Layer (`Birodalmi Utazás`)
- **The Map:** Six outer realms arranged in three opposing pairs around the central astral sea of **Valendor** (`Cealmyra`, `Khelldomar`, `Gorventhar`, `Elareth`, `Evoxira`, `Drahquloth`, plus `Valendor`).
- **Home-Biome Advantage (`Kedvelt környezet`):** Fighting or foraging inside a node matching your current tier's **Preferred Environment** grants **+1 Opening Card Draw** and **+15% SPD** for initiative.
- **Mounts (`Hátasok`):** Each evolution unlocks an escalating mount (42 unique mounts total). Mounts serve two roles:
  1. **Traversal Key:** Allows crossing hazardous map links (e.g., `Narvál`/`Óriás Szíjhal` for deep seas, `Lávafőnix` for volcanic calderas, `Pegazus`/`Napszárnyú Griff` for sky spires, `Tükör-prizma` for astral rifts).
  2. **Mount Maneuver Card:** Adds 1 once-per-combat tactical card to your deck (repositioning, charge burst, or retreat).

### 2.2 Card-Driven Combat Layer (`Kártyavezérelt Harc`)
Each champion fights with a tight **12-card Action Deck** (expanded to 15 cards as you equip Horsemen Relics and ascend):
- **4× Light Weapon Cards (`Könnyű Fegyverzet`):** Low energy cost (1), high tempo, build combo stacks or apply status marks; scale with `ATK` + `SPD`.
- **3× Heavy Weapon Cards (`Nehéz Fegyverzet`):** High energy cost (2–3), heavy impact or armor-shatter finishers; scale with `ATK` (or `MAG/PSY` for casters).
- **2× Main Skill Cards (`Fő Képesség`):** Your faction's signature tactical engine (e.g., `Escape`, `Defend`, `Steal`, `Spread`, `Summon`, `Control`, `Teleport`).
- **2× Philosophy / Element Cards (`Filozófia & Elem`):** Utility/stance cards reflecting your cosmic domain (`Weight`, `Matter`, `Motion`, `Life`, `Time`, `Consciousness`, `Space`).
- **1× Mount Maneuver Card (`Hátas`):** Mobility or terrain advantage tied to your current tier's mount.
- **Always-On Passive (`Paszív`):** Permanently active faction rule card placed beside your champion (`Possibility`, `Attack`, `Chaos`, `Adapt`, `Revive`, `Order`, `Telekinesis`).

#### Core Combat Formulas (Synced to `Stats_Progression`)
- **Turn Order:** Higher `SPD` acts first (ties broken by Home-Biome Advantage, then player choice).
- **Physical Damage:** `max(1, round((CardBase + ATK) × 100 / (100 + Target_DEF)))`
- **Magic / Psychic Damage:** `max(1, round((CardBase + MAG_PSY) × 100 / (100 + Target_DEF × 0.6)))`
- **Energy per Turn:** `3 Energy` base (modified by Lifespan trait and Relics).

### 2.3 Lifespan Mechanics (`Élettartam`)
Your tier's canonical lifespan (`rövid` / `hosszú` / `halhatatlan`) directly shapes how that evolution *feels* to play—not just lore flavor:

| Lifespan (`HUN` / `ENG`) | Year Range (Formula) | Gameplay Trait |
| :--- | :--- | :--- |
| **Short** (`rövid`) | `40 + (Lv−1)×15` *(40–100 yrs)* | **Burn Bright:** Gain **+1 Energy on Turn 1** and **+20% Evolution XP**—explosive tempo built to ascend quickly. |
| **Long** (`hosszú`) | `180 + (Lv−1)×140` *(180–740 yrs)* | **Enduring Mastery:** **+1 Maximum Hand Size** and **+10% DEF**—steady, resilient control over longer fights. |
| **Immortal** (`halhatatlan`) | `Végtelen (∞)` *(Lv 6 & Paraloid)* | **Timeless Apex:** Immune to Aging/Exhaustion curses (`Horelaa'th`), ignores material decay, and can initiate the **Paraloid Endgame Union**. |

---

## 3. Evolution Progression & Faction Economy

Every race scales along the canonical **1–3–5–7–9–10** curve (`Draft_Overview!B32:G32`), multiplying its editable Base Stat Profile (`Stats_Progression!A3:G10`).

### 3.1 Tier Scaling & Ascension Costs
| Level | Multiplier | Currency Cost | Primary Material | Secondary Material | Role Milestone |
| :-: | :-: | :-: | :-: | :-: | :--- |
| **Lv 1** | `×1` | `—` *(Starter)* | `—` | `—` | Humble Mortal Origin |
| **Lv 2** | `×3` | `100` | `10` | `5` | Proven Realm Wanderer |
| **Lv 3** | `×5` | `300` | `25` | `15` | Veteran Champion *(unlocks Alliance Pact)* |
| **Lv 4** | `×7` | `750` | `60` | `35` | Ascendant Lord *(Sense-Demon Hunter)* |
| **Lv 5** | `×9` | `1,800` | `140` | `80` | Mythic Sovereign *(Horsemen Challenger)* |
| **Lv 6** | `×10` | `4,000` | `300` | `200` | Immortal Apex *(Eligible for Paraloid Union)* |

### 3.2 Asymmetric Material Trade Web (`Nyersanyag-hálózat`)
Because factions share overlapping **Primary** and **Secondary Materials**, scarcity naturally drives diplomacy, caravans, and raids across the map:
- **Bread (`Kenyér`)**: Primary for `Aerithar`, Secondary for `Heliark`
- **Gold (`Arany`)**: Primary for `Drahmari`, Secondary for `Aerithar`
- **Salt (`Só`)**: Primary for `Gorhûn`, Secondary for `Stelmar`
- **Stone (`Kő`)**: Primary for `Xerián`, Secondary for `Gorhûn` *(and Paraloid)*
- **Soul (`Lélek`)**: Primary for `Stelmar`, Secondary for `Drahmari` *(and Paraloid)*
- **Leaf (`Levél`)**: Primary for `Heliark`, Secondary for `Xerián`
- **Glass (`Üveg`)**: Exclusive to `Paraloid` (`Valendor`) — harvested only at astral fractures or endgame rifts!

> [!TIP]
> Notice the closed 6-node cycle! Every core race's **Primary Material** is another race's **Secondary Material**:  
> `Aerithar (Bread) → Heliark (Leaf) → Xerián (Stone) → Gorhûn (Salt) → Stelmar (Soul) → Drahmari (Gold) → Aerithar`.  
> In gameplay, this creates a built-in **circular trade & raiding economy** across the entire continent!

---

## 4. The Seven Races (`A 7 Faj`)

### Base Stat Budgets & Archetypes
| Race | Realm | Element | Base HP | ATK | MAG/PSY | DEF | SPD | Lv 1 → Lv 6 Power | Archetype |
| :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| **Aerithar** | Elareth | Air (`Levegő`) | 95 | 11 | 20 | 10 | 19 | `70 → 695` | Evasive Tempo Mage |
| **Gorhûn** | Gorventhar | Earth (`Föld`) | 140 | 19 | 7 | 23 | 11 | `74 → 740` | Armored Counter-Juggernaut |
| **Drahmari** | Khelldomar | Fire (`Tűz`) | 105 | 22 | 15 | 9 | 14 | `70 → 705` | High-Risk Burst Outlaw |
| **Xerián** | Evoxira | Water (`Víz`) | 115 | 14 | 16 | 14 | 16 | `72 → 715` | Adaptive Swarm Shaman |
| **Stelmar** | Drahquloth | Dark (`Sötét`) | 125 | 17 | 16 | 15 | 12 | `72 → 725` | Undead Sustain Necro-Warrior |
| **Heliark** | Cealmyra | Light (`Fény`) | 100 | 9 | 23 | 13 | 15 | `70 → 700` | Control & Order Arch-Sage |
| **Paraloid** | Valendor | Soul (`Lélek`) | 110 | 10 | 25 | 11 | 20 | `77 → 770` | Cosmic Meta-Narrator *(Secret)* |

### Level 6 Divine Pantheon (`A 6. Szintű Istenek — Isteni Szférák`)
At **Level 6 (×10)**, each race's apex evolution ascends into one of Valendor's **Six Divine Beings**, with **Beme (`Paraloid`)** standing at the center as the seventh — **Being / Creation** — capable of uniting with any ascended god to forge the next World Order:

| Race | Lv 6 Ascended God | Element | Divine Domain (ENG) | Isteni Szféra (HUN) |
| :--- | :--- | :--- | :--- | :--- |
| **Aerithar** | **E** *(Alien)* | Air | **Knowledge — Ego / Upgrade** | **Tudás — Egó / Fejlesztés** |
| **Gorhûn** | **Gorth** *(Titan)* | Earth | **Power — Survival / Honor** | **Erő — Túlélés / Becsület** |
| **Drahmari** | **Dlord** *(Devil)* | Fire | **War — Opposites / Tension** | **Háború — Ellentétek / Feszültség** |
| **Xerián** | **Re'zh** *(Falcon)* | Water | **Life — Adaptation / Evolution** | **Élet — Alkalmazkodás / Evolúció** |
| **Stelmar** | **Still** *(Death)* | Dark | **Death — Stillness / Persistence** | **Halál — Mozdulatlanság / Kitartás** |
| **Heliark** | **F'hadark** *(God)* | Light | **Light — Divination / Order** | **Fény — Jóslás / Rend** |
| **Paraloid** | **Beme** *(Be)* | Soul | **Being — Creation / Control** | **Lét — Teremtés / Irányítás** |

### Faction Mechanics & Evolution Ladders

1. **Aerithar (`Elareth` — Air · Weight · Humanoid · Mage)**
   - *Trait:* `Igazodás, Túlélés` (Adaptation, Survival) · *Weapons:* Walking Cane (`Sétabot`) / Hammer (`Kalapács`) · *Economy:* Magic (`Mágia`), Bread + Gold
   - **Main Skill — `Escape` (`Menekülés`):** Phase out of targeted attacks, dodge the next strike, and redraw 2 cards.
   - **Passive — `Possibility` (`Lehetőség`):** Once per turn, preview the top 2 cards of your deck and either swap one into your hand or alter a random roll.
   - *Ladder:* `Tear` (Gnome) → `Earl` (Dwarf) → `Eathan` (Human) → `Ean` (Elf) → `Ea` (Nephilim) → `E` (Alien).

2. **Gorhûn (`Gorventhar` — Earth · Matter · Grotesque · Blacksmith)**
   - *Trait:* `Állandó, Erény, Előny, Erő` (Constant, Virtue, Advantage, Strength) · *Weapons:* Club (`Bunkó`) / Axe (`Fejsze`) · *Economy:* Iron (`Vas`), Salt + Stone
   - **Main Skill — `Defend` (`Védekezés`):** Convert `DEF` into a fortified Shield wall that persists across turns.
   - **Passive — `Attack` (`Támadás`):** Whenever you block damage with Shield, immediately retaliate for 40% of `ATK` (scales with weapon forging).
   - *Ladder:* `Gobh` (Goblin) → `Gorh` (Orc) → `Gollh` (Troll) → `Gogh` (Ogre) → `Giah` (Giant) → `Gorth` (Titan).

3. **Drahmari (`Khelldomar` — Fire · Motion · Supernatural · Outlaw)**
   - *Trait:* `Kegyetlen, unfair` (Cruel, Unfair) · *Weapons:* Dagger (`Tőr`) / Sword (`Kard`) · *Economy:* Gold (`Arany`), Gold + Soul
   - **Main Skill — `Steal` (`Lopás`):** Siphon currency, buffs, or 1 action card directly from the enemy's intent/hand.
   - **Passive — `Chaos` (`Káosz`):** Critical strikes ignite targets and randomly reduce the energy cost of a card in your hand to `0`.
   - *Ladder:* `Domp` (Imp) → `Dorm` (Gargoyle) → `Doma` (Oni) → `Drohma` (Incubus) → `Drahma` (Dragon) → `Dlord` (The Evil - Devil).

4. **Xerián (`Evoxira` — Water · Life · Animal Kingdom · Shaman)**
   - *Trait:* `Változás, Formálódás` (Change, Shaping) · *Weapons:* Bow (`Íj`) / Spear (`Lándzsa`) · *Economy:* Soul (`Lélek`), Stone + Leaf
   - **Main Skill — `Spread` (`Terjedés`):** Duplicate status effects (poison, regen, tidal mark) across all enemies or summon wild spirit echoes.
   - **Passive — `Adapt` (`Alkalmazkodás`):** After taking elemental or physical damage, gain +25% resistance to that damage type for 2 turns and shift stance.
   - *Ladder:* `zZil` (Lizardman) → `sSup` (Catman) → `Wulg'n` (Werewolf) → `Xie Xie` (Panda/Bear) → `Kil'ex` (Orca/Narwhal) → `Re'zh` (Falcon).

5. **Stelmar (`Drahquloth` — Dark · Time · Death · Warrior)**
   - *Trait:* `Túlélés, El nem engedés, Kitartás` (Survival, Never Letting Go, Perseverance) · *Weapons:* Sickle (`Sarló`) / Scythe (`Kasza`) · *Economy:* Blood (`Vér`), Soul + Salt
   - **Main Skill — `Summon` (`Idézés`):** Call fallen echoes or spectral bone-guards from your discard pile onto the battlefield.
   - **Passive — `Revive` (`Feltámasztás`):** Once per combat, upon reaching `0 HP`, refuse death and return at `35% HP` with +1 Energy and a free Scythe cleave.
   - *Ladder:* `Stel` (Ghost) → `Scell` (Skeleton) → `Stall`/`Sthoul` (Ghoul) → `Shatall` (Necromancer) → `Stain` (Elder Vampire) → `Still` (Death).

6. **Heliark (`Cealmyra` — Light · Consciousness · Religion · Sage)**
   - *Trait:* `Szerencse` (Luck) · *Weapons:* Wand / Tome (`Pálca / Könyv`) / Staff (`Bot`) · *Economy:* IQ (`IQ`), Leaf + Bread
   - **Main Skill — `Control` (`Irányítás`):** Lock an enemy's intent, silence a Sense-Demon curse for 1 turn, or reorder upcoming events.
   - **Passive — `Order` (`Rend`):** Playing cards in ascending cost order (`1 → 2 → 3`) triggers a Radiant Surge (heal + bonus `MAG/PSY` damage).
   - *Ladder:* `Fe` (Fairy) → `Fa` (Elf) → `Feather` (Saint) → `Fel` (Cherub) → `Fal` (Seraph) → `F'hadark` (God).

7. **Paraloid (`Valendor` — Soul · Space · Philosophy · Be Being)** *(Secret / Endgame Unlock)*
   - *Trait:* `Eredet` (Origin) · *Weapons:* Whip (`Ostor`) / Chain (`Lánc`) · *Economy:* Psy (`Pszi`), Glass + Soul/Stone
   - **Main Skill — `Teleport` (`Teleport`):** Swap any two board positions, bypass map barriers, or warp cards directly between discard and hand.
   - **Passive — `Telekinesis` (`Telekinézis`):** Manipulate enemy actions from afar—redirecting 1 incoming attack per combat onto another target or back at its source.
   - *Ladder:* `Noiz'se` (Think-Noise) → `Qion'Tues` (Question) → `Aure` (Aura) → `Shadow` (Shadow) → `Mean'swer` (Answer - Being) → `Beme` (Be).

---

## 5. Cosmic Alliances & World Order (`Elemi Szövetségek`)

At **Level 3**, a champion may swear an **Elemental Alliance Pact** with their paired cosmic realm. Forging an alliance unlocks a **Dual-Element Synergy Aura** and shapes which World Order you bring into the Paraloid endgame.

```mermaid
graph LR
    Heliark["Fény / Light\nHeliark (God)"] <-->|"REND / ORDER\nHand in hand, yet far apart"| Drahmari["Tűz / Fire\nDrahmari (Devil)"]
    Gorhun["Föld / Earth\nGorhûn (Non-human)"] <-->|"EGYENSÚLY / BALANCE\nClosest to each other"| Aerithar["Levegő / Air\nAerithar (Human)"]
    Xerian["Víz / Water\nXerián (Life)"] <-->|"KÁOSZ / CHAOS\nNature & Supernatural"| Stelmar["Sötét / Dark\nStelmar (Death)"]
    Paraloid(("PARALOID\nValendor · Soul/Space\nEndgame Union"))

    Heliark -.-> Paraloid
    Drahmari -.-> Paraloid
    Gorhun -.-> Paraloid
    Aerithar -.-> Paraloid
    Xerian -.-> Paraloid
    Stelmar -.-> Paraloid
```

| World Order (`HUN` / `ENG`) | Paired Realms | Canonical Lore Axis | Alliance Mechanical Bonus |
| :--- | :--- | :--- | :--- |
| **Order** (`Rend`) | **Light** (`Heliark`) + **Fire** (`Drahmari`) | *"Egymással kéz a kézben (Ördög - Isten), de távol"* | **Purifying Decree:** Controlled/stunned foes take `+35%` Fire crit damage; burning foes cannot cleanse debuffs. |
| **Balance / Evolution** (`Egyensúly / Fejlődés`) | **Earth** (`Gorhûn`) + **Air** (`Aerithar`) | *"Legközelebb egymáshoz (Ember - Nem ember)"* | **Living Forge:** `-20%` Evolution Material costs; Excess `DEF` grants bonus `SPD` and vice versa. |
| **Chaos** (`Káosz`) | **Water** (`Xerián`) + **Dark** (`Stelmar`) | *"Természet és Természetfeletti (Élet - Halál)"* | **Cycle of Rebirth:** Whenever a summon dies or a card is exhausted, mutate a random card in hand into a stronger upgraded form. |

---

## 6. The Eight Sense-Demons (`A 8 Érzék-Démon`)

The Sense-Demons are the eight mid-to-late-game **Sensory Corruption Bosses** guarding Valendor's realm borders. Each embodies a biological sense, a medium, two psychological sins, a Latin deadly sin, and an elemental affinity—and **distorts a real gameplay rule** during its fight!

| # | Demon | Sense (`HUN` / `ENG`) | Organ / Medium | Sins & Latin | Element | Signature Boss Mechanic (Sensory Corruption) |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **V'eman** | Látás / Sight | Eye / Space | Fear, Vision · **`Superbia`** | Light | **Blinding Pride:** Flips 2 cards in your hand face-down each turn; you must play by memory or spend `Control`/`Insight` to reveal them. |
| 2 | **Hi'rd** | Hallás / Hearing | Ear / Matter | Anxiety, Insatiability · **`Avaritia`** | Air | **Echoing Greed:** Every card played increases the next card's cost by `+1` Currency unless you silence his resonant bells. |
| 3 | **Ari's** | Tapintás / Touch | Skin Nerves / Surface | Torment, Disgust · **`Luxuria`** | Fire | **Thermal Shock:** Alternates arena temperature between **Hot** (cards deal +30% dmg but burn you) and **Cold** (cost +1 Energy unless playing Light weapons). |
| 4 | **Yell"Owe** | Ízlelés / Taste | Tongue / Body | Selfishness, Doubt · **`Invidia`** | Water | **Six-Flavor Envy:** Cycles through the 6 tastes (Umami, Sour, Bitter, Sweet, Spicy, Salty) and **copies** any positive buff you apply to yourself. |
| 5 | **Const'aid** | Szaglás / Smell | Nose / Air | Uncertainty, Chaos · **`Gula`** | Air | **Suffocating Incense:** Shuffles intoxicating Aroma cards into your deck that must be consumed (granting wild random effects) or clog your hand. |
| 6 | **Soolee'th** | Egyensúly / Balance | Inner Ear / Ground | Deceit, Delusion · **`Acedia`** | Earth | **Tilting Scales:** Tracks a Weight Meter between Attack and Defense cards; leaning too far to either side stuns you for 1 action. |
| 7 | **Horelaa'th** | Idő / Time | Brain / Everything | Permanence, Death · **`Ira`** | Dark | **Wrath of Past-Present-Future:** Records your highest-damage turn ("Past") and replays it against you 2 turns later ("Future") unless interrupted. |
| 8 | **V'Ale'Ekor** | Térérzék / Spatial Sense | Muscle / Self | Malice, Lies · **`Vanitas`** | Soul | **Mirrored Vanity:** Displays **false enemy intent telegraphs** and swaps your Left/Right weapon slots until his mirror shards are shattered. |

### 6.2 Three-Form Deception & Unmasking (`Három Alak & Leleplezés`)
Each Sense-Demon walks Valendor in **three canonical forms**, turning realm exploration into an active mystery before combat even begins:
1. **True Demon Form (`Igazi Démon Alak`):** Their mythic boss silhouette unleashed once unmasked or challenged.
2. **Mostly-Human Guise (`Emberi Álca`):** A seemingly ordinary mortal traveler, merchant, monk, or artisan—betrayed only by **one subtle hidden detail** (tattoo, jewelry, clothing embroidery, or accessory).
3. **Other-Race Guise (`Más Fajú Álca`):** Masquerading as a respected member of one of Valendor's non-human realms (`Heliark`, `Aerithar`, `Drahmari`, `Xerián`, `Gorhûn`, `Stelmar`, or `Paraloid`), carrying a quiet sensory tell.

> **Gameplay Hook — *Spot the Tell*:** During tavern, market, or shrine events, attentive players can inspect an NPC's portrait/dialogue for their **Hidden Tell**. Calling out a disguised Sense-Demon before accepting their bargain triggers **Unmasked Ambush** (the player starts Turn 1 with **+1 Energy** and **Sensory Immunity** for 2 turns). Falling for the disguise instead lets the demon strike first with their signature sensory curse active!

| # | Demon | Mostly-Human Guise | Hidden Tell (`Rejtett jel`) | Other-Race Guise (`Más fajú álca`) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **V'eman** | Ivory-robed noble seer | Golden prism-eye collarbone tattoo & eye-shaped monocle/spectacles | **Heliark** (`Fa` Light Elf Sage) — stitched golden eyes lining inner cloak hem |
| 2 | **Hi'rd** | Shrewd traveling broker in ochre coat | Stacked brass acoustic-horn ear-cuffs & chime-bell cane/rings | **Aerithar** (`Earl` Air Dwarf Artificer) — tiny brass tuning-fork bells braided into his beard |
| 3 | **Ari's** | Velvet-clad charismatic artisan | Glowing red-ember & frost-blue nerve tattoo curling up shoulder/neck & thermal bracelets | **Drahmari** (`Drohma` Fire Incubus) — cuffs flickering with hot ember flames & icy-blue sparks |
| 4 | **Yell"Owe** | Emerald-silk banquet sommelier | Golden serpent-tongue choker, jade spice-vial charm & faint green scale henna | **Xerián** (`zZil` Lizardfolk Shaman) — gleaming golden tasting chalice & emerald spice charms |
| 5 | **Const'aid** | Jovial portly perfumer in plum-saffron coat | Perforated brass incense-censer locket & swirling colored smoke sleeve embroidery | **Xerián** (`Xie Xie` Panda/Bear Shaman) — belt brass censers trailing colorful fragrant smoke |
| 6 | **Soolee'th** | Calm barefoot hermit-monk in grey linen | Nautilus-spiral medallion & perfectly balanced pebble-stack forearm tattoo | **Gorhûn** (`Gollh` Stone-Troll Hermit) — cochlea-spiral carved into bronze pauldron & floating pebbles |
| 7 | **Horelaa'th** | Stern black-coated watchmaker / archivist | Fractured eclipse pocket-watch chain & crimson clockwork knuckle tattoos | **Stelmar** (`Stain` Elder Vampire Noble) — fractured eclipse-hourglass cravat pin |
| 8 | **V'Ale'Ekor** | Theatrical actor in violet brocade | Faceted mirror-shard lapel brooch, silver puppet-thread gloves & theater mask | **Paraloid** (`Aure`/`Shadow` Prism-Being) — mirrored theater mask & silver marionette threads |

---

## 7. The Seven Horsemen & Wearable Cursed Relics (`A 7 Lovas`)

The Seven Horsemen roam Valendor as mythic wandering encounters. Defeating—or bargaining with—a Horseman grants their **Wearable Cursed Relic**. Champions have **7 dedicated equipment slots** (one per Horseman). Every relic grants a game-changing **Power** paired with a flavorful **Curse**.

| # | Horseman (`HUN` / `ENG`) | Slot & Color | Relic & Motif | Gameplay Power (`Áldás`) | Gameplay Curse (`Átok`) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| I | **Pestis** / Pestilence | **Necklace** (`Nyaklánc`) · White | Empty vial with swirling mist & tiny bubbles | All attacks inflict **Fever** (damage-over-time that spreads on enemy death). | Healing potions & Bread materials are 30% less effective. |
| II | **Háború** / War | **Ring** (`Gyűrű`) · Red | Unrusting blade/sword signet seal | `+25% ATK`; your first Heavy Weapon card each combat costs `-1 Energy`. | Cannot voluntarily flee encounters or negotiate peaceful trade. |
| III | **Ínség** / Famine | **Belt** (`Öv`) · Black | Belt lined with imbalanced scale weights | Enemies lose `20%` Max HP & drop double Materials on defeat. | Start each combat with `-1` card in your opening hand. |
| IV | **Vész** / Calamity | **Boots** (`Csizma`) · Brown | Cracked-earth / seismic tremor soles | Your Mount Maneuver triggers a **Quake** (AoE damage + shatters all shields). | Destroys the node's Home-Biome bonus after 1 turn. |
| V | **Őrült** / Madness | **Bracelet** (`Karkötő`) · Purple | Flowing-sand hourglass pendant | At the start of each turn, randomize 1 card's cost (`0–2`) and draw `+1` extra card. | 1 random card in your hand reshuffles its target/effect each turn. |
| VI | **Hazug** / Liar | **Hat / Hood** (`Kalap / Kapucni`) · Grey | Blurred reflective mirror-lines on cloth | Enemies have `30%` chance to miss or target an illusory decoy; immune to `V'Ale'Ekor` traps. | Shop prices and hidden map event outcomes appear obscured until chosen. |
| VII | **Halál** / Death | **Cloak / Scarf** (`Köpeny / Sál`) · Pale Green | Subtle swaying crescent-sickle hem | **Gentle Reaping:** Instantly execute any non-boss foe below `20% HP` and harvest double Soul/Currency. | You deal `-15%` damage to full-HP enemies (you gather what remains, never strike first in wrath). |

> **Cursed Set Synergy — *Apocalypse Regalia*:**  
> - **2 Relics Equipped:** `+10%` to all base stats; Horsemen acknowledge you in dialogue.  
> - **4 Relics Equipped:** Unlock **Pale Rider's Toll** (once per combat, negate all curses for 2 turns).  
> - **All 7 Relics Equipped:** Unlock the secret **"Eighth Rider"** title and alternate dialogue with **Paraloid** at Valendor's core!

### Canonical Horsemen Lore Chronicles (`HUN` / `ENG`)
1. **Pestis / Pestilence:** *"Fehér lovon érkezett, teste áttetsző volt, amerre elhaladt, a lehelet megbetegítette a levegőt, a víz megkeseredett, a hús lázban égett."*
2. **Háború / War:** *"Vörös lovon vágtatott, nyomában testvér fordult testvér ellen, város emelkedett város ellen. Ő nem ölte meg az embereket — elvette tőlük a békét."*
3. **Ínség / Famine:** *"Fekete lovon ült, kezében mérleg. Megmérte a kenyeret, a vizet, az életet. Amerre járt, minden romlásnak indult, és az éhség lassan tanult járni."*
4. **Vész / Calamity:** *"Barna lova alatt megrepedt a föld. Tenger emelkedett, hegy omlott, ég gyulladt. Nem válogatott — városokat, erdőket és nemzeteket döntött el egyetlen lépéssel."*
5. **Őrült / Madness:** *"Lila lovon jött, alakja folyton változott. Gondolatokat tört szét, értelmet csavart ki, emlékeket kevert össze. Véletlenszerű, állandóan változó, értelmetlen káoszt hagyott maga után."*
6. **Hazug / Liar:** *"Szürke ködből lépett elő, arca nem volt, csak tükröződés. Igazat és hamisat összekevert, míg senki sem tudta, mit lát. Az emberek önként követték."*
7. **Halál / Death:** *"Halovány zöld lovon érkezett, mögötte csend járt. Nem sietett, nem fenyegetett. Csak begyűjtött mindent, amit a többiek hátrahagytak."*

---

## 8. Narrative Architecture — The Hidden Paraloid Twist

> *"A Paraloid - lét ő a narrátor titokban, jel nélkül végig; a végjátékban egyesülhet vele egy faj isteni evolúciója, mely világrendet alakít. (Anyag, Élet, Idő, Mozgás)"*

### How the Twist Unfolds Across Acts I–III
- **Act I (`Noiz'se` → `Qion'Tues` — Lv 1–2):** The game's narrator has **no portrait, no name tag, and no UI icon**. It speaks in crisp, observant second-person prose—occasionally ending event prompts with curiously personal questions (`Qion'Tues`).
- **Act II (`Aure` → `Shadow` — Lv 3–4):** As you defeat Sense-Demons, the narrator's phrasing subtly mirrors your faction's **Philosophy** (`Matter`, `Life`, `Time`, `Motion`). In `V'Ale'Ekor`'s mirror fight, a single shard briefly reflects a prism-eyed silhouette standing *behind* the dialogue box.
- **Act III (`Mean'swer` → `Beme` — Lv 5–6):** When you reach **Level 6** (`E`, `Gorth`, `Dlord`, `Re'zh`, `Still`, or `F'hadark`) and enter the central crystalline spire of **Valendor**, the dialogue box itself shatters into floating glass shards. The narrator steps into the world as **Beme** (`Lét` / `Be`) and offers the final choice:
  1. **Unite for Order (`Rend`):** Merge with `Beme` under Light/Fire principles — crystalizing Valendor into an eternal, law-bound golden hierarchy.
  2. **Unite for Balance (`Egyensúly / Fejlődés`):** Merge under Earth/Air principles — preserving mortal evolution and infinite adaptation across the six realms.
  3. **Unite for Chaos (`Káosz`):** Merge under Water/Dark principles — dissolving borders between life, death, and nature into wild endless rebirth.
  4. **Refuse Union (Secret Path — requires 4+ Horsemen Relics):** Challenge `Beme` herself in the true secret boss battle to become the solitary sovereign of Valendor.
- **New Game+ Reward:** Completing any ending unlocks **Paraloid** as a playable 7th faction (starting as `Noiz'se`), where *you* rewrite the narration of other races' events!

---

## 9. Wild Fauna Ecosystem (`Fauna`)

Your 29 real-world exotic species from the `Fauna` tab populate the six realms as wild encounters, tamable familiars, and inspiration for mounts:
- **Sky & Canopy (`Madár` — 5):** `Kivi`, `Kakapo`, `Álmosmadár` *(Kecskefejő / Dragon)*, `Papucscsőrű`, `Ibisz` → ambient encounters across `Elareth`, `Cealmyra`, and `Drahquloth`.
- **Volcanic & Marsh (`Hüllő` — 4):** `Hydrosaurus`, `Gaviál`, `Repülő gyík`, `Axolotl` → wild scouts and mounts across `Khelldomar` and `Evoxira`.
- **Abyssal & Reef (`Hal` — 6):** `Irukandzsi`, `Candiru`, `Repülőhal`, `Szíjhal`, `Kőhal`, `Kéksárkány` → ocean hazards and reef treasures surrounding `Evoxira` and `Valendor`'s sea.
- **Beasts & Woodlands (`Emlős` — 14):** `Maned wolf`, `Cibetmacska` *(Binturong)*, `Ocelot`, `Jaguarundi`, `Repülő Mókus`, `Nagy orrú repülőkutya`, `Colugo`, `Törpe hangyász`, `Fakúszókenguru`, `Vörös panda`, `Okapi`, `Ormányos Medve`, `Szajga` *(Nyest, Nyuszt, Görény)*, `Hermelin` → regional wild encounters, trade pelts, and faction mount lineages.

---

## 10. Dual Production Blueprint (Digital Indie & Tabletop)

Because every system is cleanly tokenized and data-driven, **Valendor Evolaris** can be prototyped on paper immediately and scaled into a digital indie release without rewriting the rules:

### A. Digital Indie Architecture (Solo-Friendly)
- **Data Pipeline (Already Built!):** Edit `Valendor_Evolaris_Cleaned.xlsx` → run `export_valendor.py` → load `valendor_evolaris.json` directly into **Godot / Unity / TypeScript Web**.
- **Art Pipeline (Already Established!):** 2D cel-shaded sprites/portraits matching your 12-sheet Visual Art Bible—dramatically cheaper than 3D models while showcasing all 42 evolution forms clearly.
- **Vertical Slice Scope (Next Prototype):** 1 playable campaign run (`Lv 1 → Lv 6`), 6 playable races, 12-card decks, 3 Sense-Demon encounters, 7 equippable Horsemen relics, and the `Paraloid` ending choice.

### B. Physical Tabletop Box Specification
- **1× Fold-out World Map Board** (the 7 Realms with biome-colored movement routes & mount icons)
- **7× Double-Sided Faction Dashboards** (with 7 Wearable Relic slots + Lifespan & Passive tracks)
- **42× Evolution Cards / Standees** (`Lv 1–6` for all 7 races, featuring the exact `Stats_Progression` stats)
- **84× Faction Action Cards** (12 per race: Light/Heavy Weapons, Main Skill, Philosophy, Mount)
- **8× Sense-Demon Boss Boards** (with physical sensory-rule tokens, e.g., Blindfold/Flip markers for `V'eman`, Hot/Cold flip token for `Ari's`, Balance seesaw track for `Soolee'th`)
- **7× Horsemen Relic Equipment Tiles** (shaped to slot directly onto the Faction Dashboard)
- **Resource & Currency Tokens** (`Bread`, `Gold`, `Salt`, `Stone`, `Soul`, `Leaf`, `Glass` + `HP/Energy` dials)
