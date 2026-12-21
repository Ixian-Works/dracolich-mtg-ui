import { faceImageFor, gridShape, groupOffsets, stuckGroup } from "./card-layout";

describe("gridShape (D106)", () => {
  it("has three columns on a phone, the face following its column", () => {
    // 24-point gutters: 360 leaves 312, 390 leaves 342.
    expect(gridShape(312, false).columns).toBe(3);
    expect(Math.floor(gridShape(312, false).faceWidth)).toBe(93);
    expect(Math.floor(gridShape(342, false).faceWidth)).toBe(103);
  });

  it("fits as many columns as hold card-md on a wide screen, and grows the faces to fill the row", () => {
    expect(gridShape(768 - 48, true)).toEqual({ columns: 4, faceWidth: 168 });
    expect(gridShape(1024 - 48, true).columns).toBe(5);
    expect(Math.floor(gridShape(1024 - 48, true).faceWidth)).toBe(182);
    expect(gridShape(1280 - 48, true)).toEqual({ columns: 6, faceWidth: 192 });
  });

  it("keeps one column in a very narrow wide pane", () => {
    expect(gridShape(100, true).columns).toBe(1);
  });
});

describe("faceImageFor", () => {
  const uris = { small: "s", normal: "n", large: "l", png: "p" };

  it("takes the smallest image at least as wide as the slot", () => {
    expect(faceImageFor(uris, 93, 1)).toBe("s");
    expect(faceImageFor(uris, 93, 2)).toBe("n");
    expect(faceImageFor(uris, 70, 2)).toBe("s");
    expect(faceImageFor(uris, 168, 2)).toBe("n");
    expect(faceImageFor(uris, 192, 3)).toBe("l");
  });

  it("takes the largest there is when none is wide enough, and skips a size that's missing", () => {
    expect(faceImageFor({ small: "s", normal: "n" }, 400, 3)).toBe("n");
    expect(faceImageFor({ normal: "n" }, 40, 1)).toBe("n");
    expect(faceImageFor(undefined, 40, 1)).toBeUndefined();
  });
});

describe("group headers", () => {
  // A 100-point page header, then groups of 2 and 3 strips 56 tall with 8 under each.
  const groups = groupOffsets(100, [{ key: "a", count: 2 }, { key: "b", count: 3 }], 56);

  it("places each header after the strips above it", () => {
    expect(groups).toEqual([
      { key: "a", offset: 100 },
      { key: "b", offset: 100 + 40 + 2 * 64 },
    ]);
  });

  it("is stuck only once the list has scrolled past it", () => {
    expect(stuckGroup(groups, 0)).toBeNull();
    expect(stuckGroup(groups, 100)).toBeNull();
    expect(stuckGroup(groups, 101)).toBe("a");
    expect(stuckGroup(groups, 268)).toBe("a");
    expect(stuckGroup(groups, 269)).toBe("b");
  });
});
