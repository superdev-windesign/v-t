/* =====================================================================
   LUMEN STUDIO — Preset Stacks
   Each preset defines a name, chip labels, and a stack of effects
   with their parameter overrides.
===================================================================== */

export const PRESETS = [
  {
    name: "Cyberpunk ASCII",
    chips: "ASCII · RGB Split · Bloom",
    stack: [
      { id: "ascii", params: { cells: 120, keepColor: 1, glow: 0.6 } },
      { id: "rgbsplit", params: { amount: 0.004, angle: 0, jitter: 0.4 } },
      { id: "bloom", params: { threshold: 0.45, radius: 6, intensity: 1.2 } },
    ],
  },
  {
    name: "Dreamcore VHS",
    chips: "VHS · Grain · Color",
    stack: [
      { id: "coloradj", params: { hue: 18, sat: 1.25, contrast: 0.92, bright: 0.05 } },
      { id: "vhs", params: { tracking: 0.5, bleed: 0.7, noiseAmt: 0.45 } },
      { id: "grain", params: { amount: 0.35, size: 1.5 } },
    ],
  },
  {
    name: "Liquid Metal",
    chips: "Chrome · Bloom",
    stack: [
      { id: "chrome", params: { flow: 0.6, warp: 0.1, metal: 0.9 } },
      { id: "bloom", params: { threshold: 0.6, radius: 7, intensity: 1.1 } },
    ],
  },
  {
    name: "Hacker Terminal",
    chips: "ASCII · CRT",
    stack: [
      { id: "ascii", params: { cells: 140, keepColor: 0, glow: 1 } },
      { id: "crt", params: { curve: 0.14, scan: 0.7, vig: 0.7 } },
    ],
  },
  {
    name: "Retro Print",
    chips: "Halftone · Grain",
    stack: [
      { id: "halftone", params: { scale: 130, angle: 25, ink: 1 } },
      { id: "grain", params: { amount: 0.18, size: 2 } },
    ],
  },
  {
    name: "Signal Loss",
    chips: "Corruption · Split · CRT",
    stack: [
      { id: "corrupt", params: { intensity: 0.45, blocks: 24, rate: 1.8 } },
      { id: "rgbsplit", params: { amount: 0.01, angle: 0, jitter: 0.6 } },
      { id: "crt", params: { curve: 0.08, scan: 0.5, vig: 0.5 } },
    ],
  },
  {
    name: "Gameboy Dither",
    chips: "Pixelate · Dither · Color",
    stack: [
      { id: "pixelate", params: { size: 6 } },
      { id: "dither", params: { levels: 3, scale: 4, mono: 1 } },
      { id: "coloradj", params: { hue: 65, sat: 0.0, contrast: 1.1, bright: 0.0 } },
    ],
  },
];
