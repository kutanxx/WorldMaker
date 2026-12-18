// MOCK: write the layout's numbers into the page so headless Edge's --dump-dom carries them out
setTimeout(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; };
  const c = document.querySelector(".controls");
  const kids = [...c.children].filter((k) => k.getBoundingClientRect().height > 0);
  const rows = new Set(kids.map((k) => Math.round(k.getBoundingClientRect().top))).size;
  const kidsW = kids.map((k) => [k.className.split(" ")[0] || k.tagName, Math.round(k.getBoundingClientRect().x), Math.round(k.getBoundingClientRect().y), Math.round(k.getBoundingClientRect().width)]);
  const sideKids = [...(document.querySelector(".map-side")?.children ?? [])].map((k) => [k.className.split(" ").slice(0,2).join("."), Math.round(k.getBoundingClientRect().height), k.scrollHeight]);
  const rowsH = [...document.querySelectorAll(".city-list li, .city-list .city-row")].length;
  const m = { sideKids, rowsH, kidsW, win: [innerWidth, innerHeight], rows, bar: r(".controls"), map: r("svg.world"), side: r(".map-side"), stage: r(".stage"), cap: r(".chronicle-caption"), doc: document.documentElement.scrollHeight, lang: document.documentElement.lang };
  const pre = document.createElement("pre"); pre.id = "measure"; pre.textContent = "MEASURE" + JSON.stringify(m) + "END"; pre.style.display = "none";
  document.body.append(pre);
}, 5000);
