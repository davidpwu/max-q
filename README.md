# Max Q

A mechanical and aerospace engineering playground that runs in the browser. It teaches degree-level engineering to curious people with no background: guess first, play with a live model, then follow the derivation and solve problems.

- **Live page:** https://claude.ai/artifact/QXeSW6zhSAkeAGL8KRwAQi (public, hosted as a Claude artifact)
- **What's in it:** 21 topics, plus three 3D pages: a rocket launch, a tower catch and a robot arm
- **Built with:** plain HTML, CSS and JavaScript. No framework, no build step, no packages to install

The name comes from "max q", the moment in a launch when the air pushes hardest on the rocket.

## Start here

You need [Node.js](https://nodejs.org) 18 or later, and only for the preview server and the tests.

```bash
node serve.js
```

Open http://localhost:8765. In a second terminal, run the tests (about 20 seconds):

```bash
node tests/run.js
```

The page needs an internet connection for two things: Three.js r128 from cdnjs, which loads only when someone opens a 3D page, and the B612 font from Google Fonts.

## Who it's for, and the rules that follow

The owner chose the audience, the depth, the finished topic list and the colors. The rest are working rules that grew out of those. Check with the owner before changing any of them.

- **Accessible and still advanced.** Front-page questions and lessons use everyday words. The derivations and advanced problems stay at university level. Don't water down one end to serve the other.
- **Surprise over coverage.** Each topic opens with a question that makes someone think "wait, really?"
- **The topic list is finished.** The owner asked for it to match a Princeton mechanical and aerospace degree, and the comparison is below. Improve what's there before adding more. General physics, chemistry and biology were considered and left out.
- **Use Oxford commas** on the page: "beams, wings, and orbits".
- **Not green.** The owner doesn't want it to look like Due Back, a separate project of theirs. The look is blue graph paper, or a navy blueprint in dark mode.
- **Red means something.** It marks loads, forces, limits and the point being controlled. Don't use it as decoration. The exception is temperature shading.
- **Be honest about limits.** Every page has a "Where it stops working" section. If you simplify something, say so there.
- **No personal details and no real company branding** on the page. The ships are original designs with typical numbers. The one exception, at the owner’s request: the About page says it was made by someone with a degree in Mechanical and Aerospace Engineering.

## How it compares with a degree

Compared in December 2026 with [Princeton's published requirements](https://ua.princeton.edu/fields-study/departmental-majors-degree-bachelor-science-engineering/mechanical-and-aerospace) and its course titles and descriptions, not with syllabi or problem sets.

| Course | Topics here |
|---|---|
| MAE 206 Dynamics | `rotation`, `vibration` |
| MAE 221 Thermodynamics | `cycles`, `heatpump` |
| MAE 222 Fluids | `fluids`, `nozzle` |
| MAE 223 Solids | `beams`, `stress`, `columns` |
| MAE 305 Engineering math | `ode` |
| MAE 324 Materials | `materials`, `micro` |
| MAE 433 Control | `control`, `vibration`, robot arm |
| Aerospace choices (331, 335, 341, 342, 426, 427) | `wings`, `stability`, `shock`, `nozzle`, `orbits`, `satellite`, `cycles`, launch, catch |
| Mechanical choices | `machine`, `heat`, `fluids` |

**Thin or missing:** root locus, Nyquist plots and state space; finite elements; combustion chemistry; open-channel flow; viscoelasticity; microcontrollers. **Can't be done in an app:** labs (224), design and manufacturing projects (321, 322) and the thesis.

## What each file does

| File | What it holds |
|---|---|
| `index.html` | All the page text, the styles, the menu, the front page, and one `<section id="v-...">` per page |
| `math.js` | Every formula and model, the material data, all practice problems (`SKILLS`) and the review schedule. It never touches the page, so it can be tested in Node |
| `app.js` | Settings and sliders for each topic, the drawings (`DRAW`), lessons, quizzes, saved progress and page switching |
| `lessons.js` | The four guess-first questions for each topic |
| `deep.js` | The seven-step derivations |
| `symbols.js` | What every letter means, each recap equation in words, and the live numbers under it |
| `launchsim.js` | Rocket launch physics, with no graphics |
| `launch.js` | Launch page: controls, messages, sound and debrief |
| `scene.js` | The 3D world for the launch. Its sky, sea, smoke and flames are shared with the catch |
| `catchsim.js` | Tower catch physics, autopilot and steering help, with no graphics |
| `catchscene.js` | The 3D ship, tower and arms. Extends `LaunchScene` from `scene.js` |
| `catch.js` | Catch page: controls, messages, sound and debrief |
| `armsim.js` | Robot arm physics: joint angles, motor torques, the controller and the paths it follows. No graphics |
| `armscene.js` | The 3D arm and workshop. Separate from `scene.js` |
| `arm.js` | Robot arm page: dragging, jobs, tuning and messages |
| `serve.js` | Local preview server. Not published |
| `build.js`, `site/` | Make the website version in `dist/`: link preview, icon, not-found page. Not used by the Claude version |
| `tests/` | The tests. Not published |

The scripts are ordinary `<script>` tags that share global names, so their order at the bottom of `index.html` matters.

## How a topic works

Each topic has a short id, and everything is found by that id.

| Menu name | id | | Menu name | id |
|---|---|---|---|---|
| Beams | `beams` | | Engine cycles | `cycles` |
| Stress | `stress` | | Heat pumps | `heatpump` |
| Columns and shafts | `columns` | | Pumps and pipes | `fluids` |
| Thin walls | `thinwall` | | Heat transfer | `heat` |
| Materials | `materials` | | Bolts and gears | `machine` |
| Inside metals | `micro` | | Rotation | `rotation` |
| Wings | `wings` | | Resonance | `vibration` |
| Aircraft stability | `stability` | | Control | `control` |
| Nozzles | `nozzle` | | Differential equations | `ode` |
| Shock waves | `shock` | | | |
| Orbits | `orbits` | | | |
| Spacecraft | `satellite` | | | |

The pieces of a topic:

1. **Model** in `math.js`: a function that takes the slider values and returns results.
2. **`START`, `CONTROLS`, `PRESETS`** in `app.js`: starting values, sliders and example buttons. Slider keys must be unique across *all* topics, because they become element ids. `PLAY` is optional and adds an animation button, which needs a slider that runs from 0 to 100.
3. **`DRAW.<id>(svg, W)`** in `app.js`: draws the picture as SVG, fills the readouts with `outs()` and checks the challenge with `task()`. `W` is the available width, and panels stack below 560.
4. **Lesson** in `lessons.js`: four questions. `from` and `to` are changes to `START`. The model glides from one to the other when someone answers.
5. **Derivation** in `deep.js`: seven steps, each with a plain-language reason and the math.
   **Letters** in `symbols.js`: every letter in an equation, derivation or problem needs a meaning and a unit, and every recap equation needs words plus live numbers (`now`) or a fixed example (`eg`). Don't use one letter for two things on the same page. `tests/symbols.js` fails if anything is missing or a live number disagrees with the model.
6. **Problems** in `math.js` under `SKILLS`: at least three basic problems and one advanced (`adv: 1`). Each generates new numbers and returns the question, answer, hint and worked steps.
7. **Page section, front-page tile and menu link** in `index.html`.

**Watch out for id clashes.** `app.js` builds ids for every slider as `r-<key>` and `n-<key>`, so never use those prefixes in `index.html`. The test checks for this.

Drop-down menus: add an entry to `MENUS` in `app.js`. Older topics wire theirs by hand in `show()` and `controls()`.

`vibration` and `shock` are good ones to copy. They use the shared chart helpers `board()`, `plot()` and `nice()`. The Topics menu also sets the order of the skills on the Review page. `tests/structure.js` tells you if you forget a piece.

## The 3D pages

- **The physics and the graphics are separate.** The simulators run without a screen, which is how the tests fly them. Nothing in a scene file changes the flight.
- **Slow devices:** `tune()` in `scene.js` watches the frame time and steps down through `LEVELS`, lowering resolution and smoke. Phones start one level down.
- **Testing in the browser console:** `Launch._`, `Catch._` and `Arm._` expose the state (`s`), the scene (`sc`) and `run(seconds)`, which moves the flight forward. For example, `for (let i = 0; i < 90; i++) Catch._.run(1/30)` skips ahead three seconds.
- **The catch steering is tuned.** The numbers in `CV.K` (autopilot) and `CV.M` (hand steering) came from an automated search. If you change the ship's mass, thrust or size, expect to retune them. `tests/flights.js` checks all 315 combinations of fuel, wind and starting drift.
- **The robot arm** steps its physics at exactly 1 ms, because the controller's 20 ms delay is counted in steps. Its lesson uses the shared guided-lesson code, through `Arm.pose()`. If you change its masses, delay or gains, `tests/robot-arm.js` checks that the lesson's numbers are still true and the challenge can still be won.

## Saved progress

Progress is saved in the browser first, under these `localStorage` keys: `eng-refresher-v1` (topics and problems), `maxq-launch`, `maxq-catch` and `maxq-arm`. **Don't rename them, or change the `id` of an existing problem.** That would erase people's progress.

On claude.ai, `connect()` in `app.js` also saves problem results to the artifact's database, under `data/users/<user id>/<problem id>`, for people who are signed in. Everywhere else that step is skipped, and everything else still works.

## Testing

`node tests/run.js` runs everything at once. You can also run one file, such as `node tests/flights.js`.

| Test | What it checks |
|---|---|
| `structure` | Every topic has all its pieces, no id is used twice, and nothing the host blocks is used |
| `flights` | Both simulators, including the autopilots, hand flying and the ways to fail |
| `basics`, `cycles-control`, `materials`, `advanced`, `lessons` | Known values, plus a comparison with saved output in `tests/snapshots` |
| `robot-arm` | The arm's motion against a separate derivation, its lesson, its challenge and its problems |
| `core-topics` | The seven topics added for the degree comparison, checked against simulations, published tables and separate solutions |
| `website-build` | The website version has the right files, unchanged scripts, and nothing that only works on Claude |
| The rest | Practice problems recalculated from their wording by a separate method, with random numbers each time |

If you change a model on purpose, the snapshot tests will fail and show what moved. Check that the change is right, then run `node tests/run.js --update`.

**When you add a problem, add a separate check for it.** Solve it a different way from the code that made it. This has caught real mistakes, including a rocket with negative thrust and a heat exchanger that couldn't exist.

The tests don't check whether the wording makes sense. Read new text as a newcomer would, and check that every group heading is true of everything under it.

The tests don't cover how the page looks either. After a visual change, check it at about 390, 720 and 1200 pixels wide, in light and dark mode, and try all three 3D pages.

## Publishing

The live page is a Claude artifact, and only its owner's Claude account can update it or change who can see it. **It's public, so an update reaches everyone straight away.**

With Claude: open this folder in Claude Code, signed in to the owner's account, and ask it to update the artifact at the link above. Details it will need:

- Artifact id (slug): `be899347-40b3-4993-8594-77b1b79cc713`
- Publish `index.html` and the 13 `.js` files in the table above. Leave out `serve.js`, `build.js`, `site/`, `tests/`, `README.md` and `CLAUDE.md`.
- Get the current version first, and base the update on it. If the live version isn't the one you last published, look at what changed before replacing it.

**Limits on that host:** scripts can come only from the page itself, cdnjs, jsdelivr or unpkg. Images from other sites are blocked, and so are `alert`, `confirm` and `prompt`. The `claude:search` description in `index.html` must be true and under 600 characters.

**On its own website:** `node build.js https://the-address` writes `dist/`, which works on any static web host. It adds a link preview and icon, tags each script with a version so visitors never mix old and new files, and removes the one sentence about Claude accounts. Progress is then saved only in each person's browser.

For Cloudflare Pages, connect the GitHub repository with build command `node build.js`, output folder `dist`, and an environment variable `SITE_URL` set to the site's address. After that, every push to `main` updates the site. Don't host it on the same Render account as Due Back: free hosting limits are shared, and a busy day here could affect the alerts there.

## What's known to be unfinished

**Not tested**
- On a real phone. Only phone-sized windows on a Mac have been tried.
- Dragging the robot arm's red ball with a finger. The code for it is there, but only a mouse has been tried.
- How the engine sound comes across.
- Saving progress to a Claude account, from start to finish.

**Numbers entered from memory.** They're typical textbook values, but nobody has checked them against a source:
- Fracture toughness for all materials, and the carbon/epoxy and heat-treated 4340 steel figures
- Bolt strengths and gear tooth (Lewis) factors
- The heat sink airflow formula
- Satellite paint, solar panel and battery figures
- The refrigerant's fitted properties, the steel phase map and the carbon diffusion figures
- The published shock and refrigerant values used as references in `tests/core-topics.js`

**Simplifications** are listed on each page under "Where it stops working".

Accounts, badges and streaks were left out on purpose. They're a lot of work and don't help anyone learn the material.

## Ideas that were discussed but not built

- Watch a few people use it without helping them, and fix where they get stuck. **Do this first.**
- An AI helper that explains a derivation step another way. The host allows it, but it uses each visitor's own Claude account, so the page must work fully without it
- A way for visitors to report mistakes. The About page only asks them to tell whoever shared the link
- A switch to feet, pounds and mph
- Short stories of real failures, such as the Tacoma Narrows Bridge or the de Havilland Comet
- Shareable "beat my design" links
- A bridge-breaking game, and a paper-plane lab

## License

None has been chosen, so by default nobody else has permission to reuse the code. The owner should add a license before inviting outside contributors.
