// Stack Attack Legend — pure vanilla browser controller (no frameworks, no bundler required).
(() => {
  "use strict";
  const SA = (window.StackAttack = window.StackAttack || {});
  const {
    WIDTH,
    HEIGHT,
    MAX_LIVES,
    SKINS,
    TRACKS,
    text,
    iconMarkup,
    studioMarkMarkup,
    createGame,
    craneProgress,
    formatCount,
    formatScore,
    nextCraneIn,
    paceOf,
    settleEffects,
    updateGame,
    aimFor,
    createIntro,
    flashLevel,
    skipIntro,
    stepIntro,
    paintWorker,
    pickOther,
    skinOf,
    makePainter,
    ArcadeSound,
  } = SA;

  const BEST_KEY = "stack-attack-legend.record.v1";
  const AUDIO_KEY = "stack-attack-legend.sound.v1";
  const DEPOT_URL = "./images/depot-tall.webp";

  const LEFT_KEYS = ["ArrowLeft", "KeyA"];
  const RIGHT_KEYS = ["ArrowRight", "KeyD"];
  const JUMP_KEYS = ["ArrowUp", "KeyW", "Space"];
  const PLAY_KEYS = [...LEFT_KEYS, ...RIGHT_KEYS, ...JUMP_KEYS];
  const START_KEYS = ["Enter", "NumpadEnter", "Space"];
  const PAUSE_MENU = ["resume", "restart", "track", "menu", "sound"];
  const OVER_MENU = ["retry", "menu"];

  const STILL_VIEW = { demo: false, animate: true, fade: 0, dark: 0, flash: 0, bolts: null, rain: 0 };
  const FROZEN_VIEW = { demo: false, animate: false, fade: 0, dark: 0, flash: 0, bolts: null, rain: 0 };

  const menuFor = (mode) => (mode === "over" ? OVER_MENU : PAUSE_MENU);
  const anySkin = () => Math.floor(Math.random() * SKINS.length);
  const trackLabel = (index) => `${TRACKS[index].name} · ${TRACKS[index].style}`;

  function storageRead(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function storageWrite(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Works fine without persistent storage. */ }
  }

  function readBest() {
    const n = Number(storageRead(BEST_KEY));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }

  function snapshot(game) {
    return {
      score: game.score,
      cranes: game.quota,
      lines: game.lines,
      thrown: game.thrown,
      seconds: Math.floor(game.elapsed),
      next: nextCraneIn(game.elapsed),
      progress: Math.round(craneProgress(game.elapsed) * 50) / 50,
      notice: game.notice
        ? game.notice.type === "crane"
          ? `${text.craneNotice} №${game.notice.value}`
          : `${text.clearNotice} +${game.notice.value}`
        : "",
      ended: game.ended,
    };
  }

  function clock(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function sameHud(a, b) {
    return (
      a.score === b.score &&
      a.cranes === b.cranes &&
      a.lines === b.lines &&
      a.thrown === b.thrown &&
      a.seconds === b.seconds &&
      a.next === b.next &&
      a.progress === b.progress &&
      a.notice === b.notice &&
      a.ended === b.ended
    );
  }

  function init() {
    const pageEl = document.getElementById("arcade-page");
    const padStatusEl = document.getElementById("pad-status");
    const soundBtnEl = document.getElementById("sound-button");
    const soundIconEl = document.getElementById("sound-icon");
    const soundLabelEl = document.getElementById("sound-label");
    const hudEl = document.getElementById("hud");
    const stageEl = document.getElementById("stage");
    const canvasEl = document.getElementById("game-canvas");
    const titleCardEl = document.getElementById("title-card");
    const noticeEl = document.getElementById("game-notice");
    const toastEl = document.getElementById("toast");
    const overlayEl = document.getElementById("overlay");
    const touchControlsEl = document.getElementById("touch-controls");
    const hintBarEl = document.getElementById("hint-bar");
    const supportBtnEl = document.getElementById("support-button");
    const supportDialogEl = document.getElementById("support-dialog");
    const supportCloseEl = document.getElementById("support-close");
    const splashEl = document.getElementById("logo-splash");
    const splashHintEl = document.getElementById("splash-hint");
    const yearEl = document.getElementById("footer-year");

    if (!pageEl || !canvasEl || !stageEl) return;
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Populate icons that aren't inlined directly.
    document.querySelectorAll("[data-icon]").forEach((node) => {
      const name = node.getAttribute("data-icon");
      const cls = node.getAttribute("data-icon-class") || "";
      if (name === "studio-mark") node.innerHTML = studioMarkMarkup();
      else if (name) node.innerHTML = iconMarkup(name, cls);
    });

    canvasEl.width = WIDTH;
    canvasEl.height = HEIGHT;

    let soundOn = storageRead(AUDIO_KEY) !== "off";
    let best = readBest();
    const audio = new ArcadeSound(soundOn);

    let mode = "intro";
    let phase = "logo";
    let menuIndex = 0;
    let connected = false;
    let track = 0;
    let trackRef = -1;
    let skin = 0;
    let lastSkin = -1;
    let nextSkin = 0;
    let queuedNextSkin = null;
    let audioReady = false;
    let supportOpen = false;
    let toastTimer = 0;
    let splashRemoved = false;

    let playGame = null;
    let demoGame = createGame(anySkin());
    let introState = createIntro(demoGame);
    let hud = snapshot(demoGame);

    const keys = new Set();
    const touch = { left: false, right: false };
    let jumpQueued = false;

    // Cached layout keys & references so text updates never destroy buttons mid-click.
    let hudLayout = "";
    let hudScoreEl = null;
    let hudCranesEl = null;
    let hudLinesEl = null;
    let hudRecordEl = null;

    let hintLayout = "";
    let nowPlayingEl = null;
    let paceEl = null;
    let paceTextEl = null;
    let paceBarEl = null;

    let shownNotice = "";
    let menuButtons = [];

    function syncRootClasses() {
      pageEl.className = `arcade-page is-${mode} phase-${phase}`;
    }

    function syncPadStatus() {
      if (!padStatusEl) return;
      const label = connected ? text.padConnected : text.padWaiting;
      padStatusEl.className = connected ? "pad-status pad-active" : "pad-status";
      padStatusEl.setAttribute("aria-label", label);
      padStatusEl.title = label;
    }

    function syncSoundUI() {
      if (soundBtnEl) {
        soundBtnEl.setAttribute("aria-label", text.sound);
        soundBtnEl.setAttribute("aria-pressed", String(soundOn));
        soundBtnEl.title = soundOn ? text.mute : text.unmute;
      }
      if (soundIconEl) soundIconEl.innerHTML = iconMarkup(soundOn ? "volume" : "mute");
      if (soundLabelEl) soundLabelEl.textContent = soundOn ? text.soundOn : text.soundOff;
      if (splashHintEl && !splashRemoved) {
        splashHintEl.textContent = soundOn ? text.splashHint : text.splashMuted;
      }
      if (mode === "paused") {
        const soundItem = menuButtons.find((btn) => btn.dataset.menuId === "sound");
        if (soundItem) {
          const span = soundItem.querySelector(".menu-label");
          if (span) span.textContent = soundOn ? text.soundOn : text.soundOff;
        }
      }
    }

    function syncHud() {
      if (!hudEl) return;
      const cinematic = mode === "intro" && (phase === "logo" || phase === "dark" || phase === "storm");
      const layout = cinematic ? "cinema" : mode === "intro" ? "demo" : mode === "playing" ? "playing" : "stopped";

      if (layout !== hudLayout) {
        hudLayout = layout;
        hudScoreEl = null;
        hudCranesEl = null;
        hudLinesEl = null;
        hudRecordEl = null;

        if (layout === "cinema") {
          hudEl.innerHTML = `<span class="hud-stat">${text.warehouse}</span><span class="hud-ghost">${text.nightShift}</span>`;
          return;
        }

        const demoTag = layout === "demo" ? `<span class="hud-demo"><i aria-hidden="true"></i>${text.demo}</span>` : "";
        let tailHtml = "";
        if (layout === "demo") {
          tailHtml = `<span class="hud-stat hud-record">${text.record}<b data-hud="record"></b></span>`;
        } else {
          const hearts = Array.from({ length: MAX_LIVES }, () => iconMarkup("heart", "filled-life")).join("");
          const pauseBtn =
            layout === "playing"
              ? `<button type="button" class="hud-pause" aria-label="${text.pause}" title="${text.pause}">${iconMarkup("pause")}</button>`
              : "";
          tailHtml = `<span class="hud-hearts" role="img" aria-label="${text.oneLife}">${hearts}</span>${pauseBtn}`;
        }

        hudEl.innerHTML =
          demoTag +
          `<span class="hud-stat">${text.score}<b data-hud="score"></b></span>` +
          `<span class="hud-stat">${text.cranes}<b data-hud="cranes"></b></span>` +
          `<span class="hud-stat hud-lines">${text.lines}<b data-hud="lines"></b></span>` +
          `<span class="hud-tail">${tailHtml}</span>`;

        hudScoreEl = hudEl.querySelector('[data-hud="score"]');
        hudCranesEl = hudEl.querySelector('[data-hud="cranes"]');
        hudLinesEl = hudEl.querySelector('[data-hud="lines"]');
        hudRecordEl = hudEl.querySelector('[data-hud="record"]');

        const pauseBtnEl = hudEl.querySelector(".hud-pause");
        if (pauseBtnEl) pauseBtnEl.addEventListener("click", () => pause());
      }

      if (hudScoreEl) hudScoreEl.textContent = formatScore(hud.score);
      if (hudCranesEl) hudCranesEl.textContent = formatCount(hud.cranes);
      if (hudLinesEl) hudLinesEl.textContent = formatCount(hud.lines);
      if (hudRecordEl) hudRecordEl.textContent = formatScore(best);
    }

    function syncTitleCard() {
      if (!titleCardEl) return;
      const shouldShow = mode === "intro" && phase === "attract";
      const wasHidden = titleCardEl.hidden;
      titleCardEl.hidden = !shouldShow;
      if (shouldShow && wasHidden) {
        titleCardEl.style.animation = "none";
        void titleCardEl.offsetWidth;
        titleCardEl.style.animation = "";
      }
    }

    function syncNotice() {
      if (!noticeEl) return;
      const next = mode === "playing" ? hud.notice : "";
      if (!next) {
        noticeEl.hidden = true;
        shownNotice = "";
        return;
      }
      if (next !== shownNotice) {
        shownNotice = next;
        noticeEl.textContent = next;
        noticeEl.hidden = false;
        noticeEl.style.animation = "none";
        void noticeEl.offsetWidth;
        noticeEl.style.animation = "";
      }
    }

    function showToast(lines) {
      if (!toastEl) return;
      window.clearTimeout(toastTimer);
      toastEl.innerHTML = "";
      for (const line of lines) {
        const span = document.createElement("span");
        span.textContent = line;
        toastEl.appendChild(span);
      }
      toastEl.hidden = false;
      toastEl.style.animation = "none";
      void toastEl.offsetWidth;
      toastEl.style.animation = "";
      toastTimer = window.setTimeout(() => {
        toastEl.hidden = true;
      }, 3200);
    }

    function hideToast() {
      if (!toastEl) return;
      window.clearTimeout(toastTimer);
      toastEl.hidden = true;
    }

    function syncTouchControls() {
      if (!touchControlsEl) return;
      touchControlsEl.hidden = mode !== "playing";
    }

    function syncHintBar() {
      if (!hintBarEl) return;
      let layout = "stopped";
      if (mode === "intro") {
        if (phase === "attract") layout = "attract";
        else if (phase === "logo") layout = "logo";
        else layout = "cinema-skip";
      } else if (mode === "playing") {
        layout = "playing";
      }

      if (layout !== hintLayout) {
        hintLayout = layout;
        nowPlayingEl = null;
        paceEl = null;
        paceTextEl = null;
        paceBarEl = null;

        if (layout === "attract") {
          hintBarEl.innerHTML =
            `<span class="hint-tip">${text.tip}</span>` +
            '<span class="hint-spacer"></span>' +
            `<span class="hint-item mouse-only"><kbd class="key key-wide">Enter</kbd><kbd class="key key-wide">Space</kbd>${text.startHint}</span>` +
            `<span class="hint-item touch-only">${iconMarkup("phone")}${text.touchStart}</span>`;
          return;
        }
        if (layout === "logo") {
          hintBarEl.innerHTML = `<span class="hint-tip">${text.cinema}</span><span class="hint-spacer"></span>`;
          return;
        }
        if (layout === "cinema-skip") {
          hintBarEl.innerHTML =
            `<span class="hint-tip">${text.cinema}</span>` +
            '<span class="hint-spacer"></span>' +
            `<span class="hint-item mouse-only"><kbd class="key key-wide">Enter</kbd>${text.skipHint}</span>` +
            `<span class="hint-item touch-only">${iconMarkup("phone")}${text.touchSkip}</span>`;
          return;
        }

        const playExtras =
          layout === "playing"
            ? `<span class="hint-item mouse-only"><kbd class="key">M</kbd>${text.trackKey}</span>` +
              '<span class="hint-item now-playing" data-hint="now"></span>'
            : "";
        const paceHtml =
          layout === "playing"
            ? '<div class="pace mouse-only" role="img" data-hint="pace">' +
              '<span data-hint="pace-text"></span>' +
              '<span class="level-track" aria-hidden="true"><span data-hint="pace-bar"></span></span>' +
              "</div>"
            : "";

        hintBarEl.innerHTML =
          `<span class="hint-item mouse-only"><span class="keys"><kbd class="key">${iconMarkup("left")}</kbd><kbd class="key">${iconMarkup("right")}</kbd></span>${text.move}</span>` +
          `<span class="hint-item mouse-only"><kbd class="key key-wide">Space</kbd>${text.jump}</span>` +
          `<span class="hint-item mouse-only"><kbd class="key key-wide">Esc</kbd>${text.pause}</span>` +
          playExtras +
          `<span class="hint-item touch-only">${iconMarkup("phone")}${text.phone}</span>` +
          paceHtml;

        nowPlayingEl = hintBarEl.querySelector('[data-hint="now"]');
        paceEl = hintBarEl.querySelector('[data-hint="pace"]');
        paceTextEl = hintBarEl.querySelector('[data-hint="pace-text"]');
        paceBarEl = hintBarEl.querySelector('[data-hint="pace-bar"]');
      }

      if (nowPlayingEl) nowPlayingEl.textContent = `${skinOf(skin).name} · ♪ ${TRACKS[track].name}`;
      if (paceEl && paceTextEl && paceBarEl) {
        const label = hud.next > 0 ? `${text.nextCrane} ${hud.next} ${text.seconds}` : text.maxCranes;
        paceEl.setAttribute("aria-label", hud.next > 0 ? `${text.nextCrane} ${hud.next}` : text.maxCranes);
        paceTextEl.textContent = label;
        paceBarEl.style.width = `${hud.progress * 100}%`;
      }
    }

    function menuItemLabel(id) {
      if (id === "resume") return text.resume;
      if (id === "restart") return text.restart;
      if (id === "menu") return text.menu;
      if (id === "sound") return soundOn ? text.soundOn : text.soundOff;
      if (id === "track") return `${text.track}: ${TRACKS[track].name}`;
      return text.retry;
    }

    function syncMenuCursor() {
      const items = menuFor(mode);
      const active = Math.min(menuIndex, items.length - 1);
      menuButtons.forEach((btn, idx) => {
        if (idx === active) btn.setAttribute("data-active", "true");
        else btn.removeAttribute("data-active");
      });
    }

    function renderOverlay() {
      if (!overlayEl) return;
      if (mode !== "paused" && mode !== "over") {
        overlayEl.hidden = true;
        overlayEl.innerHTML = "";
        menuButtons = [];
        return;
      }

      overlayEl.hidden = false;
      overlayEl.setAttribute("aria-label", mode === "paused" ? text.paused : text.over);

      const items = menuFor(mode);
      const active = Math.min(menuIndex, items.length - 1);

      let overHtml = "";
      if (mode === "over") {
        const reason = hud.ended === "overflow" ? text.overflowReason : text.hitReason;
        const badge = hud.score > 0 && hud.score >= best ? `<div class="panel-record">${text.newRecord}</div>` : "";
        const upcoming = skinOf(nextSkin);
        overHtml =
          `<p class="panel-reason">${reason}</p>` +
          `<div class="panel-score">${formatScore(hud.score)}</div>` +
          badge +
          '<dl class="panel-stats">' +
          `<div><dt>${text.record}</dt><dd>${formatScore(best)}</dd></div>` +
          `<div><dt>${text.lines}</dt><dd>${formatCount(hud.lines)}</dd></div>` +
          `<div><dt>${text.crates}</dt><dd>${formatCount(hud.thrown)}</dd></div>` +
          `<div><dt>${text.time}</dt><dd>${clock(hud.seconds)}</dd></div>` +
          "</dl>" +
          '<div class="next-worker">' +
          '<canvas class="portrait" width="32" height="32" aria-hidden="true"></canvas>' +
          "<div>" +
          `<span>${text.nextWorker}</span>` +
          `<b>${upcoming.name}</b>` +
          `<i>${upcoming.role}</i>` +
          "</div>" +
          "</div>";
      }

      const panel = document.createElement("div");
      panel.className = "panel";
      panel.innerHTML =
        `<div class="panel-title">${mode === "paused" ? text.paused : text.over}</div>` +
        overHtml +
        '<div class="menu-list"></div>' +
        `<p class="panel-hint mouse-only">${mode === "paused" ? text.pauseKeys : text.overKeys}</p>`;

      if (mode === "over") {
        const portraitCanvas = panel.querySelector(".portrait");
        if (portraitCanvas) {
          const pctx = portraitCanvas.getContext("2d");
          if (pctx) {
            pctx.clearRect(0, 0, 32, 32);
            pctx.save();
            pctx.translate(16, 31);
            paintWorker(pctx, skinOf(nextSkin), 0, 0, false, 0);
            pctx.restore();
          }
        }
      }

      const list = panel.querySelector(".menu-list");
      menuButtons = items.map((id, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.menuId = id;
        btn.className = id === "resume" || id === "retry" ? "menu-item is-primary" : "menu-item";
        if (idx === active) btn.setAttribute("data-active", "true");
        btn.innerHTML = `<span class="menu-cursor" aria-hidden="true">${iconMarkup("play")}</span><span class="menu-label"></span>`;
        btn.querySelector(".menu-label").textContent = menuItemLabel(id);
        btn.addEventListener("pointerenter", () => {
          if (menuIndex !== idx) {
            menuIndex = idx;
            syncMenuCursor();
          }
        });
        btn.addEventListener("click", () => runMenu(id));
        list.appendChild(btn);
        return btn;
      });

      overlayEl.innerHTML = "";
      overlayEl.appendChild(panel);
      overlayEl.style.animation = "none";
      void overlayEl.offsetWidth;
      overlayEl.style.animation = "";
    }

    function clearInput() {
      keys.clear();
      touch.left = false;
      touch.right = false;
      jumpQueued = false;
    }

    function publish(game, record) {
      const next = snapshot(game);
      let recordChanged = false;
      if (record && game.score > best) {
        best = game.score;
        storageWrite(BEST_KEY, String(game.score));
        recordChanged = true;
      }
      if (!sameHud(hud, next) || recordChanged) {
        hud = next;
        syncHud();
        syncNotice();
        syncHintBar();
      }
    }

    function enterMode(next) {
      mode = next;
      menuIndex = 0;
      clearInput();
      syncRootClasses();
      syncHud();
      syncTitleCard();
      syncNotice();
      syncTouchControls();
      syncHintBar();
      renderOverlay();
      if (next !== "playing") hideToast();
    }

    function startIntroAudio(at) {
      if (at === "logo") {
        audio.play("logo");
        audio.setIntro(true, false);
      } else {
        audio.setIntro(true, true);
      }
      audio.setRain(at === "dark" || at === "storm" || at === "entry");
    }

    function unlockAudio() {
      if (audioReady) return;
      audioReady = true;
      audio.unlock();
      if (introState) introState.audioReady = true;
      if (mode === "intro") startIntroAudio(phase);
    }

    function openSupport() {
      supportOpen = true;
      if (supportBtnEl) supportBtnEl.setAttribute("aria-expanded", "true");
      audio.unlock();
      audio.play("select");
      audio.setPlaying(false);
      if (supportDialogEl && !supportDialogEl.open) {
        if (typeof supportDialogEl.showModal === "function") supportDialogEl.showModal();
        else supportDialogEl.setAttribute("open", "");
      }
    }

    function closeSupport() {
      if (!supportOpen && (!supportDialogEl || !supportDialogEl.open)) return;
      supportOpen = false;
      if (supportBtnEl) supportBtnEl.setAttribute("aria-expanded", "false");
      if (supportDialogEl && supportDialogEl.open) {
        if (typeof supportDialogEl.close === "function") supportDialogEl.close();
        else supportDialogEl.removeAttribute("open");
      }
      if (document.activeElement === supportBtnEl) supportBtnEl.blur();
      if (mode === "playing") audio.setPlaying(true);
    }

    function begin() {
      const worker = queuedNextSkin !== null ? queuedNextSkin : pickOther(lastSkin, SKINS.length);
      queuedNextSkin = null;
      lastSkin = worker;
      skin = worker;

      const song = pickOther(trackRef, TRACKS.length);
      trackRef = song;
      track = song;
      audio.setTrack(song);

      const crew = skinOf(worker);
      playGame = createGame(worker);
      audio.setIntro(false, false);
      audio.setRain(false);
      audio.play("start");
      audio.setPlaying(true);

      hud = snapshot(playGame);
      enterMode("playing");
      showToast([`${text.onShift}: ${crew.name}, ${crew.role}`, `♪ ${trackLabel(song)}`]);
    }

    function pause(silent = false) {
      if (mode !== "playing" || !playGame) return;
      publish(playGame, true);
      if (!silent) audio.play("pause");
      audio.setPlaying(false);
      enterMode("paused");
    }

    function resume() {
      if (mode !== "paused") return;
      audio.play("select");
      audio.setPlaying(true);
      enterMode("playing");
    }

    function toTitle() {
      demoGame = createGame(anySkin());
      introState = createIntro(demoGame);
      skipIntro(introState, demoGame);
      phase = introState.phase;
      audio.setPlaying(false);
      audio.setIntro(true, true);
      audio.setRain(false);
      hud = snapshot(demoGame);
      enterMode("intro");
    }

    function skip() {
      if (introState && demoGame) skipIntro(introState, demoGame);
    }

    function toggleSound() {
      soundOn = !soundOn;
      storageWrite(AUDIO_KEY, soundOn ? "on" : "off");
      audio.setEnabled(soundOn);
      if (soundOn) {
        if (!audioReady) {
          audioReady = true;
          if (introState) introState.audioReady = true;
          if (mode === "intro") startIntroAudio(phase);
        }
        audio.play("select");
      }
      syncSoundUI();
    }

    function nextTrack() {
      const song = (Math.max(0, trackRef) + 1) % TRACKS.length;
      trackRef = song;
      track = song;
      audio.setTrack(song);
      audio.play("select");
      if (mode === "playing") {
        showToast([`♪ ${trackLabel(song)}`]);
        syncHintBar();
      } else if (mode === "paused") {
        const trackItem = menuButtons.find((btn) => btn.dataset.menuId === "track");
        if (trackItem) {
          const span = trackItem.querySelector(".menu-label");
          if (span) span.textContent = `${text.track}: ${TRACKS[track].name}`;
        }
      }
    }

    function runMenu(id) {
      if (id === "resume") resume();
      else if (id === "restart" || id === "retry") begin();
      else if (id === "menu") toTitle();
      else if (id === "track") nextTrack();
      else toggleSound();
    }

    function moveMenu(delta) {
      const count = menuFor(mode).length;
      if (count < 2) return;
      menuIndex = (menuIndex + delta + count) % count;
      syncMenuCursor();
      audio.play("select");
    }

    function confirmMenu() {
      const items = menuFor(mode);
      runMenu(items[Math.min(menuIndex, items.length - 1)]);
    }

    function onPhase(next) {
      phase = next;
      syncRootClasses();
      syncHud();
      syncTitleCard();
      syncHintBar();
      audio.setRain(next === "dark" || next === "storm" || next === "entry");
      if (next === "dark" && splashEl && !splashRemoved) {
        splashEl.classList.add("is-leaving");
        window.setTimeout(() => {
          if (splashEl.parentNode) splashEl.parentNode.removeChild(splashEl);
          splashRemoved = true;
        }, 760);
      }
    }

    // Wire static controls.
    if (soundBtnEl) {
      soundBtnEl.addEventListener("click", (event) => {
        event.currentTarget.blur();
        toggleSound();
      });
    }

    if (supportBtnEl) {
      supportBtnEl.addEventListener("click", openSupport);
    }

    if (supportCloseEl) {
      supportCloseEl.addEventListener("click", closeSupport);
    }

    if (supportDialogEl) {
      supportDialogEl.addEventListener("close", () => {
        if (supportOpen) closeSupport();
      });
      supportDialogEl.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeSupport();
      });
      supportDialogEl.addEventListener("pointerdown", (event) => {
        if (event.target === supportDialogEl) closeSupport();
      });
    }

    stageEl.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      unlockAudio();
      if (mode !== "intro") return;
      if (phase === "attract") begin();
      else if (phase !== "logo") skip();
    });

    // Touch controls.
    if (touchControlsEl) {
      touchControlsEl.querySelectorAll("[data-touch-key]").forEach((btn) => {
        const key = btn.getAttribute("data-touch-key");
        const end = () => {
          delete btn.dataset.held;
          if (key !== "jump") touch[key] = false;
        };
        btn.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          try { btn.setPointerCapture(event.pointerId); } catch { /* ignore */ }
          btn.dataset.held = "true";
          if (key === "jump") jumpQueued = true;
          else touch[key] = true;
        });
        btn.addEventListener("pointerup", end);
        btn.addEventListener("pointercancel", end);
        btn.addEventListener("lostpointercapture", end);
        btn.addEventListener("contextmenu", (event) => event.preventDefault());
        btn.addEventListener("click", (event) => {
          if (event.detail !== 0) return;
          if (key === "jump") jumpQueued = true;
          else {
            touch[key] = true;
            window.setTimeout(() => { touch[key] = false; }, 150);
          }
        });
      });
    }

    // Keyboard & window listeners.
    window.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const code = event.code;
      const onButton = event.target instanceof HTMLButtonElement;
      unlockAudio();
      if (supportOpen) return;

      if (mode === "intro") {
        if (phase === "logo" || onButton || event.repeat) return;
        if (START_KEYS.includes(code)) {
          event.preventDefault();
          if (phase === "attract") begin();
          else skip();
        }
        return;
      }
      if (code === "Escape" || code === "KeyP") {
        event.preventDefault();
        if (event.repeat) return;
        if (mode === "playing") pause();
        else if (mode === "paused") resume();
        else toTitle();
        return;
      }
      if (mode === "playing" && code === "KeyM") {
        event.preventDefault();
        if (!event.repeat) nextTrack();
        return;
      }
      if (mode === "playing") {
        if (!PLAY_KEYS.includes(code) || (onButton && code === "Space")) return;
        event.preventDefault();
        keys.add(code);
        if (!event.repeat && JUMP_KEYS.includes(code)) jumpQueued = true;
        return;
      }
      const onMenuButton = onButton && Boolean(event.target.closest(".overlay"));
      if (onMenuButton && START_KEYS.includes(code)) return;
      if (code === "ArrowUp" || code === "KeyW") {
        event.preventDefault();
        moveMenu(-1);
      } else if (code === "ArrowDown" || code === "KeyS") {
        event.preventDefault();
        moveMenu(1);
      } else if (START_KEYS.includes(code)) {
        event.preventDefault();
        if (!event.repeat) confirmMenu();
      }
    });

    window.addEventListener("keyup", (event) => {
      keys.delete(event.code);
    });
    window.addEventListener("pointerdown", () => unlockAudio());
    window.addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause(true);
    });

    // Keep overlay scale proportional to stage height.
    const applyUnit = () => stageEl.style.setProperty("--u", `${stageEl.clientHeight / 100}px`);
    applyUnit();
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(applyUnit).observe(stageEl);
    } else {
      window.addEventListener("resize", applyUnit);
    }

    // Initial UI sync.
    syncRootClasses();
    syncPadStatus();
    syncSoundUI();
    syncHud();
    syncTitleCard();
    syncNotice();
    syncTouchControls();
    syncHintBar();
    renderOverlay();

    // Main simulation & rendering loop.
    const paint = makePainter(canvasEl, DEPOT_URL);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const step = 1 / 120;
    let last = performance.now();
    let accumulator = 0;
    let hudClock = 0;
    let shake = 0;
    let endClock = 0;
    let ended = false;
    let currentPlay = null;
    let hadPad = false;
    let padsBlocked = false;
    let previous = { jump: false, confirm: false, start: false, back: false, up: false, down: false };

    function pollPad() {
      let pad = null;
      if (!padsBlocked && navigator.getGamepads) {
        try {
          pad = [...navigator.getGamepads()].find((device) => device && device.connected) || null;
        } catch {
          padsBlocked = true;
        }
      }
      if (Boolean(pad) !== hadPad) {
        hadPad = Boolean(pad);
        connected = hadPad;
        syncPadStatus();
      }
      const held = (index) => Boolean(pad && pad.buttons[index] && pad.buttons[index].pressed);
      const ax = (pad && pad.axes[0]) || 0;
      const ay = (pad && pad.axes[1]) || 0;
      const left = held(14) || ax < -0.42;
      const right = held(15) || ax > 0.42;
      const now = {
        jump: held(0) || held(12),
        confirm: held(0),
        start: held(9),
        back: held(1),
        up: held(12) || ay < -0.55,
        down: held(13) || ay > 0.55,
      };
      const edge = (key) => now[key] && !previous[key];

      if (supportOpen) {
        previous = now;
        return 0;
      }

      if (pad && !audioReady && pad.buttons.some((button) => button && button.pressed)) unlockAudio();
      if (mode === "intro") {
        if (phase !== "logo" && (edge("start") || edge("confirm"))) {
          if (phase === "attract") begin();
          else skip();
        }
      } else if (mode === "playing") {
        if (edge("start") || edge("back")) pause();
        else if (edge("jump")) jumpQueued = true;
      } else {
        if (edge("up")) moveMenu(-1);
        else if (edge("down")) moveMenu(1);
        if (edge("confirm") || edge("start")) confirmMenu();
        else if (edge("back")) {
          if (mode === "paused") resume();
          else toTitle();
        }
      }
      previous = now;
      return left === right ? 0 : left ? -1 : 1;
    }

    function frame(time) {
      const dt = Math.max(0, Math.min(0.055, (time - last) / 1000));
      last = time;
      const pad = pollPad();
      const calm = reducedMotion.matches;
      let scene = demoGame;
      let view = STILL_VIEW;

      if (mode === "playing" && playGame) {
        scene = playGame;
        if (!supportOpen) {
          if (currentPlay !== playGame) {
            currentPlay = playGame;
            ended = false;
            endClock = 0;
            hudClock = 0;
          }
          const left = touch.left || LEFT_KEYS.some((key) => keys.has(key)) || pad === -1;
          const right = touch.right || RIGHT_KEYS.some((key) => keys.has(key)) || pad === 1;
          const direction = left === right ? 0 : left ? -1 : 1;
          accumulator += dt;
          while (accumulator >= step && !playGame.ended) {
            const events = updateGame(playGame, step, { direction, jump: jumpQueued });
            jumpQueued = false;
            accumulator -= step;
            for (const event of events) {
              audio.play(event);
              if (event === "land") shake = Math.max(shake, 1.4);
              else if (event === "hit" || event === "over") shake = 5;
              else if (event === "clear") shake = 2.5;
            }
          }
          if (playGame.ended) {
            settleEffects(playGame, dt);
            if (!ended) {
              ended = true;
              endClock = 0;
              const following = pickOther(playGame.skin, SKINS.length);
              queuedNextSkin = following;
              nextSkin = following;
              audio.setPlaying(false);
              publish(playGame, true);
            }
            endClock += dt;
            if (endClock > 0.95) enterMode("over");
          } else {
            audio.tick(1 + 3 * paceOf(playGame.elapsed));
            hudClock += dt;
            if (hudClock > 0.1) {
              publish(playGame, true);
              hudClock = 0;
            }
          }
        }
      } else if (mode === "intro") {
        accumulator += dt;
        while (accumulator >= step) {
          accumulator -= step;
          if (demoGame.ended) continue;
          const events = [];
          const input = stepIntro(introState, demoGame, step, events, calm);
          if (introState.phase !== phase) onPhase(introState.phase);
          const falls = updateGame(demoGame, step, input, Math.random, aimFor(introState, demoGame));
          for (const event of falls) {
            audio.play(event);
            if (event === "land") shake = Math.max(shake, 1.6);
          }
          for (const event of events) {
            audio.thunder(event.strength);
            if (event.opening) audio.setIntro(true, true);
            if (!calm) shake = Math.max(shake, 2 + 3 * event.strength);
          }
        }
        if (demoGame.elapsed > 96) demoGame.elapsed = 96;
        if (demoGame.ended) {
          endClock += dt;
          introState.brain.fade = Math.min(1, introState.brain.fade + dt * 2.5);
          if (endClock > 0.7) {
            demoGame = createGame(anySkin());
            introState = createIntro(demoGame);
            skipIntro(introState, demoGame);
            endClock = 0;
          }
        } else {
          introState.brain.fade = Math.max(0, introState.brain.fade - dt * 2.5);
        }
        hudClock += dt;
        if (hudClock > 0.1) {
          publish(demoGame, false);
          hudClock = 0;
        }
        audio.tickIntro();
        scene = demoGame;
        view = {
          demo: true,
          animate: true,
          fade: introState.brain.fade,
          dark: introState.dark,
          flash: flashLevel(introState, calm),
          bolts: introState.bolts,
          rain: introState.rain,
        };
      } else {
        accumulator = 0;
        if (mode === "over" && playGame) settleEffects(playGame, dt);
        if (playGame) scene = playGame;
        view = FROZEN_VIEW;
      }

      paint(scene, mode === "intro" ? time / 1000 : scene.elapsed, view);
      shake = Math.max(0, shake - dt * 26);
      const jolt = shake > 0.25 && !calm ? Math.round((Math.random() - 0.5) * 2 * shake) : 0;
      canvasEl.style.transform = jolt ? `translate(${jolt}px, ${-Math.abs(jolt)}px)` : "";
      window.requestAnimationFrame(frame);
    }

    // Minimal read-only handle for current state inspection.
    SA.getState = () => ({ mode, phase, play: playGame, demo: demoGame, intro: introState, skin, nextSkin, track, best, soundOn, supportOpen });

    window.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
