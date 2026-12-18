// The gazetteer's chronicle section of worlds 1..3 in both languages, one line per chronicle line — to
// diff one commit's against another's (bash run.sh chronsect [rev]), and the FNV the byte-lock pins.
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { worldToGazetteer } from "C:/projects/WorldMaker/src/engine/gazetteer";

const chronicleOf = (md: string, head: string) => {
  const from = md.indexOf(head);
  const next = md.indexOf("\n## ", from + head.length);
  return md.slice(from, next === -1 ? undefined : next);
};
const fnv = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
for (const seed of [1, 2, 3]) {
  const { world } = generateWorld({ ...DEFAULT_PARAMS, seed });
  const h = simulateHistory(world, seed);
  for (const [lang, head] of [["en", "## Chronicle"], ["ko", "## 연대기"]] as const) {
    const sect = chronicleOf(worldToGazetteer(world, h, lang), head);
    console.log(`# seed ${seed} ${lang} fnv ${fnv(sect)} lines ${sect.split("\n").filter((l) => l.startsWith("- ")).length}`);
    for (const l of sect.split("\n")) if (l.startsWith("- ")) console.log(`${seed} ${lang} ${l}`);
  }
}
