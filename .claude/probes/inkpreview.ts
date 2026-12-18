// The ink (black-and-white print) preview as a self-contained page: the real renderWorld, run under
// jsdom, re-inked two ways (illustrated / plain) on two papers. OUT=<file.html>
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;

import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { renderWorld } from "C:/projects/WorldMaker/src/ui/svgWorldRenderer";
import { displayBiomes } from "C:/projects/WorldMaker/src/ui/displayBiome";
import { ALPINE, TAIGA, TEMPERATE_FOREST, TROPICAL, WETLAND, DESERT } from "C:/projects/WorldMaker/src/engine/biome";
import { OCEAN } from "C:/projects/WorldMaker/src/engine/terrain";

const NS = "http://www.w3.org/2000/svg";
const el = (tag: string, attrs: Record<string, string | number> = {}) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  return e;
};
const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: 1 });
const g = world.grid, P = (i: number) => [g.points[2 * i], g.points[2 * i + 1]];
const shown = displayBiomes(g, world.biome);
const hash = (i: number, k: number) => {
  let h = (Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const INK = "#1b1612";
const shared = new Map<string, string>();
type Opts = { rings: [number, number][]; peakW: [number, number]; shade: boolean; hills: boolean; trees: boolean };

function glyphs(paper: string, opts: Opts) {
  const items: [number, string][] = [];
  const fs = (d: number) => d.toFixed(1);
  for (let i = 0; i < g.count; i++) {
    if (world.terrain[i] === OCEAN) continue;
    const [x0, y0] = P(i), b = shown[i], h = world.heights[i];
    const jx = (k: number) => hash(i, k) - 0.5;
    if (b === ALPINE) {
      const w = opts.peakW[0] + opts.peakW[1] * Math.min(1, Math.max(0, (h - 0.55) / 0.4)), ht = w * 0.78;
      const x = x0 + jx(1) * 4, y = y0 + jx(2) * 3 + ht * 0.4;
      const shade = opts.shade ? `<path d="M${fs(x)},${fs(y - ht)}L${fs(x + w / 2)},${fs(y)}L${fs(x + w * 0.1)},${fs(y)}Z" fill="${INK}"/>` : "";
      items.push([y, `<g><path d="M${fs(x - w / 2)},${fs(y)}L${fs(x)},${fs(y - ht)}L${fs(x + w / 2)},${fs(y)}Z" fill="${paper}"/>${shade}<path d="M${fs(x - w / 2)},${fs(y)}L${fs(x)},${fs(y - ht)}L${fs(x + w / 2)},${fs(y)}" fill="none" stroke="${INK}" stroke-width="${opts.shade ? 0.9 : 0.8}" stroke-linejoin="round"/></g>`]);
    } else if (opts.hills && h >= 0.48 && h < 0.55) {
      const x = x0 + jx(1) * 5, y = y0 + jx(2) * 4;
      items.push([y, `<path d="M${fs(x - 4)},${fs(y)}Q${fs(x)},${fs(y - 4.2)} ${fs(x + 4)},${fs(y)}" fill="${paper}" stroke="${INK}" stroke-width="0.6"/>`]);
    }
    if (!opts.trees) continue;
    if (b === TEMPERATE_FOREST || b === TAIGA || b === TROPICAL) {
      const n = b === TROPICAL ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const x = x0 + jx(10 + k) * 10, y = y0 + jx(20 + k) * 10;
        const crown = b === TAIGA
          ? `<path d="M${fs(x)},${fs(y - 6)}L${fs(x - 2.4)},${fs(y + 0.3)}L${fs(x + 2.4)},${fs(y + 0.3)}Z" fill="${paper}" stroke="${INK}" stroke-width="0.5" stroke-linejoin="round"/>`
          : `<ellipse cx="${fs(x)}" cy="${fs(y - 2.8)}" rx="2.4" ry="3.1" fill="${paper}" stroke="${INK}" stroke-width="0.5"/>`;
        items.push([y, `<g>${crown}<path d="M${fs(x)},${fs(y + 0.3)}L${fs(x)},${fs(y + 1.6)}" stroke="${INK}" stroke-width="0.5"/></g>`]);
      }
    } else if (b === WETLAND) {
      const x = x0 + jx(30) * 8, y = y0 + jx(40) * 8;
      items.push([y, `<path d="M${fs(x - 3)},${fs(y)}L${fs(x + 3)},${fs(y)}M${fs(x - 1.6)},${fs(y)}L${fs(x - 2.3)},${fs(y - 2)}M${fs(x)},${fs(y)}L${fs(x)},${fs(y - 2.8)}M${fs(x + 1.6)},${fs(y)}L${fs(x + 2.3)},${fs(y - 2)}" stroke="${INK}" stroke-width="0.5" fill="none" stroke-linecap="round"/>`]);
    } else if (b === DESERT) {
      for (let k = 0; k < 3; k++) items.push([y0, `<circle cx="${fs(x0 + jx(50 + k) * 10)}" cy="${fs(y0 + jx(60 + k) * 10)}" r="0.45" fill="${INK}"/>`]);
    }
  }
  items.sort((a, b) => a[0] - b[0]);
  const layer = el("g", { class: "ink-glyphs" });
  layer.innerHTML = items.map((x) => x[1]).join("");
  return layer;
}

function inked(view: "terrain" | "political", paper: string, opts: Opts, glyphId: string): string {
  const svg = renderWorld(world, view, [], "ko");
  svg.querySelector(":scope > rect")!.setAttribute("fill", paper);
  const coastD = svg.querySelector(".coastline")!.getAttribute("d")!;
  const wl = svg.querySelector(".waterlines")!;
  wl.replaceChildren();
  for (const [r, t] of opts.rings) {
    wl.appendChild(el("path", { d: coastD, fill: "none", stroke: INK, "stroke-width": 2 * r + t, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    wl.appendChild(el("path", { d: coastD, fill: "none", stroke: paper, "stroke-width": 2 * r - t, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  }
  for (const p of svg.querySelectorAll(".biomes path")) p.setAttribute("fill", paper);
  svg.querySelector(".biomes")?.removeAttribute("opacity");
  svg.querySelector(".relief-shade")?.remove();
  svg.querySelector(".reliefs")?.remove();
  const coast = svg.querySelector(".coastline")!;
  coast.setAttribute("stroke", INK); coast.setAttribute("stroke-width", "1.5");
  for (const p of svg.querySelectorAll(".political-slot .territory")) p.setAttribute("fill", "none");
  for (const p of svg.querySelectorAll(".political-slot [stroke]")) {
    p.setAttribute("stroke", INK);
    if ((p.getAttribute("class") || "").includes("nation-border")) { p.setAttribute("stroke-dasharray", "6 2 1.5 2"); p.setAttribute("stroke-width", "1.6"); }
  }
  if (!shared.has(glyphId)) shared.set(glyphId, glyphs(paper, opts).innerHTML);
  const glyphLayer = el("use", { href: `#${glyphId}` });
  const rivers = svg.querySelector(".rivers");
  if (rivers) rivers.before(glyphLayer); else svg.querySelector(".political-slot")!.after(glyphLayer);
  // borders over the glyphs in the political view, on a paper halo so they read through the trees
  if (view === "political") for (const b of [...svg.querySelectorAll(".political-slot .nation-border")]) {
    const halo = b.cloneNode(true) as Element;
    halo.setAttribute("stroke", paper); halo.setAttribute("stroke-width", "3.4"); halo.removeAttribute("stroke-dasharray");
    glyphLayer.after(halo); halo.after(b);
  }
  for (const p of svg.querySelectorAll(".river")) { p.setAttribute("stroke", INK); p.setAttribute("stroke-width", String(Number(p.getAttribute("stroke-width")) * 0.7)); }
  for (const p of svg.querySelectorAll(".road-casing")) p.setAttribute("stroke", paper);
  for (const p of svg.querySelectorAll(".road")) { p.setAttribute("stroke", INK); p.setAttribute("stroke-width", "0.9"); p.setAttribute("stroke-dasharray", "4 1.6"); }
  for (const p of svg.querySelectorAll(".sea-route")) { p.setAttribute("stroke", INK); p.setAttribute("stroke-width", "0.9"); p.setAttribute("stroke-dasharray", "1.2 2.4"); }
  for (const t of svg.querySelectorAll("text")) { t.setAttribute("fill", INK); if (t.getAttribute("stroke")) t.setAttribute("stroke", paper); }
  for (const m of svg.querySelectorAll(".markers circle, .markers path")) {
    if (m.getAttribute("fill") && m.getAttribute("fill") !== "none" && !(m.getAttribute("class") || "").includes("hit")) m.setAttribute("fill", INK);
    if (m.getAttribute("stroke")) m.setAttribute("stroke", paper);
  }
  for (const l of svg.querySelectorAll(".legend")) l.remove();
  // the land and the coast, the same in every figure, drawn once in the page and used here
  if (!shared.has("land")) shared.set("land", svg.querySelector(".biomes")!.innerHTML.replace(/ fill="[^"]*"/g, ""));
  if (!shared.has("coast")) shared.set("coast", coastD);
  const biomes = svg.querySelector(".biomes")!; biomes.replaceChildren(el("use", { href: "#land", fill: paper }));
  for (const w of [...wl.children]) { const u = el("use", { href: "#coast" }); for (const a of ["stroke", "stroke-width", "stroke-linejoin", "stroke-linecap"]) u.setAttribute(a, w.getAttribute(a)!); u.setAttribute("fill", "none"); w.replaceWith(u); }
  return svg.outerHTML;
}

const ILL: Opts = { rings: [[11, 0.4], [7.5, 0.5], [4, 0.65]], peakW: [10, 5], shade: true, hills: true, trees: true };
const PLAIN: Opts = { rings: [[7, 0.45], [3.6, 0.6]], peakW: [9, 4], shade: false, hills: false, trees: false };
const WHITE = "#ffffff", CREAM = "#f6f1e3";
const fig = (svg: string, cap: string) => `<figure>${svg}<figcaption>${cap}</figcaption></figure>`;
const zoom = (svg: string) => svg.replace(/viewBox="[^"]*"/, `viewBox="250 170 360 252"`);
const illWhite = inked("terrain", WHITE, ILL, "g-ill-white"), plainWhite = inked("terrain", WHITE, PLAIN, "g-plain-white");
const illCream = inked("terrain", CREAM, ILL, "g-ill-cream"), political = inked("political", WHITE, ILL, "g-ill-white");
const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>흑백 인쇄 지도 미리보기</title><style>
body{margin:16px;background:#e9e4d8;color:#2a2118;font:14px/1.45 system-ui,sans-serif}
h1{font-size:17px;margin:0 0 4px} h2{font-size:15px;margin:18px 0 6px} p{margin:0 0 10px;color:#5a4a33;max-width:1100px}
.row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-bottom:10px}
figure{margin:0} figure svg{width:100%;height:auto;display:block;border:1px solid #9d917a} figcaption{margin-top:4px;font-size:13px}
</style></head><body>
<svg style="display:none"><defs><path id="land" d="${(shared.get("land")!.match(/d="([^"]*)"/g) ?? []).map((m) => m.slice(3, -1)).join("")}"/><path id="coast" d="${shared.get("coast")}"/>${[...shared].filter(([k]) => k.startsWith("g-")).map(([k, v]) => `<g id="${k}">${v}</g>`).join("")}</defs></svg>
<h1>흑백 인쇄 지도 — 어떤 모습으로?</h1>
<p>세계 1(소덴드) 실제 데이터를 지금의 지도 그리기 코드로 그린 뒤 흑백으로 바꾼 시안(그림 = 내보내기와 같은 SVG). 범례는 시안에서 뺐다. 둘째 줄은 가운데를 3배로 확대한 것 — 책 한 쪽(300dpi)에 찍으면 대략 이 정도로 보인다.</p>
<h2>그리는 정도 — 흰 종이</h2><div class="row">${fig(illWhite, "<b>(가) 삽화식</b> — 물결선 셋, 그림자 진 산, 언덕, 나무(침엽·활엽), 습지 풀, 사막 점. 톨킨식 책 지도")}${fig(plainWhite, "<b>(나) 선화식</b> — 해안·물결선 둘·산 윤곽·강·길·뱃길·읍. 숲·습지·사막 표시 없음")}</div>
<div class="row">${fig(zoom(illWhite), "(가) 가운데 3배")}${fig(zoom(plainWhite), "(나) 가운데 3배")}</div>
<h2>종이 색 — (가)</h2><div class="row">${fig(illWhite, "<b>흰 종이</b> #ffffff — 인쇄소에 그대로")}${fig(illCream, "<b>미색 종이</b> #f6f1e3 — 화면에선 옛 지도 느낌, 인쇄하면 옅은 바탕색이 찍힘")}</div>
<h2>정치 보기도 흑백으로 — (가), 흰 종이</h2><div class="row">${fig(political, "<b>국경만</b> — 나라 칠 없이 굵은 점선 국경(흰 테두리로 나무 위에서도 읽힘)")}${fig(plainWhite.replace(/<use href="#g-plain-white"[^>]*>(<\/use>)?/, ""), "비교: (나)에서 산까지 뺀 것 — 해안·물결선·강·길·읍만")}</div>
</body></html>`;
writeFileSync(process.env.OUT!, html);
console.log("preview", process.env.OUT, (html.length / 1e6).toFixed(1), "MB");
