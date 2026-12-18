# AGENTS.md — start here

> **한국어 요약.** 이 파일은 어떤 AI 코딩 도구(Claude Code, Codex/ChatGPT, Cursor, 로컬 모델 등)든 이 저장소에서 작업을 이어받을 때 맨 먼저 읽는 안내서입니다. 프로젝트가 무엇인지, 명령어, 절대 깨면 안 되는 규칙(같은 번호 = 같은 세계), 작업 순서(재고 → 실패하는 테스트 → 고침 → 전체 테스트·타입·빌드 → `main`에 커밋 → 푸시 → 배포 확인 → 라이브에서 다시 확인), 그리고 주인이 일하는 방식이 적혀 있습니다. 더 깊은 내용은 `docs/agent/`에 있습니다. 작업을 마치면 맨 아래 **Current state**를 갱신해 주세요.

WorldMaker is a procedural fantasy world map generator for novelists and tabletop game masters: continents, realms, towns, 500 years of simulated history, a medieval plan of every town, Korean/English, and exports (PNG, SVG, a region crop, JSON, a Markdown gazetteer). Live at <https://kutanxx.github.io/WorldMaker/>; GitHub Pages redeploys on every push to `main`.

It was built by its owner directing an AI agent (Claude Code wrote the code). Whoever picks it up next is expected to work the same way: the owner decides, the agent measures, builds, proves and ships.

## Commands

```sh
npm ci                 # install (Node 24; vitest 5 needs Node >= 22.12)
npm run dev            # Vite dev server
npm test               # full vitest suite: ~1,590 tests, ~4 minutes; many tests generate whole worlds
npx vitest run src/ui/fold.test.ts   # one file
npx tsc --noEmit       # typecheck (noUnusedLocals/Parameters are on: an unused import fails CI)
npm run build          # tsc --noEmit && vite build -> dist/ (prints the map-XXXX.js bundle name)
npm audit              # was 0 on 2026-12-11; keep it there
```

CI (`.github/workflows/deploy.yml`) runs `npm ci`, the whole suite, then the build, then deploys `dist/` to Pages. A red test means nothing ships.

## Layout

- `index.html` → `src/landing.ts` (front page: make a world, today's world). `map.html` → `src/main.ts` (the map tool). Vite multi-page app (`vite.config.ts`).
- `src/engine/` — pure, DOM-free generation: heightmap, biomes, rivers, cultures and names, realms and provinces, roads and sea routes, the history simulation (`historySim.ts`, a Turchin-style cohesion model, 50 steps × 10 years), town plans (`city.ts`, `city/`), the deterministic maths (`dmath.ts`) and world/plate fingerprints (`fingerprint.ts`).
- `src/ui/` — SVG rendering and the page: `app.ts` (the map screen), `renderer.ts`, `timeline.ts`, `fold.ts`, the export modules, `i18n.ts` (all UI strings, ko + en), the sepia and ink styles.
- `src/theme.css` — the whole stylesheet. Several tests read it and assert on its rules.
- `docs/superpowers/specs/` and `plans/` — the design note and plan of each feature, named by date.
- `docs/agent/` — the working notes this project kept (see *Deeper reading*).

## Rules that must not break

1. **The same number is always the same world.** A world is computed from its seed, and a shared link must open the same map, history and town plans for everyone, in every browser, after every update. Guards: golden hashes in `src/engine/world.test.ts`, the "simulateHistory golden anchor" in `src/engine/history.test.ts`, and "a plate is the same plate, byte for byte" in `src/engine/city.test.ts`.
   - A new generation feature draws from its **own** rng stream (`deriveSeed(seed, SALT)`; plates use `plateSeed`) and reads existing arrays, so nothing else moves. The salts in use are listed in `docs/agent/project-notes.md`.
   - Engine code uses `dmath` (sin, cos, atan2, exp, log, pow…), never `Math.sin` and friends: browsers disagree on their last digits and the town plans came out different in Chrome, Firefox and Node until this was fixed.
   - If a change is meant to move generated output, prove what moved (an A/B hash over worlds 1–12 against the old code) and re-pin the anchor in the same commit, saying what it was allowed to move. Re-pinning is the last resort, not the first step.
2. **Tests first.** Write the failing test, watch it fail, then fix. A test that passes the moment it is written is broken on purpose once to see it go red. When an old test breaks, read what it was protecting before changing it.
3. **Line endings.** Many files here are CRLF (git `core.autocrlf=true` on the owner's Windows machine). Keep each file's existing line endings. Do not use `sed -i` from Git Bash on them: it strips the CRs.
4. **Repo language is English**: commit messages, code comments, test names. Comments explain *why*, often with the measurement that decided it; keep that habit.
5. **Build target is pinned** in `vite.config.ts` to what Vite 5 built for (es2020, Safari 14…). Vite 8's default would quietly drop older browsers; a tooling change must not decide that.
6. **Test timeout is 120 s** (`vitest.config.ts`). Vitest 4+ fails a synchronous test after the fact when it ran past its limit, and the world-generating tests take 5–10 s each under load. Do not add per-test limits below that.

## How work is done here

1. Start from what the owner saw. Their reports ("이상해", "위치가 안 맞아", "이질적이야") have been right every time, once about a 1.8 px offset. Treat the report as correct and measure it; do not argue.
2. **Measure before fixing.** Measuring keeps overturning the premise. Report numbers ("226 elements match", "0 overlaps"), not "fixed".
3. **New features: research → self-critique → propose.** Look at how comparable tools solve it (Azgaar's Fantasy Map Generator, Watabou, Inkarnate…), argue against your own idea, then bring the owner a short set of options with your recommendation and what each costs. Often a mock-up of the real page decides it fastest.
4. Fix → full suite + `tsc` + build → commit straight to `main` → push → wait for CI and the deploy (about 7 minutes; poll until the live `map-XXXX.js` equals your build's) → **check again on the live site** → update *Current state* below.
5. After "fixed", look at the same spot again: one button once had three layers of defect (order → flex centring → line-height).
6. Measurements lie in known ways (hidden elements collapse to 0×0 at the origin, compare fixed seeds 1–12 never random ones, nodes go stale after a re-render…). See `docs/agent/verification.md`.

## How the owner works

- Speaks **Korean**; answer in Korean. Plain words, no jargon dumps.
- **Desktop-first.** The site is not a phone product ("휴대폰용은 아닌데"). Never ask for a phone check; do not add phone-only polish unless they raise it.
- Short approvals mean the whole job, end to end: "해줘", "응 해줘", "그렇게 해" = measure → test → fix → full checks → commit on `main` → push → deploy → re-check live → report.
- "다 해야 해?" means triage: *really visible / cheap to fold in / skip*, with a recommendation. "어떻게 할래?" means give your recommendation, not a menu.
- "다 된 거야?" wants a census of what is done and what is not, never a bare yes.
- They often probe a design with a question ("이 버튼은 왜 있어?"). Answer with a measurement.
- They usually take the recommendation and sometimes pick another option; follow their pick and say in numbers what it costs.
- Writing in their name (portfolio, README) must not read as AI-written: plain prose in the order things happened, few bold words, no slogans, real moments only, never invented anecdotes.

## Do not reopen without new numbers

These were measured and closed; the reasons are in `docs/agent/backlog.md` (section C) and `docs/agent/project-notes.md`:

- the game/play mode (five versions were built and deleted; do not propose games again);
- biome "confetti" fragmentation, a minimum town spacing, black-and-white town plans, more named rivers, a one-row toolbar on narrow screens;
- feature ideas the owner already passed over (travel itineraries, history pinned to places, timeline video, hex grid, trade goods): mention in one line only if asked.

**Reserved for the owner:** playback speed control for ▶ (×1/×2/×4 in `src/ui/timeline.ts`) is the owner's own study task, to build by hand. Do not implement it, even when clearing small backlog items; ask first.

## Deeper reading (`docs/agent/`)

- `project-notes.md` — architecture and conventions, every rng stream and salt, the feature ledger (each entry names its spec in `docs/superpowers/`), and the long **GOTCHAS** list. Read before rebuilding anything.
- `verification.md` — how to check work in a browser and in Node, the traps that make a measurement lie, deploy checks. Written for Claude Code's tools; the traps apply to any tool.
- `backlog.md` (Korean) — the whole running log: the state at the end of each session, how work is done here, the priority list, feature proposals and the owner's choices, the closed items, and each shipped entry since 2026-10-08 with what was measured and what was rejected.
- `owner-working-style.md` — the long version of *How the owner works*, with the moments each rule came from.
- `research-first.md` — the research → self-critique → propose rule and why.
- `archive-shipped.md`, `archive-games.md` — older history (shipped work to 2026-10-08; the deleted game era). Look things up only.

These were exported from Claude Code's private notes on 2026-12-19. From now on the repository is the record: keep *Current state* below and `backlog.md` up to date in git.

`.claude/probes/` holds the Node probes that census every town plan of worlds 1–12, the A/B runner (`run.sh`), the headless-Edge shooting scripts and the mock pages (`out/*.html`); its `README.md` lists each probe, its baseline numbers and how to run it. What the probes produce (`out/`, `rev/`) is not committed.

## Current state

Update this section at the end of every working session: date, commit, what changed, what is left.

- **2026-12-19** — `main` = `origin/main` = live. Added this file and `docs/agent/` so any agent can continue the work, then put the full working notes and the probe scripts in git too, so nothing lives only on the owner's PC.
- **2026-12-11** — QA pass and clean-up (233 unused lines removed), two accessibility fixes (the year slider's spoken value; the folding sections' titles are real `<h2>` headings around their buttons), Vite 5 → 8 and Vitest 2 → 5 (`npm audit` 10 → 0, CI on Node 24). 1,589 tests pass. The site was measured unchanged against the previous live build.
- **Open, none urgent**: jsdom stays at 24 (jsdom 31 needs Node 24.15+, and `vitest.setup.ts` reaches into jsdom 24's nwsapi internals); raise it with the next Node upgrade. Feature candidates and their trade-offs are in `docs/agent/backlog.md` (sections A, D, E).
