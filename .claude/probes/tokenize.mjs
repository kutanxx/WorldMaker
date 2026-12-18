// Replace the recurring colours of src/theme.css with custom properties, outside comments only.
// Usage: node tokenize.mjs <path to theme.css>  — rewrites the file; prints what it did.
import { readFileSync, writeFileSync } from "node:fs";
const path = process.argv[2];
let css = readFileSync(path, "utf8");

// name → the exact strings it replaces (the first is the canonical value written on :root)
const TOKENS = [
  ["--page", ["#e8dcc0"], "the page behind everything"],
  ["--panel", ["#f6efdd", "#f6efdc"], "a panel's parchment (the fold, the list, the facts; #f6efdc was the same by accident)"],
  ["--paper", ["#f3ead2"], "a button's face, the map's own parchment (renderer.ts PARCHMENT)"],
  ["--paper-2", ["#efe6cf"], "a panel's hover, the chooser's quiet buttons"],
  ["--paper-hover", ["#e7d9b6"], "a button's hover"],
  ["--field", ["#fffaf0"], "an input's and a menu's paper"],
  ["--ink", ["#3c2f1c"], "the page's ink: text, buttons, the map's INK"],
  ["--ink-2", ["#2a2118"], "the darkest text (a town's name in the list)"],
  ["--ink-3", ["#42341f"], "the settings' text"],
  ["--muted", ["#6b5d42"], "muted text, 5.60 on a panel — the floor for anything a reader reads"],
  ["--muted-2", ["#6b5a3f"], "muted brown: captions, the bar's signs"],
  ["--muted-faint", ["#8a7a60"], "3.64 on a panel: decoration only, never body text"],
  ["--line", ["#cbb784"], "a panel's edge"],
  ["--line-2", ["#b7a071"], "a button's edge"],
  ["--line-3", ["#d8c9a3"], "a hairline between sections"],
  ["--field-line", ["#c9bb96"], "an input's edge"],
  ["--gold", ["#d8b25a"], "the active view's fill, the primary's top rule"],
  ["--primary", ["#7a5a2f"], "the one primary action (5.50 with --primary-text)"],
  ["--primary-hover", ["#6a4d28"], ""],
  ["--primary-text", ["#efe7d2"], ""],
  ["--accent", ["#7a2f2f"], "the focus ring, a conquest's caption"],
  ["--brown", ["#7a5a3a"], "the chronicle's hegemon and empire captions"],
  ["--chip-paper", ["rgba(244, 236, 216, 0.88)"], "a chip floating on the map"],
  ["--chip-line", ["rgba(183, 160, 113, 0.7)"], ""],
  ["--shadow", ["rgba(60,47,28,.15)"], "a panel's shadow"],
  ["--shadow-2", ["rgba(42, 33, 24, 0.18)"], "a chip's shadow"],
  ["--shadow-menu", ["rgba(40, 28, 10, 0.3)"], "a menu's shadow"],
];

// split into comment / code segments so a colour named in a comment stays a colour
const segs = [];
let i = 0;
while (i < css.length) {
  const c = css.indexOf("/*", i);
  if (c < 0) { segs.push({ code: true, s: css.slice(i) }); break; }
  if (c > i) segs.push({ code: true, s: css.slice(i, c) });
  const e = css.indexOf("*/", c + 2);
  const end = e < 0 ? css.length : e + 2;
  segs.push({ code: false, s: css.slice(c, end) });
  i = end;
}
const counts = {};
for (const seg of segs) {
  if (!seg.code) continue;
  for (const [name, values] of TOKENS) {
    for (const v of values) {
      const re = new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![0-9a-fA-F])", "gi");
      seg.s = seg.s.replace(re, () => { counts[name] = (counts[name] || 0) + 1; return `var(${name})`; });
    }
  }
}
css = segs.map((s) => s.s).join("");
const root = `/* ★ The page's colours, named once (design review 2026-10-15: 53 hex colours sat in this file with no
   token among them; these cover every one used more than once, and the one-offs — the chronicle's event
   colours, the odd tint — stay where they are, in words beside them). The map's own palette lives in TS
   (renderer.ts INK/PARCHMENT, biome.ts, nationPalette.ts) because the exported files carry no stylesheet;
   where a value is shared, the TS is the original and the token repeats it. */
:root {
${TOKENS.map(([name, values, note]) => `  ${name}: ${values[0]};${note ? `   /* ${note} */` : ""}`).join("\n")}
}
`;
// the tokens go before the first rule: after the leading comment block, if the file starts with one
const firstCode = segs.findIndex((s) => s.code && s.s.trim().length > 0);
const lead = segs.slice(0, firstCode).map((s) => s.s).join("");
css = lead + root + segs.slice(firstCode).map((s) => s.s).join("");
writeFileSync(path, css);
console.log(JSON.stringify(counts));
