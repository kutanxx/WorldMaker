# How the owner works (observed across sessions)

> Exported on 2026-12-19 from the working notes the project kept while it was built with Claude Code, so the work survives a fresh machine and can be continued by any agent. Read `AGENTS.md` at the repo root first. Hashes, bundle names and counts are as of the date in each entry; re-measure before relying on one.

First observed over the 2026-09-12~14 session (12 commits); each later session added to it (last 2026-10-08).

- **Korean.** Reply in Korean. The repo's own convention stays English: commit messages, code
  comments, test names. The memory files are mixed; `docs/agent/backlog.md` is Korean.
- ★ **The site is NOT a phone product (2026-09-25).** Asked to check the plates "on your phone", they
  answered *"왜 폰에서 봐야해? 휴대폰용은 아닌데"*. The "reviews on a real phone" line below came
  from past sessions where they happened to report from a phone; it was never the target. Ask for a
  look at **the live site** (desktop is the primary screen), not a phone check, and do not add
  phone-only polish unless they raise it. Past phone fixes stand.
- **They review the LIVE site and say what looks off in plain words** (in 2026-09 often from a phone) — *"이상해"*,
  *"위치가 안 맞아"*, *"더보기 버튼이 아직도 이상한데?"*. Every such report this session was a real
  defect, once a 1.8px baseline mismatch. **Treat the report as correct, measure it, don't argue** —
  and when they say it's *still* off after a fix, there is another layer (the "more" button had
  three: order → flex centring → line-height).
- **Short approvals mean the whole thing, end to end**: *"해줘"*, *"응 해줘"*, *"그렇게 해"*,
  *"셋 다 돌려줘"*, *"손대고 있어"*. That means measure → TDD → full suite + tsc + build → commit on
  `main` → push → wait for the deploy → **re-measure on the live site** → update memory → report.
  They approved commit+deploy once (*"커밋·배포까지 갈까?" → "그렇게 해"*) and every fix since shipped
  the same way.
- **"다 해야 해?" means triage**: split into *really visible / cheap to fold in / skip*, with a
  recommendation. **"어떻게 할래?"** means give your recommendation, not a menu.
- **They probe design with questions** — *"크게보기 버튼은 크게 볼려고 쓰는 버튼이야? 어차피 확대
  되잖아?"* Answer with a measurement; that question exposed a label that promised magnification it
  did not deliver (+11% on a phone, 0 new names).
- **They usually take the recommendation, sometimes pick another option** (e.g. dropped the chip's
  icon entirely rather than swap it; 2026-09-25 chose "hide unfounded towns from the list" over my
  "grey them out + founding year", knowing it costs 20 row insertions per play). Follow their pick
  and say what it costs or buys in numbers — put the cost IN the option's description when asking.
- **"뭔가 어색해" with no place named (2026-09-24)** — they could not say where or why. It was the
  thing just shipped (the 2-column key): measured, it stood 5px left of its own heading and its
  second column lined up with nothing. Start with the latest change, measure alignment against the
  neighbours (left text edges, right edges), mock the fix in the page, then ship.
- **A design choice goes through AskUserQuestion with previews when it changes behaviour, not just
  looks** — they answered in one line and added to it ("너가 추천한 거랑 아이콘 모양도 바꾸자":
  the recommendation AND a new icon). Read the answer for the extra part.
- **"그것들도 너가 확인해봐" (2026-09-24)** — items I had parked as "only the user can judge" (does
  the chip bother you? is the caption read?) they handed back. Both turned out measurable: towns
  under the chip, and caption reading time vs the play pace (12 chars/sec). Before parking an item
  as "the user's call", look for the number that would answer it.
- **No tablet (2026-09-24: *"태블릿이 없어서 잘모르겠어"*).** They review on desktop (in 2026-09
  sometimes from a phone); tablet behaviour can't come from them. Reproduce it (rewrite the pointer
  queries, see `docs/agent/verification.md`) and harden what emulation can't show instead of asking.
- **"응 추천대로 해줘" after I had said "I'll ask about #1 with a preview first" (2026-09-24, city
  plate feedback)** — I still asked (AskUserQuestion, three options with ASCII previews of the
  desktop and phone layouts, each with its measured plate size) and they took the recommendation in
  one tap. Keep the promise: it costs one tap, and it is the only layout decision they see before it
  ships. Everything else in "추천대로" went end to end without further questions.
- **"다 너 스스로 생각하고 해결까지… 스스로 판단하고 고쳐" (2026-09-24, city composition)** delegates the DESIGN calls too, not just the execution: no AskUserQuestion was needed. What worked: a full census of 336 plates by a Node probe → fix the biggest defects in themed commits, each with before/after numbers and a re-pinned byte-lock stating what moved → push each → live check at the end. Report back in triage form (what was wrong, how many, what it is now), and name what is left.
- **"잘 나오네. 겹치는거나 이런 것들 다 확인한거지?" (2026-09-24)** — a pleased user asking whether the job was complete. The honest answer was "not all of it", then the measurement (a pairwise census found 513 + 377 + 213… overlaps) and the fix, end to end, without asking. Answer "did you check X?" with what was and wasn't measured, never a reassuring yes.
- **They ask what a shorthand means** (*"a1이라면?"*) — don't lean on backlog labels (A1, ㊾, (57))
  without saying what they are.
- **They want clean handoffs**: at the end of a long session they ask for what-was-done /
  what-is-left organised for the next session (see the ▶▶ block of `docs/agent/backlog.md`).
  2026-09-25 they did it TWICE in one session: after the first handoff they asked whether the context
  had been compacted, then said *"그럼 이어서 진행해"* and four more items shipped; the second
  *"여기서 한번 끊고 새 세션에서 하자"* needed only a check, because every item had been written into
  the backlog as it shipped. Keep recording each item when it ships, not at the end.
- **"어떤걸 가?" (2026-09-25) = "which do YOU pick?"** — same family as "어떻게 할래?": answer with one
  pick, not the menu again, then keep any question already promised. They took the pick (①+③) and,
  shown a preview drawn from real data, chose my corrected recommendation in one tap. When the
  preview proves an earlier recommendation wrong, say so plainly — they did not mind.
- **"이어서 다 해줘" (2026-09-26)** — after I offered one item and "I'll research and ask with a
  preview first": everything left, end to end, design calls delegated (no question asked; 4 items
  shipped or closed). Items I had called "skip" were measured instead of skipped, and closed with the
  numbers (A4: a probe artifact and two wards that read fine on the page).
- **A handoff also means "turn everything off" (2026-09-26: *"켜져있는 로컬호스트 등등 다 꺼줘"*)** —
  stop the dev server (preview_stop), close the browser pane's tabs, and check no node process or
  dev port (5173/4173) is left; say so in the handoff report along with done / to do.
  2026-09-28 *"여기서 일단 다 정리해줘"* asked for the same without naming it: servers and tabs off, the tree
  and origin checked, the backlog's older ✅ entries moved to the archive, the probes README brought up to
  date — then the report. The same words on 2026-09-30, 2026-10-08 and four times on 2026-10-12 meant the same (once as *"…다 정리해줘. 그리고 남은 것들도 해결해줘"*: fix the listed leftovers FIRST, then the wrap-up, so the record describes the final state) (with a consolidate-memory
  pass: stale lines fixed, moved text checked line by line against the archive, the session's scratchpad probes
  saved into `.claude/probes/`, temp folders it made deleted). It is a routine now: do all of it without asking.
- **"다음 작업들을 스스로 다 진행해줘. 그리고 … 좋은 아이디어가 있으면 얘기해줘" (2026-09-27)** — remaining
  limits done end to end with design delegated (3 commits), and new-feature ideas researched (background
  agent + my own numbers) and PROPOSED, not built. Asked with a multi-select AskUserQuestion, they picked
  **sea routes + a B&W print map** over my recommended travel planner — the second time they chose off my
  recommendation (see A1's "hide"). Follow the pick; put cost in each option.
- **"근데 이게 있어야 하는 이유가 뭐야?" (2026-09-28)** — asked of a feature I had EXTRAPOLATED (a B&W city plate,
  after they chose the B&W world map), when I offered to build it. The right answer was measured and
  candid: what it fixes in numbers (the colour plate printed in grey loses its houses, streets and
  districts), who would use it (few), what it costs, and that no one had asked — "not essential, hold".
  They answered *"그냥 흑백은 하지말자"*. Offer extrapolations as optional, with the case against
  them stated; do not re-propose a declined one.
- **"3개는 빼고 다른거 없어?" (2026-09-28)** = new candidates beyond the ones already offered, not the same
  list again. Then *"예시를 보여줘" / "예시 보고 결정할께"*: they decide from a demo they can click (the
  rename demo), and *"추천대로 해"* after it approves the recommended option end to end. When the build
  had to depart from the demo (the rename button went onto the map: in the toolbar the English bar went
  to two rows), say so plainly in the report with the number, and offer to move it.
- **"그럼 ui도 다시 한번 봐줘" (2026-09-28)** = a review, not a build: I went over the live UI at desktop sizes, measured what looked off, reported defects / small things / one design question with numbers, and asked (AskUserQuestion, multi-select + a previewed layout question). They took all three recommended fixes and "keep" for the layout, then the fixes shipped end to end. Count every floating control when claiming "nothing is covered" — I first missed the plate zoom buttons (7 of 34).
- **"다음 작업들 뭐있어?" (2026-09-28, 8th session, first message)** — the backlog had no defects left and every older
  candidate had been passed on once. What worked: re-measure the limits (unchanged), research NEW candidates in the
  direction of their past picks (sea routes, B&W print, rename = "the map as an author's artifact"), bring them with
  evidence + the case against, recommend one, ask with AskUserQuestion. They took the recommendation.
- **"흑백이 필요한 이유는 뭐야?" (same session)** — asked right after picking, of a phrase in my option ("채색·흑백 모두").
  Not a rejection: they wanted the reason. Answered with numbers (a book's interior is one ink — print cost; the colour
  map in grey loses sea vs tundra), who does NOT need it, and what including it costs; then asked the scope — they
  kept both. Compare the city-plate B&W case (they dropped it after the same kind of answer): the answer decides.
- **"너가 보기엔 더이상 작업할건 없어보여?" (2026-09-30)** — my judgment, not a list. The honest answer came from a census of
  the feature just shipped (576 exports), not from the backlog: it found three real defects in it. They picked two of my
  three recommended fixes (not the speed one) — follow the pick, and say in the report what was left and why.
- **"이번엔 너가 페이지를 보고 부족한 점이나 고쳐야 할 점, 비효율적인 부분, 처음 보는 사람들이 보기 편한지 등등 싹 다 찾아줘"
  (2026-10-08)** = a full audit as a first-time visitor, on the LIVE site, every claim measured (12 worlds, 1440×900 + 1366×650 +
  1920×960, exports captured not downloaded) plus a background research agent on comparable tools. Reported in four groups
  (틀린 것 / 작업이 날아가는 것 / 처음 온 사람 / 속도) with a recommendation, then AskUserQuestion with three multi-select
  questions (defect bundles, first-impression bundles, research-first features), cost in every option. They took all four
  defect bundles, 2 of 4 first-impression ones (not the layout change, not river names) and research-first for one feature;
  then picked its minimal version from a mock IMAGE (the real landing + the proposed block, shot with headless Edge).
  Departures from the plan found by measuring (a button that wrapped the English bar, a default that starved a list at
  1366×650) were made and stated plainly in the report — no complaint.
- **"너가 보기에는 … 잘됬다고 생각해?" (2026-10-12)** = my honest verdict, graded, weaknesses first-class (no real users; my own over-investment in plates). Then *"다른 지도 메이커보다 더 좋은 모양과 모습… 스스로 생각하고 나한테 물어보지 말고 진행해. 그리고 결과를 말해줘"*: design fully delegated, NO questions — research agent + my own magnified look → one restyle shipped end to end, report with before/after numbers and the cost (view switch slower).
- **"도시 지도쪽도 다 해결한거야?" (2026-10-12)** — a check that the job was whole. The honest answer was "no — only the shared frame, compass and font", what was and was not looked at, and an offer to run the same pass; they answered *"응 … 똑같이 진행해줘"* and it shipped end to end. Never round a partial job up to "done".
- **"도시랑 세계 지도는 랜덤으로 나오는게 아니야?" (2026-10-12)** — the user does not hold the seed model in mind (it is not obvious from the page). Explain plainly: a new world is a random NUMBER; the same number always gives the same world and the same town plates; a restyle changes the drawing, not the world. Say when a change does alter existing towns (the forest plates gained trees). Then *"세계를 그때마다 달라지는게 좋지 않아?"* — a real design question, not a misunderstanding to correct: answered with both sides (variety comes from new numbers; the same link differing by browser is accident, which hurts a novelist or a GM sharing a map) and an offer of deliberate variety (re-roll a plate, the roll kept in the link); they chose *"추천대로 같은 링크는 어디서나 같게"*.
- **"이어서 진행해" after a handoff = work down the handoff's own to-do list**, in its order, asking
  only the questions the list said it would ask (A1's design question). "A6을 진행" style replies
  approve a written proposal by its label — do what the proposal said, report its numbers.
