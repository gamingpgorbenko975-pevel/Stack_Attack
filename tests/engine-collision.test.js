import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const enginePath = fileURLToPath(new URL("../js/engine.js", import.meta.url));
const browser = { window: {} };
runInNewContext(readFileSync(enginePath, "utf8"), browser, { filename: enginePath });
const gameEngine = browser.window.StackAttack;
const { CELL, COLS, FLOOR, colCenter, colX, crateY, createGame, updateGame } = gameEngine;
const STEP = 1 / 120;
const IDLE = { direction: 0, jump: false };

function emptyGame() {
  const game = createGame();
  game.stacks = Array.from({ length: COLS }, () => []);
  game.cranes = [];
  game.spawnIn = 1000;
  game.player.feet = FLOOR;
  game.player.vy = 0;
  game.player.grounded = true;
  return game;
}

function addStack(game, col, height) {
  game.stacks[col] = Array.from({ length: height }, (_, index) => ({
    id: col * 100 + index + 1,
    kind: index % 2 ? "steel" : "wood",
  }));
}

function addFallingCrate(game, col, options = {}) {
  const x = options.x ?? colX(col);
  game.falling.push({
    id: 9999,
    kind: options.kind ?? "wood",
    col,
    x,
    x0: x + CELL / 2,
    dx: options.dx ?? 0,
    y: options.y ?? game.player.feet - 22 - CELL - 8,
    vy: options.vy ?? 140,
    age: options.age ?? 0.2,
    flight: options.flight ?? 1,
  });
}

function assertPlayerOutsideStacks(game) {
  const player = game.player;
  for (let col = 0; col < COLS; col++) {
    if (!game.stacks[col].length) continue;
    const horizontalOverlap = colX(col) < player.x + 7 - 0.08
      && colX(col) + CELL > player.x - 7 + 0.08;
    const stackTop = FLOOR - game.stacks[col].length * CELL;
    const verticalOverlap = player.feet > stackTop + 0.08 && player.feet - 22 < FLOOR - 0.08;
    assert.ok(!(horizontalOverlap && verticalOverlap), `worker is inside column ${col}`);
  }
}

function advance(game, seconds, input = IDLE) {
  const events = [];
  for (let i = 0; i < Math.ceil(seconds / STEP) && !game.ended; i++) {
    events.push(...updateGame(game, STEP, input));
    if (!game.ended) assertPlayerOutsideStacks(game);
  }
  return events;
}

for (const side of [-1, 1]) {
  for (const height of [0, 1, 2, 4, 5]) {
    test(`crate hits the worker at the ${side < 0 ? "left" : "right"} edge of stacks ${height} high`, () => {
      const game = emptyGame();
      addStack(game, 5, height);
      addStack(game, 6, height);
      game.player.x = colX(6) + side * 6;
      game.player.feet = FLOOR - height * CELL;
      addFallingCrate(game, side > 0 ? 5 : 6);

      const events = advance(game, 1);
      assert.equal(game.ended, "hit");
      assert.equal(game.lives, 0);
      assert.ok(events.includes("hit") && events.includes("over"));
    });
  }
}

test("landing in a grid cell cannot cover the worker at an adjacent edge", () => {
  for (const side of [-1, 1]) {
    const game = emptyGame();
    addStack(game, 5, 1);
    addStack(game, 6, 1);
    game.player.x = colX(6) + side * 6;
    game.player.feet = FLOOR - CELL;
    const col = side > 0 ? 5 : 6;
    addFallingCrate(game, col, {
      x: colX(col) - side * 10,
      y: crateY(1) - 0.05,
      vy: 100,
    });

    const events = advance(game, 0.1);
    assert.equal(game.ended, "hit");
    assert.ok(events.includes("hit"));
  }
});

test("a fast crate cannot pass through the worker between physics steps", () => {
  const game = emptyGame();
  game.player.x = colCenter(6);
  addFallingCrate(game, 6, { vy: 1200 });

  const events = updateGame(game, 0.12, IDLE);
  assert.equal(game.ended, "hit");
  assert.ok(events.includes("hit"));
});

test("moving into the edge of a falling crate counts as a hit", () => {
  const game = emptyGame();
  addStack(game, 5, 1);
  addStack(game, 6, 1);
  game.player.x = colX(6) + 7.5;
  game.player.feet = FLOOR - CELL;
  addFallingCrate(game, 5, { y: game.player.feet - 22 - CELL + 1 });

  const events = updateGame(game, STEP, { direction: -1, jump: false });
  assert.equal(game.ended, "hit");
  assert.ok(events.includes("hit"));
});

test("jumping into a crate at the edge of a stack counts as a hit", () => {
  const game = emptyGame();
  addStack(game, 5, 1);
  addStack(game, 6, 1);
  game.player.x = colX(6) + 6;
  game.player.feet = FLOOR - CELL;
  addFallingCrate(game, 5, { y: game.player.feet - 22 - CELL - 3 });

  const events = advance(game, 0.5, { direction: 0, jump: true });
  assert.equal(game.ended, "hit");
  assert.ok(events.includes("hit"));
});

test("a crate that only touches the edge of the worker is a safe miss", () => {
  for (const side of [-1, 1]) {
    const game = emptyGame();
    addStack(game, 5, 1);
    addStack(game, 6, 1);
    game.player.x = colX(6) + side * 7;
    game.player.feet = FLOOR - CELL;
    const col = side > 0 ? 5 : 6;
    addFallingCrate(game, col);

    const events = advance(game, 0.8);
    assert.equal(game.ended, null);
    assert.ok(events.includes("land"));
    assert.equal(game.stacks[col].length, 2);
    assertPlayerOutsideStacks(game);
  }
});

test("the protected demo worker is placed above a crate instead of inside it", () => {
  const game = emptyGame();
  addStack(game, 5, 1);
  addStack(game, 6, 1);
  game.player.x = colX(6) + 6;
  game.player.feet = FLOOR - CELL;
  game.player.invulnerable = 2;
  addFallingCrate(game, 5);

  const events = advance(game, 0.8);
  assert.equal(game.ended, null);
  assert.ok(events.includes("land"));
  assert.equal(game.player.feet, FLOOR - 2 * CELL);
  assertPlayerOutsideStacks(game);
});

test("the worker can land on top of a falling crate without being crushed", () => {
  const game = emptyGame();
  game.player.x = colCenter(6);
  game.player.feet = FLOOR - 60;
  game.player.vy = 180;
  game.player.grounded = false;
  addFallingCrate(game, 6, { y: game.player.feet + 3, vy: 40 });

  const events = advance(game, 1.2);
  assert.equal(game.ended, null);
  assert.ok(events.includes("land"));
  assert.equal(game.player.feet, FLOOR - CELL);
  assert.equal(game.player.grounded, true);
  assertPlayerOutsideStacks(game);
});

test("the worker stays outside stacks during randomized gameplay and demo movement", () => {
  for (const protectedWorker of [false, true]) {
    for (let seed = 1; seed <= 5; seed++) {
      let state = seed;
      const random = () => {
        state = (Math.imul(1664525, state) + 1013904223) | 0;
        return (state >>> 0) / 2 ** 32;
      };
      let game = createGame();
      let direction = 0;
      for (let frame = 0; frame < 120 * 30; frame++) {
        if (game.ended) game = createGame();
        if (frame % 37 === 0) direction = Math.floor(random() * 3) - 1;
        if (protectedWorker) game.player.invulnerable = 1;
        updateGame(game, STEP, { direction, jump: frame % 43 === 0 && random() > 0.4 }, random);
        if (!game.ended) assertPlayerOutsideStacks(game);
      }
    }
  }
});