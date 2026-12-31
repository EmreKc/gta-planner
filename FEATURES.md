# GTA Online Planner: features and calculations

A static web app (open `gta-planner.html`; Turkish and English UI) that recommends what to play and what to buy next in GTA Online. Data was compiled on 28 December 2026 from player sites. Some values are estimates.

## Files
| File | Contents |
|---|---|
| `js/data.js` | Prices, payouts, passive income factors |
| `js/engine.js` | Calculations, no DOM |
| `js/lang/tr.js`, `en.js` | All display text |
| `js/ui.js` | Rendering |
| `js/app.js` | State, saving, language, events |
| `js/pwa.js`, `sw.js`, `manifest.json` | Install button and offline copy. New files must be added to the list in `sw.js` |
| `css/style.css` | Styles |

Run the tests with `node test.mjs`.

## Features

### Plan tab
- **Play now / Buy now** card: the best next action.
- **Next purchase** card: money missing, progress bar, time or runs needed.
- **Roadmap**: up to 6 purchases with estimated in-game hours.
- **This week**: hours split across jobs and passive income, with a weekly total.
- **Character settings**: cash, players (1-4), hours per week (1-60), goal, rank, cash reserve, hard mode, GTA+, two prerequisite checkboxes.
- **Goals**: fastest money, passive income, finish all heists, or buy a specific item (name and price).

### My Properties tab
- Tick owned properties and upgrades (this does not change cash).
- Each property says where to buy it, and each upgrade says where to check whether you own it.
- Override any price and set a weekly discount.
- Shows how much each unowned item would add per hour.

### How to play tab
- Lists every property you have ticked, with what to do and how often, what it connects to, and what it handles for you.
- A map at the bottom shows how the businesses feed each other.

### Jobs and Heists tab
- Jobs split into available and locked (with the reason), sorted by money per minute.
- Override normal payout, first-run payout and duration.
- Weekly bonus multiplier (1x, 1.5x, 2x, 3x, 4x, 5x).
- After "I did it", the button locks and counts down to when the job can be played again. "Ready now" removes the wait.
- Shows when each job was last done and when its weekly bonus returns.
- Weekly run counter, "done before" and "don't recommend" toggles.

### General
- Can be installed as an app and works offline. It loads the newest version when opened with a connection. Needs HTTPS (or `localhost`), not a double-clicked file.
- An iPhone home screen app keeps its own data, separate from Safari: move it with backup and restore.
- Countdown to the weekly reset (Thursday 10:00 UTC) at the top right of every tab.
- TR / EN switch in the header. New users get the browser's language; saves from before the switch existed stay Turkish.
- "I did it" adds the payout to cash. "I bought it" subtracts the price. Both can be undone.
- Saved in browser `localStorage`, synced between tabs.
- Backup download, restore and reset.
- Run counts reset Thursdays at 10:00 UTC. Old bonuses and discounts stay until you clear them from the banner.
- Money input accepts `1.500.000`, `1,5M`, `800k`, `3 milyon`. A bare `1,5` means 1.5 million. `b` means thousand in Turkish (*bin*) and billion in English.

## Calculations

### Price
```
price = (override, or list price) × (1 − discount%)
```
GTA+ takes $2,000,000 off the Mansion before the discount, unless you overrode its price.

### Job payout (your take)
```
take = gross × bonus / split − fee / split          (Auto Shop: gross × 0.9 first)
```
- `gross` is your override if set. Otherwise it is the hard-mode value (if enabled and one exists) or the normal value.
- The first run of the week uses the first-run value, if the job has one.
- The bonus does not multiply the fee.
- Duration is your override, or the default. The Sparrow multiplies Cayo's duration by 0.8.

### When a job is available
All of these must hold: not hidden, enough players, rank high enough (ignored if rank is blank), and required properties owned.

### Jobs
Values at default settings: solo, normal mode, no bonus. Casino and Doomsday assume 2 players, the classic apartment heists 4.

| Job | Requires | Players | Take | First run | Min | Cooldown | $/hour* |
|---|---|---|---|---|---|---|---|
| Cluckin' Bell Farm Raid | none | 1 | 400K | 600K | 50 | 60 | 480K |
| KnoWay Out (est) | none | 1 | 245K | 455.7K | 75 | 60 | 196K |
| Cayo Perico (Tequila + cocaine, est) | Kosatka | 1 | 677K | | 75 | 144 | 541K |
| Titan Job | McKenzie Hangar | 1 | 500K | 750K | 60 | 60 | 500K |
| Dr. Dre (est) | Agency | 1 | 900K | 1,099.8K | 140 | 60 | 386K |
| Auto Shop contracts | Auto Shop | 1 | 180K | | 35 | 0 | 309K |
| Salvage robberies (max 3/week) | Salvage Yard | 1 | 300K | | 75 | 0 | 240K |
| Tow jobs (est) | Tow Truck | 1 | 45K | | 17 | 3 | 159K |
| Kortz Center | Art Studio | 1 | 290K | 1,600K | 88 | 144 | 198K |
| Diamond Casino (cash, est) | Arcade | 2 | 466K | 888K | 110 | 48 | 254K |
| Doomsday (est) | Facility | 2 | 1,000K | | 210 | 48 | 286K |
| Fleeca (est) | Apartment, rank 12 | 2 | 125K | 187.5K | 40 | 0 | 188K |
| Prison Break, Humane, Series A (est) | Apartment, rank 12 | 4 | 118.75K | 178.1K | 80 | 0 | 89K |
| Pacific Standard | Apartment, rank 12 | 4 | 256.25K | | 105 | 0 | 146K |
| Payphone Hits (est) | Agency | 1 | 45K | | 10 | 10 | 270K |
| Security Contracts (est) | Agency | 1 | 50K | | 15 | 5 | 200K |
| Bounties (est) | Bail Office | 1 | 40K | | 20 | 5 | 120K |
| FIB Files (est) | Garment Factory | 1 | 130K | 280K | 50 | 20 | 156K |
| Vehicle Cargo | Vehicle Warehouse | 1 | 80K | | 30 | 0 | 160K |
| Special Cargo (full warehouse) | Crate Warehouse | 1 | 1,554K | | 720 | 0 | 130K |
| Air cargo (est) | Hangar | 1 | 80K | | 60 | 0 | 80K |
| VIP work | none | 1 | 24K | | 12 | 3 | 120K |

\*While playing that job, using the normal take. Cooldown is not included.

Hard mode gross: KnoWay Out 367.5K (first 683,550), Cayo and Casino +10% on the target, Titan 750K (first 1,125K).

### Crew size estimates
Each job card compares crew sizes.
```
time = duration × (1 − par × (1 − smallest crew / people))
```
- `par` is the share of the run that extra people can split up, set per job in `js/data.js`. **These are guesses**; no source measures them.
- Heists split the take evenly. In Cayo, Kortz and Casino a bigger crew also carries out more, so the total grows while each share shrinks. Doomsday and Fleeca pay a fixed total.
- Full bags brought out by 1, 2, 3, 4 people: 1, 1.9, 2.6, 3.2. **Also a guess**: later bags are harder to fill.
- Other jobs pay the host in full, whatever the crew size.
- Cayo and Kortz have a 48-minute cooldown with a crew instead of 144.
- For comparison only: the plan, the roadmap and "I did it" still use the smallest crew.

### Choosing the loot (Cayo Perico, Diamond Casino)
Pick what the next run will steal on the job card. The pick applies to the next run only: "Play now", this week's table and "I did it" use it, then it returns to the usual loot. The roadmap always uses the usual loot (Tequila + cocaine, casino cash).
```
Cayo   total = (target + 50K safe + bag × boost × bags) × 0.88        (fencing 10%, Pavel 2%)
Casino total = vault × share cleared × 0.78                          (Lester 5%, support crew 17%)
your take    = total / people − setup fee                            (Cayo 100K, Casino 25K, paid by the host)
```
| Cayo target | Value | Bag boost | | Cayo bag | Full bag |
|---|---|---|---|---|---|
| Sinsimito Tequila | 400K | 1.2 | | Gold (2+ people) | 446.6K |
| Ruby Necklace | 560K | 1.1 | | Cocaine | 360.5K |
| Bearer Bonds | 616K | 1.05 | | Weed | 318.6K |
| Pink Diamond | 910K | 1 | | Artwork | 303.8K |
| Panther Statue (event) | 1,900K | 1 | | Cash | 291.6K |

| Casino vault | Repeat | First of the week | Cleared by 2 / 3 / 4 (guess) |
|---|---|---|---|
| Cash | 1,480.5K | 2,753.7K | 85% / 100% / 100% |
| Artwork | 1,645K | 3,059.7K | 100% / 100% / 100% |
| Gold | 1,809.5K | 3,365.7K | 85% / 100% / 100% |
| Diamonds (event) | 2,303K | 4,283.6K | 85% / 100% / 100% |

Elite Challenge bonuses are not included. A payout you type in replaces the calculated total until you change the loot.

### Cooldowns and the weekly reset
```
ready at = last done + cooldown
         = next Thursday 10:00 UTC, once a weekly limit is used up (Salvage Yard, 3 runs)
```
- Only Salvage Yard is limited per week. Other jobs can be repeated after the cooldown, at the normal payout.
- The reset clears run counts, which brings back first-run bonuses. It does not shorten a running cooldown.
- Cayo Perico and Kortz use the solo cooldown (144 minutes). With a crew it is 48, so use "Ready now".
- "Play now" prefers jobs that are ready.

### Passive income
Each source earns `base × factor × bonus` per hour played, and costs a few minutes of that hour to manage.

| Source | Base/hour | Factor | Minutes |
|---|---|---|---|
| Acid Lab | 50,000 | 0.4, or 1 with equipment | 3 |
| Bunker | 57,700 | none 0.16, equipment 0.57, staff 0.42, both 1 | 3 |
| Cocaine | 67,500 | none 0.35, equipment 0.7, staff 0.5, both 1 | 4 |
| Meth | 43,100 | same as Cocaine | 4 |
| Counterfeit Cash | 40,800 | same as Cocaine | 4 |
| Weed | 36,600 | same as Cocaine | 4 |
| Document Forgery | 22,500 | always 0.4 | 4 |
| Nightclub safe | 58,000 | 1 with staff, else 0.86 | 4 |
| Nightclub warehouse | 50,000 | `min(feeders, 5 with technicians else 1) / 5`, halved without equipment | 1 |
| Car Wash safe | 37,500 | `min(1, 0.35 + 0.15 × fronts + 0.05 × businesses)` | 1.5 |
| Arcade safe | 6,000 | 1 | 0.5 |

- **Feeders:** Cocaine, Meth, Cash, Weed, Documents, Bunker.
- **Fronts:** Smoke on the Water, Higgins Helitours.
- **Businesses:** the feeders plus Acid Lab and Nightclub.

MC businesses also need the Clubhouse.

### Weekly time allocation
1. Time budget = `hours per week × 60` minutes.
2. Repeats per job = `max(1, budget / (duration + cooldown))`. Salvage is capped at 3.
3. The first-run bonus is a separate one-run entry.
4. Jobs and passive sources are sorted by money per minute and fill the budget from the top.
5. **Hourly income** = weekly total / hours.

The weekly table subtracts runs already done this week and rounds job runs to whole numbers, so it can go slightly over budget. Purchase planning uses a steady week: no runs done, first-run bonuses available.

### Choosing the next purchase
Candidates are each unowned item with its prerequisites, and each property with all its upgrades. Master Control Terminal, Terrorbyte, Kuruma and Oppressor Mk II are never recommended.

```
wait    = max(0, cost + reserve − cash) / current hourly income
gain    = new hourly income − current hourly income
payback = cost / value
score   = wait + payback          (lowest wins)
```

| Goal | Rule |
|---|---|
| Fastest money | `value = gain` |
| Passive income | `value = passive gain + 0.2 × job gain` |
| All heists | Buys what the cheapest unfinished heist needs. After that, fastest money. |
| Target item | `score = wait + time left to afford the target after this purchase`. If nothing cuts the direct saving time by more than 3%, it says to just save. |

Purchases with a value under $500/hour, or no gain, are skipped (this does not apply to heist unlocks).

### Roadmap and cards
- The roadmap repeats the choice up to 6 times, adding each purchase to your properties and accumulating wait time.
- **Buy now** shows when `cash ≥ price + reserve`. It offers only the first item of a bundle.
- A missing prerequisite (First Dose, 10 Fooligan Jobs) is shown as the task to do first.
- **Play now** is the available job with the most money per minute. With the heists goal, unfinished heists come first.

## Known limitations
- Unticking a property removes its upgrades but not other items that depend on it (for example, Cocaine stays ticked without the Clubhouse, and earns nothing).
- The owned-properties total ignores discounts and the GTA+ reduction.
