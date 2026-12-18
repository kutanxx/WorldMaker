// A throwaway demo of renaming, for the reader to try before choosing: world 1's real map (renderWorld
// under jsdom) with its names tagged, two ways to edit them (on the map / a table) and two ways to keep
// them (in the link / in this browser). Not the product: the page only swaps text. OUT=<file.html>
import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";
import { generateWorld } from "C:/projects/WorldMaker/src/engine/world";
import { DEFAULT_PARAMS } from "C:/projects/WorldMaker/src/types/world";
import { simulateHistory } from "C:/projects/WorldMaker/src/engine/history";
import { renderWorld } from "C:/projects/WorldMaker/src/ui/svgWorldRenderer";
import { properName } from "C:/projects/WorldMaker/src/ui/properName";
import { featureLabel, worldNameIn } from "C:/projects/WorldMaker/src/engine/featureLabel";
import { toHangul } from "C:/projects/WorldMaker/src/engine/hangul";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
const gl = globalThis as unknown as Record<string, unknown>;
gl.window = dom.window; gl.document = dom.window.document; gl.XMLSerializer = dom.window.XMLSerializer;

const { world } = generateWorld({ ...DEFAULT_PARAMS, seed: 1 });
const history = simulateHistory(world, 1);
type Entry = { key: string; kind: string; name: string };
const entries: Entry[] = [];
entries.push({ key: "world", kind: "세계", name: worldNameIn(world, "ko") });
world.cities.forEach((c, i) => entries.push({ key: `town:${i}`, kind: "읍", name: properName("ko", c.name) }));
history.polities.forEach((p, i) => entries.push({ key: `realm:${i}`, kind: "나라", name: toHangul(p.name) }));
world.regions.forEach((r, i) => entries.push({ key: `region:${i}`, kind: r.kind === 0 ? "바다" : "지역", name: featureLabel(r.label, "ko") }));
world.rivers.forEach((r, i) => entries.push({ key: `river:${i}`, kind: "강", name: featureLabel(r.label, "ko") }));
world.cultures.forEach((c, i) => entries.push({ key: `people:${i}`, kind: "민족", name: toHangul(c.name) }));
world.provinces.forEach((p, i) => entries.push({ key: `province:${i}`, kind: "영토", name: featureLabel(p.label, "ko") }));

// the map, its names tagged with what they name
const svg = renderWorld(world, "terrain", [], "ko");
for (const l of svg.querySelectorAll(".legend")) l.remove();
const byName = new Map<string, string>();
for (const e of entries) if (!byName.has(e.name) && !e.key.startsWith("province") && !e.key.startsWith("realm") && !e.key.startsWith("people")) byName.set(e.name, e.key);
let tagged = 0;
for (const t of svg.querySelectorAll("text")) {
  const key = byName.get((t.textContent ?? "").trim());
  if (key) { t.setAttribute("data-key", key); tagged++; }
}
svg.setAttribute("id", "map");
svg.setAttribute("width", "100%");

// Kaag and what the side of the page says about it, tagged the same way
const kaag = world.cities.findIndex((c) => properName("ko", c.name) === "카아그");
const realmOf = history.snapshots[0].owner[world.cities[kaag].cell];
const nearby = world.roads.filter((r) => r.a === kaag || r.b === kaag).map((r) => ({ id: r.a === kaag ? r.b : r.a, km: Math.round(r.length * 3) }));
const capitals = world.cities.map((c, i) => ({ c, i })).filter((x) => x.c.isCapital);
const data = { entries, kaag, realmOf, nearby, capitals: capitals.map((x) => x.i) };

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>이름 바꾸기 — 시안</title><style>
body{margin:14px;background:#efe8d6;color:#2a2118;font:14px/1.45 system-ui,sans-serif}
h1{font-size:17px;margin:0 0 4px} p.note{margin:0 0 10px;color:#5a4a33;max-width:1100px}
.bar{display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin:8px 0 10px;padding:8px 10px;background:#f7f1e1;border:1px solid #cbb784;border-radius:6px}
.bar b{margin-right:4px} .seg{display:inline-flex;border:1px solid #9d8a5c;border-radius:5px;overflow:hidden}
.seg button{font:inherit;border:0;background:#f7f1e1;padding:4px 10px;cursor:pointer} .seg button.on{background:#d8b25a;font-weight:600}
.btn{font:inherit;border:1px solid #9d8a5c;background:#f7f1e1;border-radius:5px;padding:4px 10px;cursor:pointer} .btn.on{background:#d8b25a;font-weight:600}
.wrap{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;align-items:start}
.mapbox{position:relative;border:1px solid #9d917a;background:#fff}
#map text[data-key]{cursor:default} body.editing #map text[data-key]{cursor:text} body.editing #map text[data-key]:hover{fill:#7a2f2f;text-decoration:underline}
.side{background:#f7f1e1;border:1px solid #cbb784;border-radius:6px;padding:10px;font-size:13px}
.side h3{margin:10px 0 4px;font-size:13px;color:#6b5d42} .side h3:first-child{margin-top:0}
.side ul{margin:0;padding-left:18px} .chip{display:inline-block;border:1px solid #c9bb96;background:#fff8e8;border-radius:9px;padding:0 8px;margin:2px 4px 2px 0}
#editor{position:absolute;display:none;z-index:5;font:14px system-ui;padding:3px 6px;border:2px solid #7a2f2f;border-radius:4px;background:#fff;min-width:140px}
.hint{font-size:12px;color:#6b5d42;margin-top:4px}
#table{display:none;margin-top:8px;max-height:420px;overflow:auto;border:1px solid #cbb784;border-radius:6px;background:#fff}
#table table{border-collapse:collapse;width:100%;font-size:13px} #table td{padding:3px 8px;border-bottom:1px solid #eee4cc} #table input{font:inherit;width:100%;box-sizing:border-box;padding:2px 5px}
#table td.k{color:#6b5d42;width:48px} #table td.o{width:40%}
.link{margin-top:10px;padding:8px 10px;background:#fff;border:1px dashed #9d8a5c;border-radius:6px;font:12px/1.4 ui-monospace,Consolas,monospace;word-break:break-all}
.link .what{font:600 13px system-ui;display:block;margin-bottom:4px}
</style></head><body>
<h1>이름 바꾸기 — 직접 눌러 보는 시안 (세계 1 실제 지도)</h1>
<p class="note">시안이라 실제 앱과 다르다: 글씨만 바꿔 끼우고, 지도 글씨 겹침 정리는 안 되어 있다. 실제로 만들면 바꾼 이름이 도시 목록·도면(제목·성문·길 끝 글씨·인근)·연대기·가제티어·내보내기까지 전부 따라간다 — 오른쪽 칸이 그 맛보기.</p>
<div class="bar">
  <span><b>바꾸는 법</b><span class="seg" id="mode"><button data-v="map" class="on">A. 지도 위에서 바로</button><button data-v="table">B. 이름 목록 표</button></span></span>
  <span><b>저장</b><span class="seg" id="store"><button data-v="link" class="on">링크에</button><button data-v="browser">이 브라우저에만</button></span></span>
  <button class="btn" id="reset">모두 원래 이름</button>
</div>
<div class="wrap">
  <div>
    <div id="amode"><button class="btn" id="pen">✎ 이름 바꾸기</button> <span class="hint">켜고 지도 위 이름(읍·지역·바다·강·세계 이름)을 누르면 그 자리에서 바뀐다. Enter 저장 · Esc 취소 · 비우면 원래 이름. 끄면 지금처럼 이름을 눌러 도면을 연다.</span></div>
    <div class="mapbox">${svg.outerHTML}<input id="editor" type="text"></div>
    <div id="table"><div style="padding:6px 8px"><input id="search" placeholder="찾기 (예: 카아그)" style="font:inherit;width:100%;box-sizing:border-box;padding:3px 6px"></div><table id="rows"></table></div>
  </div>
  <div class="side">
    <h3>도시 목록 (수도)</h3><ul id="list"></ul>
    <h3>도면 정보 — <span data-key="town:${kaag}"></span></h3>
    <div>소속 <span class="chip"><span data-key="realm:${realmOf}"></span> 왕국</span></div>
    <div>인근 <span id="near"></span></div>
    <h3>연대기 캡션</h3><div id="chron"></div>
    <div class="link" id="link"></div>
  </div>
</div>
<script>
const DATA = ${JSON.stringify(data)};
const orig = Object.fromEntries(DATA.entries.map((e) => [e.key, e.name]));
const kindOf = Object.fromEntries(DATA.entries.map((e) => [e.key, e.kind]));
let names = {}, store = "link", mode = "map";
const nameOf = (k) => names[k] ?? orig[k];
const batchim = (s) => { const c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 !== 0 : /[^aeiouy]$/i.test(s); };
const josa = (s, both) => s + (batchim(s) ? both[0] : both[1]);
function paint() {
  for (const el of document.querySelectorAll("[data-key]")) { if (el.id === "editor") continue; el.textContent = nameOf(el.getAttribute("data-key")); }
  document.getElementById("list").innerHTML = DATA.capitals.map((i) => "<li><span data-key='town:" + i + "'>" + nameOf("town:" + i) + "</span></li>").join("");
  document.getElementById("near").innerHTML = DATA.nearby.map((n) => "<span class='chip'>" + nameOf("town:" + n.id) + " · " + n.km + "km</span>").join("");
  const realm = nameOf("realm:" + DATA.realmOf) + " 왕국", town = nameOf("town:" + DATA.kaag);
  document.getElementById("chron").textContent = "0년, " + josa(realm, ["이", "가"]) + " " + josa(town, ["을", "를"]) + " 수도로 일어서다";
  const json = JSON.stringify(names), n = Object.keys(names).length;
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(json))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
  const base = "https://kutanxx.github.io/WorldMaker/map.html#seed=1";
  const link = document.getElementById("link");
  if (store === "link") link.innerHTML = "<span class='what'>링크에 저장 — 바꾼 이름 " + n + "개가 주소에 들어간다</span>" + base + (n ? "&amp;names=" + b64 : "") + "<br><br>주소 길이 " + (base.length + (n ? 7 + b64.length : 0)) + "자 · 이 링크를 받은 사람도, 북마크를 다시 연 나도 바꾼 이름으로 본다.";
  else link.innerHTML = "<span class='what'>이 브라우저에만 저장 — 주소는 그대로</span>" + base + "<br><br>바꾼 이름 " + n + "개는 이 브라우저의 저장소에 '세계 1'로 남는다. 이 링크를 받은 사람, 다른 컴퓨터, 브라우저 데이터를 지운 뒤에는 원래 이름.";
  if (mode === "table") fillTable(document.getElementById("search").value);
}
function set(k, v) { v = v.trim(); if (!v || v === orig[k]) delete names[k]; else names[k] = v; paint(); }
// A: on the map
const editor = document.getElementById("editor");
let editing = null, penOn = false;
document.getElementById("pen").onclick = () => { penOn = !penOn; document.getElementById("pen").classList.toggle("on", penOn); document.body.classList.toggle("editing", penOn); if (!penOn) editor.style.display = "none"; };
document.getElementById("map").addEventListener("click", (e) => {
  const t = e.target.closest && e.target.closest("text[data-key]");
  if (!penOn || !t) return;
  const box = t.getBoundingClientRect(), host = document.querySelector(".mapbox").getBoundingClientRect();
  editing = t.getAttribute("data-key");
  editor.value = nameOf(editing); editor.placeholder = orig[editing];
  editor.style.left = Math.max(0, box.left - host.left - 6) + "px"; editor.style.top = Math.max(0, box.top - host.top - 6) + "px";
  editor.style.display = "block"; editor.focus(); editor.select();
});
editor.addEventListener("keydown", (e) => {
  if (e.key === "Enter") { set(editing, editor.value || orig[editing]); editor.style.display = "none"; }
  if (e.key === "Escape") editor.style.display = "none";
});
// B: the table
function fillTable(q) {
  const rows = DATA.entries.filter((e) => !q || e.name.includes(q) || (names[e.key] ?? "").includes(q)).slice(0, 200);
  document.getElementById("rows").innerHTML = rows.map((e) => "<tr><td class='k'>" + e.kind + "</td><td class='o'>" + e.name + "</td><td><input data-edit='" + e.key + "' value='" + (names[e.key] ?? "") + "' placeholder='" + e.name + "'></td></tr>").join("");
  for (const inp of document.querySelectorAll("[data-edit]")) inp.addEventListener("change", () => set(inp.getAttribute("data-edit"), inp.value));
}
document.getElementById("search").addEventListener("input", (e) => fillTable(e.target.value));
for (const b of document.querySelectorAll("#mode button")) b.onclick = () => {
  mode = b.dataset.v; for (const x of document.querySelectorAll("#mode button")) x.classList.toggle("on", x === b);
  document.getElementById("amode").style.display = mode === "map" ? "" : "none";
  document.getElementById("table").style.display = mode === "table" ? "block" : "none";
  if (mode !== "map") { penOn = false; document.body.classList.remove("editing"); editor.style.display = "none"; document.getElementById("pen").classList.remove("on"); }
  paint();
};
for (const b of document.querySelectorAll("#store button")) b.onclick = () => { store = b.dataset.v; for (const x of document.querySelectorAll("#store button")) x.classList.toggle("on", x === b); paint(); };
document.getElementById("reset").onclick = () => { names = {}; paint(); };
paint();
</script></body></html>`;
writeFileSync(process.env.OUT!, html);
console.log("demo", process.env.OUT, (html.length / 1e6).toFixed(2), "MB; names", entries.length, "tagged on the map", tagged);
