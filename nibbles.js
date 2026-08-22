"use strict";

(() => {
  const COLS = 80;
  const ROWS = 50;
  const CELL = 10;

  // Paleta IBM/QBasic de 16 colores usada por NIBBLES.BAS:
  // normal: DATA 14, 13, 12, 1, 15, 4
  // snake1, snake2, walls, background, dialog foreground, dialog background
  const COLORS = {
    black: "#000000",
    gray: "#AAAAAA",
    bg: "#0000AA",        // QBasic 1: blue
    dialogBg: "#AA0000",  // QBasic 4: red
    wall: "#FF5555",      // QBasic 12: light red
    jake: "#FF55FF",      // QBasic 13: light magenta
    sammy: "#FFFF55",     // QBasic 14: yellow
    white: "#FFFFFF",     // QBasic 15: bright white
    food: "#FFFF55",      // numbers are printed in snake1 color
    score: "#FFFFFF",
    level: "#FFFFFF"
  };

  const DIR = {
    UP:    { x: 0, y: -1 },
    DOWN:  { x: 0, y: 1 },
    LEFT:  { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
  };

  const els = {
    intro: document.getElementById("intro"),
    gameWrap: document.getElementById("gameWrap"),
    canvas: document.getElementById("game"),
    players: document.getElementById("players"),
    skill: document.getElementById("skill"),
    skillOut: document.getElementById("skillOut"),
    accelerate: document.getElementById("accelerate"),
    startBtn: document.getElementById("startBtn"),
    menuBtn: document.getElementById("menuBtn"),
    overlay: document.getElementById("overlay"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayText: document.getElementById("overlayText"),
    overlayBtn: document.getElementById("overlayBtn"),
    p2Pad: document.getElementById("p2Pad")
  };

  const ctx = els.canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  let game = null;
  let timer = null;
  let audioCtx = null;

  function key(x, y) { return `${x},${y}`; }

  function sourcePos(row, col) {
    return { x: col - 1, y: row - 1 };
  }

  function opposite(a, b) {
    return a.x + b.x === 0 && a.y + b.y === 0;
  }

  class Snake {
    constructor(name, color, start, dir) {
      this.name = name;
      this.color = color;
      this.score = 0;
      this.lives = 5;
      this.reset(start, dir);
    }

    reset(start, dir) {
      this.dir = { ...dir };
      this.nextDir = { ...dir };
      this.grow = 0;
      this.alive = true;

      const back = { x: -dir.x, y: -dir.y };
      this.body = [
        { x: start.x, y: start.y },
        { x: start.x + back.x, y: start.y + back.y }
      ];
    }

    setDirection(dir) {
      if (opposite(this.dir, dir)) return false;
      if (this.nextDir.x === dir.x && this.nextDir.y === dir.y) return false;
      this.nextDir = { ...dir };
      return true;
    }

    get head() { return this.body[0]; }
  }

  function baseWalls() {
    const walls = new Set();

    // Exact logical arena border used by the original program:
    // source rows 3 and 50, columns 1..80; side walls rows 4..49.
    for (let col = 1; col <= 80; col++) {
      let p = sourcePos(3, col); walls.add(key(p.x, p.y));
      p = sourcePos(50, col); walls.add(key(p.x, p.y));
    }
    for (let row = 4; row <= 49; row++) {
      let p = sourcePos(row, 1); walls.add(key(p.x, p.y));
      p = sourcePos(row, 80); walls.add(key(p.x, p.y));
    }
    return walls;
  }

  function addWall(walls, row, col) {
    const p = sourcePos(row, col);
    if (p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS) {
      walls.add(key(p.x, p.y));
    }
  }

  // Clean-room level builder based on the geometry/coordinates of NIBBLES.BAS.
  function makeLevel(level) {
    const walls = baseWalls();
    let s1, s2, d1, d2;

    switch (level) {
      case 1:
        s1 = sourcePos(25, 50); s2 = sourcePos(25, 30);
        d1 = DIR.RIGHT; d2 = DIR.LEFT;
        break;

      case 2:
        for (let i = 20; i <= 60; i++) addWall(walls, 25, i);
        s1 = sourcePos(7, 60); s2 = sourcePos(43, 20);
        d1 = DIR.LEFT; d2 = DIR.RIGHT;
        break;

      case 3:
        for (let i = 10; i <= 40; i++) {
          addWall(walls, i, 20);
          addWall(walls, i, 60);
        }
        s1 = sourcePos(25, 50); s2 = sourcePos(25, 30);
        d1 = DIR.UP; d2 = DIR.DOWN;
        break;

      case 4:
        for (let i = 4; i <= 30; i++) {
          addWall(walls, i, 20);
          addWall(walls, 53 - i, 60);
        }
        for (let i = 2; i <= 40; i++) {
          addWall(walls, 38, i);
          addWall(walls, 15, 81 - i);
        }
        s1 = sourcePos(7, 60); s2 = sourcePos(43, 20);
        d1 = DIR.LEFT; d2 = DIR.RIGHT;
        break;

      case 5:
        for (let i = 13; i <= 39; i++) {
          addWall(walls, i, 21);
          addWall(walls, i, 59);
        }
        for (let i = 23; i <= 57; i++) {
          addWall(walls, 11, i);
          addWall(walls, 41, i);
        }
        s1 = sourcePos(25, 50); s2 = sourcePos(25, 30);
        d1 = DIR.UP; d2 = DIR.DOWN;
        break;

      case 6:
        for (let i = 4; i <= 49; i++) {
          if (i > 30 || i < 23) {
            for (const col of [10,20,30,40,50,60,70]) addWall(walls, i, col);
          }
        }
        s1 = sourcePos(7, 65); s2 = sourcePos(43, 15);
        d1 = DIR.DOWN; d2 = DIR.UP;
        break;

      case 7:
        for (let i = 4; i <= 49; i += 2) addWall(walls, i, 40);
        s1 = sourcePos(7, 65); s2 = sourcePos(43, 15);
        d1 = DIR.DOWN; d2 = DIR.UP;
        break;

      case 8:
        for (let i = 4; i <= 40; i++) {
          addWall(walls, i, 10);
          addWall(walls, 53 - i, 20);
          addWall(walls, i, 30);
          addWall(walls, 53 - i, 40);
          addWall(walls, i, 50);
          addWall(walls, 53 - i, 60);
          addWall(walls, i, 70);
        }
        s1 = sourcePos(7, 65); s2 = sourcePos(43, 15);
        d1 = DIR.DOWN; d2 = DIR.UP;
        break;

      case 9:
        for (let i = 6; i <= 47; i++) {
          addWall(walls, i, i);
          addWall(walls, i, i + 28);
        }
        s1 = sourcePos(40, 75); s2 = sourcePos(15, 5);
        d1 = DIR.UP; d2 = DIR.DOWN;
        break;

      default:
        for (let i = 4; i <= 49; i += 2) {
          addWall(walls, i, 10);
          addWall(walls, i + 1, 20);
          addWall(walls, i, 30);
          addWall(walls, i + 1, 40);
          addWall(walls, i, 50);
          addWall(walls, i + 1, 60);
          addWall(walls, i, 70);
        }
        s1 = sourcePos(7, 65); s2 = sourcePos(43, 15);
        d1 = DIR.DOWN; d2 = DIR.UP;
        break;
    }

    return { walls, s1, s2, d1, d2 };
  }

  function skillToMs(skill) {
    // Browser-friendly analogue of the original's hardware-dependent delay.
    return Math.max(42, Math.round(235 - skill * 1.78));
  }

  // "Cheat" de desarrollo / acceso directo:
  //   index.html?level=7
  // Si el parámetro falta o no es válido, empieza normalmente en nivel 1.
  function getStartLevel() {
    const params = new URLSearchParams(window.location.search);
    const raw = Number.parseInt(params.get("level") || "1", 10);
    if (!Number.isFinite(raw)) return 1;
    return Math.max(1, Math.min(99, raw));
  }

  function initGame() {
    stopTimer();

    const players = Number(els.players.value);
    const startLevel = getStartLevel();
    const levelData = makeLevel(startLevel);

    game = {
      players,
      level: startLevel,
      number: 1,
      food: null,
      walls: levelData.walls,
      baseTickMs: skillToMs(Number(els.skill.value)),
      tickMs: skillToMs(Number(els.skill.value)),
      accelerate: els.accelerate.checked,
      paused: false,
      waiting: true,
      gameOver: false,
      snakes: [
        new Snake("SAMMY", COLORS.sammy, levelData.s1, levelData.d1),
        new Snake("JAKE", COLORS.jake, levelData.s2, levelData.d2)
      ]
    };

    els.p2Pad.classList.toggle("hidden", players !== 2);
    spawnFood();
    draw();
    showOverlay(`NIVEL ${game.level}`, "Pulsa ESPACIO o CONTINUAR", resumeGame);
  }

  function loadLevel(level, sameLevel = false) {
    const d = makeLevel(level);
    game.level = level;
    game.walls = d.walls;
    game.number = 1;
    game.food = null;

    game.snakes[0].reset(d.s1, d.d1);
    game.snakes[1].reset(d.s2, d.d2);

    if (!sameLevel && game.accelerate && level > 1) {
      game.tickMs = Math.max(38, game.tickMs - 7);
    } else if (sameLevel) {
      game.tickMs = Math.max(38, game.tickMs);
    }

    spawnFood();
    draw();
  }

  function spawnFood() {
    const occupied = occupiedCells();

    // Food represents a text-mode digit occupying the pair of logical
    // half-block rows corresponding to one DOS character cell.
    for (let attempts = 0; attempts < 5000; attempts++) {
      const x = 1 + Math.floor(Math.random() * 78);
      const logicalY = 2 + Math.floor(Math.random() * 47);
      const pairTop = logicalY % 2 === 0 ? logicalY : logicalY - 1;
      const ys = [pairTop, pairTop + 1].filter(y => y >= 2 && y <= 48);

      if (ys.length === 2 && ys.every(y => !occupied.has(key(x, y)))) {
        game.food = { x, pairTop };
        return;
      }
    }
  }

  function occupiedCells() {
    const set = new Set(game.walls);
    for (let i = 0; i < game.players; i++) {
      for (const p of game.snakes[i].body) set.add(key(p.x, p.y));
    }
    return set;
  }

  function foodHit(head) {
    return game.food &&
      head.x === game.food.x &&
      (head.y === game.food.pairTop || head.y === game.food.pairTop + 1);
  }

  function nextHead(snake) {
    snake.dir = { ...snake.nextDir };
    return {
      x: snake.head.x + snake.dir.x,
      y: snake.head.y + snake.dir.y
    };
  }

  function tick() {
    if (!game || game.paused || game.waiting || game.gameOver) return;

    const active = game.snakes.slice(0, game.players);
    const planned = active.map(nextHead);
    const dead = new Set();

    // Static walls / bounds.
    planned.forEach((p, i) => {
      if (p.x < 0 || p.x >= COLS || p.y < 0 || p.y >= ROWS ||
          game.walls.has(key(p.x, p.y))) {
        dead.add(i);
      }
    });

    // Body collisions. A tail that moves away this tick is allowed.
    planned.forEach((p, i) => {
      active.forEach((s, j) => {
        const body = s.body;
        const bodyEnd = (s.grow > 0) ? body.length : Math.max(0, body.length - 1);
        for (let k = 0; k < bodyEnd; k++) {
          // Ignore own current head; moving forward from it is normal.
          if (i === j && k === 0) continue;
          if (body[k].x === p.x && body[k].y === p.y) {
            dead.add(i);
            break;
          }
        }
      });
    });

    // Head-to-head.
    if (game.players === 2 &&
        planned[0].x === planned[1].x &&
        planned[0].y === planned[1].y) {
      dead.add(0);
      dead.add(1);
    }

    if (dead.size) {
      handleDeaths(dead);
      return;
    }

    for (let i = 0; i < planned.length; i++) {
      const p = planned[i];
      const s = active[i];
      s.body.unshift(p);

      if (foodHit(p)) {
        const n = game.number;
        s.score += n;
        s.grow += n * 4;
        beep(760 + n * 30, 0.045, "square");

        game.number++;
        if (game.number === 10) {
          draw();
          advanceLevel();
          return;
        }
        spawnFood();
      }

      if (s.grow > 0) {
        s.grow--;
      } else {
        s.body.pop();
      }
    }

    draw();
  }

  function handleDeaths(dead) {
    stopTimer();

    const names = [];
    dead.forEach(i => {
      const s = game.snakes[i];
      s.lives--;
      s.score -= 10;
      s.alive = false;
      names.push(s.name);
    });

    beep(130, 0.22, "sawtooth");

    const exhausted = game.snakes.slice(0, game.players).some(s => s.lives <= 0);
    if (exhausted) {
      game.gameOver = true;
      draw();

      let text = "Fin de la partida.";
      if (game.players === 2) {
        const [a,b] = game.snakes;
        if (a.lives > b.lives) text = "Gana SAMMY.";
        else if (b.lives > a.lives) text = "Gana JAKE.";
        else if (a.score > b.score) text = "Gana SAMMY por puntaje.";
        else if (b.score > a.score) text = "Gana JAKE por puntaje.";
        else text = "Empate.";
      }

      showOverlay("GAME OVER", text, initGame, "JUGAR DE NUEVO");
      return;
    }

    draw();
    const label = names.length === 2 ? "¡CHOQUE!" : `${names[0]} PIERDE UNA VIDA`;
    showOverlay(label, "−10 puntos. Pulsa ESPACIO para continuar.", () => {
      loadLevel(game.level, true);
      resumeGame();
    });
  }

  function advanceLevel() {
    stopTimer();
    const next = game.level + 1;
    showOverlay(`NIVEL ${next}`, "Los números vuelven a empezar en 1.", () => {
      loadLevel(next, false);
      resumeGame();
    });
  }

  function draw() {
    if (!game) return;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, els.canvas.width, els.canvas.height);

    // Scoreboard: the first two logical rows mimic the space above
    // the original arena border.
    ctx.font = "bold 14px 'Courier New', monospace";
    ctx.textBaseline = "top";
    ctx.fillStyle = COLORS.score;

    const s1 = game.snakes[0];
    const s2 = game.snakes[1];

    if (game.players === 2) {
      ctx.textAlign = "left";
      ctx.fillText(`${formatScore(s2.score)} Lives:${s2.lives} <--JAKE`, 5, 2);
    }

    ctx.textAlign = "right";
    ctx.fillText(`SAMMY--> Lives:${s1.lives} ${formatScore(s1.score)}`, 795, 2);

    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.level;
    ctx.fillText(`L${game.level}  #${game.number}`, 400, 2);

    // Walls.
    ctx.fillStyle = COLORS.wall;
    for (const cell of game.walls) {
      const [x, y] = cell.split(",").map(Number);
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }

    // Food digit over its two half-block rows.
    if (game.food) {
      ctx.fillStyle = COLORS.food;
      ctx.font = "bold 19px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        String(game.number),
        game.food.x * CELL + CELL / 2,
        game.food.pairTop * CELL + CELL
      );
    }

    // Snakes.
    for (let i = 0; i < game.players; i++) {
      const s = game.snakes[i];
      ctx.fillStyle = s.color;
      for (let k = s.body.length - 1; k >= 0; k--) {
        const p = s.body[k];
        ctx.fillRect(p.x * CELL, p.y * CELL, CELL, CELL);
      }

      // Tiny black eye/pixel on the head to make direction readable.
      const h = s.head;
      ctx.fillStyle = COLORS.black;
      ctx.fillRect(
        h.x * CELL + 4 + s.dir.x * 3,
        h.y * CELL + 4 + s.dir.y * 3,
        2, 2
      );
    }
  }

  function formatScore(n) {
    const sign = n < 0 ? "-" : "";
    return sign + String(Math.abs(n)).padStart(7, "0");
  }

  let nextMoveAt = 0;

  function scheduleNextMove(delay = game.tickMs) {
    stopTimer();
    nextMoveAt = performance.now() + delay;
    timer = setTimeout(() => {
      timer = null;
      tick();
      if (game && !game.paused && !game.waiting && !game.gameOver) {
        scheduleNextMove(game.tickMs);
      }
    }, delay);
  }

  function startTimer() {
    scheduleNextMove(game.tickMs);
  }

  function stopTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
    nextMoveAt = 0;
  }

  function makeTurnResponsive() {
    if (!game || game.paused || game.waiting || game.gameOver || !timer) return;
    const remaining = nextMoveAt - performance.now();
    const responseDelay = 24;
    if (remaining > responseDelay) scheduleNextMove(responseDelay);
    draw();
  }

  function resumeGame() {
    if (!game || game.gameOver) return;
    game.waiting = false;
    game.paused = false;
    hideOverlay();
    startTimer();
    draw();
  }

  function togglePause() {
    if (!game || game.waiting || game.gameOver) return;
    if (game.paused) {
      game.paused = false;
      hideOverlay();
      startTimer();
    } else {
      game.paused = true;
      stopTimer();
      showOverlay("PAUSA", "Pulsa P, ESPACIO o CONTINUAR", () => {
        game.paused = false;
        resumeGame();
      });
    }
  }

  function showOverlay(title, text, action, buttonText = "CONTINUAR") {
    game && (game.waiting = true);
    els.overlayTitle.textContent = title;
    els.overlayText.textContent = text;
    els.overlayBtn.textContent = buttonText;
    els.overlayBtn.onclick = () => {
      beep(420, 0.025, "square");
      action();
    };
    els.overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    els.overlay.classList.add("hidden");
  }

  function beep(freq, duration = 0.05, type = "square") {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  function requestTurn(snake, dir) {
    if (snake.setDirection(dir)) makeTurnResponsive();
  }

  function setControl(control) {
    if (!game) return;
    const p1 = game.snakes[0];
    const p2 = game.snakes[1];

    const map = {
      "p1-up":    () => requestTurn(p1, DIR.UP),
      "p1-down":  () => requestTurn(p1, DIR.DOWN),
      "p1-left":  () => requestTurn(p1, DIR.LEFT),
      "p1-right": () => requestTurn(p1, DIR.RIGHT),
      "p2-up":    () => requestTurn(p2, DIR.UP),
      "p2-down":  () => requestTurn(p2, DIR.DOWN),
      "p2-left":  () => requestTurn(p2, DIR.LEFT),
      "p2-right": () => requestTurn(p2, DIR.RIGHT),
      "pause":    () => togglePause()
    };

    map[control]?.();
  }

  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();

    if (["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k)) {
      e.preventDefault();
    }

    if (!game || els.gameWrap.classList.contains("hidden")) return;

    if (!els.overlay.classList.contains("hidden") && k === " ") {
      els.overlayBtn.click();
      return;
    }

    if (k === "p") { togglePause(); return; }
    if (k === "r") { initGame(); return; }

    const p1 = game.snakes[0];
    const p2 = game.snakes[1];

    if (k === "arrowup") requestTurn(p1, DIR.UP);
    else if (k === "arrowdown") requestTurn(p1, DIR.DOWN);
    else if (k === "arrowleft") requestTurn(p1, DIR.LEFT);
    else if (k === "arrowright") requestTurn(p1, DIR.RIGHT);
    else if (game.players === 2 && k === "w") requestTurn(p2, DIR.UP);
    else if (game.players === 2 && k === "s") requestTurn(p2, DIR.DOWN);
    else if (game.players === 2 && k === "a") requestTurn(p2, DIR.LEFT);
    else if (game.players === 2 && k === "d") requestTurn(p2, DIR.RIGHT);
  }, { passive: false });

  document.querySelectorAll("[data-control]").forEach(btn => {
    const handler = (e) => {
      e.preventDefault();
      setControl(btn.dataset.control);
    };
    btn.addEventListener("pointerdown", handler);
  });

  els.skill.addEventListener("input", () => {
    els.skillOut.value = els.skill.value;
  });

  els.startBtn.addEventListener("click", () => {
    els.intro.classList.add("hidden");
    els.gameWrap.classList.remove("hidden");
    initGame();
  });

  els.menuBtn.addEventListener("click", () => {
    stopTimer();
    game = null;
    hideOverlay();
    els.gameWrap.classList.add("hidden");
    els.intro.classList.remove("hidden");
  });

  // Initial value.
  els.skillOut.value = els.skill.value;
})();
