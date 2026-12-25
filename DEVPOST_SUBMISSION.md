# Devpost Submission Kit — Cloud9 × JetBrains: Sky's The Limit Hackathon

Ready-to-paste copy, verified hackathon details, media assets, and checklist for **Category 3: Event Mini Game** on [cloud9.devpost.com](https://cloud9.devpost.com/).

---

## 1. Verified Hackathon Details (Fetched from Devpost)

- **Hackathon:** Cloud9 × JetBrains: Sky's The Limit Hackathon
- **Track:** Category 3 — **Event Mini Game**
- **Submission Deadline:** **January 12, 2027 (11:00 am Pacific Time)**
- **Judging Period:** January 27, 2027 (3:00 pm PT) – February 3, 2027 (3:00 pm PT)
- **Winners Announced:** On or around February 8, 2027 (12:00 pm PT)
- **Equally Weighted Judging Criteria:**
  1. **Technological Implementation** — Thorough, genuine use of JetBrains tools and working non-trivial implementation
  2. **Design** — Complete, coherent product experience (not just a tech proof of concept)
  3. **Potential Impact** — Credible real-audience fit (fans at a Cloud9 / JetBrains live event booth)
  4. **Quality of the Idea** — Creativity and originality
  5. **Presentation** — Clear end-to-end video demo and easy-to-follow write-up
- **Eligible JetBrains Tools:** JetBrains IDEs (*WebStorm, Rider, IntelliJ IDEA, PyCharm, DataGrip*, etc.), **JetBrains Air**, or **JetBrains Junie**.
- **Required Deliverables:**
  - Public code repository (GitHub / GitLab / Bitbucket) with an **OSI-approved open-source license** (`LICENSE` — MIT included)
  - Working demo / playable URL
  - Public demo video (**under 3 minutes**, YouTube / Vimeo / Facebook Video)
  - Complete Devpost write-up describing how the project works and which **JetBrains tool(s)** you actually used
  - Optional bonus track: **AI-Powered Workflow Story** (if you also use JetBrains Air or Junie)

---

## 2. Project Metadata (Copy-Paste)

- **Project Name:** `Nine Heavens: Trial of the Cloud Gate`
- **Elevator Pitch / Tagline:** `An ancient Chinese mythological 60-second deflection arena built for live esports booths—featuring an Azure Sky Dragon finale, pentatonic Web Audio, and instant arcade leaderboards.`
- **Category / Track:** `Category 3: Event Mini Game`
- **Open-Source License:** `MIT` (see `LICENSE`)
- **Thumbnail / Cover Image:** Upload `assets/cover-banner.png` (1200×675 PNG)
- **Gallery Screenshots:** Upload `assets/screenshot-title.png` (plus 1–2 extra gameplay shots you capture while playing/recording the Azure Sky Dragon finale!)

---

## 3. Ready-to-Paste Devpost Story

### Inspiration
The hackathon theme *"Sky's The Limit"* immediately reminded us of the ancient Chinese cosmological concept of the **Nine Heavens (*Jiǔ Tiān*, 九天)**—celestial realms layered high above the clouds. We wanted to build an event booth mini-game that feels **instantly iconic, fast to learn, and electric to watch from a crowd**, fusing classic *Shan-Shui* ink-wash mountain aesthetics with crisp esports reaction-game juice.

### What It Does
**Nine Heavens: Trial of the Cloud Gate** is a browser-based, zero-dependency 60-second reaction and deflection mini-game designed for live Cloud9 & JetBrains event booths:

- **Guard the Jade Lantern** on a rotating *Bagua* sundial altar surrounded by 8 cardinal Cloud Gates.
- **Deflect & Seal:** Slashing enemies inside the golden sweet-spot ring triggers **Perfect Deflects** with hitstop, bell chimes, bonus Qi, and reflected bolts. Returning a telegraphed **Bronze Seal** back to its origin locks that gate for 7 seconds (`+300` pts).
- **Tempest Talismans:** Claim floating jade charms to restore a lost Flame, slow time momentarily, and charge the **Nine-Heaven Gale** ultimate (`Q` / `E` / `F`).
- **Azure Sky Dragon Finale:** In the final 15 seconds, a procedural serpentine **Azure Sky Dragon** coils around the sky altar launching Fire Pearls—deflect them back into its head to subdue it for a `+1500` crowd-pleasing bonus!
- **Booth-Ready Operations:** Includes an autonomous **Attract Mode AI** for idle kiosk screens, **two modes** (*60s Cloud Gate* and *Endless Ascension*), **esports post-round telemetry** (avg reaction ms, accuracy %, perfect deflects, gates sealed, estimated APM), **local arcade leaderboard** with 4-letter tag entry + **CSV export**, and accessibility toggles (Audio Mute, Screen Shake, Reduced Motion).

### How We Built It
- **HTML5 Canvas 2D Engine (`src/simulation.js` & `src/renderer.js`):** Clean separation between simulation physics/state and ink-wash procedural rendering, keeping 60 FPS smooth even on booth laptops and tablets.
- **Procedural Web Audio Synthesizer (`src/audio.js`):** Synthesizes Chinese pentatonic (*guzheng*-style) combo chimes, temple war drums, bronze gongs, silk slash whooshes, and bell rings directly in the browser with zero external audio files.
- **Zero-Dependency Static Architecture:** No bundler required—runs offline via `npm start`, Python, or any static host (GitHub Pages / Netlify).
- **JetBrains Tooling:** Built, verified, and inspected using **JetBrains WebStorm 2026.3.2 (build `WS-263.9005.87`)**:
  - Added project run configurations (`.idea/runConfigurations/Start_Nine_Heavens.xml` and `Check_Project.xml`) plus `jsconfig.json` and `.editorconfig`.
  - Ran WebStorm's headless code analyzer (`inspect.bat` with the **Project Default** profile) across `src/`.
  - Resolved all 5 initial findings reported by WebStorm: extracted a `_clearPools()` helper to remove duplicated pool resets (`DuplicatedCode` in `src/simulation.js`), wired `GAME_META` to drive `document.title` (`JSUnusedGlobalSymbols` in `src/config.js`), surfaced `waveLevel` in `getSummary()` and the Endless mode HUD (`JSUnusedGlobalSymbols` in `src/simulation.js`), fixed the legacy `webkitAudioContext` lookup (`JSUnresolvedReference` in `src/audio.js`), and polished two comment phrases (`GrazieInspection` in `src/simulation.js` and `src/renderer.js`).
  - Re-ran WebStorm `inspect.bat` — finished with **exit code 0 and zero inspection problems**.

### Challenges We Ran Into
- Balancing **booth accessibility vs. skill ceiling**: New players need instant clarity (solved with golden sightline telegraphs and a subtle dashed Perfect Deflect ring), while returning fans want mastery (rewarded through escalating pentatonic combo multipliers, gate sealing, and Dragon Pearl returns).
- Making **visuals & audio cohesive without copyrighted assets**: Built all ink-wash mountain layers, Bagua altar markings, curved-eave Cloud Gates, serpentine dragon geometry, and pentatonic Web Audio sound design procedurally from scratch.
- Tuning **impact feel ("juice")**: Implemented short hitstop micro-freezes (22–65ms), silk slash arcs, fading ink splatters, dash afterimages, and input buffering so every deflect feels crisp and responsive.

### Accomplishments We're Proud Of
- Zero-dependency, instant-loading booth experience with **Attract Mode**, **multi-input support** (Mouse, Keyboard, Touch), and **CSV-exportable tournament leaderboards**.
- Fully original ancient Chinese mythological IP that naturally ties into the *"Cloud9 / Sky's The Limit"* motif with zero third-party licensing risks.
- Built-in esports telemetry (reaction time ms, accuracy, APM, perfect deflect rate) giving competitive fans bragging rights beyond raw score.

### What's Next
- Online global booth leaderboard synced across multiple event stations (e.g., Cloud9 LCS/VCT kiosks).
- Optional **GRID esports data integration**: dynamic daily "Boss Trial" speed/tempo presets driven by real match pacing statistics.
- Local 2-player co-op / head-to-head split-altar showdown mode for live booth brackets.
- Gamepad support for arcade cabinets.

---

## 4. Demo Video Script (Target: 2m 15s – 2m 35s, strictly under 3:00!)

| Time | Visual | Narration / On-Screen Text |
| --- | --- | --- |
| **0:00–0:20** | Full-screen live **Attract Mode** on title screen | *"Hi! For Category 3: Event Mini Game, we built **Nine Heavens: Trial of the Cloud Gate**—an ancient Chinese mythological 60-second arcade mini-game inspired by the Nine Heavens above the clouds."* |
| **0:20–0:45** | Click **ENTER THE TRIAL**. Aim with mouse, slash embers, hit a **Perfect Deflect** on a Bronze Seal to **Seal a Gate**. | *"Controls take two seconds to learn: aim around the Bagua altar, slash to deflect inside the golden ring, and dash with Cloud Step. Deflecting Bronze Seals back locks the gate for bonus points and combo."* |
| **0:45–1:15** | Claim a **Tempest Talisman** (slow-mo shimmer) and trigger **Nine-Heaven Gale** (`Q`/`E`) clearing enemies. | *"Every hit plays an ascending pentatonic guzheng note synthesized in real time via Web Audio. Fill your Qi ring to unleash Nine-Heaven Gale—a full-arena shockwave."* |
| **1:15–1:45** | Show the **Azure Sky Dragon** entering in the final 15s; deflect Fire Pearls back to subdue it! | *"The final 15 seconds bring the Azure Sky Dragon finale. Return its Fire Pearls straight into its head for massive crowd-pleasing bonus points."* |
| **1:45–2:10** | Show **Results Screen** (rank seal + telemetry + Arcade Tag entry) and **Leaderboard** + **CSV Export**. | *"After 60 seconds, booth players get their Rank seal, reaction-time ms, accuracy, and APM—then log their arcade tag onto the local leaderboard, with CSV export for event tournaments."* |
| **2:10–2:35** | Briefly show project open in **JetBrains WebStorm 2026.3.2** with the pre-configured run configs + `Check Project Integrity` passing. | *"Built as a clean, zero-dependency, MIT-licensed HTML5 Canvas project inspected and verified with zero warnings in JetBrains WebStorm 2026.3.2. Open the live link to try beating our score!"* |

---

## 5. Final 4-Step Submission Checklist

1. **Optional extra polish in WebStorm (already verified!):**
   - **JetBrains WebStorm 2026.3.2 (`WS-263.9005.87`)** is installed and already ran a clean zero-issue inspection pass on this repo (documented above). You can open `d:\nine-heavens-minigame` in WebStorm anytime to launch the **Start Nine Heavens** or **Check Project Integrity** run configs during your demo video!
2. **Push the pre-initialized Git repo to GitHub:**
   ```bash
   git remote add origin https://github.com/<your-username>/nine-heavens-minigame.git
   git push -u origin main
   ```
   Then enable **GitHub Pages** (`Settings → Pages → Deploy from branch → main / (root)`) to get your live playable demo URL.
3. **Record & upload your <3-minute demo video** to YouTube/Vimeo (use the script above).
4. **Submit on [cloud9.devpost.com](https://cloud9.devpost.com/)** before **Jan 12, 2027, 11:00 am PT**, attaching `assets/cover-banner.png`, `assets/screenshot-title.png`, your live Pages URL, your public repo URL, and your video link.
