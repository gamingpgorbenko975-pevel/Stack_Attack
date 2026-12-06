// Opening intro sequence:
// logo -> dark -> storm (rain & lightning) -> entry (worker runs in, cranes throw) -> attract (title + demo)
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const ENTRY_COLUMN = 10;
  const LOGO_MIN = 1.6;
  const LOGO_MAX = 5.5;
  const DARK_TIME = 1;
  const STORM_TIME = 3.4;
  const ENTRY_MAX = 9;
  const FLASH_AT = [0.25, 1.25, 2.3];
  const FLASH_POWER = [1, 0.55, 0.9];
  const STILL = { direction: 0, jump: false };

  const crates = (game) => game.stacks.reduce((sum, stack) => sum + stack.length, 0);

  function placeWorker(game, x, feet) {
    const p = game.player;
    p.x = x;
    p.feet = feet;
    p.vy = 0;
    p.grounded = true;
    p.facing = -1;
    p.invulnerable = 1;
  }

  function createIntro(game) {
    placeWorker(game, SA.WIDTH + 22, SA.FLOOR);
    return {
      phase: "logo",
      t: 0,
      dark: 1,
      flashT: 99,
      flashStrength: 0,
      bolts: null,
      rain: 0,
      nextFlash: 0,
      arrived: false,
      struck: false,
      landAt: -1,
      base: 0,
      aimFrom: 0,
      aimUntil: 0,
      audioReady: false,
      brain: SA.createBrain(),
    };
  }

  function skipIntro(s, game) {
    s.phase = "attract";
    s.t = 0;
    s.dark = 0;
    s.flashT = 99;
    s.flashStrength = 0;
    s.bolts = null;
    s.rain = 0;
    game.paceBoost = 0.35;
    game.spawnIn = Math.min(game.spawnIn, 0.6);
    s.aimUntil = game.thrown;
    if (!s.arrived) {
      s.arrived = true;
      placeWorker(game, SA.colCenter(ENTRY_COLUMN), SA.FLOOR - game.stacks[ENTRY_COLUMN].length * SA.CELL);
    }
    s.brain = SA.createBrain();
  }

  function aimFor(s, game) {
    if (game.thrown >= s.aimUntil) return undefined;
    return game.thrown === s.aimFrom ? ENTRY_COLUMN : SA.columnAt(game.player.x);
  }

  function makeBolts() {
    const lines = [];
    const strikes = Math.random() < 0.35 ? 2 : 1;
    for (let n = 0; n < strikes; n++) {
      const pane = SA.WINDOWS[Math.floor(Math.random() * SA.WINDOWS.length)];
      let x = pane.x + 12 + Math.random() * (pane.w - 24);
      let y = pane.y - 2;
      const points = [x, y];
      const segments = 7 + Math.floor(Math.random() * 4);
      const fall = (pane.h + 4) / segments;
      for (let i = 0; i < segments; i++) {
        x = SA.clamp(x + (Math.random() - 0.5) * 22, pane.x + 3, pane.x + pane.w - 3);
        y = Math.min(pane.y + pane.h, y + fall * (0.6 + Math.random() * 0.8));
        points.push(x, y);
      }
      lines.push(points);

      const at = 2 + 2 * (1 + Math.floor(Math.random() * (segments - 2)));
      let bx = points[at];
      let by = points[at + 1];
      const fork = [bx, by];
      const side = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        bx += side * (3 + Math.random() * 7);
        by += 8 + Math.random() * 10;
        if (bx < pane.x + 2 || bx > pane.x + pane.w - 2) break;
        fork.push(bx, by);
      }
      if (fork.length >= 6) lines.push(fork);
    }
    return lines;
  }

  function flashLevel(s, calm) {
    const t = s.flashT;
    if (t < 0 || t > 0.56) return 0;
    if (calm) return t < 0.45 ? Math.sin((Math.PI * t) / 0.45) * 0.4 * s.flashStrength : 0;
    const shape = t < 0.06 ? 1 : t < 0.11 ? 0.16 : t < 0.17 ? 0.82 : Math.pow(1 - (t - 0.17) / 0.39, 1.6);
    return shape * s.flashStrength;
  }

  function stepIntro(s, game, dt, out, calm) {
    const go = (phase) => {
      s.phase = phase;
      s.t = 0;
    };
    const strike = (strength, opening) => {
      s.flashT = 0;
      s.flashStrength = strength;
      s.bolts = calm ? null : makeBolts();
      out.push({ type: "flash", strength, opening });
    };

    s.t += dt;
    s.flashT += dt;
    game.player.invulnerable = 1;
    if (s.phase === "logo" || s.phase === "dark" || s.phase === "storm") game.spawnIn = 0.9;

    switch (s.phase) {
      case "logo":
        s.dark = 1;
        if (s.t >= LOGO_MIN && (s.audioReady || s.t >= LOGO_MAX)) go("dark");
        return STILL;

      case "dark":
        s.dark = 1;
        s.rain = Math.min(1, s.t / 1.1);
        if (s.t >= DARK_TIME) go("storm");
        return STILL;

      case "storm":
        s.rain = 1;
        s.dark = Math.max(0.8, 1 - s.t / 0.5);
        if (s.nextFlash < FLASH_AT.length && s.t >= FLASH_AT[s.nextFlash]) {
          strike(FLASH_POWER[s.nextFlash], s.nextFlash === 0);
          s.nextFlash += 1;
        }
        if (s.t >= STORM_TIME) {
          go("entry");
          placeWorker(game, SA.WIDTH + 22, SA.FLOOR);
          game.spawnIn = 0.9;
          game.paceBoost = 0.9;
          s.base = crates(game);
          s.aimFrom = game.thrown;
          s.aimUntil = game.thrown + 3;
        }
        return STILL;

      case "entry": {
        s.rain = Math.max(0, 1 - s.t / 2.6);
        const k = s.t - 0.4;
        s.dark = k < 0 ? 0.8 : k < 0.12 ? 0.3 : k < 0.2 ? 0.72 : k < 0.34 ? 0.12 : k < 0.42 ? 0.6 : Math.max(0, 0.45 * (1 - (k - 0.42) / 0.3));
        if (!s.struck && s.t >= 0.1) {
          s.struck = true;
          strike(0.85, false);
        }
        if (!s.arrived) {
          const input = SA.steerRunIn(game, s.brain, dt, SA.colCenter(ENTRY_COLUMN));
          if (game.player.x <= SA.colCenter(ENTRY_COLUMN) || s.t > 4.5) {
            s.arrived = true;
            s.brain = SA.createBrain();
          }
          return input;
        }
        const landed = crates(game) - s.base;
        if (landed >= 1 && s.landAt < 0) s.landAt = s.t;
        if ((landed >= 1 && s.t - s.landAt >= 1.1) || landed >= 2 || s.t > ENTRY_MAX) {
          go("attract");
          game.paceBoost = 0.35;
        }
        return SA.steerDemo(game, s.brain, dt, false);
      }

      default:
        s.dark = 0;
        s.rain = 0;
        return SA.steerDemo(game, s.brain, dt, true);
    }
  }

  SA.ENTRY_COLUMN = ENTRY_COLUMN;
  SA.createIntro = createIntro;
  SA.skipIntro = skipIntro;
  SA.aimFor = aimFor;
  SA.flashLevel = flashLevel;
  SA.stepIntro = stepIntro;
})();
