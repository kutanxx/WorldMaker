# Plate probes (local, untracked)

Throwaway-grade Node probes that census every town plate of worlds 1..12 (336 plates, 139 ports).
They were the instruments of the 2026-09-24/25 city-plate work; kept here because the session
scratchpad they were written in does not survive. **Not part of the repo**: `.git/info/exclude`
hides this folder, vitest skips `**/.claude/**`, tsc only includes `src`.

They import the engine by ABSOLUTE path (`C:/projects/WorldMaker/src/...`), so they always measure
the main checkout, not a worktree.

## Run

```bash
bash .claude/probes/run.sh audit            # working tree, ~10 s
bash .claude/probes/run.sh audit 78f8d3f    # the same probe on an older commit (before/after)
bash .claude/probes/run.sh ab               # which plates moved, HEAD -> working tree
bash .claude/probes/run.sh ab 78f8d3f       # ...or <rev> -> working tree
```

`ab` is the per-plate A/B behind every byte-lock re-pin: FNV of each layout's JSON, then
`phdiff.cjs` lists moved plates, archetype changes and castle changes. A commit that changes the
generator should say "moved exactly N (what + what)", and this is how that sentence is proved.
Outputs land in `out/`, snapshots in `rev/` (both disposable).

## Probes

| probe | counts | baseline at `92e9037` |
|---|---|---|
| `audit` | castle name/shape, gates, wall vertex gaps, bare wards, title over hamlet + distributions | 72 / 29 / 2 / 1 / 3 / 2 (see notes) |
| `overlaps` | pairwise overlaps of houses, roads, walls, water, labels | 1 (artifact, see notes) |
| `overlaps2` | second pass (farmhouses, outworks, gatehouses) | 17 caravanserai gate blocks (by design) |
| `ports` | quay gap, piers over land, breakwaters, walls by the sea, unwalled dry edges | wall by the sea 13 · piers 6.6-6.8 over land 4 |
| `arcplate` | plate sea arc vs the world's (bay / straight / headland) | Spearman 0.99, n 139 |
| `bridgeaxis` | bridge towns' long axis across the river (ratio) | min 1.25, median 1.35 |
| `relief3` | relief class per mountain town | summit 4 · slope 17 · valley 4 · spur 5 |
| `mtdir` | mountain masses vs the world's mountains | see notes |
| `foundings` | towns the chronicle has not founded yet, per year, over 12 worlds (the world page opens at year 0) | 170/336 at year 0, 92 at 200, 0 at 500 |
| `mtroads` / `mtlanes` | road length over rock outside the town / lane vertices inside rock | only clipped streets / 3 lane ends at depth 0 |
| `roadsout` | (before (100)) the plate's roads out against the 3 nearest towns | 37deg vs 39deg random — superseded by `roadgap` |
| `roadgap` | the world's roads (worldRoads.ts) against the plate's nearest road out, + gates and roads out per plate | median 4deg, 97% within 30deg (after (100)) |
| `roadmiss` | the roads more than 30deg off, and why (no gate / gate too far round / blocked turn) | 19 of 688 at `fe657f3` → 11 after `d317a4c` (turnedOut) → **9** after `4e09edb` (1:22's sea): rock 5, 2:20, 6:4, 9:22, 9:5 |
| `roadmiss2` | the same misses one by one: each roadOut turn tried and why it was refused, and whether a straight road to the plate's edge in the world road's direction is clear | — |
| `turn911` / `rock1216` / `aelmeir` | one-plate traces behind (105) and (103): a merged pair hiding a miss, a road grazing rock, a port whose roads face its sea | — |
| `nearby2` | the plate's Nearby row as cityFacts builds it (road neighbours) | across the water 6 (the 2 roadless island towns), gates' towns left out 0 |
| `destpin` | the destination pin (city.test byte-lock), and roads out carrying 2+ towns | seed 1 `422798723` (since (107); was `106483190`), seed 12 `964394477`; 16 of 669 |
| `piers` / `bare` | A4's piers measured finely / the two bare wards located | worst pier land run 6.00; 3:8 and 11:15 |
| `worldroads` / `worldtime` | the road network (roads per town, departure vs straight) / world generation time | median 2 roads, 11deg; 40.9 ms a world |
| `crossings` | where streets cross the wall (gate candidates) and their nearness to the roads | median 11 a town |
| `forks` / `forkat` | gates two roads leave by / one plate's gates and roads | 1 of 222 gates (seeds 1-3); 2:20 |
| `underfurn` | gate houses and roads out under the plate's name, compass, scale | houses 0 (roads under them are normal) |
| `unmoved` | towns the world gives no road | 11:0 11:1 |
| `foundings1` | founding year of every town of one world (`SEED=n bash run.sh foundings1`) | world 1: 8 capitals at 0, 20 towns 20..500 |
| `nearby` | the plate's "Nearby" row (3 nearest as the crow flies) against the world's roads | across the water 17/1008 (12 towns) · same land but no road 419 · road neighbours left out 116/688 (102 towns) — at `27dc792` |
| `roadtime` | if the world map drew its roads: roads shown per year, whole network (both ends standing) vs re-drawn among the standing towns | year 0: 87/344 shown, 46/166 standing towns roadless · re-drawn: all joined, 118 roads vanish over the play |
| `roadends` | where the plate's roads out end (room for a "To Kaag" at the edge) | 901 ends, 685 destinations on 333 plates (median 2) · label box under tablet/compass/scale 244 · near a corner 40 · crowded pairs 3 |
| `nearbyyear` | the plate's Nearby entries naming a town not founded yet, at years 0/100/200/300/500 | 158/332 entries on 112 of 166 plates at year 0 (44 all) — why (106) writes "N년 건설" |
| `seadir` / `searoad` | ports: nearest-sea bearing vs the middle of its wet run / how far each world road leaves into the drawn sea (0 its middle, 1 the shore) | 1:22 at 0.08-0.10 before (107), the next 0.55 (2:20) |
| `seamean` / `searing` | the nearest-sea mean's length per port / one port's ring, bin by bin (`PORT=s:id bash run.sh searing`) | 1:22 0.07 (SEA_MEAN_MIN, (107)), 7:26 0.24 (two seas), next 0.37 |
| `searoutes` / `searatio` / `seatime` / `seaunion` / `seaerase` | sea routes (109): three rules for which ports / 1.5-3x ratios / the timeline rules / roads a ferry would keep off the map (60 worlds) | rule (나) 40 over 12 worlds; union rule: 0 taken away, all shown at the end |
| `seapreview` | the sea-route preview page (`OUT=… bash run.sh seapreview`) | `out/sea-routes-preview.html` |
| `inkpreview` | the ink-map preview, self-contained: the real renderWorld under jsdom, heavy layers shared via `<defs>` + `<use>` (bundle it with `--format=cjs --external:jsdom` and run with `NODE_PATH` = the repo's node_modules; see (110)) | `out/ink-preview-static.html`, 3.5 MB |
| `ideas` | numbers under the 2026-09-27 proposals: events per world, road km and effort, towns no road reaches (60 worlds) | conquer 6 · civil war 4 · independence 3 a world; road median 260 km; 0.9% roadless |
| `nearby3` | the plate's Nearby row length now that ports list their sea routes too (109) | rows of 1/2/3/4 entries: 47/161/113/15 · by sea 80 (at `4adc3a1`) |
| `namecheck` | a typed name through `toHangul`, and world 1's nameable places (why (111) keeps a reader's name as typed) | "Winterfell" → "w인테르펠르", "Quixby" → "q우이x비" · 173 names · JSON 1,958 chars, 6,104 percent-encoded (base64url ≈ 2.6 KB) |
| `renamedemo` | the renaming demo the reader chose from: world 1's real map under jsdom, names tagged, editing on the map / in a table, kept in the link / the browser (`OUT=… bash run.sh renamedemo`) | `out/rename-demo.html` |
| `inkplate` | a town plate in one ink, engraved and line (preview only — **the reader declined it**, backlog C) | `out/plate-ink-preview.html` |
| `freeports` | free-port zones whose town the chronicle founds after year 0: diamonds on empty land by year, and the year-0 lines naming them (behind (112)) | 36 zones, 6 of 12 worlds: 6 at year 0, 5 at 300, 0 at 500 — the data is unchanged by (112), which fixed only how they are shown |
| `chronsect` | the gazetteer's chronicle of worlds 1..3, line by line with the lock's FNV (`bash run.sh chronsect <rev>` against a commit, then `diff`) — the proof behind a chronicle re-pin | at `d9cd267`: seed 1 en 2881444985 / ko 4071964961, seed 2 en 217041030 / ko 3848576118, seed 3 unchanged · at `5ba84b9` (areas in km², (116)): seed 1 en 2720932359 / ko 1487162437, seed 2 en 3410705202 / ko 2596010991, seed 3 en 3821733539 / ko 77264004 — lines 120/109/106, unchanged |
| `chronproof` | the SUBSTITUTION proof behind a chronicle re-pin: the old chronicle (rev/) with the change's wording substituted must equal the new one byte for byte, line for line (seeds 1-3, ko+en). Imports both trees, so `bash run.sh chronproof <old rev>` snapshots rev/ without rewriting paths. A template — rewrite its `.replace` rules for the next wording change | `5ba84b9` against `2901463`: 670 lines, changed 152, untouched 518, mismatches 0 |
| `regionpreview` (+ `deconflictRoom.ts`, a copy of deconflict with NAME_AIR/FRAME_PAD settable) | the region-export preview the reader chose from (2026-09-28): world 1, year 500, region x230 y250 at 3x, (가) the zoomed screen enlarged vs (나) redrawn at the page's law, colour and ink, + close-ups. jsdom with a getBBox estimate (glyph widths guessed). Bundle `--format=cjs --external:jsdom`, `NODE_PATH` = repo node_modules | `out/region-preview.html` 4.8 MB; names (가) 12 / (나) 17, ink marks on the region 474 / 4,274 |
| `regioncensus` | (114)'s region export over worlds 1..12 x 4 views x colour/ink x 2/4/8x x 2 pages (576): throws, names past the frame / cut by the page edge (rivers as turned), names under the carried furniture, towns named off the page, ms per export by style x zoom, names and marks a page, SVG size. jsdom + glyph-width estimate | at `8babd1e`: throws 0, off-page towns 0, non-river names past the frame 0, river names cut 42, under the title's rule 30, ink 8x median 954 ms (max 3.2 s), colour max 161 ms, SVG median 2.2 MB · at `9b83d98` (fitRiverNames + the whole title kept clear): cut 0, on the rule 0; river names 664, moved 72, dropped 0 |
| `titlerule` | names touching the world title's rule on the WHOLE map's export (48 maps) | 0 — the page's 30 are the page's own |
| `pagerivers` | world 1's named rivers against the region-export test page (x230 y250, 3x): where each name stands, how long a run of its course is on the page; the towns on it | v1 middle on the page; v2 (River Gruathgra) middle off it, run of 3 — the case regionPage.test.ts names again; towns 5 6 8 12 13 14 16 19 27 |
| `colourmap` | world 1's colour map in its four views hashed as inkStyle.test.ts pins it, and again with the keys taken out — the proof that a change touched only the keys. Needs jsdom: bundle with `--external:jsdom` (a snapshot's copy must be rewritten to `C:/…/probes/rev/src/`, Windows paths — esbuild cannot read `/c/…`) | at `7f9e9ca`: full [4282211430, 427055371, 1972975115, 4294735063], keyless [391966426, 872358456, 1667286081, 1237781876] (keyless unchanged from `d9cd267`) · at `5ba84b9` ("행정 구역"/"구역 경계" for "영토"/"영토 경계", (116)): full [4282211430, 427055371, 1972975115, 3969858647], keyless [391966426, 872358456, 1667286081, 2501423208] — the other three views unchanged; put the old words back in i18n.ts and the old pins return (the proof; then undo) |
| `inkmarks` | the ink map's ground marks (`inkMarks`) of worlds 1..3, whole map and a 3x region page, hashed — the proof a change to the marks' code (2026-10-12: a palette parameter for the colour map's painted marks) left the ink marks byte for byte | `[2313501472,3271438821,3667621162,308159405,1151519684,2729862832]` at `509c4fa` and after the restyle |
| `restyle` | the proof behind a RESTYLE re-pin of the whole-map hashes: world 1, four views, colour and ink, with the restyled layers taken out (rivers, ground marks, water lines, compass, frame, title, vignette, defs), biome fills blanked and the Korean face's name put back — then with and without the keys. `DUMP=out/x` writes the stripped SVGs to diff | `509c4fa` vs the restyle: keyless equal in all 8; with keys, only the colour terrain key differs (marks on swatches, a hills row) |
| `platehash2` | `platehash` with `NOWOODS=1`: each plate's drawing less `countryside.woods` — the proof the 2026-10-12 forest past the farmland moved only woods; with `NOMARKS=1` less `countryside.marks` — the proof the 2026-10-15 ground marks moved nothing else (bundle it with a `rev/` copy as `ab` does, or run `ab` first and overwrite `out/ph_new.json` with its output, then `node phdiff.cjs out`) | `e5d335b` vs the forest: 159 of 336 plates moved, 0 without woods · `dfb0892` vs the marks: 114 moved (53 wetland + 13 desert + 48 tundra), 0 without marks |
| `markoverlap` | the ground marks (countryside `marks`) AS DRAWN — a disc of each kind's drawn half-width (1.8 / 0.63 / 2.2) — against every patch, house, shore, mountain, tree, wall, palisade, moat, road and landmark of the 114 marked plates of worlds 1..12; counts by category and the worst plates (the census behind the 2026-10-15 footprint placement; the same check is pinned in countryside.test over seeds 1–3) | 450 of 18,313 marks on something before `GROUND_MARK_FOOT`, 0 of 18,296 after |
| `out/plate-live-1-2.png` / `-1-5.png` | not a probe: the live town plates after (118) (`c590fe5`), shot with headless Edge at 1440,900 x1.5 straight off `map.html?v=<commit>#seed=1&city=N` — a plate page needs no dev server; any plate can be shot the same way (the command below, URL swapped) | — |
| `fingerprints` + `out/fingerprint.html` | the fingerprints (engine/fingerprint.ts) of worlds 1..12 and of worlds 1-2's 56 plates, in Node and — the page, through the dev server — in any browser; headless Firefox: `firefox --headless --no-remote --profile <tmp> --window-size=1400,1000 --screenshot <png> <url>` (Start-Process -Wait) | 2026-10-12 at `8342eb2`: worlds 1..12 the SAME in Node 24 (V8 13.6), Chrome 152, Firefox 156; plates differ in all three (54 of 56 Node↔Firefox) · **at `4c550ee` (dmath): all 68 the same in all three — the page's summary `2E123F2A`**. Run it again in any browser after an engine change; the summary must match Node's (`bash run.sh fingerprints`) |
| Safari's engine, without a Mac | Bun runs on JavaScriptCore (WebKit's engine, Safari's): `npm install bun` into a scratch folder (~92 MB), then `bun .claude/probes/out/fingerprints.mjs` (the Node bundle runs as is; the probe's label still says "node") and `bun out/mathdiff.js`. Delete the folder after | 2026-10-12: at `4c550ee` all 68 the same as Node (`2E123F2A`); at `8342eb2` (before dmath) worlds 12/12 the same but plates 56/56 different; JSC's Math differs from Node's in hypot, sin, cos, tan, atan, atan2, acos, exp, log, cbrt (sqrt, pow the same) |
| Safari's browser, without a Mac (WebKit) | Playwright WebKit: `npm install playwright` into a scratch folder, `PLAYWRIGHT_BROWSERS_PATH=<scratch>/browsers npx playwright install webkit` (~190 MB unpacked), then a script that opens the live site at 1440x900 and as `devices["iPhone 13"]`, reads the fingerprints, the loaded fonts and a name census, and screenshots map and plate (`out/webkit-*.png`). Delete the folder after | 2026-10-12 (`298794f`): Safari 27.2 UA, world `1C6B-DC73`, plate `72C1-1B7A` on both; Gowun Batang loaded; names on marks 0, overlapping 0; no errors |
| `rendertime` | renderWorld's time under jsdom, colour and ink, world 1, at a rev and now — to tell a test's slowdown from a full run's load | 2026-10-12: `13691e4` 353/624 ms, after (123) 400/619 — the 20 s app test took 10-12 s alone on both sides |
| name census (in the page, no file) | 12 worlds x year 0/500, by screen boxes: names on another town's mark, on the compass, names overlapping, names shown; zoom +1..+3; and 24 region pages built with the app's own export functions (renderWorld + putOnPage + layOutLabelsForExport, every town as a capital). The scripts are in the (123) memory entry's words; re-write them from there | `298794f`: 1440x900 0/0/0 (432-434 names), 1366x650 1/0/0, zoomed 0/0, region pages 0/0 |
| `portgap` | a port's nearest boundary point to its sea, full precision (`PORT=seed:id`), at a rev and now — why a "< 3" test went red on dmath (10:25 Lyalmaen: 2.9999… → 3.0000…, the wall set ON_BANK = 3 by design) | — |
| `out/mathdiff.html` (+ `.js` for Node) | each Math function over 20,000 fixed inputs, hashed bit for bit — which ones an engine computes differently | vs Node: Firefox differs in hypot, sin, cos, tan, pow; Chrome 152 in sin, cos, tan, atan2, atan, acos, exp, log, cbrt (sqrt the same everywhere) |
| `platediff` / `platemag` (+ `out/*.html`) | world 1's first plate part by part / every plate of worlds 1-2 as counts (buildings, trees, roads) and a hash of its building centres, in Node and a browser | Firefox: walls, roads, woods the same; buildings differ (1:0 638 vs 613), in-town and park trees often |
| `out/recent-preview.html` / `.png` | not a probe: the "recently opened worlds" mock (a block under the front page's name box) the reader chose **the minimal version** from, 2026-10-08 → (116) `509c4fa` | — |
| `out/og.html` | not a probe: the SOURCE of `public/og.png`, the 1200×630 link card (world 1 at year 0 via the real renderWorld + deconflict, title and tagline). It imports `/src/…`, so it needs the dev server; see "The link card" below | `public/og.png` 385,770 bytes |

## The link card (`public/og.png`), or any page as a PNG

Headless Edge screenshots a page with its real fonts. With the dev server up on :5173 (it serves
`.claude/probes/out/*.html` too, and their `/src/…` imports), in PowerShell:

```powershell
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$out = "C:\projects\WorldMaker\public\og.png"
$a = @("--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=1",
       "--window-size=1200,630","--virtual-time-budget=12000","--user-data-dir=$(Join-Path $env:TEMP 'wm-og-profile')",
       "--screenshot=$out","http://localhost:5173/.claude/probes/out/og.html")
Start-Process -FilePath $edge -ArgumentList $a -PassThru -Wait -NoNewWindow
```

Called straight (`& $edge …`) it returns at once and writes nothing: `Start-Process -Wait` is what makes it
finish. `--virtual-time-budget` gives the web fonts and the map time to land. The mock above was taken the
same way at 1440,1000. Delete the profile folder afterwards.

Notes — what is NOT a defect (checked 2026-09-25):
- `audit` "castle name crosses the enceinte" 72: the engine's spot; the PAGE moves the name off
  the castle (`clearCastleName`, entry (86)) — 0 on screen.
- `audit` "towers < 6 apart" 3: wall VERTEX spacing, not drawn towers (a suite test keeps drawn
  towers >= 6).
- `audit` "title covers a hamlet" 2 and `overlaps` "town under its own name's tablet" 1: the probe
  uses a rough box; measured against the real tablet box both are 0.
- `audit` "sliver enceinte" 29: a shape index, not a defect.
- `mtdir` "no plate mass within 45deg of the world's mountains" 8: written before relief (90);
  relief-formed towns face `reliefBearing`, not `mountainBearing`, so these are expected.
- `mtdir` "a road out of town into the mountains" 3 (6:2, 9:0, 9:5): one lane END each, lying ON
  the rock's edge — depth 0.00 (`mtlanes`). Judged 2026-09-25: not a defect.
- `mtdir` "a mountain mass over the town (a boundary corner inside it)" 20: the plate draws the rock
  UNDER the town and the town clipped to its outline over it, so the overlap never shows. `mtroads`
  finds town streets over rock outside the outline (valley towns 30-70 units) — also never drawn:
  main and minor roads are clipped to the town; only `suburbRoads` are drawn outside it. Not a defect.
- `ports` "town wall runs along the sea (within 6)" 13: one wall stretch of ~19 by the shore — a sea
  wall. Not a defect.
- `ports` "pier runs over more than 6 of land" 4 (6.6-6.8): the probe samples a pier one unit apart,
  which rounds a land run up by up to a sample. Measured finely (`piers.ts`, 0.02 steps) the worst of
  all 324 piers is 6.00 = PIER_BANK, the design limit. Not a defect (judged 2026-09-26).
- `audit` "ward: 250+ units of dry ground and no buildings" 2 (3:8 market, 11:15 slum): looked at on
  the page (2026-09-26) — 3:8 is the dry wedge of a mostly-water market ward at a bridgehead, named,
  reading as an open market place; 11:15 the strip inside the wall between a gate and the cathedral.
  Slivers no plot fits (city.test `BARE_WARDS`); not defects.
- `platehash` hashes each plate's DRAWING: its layout less `suburbRoadTo` (where its roads out go),
  so `run.sh ab` says what moved on the page.

## Page layout numbers at a window size (`shoot.ps1`, 2026-10-13)

`powershell -File .claude/probes/shoot.ps1 <page> <w> <h> [ko|en] [hash] [-shot]` with the dev server up:
opens `.claude/probes/out/<page>.html#<hash>` in headless Edge at a VIEWPORT of w×h (the window is
made 24×92 larger — headless `--window-size` is the window, not the viewport), and prints what
`out/mock-measure.js` writes after 5 s: bar / map / side column / card / caption rects, toolbar rows,
document height. `out/real-map.html` is map.html + the hint closed + that script; `-shot` also saves
`out/<page>-<w>x<h>-<lang>.png`. Used for (126): 1366×650 map 460×322 → 593×415.
⚠ `--dump-dom` and `--screenshot` disagree: dumping, the viewport is the window less 24×92; shooting, the
viewport IS the window. shoot.ps1 sizes each accordingly (a 1366×650 shot taken with the +24/+92 window
is really 1390×742 — it showed a 345px side column where the measurement said 477).

## Design-review shots (`review-shoot.ps1`, 2026-10-15)

⚠ The PNGs this section names were DELETED on 2026-10-16 at the reader's word (309 files, 218 MB): what each showed is in
the backlog memory as numbers, and every one re-shoots from its list in `out/review/list-*.txt` (a "before" of an old
commit from a worktree of it, see below). The lists, `review.html`, the mocks and `out/ref/` stay.

`powershell -File .claude/probes/review-shoot.ps1 <list.txt> [-dump]` with the dev server up. Each line of the
list is `name|w|h|dpr|mobile|budget_ms|url`; the url is `out/review.html?page=index|map&hash=seed=1[%26city=N]
&lang=ko|en&state=a,b&hint=off&touch=1&w=390&h=844[&measure=1][&recent=1]`, a driver that opens the page in an
iframe, clears `wm:*` storage, and drives it (political | culture | province | ink | play | yearN | settings |
zoom | export | focus | rename | more | list | key | scroll:N | sepia — the third map style, 2026-10-16). PNGs land in `out/review/`; `-dump` prints the
driver's MEASURE json (bar/map/side rects, label sizes in SVG units, box overlaps, focus order) instead. The lists
used for `docs/design-review.md` are `out/review/list-*.txt` (75 shots, three lists run in parallel, ~3 min). The
after-shots of the TOP 5 fixes (2026-10-15) are `list-after-desktop.txt` / `-mobile.txt` / `-crops.txt` → `after-*.png`,
the same driver URLs as the originals, so a before and its after sit side by side; run the crops list last.
The plate commits of 2026-10-15 (hamlet words `3bc80f7`, village palisade `dfb0892`, ground marks `f1247d4`) were
shot as `list-after2.txt` → `after2-*.png` (the hamlet and plate lists again, plus villages and marked grounds) and,
for the towns no earlier shot covered, `list-before-live.txt` → `before-live-*.png` straight off the live site
(`map.html?v=4289422#…`, no driver, so the first-visit hint may show — and write the hash with a literal `&`: the
live page does not decode `%26`, and the first run opened a world called "1&CITY=17"). The tundra plates were shot
again as `list-after3-tundra.txt` → `after3-*.png` once the hummock was made legible (scale 0.55, a darker line), and
the two palisaded villages that keep a castle (2:26, 5:16) as `list-fortvillages.txt` → `live-fortvillage-*.png`.
The UI pass of 2026-10-15 (third side session): `list-keyfold.txt` → `before-keyfold-*` / `after-keyfold-*.png` — the plate
key's fold toggled twice (`state=key,key`), the "before" served from a worktree of `0cbfdc4` on :5174 (`git worktree add`,
a `cmd /c mklink /J` junction to node_modules, `review.html` copied in, `npx vite --port 5174`). ⚠ Shot WITHOUT the
script's `--hide-scrollbars`: with it headless Edge gives scrollbars no width, and the bug (a scrollbar that takes 15px
from the key's room) cannot show — the two shots came out byte-identical. `list-icons.txt` / `list-icons2.txt` /
`list-icons-crops.txt` → `after-icons-*.png`, `after-crop-icons-*.png` — the drawn signs (icons.ts) at 2x and in 3x crops.
`list-mocks.txt` → `mock-landing-*.png` (`out/mock-landing.html?variant=cols|order&recent=1`: the front page in two columns
under 720px tall, today's world before the recent list) and `mock-province*.png` (`out/mock-province.html?seed=N&labels=24`:
the province view tinted by realm — a module script injected INTO the iframe, which must say `document`, not the driver's
own `d`: the first run threw silently and shot the old view). After-shots of the later passes: `list-polish.txt` →
`after-polish-*.png` (first-visit words, "#" seed sign, "8 / 28", the export menu with the chips stepped aside, the
editor's caption), `list-colour.txt` → `after-colour-*.png` (keys painted as the map paints, provinces by realm; befores
are the review's political-d-ko / culture-d-ko / province-d-ko), `list-ink.txt` → `after-ink-*.png` (bold region names;
befores ink-d-ko / ink-d-en), `list-landing.txt` → `after-landing-*.png` (the two-column front page under 720px tall;
before landing-l-ko, mock mock-landing-cols-l-ko-recent).
Refactor proofs (2026-10-16): `list-tok-before.txt` / `list-tok-after.txt` → `tok-before-*` / `tok-after-*.png` (the colour
tokens of theme.css: 6 of 16 byte-identical, the other 10 differ by a channel delta of exactly 1 inside the side panels —
the #f6efdc → #f6efdd unification) and `list-split-after.txt` → `split-after-*.png` (the app.ts split: 14 of 16
byte-identical with `tok-after-*`; the two landings differ only because the preview is the DAY's world, 10-15 → 10-16).
`pngdiff.ps1 <dir> <a.png> <b.png>` (here, LockBits) prints differing pixels, max channel delta and their box;
`compare-shots.sh <before-prefix> <after-prefix>` cmp's every `<before-prefix>-*.png` in `out/review/` against its
after and runs pngdiff on the pairs that differ. `tokenize.mjs` is the script that rewrote theme.css's recurring
literals into `var(--x)` outside comments (exact value, no colour arithmetic).
After the deploy of `04ee31e` (2026-10-16): `list-live-after.txt` → `live-after-*.png`, four pages straight off the live site
(no driver, hint showing), for the record beside the DOM numbers measured in the app's browser pane.
The sepia style (2026-10-16, sepiaStyle.ts — the reader showed an anime world map on burnt parchment, `out/ref/slime-map.webp`,
sampled on a 50px grid by `out/ref/sample.ps1` → `out/ref/ref.png`): `out/mock-sepia.html?seed=1&lang=ko&variant=a|b|c|atlas|gloom|none
[&view=political][&zoom=3]` recolours the REAL page in place (world 1 in its own chrome, key and all) — `list-mock-sepia.txt` /
`-sepia2.txt` / `-sepia3.txt` → `mock-sepia-*`, `mock2-sepia-*`, `mock3-*.png` (a: sepia, b: a third of the hue kept, c: a + grid,
atlas: a hand-tinted antique atlas, gloom: dark parchment). The reader chose a, the ink kept, the plate untouched. ⚠ A filter on
the land (feDropShadow) and a feTurbulence grain were tried and dropped: a filter over the map is rasterized again at every
zoom and pan, and rAF-timed measurements are impossible while the pane is hidden (rAF pauses) — the shadow is three offset
coast bands under the land instead. As built: `list-sepia.txt` → `sepia-*.png` (terrain, political, province, zoom, 1366 en,
phone, year 300).

## Reading a red CI run, and a test worker that dies (2026-10-16)

The job's log needs a sign-in (REST 403 "Must have admin rights"; the web UI says "Sign in to view logs"), but
CHECK-RUN ANNOTATIONS are public: the workflow runs `npm test -- --reporter=default --reporter=github-actions`, so
a failed test is an annotation (`/repos/kutanxx/WorldMaker/check-runs/<job id>/annotations`). A red run with NO
test annotation is a worker that died. Reproduce as the runner has it: `CI=true npx -y -p node@20 -c "node
./node_modules/vitest/vitest.mjs run --minWorkers=1 --maxWorkers=2"` (plain `npx vitest` inside `-c` fails on an
npm workspace message; `--maxWorkers` alone conflicts with minThreads). Memory: `HEAP_GC=1 ... run src/ui/app.test.ts
--logHeapUsage --reporter=verbose` logs the heap each test RETAINS (the collector is reached from inside the test
through v8's flags; a worker gets no `--expose-gc`); `HEAP_SNAP=10 HEAP_SNAP_DIR=<dir>` writes a snapshot after the
10th test, and `node --max-old-space-size=6000 heap-retainers.mjs <snapshot> SVGElementImpl 80` prints the retainer
path of the biggest detached SVG elements to a root (BFS over reverse edges, 80 hops — a DOM parent chain is deep).
What it found: app.ts's window listeners (fixed: one AbortSignal, `destroy()`), pending requestAnimationFrame
callbacks (jsdom's frames never come while a test runs; cancelled on destroy) and nwsapi's per-selector first-result
cache (`vitest.setup.ts` empties it after every test). 3.8 GB → 87 MB.
`out/crop.html?src=review/x.png&x=..&y=..&z=2` shot at `--force-device-scale-factor=3` is a magnified crop.
⚠ Windows headless Edge will not open a window under ~490px wide (390 asked, 492 given) — hence `w=390&h=844`
on a 520px window. ⚠ `--touch-events=enabled --use-mobile-user-agent` do not make `(pointer: coarse)` true; the
stylesheet rewrite (`touch=1`) does. ⚠ `state=copy` hangs forever on the copy-link `window.prompt` fallback.
