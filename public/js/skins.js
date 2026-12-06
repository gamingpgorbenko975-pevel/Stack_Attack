// The crew of warehouse 01. Each worker is a palette plus a head style, all drawn with the same
// pixel skeleton so every skin moves, jumps and gets squashed exactly alike.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const SKINS = [
    {
      name: "ГОША",
      role: "грузчик",
      head: "helmet",
      outline: "#0a1d25",
      boots: ["#376870", "#46868a"],
      soles: ["#678887", "#82a29b"],
      pack: ["#17424b", "#53787b"],
      suit: ["#215b64", "#4dbba5", "#8ee2bd", "#123741"],
      badge: "#d9be6c",
      sleeve: ["#122733", "#4fa995"],
      hand: "#f0bf80",
      tone: ["#bd7249", "#f3c58b", "#e8a66f"],
      eye: "#28343a",
      hat: ["#523527", "#e6a645", "#ffd478", "#ffe6ad", "#ffd074", "#b9773f"],
    },
    {
      name: "МАРТА",
      role: "механик",
      head: "cap",
      outline: "#1e1210",
      boots: ["#3a2b2a", "#5a4440"],
      soles: ["#7a6a62", "#9a8a80"],
      pack: ["#5a2a1c", "#8a4a30"],
      suit: ["#9a3f16", "#e8762e", "#ffb070", "#4a1e10"],
      badge: "#f0e6c8",
      sleeve: ["#5e2410", "#d0662a"],
      hand: "#b47a52",
      tone: ["#7a4a2e", "#b47a52", "#a0603e"],
      eye: "#1e1612",
      hat: ["#5a1414", "#c8312c", "#ff6a5a", "#ffd0c0"],
      hair: ["#2a1810", "#4a2c1e"],
    },
    {
      name: "БОРИС",
      role: "бригадир",
      head: "beanie",
      outline: "#160e0c",
      boots: ["#2c2a26", "#4a463e"],
      soles: ["#6e6a5e", "#8e8a7c"],
      pack: ["#2a3a24", "#4a6040"],
      suit: ["#7a1a1e", "#c43a34", "#e86a5a", "#2a1a14"],
      badge: "#e8d8a0",
      sleeve: ["#5a1216", "#b03430"],
      hand: "#e8b08a",
      tone: ["#a8664a", "#e8b08a", "#d89070"],
      eye: "#2a1e18",
      hat: ["#1e3a2a", "#3a7a4e", "#e8e0c8", "#f0f0e0"],
      beard: ["#5a3a24", "#7a5232"],
      plaid: "#3a0e10",
    },
    {
      name: "ЛИЗА",
      role: "курьер",
      head: "hair",
      outline: "#140c22",
      boots: ["#2a2238", "#4a3a64"],
      soles: ["#d8d0e8", "#ffffff"],
      pack: ["#1e5a6a", "#3aa0b0"],
      suit: ["#4a2a7a", "#8a5ad0", "#c8a0ff", "#2a1a48"],
      badge: "#7af0d0",
      sleeve: ["#3a1e64", "#7a4ac0"],
      hand: "#ffd8bc",
      tone: ["#c88a6a", "#ffd8bc", "#f0a890"],
      eye: "#2a1830",
      hat: ["#8a1e5a", "#ff5aa8", "#ffa8d8"],
      goggles: ["#2a2a3a", "#9ae8ff"],
    },
    {
      name: "РОБО-7",
      role: "погрузчик",
      head: "robot",
      outline: "#161c1e",
      boots: ["#3a4448", "#5a686e"],
      soles: ["#8a989c", "#aab8bc"],
      pack: ["#2a3438", "#e8a030"],
      suit: ["#4a585e", "#8a9ca2", "#c8d6da", "#2a3236"],
      badge: "#ff7a3a",
      sleeve: ["#3a464a", "#7a8c92"],
      hand: "#b8c8cc",
      tone: ["#2a3236", "#7a8c92", "#b8c8cc"],
      eye: "#0a1a14",
      hat: ["#2a3236", "#7a8c92", "#b8c8cc", "#ff5a3a"],
      visor: ["#0a1a14", "#5aff9a"],
    },
  ];

  /** A random index other than `previous` (pass -1 for any). */
  function pickOther(previous, count) {
    if (count < 2) return 0;
    let next = Math.floor(Math.random() * (count - 1));
    if (previous >= 0 && next >= previous) next += 1;
    return Math.min(count - 1, next);
  }

  function skinOf(index) {
    return SKINS[((index % SKINS.length) + SKINS.length) % SKINS.length];
  }

  function px(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function paintFace(ctx, s, blink) {
    px(ctx, s.outline, -6, -22, 13, 9);
    px(ctx, s.tone[0], -4, -20, 10, 6);
    px(ctx, s.tone[1], -3, -20, 9, 5);
    px(ctx, s.tone[2], 5, -17, 3, 2);
    if (!blink) px(ctx, s.eye, 4, -19, 1, 2);
    if (s.beard) {
      const [dark, light] = s.beard;
      px(ctx, dark, -2, -16, 10, 2);
      px(ctx, dark, -3, -18, 2, 3);
      px(ctx, light, 4, -17, 4, 1);
      px(ctx, light, 0, -15, 6, 1);
    }
  }

  function paintHead(ctx, s, blink, time) {
    const h = s.hat;
    if (s.head === "robot") {
      const [dark, glow] = s.visor || ["#0a1a14", "#5aff9a"];
      px(ctx, h[0], -7, -25, 14, 11);
      px(ctx, h[1], -6, -24, 12, 9);
      px(ctx, h[2], -5, -24, 10, 1);
      px(ctx, h[2], -6, -23, 1, 6);
      px(ctx, dark, -1, -21, 8, 4);
      px(ctx, blink ? dark : glow, 0, -20, 6, 2);
      if (!blink) px(ctx, "#d8ffe6", 4, -20, 1, 1);
      px(ctx, h[0], 0, -16, 5, 1);
      px(ctx, h[2], -5, -18, 1, 1);
      px(ctx, h[0], -2, -28, 1, 3);
      px(ctx, time % 1 < 0.5 ? h[3] : "#5a2018", -3, -29, 3, 1);
      return;
    }

    if (s.head === "hair") {
      px(ctx, h[0], -11, -24, 5, 8);
      px(ctx, h[1], -10, -23, 3, 6);
      px(ctx, h[2], -10, -23, 1, 4);
    }
    if (s.head === "cap" && s.hair) {
      px(ctx, s.hair[0], -10, -21, 4, 6);
      px(ctx, s.hair[1], -9, -20, 2, 4);
    }

    paintFace(ctx, s, blink);

    switch (s.head) {
      case "helmet":
        px(ctx, h[0], -6, -25, 12, 6);
        px(ctx, h[1], -6, -24, 11, 4);
        px(ctx, h[2], -4, -26, 8, 5);
        px(ctx, h[3], -3, -25, 5, 1);
        px(ctx, h[4], -7, -21, 15, 2);
        px(ctx, h[5], -6, -19, 2, 2);
        break;
      case "cap":
        px(ctx, h[0], -6, -25, 11, 5);
        px(ctx, h[1], -5, -24, 10, 3);
        px(ctx, h[2], -3, -25, 5, 1);
        px(ctx, h[0], 3, -22, 8, 2);
        px(ctx, h[1], 4, -22, 7, 1);
        px(ctx, h[3], -1, -26, 2, 1);
        if (s.hair) px(ctx, s.hair[0], -6, -21, 2, 3);
        break;
      case "beanie":
        px(ctx, h[0], -7, -27, 14, 7);
        px(ctx, h[1], -6, -26, 12, 5);
        for (let x = -5; x <= 5; x += 2) px(ctx, h[0], x, -25, 1, 3);
        px(ctx, h[2], -7, -22, 14, 2);
        px(ctx, h[3], -2, -29, 4, 3);
        break;
      case "hair": {
        px(ctx, h[0], -7, -25, 13, 5);
        px(ctx, h[1], -6, -25, 11, 4);
        px(ctx, h[2], -4, -25, 5, 1);
        px(ctx, h[1], 0, -21, 6, 1);
        px(ctx, h[0], -6, -21, 2, 4);
        if (s.goggles) {
          const [band, lens] = s.goggles;
          px(ctx, band, -6, -23, 13, 1);
          px(ctx, band, -1, -24, 7, 3);
          px(ctx, lens, 0, -24, 2, 2);
          px(ctx, lens, 3, -24, 2, 2);
          px(ctx, "#ffffff", 0, -24, 1, 1);
        }
        break;
      }
    }
  }

  /**
   * The worker, facing right, with the origin at his feet.
   */
  function paintWorker(ctx, s, step, bob, blink, time) {
    px(ctx, s.outline, -7, -7 + step, 7, 7 - step);
    px(ctx, s.outline, 1, -7 - step, 7, 7 + step);
    px(ctx, s.boots[0], -6, -7 + step, 4, 4);
    px(ctx, s.boots[1], 1, -7 - step, 4, 4);
    px(ctx, s.soles[0], -7, -2 + Math.min(step, 1), 6, 1);
    px(ctx, s.soles[1], 1, -2 - step, 6, 1);

    ctx.translate(0, bob);
    px(ctx, s.outline, -9, -16, 16, 11);
    px(ctx, s.pack[0], -9, -15, 4, 7);
    px(ctx, s.pack[1], -8, -15, 2, 5);
    px(ctx, s.suit[0], -5, -14, 10, 9);
    px(ctx, s.suit[1], -4, -14, 8, 8);
    px(ctx, s.suit[2], -3, -13, 6, 2);
    if (s.plaid) {
      px(ctx, s.plaid, -4, -10, 8, 1);
      px(ctx, s.plaid, -2, -14, 1, 8);
      px(ctx, s.plaid, 2, -14, 1, 8);
    }
    if (s.head === "robot") {
      px(ctx, s.suit[0], -3, -11, 5, 2);
      px(ctx, s.badge, -2, -11, 1, 1);
      px(ctx, "#5aff9a", 0, -11, 1, 1);
    }
    px(ctx, s.badge, 2, -13, 2, 2);
    px(ctx, s.suit[3], -2, -8, 7, 2);
    px(ctx, s.sleeve[0], 5, -13 - step, 5, 6);
    px(ctx, s.sleeve[1], 5, -13 - step, 3, 4);
    px(ctx, s.hand, 6, -9 - step, 3, 2);

    paintHead(ctx, s, blink, time);
  }

  /** What is left beside the crate after the fatal hit: boots and the worker's headgear. */
  function paintRemains(ctx, s, x, y, left) {
    px(ctx, s.outline, x, y - 3, 6, 3);
    px(ctx, s.boots[1], left ? x : x + 1, y - 3, 2, 2);
    const hx = left ? x - 12 : x + 8;
    if (s.head === "robot") {
      px(ctx, s.hat[0], hx, y - 2, 4, 2);
      px(ctx, s.hat[1], hx + 5, y - 3, 3, 3);
      px(ctx, s.hat[3], hx + 2, y - 4, 1, 1);
      return;
    }
    if (s.head === "hair") {
      const band = (s.goggles && s.goggles[0]) || s.outline;
      const lens = (s.goggles && s.goggles[1]) || s.hat[1];
      px(ctx, band, hx, y - 2, 8, 1);
      px(ctx, lens, hx + 2, y - 3, 2, 2);
      px(ctx, lens, hx + 5, y - 3, 2, 2);
      return;
    }
    const base = s.hat[1];
    const top = s.hat[2];
    px(ctx, s.hat[0], hx, y - 4, 8, 4);
    px(ctx, base, hx + 1, y - 4, 6, 3);
    px(ctx, top, hx + 1, y - 5, 6, 1);
    if (s.head === "cap") px(ctx, s.hat[0], left ? hx - 3 : hx + 8, y - 1, 3, 1);
    if (s.head === "beanie") px(ctx, s.hat[3], hx + 3, y - 7, 2, 2);
  }

  SA.SKINS = SKINS;
  SA.pickOther = pickOther;
  SA.skinOf = skinOf;
  SA.paintWorker = paintWorker;
  SA.paintRemains = paintRemains;
})();
