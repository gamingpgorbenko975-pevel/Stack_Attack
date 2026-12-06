// Stack Attack Legend — rules and simulation. Pure state with no DOM access, so the same code
// drives the playable shift, the intro film and the attract-mode demo.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  const WIDTH = 420;
  const HEIGHT = 315;
  const CELL = 28;
  const COLS = 14;
  const WALL = 14;
  const FLOOR = 297;
  const MAX_STACK = 7;
  const MAX_LIVES = 1;
  const MAX_CRANES = 4;
  const STAGE_SECONDS = 45;
  const RAIL_Y = 26;
  const CARRY_Y = 66;
  const AIR_GRAVITY = 520;
  const WINDOWS = [
    { x: 45, y: 61, w: 66, h: 171 },
    { x: 177, y: 61, w: 66, h: 171 },
    { x: 309, y: 61, w: 66, h: 171 },
  ];

  const PLAYER_RADIUS = 7;
  const PLAYER_HEIGHT = 22;
  const COLLISION_EPSILON = 0.08;
  const WALK_SPEED = 128;
  const TROLLEY_GAP = 54;
  const PARK_X = 70;
  const START_COLUMN = 7;
  const RISE = 0.95;
  const CARRY = 0.62;
  const SPAN = (MAX_CRANES - 1) * CARRY + RISE;
  const CRUISE = [96, 198];
  const WINDUP = [0.58, 0.34];
  const OPENING = ["w", "ws", "www", "wsw", "wswww", "swww", "wws", "wwww", "wwsww", "wsw", "wws", "ww", "w", ""];

  const colX = (col) => WALL + col * CELL;
  const colCenter = (col) => colX(col) + CELL / 2;
  const crateY = (row) => FLOOR - (row + 1) * CELL;
  const formatScore = (score) => String(score).padStart(6, "0");
  const formatCount = (value) => String(value).padStart(2, "0");
  const clamp = (n, min, max) => Math.min(max, Math.max(n, min));
  const lerp = (from, to, by) => from + (to - from) * by;
  const columnAt = (x) => clamp(Math.floor((x - WALL) / CELL), 0, COLS - 1);

  const stageOf = (elapsed) => Math.min(MAX_CRANES - 1, Math.floor(elapsed / STAGE_SECONDS));
  const craneQuota = (elapsed) => 1 + stageOf(elapsed);
  const nextCraneIn = (elapsed) => {
    const quota = craneQuota(elapsed);
    return quota >= MAX_CRANES ? 0 : Math.max(1, Math.ceil(quota * STAGE_SECONDS - elapsed));
  };
  const craneProgress = (elapsed) => clamp((elapsed - stageOf(elapsed) * STAGE_SECONDS) / STAGE_SECONDS, 0, 1);
  const paceOf = (elapsed) => clamp((stageOf(elapsed) * CARRY + craneProgress(elapsed) * RISE) / SPAN, 0, 1);

  function makePlayer(x, feet = FLOOR) {
    return {
      x,
      feet,
      vy: 0,
      facing: 1,
      grounded: true,
      walk: 0,
      invulnerable: 0,
      pushLock: 0,
      blockedLock: 0,
      coyote: 0,
      jumpBuffer: 0,
    };
  }

  function createGame(skin = 0) {
    let nextId = 1;
    const stacks = OPENING.map((column) =>
      [...column].map((mark) => ({ id: nextId++, kind: mark === "s" ? "steel" : "wood" }))
    );
    return {
      skin,
      elapsed: 0,
      score: 0,
      lives: MAX_LIVES,
      lines: 0,
      thrown: 0,
      quota: 1,
      nextId,
      spawnIn: 0.5,
      lastDir: 1,
      paceBoost: 0,
      stacks,
      falling: [],
      cranes: [],
      player: makePlayer(colCenter(START_COLUMN), FLOOR - OPENING[START_COLUMN].length * CELL),
      particles: [],
      rowFlash: 0,
      notice: null,
      ended: null,
    };
  }

  function burst(game, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      game.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y,
        vx: (Math.random() - 0.5) * 77,
        vy: -18 - Math.random() * 66,
        life: 0.23 + Math.random() * 0.43,
        color,
      });
    }
  }

  function finish(game, reason, events) {
    game.ended = reason;
    events.push("over");
  }

  function clearRows(game, events) {
    const count = Math.min(...game.stacks.map((stack) => stack.length));
    if (!count) return;

    for (let col = 0; col < COLS; col++) {
      game.stacks[col].splice(0, count);
      game.stacks[col].forEach((crate, row) => {
        crate.motion = { x: colX(col), y: crateY(row + count), left: 0.23, total: 0.23 };
      });
      burst(game, colCenter(col), crateY(count - 1) + CELL / 2, "mint", 5);
    }
    const points = 250 * count * count;
    game.lines += count;
    game.score += points;
    game.rowFlash = 0.32;
    game.notice = { type: "clear", value: points, left: 1.65 };
    events.push("clear");
  }

  function tryPush(game, col, dir, row, events) {
    const stack = game.stacks[col];
    const target = game.stacks[col + dir];
    const top = stack[row];
    if (game.player.pushLock > 0 || !target || target.length > row || stack.length !== row + 1 || top.kind === "steel") {
      if (game.player.blockedLock <= 0 && top && top.kind === "steel") {
        game.player.blockedLock = 0.45;
        events.push("clank");
      }
      return false;
    }
    const crate = stack.pop();
    crate.motion = { x: colX(col), y: crateY(row), left: 0.135, total: 0.135 };
    target.push(crate);
    game.player.pushLock = 0.14;
    burst(game, colCenter(col), crateY(row) + CELL - 1, "gold", 3);
    events.push("push");
    clearRows(game, events);
    return true;
  }

  function movePlayer(game, dt, input, events) {
    const p = game.player;
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.pushLock = Math.max(0, p.pushLock - dt);
    p.blockedLock = Math.max(0, p.blockedLock - dt);
    p.coyote = p.grounded ? 0.09 : Math.max(0, p.coyote - dt);
    p.jumpBuffer = input.jump ? 0.13 : Math.max(0, p.jumpBuffer - dt);

    if (p.jumpBuffer > 0 && p.coyote > 0) {
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.grounded = false;
      p.vy = -245;
      events.push("jump");
    }

    const dir = input.direction;
    if (dir) {
      p.facing = dir;
      let nextX = p.x + dir * WALK_SPEED * dt;
      const minX = WALL + PLAYER_RADIUS;
      const maxX = WIDTH - WALL - PLAYER_RADIUS;
      nextX = dir > 0 ? Math.min(nextX, Math.max(maxX, p.x)) : Math.max(nextX, Math.min(minX, p.x));
      const hitCol = columnAt(nextX + (PLAYER_RADIUS - 0.04) * dir);
      const stack = game.stacks[hitCol];
      if (stack.length && p.feet > FLOOR - stack.length * CELL + 0.08) {
        const row = Math.floor((FLOOR - p.feet + 0.25) / CELL);
        const pushed = p.grounded && row >= 0 && row < stack.length && tryPush(game, hitCol, dir, row, events);
        if (!pushed) {
          const edge = colX(hitCol) + (dir < 0 ? CELL : 0) - PLAYER_RADIUS * dir;
          nextX = dir > 0 ? Math.max(p.x, edge) : Math.min(p.x, edge);
        }
      }
      p.walk += Math.abs(nextX - p.x) * 0.18;
      p.x = nextX;
    } else {
      p.walk = 0;
    }

    let surface = FLOOR;
    for (let col = columnAt(p.x - PLAYER_RADIUS + 0.08); col <= columnAt(p.x + PLAYER_RADIUS - 0.08); col++) {
      const colStack = game.stacks[col];
      surface = Math.min(surface, FLOOR - (colStack ? colStack.length : 0) * CELL);
    }
    p.vy = Math.min(p.vy + 790 * dt, 370);
    const nextFeet = p.feet + p.vy * dt;
    if (p.vy >= 0 && nextFeet >= surface && p.feet <= surface + 0.13) {
      if (p.vy > 105) burst(game, p.x, surface - 1, "mint", 4);
      p.feet = surface;
      p.vy = 0;
      p.grounded = true;
    } else {
      p.grounded = false;
      p.feet = Math.min(FLOOR, nextFeet);
    }
  }

  function pickTarget(game, random, pace) {
    const steel = random() < lerp(0.06, 0.26, pace);
    const reserved = new Set(game.falling.map((crate) => crate.col));
    for (const crane of game.cranes) reserved.add(crane.target);
    const here = columnAt(game.player.x);
    const early = [3.2, 2.3, 1.6, 1.15, 0.75, 0.35, 0.12];
    const late = [1.5, 1.5, 1.4, 1.25, 1.1, 0.85, 0.4];
    const weights = game.stacks.map((stack, col) => {
      const height = stack.length;
      if (height >= MAX_STACK || reserved.has(col)) return 0;
      let weight = lerp(early[height], late[height], pace);
      if (steel) weight *= height <= 1 ? 1.35 : height >= 4 ? 0.55 : 1;
      const near = Math.abs(col - here);
      if (near <= 1) weight *= game.thrown < 3 ? 0 : 1 + (near ? 0.9 : 1.9) * pace;
      return weight;
    });
    let total = 0;
    let last = -1;
    for (let col = 0; col < COLS; col++) {
      total += weights[col];
      if (weights[col] > 0) last = col;
    }
    if (last < 0) return null;
    let ticket = random() * total;
    for (let col = 0; col < COLS; col++) {
      ticket -= weights[col];
      if (ticket < 0 && weights[col] > 0) return { col, steel };
    }
    return { col: last, steel };
  }

  function spawnCrane(game, random, pace, aim) {
    let pick = null;
    if (
      aim !== undefined &&
      aim >= 0 &&
      aim < COLS &&
      game.stacks[aim].length < MAX_STACK &&
      !game.falling.some((crate) => crate.col === aim) &&
      !game.cranes.some((crane) => crane.target === aim)
    ) {
      pick = { col: aim, steel: false };
    } else {
      pick = pickTarget(game, random, pace);
    }
    if (!pick) return false;
    const center = colCenter(pick.col);
    const keep = game.lastDir;
    const flip = keep === 1 ? -1 : 1;
    const room = (dir) => (dir > 0 ? center : WIDTH - center) - 26;
    const clear = (dir) => !game.cranes.some((other) => other.dir !== dir && other.phase !== "leave");
    const usable = (dir) => room(dir) >= CELL * 1.7 && clear(dir);
    let dir = 0;
    if (usable(flip) && usable(keep)) dir = random() < 0.62 ? flip : keep;
    else if (usable(flip)) dir = flip;
    else if (usable(keep)) dir = keep;
    if (dir === 0) return false;

    let start = dir > 0 ? -PARK_X : WIDTH + PARK_X;
    for (const other of game.cranes) {
      if (other.dir === dir) {
        start = dir > 0 ? Math.min(start, other.x - TROLLEY_GAP) : Math.max(start, other.x + TROLLEY_GAP);
      }
    }

    game.cranes.push({
      id: game.nextId++,
      x: start,
      dir,
      speed: lerp(CRUISE[0], CRUISE[1], pace) * (0.9 + random() * 0.2),
      phase: "enter",
      timer: 0,
      windup: lerp(WINDUP[0], WINDUP[1], pace),
      releaseX: center - dir * Math.min(CELL * (2 + random() * 3), room(dir)),
      target: pick.col,
      kind: pick.steel ? "steel" : "wood",
      toss: 38 + random() * 58,
    });
    game.lastDir = dir;
    return true;
  }

  function runSpawner(game, dt, random, pace, aim) {
    const working = game.cranes.filter((crane) => crane.phase !== "leave").length;
    if (working >= game.quota) return;
    game.spawnIn -= dt;
    if (game.spawnIn > 0) return;
    const cooldown = (game.quota === 1 ? 0.95 : 2) * lerp(1, 0.68, pace);
    game.spawnIn = spawnCrane(game, random, pace, aim) ? cooldown + random() * 0.35 : 0.22;
  }

  function launch(game, crane) {
    const startX = crane.x + crane.dir * 11;
    const center = colCenter(crane.target);
    const drop = Math.max(0, crateY(game.stacks[crane.target].length) - CARRY_Y);
    const flight = (crane.toss + Math.sqrt(crane.toss * crane.toss + 2 * AIR_GRAVITY * drop)) / AIR_GRAVITY;
    const dx = center - startX;
    game.falling.push({
      id: game.nextId++,
      kind: crane.kind,
      x: startX - CELL / 2,
      y: CARRY_Y,
      vx: (3 * dx) / flight,
      vy: -crane.toss,
      x0: startX,
      dx,
      col: crane.target,
      age: 0,
      flight,
    });
    game.thrown++;
    burst(game, startX, CARRY_Y + CELL, crane.kind === "wood" ? "gold" : "mint", 3);
  }

  function updateCranes(game, dt, events) {
    for (const crane of game.cranes) {
      crane.timer += dt;
      if (crane.phase === "enter") {
        const oncoming = game.cranes.some((other) => other !== crane && other.dir !== crane.dir && (other.x - crane.x) * crane.dir > 0);
        if (oncoming) continue;
        const remaining = (crane.releaseX - crane.x) * crane.dir;
        const step = crane.speed * (remaining < 24 ? 0.55 : 1) * dt;
        if (step >= remaining) {
          crane.x = crane.releaseX;
          crane.phase = "windup";
          crane.timer = 0;
          events.push("windup");
        } else {
          crane.x += crane.dir * step;
        }
      } else if (crane.phase === "windup") {
        if (crane.timer >= crane.windup) {
          launch(game, crane);
          crane.phase = "leave";
          crane.timer = 0;
          crane.speed = Math.max(crane.speed * 0.75, 90);
          events.push("throw");
        }
      } else {
        crane.speed = Math.min(350, crane.speed + 560 * dt);
        crane.x += crane.dir * crane.speed * dt;
      }
    }

    for (const crane of game.cranes) {
      if (crane.phase === "windup") continue;
      for (const other of game.cranes) {
        if (other === crane || other.dir !== crane.dir) continue;
        const gap = (other.x - crane.x) * crane.dir;
        if (gap > 0 && gap < TROLLEY_GAP) crane.x = other.x - TROLLEY_GAP * crane.dir;
      }
    }
    game.cranes = game.cranes.filter(
      (crane) => crane.phase !== "leave" || (crane.x > -PARK_X - 10 && crane.x < WIDTH + PARK_X + 10)
    );
  }

  function hurtPlayer(game, events) {
    burst(game, game.player.x, game.player.feet - 12, "red", 22);
    game.lives--;
    events.push("hit");
    finish(game, "hit", events);
  }

  function overlapsPlayerHorizontally(player, x) {
    return x < player.x + PLAYER_RADIUS - COLLISION_EPSILON
      && x + CELL > player.x - PLAYER_RADIUS + COLLISION_EPSILON;
  }

  function overlapsPlayer(player, x, y) {
    return overlapsPlayerHorizontally(player, x)
      && y < player.feet - COLLISION_EPSILON
      && y + CELL > player.feet - PLAYER_HEIGHT + COLLISION_EPSILON;
  }

  // Sweep the crate against the worker's full movement hitbox to catch edge hits and fast falls.
  function movingCrateHitsPlayer(fromCrate, crate, fromPlayer, player) {
    let enter = 0;
    let exit = 1;
    const axes = [
      [fromCrate.x - fromPlayer.x, crate.x - player.x, -CELL - PLAYER_RADIUS + COLLISION_EPSILON, PLAYER_RADIUS - COLLISION_EPSILON],
      [fromCrate.y - fromPlayer.feet, crate.y - player.feet, -CELL - PLAYER_HEIGHT + COLLISION_EPSILON, -COLLISION_EPSILON],
    ];
    for (const [start, end, min, max] of axes) {
      const delta = end - start;
      if (Math.abs(delta) < 1e-9) {
        if (start <= min || start >= max) return false;
        continue;
      }
      const first = (min - start) / delta;
      const last = (max - start) / delta;
      enter = Math.max(enter, Math.min(first, last));
      exit = Math.min(exit, Math.max(first, last));
      if (enter >= exit) return false;
    }
    return enter < 1 && exit > 0;
  }

  function crushPlayer(game, crate, events) {
    hurtPlayer(game, events);
    game.stacks[columnAt(game.player.x)].push({ id: crate.id, kind: crate.kind });
  }

  function landCrate(game, crate, col, events, landedFromAbove) {
    const stack = game.stacks[col];
    const top = crateY(stack.length);
    const p = game.player;
    const blocked = overlapsPlayer(p, colX(col), top);
    if (blocked && p.invulnerable <= 0 && !landedFromAbove) {
      crushPlayer(game, crate, events);
      return;
    }
    stack.push({ id: crate.id, kind: crate.kind, motion: { x: crate.x, y: Math.min(crate.y, top) - 4, left: 0.1, total: 0.1 } });
    game.score += 10;
    burst(game, colCenter(col), top + CELL - 2, crate.kind === "wood" ? "gold" : "mint", 6);
    events.push("land");
    if (blocked || (landedFromAbove && overlapsPlayerHorizontally(p, colX(col)) && p.feet >= top - COLLISION_EPSILON)) {
      p.feet = top;
      p.vy = landedFromAbove ? 0 : Math.min(p.vy, 0);
      p.grounded = p.vy === 0;
    }
    clearRows(game, events);
    if (stack.length >= MAX_STACK) finish(game, "overflow", events);
  }

  function settle(crate, x) {
    crate.x = x;
    crate.vx = 0;
    crate.dx = 0;
    crate.x0 = x + CELL / 2;
    crate.col = columnAt(crate.x0);
  }

  function updateFalling(game, dt, events, playerBefore) {
    for (let i = game.falling.length - 1; i >= 0; i--) {
      const crate = game.falling[i];
      const crateBefore = { x: crate.x, y: crate.y };
      crate.age += dt;
      crate.vy += AIR_GRAVITY * dt;
      const progress = Math.min(1, crate.age / crate.flight);
      const rest = 1 - progress;
      const nextX = crate.x0 + crate.dx * (1 - rest * rest * rest) - CELL / 2;
      const step = nextX - crate.x;
      crate.vx = crate.age < crate.flight ? (3 * crate.dx * rest * rest) / crate.flight : 0;
      crate.x = nextX;
      crate.y += crate.vy * dt;

      if (step !== 0) {
        const face = step > 0 ? crate.x + CELL : crate.x;
        const cell = Math.floor((face - WALL) / CELL);
        if (cell >= 0 && cell < COLS && cell !== Math.floor((face - step - WALL) / CELL) && crate.y + CELL > crateY(game.stacks[cell].length)) {
          settle(crate, step > 0 ? colX(cell) - CELL : colX(cell) + CELL);
          burst(game, step > 0 ? crate.x + CELL : crate.x, crate.y + CELL - 2, "gold", 4);
          events.push("clank");
        }
      }

      let here = columnAt(crate.x + CELL / 2);
      if (step !== 0) {
        const tail = columnAt(step > 0 ? crate.x + 0.5 : crate.x + CELL - 0.5);
        if (tail !== here && crate.y + CELL > crateY(game.stacks[tail].length)) {
          settle(crate, colX(here));
          here = columnAt(crate.x0);
        }
      }

      const lead = crate.vx > 0 ? columnAt(crate.x + CELL - 6) : crate.vx < 0 ? columnAt(crate.x + 6) : here;
      let landing = crateY(game.stacks[here].length) <= crate.y ? here : -1;
      if (landing < 0 && lead !== here && crateY(game.stacks[lead].length) <= crate.y) landing = lead;

      const p = game.player;
      const crateTop = landing >= 0 ? Math.min(crate.y, crateY(game.stacks[landing].length)) : crate.y;
      const landedFromAbove = crate.vy >= 0 && p.vy >= 0
        && playerBefore.feet <= crateBefore.y + COLLISION_EPSILON
        && p.feet > crateTop + COLLISION_EPSILON;
      const collided = movingCrateHitsPlayer(crateBefore, crate, playerBefore, p);
      if (collided && landedFromAbove) {
        p.feet = crateTop;
        p.vy = Math.min(p.vy, crate.vy);
        p.grounded = false;
      } else if (collided && p.invulnerable <= 0) {
        crushPlayer(game, crate, events);
        game.falling.splice(i, 1);
        return;
      }
      if (landing >= 0) {
        game.falling.splice(i, 1);
        landCrate(game, crate, landing, events, landedFromAbove);
        if (game.ended) return;
      }
    }
  }

  function ageEffects(game, dt) {
    game.rowFlash = Math.max(0, game.rowFlash - dt);
    if (game.notice && (game.notice.left -= dt) <= 0) game.notice = null;
    for (const column of game.stacks) {
      for (const crate of column) {
        if (crate.motion && (crate.motion.left -= dt) <= 0) delete crate.motion;
      }
    }
    for (const part of game.particles) {
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      part.vy += 140 * dt;
      part.life -= dt;
    }
    if (game.particles.length > 90) game.particles.splice(0, game.particles.length - 90);
    game.particles = game.particles.filter((part) => part.life > 0);
  }

  function settleEffects(game, dt) {
    ageEffects(game, dt);
  }

  function updateGame(game, dt, input, random = Math.random, aim) {
    if (game.ended) return [];
    const events = [];
    game.elapsed += dt;

    const quota = craneQuota(game.elapsed);
    if (quota !== game.quota) {
      game.quota = quota;
      game.notice = { type: "crane", value: quota, left: 1.8 };
      events.push("crane");
    }

    const playerBefore = { x: game.player.x, feet: game.player.feet };
    ageEffects(game, dt);
    movePlayer(game, dt, input, events);
    runSpawner(game, dt, random, clamp(paceOf(game.elapsed) + game.paceBoost, 0, 1), aim);
    updateCranes(game, dt, events);
    updateFalling(game, dt, events, playerBefore);
    return events;
  }

  Object.assign(SA, {
    WIDTH,
    HEIGHT,
    CELL,
    COLS,
    WALL,
    FLOOR,
    MAX_STACK,
    MAX_LIVES,
    MAX_CRANES,
    STAGE_SECONDS,
    RAIL_Y,
    CARRY_Y,
    AIR_GRAVITY,
    WINDOWS,
    colX,
    colCenter,
    crateY,
    formatScore,
    formatCount,
    clamp,
    columnAt,
    craneQuota,
    nextCraneIn,
    craneProgress,
    paceOf,
    createGame,
    settleEffects,
    updateGame,
  });
})();
