// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { redirectTarget, renderChooser, previewParams, previewTitle, fillPreview } from "./landing";
import { dailyTarget } from "./ui/daily";
import { initialSeedName } from "./ui/urlState";

describe("redirectTarget", () => {
  it("forwards a param-shaped seed hash to map.html", () => {
    const blob = "#" + btoa(JSON.stringify({
      seed: 42, width: 1000, height: 700, cellCount: 4000,
      seaLevel: 0.3, mountainLevel: 0.55, polityCount: 8, townCount: 20,
    }));
    expect(redirectTarget(blob)).toBe("map.html" + blob);
  });
  it("returns null for an empty hash (show the chooser)", () => {
    expect(redirectTarget("")).toBeNull();
    expect(redirectTarget("#")).toBeNull();
  });
  it("returns null for a non-param hash", () => {
    expect(redirectTarget("#not-a-seed")).toBeNull();
  });
});

describe("renderChooser", () => {
  it("renders the choice card linking to map.html, and none to a deleted game page", () => {
    const root = document.createElement("div");
    renderChooser(root);
    const hrefs = Array.from(root.querySelectorAll("a.choice-card")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("map.html");
    // The five games this landing used to offer are gone; nothing here may point at one again by
    // accident, since the pages themselves no longer exist and a card would be a dead link.
    for (const dead of ["play.html", "playProvince.html", "playArmy.html", "playFront.html"]) {
      expect(hrefs).not.toContain(dead);
    }
  });
});

import { nameTargets } from "./landing";
import { hashStringToSeed } from "./engine/rng";
import { initialParams } from "./ui/urlState";

describe("nameTargets", () => {
  // the link used to be a base64 payload, which is why the name it was made from could not be
  // read back out of it; it is the readable form now and initialParams reads both
  it("routes a name to the map it names, the same world every time", () => {
    const t = nameTargets("Narnia")!;
    expect(initialParams(t.map.replace(/^map\.html/, "")).seed).toBe(hashStringToSeed("Narnia"));
    const ko = nameTargets("나니아")!;
    expect(initialParams(ko.map.replace(/^map\.html/, "")).seed).toBe(hashStringToSeed("나니아"));
  });
  it("empty/whitespace names route nowhere", () => {
    expect(nameTargets("")).toBeNull();
    expect(nameTargets("   ")).toBeNull();
  });
});

describe("renderChooser name input", () => {
  it("renders the name input and the one button left to press", () => {
    const root = document.createElement("div");
    renderChooser(root);
    expect(root.querySelector(".name-seed")).not.toBeNull();
    expect(root.querySelector(".name-map")).not.toBeNull();
    // "▶ Play" opened a game that no longer exists; a name now only ever opens a map.
    expect(root.querySelector(".name-play")).toBeNull();
  });
});

describe("renderChooser daily button", () => {
  it("renders the daily button carrying the reader's own date", () => {
    const root = document.createElement("div");
    renderChooser(root);
    const btn = root.querySelector(".name-daily") as HTMLButtonElement;
    expect(btn).not.toBeNull();
    const d = new Date();
    const p2 = (n: number) => String(n).padStart(2, "0");
    expect(btn.textContent).toContain(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`);
  });
});

describe("daily framing copy", () => {
  it("explains the shared-world promise under the daily button", () => {
    const root = document.createElement("div");
    renderChooser(root);
    const sub = root.querySelector(".landing-daily-sub");
    expect(sub).not.toBeNull();
    expect(sub!.textContent).toMatch(/midnight|자정/);
    // The day turns at the reader's midnight now; a line promising UTC would be telling them wrong.
    expect(sub!.textContent).not.toContain("UTC");
  });
});

// The input says "start from a name", and the name was used as a seed and then thrown away: an
// outside review typed "아발론" and the world came out called "The Old Lands". The name has to
// survive the trip, so the link carries it in a form the map can read back.
describe("a named world is called by its name", () => {
  it("carries the name in the link, not just its hash", () => {
    expect(nameTargets("Avalon")!.map).toBe("map.html#seed=Avalon");
    expect(nameTargets(" 아발론 ")!.map).toBe("map.html#seed=" + encodeURIComponent("아발론"));
    expect(nameTargets("  ")).toBeNull();
  });
  it("still opens the same world it always did for a given name", () => {
    const target = nameTargets("Narnia")!.map;
    expect(initialParams(target.slice(target.indexOf("#"))).seed).toBe(hashStringToSeed("Narnia"));
  });
});

// The front page said everything twice — "세계의 이름으로 시작 · start from a name",
// "🗺 세계 만들기 · Create", "🗓 오늘의 세계 · Daily World" — so neither language read well, while
// the tagline and the card were English only. And the map page has had a language toggle that
// remembers the choice in `wm:lang` since 07-12f: a reader who picked Korean there came back to a
// front page that had never heard of it.
describe("the landing speaks one language, and the one the reader already chose", () => {
  const store = (v?: string) => {
    const m = new Map<string, string>();
    if (v) m.set("wm:lang", v);
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, x: string) => void m.set(k, x), map: m };
  };

  it("renders Korean for a reader who chose Korean on the map page", () => {
    const root = document.createElement("div");
    renderChooser(root, store("ko"));
    expect(root.textContent).toContain("세계 만들기");
    expect(root.textContent).not.toContain("Create a World");
  });

  it("renders English for a reader who chose English, with no Korean left in it", () => {
    const root = document.createElement("div");
    renderChooser(root, store("en"));
    expect(root.textContent).toContain("Create a World");
    // ...except the toggle, which names the language it switches TO in that language's own script,
    // the way the map page's has always done. That is the point of it, not a leak.
    root.querySelector(".landing-lang")!.remove();
    expect(root.textContent).not.toMatch(/[가-힣]/);
  });

  it("falls back to the browser's language when nothing was chosen", () => {
    const root = document.createElement("div");
    renderChooser(root, store(), "ko-KR");
    expect(root.textContent).toMatch(/[가-힣]/);
  });

  // Caught in a real browser, not here: the toggle re-renders by rewriting innerHTML, which wipes
  // the preview the deferred draw had already put in the slot — and nothing put it back, so
  // switching language blanked today's world off the page. A test that only compared text missed it.
  it("keeps today's world on the page after the language is switched", () => {
    const root = document.createElement("div");
    renderChooser(root, store("en"));
    fillPreview(root, new Date(2026, 8, 9, 12), "en");
    expect(root.querySelector(".landing-preview-link")).not.toBeNull();
    (root.querySelector(".landing-lang") as HTMLButtonElement).click();
    expect(root.querySelector(".landing-preview-link"), "the map vanished on toggle").not.toBeNull();
    expect(root.textContent).toContain("세계 만들기");
    // The redraw calls fillPreview with the new language, and the caption is part of what it wipes
    // and repaints — it must carry no Latin letter into Korean, not just SOME Hangul (a Hangul
    // subtitle next to an English world name would still pass a "contains Hangul" check).
    expect(root.querySelector(".landing-preview-cap")!.textContent).not.toMatch(/[A-Za-z]/);
  });

  it("remembers the choice for the map page to pick up", () => {
    const s = store("en");
    const root = document.createElement("div");
    renderChooser(root, s);
    const toggle = root.querySelector(".landing-lang") as HTMLButtonElement;
    expect(toggle).not.toBeNull();
    toggle.click();
    expect(s.map.get("wm:lang")).toBe("ko");
    expect(root.textContent).toContain("세계 만들기");   // and it re-rendered in the new language
  });

  // `<html lang>` is what a screen reader and the stylesheet's `:lang()` go by, and the page's static "ko"
  // stayed through a switch to English (design review 2026-10-15, item 15); the map page has set it since 07-12f
  it("tells the document which language it is in, and again on a switch", () => {
    const root = document.createElement("div");
    renderChooser(root, store("en"));
    expect(document.documentElement.lang).toBe("en");
    (root.querySelector(".landing-lang") as HTMLButtonElement).click();
    expect(document.documentElement.lang).toBe("ko");
  });
});

// The front page of a map generator showed no map. The one it shows now is not decoration: it is
// TODAY'S world, generated from the same seed and the same params `map.html` will use when the
// daily button is pressed — so the picture is a promise the click keeps. Generating it any other
// way would put a second world-building path next to the real one, which is the drift this
// codebase has already been bitten by twice.
describe("the landing shows today's world, and shows the one it links to", () => {
  it("builds the preview from exactly what the daily link resolves to", () => {
    const day = new Date(2026, 8, 9, 12);
    const target = dailyTarget(day);                       // "map.html#seed=daily-2026-09-09"
    const hash = target.slice(target.indexOf("#"));
    // what map.html itself would build from that link
    expect(previewParams(day)).toEqual(initialParams(hash));
    expect(previewTitle(day)).toBe(initialSeedName(hash) ?? undefined);
    expect(previewTitle(day), "a daily key is not a world's name").toBeUndefined();
  });

  it("is the same world on the same day and a different one the next", () => {
    const a = previewParams(new Date(2026, 8, 9, 0, 0));
    const b = previewParams(new Date(2026, 8, 9, 23, 59));
    const c = previewParams(new Date(2026, 8, 10, 0, 0));
    expect(a.seed).toBe(b.seed);
    expect(a.seed).not.toBe(c.seed);
  });

  it("leaves a slot for it that starts hidden, so the chooser paints before the map is built", () => {
    const root = document.createElement("div");
    renderChooser(root);
    const slot = root.querySelector(".landing-preview") as HTMLElement;
    expect(slot).not.toBeNull();
    expect(slot.hasAttribute("hidden")).toBe(true);
  });

  it("fills the slot with a map that opens today's world", () => {
    const root = document.createElement("div");
    renderChooser(root);
    fillPreview(root, new Date(2026, 8, 9, 12));
    const slot = root.querySelector(".landing-preview") as HTMLElement;
    expect(slot.hasAttribute("hidden")).toBe(false);
    expect(slot.querySelector("svg.world")).not.toBeNull();
    expect(slot.querySelector("a")!.getAttribute("href")).toBe(dailyTarget(new Date(2026, 8, 9, 12)));
  });

  // The daily world's `world.name` is the generated English composite ("the Hollow Realm") unless a
  // reader named it themselves — the preview never lets a reader name it, so the caption used to
  // print that raw English name even in Korean: "오늘의 세계 · 09-10 — the Hollow Realm". The map
  // beside it was already Korean (`renderWorld(..., lang)`); only the caption had not caught up.
  it("captions the Korean preview in Korean, not the raw generated English name", () => {
    const root = document.createElement("div");
    renderChooser(root);
    fillPreview(root, new Date(2026, 8, 9, 12), "ko");
    const cap = root.querySelector(".landing-preview-cap")!;
    expect(cap.textContent).toMatch(/[가-힣]/);
    expect(cap.textContent).not.toMatch(/[A-Za-z]/);
  });
});

// ㉕ found the map's toolbar wearing one coat: eight controls all on #f3ead2 with a #b7a071 border
// at weight 400, so nothing said which one to press. The landing had the same drift, and worse — the
// hierarchy was INVERTED. Measured at 1440x900: the biggest, first thing on the page (620x435) is a
// link to ONE fixed world, while the action that always yields a world you have not seen is a card
// below it, and today's world had TWO ways in (the picture and the button) against that card's one.
describe("the landing says which way in is the main one", () => {
  const chooser = () => {
    const root = document.createElement("div");
    renderChooser(root, { getItem: () => null, setItem: () => {} } as unknown as Storage, "ko");
    return root;
  };

  it("has exactly one primary way in, and it is the one that always makes a new world", () => {
    const root = chooser();
    const primary = [...root.querySelectorAll(".primary")];
    expect(primary.length, `primary: ${primary.map((p) => p.className).join(", ")}`).toBe(1);
    expect(primary[0].classList.contains("choice-card"),
      "the primary is not the card that makes a world").toBe(true);
  });

  // The other two are still ways in, so they keep their outline — they just stop wearing the fill
  // that now means "this is the one".
  it("leaves the other two ways in as ways in, not as rivals", () => {
    const root = chooser();
    for (const cls of [".name-map", ".name-daily"]) {
      const el = root.querySelector(cls);
      expect(el, `${cls} is gone`).not.toBeNull();
      expect(el!.classList.contains("primary"), `${cls} is dressed as the primary too`).toBe(false);
    }
  });
});

// The card's fill is dark, so everything written on it has to be re-measured — this project once
// shipped #8a7a60 at 3.64 against parchment and only found out by measuring. Computed here rather
// than eyeballed, so a later colour tweak cannot quietly drop under AA.
describe("what is written on the primary card stays legible", () => {
  const css = () => readFileSync("src/theme.css", "utf8");
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  // a colour may stand as a token (`var(--primary)`, since 2026-10-15): read it off :root
  const token = (name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i").exec(css())![1];
  const colourOf = (rule: string, prop = "color") => {
    const block = css().slice(css().indexOf(rule), css().indexOf("}", css().indexOf(rule)));
    // no `\s` here on purpose: inside a template literal it collapses to a plain "s" and the
    // pattern silently stops matching — which is exactly how this test first failed.
    const at = block.toLowerCase().indexOf(prop + ":");
    const value = block.slice(at, block.indexOf(";", at));
    const v = /var\((--[a-z0-9-]+)\)/i.exec(value);
    return v ? token(v[1]) : /#[0-9a-f]{6}/i.exec(value)![0];
  };

  it("keeps the card's title and its description over AA on the card's own fill", () => {
    const fill = colourOf(".choice-card.primary {", "background");
    for (const rule of [".choice-card.primary .choice-title", ".choice-card.primary .choice-desc"]) {
      const r = ratio(colourOf(rule), fill);
      expect(r, `${rule} measures ${r.toFixed(2)} on ${fill}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  // ...and the description stays a step under the title, or the card has no hierarchy of its own.
  it("keeps the description quieter than the title", () => {
    const fill = colourOf(".choice-card.primary {", "background");
    expect(ratio(colourOf(".choice-card.primary .choice-desc"), fill))
      .toBeLessThan(ratio(colourOf(".choice-card.primary .choice-title"), fill));
  });
});

// The picture on the front page is ONE link. The world renderer, though, makes every town a
// control so the map page can open it — `role="button"`, `tabindex="0"`, a title — and the landing
// appends that same drawing. Measured on the live page: 28 of the landing's 34 tab stops were
// those dots, they do nothing where they stand, and both buttons that do something come after
// them. A picture inside a link is a picture.
describe("the front page's picture is not a field of buttons", () => {
  const landing = () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    renderChooser(root);
    fillPreview(root, new Date(2026, 8, 9, 12), "ko");
    return root;
  };

  it("leaves no focus stop inside the preview", () => {
    const root = landing();
    const link = root.querySelector(".landing-preview-link") as HTMLElement;
    expect(link, "the preview did not render").not.toBeNull();
    expect(link.querySelectorAll("[tabindex]").length, "the picture still takes the keyboard").toBe(0);
    expect(link.querySelectorAll('[role="button"]').length, "the picture still claims to be buttons").toBe(0);
    root.remove();
  });

  // and the two that DO something are what a keyboard reaches
  it("puts the real controls back within a few tabs of the top", () => {
    const root = landing();
    const stops = [...root.querySelectorAll('a[href], button, input, [tabindex]:not([tabindex="-1"])')];
    expect(stops.length, "the landing is still a thicket of focus stops").toBeLessThan(12);
    root.remove();
  });
});

// ★ The picture of today's world came with the map's key drawn in its corner — measured on the live
// front page (2026-09-28), a town and its name under it. The map page took its key off the drawing for
// that reason long ago; a picture that opens the map has no use for one.
describe("the front page's picture of today's world", () => {
  it("is drawn without the key on it, and keeps its compass", () => {
    const root = document.createElement("div");
    renderChooser(root);
    fillPreview(root, new Date(2026, 8, 28, 12), "ko");
    const picture = root.querySelector(".landing-preview-link svg");
    expect(picture, "no picture").not.toBeNull();
    expect(picture!.querySelector(".legend") === null, "the key is on the picture").toBe(true);
    expect(picture!.querySelector(".compass") === null, "the compass went with it").toBe(false);
  });
});

// ★ The picture is the first thing anyone sees, and it was drawn raw: every name the world has, at the size
// the generator set, none of them laid out. Measured on the live front page (2026-10-08): 46 names, 9 pairs
// of them on top of each other, towns' names 6-8px, and a sea's name hanging out past the frame. And it
// showed every town and road the world will EVER have, while the map it opens — year zero — had 14 of its
// 28 towns and 23 of its 28 roads. A picture of the map is the map as it opens.
describe("the front page's picture is the map as it opens", () => {
  const day = new Date(2026, 9, 7, 12);
  const visible = (el: Element) => (el as SVGElement).style.display !== "none" && (el as SVGElement).style.visibility !== "hidden"
    && !el.closest('[style*="display: none"]');

  it("shows the towns, the roads and the free ports the map shows in its first year", async () => {
    const { createApp } = await import("./ui/app");
    const app = document.createElement("div");
    document.body.appendChild(app);
    location.hash = "";
    createApp(app, previewParams(day));
    const ofMap = (sel: string, attr: string) => new Set([...app.querySelectorAll(`svg.world ${sel}`)].filter(visible).map((e) => e.getAttribute(attr)));
    const root = document.createElement("div");
    renderChooser(root);
    fillPreview(root, day, "ko");
    const picture = root.querySelector(".landing-preview-link svg")!;
    const ofPicture = (sel: string, attr: string) => new Set([...picture.querySelectorAll(sel)].filter(visible).map((e) => e.getAttribute(attr)));
    for (const [sel, attr] of [[".marker-hit", "data-city"], [".roads .road", "data-road"], [".econ-zone", "data-zone"]]) {
      const want = [...ofMap(sel, attr)].sort(), got = [...ofPicture(sel, attr)].sort();
      expect(got, `${sel}: the picture is not the map`).toEqual(want);
    }
    expect(ofMap(".marker-hit", "data-city").size, "the map draws no town — nothing compared").toBeGreaterThan(5);
    app.remove();
    location.hash = "";
  }, 20000);

  it("sets its names as the map does at rest: none over another, none past the frame", () => {
    // jsdom has no layout: a name's box is estimated from where it stands and how big it is set — a
    // Hangul syllable about as wide as it is tall, a Latin letter about 0.6 of that
    type Box = { x: number; y: number; width: number; height: number };
    const proto = SVGElement.prototype as unknown as { getBBox?: () => Box };
    const had = proto.getBBox;
    proto.getBBox = function (this: SVGElement): Box {
      const fs = Number(this.getAttribute("font-size") ?? 0);
      const x = Number(this.getAttribute("x") ?? 0), y = Number(this.getAttribute("y") ?? 0);
      const w = [...(this.textContent ?? "")].reduce((s, ch) => s + (/[가-힣]/.test(ch) ? 1 : 0.6) * fs, 0);
      const anchor = this.getAttribute("text-anchor");
      const left = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
      return { x: left, y: y - fs * 0.8, width: w, height: fs };
    };
    try {
      const root = document.createElement("div");
      renderChooser(root);
      fillPreview(root, day, "ko");
      const picture = root.querySelector(".landing-preview-link svg") as SVGSVGElement;
      const [, , vw, vh] = picture.getAttribute("viewBox")!.split(/[\s,]+/).map(Number);
      const names = [...picture.querySelectorAll<SVGGraphicsElement>(".city-label, .region-label, .world-name-text")].filter(visible);
      expect(names.length, "no names on the picture").toBeGreaterThan(5);
      const boxes = names.map((n) => ({ n: n.textContent, b: n.getBBox() }));
      for (const { n, b } of boxes) {
        expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= vw && b.y + b.height <= vh, `"${n}" runs past the frame`).toBe(true);
      }
      const over: string[] = [];
      boxes.forEach((p, i) => boxes.slice(i + 1).forEach((q) => {
        if (p.b.x < q.b.x + q.b.width && q.b.x < p.b.x + p.b.width && p.b.y < q.b.y + q.b.height && q.b.y < p.b.y + p.b.height) over.push(`${p.n} / ${q.n}`);
      }));
      expect(over, "names on top of each other").toEqual([]);
      // ...and a town's or a river's name waits for a zoom here as it does on the map
      expect([...picture.querySelectorAll(".city-town, .river-label")].filter(visible).length).toBe(0);
    } finally {
      if (had) proto.getBBox = had; else delete proto.getBBox;
    }
  });
});

// The worlds a reader named (recentWorlds.ts), under the ways in: nothing on a first visit, the newest five
// after, each line the link that opens its world with its names, and each one removable.
describe("the worlds a reader named, on the front page", () => {
  const storeWith = (worlds: object[]) => {
    const m = new Map<string, string>([["wm:recent:v1", JSON.stringify(worlds)]]);
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m };
  };
  const line = (i: number, name = `세계 ${i}`) => ({ key: `seed=${i}`, url: `map.html#seed=${i}&names=x${i}`, name, count: i + 1, at: 1_700_000_000_000 + i * 60_000 });

  it("shows nothing on a first visit", () => {
    const root = document.createElement("div");
    renderChooser(root, storeWith([]), "ko");
    expect(root.querySelector(".landing-recent li")).toBeNull();
    expect((root.querySelector(".landing-recent")?.textContent ?? "").trim()).toBe("");
  });

  it("lists the newest five, each opening its world — its name set as words, never as markup", () => {
    const sneaky = '<img src=x onerror="window.__owned=1">';
    const s = storeWith([0, 1, 2, 3, 4, 5].map((i) => line(i, i === 5 ? sneaky : undefined)));
    const root = document.createElement("div");
    renderChooser(root, s, "ko");
    const rows = [...root.querySelectorAll(".landing-recent li")];
    expect(rows.length).toBe(5);
    const first = rows[0].querySelector("a")!;
    expect(first.getAttribute("href")).toBe("map.html#seed=5&names=x5");
    expect(first.textContent).toBe(sneaky);
    expect(root.querySelector(".landing-recent img"), "a name was read as markup").toBeNull();
    expect(rows[0].textContent).toMatch(/6개/);
    expect(rows.some((r) => r.textContent?.includes("세계 0")), "the oldest of six is still shown").toBe(false);
  });

  it("forgets a line, and the whole list on the reader's yes", () => {
    const s = storeWith([0, 1, 2].map((i) => line(i)));
    const root = document.createElement("div");
    renderChooser(root, s, "ko");
    (root.querySelector(".landing-recent li button") as HTMLButtonElement).click();
    expect(root.querySelectorAll(".landing-recent li").length).toBe(2);
    expect(JSON.parse(s.m.get("wm:recent:v1")!).length).toBe(2);
    const clear = root.querySelector(".landing-recent .recent-clear") as HTMLButtonElement;
    const ask = window.confirm;
    try {
      window.confirm = () => false;
      clear.click();
      expect(root.querySelectorAll(".landing-recent li").length, "cleared though the reader said no").toBe(2);
      window.confirm = () => true;
      clear.click();
      expect(root.querySelectorAll(".landing-recent li").length).toBe(0);
      expect(JSON.parse(s.m.get("wm:recent:v1")!)).toEqual([]);
    } finally {
      window.confirm = ask;
    }
  });
});
