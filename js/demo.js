// Attract-mode worker pilot shared by the intro film and the title-screen demo.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  function createBrain() {
    return { dir: -1, stuck: 0, hops: 0, roam: 0, prevX: NaN, dodge: 0, danger: -1, fade: 0 };
  }

  function dangerColumn(game, here) {
    let best = -1;
    let bestDistance = 99;
    const consider = (col) => {
      const distance = Math.abs(col - here);
      if (distance <= 1 && distance < bestDistance) {
        bestDistance = distance;
        best = col;
      }
    };
    for (const crate of game.falling) consider(crate.col);
    for (const crane of game.cranes) if (crane.phase === "windup") consider(crane.target);
    return best;
  }

  function escapeDir(game, here, danger) {
    const height = game.stacks[here].length;
    const rate = (dir) => {
      const next = here + dir;
      if (next < 0 || next >= SA.COLS) return -1e9;
      let level = height;
      let room = 0;
      for (let col = next; col >= 0 && col < SA.COLS && game.stacks[col].length <= level + 1; col += dir) {
        level = game.stacks[col].length;
        room++;
      }
      if (!room) return -1e9;
      return room * 2 - Math.abs(next - 6.5) * 0.6 + (danger === next ? -4 : 0) + (dir === game.player.facing ? 0.4 : 0);
    };
    const left = rate(-1);
    const right = rate(1);
    if (left === right) return here > 6.5 ? -1 : 1;
    return left > right ? -1 : 1;
  }

  function steerDemo(game, brain, dt, patrol = true) {
    const p = game.player;
    p.invulnerable = 1;
    const here = SA.columnAt(p.x);
    const moving = Number.isFinite(brain.prevX) && Math.abs(p.x - brain.prevX) >= 0.05;
    brain.roam = moving ? brain.roam + dt : 0;
    if (brain.roam > 0.6) brain.hops = 0;
    brain.stuck = Number.isFinite(brain.prevX) && !moving ? brain.stuck + dt : 0;
    brain.prevX = p.x;

    const danger = dangerColumn(game, here);
    if (danger >= 0) {
      if (danger !== brain.danger) {
        brain.danger = danger;
        brain.dodge = escapeDir(game, here, danger);
      }
      return { direction: brain.dodge, jump: brain.stuck > 0.05 };
    }
    brain.danger = -1;
    if (!patrol) return { direction: 0, jump: false };

    let jump = Math.random() < dt * 0.12;
    if ((p.x < SA.WALL + 9 && brain.dir === -1) || (p.x > SA.WIDTH - SA.WALL - 9 && brain.dir === 1)) {
      brain.dir = brain.dir === 1 ? -1 : 1;
    } else if (brain.stuck > 0.12) {
      jump = true;
      if (brain.hops < 1) brain.hops += 1;
      else brain.dir = brain.dir === 1 ? -1 : 1;
    }
    return { direction: brain.dir, jump };
  }

  function steerRunIn(game, brain, dt, stopX) {
    const p = game.player;
    p.invulnerable = 1;
    if (p.x <= stopX) return { direction: 0, jump: false };
    const moving = Number.isFinite(brain.prevX) && Math.abs(p.x - brain.prevX) >= 0.05;
    brain.stuck = Number.isFinite(brain.prevX) && !moving ? brain.stuck + dt : 0;
    brain.prevX = p.x;
    return { direction: -1, jump: brain.stuck > 0.05 };
  }

  SA.createBrain = createBrain;
  SA.steerDemo = steerDemo;
  SA.steerRunIn = steerRunIn;
})();
