// How a town plate would look in one ink (preview only, not the product): the real renderCity, run under
// jsdom, re-inked two ways — engraved (houses solid ink, streets white, water hatched, like the old
// engraved town plans) and line (houses drawn in outline, like an architect's plan). OUT=<file.html>
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { generateCityLayout, cityContext } from "C:/projects/WorldMaker/src/engine/city";
import { renderCity } from "C:/projects/WorldMaker/src/ui/svgCityRenderer";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;

const INK = "#1b1612", PAPER = "#ffffff";
const NS = "http://www.w3.org/2000/svg";
type Variant = "engraved" | "line";

const lightness = (c: string): number | null => {
  const v = c.trim().toLowerCase();
  if (v === "white") return 1;
  if (v === "black") return 0;
  let m = /^#([0-9a-f]{3})$/.exec(v);
  const hex = m ? m[1].split("").map((d) => d + d).join("") : (/^#([0-9a-f]{6})$/.exec(v) ?? [])[1];
  if (hex) return (0.2126 * parseInt(hex.slice(0, 2), 16) + 0.7152 * parseInt(hex.slice(2, 4), 16) + 0.0722 * parseInt(hex.slice(4, 6), 16)) / 255;
  m = /^rgba?\(([^)]+)\)$/.exec(v);
  if (m) { const [r, g, b] = m[1].split(",").map(Number); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  return null;
};

function inkPlate(svg: SVGSVGElement, variant: Variant, id: string): void {
  const all = (sel: string) => [...svg.querySelectorAll(sel)];
  const set = (sel: string, attrs: Record<string, string>) => { for (const e of all(sel)) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); };
  // engraved water: horizontal hatching, closer in the deep water than in the shallows
  const defs = svg.querySelector("defs")!;
  const pattern = (pid: string, gap: number, w: number) => {
    const p = document.createElementNS(NS, "pattern");
    p.setAttribute("id", pid); p.setAttribute("patternUnits", "userSpaceOnUse"); p.setAttribute("width", "8"); p.setAttribute("height", String(gap));
    const l = document.createElementNS(NS, "line");
    for (const [k, v] of Object.entries({ x1: "0", y1: String(gap / 2), x2: "8", y2: String(gap / 2), stroke: INK, "stroke-width": String(w) })) l.setAttribute(k, v);
    p.appendChild(l); defs.appendChild(p);
  };
  pattern(`${id}-deep`, 1.9, 0.35); pattern(`${id}-shallow`, 3.2, 0.3);
  // rock: a stipple under its hachures, standing in for the grey the colour plate gives it
  {
    const p = document.createElementNS(NS, "pattern");
    for (const [k, v] of Object.entries({ id: `${id}-rock`, patternUnits: "userSpaceOnUse", width: "3.4", height: "3.4" })) p.setAttribute(k, v);
    for (const [cx, cy] of [[0.8, 0.8], [2.5, 2.5]]) {
      const d = document.createElementNS(NS, "circle");
      for (const [k, v] of Object.entries({ cx: String(cx), cy: String(cy), r: "0.36", fill: INK })) d.setAttribute(k, v);
      p.appendChild(d);
    }
    defs.appendChild(p);
  }
  svg.querySelector(":scope > rect")!.setAttribute("fill", PAPER);
  set(".water", { fill: `url(#${id}-deep)` });
  set(".water-shallow", { fill: `url(#${id}-shallow)` });
  set(".moat", { stroke: INK, "stroke-opacity": "1", "stroke-width": "5", "stroke-dasharray": "0.35 1.5" });
  set(".boundary, .park", { fill: PAPER });
  for (const w of all(".ward")) { w.setAttribute("fill", "none"); w.removeAttribute("fill-opacity"); w.setAttribute("pointer-events", "all"); }
  if (variant === "engraved") {
    set(".building", { fill: INK, stroke: PAPER, "stroke-width": "0.25" });
    set(".road-minor-casing", { stroke: PAPER });
    set(".road-minor", { stroke: PAPER });
  } else {
    set(".building", { fill: PAPER, stroke: INK, "stroke-width": "0.45" });
    set(".road-minor-casing", { stroke: INK, "stroke-width": "2.2" });
    set(".road-minor", { stroke: PAPER });
  }
  set(".road-main-casing, .castle-approach-casing", { stroke: INK });
  set(".road-main, .castle-approach", { stroke: PAPER });
  // the town's great buildings: white inside a heavy line, the ridges drawn — as an engraved plan shows a
  // church open among the black houses
  for (const g of all(".cathedral-church, .guild-hall")) {
    for (const p of g.querySelectorAll("polygon")) { p.setAttribute("fill", PAPER); p.setAttribute("stroke", INK); p.setAttribute("stroke-width", "0.9"); }
    for (const l of g.querySelectorAll("line")) { l.setAttribute("stroke", INK); l.setAttribute("stroke-width", "0.5"); }
  }
  set(".wall-seg", { stroke: INK });
  set(".wall-seg-inner", { stroke: PAPER, "stroke-width": "0.8" });
  set(".tower, .castle-tower, .castle-turret, .castle-outer-tower, .barbican", { fill: INK, stroke: PAPER });
  set(".gate", { fill: PAPER, stroke: INK, "stroke-width": "1.1" });
  set(".castle-yard, .castle-bailey", { fill: PAPER });
  set(".castle-keep", { fill: INK });
  set(".bridge", { stroke: INK }); set(".bridge-deck", { stroke: PAPER });
  set(".gate-bridge", { stroke: INK }); set(".gate-bridge-top", { stroke: PAPER });
  set(".field", { fill: PAPER, stroke: INK, "stroke-width": "0.35" });
  set(".furrow", { stroke: INK, "stroke-width": "0.25" });
  set(".mountain", { fill: `url(#${id}-rock)` });
  // in one ink the rock is its strokes alone: heavier than in colour, where a grey fill carried it
  set(".hachure", { stroke: INK, "stroke-width": "0.75" });
  set(".cliff", { stroke: INK, "stroke-width": "1.6" });
  set(".hill-slope", { fill: "none" });
  set(".suburb-road, .village-lane", { stroke: INK, "stroke-width": "0.7" });
  // labels: ink on a band of paper
  for (const t of all("text")) { t.setAttribute("fill", INK); if (t.getAttribute("stroke")) t.setAttribute("stroke", PAPER); }
  // everything left takes the nearer ink by its lightness: country houses and farms dark, gardens and
  // pastures light, their outlines dark
  for (const el of [svg, ...all("*")]) for (const a of ["fill", "stroke"]) {
    const v = el.getAttribute(a);
    if (!v || v === "none" || v === "transparent" || v === INK || v === PAPER || v.startsWith("url(")) continue;
    const l = lightness(v);
    if (l !== null) el.setAttribute(a, l > 0.55 ? PAPER : INK);
  }
  for (const e of all("[fill-opacity]")) if (e.getAttribute("fill") === INK || e.getAttribute("fill") === PAPER) e.removeAttribute("fill-opacity");
}

const pick: [number, number, string][] = [[1, 1, "카아그 — 숲 속의 목재 도시, 성·성벽·교회"], [1, 22, "아엘메이르 — 반도 끝 항구"], [9, 0, "리온 — 산비탈 도시"]];
const figures: string[] = [];
let n = 0;
for (const [seed, cityId, caption] of pick) {
  const world = generateWorld({ ...DEFAULT_PARAMS, seed }).world;
  const c = world.cities[cityId];
  const layout = generateCityLayout(cityContext(c), seed);
  const townName = (i: number) => world.cities[i]?.name;
  const colour = renderCity(layout, "ko", { keyOutside: true, townName });
  const engraved = renderCity(layout, "ko", { keyOutside: true, townName }); inkPlate(engraved, "engraved", `p${n++}`);
  const line = renderCity(layout, "ko", { keyOutside: true, townName }); inkPlate(line, "line", `p${n++}`);
  // the plates share one clip id; keep each figure's own
  const own = (s: string, k: number) => s.replaceAll("cityclip", `cityclip${k}`);
  figures.push(`<h2>${caption}</h2><div class="row">
    <figure>${own(colour.outerHTML, n * 3)}<figcaption>지금(채색)</figcaption></figure>
    <figure>${own(engraved.outerHTML, n * 3 + 1)}<figcaption><b>(가) 판화식</b> — 집은 검게, 길은 희게, 물은 가로 해칭, 교회·길드홀은 흰 속에 굵은 선</figcaption></figure>
    <figure>${own(line.outerHTML, n * 3 + 2)}<figcaption><b>(나) 선화식</b> — 집은 윤곽선만, 골목은 두 줄</figcaption></figure></div>`);
  if (cityId === 1) {
    const zoomed = own(engraved.outerHTML, 99).replace(/viewBox="[^"]*"/, `viewBox="120 110 220 220"`);
    const zoomedLine = own(line.outerHTML, 98).replace(/viewBox="[^"]*"/, `viewBox="120 110 220 220"`);
    figures.push(`<h2>카아그 가운데 2배</h2><div class="row two"><figure>${zoomed}<figcaption>(가) 판화식</figcaption></figure><figure>${zoomedLine}<figcaption>(나) 선화식</figcaption></figure></div>`);
  }
}
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>도시 도면 흑백 미리보기</title><style>
body{margin:16px;background:#e9e4d8;color:#2a2118;font:14px/1.45 system-ui,sans-serif}
h1{font-size:17px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 6px} p{margin:0 0 10px;color:#5a4a33;max-width:1100px}
.row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:10px} .row.two{grid-template-columns:repeat(2,minmax(0,1fr))}
figure{margin:0} figure svg{width:100%;height:auto;display:block;border:1px solid #9d917a;background:#fff} figcaption{margin-top:4px;font-size:13px}
</style></head><body>
<h1>도시 도면을 흑백으로 — 어떻게 보이나</h1>
<p>실제 도면 셋(세계 1의 카아그·아엘메이르, 세계 9의 리온)을 지금의 도면 그리기 코드로 그린 뒤 흑백으로 바꾼 시안. 글씨 겹침 정리는 브라우저에서만 돌아서 시안에선 몇 군데 글씨가 겹칠 수 있다(실제 화면에선 정리됨). 범례는 뺐다.</p>
${figures.join("\n")}
</body></html>`;
writeFileSync(process.env.OUT!, html);
console.log("preview", process.env.OUT, (html.length / 1e6).toFixed(1), "MB");
