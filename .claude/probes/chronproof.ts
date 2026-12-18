// Substitution proof behind a chronicle re-pin (2026-10-08, (116) `5ba84b9`): the OLD chronicle (a
// snapshot in rev/), with every count of cells turned into the new area wording and "현재" dropped from
// a century's head, must equal the NEW chronicle (working tree) byte for byte, line for line, seeds 1-3,
// both languages. A template: for the next wording change, rewrite the .replace rules to that change.
// Run: bash run.sh chronproof <old rev>   (two trees — run.sh snapshots rev/ and does NOT rewrite paths)
import { generateWorld as genOld } from "C:/projects/WorldMaker/.claude/probes/rev/src/engine/world";
import { simulateHistory as simOld } from "C:/projects/WorldMaker/.claude/probes/rev/src/engine/history";
import { worldToGazetteer as gazOld } from "C:/projects/WorldMaker/.claude/probes/rev/src/engine/gazetteer";
import { generateWorld as genNew } from "C:/projects/WorldMaker/src/engine/world";
import { simulateHistory as simNew } from "C:/projects/WorldMaker/src/engine/history";
import { worldToGazetteer as gazNew } from "C:/projects/WorldMaker/src/engine/gazetteer";
import { cellsToKm2, formatArea, formatAreaChange } from "C:/projects/WorldMaker/src/engine/area";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";

const section = (md: string, marker: string) => md.slice(md.indexOf(marker)).split("\n").filter((l) => l.startsWith("- "));
let changed = 0, same = 0, bad = 0;
for (const seed of [1, 2, 3]) {
  const p = { ...DEFAULT_PARAMS, seed };
  const km = (n: string) => cellsToKm2(Number(n), p);
  const wOld = genOld(p).world, wNew = genNew(p).world;
  const hOld = simOld(wOld, seed), hNew = simNew(wNew, seed);
  for (const lang of ["ko", "en"] as const) {
    const marker = lang === "ko" ? "## 연대기" : "## Chronicle";
    const oldL = section(gazOld(wOld, hOld, lang), marker), newL = section(gazNew(wNew, hNew, lang), marker);
    if (oldL.length !== newL.length) { console.log(`seed ${seed} ${lang}: ${oldL.length} vs ${newL.length} lines`); bad++; continue; }
    const A = (n: string) => formatArea(km(n), lang);
    const C = (a: string, b: string) => formatAreaChange(km(a), km(b), lang);
    oldL.forEach((o, i) => {
      const want = lang === "ko"
        ? o.replace(/(\d+)칸을 지키던 끝/, (_, n) => `${A(n)}를 지키던 끝`)
            .replace(/최대 판도에 이르다 — (\d+)칸/, (_, n) => `최대 판도에 이르다 — ${A(n)}`)
            .replace(/\((\d+) → (\d+)칸\)/, (_, a, b) => `(${C(a, b)})`)
            .replace(/년 현재 —/, "년 —")
            .replace(/\((\d+)칸\)\. 사람의 땅은 (\d+)칸\./, (_, a, b) => `(${A(a)}). 사람이 사는 땅은 ${A(b)}.`)
        : o.replace(/holding (\d+) tiles to the last/, (_, n) => `holding ${A(n)} to the last`)
            .replace(/greatest extent, (\d+) tiles/, (_, n) => `greatest extent, ${A(n)}`)
            .replace(/\((\d+) → (\d+) tiles\)/, (_, a, b) => `(${C(a, b)})`)
            .replace(/ at (\d+) tiles, of (\d+) tiles settled\./, (_, a, b) => ` at ${A(a)}, of ${A(b)} settled.`);
      if (want !== newL[i]) { bad++; if (bad < 6) console.log(`MISMATCH seed ${seed} ${lang} #${i}\n  old  ${o}\n  want ${want}\n  new  ${newL[i]}`); }
      else if (want !== o) changed++; else same++;
    });
    console.log(`seed ${seed} ${lang}: ${newL.length} lines`);
  }
}
console.log(`lines changed by the substitution: ${changed}, untouched: ${same}, mismatches: ${bad}`);
