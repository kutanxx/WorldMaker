# Verification: what a measurement can and cannot tell you

> Exported on 2026-12-19 from the working notes the project kept while it was built with Claude Code.
> Read `AGENTS.md` at the repo root first. Hashes, bundle names and counts are as of the date in each entry; re-measure before relying on one.

> Written for Claude Code's tools (an in-app browser pane, headless Edge/Firefox, a Bash tool on Windows). The traps in a measurement apply to any tool; the tool names may not.

Everything below was measured in this project, not assumed. First written 2026-09-11; consolidated
2026-09-23 (duplicates merged); extended by every session since, last 2026-10-08.

## What the phone mode IS

**Chrome DevTools device emulation with touch events switched OFF.** Measured 2026-09-14 at
390x844 (`resize_window` preset or explicit size): UA `Android 14; Pixel 8`, `maxTouchPoints: 5`,
`(pointer: coarse)` and `(hover: none)` both true, viewport meta honoured, `devicePixelRatio: 2`
(a real Pixel 8 is 2.625) — but `'ontouchstart' in window === false`, and a click arrives as
`pointerdown:mouse` → `mousedown` → `click:mouse`; a drag likewise, never a `touchstart`.
- **Trust it for**: layout, CSS, every media query (coarse rules included), UA-driven code, fold
  state, scroll heights — every phone number in the ledger came from here.
- **It cannot do**: pinch, `touch-action`, double-tap zoom delay, momentum scroll, iOS Safari, the
  URL bar and safe areas of a real browser. A site that feature-detects with `ontouchstart` would
  see something no real phone shows (this app uses CSS `pointer: coarse`, so it is unaffected).
- **So the split with the user**: "how does it LOOK on a phone" is mine; "how does it FEEL under a
  finger" is theirs. Pinch was proven only by the user ("확대 돼").

## What works

- **DOM measurement is the reliable instrument.** `javascript_tool` + `getBoundingClientRect` /
  `getBBox` / `getComputedStyle` answers nearly every layout question exactly. Most real findings
  came from it, not from looking. For a label's vertical position, `document.createRange()` over its
  text node and compare with the box — that is how a 1.8px baseline mismatch was pinned.
- **Screenshots work** (the old "pane is blind" note was about a tool that no longer exists). A
  scaled screenshot (`scale: 0.5`) of a 390x844 viewport shows the whole phone page. `computer zoom`
  does NOT crop — it returns the full screenshot.
  ⚠ **2026-09-24 (2nd session) the phone viewport broke both ways**: at 390x844 (DPR 2) an unscaled
  screenshot came back TILED 2x2 (read the top-left tile), `scale` returned a zoomed CROP, and — worse —
  **`computer` clicks arrived at HALF their coordinates** (clicked 300,400 → a `pointerdown` listener saw
  150,200; a `ref` click is turned into coordinates and halved too). One stray click pressed "새 세계"
  instead of the plate's back button. So on a phone viewport: drive controls with JS `.click()`, check
  hit-testing with `elementFromPoint`, and verify any coordinate click with a listener first. For a
  crisp look at a DRAWING, use a DPR-1 window (800x505) and clone the SVG into a fixed full-window
  overlay with a chosen `viewBox` — 1:1 screenshots, any region, no layout disturbed.
- **`computer` clicks drive native controls — when they arrive.** Clicking a range input's track at
  a given x moves the thumb and changes the value; that is how the century marks were proved to
  point at their own years. It is the only way to measure a native control's mapping:
  `getComputedStyle(el, '::-webkit-slider-thumb')` lies (it returned the input's own width).
- **A preview page for the user (2026-09-25)**: a probe can write a self-contained HTML comparison
  from REAL data (`.claude/probes/roadpreview.ts` drew world 1 four ways) and `SendUserFile` with
  `display: "render"` shows it to them. ⚠ The browser pane cannot screenshot a `file://` page ("This
  tab shows a local file") — write it under `.claude/probes/out/` and open it through the dev server,
  `http://localhost:5173/.claude/probes/out/<name>.html` (Vite serves the project root). Look at it
  yourself before sending: that look is what showed my own recommendation left world 1 with one road.
- **Layout numbers at a window size** (2026-10-13): `.claude/probes/shoot.ps1` — headless Edge `--dump-dom` carries numbers a page script wrote; `--window-size` is the WINDOW (viewport is 24×92 smaller). The pane's `resize_window` drops between turns and once read innerWidth 0 — do not trust it for layout numbers.
- **A page as a PNG, without the pane** (2026-10-08): headless Edge renders a dev-server page with its real
  fonts — the mock the user picked the recent-worlds list from (the real landing with the proposed block
  put in) and `public/og.png` were shot that way. In PowerShell it must run through `Start-Process -Wait`
  (called straight it returns at once and writes nothing); `--virtual-time-budget` lets fonts and the map
  land. The command is in `.claude/probes/README.md` ("The link card"). Delete the `--user-data-dir`
  profile afterwards (~25 MB each).
  ★ It is also the way to JUDGE a look (2026-10-12): the pane's screenshot comes back 800px wide and blurs a
  plate's houses into mush; `--force-device-scale-factor=2` at 1440,900 gives a 2880px image Read can show.
  A live `map.html?v=<commit>#seed=S&city=N` needs no server at all. Shoot before and after, same towns.
- **Another JS engine, headless** (2026-10-12): Firefox is installed — `firefox --headless --no-remote --profile <tmp> --window-size=W,H --screenshot <png> <url>` through `Start-Process -Wait` runs a dev-server page in SpiderMonkey and the screenshot is read back (make the page PRINT its numbers large). The in-app pane is Chrome 152, Node is V8 13.6 — three engines, and they differ (see the status GOTCHA on Math). No Safari device here — but **Safari's ENGINE can be run**: Bun is built on JavaScriptCore; `npm install bun` into a scratch folder and run a Node-bundled probe with it (2026-10-12, with the user's OK to download ~92 MB; deleted after). It checks arithmetic, not fonts or layout. **For the page itself**, Playwright WebKit (Safari's browser engine on Windows, ~190 MB unpacked into a scratch folder via PLAYWRIGHT_BROWSERS_PATH) opens the live site as a Mac at 1440x900 and as devices["iPhone 13"], screenshots and measures (2026-10-12, with the user's OK; deleted after).
- **A name census without screenshots** (2026-10-12): drive the seed box + 열기 and the scrubber from one detached async loop, read every visible label and town mark with getBoundingClientRect, count pair hits. For a region page, call the app's own export pieces in the dev page (renderWorld with a page, putOnPage, layOutLabelsForExport) and measure in an off-screen holder — clicking the export menu with the pane hidden throttled the timers and lost the capture. **Before blaming a change for a slow test, time it twice at HEAD** (git stash, run, pop): one run said 8.4 s, two more said 10.4 and 12.6.
- **Glyph support can be tested in the element's own font**: render the character in a hidden span
  with the element's computed `font` and compare its width with a private-use character (tofu).
  Same width = missing. ⚠ That tests the EMULATOR's fonts, not the user's phone.

## Traps that make a measurement lie

- ⚠ **`map.html?seed=1` is NOT world 1** (2026-09-25). The app reads its world from the HASH
  (`initialParams(location.hash)`); a query string is ignored and the page quietly opens some other
  world and writes that world's hash. A "world 1" measurement taken that way was another world
  (9 of 28 towns unfounded at year 0 — world 1 has 20). Open `map.html#seed=1`, then CHECK the
  title (world 1 = "소덴드") or the decoded hash before trusting a per-world number.
- ⚠ **The viewport collapses to 0** — after a turn ends, a preset is cleared, or the pane hides.
  Then `(max-width: 900px)` matches and a "wide window" measurement is silently the narrow layout.
  **Set an explicit size and assert `innerWidth` in the same call** before trusting anything beside
  it. It also reported the pane's own 800x455 once instead of the size just set.
- ⚠ **Re-rendering invalidates every reference you are holding.** Switching views, years, seeds or
  opening a plate rebuilds the screen: a node grabbed earlier measures 0x0, and COORDINATES taken
  before a re-render are stale (a caption changing line count moved the scrubber vertically between
  measuring and clicking). Re-query inside the measuring script, and measure → act in one go.
- ⚠ **A hidden element measures 0x0 AT THE ORIGIN, and two of them will find each other.** The two
  zoom buttons that pinch hides and every town the chronicle has not founded yet all sat at (0,0),
  so "170 of 336 towns" came out inside a button that is not on screen. **Filter zero-sized boxes on
  BOTH sides before intersecting anything**; the denominator is what is drawn at the scrubbed year
  (166 towns at year zero, not the world's 336).
- ⚠ **Two sweeps that each roll their own seeds cannot be compared.** 375px said 17 towns of 224
  under the chrome, 390px said 2 — an 8x difference that was entirely which worlds came up. With a
  FIXED seed list (1..12, set through the seed input + 열기 — 생성 until 2026-10-08) both read 7. Hold the seeds still for
  any before/after on generated content.
- ⚠ **`resize_window` does not fire `matchMedia`'s `change` event.** A listener on
  `(max-width: 900px)` saw nothing while the viewport went 390 → 1440 and back, though `.matches`
  and `innerWidth` read correctly. Anything the app does ON the transition (it re-plates across the
  900px line) cannot be exercised by resizing — **reload at each width**; the transition needs jsdom.
- ⚠ **Screenshots time out** when the desktop window is minimised or behind another; retry once,
  then fall back to DOM. A `browser_batch` dies at the failing step — put a screenshot last or alone.
- ⚠ **Saved fold state makes dev lie about the default.** The folds remember themselves in
  localStorage (`wm:legend`, `wm:fold:*`); an earlier session left the key OPEN in the dev tab, so a
  bug that only shows when the key starts FOLDED (the live default on a phone) passed in dev and
  shipped (2026-09-24, 7af2acc). Reset them to their defaults before measuring anything a fold holds.
  Since (116) (2026-10-08) the key's default depends on the window: OPEN only when wide and at least 760
  tall (`TALL` in app.ts), folded on a narrow or short one — so a default is measured at 1440×900 AND
  1366×650 (open by default at 1366×650 it left the town list 0 rows).
- ⚠ **The URL hash beats the query string**, and the language comes from `localStorage` (`wm:lang`),
  not the URL. Clear both to start clean; read back the seed actually shown. Restore `wm:lang` to
  `ko` after testing English — the pane's storage persists, and the next measurement would
  silently run in the other language.

- ⚠ **Editing a .ts file while an in-page measurement runs on the dev server kills it** — Vite
  full-reloads the page (the app has no HMR accept), and the loop's state goes with it. Lost twice
  on 2026-09-24. Finish the measurement first, or edit only CSS (CSS hot-swaps without a reload).
  Long loops: run them as a detached async that writes `window.__res`/`__prog` and poll — a single
  `javascript_tool` call times out at 45s. Snapshot and restore the labels' attributes instead of
  regenerating the world for each variant (5x faster).
- ⚠ **Nor does `requestAnimationFrame`**: the world map's post-zoom label relayout is rAF-coalesced, so zooming in a background tab shows labels growing 1:1 with the zoom and never re-culled. The pinch/zoom label path cannot be measured there — pin it with unit tests.
- ⚠ **CSS transitions do not advance in a background/hidden tab.** A computed `transform` read
  after toggling state still showed the start value; with `transition: none` injected it read
  correctly. Kill transitions before reading an animated property.

- ★ **Tablet sizes: the pane only fakes touch below 768px wide** (`resize_window` presets: "any width
  < 768 also emulates a mobile device"). At 768+ it is `pointer: fine`, so a tablet's touch CSS never
  applies. Reproduce it on the DEV server by rewriting the theme's own style element, then re-render
  (switch views) so JS that measures layout runs again:
  `st=[...document.querySelectorAll('style')].find(s=>(s.getAttribute('data-vite-dev-id')||'').includes('theme.css')); st.textContent=st.textContent.replaceAll('(pointer: coarse)','(min-width: 0px)').replaceAll('(pointer: fine)','(max-width: 0px)')`
  Faithful here because only the stylesheet reads the pointer type (checked: no JS matchMedia on it).
- ⛔ **No retracting address bar in the emulator**: `svh`, `lvh` and `vh` are all the same height in the
  pane, so what a phone or tablet browser does on arrival (bar showing, `100vh` = the LARGE viewport,
  page ~50-60px taller than what is seen) cannot be measured here. The page sizes by `100svh` since
  (72); only "sizes unchanged in the emulator" was checked.
- ⚠ **Test window heights are SCREEN heights, not browser windows.** 1366x768 is a screen; the page in
  a browser on it gets ~650. This site sizes its page by the window's HEIGHT, so a short real window
  broke things 1366x768 never showed (2026-09-24: the Korean toolbar wraps at 1366x650). Measure a
  realistic innerHeight too.

## Profiling the engine (2026-09-24, worked first time)

The page cannot be profiled from here (no DevTools), but the engine is DOM-free, so profile it in
Node: write a throwaway probe `.ts` in the scratchpad importing from `C:/projects/WorldMaker/src/...`,
bundle it with the repo's own esbuild (`npx esbuild probe.ts --bundle --platform=node --format=esm
--outfile=probe.mjs`), run `node --cpu-prof --cpu-prof-dir=DIR probe.mjs`, and aggregate the
`.cpuprofile` JSON (nodes/samples/timeDeltas) into self and inclusive time per `functionName @line`
with a 30-line script. Anonymous frames point at a line of the BUNDLE — `sed -n` it. It found one
filter at 62% of city generation in a single run. To time phases IN the page, a dev-server tab can
`await import('/src/engine/city.ts')` (same module instances the app uses) — or add temporary
`performance.now()` checkpoints in app.ts (back it up, restore it, check `git diff` is empty).
**Census, not sightings (2026-09-24, 3rd session):** a Node probe that generates all 336 plates of worlds 1-12 and COUNTS each defect (castle parts beyond the wall, houses in water, bridges with no road, things under the title…) runs in ~6s and was the spine of a 7-commit rework — screenshots show how it looks, the probe says how many. To compare OLD vs NEW output without touching the working tree: `git archive HEAD src | tar -x -C <scratch>/headsrc`, point a copy of the probe's imports at it, and bundle it with `NODE_PATH=C:/projects/WorldMaker/node_modules npx esbuild …` (the extracted tree has no node_modules). Per-plate FNV hashes A/B = "exactly these plates moved". **Since 2026-09-25 this is packaged: `.claude/probes/run.sh`** (in the repo, untracked via `.git/info/exclude`; session scratchpads are wiped, so probes live there now) — `run.sh audit` · `run.sh audit <rev>` (the same probe on an old commit) · `run.sh ab [rev]` (moved plates); its README lists every probe (~60) with its baseline and which counts are NOT defects, the two-tree SUBSTITUTION proof behind a re-pinned text lock (`run.sh chronproof <old rev>`: old output with the new wording substituted = new output, byte for byte) and how to shoot a page as a PNG. ⚠ Never `git stash` + edit + `stash pop` in one command: the pop is refused if the file was touched, and the work sits in the stash until `git checkout -- <file> && git stash pop`.
**Overlaps on the LIVE page, read from the drawing** (2026-09-25): a `javascript_tool` checker that takes every shape of two classes from the plate SVG — `points` / `cx,cy,r` / `x,y,width,height` mapped through `svg.getCTM().inverse().multiply(el.getCTM())` — and tests them as drawn (rounded corners, stroke widths) found towers on gate corners that the engine probe (centre distances) had counted as 0. Sweep plates by setting `location.hash = 'seed=S&city=N'` from a detached async loop writing `window.__res`, and poll it. ⚠ **A hash change switches the TOWN, not the WORLD**: `seed=12&city=N` after seed 1 re-opened seed 1's town N (the titles said so). Navigate fully to change the world, then sweep its towns by hash. ⚠ The first hash of a sweep equal to the plate already open never re-renders — wait on "a new `svg.city` node", with a timeout.
**A page-level census without navigating** (2026-09-25): in a dev-server tab, `await import('/src/engine/world.ts')` etc., then for each plate `renderCity(layout, lang, {keyOutside: true})`, put the SVG in an off-screen holder of the plate's real width (`position:absolute;left:-20000px;width:732px`), run the page's own label passes (`floorLabelSize` → `fitTitle` → `clearMarks` → … → `deconflictLabels`) and measure with `getBBox`. 122 castle plates × 3 window sizes in ~40s; screenshots are not needed for counts. Paste the harness (the scratchpad is outside Vite's fs allow-list), and re-paste after any `.ts` edit (Vite full-reloads the tab).
**The Bash tool collapses a doubled backslash in the command it runs** (2026-09-28): `\\n` written inside `node -e '…'` or a quoted heredoc arrived as `\n`, so an edit script's search string never matched (twice). Write edit scripts with the Write tool and run `node <file>`; in them, `split(A).length !== 2` guards that a search string occurs exactly once. ⚠ **`src/` has MIXED line endings** (2026-10-08: `app.ts`, `theme.css` CRLF; `i18n.ts`, `gazetteer.ts` LF) — a multi-line search string written with `\n` finds nothing in a CRLF file ("not once"). Use the Edit tool for multi-line changes, or match `\r?\n`.

**A hidden window pauses requestAnimationFrame** (2026-09-28): after `resize_window`, the page's rAF-driven refit (`--chrome`, label relayout) never ran, and a 1366x650 measurement showed the chronicle cut off and a label under a chip — both false. Measure a window size after a RELOAD at that size (the first layout runs synchronously).

**Deploy check in the same tab**: navigating to the same `map.html` with a new hash does not refetch it, and a reload can take the cached HTML with the OLD bundle name — open `map.html?v=<commit>#...` and read `document.scripts` to confirm the bundle.

**Looking closely without a region crop** (the pane's `zoom` action returns the whole screenshot): `document.documentElement.style.transformOrigin = 'Xpx Ypx'; ...transform = 'scale(2.5)'`, screenshot, then clear both — a visual magnifier that does not re-lay the page out. Measure first; rects are scaled while it is on.

**Screenshots time out when the app window is behind another** ("the page did not finish rendering in time") — the page still runs: measure with `javascript_tool` (`getBoundingClientRect`, `elementFromPoint`), click with `find` refs or dispatched events, and say which checks were real clicks.

**New tests against the OLD engine** (2026-09-24): copy the test file into the `git archive` snapshot, give the snapshot the repo's packages with a junction (PowerShell: `cmd /c mklink /J "<snap>\node_modules" "C:\projects\WorldMaker\node_modules"`), and run `node C:/projects/WorldMaker/node_modules/vitest/vitest.mjs run <file> --root .` inside it — the new census tests went red on the old engine 7 of 8, which is what proves they test the fix. ⛔ **Remove the junction with `cmd /c rmdir "<snap>\node_modules"` BEFORE any `rm -rf` of the snapshot** — an rm that follows it deletes the real node_modules. (Write backslash paths with the Edit tool: a Python heredoc through the Bash tool turned `\n` of `\node_modules` into a newline.)
⚠ In-page timings of many plates in a row carry GC pauses from the previous screens; to compare
before/after, use the reader's protocol (world → wait → plate → wait) on both builds, and compare a
production build (`worldmaker-preview`, 4173) against live, never dev against live.

## What cannot be reached, or cannot be trusted to arrive

- ⛔ **Touch** — see "What the phone mode IS". Synthetic `PointerEvent`s prove a handler's
  arithmetic, never that a gesture ARRIVES. The way to stop needing the answer: a browser that TAKES
  a gesture says so with `pointercancel`, so a fallback can restore what it replaced (`zoomPan.ts`'s
  `pinch-unavailable`).
- ⛔ **Click delivery can die mid-session.** Sometimes the pane runs the page `hidden` with
  `hasFocus() === false` (rAF loops stop; the user's own clicks may not reach it). But on 2026-09-13
  clicks went silent while the page reported `visible` AND focused — nothing reached even a listener
  on the container — and came back later on their own. **Before concluding that a change broke an
  interaction, attach a listener and check it fired.** That check turned "the 44px slider no longer
  responds" into "zero events arrived". If the USER says something doesn't respond, ask where they
  are clicking first.
- ⚠ **Do not open a heavy WebGL/canvas page in the in-app pane** — it once killed the whole Claude
  desktop app. This project's own pages are fine.

## Dev server and deploy verification

- **Dev server**: `preview_start {name: "worldmaker"}` (port 5173, `.claude/launch.json`). The live
  site is `https://kutanxx.github.io/WorldMaker/map.html` (landing: `/WorldMaker/`).
- **Deploy**: commit on `main` → `git push origin main` → GitHub Pages CI runs the FULL suite, then
  deploys (about 5–7 minutes). `gh` is not installed.
- **Verify**: `npm run build` prints `dist/assets/map-XXXX.js`; wait for the live page to serve the
  same name with a background loop (`run_in_background: true`), never by hand:
  ```
  for i in $(seq 1 45); do live=$(curl -s "https://kutanxx.github.io/WorldMaker/map.html?cb=$(date +%s)" | grep -o 'assets/map-[^"]*\.js' | head -1); [ "$live" = "assets/map-XXXX.js" ] && { echo "LIVE MATCHES: $live"; exit 0; }; sleep 20; done; echo "TIMED OUT: $live"
  ```
  Then **measure again on the live page** — the hash proves the build shipped, not that it works.
  ⚠ Take the name from a build of the COMMITTED tree, after the last edit: a tidy-up made after the
  build changed the bundle and the loop waited for a stale name (2026-09-25).
- ⚠ **Capturing an export: intercept only the blob you want, pass the rest through** (2026-09-28). The
  PNG path itself calls `URL.createObjectURL` for the SVG it loads into an `<img>`; stubbing every call
  (`return 'blob:x'`) broke that load ("Not allowed to load local resource: blob:x", "PNG export failed")
  and the captured blob was the SVG. Hook as `(b) => b.type === 'image/png' ? (grab(b), 'blob:png') :
  orig.call(URL, b)`, then read the size from the PNG header (`DataView` bytes 16/20). To read the file's
  NAME with nothing downloaded, also stub `HTMLAnchorElement.prototype.click` and record `this.download`
  (2026-10-08: how "world.svg" for every file was found, and "켄보르.svg" confirmed after). To SEE a big PNG,
  show it 1:1 in a fixed overlay `<img>` offset to the region — that is how the hairline coast in the
  3000px ink file was found.
- ★ **Measure an exported FILE with real fonts, not the screen** (2026-09-30, (115)): capture the SVG blob as above, `new DOMParser().parseFromString(text, 'image/svg+xml')`, `document.importNode` it into an off-screen holder `width = viewBox w px`, then `getBBox` (and turn the corners by a label's `rotate(deg x y)`) — the file's own layout, measured. 25 live region pages that way confirmed a jsdom census whose glyph widths were only estimated. Sweep by resetting the zoom (`.zoom-reset`) and dispatching a `WheelEvent` at a map point (`deltaY = -ln(z)/ln(1.0015)` zooms z×, the point held under the cursor) in one detached async loop writing `window.__res`.
- ⚠ **An emulated size wider than the pane can screenshot as a CROP** (1440×900 came back as the top-left portion at 2026-09-28): coordinates read off it miss. Click by `find` ref instead (still a real click), and after navigating to another site take a fresh screenshot before any coordinate click (the tool refuses otherwise).
- ⚠ **A live check can fail for reasons that are not the deploy.** 2026-09-14 the page came up with
  `#app` present and NO map: one `503` from GitHub Pages on the bundle. A cache-busting reload fixed
  it. Read the console before concluding a deploy is broken.
- ⚠ Pushing a second commit while a poll waits for the first hash is fine: the poll either catches
  the first build or times out — read its output, don't trust its exit code alone.

## The UI pass of 2026-10-15 (third side session) — what the rig taught

- ⚠ **`--hide-scrollbars` (in `review-shoot.ps1`) gives scrollbars no width**, so a layout bug that depends on a scrollbar's gutter cannot appear in those shots — the before/after of the key-fold bug came out byte-identical. Shoot such a thing with the same args minus that flag (the keyfold pair was shot that way).
- **A "before" that needs clicks comes from a worktree of the old commit**: `git worktree add --detach <scratch>/before-<rev> <rev>`, a `cmd /c mklink /J` junction to the main node_modules (PowerShell, not the Bash tool — it mangled the backslashes), copy `review.html` into it, `npx vite --port 5174 --strictPort` in the background, and the driver list points at :5174. Remove the junction with `cmd /c rmdir` BEFORE `git worktree remove --force`.
- **A refactor's proof is the rig's own shots, byte for byte**: headless Edge's PNGs come out identical to the byte for the same URL and code, so a change that must not show (the theme.css tokens, the app.ts split — 2026-10-16) is proved by shooting the same list before and after and `cmp`-ing: 16 pages each, `.claude/probes/pngdiff.ps1` (LockBits) giving differing pixels, max channel delta and their box for any pair that differs, `.claude/probes/compare-shots.sh <before> <after>` over a whole list. ⚠ The landing's preview is the DAY's world: a before/after across midnight differs in the preview and the daily button with no code change (10-15 → 10-16: 181,699 px) — shoot both sides the same day, or trust only the map pages.
- **A style mock is the real page recoloured in place** (`out/mock-sepia.html`, 2026-10-16): an iframe of map.html plus a module script that rewrites the drawn SVG's attributes — world 1 in its own chrome, key and all, five variants from one file, shot by the rig in 20s; a palette is sampled off a reference image by rasterizing it with headless Edge (`out/ref/sample.ps1`, a fresh `--user-data-dir` or the running Edge swallows the call) and reading a 50px grid. ⚠ `requestAnimationFrame` pauses while the Browser pane is hidden, so a frame-time measurement there never settles (javascript_tool times out at 45s) — filter cost cannot be measured that way; design without filters instead. ⚠ The pane's `navigate` tool refuses `localhost:5173`; set `location.href` from javascript_tool.
- **A red CI run with no failed test is a dead worker, and the job log is not readable without the user's sign-in** (2026-10-16): the REST logs endpoint is 403 and the web UI asks to sign in, but check-run ANNOTATIONS are public, so the workflow now runs vitest with `--reporter=github-actions` — a failed test becomes an annotation. Reproduce the runner locally with `CI=true npx -y -p node@20 -c "node ./node_modules/vitest/vitest.mjs run --minWorkers=1 --maxWorkers=2"`; measure retention with `HEAP_GC=1 … --logHeapUsage` and trace it with a heap snapshot + `.claude/probes/heap-retainers.mjs` (probes README). The three retainers found — app.ts's window listeners, pending rAF callbacks (jsdom's frames never come while a test runs), nwsapi's per-selector first-result cache — are all fixed or emptied now; a test file that opens many pages still needs `app.destroy()` after each (app.test registers its pages). Four hypotheses were wrong first (a 20 s budget, Node 20 APIs, line endings, a README test): the snapshot was the only thing that told the truth.
- **A mock from real data is a driver variant** (`out/mock-landing.html`, `out/mock-province.html`): load the page in the iframe, inject a `<style>` or a `<script type="module">` INTO the iframe document. ⚠ The module runs in the iframe's realm: it must say `document`, not the driver's own `d` — the first run threw silently and shot the unchanged view; check with the pane (`f.contentDocument`) before trusting a mock shot.
- **The pane's screenshots time out when the app window is behind another** — happened 3 times this session; the DOM reads still work, and headless Edge + `out/crop.html` (3x crops) is the reliable way to LOOK (`list-icons-crops.txt`).
- **Chrome's auto-scrollbar on a flex item** (legendSheet GOTCHA in `project-notes.md`): measure `offsetWidth − clientWidth` (gutter 15px here) and `scrollHeight` vs `clientHeight` — a scrollbar with scrollHeight == clientHeight is the "stuck" one.

## The design-review shooting rig (2026-10-15)

- **75 shots in ~3 min**: `.claude/probes/review-shoot.ps1 <list.txt> [-dump]` + `out/review.html` (an iframe driver
  taking page/hash/lang/state/touch/hint/recent/measure/w/h in the query) + `out/crop.html` (a magnified crop of a
  PNG, shot at DPR 3). Three lists run as three background PowerShell tasks in parallel. Details in the probes README.
- ⚠ **Headless Edge on Windows will not open a window narrower than ~490px**: `--window-size=390,844` gave innerWidth
  492 (dump) / 484 (shot), so a "390px phone" shot was really a 490px layout. Frame the page in an iframe of the wanted
  size (`w=390&h=844`) inside a 520px window.
- ⚠ `--touch-events=enabled --use-mobile-user-agent` do NOT make `(pointer: coarse)` true (maxTouchPoints 0, UA
  unchanged, only `ontouchstart` appears). The stylesheet pointer-query rewrite is still the way.
- ⚠ **A `window.prompt()` blocks a headless run forever** — the copy-link button falls back to one when the clipboard
  is unavailable, which it is headless. Never shoot `state=copy`; kill stragglers by matching `--user-data-dir`.
- ⚠ **The Read tool drops images past a per-turn limit** ("media removed: request limit"): ask for at most 6–8 PNGs
  per message, and re-request the dropped ones — they are not shown later on their own.
- `--virtual-time-budget` runs the app's own timers: `state=play` with a 5000ms budget lands on year 40 mid-play.
- **A measurement to keep**: the label font-size the driver reads is in SVG UNITS; multiply by `svg.clientWidth/1000`
  (0.95 at 1440×900 without the hint, 0.891 with it, 0.336 on a 390px phone) for screen px.
- **The cheapest subtraction proof (2026-10-15)**: a scratch vitest file in `src/ui/` (`_barless.test.ts`, deleted after) that
  renders world 1 in every view, colour and ink, and `console.log`s FNV hashes full / keyless / with the changed element
  removed (`.scale-bar`, `.region-sea, .river-label, …`, `.nation-labels, .region-labels`). Run it before the edit and after:
  the subtracted hashes must match, the full ones become the new pins — all in one ~20s run, no `git stash`. (A stash
  works too, but `git stash push -- <files>` + a filtered test run lost the numbers once to ANSI colour codes: save the
  raw output to a file and `sed 's/\x1b\[[0-9;]*m//g'` it.) ⚠ Reset the browser pane's viewport before item-by-item
  measurements: `getBoundingClientRect` on a 1440×900 emulation is the instrument, and the first-visit hint shifts k
  from 0.95 to 0.891 — say which. Road-vs-label crossings on the live page: sample `path.road` with `getPointAtLength`
  every 3px, map through `getScreenCTM()`, test against each label's rect (generous: the rect is the line box).
- **After-shots of the review (2026-10-15)**: `out/review/list-after-desktop.txt`, `-mobile.txt`, `-crops.txt` — the same
  driver URLs as the originals with `after-` names, so before/after sit side by side in `out/review/`; run the crops
  list last (it reads the `after-*-2x.png` shots).
