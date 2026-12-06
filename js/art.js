// Pixel-art canvas renderer for the warehouse, cranes, crates, workers, rain and lightning.
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});

  function px(ctx, color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function line(ctx, color, x0, y0, x1, y1) {
    const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (let i = 0; i <= steps; i++) {
      px(ctx, color, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, 1, 1);
    }
  }

  const wrap = (value, by) => ((value % by) + by) % by;

  const cratePalettes = [
    { base: "#a85a2b", light: "#e3a654", edge: "#c7823c", dark: "#713d25", gleam: "#f2c476" },
    { base: "#975024", light: "#cc8c43", edge: "#b87535", dark: "#65351e", gleam: "#eeb867" },
    { base: "#ad632e", light: "#e7ae59", edge: "#d09149", dark: "#764222", gleam: "#f4ce86" },
  ];

  function paintWood(ctx, variant) {
    const { base, light, edge, dark, gleam } = cratePalettes[variant];
    px(ctx, "#2b201c", 1, 1, 26, 27);
    px(ctx, dark, 2, 2, 24, 24);
    px(ctx, base, 3, 4, 22, 20);
    for (let i = 0; i < 4; i++) {
      const y = 6 + i * 5;
      px(ctx, dark, 5, y + 2, 18, 1);
      px(ctx, edge, 5 + ((i * 7 + variant) % 11), y, 5 + (i % 3), 1);
    }
    for (let i = 0; i <= 15; i++) {
      px(ctx, dark, 5 + i, 6 + i, 3, 2);
      px(ctx, edge, 6 + i, 20 - i, 3, 2);
      px(ctx, light, 5 + i, 20 - i, 2, 1);
    }
    px(ctx, light, 2, 2, 24, 3);
    px(ctx, gleam, 3, 2, 22, 1);
    px(ctx, edge, 2, 5, 3, 19);
    px(ctx, light, 2, 6, 1, 17);
    px(ctx, dark, 24, 5, 2, 19);
    px(ctx, edge, 2, 23, 24, 3);
    px(ctx, light, 4, 23, 19, 1);
    px(ctx, "#412c21", 3, 3, 1, 1);
    px(ctx, "#412c21", 24, 3, 1, 1);
    px(ctx, "#573720", 3, 24, 1, 1);
    px(ctx, "#573720", 24, 24, 1, 1);
  }

  function paintSteel(ctx) {
    px(ctx, "#09151d", 1, 1, 26, 27);
    px(ctx, "#253c48", 2, 2, 24, 24);
    px(ctx, "#71939b", 3, 2, 22, 2);
    px(ctx, "#8ba8aa", 4, 2, 16, 1);
    px(ctx, "#527580", 2, 4, 3, 20);
    px(ctx, "#395560", 5, 5, 18, 18);
    px(ctx, "#2b414f", 6, 6, 16, 16);
    for (let i = 0; i < 5; i++) {
      px(ctx, "#35515b", 6, 7 + i * 3, 16, 1);
    }
    px(ctx, "#4b6874", 3, 24, 22, 2);
    px(ctx, "#172e39", 24, 4, 2, 20);
    for (const x of [3, 23]) {
      for (const y of [3, 23]) {
        px(ctx, "#182d36", x, y, 2, 2);
        px(ctx, "#9ab3b3", x, y, 1, 1);
      }
    }
    px(ctx, "#233844", 8, 8, 12, 13);
    px(ctx, "#8ca9a9", 11, 10, 6, 2);
    px(ctx, "#8ca9a9", 10, 12, 2, 3);
    px(ctx, "#8ca9a9", 16, 12, 2, 3);
    px(ctx, "#617e87", 10, 14, 8, 6);
    px(ctx, "#a4b7b2", 11, 14, 6, 1);
    px(ctx, "#283b49", 13, 16, 2, 3);
  }

  function paintTrolley(ctx) {
    px(ctx, "#0a1820", -19, -4, 38, 6);
    for (const offset of [-16, -6, 6, 16]) {
      px(ctx, "#587077", offset - 2, -5, 5, 4);
      px(ctx, "#a3b5aa", offset - 1, -5, 2, 1);
    }
    px(ctx, "#22383f", -17, -1, 3, 10);
    px(ctx, "#22383f", 14, -1, 3, 10);
    px(ctx, "#07131a", -21, 8, 42, 16);
    px(ctx, "#f0c069", -20, 9, 40, 2);
    for (let i = 0; i < 40; i++) {
      for (let j = 0; j < 6; j++) {
        px(ctx, Math.floor((i + j) / 5) % 2 ? "#3a2f27" : "#dea74e", -20 + i, 11 + j, 1, 1);
      }
    }
    px(ctx, "#9a743f", -20, 17, 40, 1);
    px(ctx, "#2a4149", -20, 18, 40, 5);
    px(ctx, "#527077", -20, 18, 40, 1);
    px(ctx, "#14262d", -20, 23, 40, 1);
    px(ctx, "#0a1820", -7, 23, 14, 6);
    px(ctx, "#48605f", -6, 24, 12, 4);
    px(ctx, "#8b9c8f", -5, 24, 10, 1);
    px(ctx, "#2c4046", -2, 25, 4, 3);
  }

  function makeTile(paint, width = SA.CELL, height = SA.CELL) {
    const tile = document.createElement("canvas");
    tile.width = width;
    tile.height = height;
    const ctx = tile.getContext("2d");
    if (ctx) paint(ctx);
    return tile;
  }

  function paintWall(ctx) {
    for (let y = 20; y < SA.FLOOR; y += 9) {
      for (let x = -((y / 9) % 2) * 10; x < SA.WIDTH; x += 20) {
        px(ctx, (y / 9) % 3 === 0 ? "#0d202a" : "#0c1c25", x + 1, y + 1, 19, 8);
      }
    }
    for (const corner of [52, 171, 290]) {
      px(ctx, "#142e36", corner, 86, 78, 96);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          px(ctx, (i + j) % 3 === 0 ? "#196665" : "#165353", corner + 3 + i * 19, 89 + j * 23, 17, 21);
        }
      }
    }
  }

  function paintRoof(ctx) {
    for (let x = 0; x < SA.WIDTH; x += 42) {
      for (let i = 0; i < 20; i++) {
        px(ctx, "#1c3840", x + i, 4 + i, 2, 1);
        px(ctx, "#12262e", x + 40 - i, 4 + i, 2, 1);
      }
    }
    px(ctx, "#0b1a22", 0, 0, SA.WIDTH, 4);
    px(ctx, "#2c454c", 0, 3, SA.WIDTH, 1);
    for (let x = 20; x < SA.WIDTH; x += 42) px(ctx, "#2b444b", x, 4, 2, SA.RAIL_Y - 4);

    px(ctx, "#09151c", 0, SA.RAIL_Y - 2, SA.WIDTH, 11);
    px(ctx, "#3d5a61", 0, SA.RAIL_Y, SA.WIDTH, 2);
    px(ctx, "#1b3038", 0, SA.RAIL_Y + 2, SA.WIDTH, 2);
    px(ctx, "#4f7377", 0, SA.RAIL_Y + 4, SA.WIDTH, 1);
    px(ctx, "#12242c", 0, SA.RAIL_Y + 5, SA.WIDTH, 2);
    for (let x = 9; x < SA.WIDTH; x += 24) {
      px(ctx, "#0c1a21", x, SA.RAIL_Y + 1, 7, 3);
      px(ctx, "#6f8d8a", x + 1, SA.RAIL_Y, 1, 1);
    }
  }

  function paintFloor(ctx) {
    px(ctx, "#162b32", 0, SA.FLOOR - 1, SA.WIDTH, 1);
    px(ctx, "#72918e", 0, SA.FLOOR, SA.WIDTH, 1);
    px(ctx, "#334f51", 0, SA.FLOOR + 1, SA.WIDTH, 3);
    px(ctx, "#13242a", 0, SA.FLOOR + 4, SA.WIDTH, 2);
    px(ctx, "#322a25", 0, SA.FLOOR + 6, SA.WIDTH, 7);
    for (let x = -7; x < SA.WIDTH; x += 14) {
      for (let y = 0; y < 7; y++) {
        px(ctx, y < 2 ? "#ad8047" : y < 5 ? "#99703d" : "#7d5834", x + 6 - y, SA.FLOOR + 6 + y, 7, 1);
      }
    }
    px(ctx, "#1b2529", 0, SA.FLOOR + 13, SA.WIDTH, 4);
    px(ctx, "#0d1b22", 0, SA.FLOOR + 15, SA.WIDTH, SA.HEIGHT - SA.FLOOR - 15);
    for (let x = 13; x < SA.WIDTH; x += 26) {
      px(ctx, "#8aa39c", x, SA.FLOOR + 1, 2, 1);
      px(ctx, "#495052", x - 1, SA.FLOOR + 14, 2, 1);
    }
  }

  function paintBackdrop(ctx, image) {
    px(ctx, "#0a1821", 0, 0, SA.WIDTH, SA.HEIGHT);
    if (image && image.naturalWidth > 0) {
      const scale = Math.max(SA.WIDTH / image.naturalWidth, (SA.FLOOR + 1) / image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(image, (SA.WIDTH - w) / 2, 0, w, h);
      ctx.imageSmoothingEnabled = false;
    } else {
      paintWall(ctx);
    }
    paintRoof(ctx);
    paintFloor(ctx);
  }

  function squash(ctx, game) {
    const p = game.player;
    const col = SA.columnAt(p.x);
    const stack = game.stacks[col];
    const row = Math.max(0, stack.length - 1);
    const under = SA.crateY(row) + SA.CELL;
    const left = p.x < SA.colX(col) + SA.CELL / 2;
    const beside = game.stacks[col + (left ? -1 : 1)];
    if (!beside || beside.length > row) return;
    const x0 = left ? SA.colX(col) - 6 : SA.colX(col) + SA.CELL;
    SA.paintRemains(ctx, SA.skinOf(game.skin), x0, under, left);
  }

  function worker(ctx, game, time, animate, demo) {
    const p = game.player;
    if (game.ended === "hit") {
      squash(ctx, game);
      return;
    }
    if (!demo && p.invulnerable > 0 && Math.floor(p.invulnerable * 14) % 2) return;

    const step = p.grounded ? Math.round(Math.sin(p.walk) * 2) : 2;
    const bob = p.grounded && (step || (animate && time % 4.7 < 0.2)) ? 1 : 0;
    const blink = animate && time % 4.7 > 4.5;
    if (p.feet > SA.FLOOR - 1) {
      px(ctx, "#060e15", p.x - 12, SA.FLOOR - 1, 24, 1);
      px(ctx, "#0b1519", p.x - 16, SA.FLOOR - 2, 32, 1);
    }

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.feet));
    ctx.scale(p.facing, 1);
    SA.paintWorker(ctx, SA.skinOf(game.skin), step, bob, blink, time);
    ctx.restore();
  }

  function paintZone(ctx, game, col, urgency, time) {
    const x = SA.colCenter(col);
    const top = SA.crateY(game.stacks[col].length);
    const from = SA.CARRY_Y + SA.CELL + 8;
    if (top > from + 4) {
      ctx.globalAlpha = 0.06 + urgency * 0.06 + Math.sin(time * (4 + urgency * 10)) * 0.02;
      px(ctx, "#ffb45e", SA.colX(col) + 2, from, SA.CELL - 4, top - from);
      ctx.globalAlpha = 0.3 + urgency * 0.35;
      for (let y = from + 4; y < top - 3; y += 7) {
        px(ctx, "#f1a359", SA.colX(col), y, 1, 3);
        px(ctx, "#f1a359", SA.colX(col) + SA.CELL - 1, y, 1, 3);
      }
      ctx.globalAlpha = 1;
    }
    if (urgency > 0.5 ? time % 0.2 < 0.13 : time % 0.6 < 0.42) {
      const y = top - 10 + Math.round(Math.sin(time * 7) * 1.5);
      for (let i = 0; i < 4; i++) px(ctx, "#ffd48a", x - 4 + i, y + i, 9 - i * 2, 1);
      px(ctx, "#f6b564", x - 9, top - 1, 18, 1);
    }
  }

  function paintCrane(ctx, crane, time, tile, trolley) {
    const x = Math.round(crane.x);
    if (x < -26 || x > SA.WIDTH + 26) return;
    const wind = crane.phase === "windup" ? Math.min(1, crane.timer / crane.windup) : 0;
    let swing = 0;
    if (crane.phase === "enter") swing = Math.sin(time * 5 + crane.id) * 1.5;
    else if (crane.phase === "windup") swing = crane.dir * (11 * wind * wind - 14 * Math.sin(Math.PI * wind));
    const body = x + Math.round(swing * 0.2);
    const drum = SA.RAIL_Y + 30;

    ctx.drawImage(trolley, body - 22, SA.RAIL_Y - 6);
    const lit = crane.phase === "enter" || (crane.phase === "windup" && time % 0.24 < 0.13);
    px(ctx, "#0a151b", body + 11, SA.RAIL_Y + 18, 7, 4);
    px(ctx, lit ? "#ffe08a" : "#6a5236", body + 12, SA.RAIL_Y + 19, 5, 2);
    if (lit) px(ctx, "#fff6cf", body + 13, SA.RAIL_Y + 19, 2, 1);

    if (crane.phase === "leave") {
      const sway = Math.sin(time * 17 + crane.id) * 3;
      const end = drum + 8;
      line(ctx, "#8f8a70", body, drum, body + sway, end);
      px(ctx, "#b89a66", Math.round(body + sway) - 2, end, 4, 3);
      return;
    }
    const hook = Math.round(body + swing);
    line(ctx, "#8f8a70", body, drum, hook, SA.CARRY_Y - 4);
    px(ctx, "#9a794e", hook - 3, SA.CARRY_Y - 4, 6, 4);
    px(ctx, "#c4a472", hook - 2, SA.CARRY_Y - 4, 4, 1);
    ctx.drawImage(tile, hook - SA.CELL / 2, SA.CARRY_Y);
  }

  function paintFlying(ctx, crate, tile) {
    const turns = crate.flight > 0.85 ? 2 : 1;
    const spin = Math.cos(Math.PI * turns * Math.min(1, crate.age / crate.flight));
    const squeeze = (spin < 0 ? -1 : 1) * Math.max(0.18, Math.abs(spin));
    ctx.save();
    ctx.translate(Math.round(crate.x + SA.CELL / 2), Math.round(crate.y + SA.CELL / 2));
    ctx.scale(squeeze, 1);
    ctx.drawImage(tile, -SA.CELL / 2, -SA.CELL / 2);
    ctx.restore();
  }

  function paintGlass(ctx, view, clock) {
    if (view.rain <= 0.01 && (!view.bolts || view.flash <= 0.1)) return;
    for (const pane of SA.WINDOWS) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(pane.x, pane.y, pane.w, pane.h);
      ctx.clip();
      if (view.rain > 0.01) {
        ctx.globalAlpha = view.rain * (0.34 + 0.5 * Math.min(1, view.flash));
        for (let i = 0; i < 30; i++) {
          const speed = 150 + (i % 6) * 26;
          const x = pane.x + wrap(i * 29.3 + ((i * i) % 13) - clock * speed * 0.36, pane.w + 6) - 3;
          const y = pane.y + wrap(i * 61.7 + clock * speed, pane.h + 14) - 7;
          px(ctx, i % 3 ? "#a9cbea" : "#e2f2ff", x, y, 1, 3);
          px(ctx, "#a9cbea", x - 1, y + 3, 1, 2);
          px(ctx, "#a9cbea", x - 2, y + 5, 1, 1);
        }
      }
      if (view.bolts && view.flash > 0.1) {
        ctx.globalAlpha = Math.min(1, view.flash * 1.5);
        for (const pts of view.bolts) {
          for (let i = 0; i + 3 < pts.length; i += 2) {
            line(ctx, "#8fc4ff", pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
            line(ctx, "#8fc4ff", pts[i] + 2, pts[i + 1], pts[i + 2] + 2, pts[i + 3]);
            line(ctx, "#8fc4ff", pts[i] - 2, pts[i + 1], pts[i + 2] - 2, pts[i + 3]);
          }
        }
        ctx.globalAlpha = Math.min(1, view.flash * 1.8);
        for (const pts of view.bolts) {
          for (let i = 0; i + 3 < pts.length; i += 2) {
            line(ctx, "#ffffff", pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
            line(ctx, "#eaf6ff", pts[i] + 1, pts[i + 1], pts[i + 2] + 1, pts[i + 3]);
          }
        }
      }
      ctx.restore();
    }
  }

  SA.makePainter = function makePainter(canvas, imageUrl) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return () => undefined;
    ctx.imageSmoothingEnabled = false;

    const backdrop = document.createElement("canvas");
    backdrop.width = SA.WIDTH;
    backdrop.height = SA.HEIGHT;
    const backCtx = backdrop.getContext("2d");
    if (backCtx) {
      paintBackdrop(backCtx);
      const image = new Image();
      image.onload = () => paintBackdrop(backCtx, image);
      image.src = imageUrl;
    }

    const woodTiles = cratePalettes.map((_, variant) => makeTile((tileCtx) => paintWood(tileCtx, variant)));
    const steelTile = makeTile(paintSteel);
    const trolleyTile = makeTile(paintTrolley, 44, 35);
    const tileFor = (kind, id) => (kind === "steel" ? steelTile : woodTiles[id % woodTiles.length]);

    return (game, time, view) => {
      ctx.drawImage(backdrop, 0, 0);
      const clock = view.animate ? time : 0;

      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 22; i++) {
        const x = ((i * 61 + clock * (1.9 + (i % 4) / 2)) % (SA.WIDTH - 16)) + 8;
        const y = 52 + ((i * 29 + Math.sin(clock * 0.84 + i) * 5 + 400) % 228);
        if ((Math.sin(clock * 1.7 + i * 2) + 1) / 2 > 0.28) {
          px(ctx, i % 4 ? "#428480" : "#c8bc81", x, y, 1, 1);
        }
      }
      ctx.globalAlpha = 1;

      for (const crane of game.cranes) {
        if (crane.phase !== "leave") paintZone(ctx, game, crane.target, crane.phase === "windup" ? 1 : 0, clock);
      }
      for (const crate of game.falling) paintZone(ctx, game, crate.col, 1, clock);

      for (let col = 0; col < game.stacks.length; col++) {
        game.stacks[col].forEach((crate, row) => {
          const m = crate.motion;
          const mix = m ? Math.pow(m.left / m.total, 1.65) : 0;
          const x = SA.colX(col);
          const y = SA.crateY(row);
          ctx.drawImage(
            tileFor(crate.kind, crate.id),
            Math.round(m ? x + (m.x - x) * mix : x),
            Math.round(m ? y + (m.y - y) * mix : y)
          );
        });
      }

      for (const crane of game.cranes) paintCrane(ctx, crane, clock, tileFor(crane.kind, crane.id), trolleyTile);
      worker(ctx, game, clock, view.animate, view.demo);
      for (const crate of game.falling) paintFlying(ctx, crate, tileFor(crate.kind, crate.id));

      if (game.rowFlash > 0) {
        ctx.globalAlpha = game.rowFlash * 1.5;
        px(ctx, "#a8f7d4", 14, SA.FLOOR - 3, SA.WIDTH - 28, 2);
        ctx.globalAlpha = 1;
      }
      for (const part of game.particles) {
        ctx.globalAlpha = Math.min(1, part.life * 3);
        px(
          ctx,
          part.color === "red" ? "#f39367" : part.color === "gold" ? "#e4b36d" : "#8ae4cb",
          part.x,
          part.y,
          part.life > 0.37 ? 2 : 1,
          1
        );
      }
      ctx.globalAlpha = 1;

      const flash = Math.min(1, view.flash);
      if (view.dark > 0.01 || flash > 0.01) {
        const night = view.dark * (1 - flash * 0.92);
        if (night > 0.01) {
          ctx.globalAlpha = Math.min(1, night);
          px(ctx, "#04080f", 0, 0, SA.WIDTH, SA.HEIGHT);
        }
        if (flash > 0.01) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = flash * 0.13;
          px(ctx, "#8fb4ea", 0, 0, SA.WIDTH, SA.HEIGHT);
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = flash * 0.19;
          px(ctx, "#e8f1ff", 0, 0, SA.WIDTH, SA.HEIGHT);
        }
        ctx.globalAlpha = 1;
      }
      paintGlass(ctx, view, clock);

      if (view.fade > 0) {
        ctx.globalAlpha = Math.min(1, view.fade);
        px(ctx, "#06101a", 0, 0, SA.WIDTH, SA.HEIGHT);
        ctx.globalAlpha = 1;
      }
    };
  };
})();
