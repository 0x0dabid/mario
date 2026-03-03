const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const statusEl = document.getElementById("status");

const keys = {
  left: false,
  right: false,
  jump: false,
};

const world = {
  width: 3600,
  gravity: 0.85,
  cameraX: 0,
  floorY: 465,
};

const player = {
  x: 64,
  y: 360,
  w: 36,
  h: 48,
  vx: 0,
  vy: 0,
  speed: 0.9,
  maxSpeed: 7,
  friction: 0.8,
  jumpPower: -16,
  onGround: false,
  alive: true,
};

const platforms = [
  { x: 0, y: 465, w: 3600, h: 80, type: "ground" },
  { x: 280, y: 390, w: 150, h: 20, type: "brick" },
  { x: 530, y: 330, w: 180, h: 20, type: "brick" },
  { x: 860, y: 380, w: 220, h: 20, type: "brick" },
  { x: 1240, y: 320, w: 160, h: 20, type: "brick" },
  { x: 1540, y: 260, w: 180, h: 20, type: "brick" },
  { x: 1850, y: 340, w: 130, h: 20, type: "brick" },
  { x: 2190, y: 290, w: 180, h: 20, type: "brick" },
  { x: 2500, y: 360, w: 250, h: 20, type: "brick" },
  { x: 2860, y: 310, w: 220, h: 20, type: "brick" },
  { x: 3200, y: 250, w: 120, h: 20, type: "brick" },
];

const enemies = [
  { x: 760, y: 433, w: 32, h: 32, dir: 1, minX: 700, maxX: 1040, speed: 1.2, alive: true },
  { x: 1700, y: 228, w: 32, h: 32, dir: -1, minX: 1540, maxX: 1720, speed: 1.35, alive: true },
  { x: 2600, y: 328, w: 32, h: 32, dir: 1, minX: 2500, maxX: 2745, speed: 1.4, alive: true },
];

const coins = [
  { x: 350, y: 350, r: 10, taken: false },
  { x: 602, y: 290, r: 10, taken: false },
  { x: 925, y: 340, r: 10, taken: false },
  { x: 1272, y: 280, r: 10, taken: false },
  { x: 1912, y: 300, r: 10, taken: false },
  { x: 2290, y: 250, r: 10, taken: false },
  { x: 2700, y: 320, r: 10, taken: false },
  { x: 3260, y: 210, r: 10, taken: false },
];

let score = 0;
let finished = false;

function setStatus(text) {
  statusEl.textContent = `Status: ${text}`;
}

function resetGame() {
  player.x = 64;
  player.y = 360;
  player.vx = 0;
  player.vy = 0;
  player.alive = true;
  world.cameraX = 0;
  score = 0;
  finished = false;
  coins.forEach((c) => (c.taken = false));
  enemies.forEach((e) => (e.alive = true));
  scoreEl.textContent = "Score: 0";
  setStatus("Running");
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function updatePlayer() {
  if (!player.alive || finished) return;

  if (keys.left) player.vx -= player.speed;
  if (keys.right) player.vx += player.speed;

  if (!keys.left && !keys.right) player.vx *= player.friction;

  player.vx = Math.max(-player.maxSpeed, Math.min(player.maxSpeed, player.vx));

  if (keys.jump && player.onGround) {
    player.vy = player.jumpPower;
    player.onGround = false;
  }

  player.vy += world.gravity;

  player.x += player.vx;
  player.y += player.vy;

  player.onGround = false;

  for (const platform of platforms) {
    if (!rectsOverlap(player, platform)) continue;

    const fromTop = player.y + player.h - player.vy <= platform.y;
    const fromBottom = player.y - player.vy >= platform.y + platform.h;

    if (fromTop) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else if (fromBottom) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    } else if (player.vx > 0) {
      player.x = platform.x - player.w;
      player.vx = 0;
    } else if (player.vx < 0) {
      player.x = platform.x + platform.w;
      player.vx = 0;
    }
  }

  if (player.y > canvas.height + 200) {
    player.alive = false;
    setStatus("You fell! Press R to retry.");
  }

  if (player.x >= world.width - 100) {
    finished = true;
    score += 50;
    scoreEl.textContent = `Score: ${score}`;
    setStatus("You win! Press R to play again.");
  }

  world.cameraX = Math.max(0, Math.min(player.x - canvas.width * 0.4, world.width - canvas.width));
}

function updateEnemies() {
  if (!player.alive || finished) return;

  for (const enemy of enemies) {
    if (!enemy.alive) continue;

    enemy.x += enemy.dir * enemy.speed;
    if (enemy.x <= enemy.minX || enemy.x + enemy.w >= enemy.maxX) enemy.dir *= -1;

    if (!rectsOverlap(player, enemy)) continue;

    const stomp = player.vy > 1 && player.y + player.h - player.vy <= enemy.y + 6;
    if (stomp) {
      enemy.alive = false;
      player.vy = -9;
      score += 20;
      scoreEl.textContent = `Score: ${score}`;
    } else {
      player.alive = false;
      setStatus("You got hit! Press R to retry.");
    }
  }
}

function updateCoins() {
  if (!player.alive || finished) return;

  for (const coin of coins) {
    if (coin.taken) continue;
    const hit =
      player.x < coin.x + coin.r &&
      player.x + player.w > coin.x - coin.r &&
      player.y < coin.y + coin.r &&
      player.y + player.h > coin.y - coin.r;
    if (hit) {
      coin.taken = true;
      score += 10;
      scoreEl.textContent = `Score: ${score}`;
    }
  }
}

function drawBackground() {
  ctx.fillStyle = "#78d4ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const hillOffset = world.cameraX * 0.3;
  ctx.fillStyle = "#69b85d";
  for (let i = -1; i < 9; i++) {
    const x = i * 260 - (hillOffset % 260);
    ctx.beginPath();
    ctx.moveTo(x, world.floorY + 10);
    ctx.quadraticCurveTo(x + 130, 230, x + 260, world.floorY + 10);
    ctx.fill();
  }
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - world.cameraX;
    ctx.fillStyle = platform.type === "ground" ? "#a46b2a" : "#cb7a35";
    ctx.fillRect(x, platform.y, platform.w, platform.h);

    ctx.strokeStyle = "#8e4a16";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, platform.y, platform.w, platform.h);
  }
}

function drawPlayer() {
  const x = player.x - world.cameraX;
  ctx.fillStyle = player.alive ? "#d72222" : "#6f6f6f";
  ctx.fillRect(x, player.y, player.w, player.h);

  ctx.fillStyle = "#f7c18a";
  ctx.fillRect(x + 8, player.y + 8, 20, 16);

  ctx.fillStyle = "#163457";
  ctx.fillRect(x + 6, player.y + 28, 24, 18);
}

function drawEnemies() {
  for (const enemy of enemies) {
    if (!enemy.alive) continue;
    const x = enemy.x - world.cameraX;

    ctx.fillStyle = "#7d4a25";
    ctx.fillRect(x, enemy.y, enemy.w, enemy.h);

    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 6, enemy.y + 8, 8, 8);
    ctx.fillRect(x + 18, enemy.y + 8, 8, 8);
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.taken) continue;
    const x = coin.x - world.cameraX;

    ctx.fillStyle = "#ffda36";
    ctx.beginPath();
    ctx.arc(x, coin.y, coin.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#da9f00";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawGoal() {
  const flagX = world.width - 80 - world.cameraX;
  ctx.fillStyle = "#c7c7c7";
  ctx.fillRect(flagX, 160, 8, 305);

  ctx.fillStyle = "#4adb65";
  ctx.beginPath();
  ctx.moveTo(flagX + 8, 170);
  ctx.lineTo(flagX + 80, 200);
  ctx.lineTo(flagX + 8, 230);
  ctx.closePath();
  ctx.fill();
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawGoal();
  drawCoins();
  drawEnemies();
  drawPlayer();
}

function tick() {
  updatePlayer();
  updateEnemies();
  updateCoins();
  draw();
  requestAnimationFrame(tick);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "a" || key === "arrowleft") keys.left = true;
  if (key === "d" || key === "arrowright") keys.right = true;
  if (key === "w" || key === " " || key === "arrowup") keys.jump = true;
  if (key === "r") resetGame();
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (key === "a" || key === "arrowleft") keys.left = false;
  if (key === "d" || key === "arrowright") keys.right = false;
  if (key === "w" || key === " " || key === "arrowup") keys.jump = false;
});

resetGame();
requestAnimationFrame(tick);
