const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const bestEl = document.getElementById("best");
const messageEl = document.getElementById("message");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

const W = canvas.width;
const H = canvas.height;
const KEYS = new Set();

const state = {
  running: false,
  score: 0,
  best: Number(localStorage.getItem("fungame-best") || "0"),
  timeLeft: 45,
  lastTs: 0,
  spawnTimer: 0,
  blobTimer: 0,
  stars: [],
  blobs: [],
  player: {
    x: W * 0.15,
    y: H * 0.5,
    r: 16,
    speed: 260,
    glow: 0,
  },
};

bestEl.textContent = String(state.best);

function resetGame() {
  state.running = false;
  state.score = 0;
  state.timeLeft = 45;
  state.lastTs = 0;
  state.spawnTimer = 0;
  state.blobTimer = 0;
  state.stars = [];
  state.blobs = [];
  state.player.x = W * 0.15;
  state.player.y = H * 0.5;
  state.player.glow = 0;
  scoreEl.textContent = "0";
  timeEl.textContent = "45";
  messageEl.textContent = "Press Start. Move with Arrow Keys or WASD.";
  draw();
}

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function spawnStar() {
  state.stars.push({
    x: rand(80, W - 40),
    y: rand(40, H - 40),
    r: rand(7, 11),
    pulse: rand(0, Math.PI * 2),
  });
}

function spawnBlob() {
  const side = Math.random() < 0.5 ? -20 : W + 20;
  const speed = rand(70, 165) * (side < 0 ? 1 : -1);
  state.blobs.push({
    x: side,
    y: rand(35, H - 35),
    r: rand(14, 24),
    vx: speed,
    wobble: rand(0, Math.PI * 2),
  });
}

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function update(dt) {
  const p = state.player;
  let dx = 0;
  let dy = 0;

  if (KEYS.has("arrowleft") || KEYS.has("a")) dx -= 1;
  if (KEYS.has("arrowright") || KEYS.has("d")) dx += 1;
  if (KEYS.has("arrowup") || KEYS.has("w")) dy -= 1;
  if (KEYS.has("arrowdown") || KEYS.has("s")) dy += 1;

  const mag = Math.hypot(dx, dy) || 1;
  p.x += (dx / mag) * p.speed * dt;
  p.y += (dy / mag) * p.speed * dt;
  p.x = Math.max(p.r, Math.min(W - p.r, p.x));
  p.y = Math.max(p.r, Math.min(H - p.r, p.y));

  state.spawnTimer += dt;
  if (state.spawnTimer > 0.9) {
    state.spawnTimer = 0;
    spawnStar();
    if (Math.random() < 0.35) spawnStar();
  }

  state.blobTimer += dt;
  if (state.blobTimer > 1.2) {
    state.blobTimer = 0;
    spawnBlob();
  }

  state.stars.forEach((s) => {
    s.pulse += dt * 4;
  });

  state.blobs.forEach((b) => {
    b.x += b.vx * dt;
    b.wobble += dt * 5;
    b.y += Math.sin(b.wobble) * 20 * dt;
  });
  state.blobs = state.blobs.filter((b) => b.x > -40 && b.x < W + 40);

  for (let i = state.stars.length - 1; i >= 0; i -= 1) {
    if (dist(p, state.stars[i]) < p.r + state.stars[i].r + 1) {
      state.stars.splice(i, 1);
      state.score += 10;
      p.glow = 0.3;
      scoreEl.textContent = String(state.score);
    }
  }

  for (let i = state.blobs.length - 1; i >= 0; i -= 1) {
    if (dist(p, state.blobs[i]) < p.r + state.blobs[i].r) {
      state.blobs.splice(i, 1);
      state.score = Math.max(0, state.score - 15);
      p.glow = 0.45;
      scoreEl.textContent = String(state.score);
    }
  }

  p.glow = Math.max(0, p.glow - dt);

  state.timeLeft = Math.max(0, state.timeLeft - dt);
  timeEl.textContent = state.timeLeft.toFixed(1);

  if (state.timeLeft <= 0) {
    endGame();
  }
}

function drawStar(s) {
  const size = s.r + Math.sin(s.pulse) * 1.6;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = "#ffe470";
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i;
    const radius = i % 2 === 0 ? size : size * 0.42;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBlob(b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = "#ff5576";
  ctx.beginPath();
  ctx.ellipse(0, 0, b.r * 1.05, b.r * 0.85, Math.sin(b.wobble) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a1233";
  ctx.beginPath();
  ctx.arc(-b.r * 0.3, -2, 2.5, 0, Math.PI * 2);
  ctx.arc(b.r * 0.3, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  const p = state.player;
  ctx.save();
  if (p.glow > 0) {
    ctx.shadowColor = p.glow > 0.35 ? "#ff4d6d" : "#7dffbf";
    ctx.shadowBlur = 28;
  }
  ctx.fillStyle = "#83ffd0";
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1a2f40";
  ctx.beginPath();
  ctx.arc(p.x - 5, p.y - 4, 2.5, 0, Math.PI * 2);
  ctx.arc(p.x + 5, p.y - 4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = "#1a2f40";
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawBackground() {
  for (let i = 0; i < 80; i += 1) {
    const x = ((i * 91) % W) + ((state.timeLeft * 13 + i * 7) % W) * 0.003;
    const y = ((i * 53) % H) + Math.sin(state.timeLeft + i) * 0.8;
    ctx.fillStyle = i % 5 === 0 ? "#f8f8ff" : "#9dc1ff";
    ctx.fillRect(x % W, y % H, 2, 2);
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawBackground();
  state.stars.forEach(drawStar);
  state.blobs.forEach(drawBlob);
  drawPlayer();
}

function gameLoop(ts) {
  if (!state.running) return;
  if (!state.lastTs) state.lastTs = ts;
  const dt = Math.min(0.033, (ts - state.lastTs) / 1000);
  state.lastTs = ts;

  update(dt);
  draw();
  requestAnimationFrame(gameLoop);
}

function startGame() {
  if (state.running) return;
  if (state.timeLeft <= 0) resetGame();
  state.running = true;
  messageEl.textContent = "Go! Collect stars. Avoid blobs.";
  requestAnimationFrame(gameLoop);
}

function endGame() {
  state.running = false;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem("fungame-best", String(state.best));
    bestEl.textContent = String(state.best);
    messageEl.textContent = `Time! New best: ${state.score}. Hit Restart!`;
  } else {
    messageEl.textContent = `Time! You scored ${state.score}. Try to beat ${state.best}.`;
  }
}

window.addEventListener("keydown", (e) => {
  KEYS.add(e.key.toLowerCase());
});

window.addEventListener("keyup", (e) => {
  KEYS.delete(e.key.toLowerCase());
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", resetGame);

resetGame();
