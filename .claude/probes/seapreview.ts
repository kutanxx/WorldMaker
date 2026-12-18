// Preview page for the sea routes: rule A vs B (see searoutes.ts), worlds 1 and 11, year 0 and 500,
// red-dashed vs navy-dashed. OUT=<file.html>
process.env.NOMAIN = "1";
import { writeFileSync } from "node:fs";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS, type World } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";
import { BIOME_COLORS } from "C:/projects/WorldMaker/src/engine/biome";
import { riverSize } from "C:/projects/WorldMaker/src/engine/rivers";
import { roadsInUse } from "C:/projects/WorldMaker/src/engine/worldRoads";
import { properName } from "C:/projects/WorldMaker/src/ui/properName";
import { seaNet, puller } from "./searoutes";

const smooth = (pts: [number, number][]) => {   // midpoint quadratics, the way the map draws its roads
  if (pts.length < 3) return "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L");
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i + 1 < pts.length; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; d += `Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}`; }
  const e = pts[pts.length - 1]; return d + `L${e[0].toFixed(1)},${e[1].toFixed(1)}`;
};
const worlds = new Map<number, { w: World; f: Map<number, number>; net: ReturnType<typeof seaNet>; base: string; pull: ReturnType<typeof puller> }>();
for (const s of [1, 11]) {
  const w = generateWorld({ ...DEFAULT_PARAMS, seed: s }).world;
  const h = simulateHistory(w, s);
  const f = new Map(h.cityFoundings.map((x) => [x.cityId, x.year]));
  const g = w.grid;
  const byBiome = new Map<number, string>();
  for (let i = 0; i < g.count; i++) { if (w.terrain[i] === OCEAN) continue; byBiome.set(w.biome[i], (byBiome.get(w.biome[i]) ?? "") + "M" + g.polygons[i].map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L") + "Z"); }
  const maxF = w.riverNet.reduce((m, sg) => Math.max(m, sg.f), 0);
  const rivers = w.riverNet.map((sg) => `<path d="M${sg.x1.toFixed(1)},${sg.y1.toFixed(1)}L${sg.x2.toFixed(1)},${sg.y2.toFixed(1)}" stroke="#5b83a6" stroke-width="${[0.9, 1.5, 2.1][riverSize(sg.f, maxF)]}" vector-effect="non-scaling-stroke" stroke-linecap="round"/>`).join("");
  const base = `<symbol id="base${s}" viewBox="0 0 ${g.width} ${g.height}"><rect width="${g.width}" height="${g.height}" fill="${BIOME_COLORS[OCEAN]}"/>${[...byBiome].map(([b, d]) => `<path d="${d}" fill="${BIOME_COLORS[b]}"/>`).join("")}${rivers}</symbol>`;
  worlds.set(s, { w, f, net: seaNet(w), base, pull: puller(w) });
}
const star = (cx: number, cy: number) => { let d = ""; for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.9 : 4.2, a = -Math.PI / 2 + (i * Math.PI) / 5; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1); } return d + "Z"; };
const panel = (s: number, rule: "A" | "B", year: number, ink: string, title: string) => {
  const { w, f, net, pull } = worlds.get(s)!;
  const stands = (id: number) => (f.get(id) ?? 0) <= year;
  // the roads and the sea routes follow the chronicle together (the roads own rule over both); a sea
  // route no cheapest way uses even when every town stands is left out
  const pairs = rule === "A" ? net.A : net.B;
  const all = [...w.roads.map((r) => ({ a: r.a, b: r.b, effort: r.effort })), ...pairs.map(([a, b]) => ({ a, b, effort: net.sea(a, b) }))];
  const kept = roadsInUse(all, () => true);
  const edges = all.filter((_, k) => k < w.roads.length || kept[k]);
  const use = roadsInUse(edges, stands);
  const inUse = use.slice(0, w.roads.length);
  const px = (c: number) => w.grid.points[c * 2], py = (c: number) => w.grid.points[c * 2 + 1];
  const roadD = w.roads.filter((_, k) => inUse[k]).map((r) => smooth(r.cells.map((c) => [px(c), py(c)] as [number, number]))).join("");
  const E = edges.slice(w.roads.length).filter((_, k) => use[w.roads.length + k]).map((e) => [e.a, e.b] as [number, number]);
  const seaD = E.map(([a, b]) => smooth(pull(net.route(a, b)))).join("");
  const ids = w.cities.filter((c) => stands(c.id));
  const marks = ids.map((c) => c.isCapital
    ? `<path d="${star(c.x, c.y)}" fill="#3c2f1c" stroke="#f3ead2" stroke-width="0.7"/><text x="${c.x + 5}" y="${c.y + 3}" font-size="11" font-weight="600" fill="#2a2118" stroke="#f3ead2" stroke-width="2" paint-order="stroke">${properName("ko", c.name)}</text>`
    : `<circle cx="${c.x}" cy="${c.y}" r="${c.coastal ? 2.6 : 2.2}" fill="${c.coastal ? "#24425e" : "#3c2f1c"}" stroke="#f3ead2" stroke-width="0.9"/>`).join("");
  const kmSea = E.reduce((t, [a, b]) => t + net.sea(a, b) * 3, 0);
  const note = `${year}년 · 선 읍 ${ids.length}(항구 ${ids.filter((c) => c.coastal).length}) · 길 ${inUse.filter(Boolean).length} · <b>뱃길 ${E.length}</b>${E.length ? ` (합 ${Math.round(kmSea).toLocaleString()}km)` : ""}`;
  return `<figure><svg viewBox="0 0 ${w.grid.width} ${w.grid.height}"><use href="#base${s}"/>
  <path d="${roadD}" fill="none" stroke="#f3ead2" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  <path d="${roadD}" fill="none" stroke="#7a2a1a" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  <path d="${seaD}" fill="none" stroke="${ink}" stroke-width="1.3" stroke-dasharray="5 3.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  ${marks}</svg><figcaption><b>${title}</b><br>${note}</figcaption></figure>`;
};
const RED = "#7a2a1a", NAVY = "#3f5d78";
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>뱃길 미리보기</title><style>
body{margin:16px;background:#f3ead2;color:#2a2118;font:14px/1.45 system-ui,sans-serif}
h1{font-size:17px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 6px} p{margin:0 0 10px;color:#5a4a33;max-width:1100px}
.row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:10px}
figure{margin:0} svg{width:100%;height:auto;display:block;border:1px solid #b9a77f} figcaption{margin-top:4px;font-size:13px}
</style></head><body><svg style="display:none">${[...worlds.values()].map((x) => x.base).join("")}</svg>
<h1>뱃길 — 어떤 항구끼리 잇나, 어떻게 보이나</h1>
<p>실제 데이터(세계 1 소덴드, 세계 11)로 그림. 붉은 실선 = 지금 있는 길(연표 방식 그대로), <b>점선 = 뱃길</b>. 파란 점 = 항구, 갈색 점 = 내륙 읍, 별 = 수도. 길과 뱃길은 함께 연표를 따른다 — 그해 선 읍 사이의 가장 싼 길(땅과 바다를 합쳐) 위에 있는 것만(지금의 길 규칙 그대로, 아직 안 선 항구 자리를 지나갈 수 있음). 뱃길의 모양은 바다 칸을 따라가는 가장 짧은 물길.</p>
<p><b>(가) 모든 항구를 바다 이웃끼리</b> — 길과 같은 규칙(두 항구보다 서로에게 더 가까운 제3의 항구가 없으면 잇는다). 12세계 128개(세계당 약 11), 항구 139곳 중 133곳에 뱃길. 해안을 따라 길과 나란히 가는 뱃길이 많다.<br>
<b>(나) 바다가 더 나은 곳만</b> — (가) 가운데 길로는 못 가거나, 길로 가면 1.5배 넘게 먼 것만. 12세계 41개(세계당 약 3.4) — 만을 가로지르는 배, 섬으로 가는 배. 해안과 나란한 뱃길은 없다.</p>
<h2>세계 1, 500년(모든 읍) — 붉은 점선</h2><div class="row">${panel(1, "A", 500, RED, "(가) 모든 항구를 바다 이웃끼리")}${panel(1, "B", 500, RED, "(나) 바다가 더 나은 곳만")}</div>
<h2>세계 11(섬이 있는 세계), 500년 — 붉은 점선</h2><div class="row">${panel(11, "A", 500, RED, "(가) 모든 항구를 바다 이웃끼리")}${panel(11, "B", 500, RED, "(나) 바다가 더 나은 곳만")}</div>
<h2>세계 1, 0년(첫 화면) — 길과 뱃길이 함께 연표를 따름: 그해 선 읍 사이의 가장 싼 길(땅+바다) 위에 있는 것만</h2><div class="row">${panel(1, "A", 0, RED, "(가)")}${panel(1, "B", 0, RED, "(나)")}</div>
<h2>선의 색 — 세계 11, (나), 500년</h2><div class="row">${panel(11, "B", 500, RED, "붉은 점선 (길과 같은 잉크 — '길'의 한 종류)")}${panel(11, "B", 500, NAVY, "남색 점선 (바다 이름과 같은 잉크 — '바다'의 것)")}</div>
</body></html>`;
writeFileSync(process.env.OUT!, html);
console.log("preview", process.env.OUT);
