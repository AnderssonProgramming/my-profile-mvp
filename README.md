# my-profile-mvp — Train. Code. Win.

The off-the-clock side of **Andersson David Sánchez Méndez**, in English and Spanish: [anderssonprogramming.github.io/my-profile-mvp](https://anderssonprogramming.github.io/my-profile-mvp/). The professional side (roles, projects, CVs) lives on the [portfolio](https://anderssonprogramming.github.io/).

## The athlete

Obsessed with sport in every possible way:

- **Football** as a kid: midfielder in a Real Madrid-affiliated team at Compensar, competing in several tournaments, with **swimming** classes at Compensar at the same time. Later, a **tennis** academy.
- **Basketball** for the last five years, the sport he plays all the time: learned the game at **EBM**, played the **Bogotá League** and **Cundinamarca** tournaments, and plays **power forward**, following his idol LeBron James.
- **Running:** the Bimbo half marathon in Bogotá in 2025.
- **Gym rat**, plus **HYROX** and **CrossFit**. Favourite lifts: bench press, 21s curls, back squat, leg press and quad extensions.
- **Dance**, any genre, salsa first; and **motorcycles**: a 2018 Honda CB190R today, a BMW G 310 GS or G 310 R next.
- **Next:** a professional HYROX event, a first triathlon, and the big dream: get as close to the NBA as he can, with his own foundations and shoe brand one day.

All of this lives in `src/copy.ts`, in both languages. No personal times or PRs until there are real ones.

## What's inside

| Section | What it does | Tech |
| --- | --- | --- |
| Loader | Shot-clock counter + curtain reveal | GSAP |
| Hero | Kinetic split-letter title, rotating roles, a holographic player card (POS · PF) and the shared Gaussian-point hero figure | Three.js · React Three Fiber · drei |
| The Shot | 450vh Apple-style pinned sequence: scrolling drives the ball through a full jump shot into a 3D hoop, with a 2K-style shot meter | GSAP ScrollTrigger · Lenis |
| Disciplines | Gym / HYROX / Basketball cards (favourite lifts, CrossFit and the pro-event goal, power forward) with 3D tilt, cursor-following glow and animated SVG art | CSS 3D · GSAP |
| HYROX | Horizontal pinned "race": 8 × 1 km runs + 8 stations, live distance and race clock | ScrollTrigger pin |
| Box score | 21.1 km, 8 sports, the 4 (power forward), 1% a day, as count-ups, plus a scroll-velocity marquee of every sport | GSAP |
| AI Coach | Webcam pose estimation that counts squats, curls and wall-ball presses, draws the skeleton and joint angle | MediaPipe Pose Landmarker (WASM/GPU) · optional Roboflow inference.js |
| Court Vision | A photo of him on the court, segmented by a Roboflow workflow at build time; hover a detection to isolate its mask | Roboflow (build time) · canvas |
| Shot Lab | Upload a jump-shot clip: the ball is detected in every frame and a least-squares fit gives release angle, speed and apex, all on the device | MediaPipe Object Detector |
| The Season | Scroll-drawn timeline of the sports story, from football at Compensar to the NBA dream | ScrollTrigger |
| Playbook | How he trains, as basketball plays with spotlight hover | CSS |
| The Court | Looping, muted clip of him playing (loads only near the section), then playable basketball with real ballistic + rim/backboard physics. Click/tap to shoot, moving-hoop mode, **Enter VR** with controllers and **AR mode** on supported devices | WebXR · @react-three/xr |
| Contact | Bouncing ball, rotating headline, magnetic buttons, copy-email | GSAP |

Also: English and Spanish (the choice is shared with the portfolio), cross-site view transitions to the portfolio, custom morphing cursor, magnetic buttons, film grain, smooth scroll, `prefers-reduced-motion` support, and responsive layouts down to 320px.

## Shared content and brand

Facts (name, location, email, links) are owned by the portfolio repo and synced into `src/content/profile.json` before every `dev` and `build` (`scripts/sync-content.mjs`: sibling checkout, then the published `https://anderssonprogramming.github.io/profile.json`, then the committed copy). `src/data.ts` reads them; every word on the page, in English and Spanish, is in `src/copy.ts`. Colours and type come from `src/brand-tokens.css`, a copy of the portfolio's `src/styles/brand-tokens.css`.

## Quality and testing

Every pull request and push to `main` runs the **Quality** workflow (`.github/workflows/quality.yml`):

| Check | Tool | What it guards |
|---|---|---|
| Content | Playwright (desktop + Pixel 7) | Every section renders; the season and playbook match `copy.ts`; no professional content; one link to the portfolio; English and Spanish (`?lang=es`, remembered); no overflow from 320 to 1920px; safe external links; the court clip stays muted and lazy |
| Motion | Playwright | Loader plays once per session; reduced motion skips the loader, smooth scroll, custom cursor and the court-vision scan |
| AI Coach | Playwright + Chrome's synthetic webcam | Camera starts, MediaPipe loads, exercises switch, camera stops and releases the stream |
| Shot Lab | Playwright + `node --test` | A clip is measured end to end; the detector model is still published; the arc fit (`tests/arc.test.ts`) |
| Resilience | Playwright | The hero figure renders at every quality tier, and the page survives a browser without WebGL |
| Accessibility | axe-core | WCAG 2.1 A/AA + best practices, whole page |
| Performance & SEO | Lighthouse CI | Accessibility 100, SEO 100, best practices ≥ 90, CLS ≤ 0.1 fail the build; performance is reported as a warning (`lighthouserc.json`) |

```bash
npm run build && npm test   # uses your installed Chrome
npm run test:unit           # shot-arc maths, Node's own runner
npm run lighthouse          # set CHROME_PATH if Chrome isn't found
```

There are no screenshot tests here on purpose: the WebGL stage and scroll-scrubbed scenes don't render pixel-identically, so baselines would only produce noise. The AI Coach test downloads the MediaPipe runtime and model from their CDNs, like the real page.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

### Optional: Roboflow object detection

The AI Coach always runs MediaPipe pose tracking. To also draw Roboflow detections (for example a basketball detector from Roboflow Universe), copy `.env.example` to `.env` and fill in:

```
VITE_ROBOFLOW_KEY=your_publishable_key
VITE_ROBOFLOW_MODEL=workspace/model-slug
```

### VR / AR

WebXR needs HTTPS (or localhost). Open the deployed site in a Quest / Vision Pro browser, scroll to **The Court**, press **Tip-off** and then **Enter VR**. On Android Chrome with ARCore, **AR mode** places the hoop in your room.
