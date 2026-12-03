// « Car rapide : la ligne 404 » — petit jeu de la page 404.
// Sauter (Espace, ↑, clic, toucher) par-dessus les nids-de-poule et les chèvres,
// ramasser les passagers. La vitesse augmente petit à petit.
(function () {
  "use strict";
  const scene = document.querySelector(".lost-scene");
  if (!scene) return;

  // ---------- Mise en place ----------
  const canvas = document.createElement("canvas");
  canvas.className = "lost-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  const ui = document.createElement("div");
  ui.className = "game-ui";
  ui.innerHTML = `
    <div class="game-hud"><span data-hud="score">0</span><span data-hud="riders">Passagers 0</span></div>
    <div class="game-best" data-hud="best"></div>
    <div class="game-panel" data-panel>
      <p class="game-title" data-title>Car rapide : la ligne 404</p>
      <p class="game-sub" data-sub>Saute les nids-de-poule et les chèvres, ramasse les passagers.</p>
      <button class="btn btn-primary game-start" type="button" data-start>Jouer</button>
      <p class="game-keys">Espace, ↑ ou clic pour sauter</p>
    </div>
    <p class="game-talk" data-talk role="status" aria-live="polite"></p>`;
  scene.append(canvas, ui);
  scene.classList.add("game-ready");
  scene.removeAttribute("aria-hidden");

  const $ = (sel) => ui.querySelector(sel);
  const hudScore = $('[data-hud="score"]');
  const hudRiders = $('[data-hud="riders"]');
  const hudBest = $('[data-hud="best"]');
  const panel = $("[data-panel]");
  const title = $("[data-title]");
  const sub = $("[data-sub]");
  const startBtn = $("[data-start]");
  const talk = $("[data-talk]");

  const busImg = new Image();
  busImg.src = "assets/images/brand/car-rapide.webp";
  const baobab = new Path2D(
    "M42 140 C45 112 42 86 40 70 C30 68 20 62 12 54 L17 49 C26 56 34 58 41 58 C38 47 31 38 25 32 L31 27 C38 35 45 45 50 53 L53 30 L61 30 L64 53 C70 45 78 36 87 29 L93 33 C86 41 80 49 77 58 C85 58 94 55 103 49 L108 54 C99 62 89 68 79 70 C77 86 74 112 78 140 Z",
  );

  const GRAVITY = 2200;
  const BEST_KEY = "car-rapide-404-best";
  let best = Number(localStorage.getItem(BEST_KEY)) || 0;
  const RIDER_LINES = ["Monte, monte !", "Il reste de la place !", "Colobane ? Monte !", "Jërëjëf !", "Petersen, on y va !"];
  const CRASH_LINES = ["Ndeysaan ! Le car est en panne.", "Ndeysaan… l’apprenti descend pousser.", "Ndeysaan ! On appelle le mécanicien."];

  // ---------- État ----------
  let W = 0, H = 0, DPR = 1, ground = 0;
  const bus = { x: 0, y: 0, w: 0, h: 0, vy: 0, onGround: true };
  let state = "idle"; // idle | play | over
  let speed = 0, distance = 0, riders = 0, spawnIn = 0, things = [], scroll = 0, last = 0, talkTimer = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function colors() {
    const css = getComputedStyle(document.documentElement);
    const v = (n) => css.getPropertyValue(n).trim();
    return { paper: v("--paper"), dark: v("--dark"), coral: v("--coral"), surface: v("--surface") };
  }
  let C = colors();
  document.addEventListener("themechange", () => (C = colors()));

  function resize() {
    const r = scene.getBoundingClientRect();
    W = r.width;
    H = r.height;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ground = H - 48;
    bus.h = Math.min(120, H * 0.46);
    bus.w = bus.h * (360 / 354);
    bus.x = W * 0.74 - bus.w / 2;
    if (bus.onGround) bus.y = ground + 10 - bus.h;
  }
  new ResizeObserver(resize).observe(scene);
  resize();

  // ---------- Partie ----------
  function start() {
    state = "play";
    speed = 260;
    distance = 0;
    riders = 0;
    things = [];
    spawnIn = 0.6;
    bus.vy = 0;
    bus.onGround = true;
    bus.y = ground + 10 - bus.h;
    panel.hidden = true;
    say("C’est parti, on démarre !");
    updateHud();
  }

  function over() {
    state = "over";
    const score = points();
    const record = score > best;
    if (record) {
      best = score;
      localStorage.setItem(BEST_KEY, String(best));
    }
    title.textContent = CRASH_LINES[Math.floor(Math.random() * CRASH_LINES.length)];
    sub.textContent = `${score} points · ${riders} passager${riders > 1 ? "s" : ""}${record ? " · nouveau record !" : ""}`;
    startBtn.textContent = "Rejouer";
    panel.hidden = false;
    talk.classList.remove("show");
    updateHud();
  }

  function jump() {
    if (state !== "play") return start();
    if (bus.onGround) {
      bus.vy = -Math.sqrt(2 * GRAVITY * bus.h * 0.8);
      bus.onGround = false;
    }
  }

  const points = () => Math.floor(distance) + riders * 25;

  function updateHud() {
    hudScore.textContent = `${points()} pts`;
    hudRiders.textContent = `Passagers ${riders}`;
    hudBest.textContent = best ? `Record ${best}` : "";
  }

  function say(text) {
    talk.textContent = text;
    talk.classList.add("show");
    clearTimeout(talkTimer);
    talkTimer = setTimeout(() => talk.classList.remove("show"), 1400);
  }

  function spawn() {
    const r = Math.random();
    const type = r < 0.38 ? "hole" : r < 0.68 ? "goat" : "rider";
    const size = { hole: [54, 10], goat: [44, 36], rider: [26, 54] }[type];
    things.push({ type, x: -size[0] - 10, w: size[0], h: size[1], done: false });
    const gap = (0.75 + Math.random() * 0.9) * (300 / speed) * 1.6;
    spawnIn = Math.max(0.8, gap); // toujours franchissable : plus long qu’un saut
  }

  // ---------- Contrôles ----------
  startBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    start();
  });
  scene.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    jump();
  });
  document.addEventListener("keydown", (e) => {
    if (!["Space", "ArrowUp", "KeyW"].includes(e.code)) return;
    const r = scene.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return; // la scène n'est pas visible
    e.preventDefault();
    jump();
  });

  // ---------- Boucle ----------
  function frame(now) {
    const dt = Math.min(0.033, (now - (last || now)) / 1000);
    last = now;
    const move = state === "play" ? speed : reduced ? 0 : 70;
    scroll += move * dt;

    if (state === "play") {
      speed = Math.min(640, speed + 9 * dt);
      distance += (speed * dt) / 40;
      spawnIn -= dt;
      if (spawnIn <= 0) spawn();

      bus.vy += GRAVITY * dt;
      bus.y += bus.vy * dt;
      const floor = ground + 10 - bus.h;
      if (bus.y >= floor) {
        bus.y = floor;
        bus.vy = 0;
        bus.onGround = true;
      }

      const bx1 = bus.x + bus.w * 0.2, bx2 = bus.x + bus.w * 0.8, bBottom = bus.y + bus.h - 10;
      for (const t of things) {
        t.x += speed * dt;
        if (t.done || t.x + t.w - 6 < bx1 || t.x + 6 > bx2) continue;
        if (t.type === "hole" && bus.onGround && t.x + t.w * 0.25 < bx2 && t.x + t.w * 0.75 > bx1) return over(), requestAnimationFrame(frame);
        if (t.type === "goat" && bBottom > ground - t.h + 6) return over(), requestAnimationFrame(frame);
        if (t.type === "rider" && bBottom > ground - t.h * 0.7) {
          t.done = true;
          riders += 1;
          say(RIDER_LINES[Math.floor(Math.random() * RIDER_LINES.length)]);
        }
      }
      things = things.filter((t) => t.x < W + 80 && !(t.type === "rider" && t.done));
      updateHud();
    }

    draw(now);
    requestAnimationFrame(frame);
  }

  // ---------- Dessin ----------
  function draw(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = C.surface;
    ctx.fillRect(0, 0, W, H);

    // soleil : cercles concentriques
    const sx = W - 110, sy = 70;
    ctx.fillStyle = C.coral;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, 7);
    ctx.fill();
    [[48, 9, 0.8], [76, 7, 0.5], [108, 5, 0.25]].forEach(([r, lw, a]) => {
      ctx.globalAlpha = a;
      ctx.lineWidth = lw;
      ctx.strokeStyle = C.coral;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, 7);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // baobabs (deux plans, parallaxe)
    [[0.35, 0.55, 0.45, 260], [0.7, 0.8, 0.75, 190]].forEach(([speedK, scale, alpha, spacing]) => {
      ctx.fillStyle = C.dark;
      ctx.globalAlpha = alpha;
      const off = (scroll * speedK) % spacing;
      for (let x = -spacing + off; x < W + spacing; x += spacing) {
        ctx.save();
        ctx.translate(x, ground - 140 * scale + 2);
        ctx.scale(scale, scale);
        ctx.fill(baobab);
        ctx.restore();
      }
    });
    ctx.globalAlpha = 1;

    // route
    ctx.fillStyle = C.dark;
    ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = C.paper;
    ctx.globalAlpha = 0.7;
    const dash = scroll % 44;
    for (let x = -44 + dash; x < W; x += 44) ctx.fillRect(x, ground + 23, 22, 3);
    ctx.globalAlpha = 1;

    // obstacles et passagers
    for (const t of things) drawThing(t, now);

    // car rapide
    const bob = bus.onGround && state !== "over" ? Math.sin(now / 90) * 1.5 : 0;
    if (busImg.complete) {
      ctx.save();
      if (state === "over") {
        ctx.translate(bus.x + bus.w / 2, bus.y + bus.h);
        ctx.rotate(-0.08);
        ctx.translate(-(bus.x + bus.w / 2), -(bus.y + bus.h));
      }
      ctx.drawImage(busImg, bus.x, bus.y + bob, bus.w, bus.h);
      ctx.restore();
    }
    // fumée de panne
    if (state === "over") {
      ctx.fillStyle = C.dark;
      for (let i = 0; i < 3; i++) {
        const p = ((now / 900 + i / 3) % 1);
        ctx.globalAlpha = 0.35 * (1 - p);
        ctx.beginPath();
        ctx.arc(bus.x + bus.w * 0.25 - p * 20, bus.y + bus.h * 0.35 - p * 50, 8 + p * 14, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawThing(t, now) {
    const x = t.x, g = ground;
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.dark;
    if (t.type === "hole") {
      ctx.fillStyle = "#151515";
      ctx.beginPath();
      ctx.ellipse(x + t.w / 2, g + 9, t.w / 2, 6, 0, 0, 7);
      ctx.fill();
      ctx.strokeStyle = C.paper;
      ctx.globalAlpha = 0.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (t.type === "goat") {
      const step = Math.sin(now / 80) * 2;
      ctx.fillStyle = C.paper;
      // pattes
      ctx.beginPath();
      [8, 14, 30, 36].forEach((lx, i) => {
        ctx.moveTo(x + lx, g - 12);
        ctx.lineTo(x + lx + (i % 2 ? step : -step), g);
      });
      ctx.stroke();
      // corps
      ctx.beginPath();
      ctx.ellipse(x + 22, g - 18, 18, 9, 0, 0, 7);
      ctx.fill();
      ctx.stroke();
      // tête (regarde vers le car, à droite)
      ctx.beginPath();
      ctx.ellipse(x + 41, g - 28, 7, 6, 0.3, 0, 7);
      ctx.fill();
      ctx.stroke();
      // cornes et barbichette
      ctx.beginPath();
      ctx.moveTo(x + 38, g - 33);
      ctx.quadraticCurveTo(x + 34, g - 42, x + 30, g - 40);
      ctx.moveTo(x + 44, g - 23);
      ctx.lineTo(x + 45, g - 18);
      ctx.stroke();
    } else if (t.type === "rider") {
      // panneau d'arrêt
      ctx.beginPath();
      ctx.moveTo(x - 10, g);
      ctx.lineTo(x - 10, g - 58);
      ctx.stroke();
      ctx.fillStyle = C.coral;
      ctx.fillRect(x - 22, g - 70, 26, 14);
      ctx.strokeRect(x - 22, g - 70, 26, 14);
      ctx.fillStyle = "#2e2e2e";
      ctx.font = "700 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ARRÊT", x - 9, g - 60);
      // passager qui fait signe
      const wave = Math.sin(now / 120) * 0.5;
      ctx.fillStyle = C.coral;
      ctx.fillRect(x + 6, g - 36, 14, 22); // corps
      ctx.strokeRect(x + 6, g - 36, 14, 22);
      ctx.beginPath();
      ctx.moveTo(x + 9, g - 14);
      ctx.lineTo(x + 8, g);
      ctx.moveTo(x + 17, g - 14);
      ctx.lineTo(x + 18, g);
      ctx.moveTo(x + 20, g - 32);
      ctx.lineTo(x + 28 + Math.cos(wave) * 2, g - 46 - Math.sin(wave) * 4); // bras levé
      ctx.stroke();
      ctx.fillStyle = C.paper;
      ctx.beginPath();
      ctx.arc(x + 13, g - 43, 6, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  updateHud();
  requestAnimationFrame(frame);
})();
