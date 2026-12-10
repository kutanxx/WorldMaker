// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { makeFold, readFoldPref, writeFoldPref } from "./fold";

afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

describe("makeFold", () => {
  it("makes the title the control, so the way to close a section is where the way to open it was", () => {
    const f = makeFold({ title: "Cities", open: false });
    expect(f.head.tagName).toBe("BUTTON");
    expect(f.head.textContent).toContain("Cities");
    expect(f.head.getAttribute("aria-expanded")).toBe("false");
    expect(f.section.contains(f.head)).toBe(true);
    expect(f.section.contains(f.body)).toBe(true);
  });

  it("opens and closes on the head, and says which it is", () => {
    const f = makeFold({ title: "Cities", open: false });
    f.head.click();
    expect(f.section.classList.contains("is-open")).toBe(true);
    expect(f.head.getAttribute("aria-expanded")).toBe("true");
    f.head.click();
    expect(f.section.classList.contains("is-open")).toBe(false);
    expect(f.head.getAttribute("aria-expanded")).toBe("false");
  });

  it("reports the new state, so a caller can remember it", () => {
    const seen: boolean[] = [];
    const f = makeFold({ title: "Cities", open: false, onToggle: (on) => seen.push(on) });
    f.head.click();
    f.head.click();
    expect(seen).toEqual([true, false]);
  });

  // A button is not a heading. The panels this replaces were an <h2> and an <h3>, and a reader
  // moving by headings must still find them — at the level they had. A heading role INSIDE the
  // button was no use: a button's children are presentational, so the browser dropped the role and
  // the accessibility tree showed an empty heading (2026-12-11 QA). The heading holds the button
  // instead, as the WAI-ARIA accordion pattern has it.
  it("keeps the heading the title used to be, around its button", () => {
    const f = makeFold({ title: "Chronicle", open: true, level: 3 });
    const h = f.head.parentElement!;
    expect(h.tagName).toBe("H3");
    expect(h.parentElement).toBe(f.section);
    expect(h.textContent).toContain("Chronicle");
    expect(f.head.querySelector("[role=heading]")).toBeNull();
    expect(makeFold({ title: "Cities", open: true }).head.parentElement!.tagName).toBe("H2");
  });

  // Folded, the head is all that is left of the section. "Cities" alone does not say there are
  // twenty-three of them, and the list existed to say that towns are there at all.
  it("carries a count, so a folded head still says what is inside", () => {
    const f = makeFold({ title: "Cities", open: false, count: 23 });
    expect(f.head.textContent).toContain("23");
  });

  // The town list follows the year, so what it holds changes under a head that says how many.
  it("recounts when what is inside changes", () => {
    const f = makeFold({ title: "Cities", open: false, count: 28 });
    f.setCount(8);
    expect(f.head.querySelector(".fold-count")!.textContent).toBe("8");
    // ...and says what there will be, where the caller knows: "Cities 8" read as a small world at year 0
    f.setCount(8, 28);
    expect(f.head.querySelector(".fold-count")!.textContent).toBe("8 / 28");
  });

  it("leaves the count out when there is nothing to count", () => {
    const f = makeFold({ title: "Key", open: false });
    expect(f.head.querySelector(".fold-count")).toBeNull();
  });

  // Wide windows show these sections outright: the head has nothing to do, and a control that
  // does nothing should not take a tab stop.
  it("can stand down to a plain heading when the section is not foldable", () => {
    const f = makeFold({ title: "Cities", open: false });
    f.setFoldable(false);
    expect(f.head.disabled).toBe(true);
    expect(f.section.classList.contains("is-open")).toBe(true);
    f.setFoldable(true);
    expect(f.head.disabled).toBe(false);
    expect(f.section.classList.contains("is-open")).toBe(false); // back to what it was
  });
});

describe("fold preferences", () => {
  it("remembers a section a reader put away", () => {
    writeFoldPref("wm:fold:cities", false);
    expect(readFoldPref("wm:fold:cities", true)).toBe(false);
    writeFoldPref("wm:fold:cities", true);
    expect(readFoldPref("wm:fold:cities", false)).toBe(true);
  });

  it("falls back to the default when nothing was stored", () => {
    expect(readFoldPref("wm:fold:never-set", true)).toBe(true);
    expect(readFoldPref("wm:fold:never-set", false)).toBe(false);
  });

  // Storage throws outright in privacy mode. A page that will not paint because a preference
  // could not be read is a worse bug than a section in the wrong state.
  it("survives storage that refuses to answer", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("denied"); });
    expect(() => writeFoldPref("wm:fold:cities", true)).not.toThrow();
    expect(readFoldPref("wm:fold:cities", true)).toBe(true);
  });
});
