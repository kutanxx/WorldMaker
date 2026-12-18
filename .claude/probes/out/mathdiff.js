// each Math function over 20,000 fixed inputs, hashed bit for bit — which ones does this engine compute differently?
const fnv = (h, x) => { const b = new Float64Array([x]); const u = new Uint32Array(b.buffer); h = Math.imul(h ^ u[0], 16777619) >>> 0; return Math.imul(h ^ u[1], 16777619) >>> 0; };
let s = 12345; const rnd = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0; return ((s >>> 0) / 4294967296); };
const xs = Array.from({ length: 20000 }, () => [rnd() * 400 - 200, rnd() * 400 - 200, rnd() * 3]);
const fns = { hypot: ([a, b]) => Math.hypot(a, b), hypot3: ([a, b, c]) => Math.hypot(a, b, c), sqrt: ([a, b]) => Math.sqrt(a * a + b * b), sin: ([a]) => Math.sin(a), cos: ([a]) => Math.cos(a), atan2: ([a, b]) => Math.atan2(a, b), pow: ([, , c]) => Math.pow(c, 0.7), exp: ([, , c]) => Math.exp(c), log: ([, , c]) => Math.log(c + 1), cbrt: ([a]) => Math.cbrt(a), tan: ([a]) => Math.tan(a / 100), acos: ([, , c]) => Math.acos(c / 3), atan: ([a]) => Math.atan(a) };
const out = [navigator.userAgent.match(/(Firefox|Edg|Chrome)\/[\d.]+/)?.[0] ?? "node"];
for (const [k, f] of Object.entries(fns)) { let h = 2166136261; for (const x of xs) h = fnv(h, f(x)); out.push(`${k} ${h.toString(16)}`); }
if (typeof document !== "undefined") document.getElementById("out").innerHTML = out.join("<br>"); else console.log(out.join("\n"));
