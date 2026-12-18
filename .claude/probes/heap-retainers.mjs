// node heap-retainers.mjs <file.heapsnapshot> [typeFilter] — what the heap holds, by constructor, and the
// retainer paths of the biggest objects of one type (default: the type with the most self size)
import fs from "node:fs";
const file = process.argv[2], want = process.argv[3];
const snap = JSON.parse(fs.readFileSync(file, "utf8"));
const { meta } = snap.snapshot;
const NF = meta.node_fields, EF = meta.edge_fields;
const nTypes = meta.node_types[0], eTypes = meta.edge_types[0];
const nodes = snap.nodes, edges = snap.edges, strings = snap.strings;
const NFL = NF.length, EFL = EF.length;
const iType = NF.indexOf("type"), iName = NF.indexOf("name"), iSize = NF.indexOf("self_size"), iEdges = NF.indexOf("edge_count"), iId = NF.indexOf("id");
const eType = EF.indexOf("type"), eName = EF.indexOf("name_or_index"), eTo = EF.indexOf("to_node");
const count = nodes.length / NFL;
const nodeName = (i) => strings[nodes[i * NFL + iName]];
const nodeType = (i) => nTypes[nodes[i * NFL + iType]];
const nodeSize = (i) => nodes[i * NFL + iSize];
// first edge index of each node
const firstEdge = new Uint32Array(count + 1);
for (let i = 0, e = 0; i < count; i++) { firstEdge[i] = e; e += nodes[i * NFL + iEdges] * EFL; firstEdge[count] = e; }
// reverse edges: for each node, the nodes pointing to it
const inCount = new Uint32Array(count);
for (let i = 0; i < count; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EFL) { const t = eTypes[edges[e + eType]]; if (t === "weak") continue; inCount[edges[e + eTo] / NFL]++; }
const inStart = new Uint32Array(count + 1);
for (let i = 0; i < count; i++) inStart[i + 1] = inStart[i] + inCount[i];
const inFrom = new Uint32Array(inStart[count]), inEdge = new Uint32Array(inStart[count]);
const fill = new Uint32Array(count);
for (let i = 0; i < count; i++) for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += EFL) { const t = eTypes[edges[e + eType]]; if (t === "weak") continue; const to = edges[e + eTo] / NFL; const k = inStart[to] + fill[to]++; inFrom[k] = i; inEdge[k] = e; }
// self size by constructor/type
const bySize = new Map();
for (let i = 0; i < count; i++) { const k = nodeType(i) === "object" ? nodeName(i) : nodeType(i) + ":" + (nodeType(i) === "string" ? "" : nodeName(i)).slice(0, 30); const v = bySize.get(k) ?? [0, 0]; v[0] += nodeSize(i); v[1]++; bySize.set(k, v); }
console.log("nodes", count, "edges", edges.length / EFL);
console.log("--- top 25 by self size (MB, count):");
const top = [...bySize].sort((a, b) => b[1][0] - a[1][0]).slice(0, 25);
for (const [k, [s, n]] of top) console.log((s / 1048576).toFixed(1).padStart(8), String(n).padStart(8), k);
// retainer path of the biggest objects of one type
const target = want ?? top.find(([k]) => !k.startsWith("string") && !k.startsWith("code") && !k.startsWith("hidden"))?.[0];
console.log("--- retainer paths for the largest", target, "objects");
const cands = [];
for (let i = 0; i < count; i++) { const k = nodeType(i) === "object" ? nodeName(i) : nodeType(i) + ":" + nodeName(i).slice(0, 30); if (k === target) cands.push(i); }
cands.sort((a, b) => nodeSize(b) - nodeSize(a));
const edgeLabel = (e) => { const t = eTypes[edges[e + eType]]; const n = edges[e + eName]; return t === "element" || t === "hidden" ? `[${n}]` : `.${strings[n]}`; };
for (const c of cands.slice(0, 3)) {
  console.log("object", nodeName(c), "self", nodeSize(c));
  // BFS back to a root, preferring non-internal edges, up to 14 hops
  const seen = new Set([c]); let frontier = [[c, []]]; let found = null;
  for (let d = 0; d < Number(process.argv[4] ?? 14) && !found && frontier.length; d++) {
    const next = [];
    for (const [n, path] of frontier) {
      for (let k = inStart[n]; k < inStart[n + 1]; k++) {
        const from = inFrom[k]; if (seen.has(from)) continue; seen.add(from);
        const p = [...path, `${nodeType(from) === "object" ? nodeName(from) : nodeType(from)}${edgeLabel(inEdge[k])}`];
        if (nodeType(from) === "synthetic" || nodeName(from) === "(GC roots)" || nodeType(from) === "object" && /^(global|Window)$/.test(nodeName(from))) { found = p; break; }
        next.push([from, p]);
        if (next.length > 60000) break;
      }
      if (found) break;
    }
    frontier = next;
  }
  console.log("  ", found ? found.reverse().join(" -> ") : "(no root found)");
}
