# Nine Heavens: Trial of the Cloud Gate (九天云门试炼)

![Nine Heavens Cover Banner](assets/cover-banner.png)

An ancient Chinese mythological arcade mini-game designed for **Cloud9 × JetBrains: Sky's The Limit Hackathon — Category 3: Event Mini Game**.

Set atop a floating celestial *Bagua* sundial altar above the Nine Heavens (*Jiǔ Tiān*, 九天), players defend the **Central Jade Lantern** for **60 fast-paced, crowd-pleasing seconds**—deflecting telegraphed bronze seals back to lock the eight sky gates, slashing ink wraiths, claiming Tempest Talismans, and returning fire pearls against the **Azure Sky Dragon** climax.

> **100% Original IP & Zero External Assets:** All artwork is procedurally rendered on HTML5 Canvas 2D and SVG, and all audio (pentatonic *guzheng* chimes, temple drums, bronze gongs, silk slash whooshes) is synthesized in real time using the Web Audio API.

---

## Why It Fits a Live Esports Booth

- **Instant Pick-Up-and-Play:** No tutorial walls—golden sightline telegraphs and the dashed **Perfect Deflect** ring teach the core mechanic in under 3 seconds.
- **Short, Thrilling Rounds:** Default **60s Cloud Gate** mode cycles booth lines quickly, capped by a dramatic 15-second Azure Sky Dragon finale.
- **High Replayability & Arcade Leaderboard:** Combo multipliers, hitstop feedback, S+ to C ranking seals, local booth leaderboard (`localStorage`), 4-character arcade tag entry, and **CSV export** for booth tournaments.
- **Esports Performance Telemetry:** Post-round summary displays **Avg Reaction Time (ms)**, **Accuracy %**, **Perfect Deflects**, **Gates Sealed**, **Max Combo**, and **Estimated APM**.
- **Attract Mode & Multi-Input:** Live autonomous AI plays behind the title screen on idle monitors. Supports **Mouse**, **Keyboard-only**, and **Touch kiosks**.
- **Accessibility & Comfort:** Distinct enemy silhouettes + Hanzi markings alongside color cues, plus toggles for Audio Mute, Screen Shake, Reduced Motion, and Telemetry display.

---

## Controls

| Action | Mouse / Touch | Keyboard |
| --- | --- | --- |
| **Aim / Orbit** | Move cursor / touch | `A` / `D` or `←` / `→` |
| **Slash & Deflect** | Left Click / Tap | `Space` or `J` |
| **Cloud Step Dash** | Right Click | `Shift` or `K` |
| **Nine-Heaven Gale (Ultimate at 100% Qi)** | Middle Click / HUD Button | `Q`, `E`, or `F` |
| **Pause** | Pause Button | `P` or `Esc` |
| **Mute Audio** | Speaker Button | `M` |

---

## Game Entities & Mechanics

1. **Cinnabar Ember (火灵):** Swift fire spirit. Slash inside the dashed golden ring for a **Perfect Deflect** that fires a lightning bolt back to its gate.
2. **Bronze Seal (令):** Telegraphed straight-line strike from one of the 8 Bagua gates. Deflect it back to **Seal the Gate** for 7 seconds (`+300` bonus).
3. **Ink Wraith (煞):** Heavy armored wraith requiring 2 slashes—or a single **Perfect Deflect** shatter.
4. **Tempest Talisman (福):** Bonus jade charm. Slash or dash through it to restore **+1 Jade Flame**, trigger a brief time-slow blessing, and gain `+22 Qi`.
5. **Azure Sky Dragon (青龙) & Fire Pearls (珠):** Enters during the final 15 seconds of *60s Cloud Gate* (and periodically in *Endless Ascension*). Deflect its Fire Pearls straight back into its head to subdue it (`+1500` bonus).
6. **Nine-Heaven Gale (九天):** Full-arena calligraphic shockwave that clears threats, damages the Sky Dragon, and converts cleared projectiles into combo score.

---

## Project Structure

```text
nine-heavens-minigame/
├── index.html                 # Entry point & semantic overlays (HUD, title, results, leaderboard, guide, settings)
├── styles.css                 # Shan-Shui ink-wash + jade + antique gold responsive styling
├── assets/
│   ├── cover-banner.svg       # Devpost cover/thumbnail artwork (1200x675)
│   └── favicon.svg            # Celestial seal favicon
├── src/
│   ├── config.js              # Arena constants, ranks, modes, gates, palette & enemy definitions
│   ├── audio.js               # Procedural Web Audio API pentatonic synthesizer
│   ├── storage.js             # LocalStorage settings, booth leaderboard & CSV export
│   ├── simulation.js          # Decoupled game loop, physics, deflects, Sky Dragon boss & attract AI
│   ├── renderer.js            # Ink-wash Canvas 2D renderer, particles, dragon & calligraphy popups
│   └── main.js                # Input handlers, DOM bindings, HUD updates & animation loop
├── scripts/
│   ├── serve.mjs              # Zero-dependency local HTTP server
│   └── check.mjs              # Automated integrity, syntax & import checker
├── jsconfig.json              # WebStorm / JetBrains JS IntelliSense configuration
├── .editorconfig              # Cross-IDE formatting rules
├── DEVPOST_SUBMISSION.md      # Ready-to-copy Devpost pitch, video script & checklist
├── LICENSE                    # MIT License (OSI-approved)
└── package.json               # Convenience scripts (npm start / npm run check)
```

---

## Running Locally

Because the project has **zero external npm dependencies**, it runs almost anywhere:

### Option A — Built-in Node server (recommended)
```bash
npm start
```
Then open `http://127.0.0.1:4173` in your browser.

### Option B — Python HTTP server
```bash
python -m http.server 4173
```

### Option C — JetBrains WebStorm / Rider / IntelliJ IDEA
1. Open this folder directly in **WebStorm** (free for non-commercial use), **IntelliJ IDEA**, or **Rider**.
2. Pre-configured run configurations in `.idea/runConfigurations/` appear automatically:
   - **Start Nine Heavens** (runs `npm start` on `http://127.0.0.1:4173`)
   - **Check Project Integrity** (runs `npm run check`)
3. Use built-in JS inspections and debugger breakpoints in `src/simulation.js` to iterate and test.

> **JetBrains WebStorm Verified:** Inspected with **JetBrains WebStorm 2026.3.2 (build `WS-263.9005.87`)** using the **Project Default** profile (`inspect.bat`) — resolved all 5 findings (`DuplicatedCode`, `JSUnusedGlobalSymbols`, `JSUnresolvedReference`, `GrazieInspection`) and re-ran to **0 inspection problems**.

---

## Validation

Run the bundled syntax, import graph, and submission-asset check:

```bash
npm run check
```

---

## Deployment (Live Demo URL for Devpost)

- **GitHub Pages:** Push this repo to a public GitHub repository → **Settings → Pages → Deploy from branch (`main`, `/ (root)`)**. No build step required!
- **Netlify / Cloudflare Pages / Vercel:** Drag-and-drop the folder or connect the repo with publish directory `.` and no build command.

---

## License

Released under the [MIT License](LICENSE).
