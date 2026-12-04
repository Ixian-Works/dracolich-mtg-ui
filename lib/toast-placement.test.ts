import { panelShift, toastPlacement } from "./toast-placement";

const insets = { top: 20, bottom: 34 };

describe("toastPlacement", () => {
  it("keeps a phone's toast at the top, filling its host up to 420, as before", () => {
    expect(toastPlacement(767, insets)).toEqual({
      edge: "top",
      host: { position: "absolute", top: 32, left: 12, right: 12 },
      maxWidth: 420,
      fitsItsWords: false,
    });
  });

  it("puts a wide screen's toast at the bottom, space-6 above the safe area, as wide as its words up to 480", () => {
    expect(toastPlacement(768, insets)).toEqual({
      edge: "bottom",
      host: { position: "absolute", bottom: 58, left: 16, right: 16 },
      maxWidth: 480,
      fitsItsWords: true,
    });
    expect(toastPlacement(1440, insets).maxWidth).toBe(480);
  });

  it("never makes a wide toast wider than the content less 32", () => {
    expect(toastPlacement(800, insets).maxWidth).toBe(480);
    // A wide window too narrow for 480: what is left less 32.
    expect(toastPlacement(800, insets, 440).maxWidth).toBe(328);
  });

  it("with the side panel open, fits the area the panel leaves (D170)", () => {
    // At 768 the area is 328, so the toast is at most 296.
    expect(toastPlacement(768, insets, 440).maxWidth).toBe(296);
    // At 1024 the area is 584, which leaves room for 480.
    expect(toastPlacement(1024, insets, 440).maxWidth).toBe(480);
  });

  it("ignores a panel on a phone", () => {
    expect(toastPlacement(767, insets, 440).maxWidth).toBe(420);
  });
});

describe("panelShift", () => {
  it("moves the toast left by half the panel's visible width, so it centres on what the panel leaves", () => {
    expect(panelShift(440, 0)).toBeCloseTo(0);
    expect(panelShift(440, 0.5)).toBe(-110);
    expect(panelShift(440, 1)).toBe(-220);
    // At 1024 the host's centre is 512; 220 to the left is 292, the centre of 0 to 584.
    expect(1024 / 2 + panelShift(440, 1)).toBe((1024 - 440) / 2);
  });

  it("doesn't copy the panel's spring past its rest or back past its start", () => {
    expect(panelShift(440, 1.26)).toBe(-220);
    expect(panelShift(440, -0.1)).toBeCloseTo(0);
  });
});
