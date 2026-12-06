// The in-game soundtrack: six original loops in different styles, all written for this game.
// Every loop runs on a sixteenth-note grid; parts and drums repeat at their own lengths.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const hold = (note, count) => Array.from({ length: count }, () => note);

  SA.TRACKS = [
    {
      name: "Ночная смена",
      style: "чиптюн",
      bpm: 132,
      swing: 0,
      parts: [
        {
          notes: [64, 0, 67, 69, 0, 67, 64, 0, 62, 0, 64, 0, 67, 0, 71, 0, 69, 0, 64, 67, 0, 64, 62, 0, 59, 0, 62, 64, 0, 59, 0, 0],
          div: 2, len: 1.6, wave: "square", gain: 0.032,
        },
        { notes: [40, 40, 45, 45, 43, 43, 47, 47], div: 8, len: 7, wave: "triangle", gain: 0.07 },
        { notes: [76, 0, 79, 0, 81, 0, 79, 0], div: 8, len: 0.6, wave: "square", gain: 0.012 },
      ],
      drums: [
        { voice: "kick", pattern: "x.......x.......", gain: 0.45 },
        { voice: "snare", pattern: "....x.......x...", gain: 0.2, rate: 1.6 },
        { voice: "hat", pattern: "..x...x...x...x.", gain: 0.12 },
      ],
    },
    {
      name: "Неоновый кран",
      style: "синтвейв",
      bpm: 100,
      swing: 0,
      parts: [
        { notes: [...hold(45, 8), ...hold(41, 8), ...hold(48, 8), ...hold(43, 8)], div: 2, len: 1.7, wave: "sawtooth", gain: 0.045, filter: [1100, 260, 6] },
        { notes: [69, 72, 76, 74, 72, 69, 72, 77, 76, 72, 67, 72, 74, 71, 67, 0], div: 4, len: 3.6, wave: "sawtooth", gain: 0.02, layer: 9, filter: [2400, 900, 2] },
        { notes: [57, 53, 60, 55], div: 16, len: 15, wave: "triangle", gain: 0.03 },
      ],
      drums: [
        { voice: "kick", pattern: "x.......x.......", gain: 0.6 },
        { voice: "snare", pattern: "....x.......x...", gain: 0.42, rate: 0.85 },
        { voice: "hat", pattern: "x.x.x.x.x.x.x.x.", gain: 0.07 },
        { voice: "crash", pattern: "x" + ".".repeat(63), gain: 0.14 },
      ],
    },
    {
      name: "Стальной груз",
      style: "метал",
      bpm: 168,
      swing: 0,
      riff: [0, null, 0, 0, 7, null, 0, 0, 6, null, 0, 0, 5, null, 3, null, 0, null, 0, 0, 7, null, 0, 0, 10, null, 8, null, 7, null, 5, null],
      parts: [
        { notes: [0, 0, 0, 0, 0, 0, 0, 0, 76, 0, 79, 0, 78, 0, 74, 0], div: 4, len: 3, wave: "square", gain: 0.018, layer: 7 },
      ],
      drums: [
        { voice: "kick", pattern: "x.x.x.x.x.x.x.x.", gain: 0.6 },
        { voice: "snare", pattern: "....x.......x...", gain: 0.45 },
        { voice: "crash", pattern: "x" + ".".repeat(31), gain: 0.22 },
        { voice: "tom", pattern: ".".repeat(56) + "x.x.x.x.", gain: 0.35, rate: 1.2 },
      ],
    },
    {
      name: "Складской фанк",
      style: "фанк",
      bpm: 106,
      swing: 0.12,
      parts: [
        {
          notes: [40, 0, 0, 52, 0, 0, 40, 0, 43, 0, 45, 0, 0, 47, 0, 0, 40, 0, 0, 52, 0, 0, 40, 0, 50, 0, 48, 0, 47, 0, 45, 0],
          div: 1, len: 0.9, wave: "square", gain: 0.05, filter: [1200, 380, 5],
        },
        {
          notes: [0, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0, 79, 0, 76, 0, 0, 0, 0, 0, 76, 0, 0, 0, 0, 0, 74, 0, 0, 71, 0, 0],
          div: 1, len: 0.7, wave: "square", gain: 0.022, layer: -12,
        },
        { notes: [0, 64, 0, 0, 0, 0, 0, 0, 0, 67, 0, 0, 0, 0, 0, 0], div: 2, len: 1, wave: "triangle", gain: 0.03 },
      ],
      drums: [
        { voice: "kick", pattern: "x.....x...x.....", gain: 0.55 },
        { voice: "snare", pattern: "....x.......x..o", gain: 0.36 },
        { voice: "hat", pattern: "xoxoxoxoxoxoxoxo", gain: 0.08 },
        { voice: "open", pattern: ".".repeat(14) + "x.", gain: 0.06 },
      ],
    },
    {
      name: "Конвейер",
      style: "техно",
      bpm: 128,
      swing: 0,
      parts: [
        { notes: [36, 36, 48, 36, 0, 36, 46, 36, 36, 48, 36, 0, 39, 36, 48, 43], div: 1, len: 0.8, wave: "sawtooth", gain: 0.042, acid: true },
        { notes: [0, 0, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 75, 0, 0, 0, 0, 0, 0, 0, 72, 0, 0, 0, 79, 0, 0, 0, 77, 0], div: 1, len: 1.5, wave: "sine", gain: 0.035 },
      ],
      drums: [
        { voice: "kick", pattern: "x...x...x...x...", gain: 0.7 },
        { voice: "snare", pattern: "....x.......x...", gain: 0.22, rate: 1.3 },
        { voice: "open", pattern: "..x...x...x...x.", gain: 0.08 },
        { voice: "hat", pattern: "oooooooooooooooo", gain: 0.05 },
      ],
    },
    {
      name: "Джаз на погрузке",
      style: "свинг",
      bpm: 152,
      swing: 0.3,
      parts: [
        { notes: [38, 41, 45, 41, 43, 47, 50, 47, 36, 40, 43, 45, 45, 44, 43, 40], div: 4, len: 3.5, wave: "triangle", gain: 0.09 },
        {
          notes: [74, 0, 72, 0, 69, 0, 72, 74, 0, 0, 71, 0, 67, 0, 0, 0, 76, 0, 74, 0, 72, 0, 67, 0, 69, 0, 72, 0, 73, 0, 0, 0],
          div: 2, len: 2.5, wave: "sine", gain: 0.04, layer: 1200,
        },
        { notes: [0, 65, 0, 0, 0, 71, 0, 0, 0, 64, 0, 0, 0, 67, 0, 0], div: 4, len: 1.2, wave: "triangle", gain: 0.022 },
      ],
      drums: [
        { voice: "hat", pattern: "x...x.x.x...x.x.", gain: 0.09, rate: 0.7 },
        { voice: "snare", pattern: "....o.......o...", gain: 0.13, rate: 1.4 },
        { voice: "kick", pattern: "x.......x.......", gain: 0.22 },
      ],
    },
  ];
})();
