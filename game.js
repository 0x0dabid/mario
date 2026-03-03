const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const statusEl = document.getElementById("status");

const keys = { left: false, right: false, jump: false };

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
  facing: 1,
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

const pipes = [
  { x: 680, y: 385, w: 60, h: 80 },
  { x: 1460, y: 365, w: 60, h: 100 },
  { x: 2390, y: 405, w: 60, h: 60 },
  { x: 3050, y: 345, w: 70, h: 120 },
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

const clouds = [
  { x: 140, y: 90, s: 1.2 },
  { x: 500, y: 120, s: 0.9 },
  { x: 980, y: 80, s: 1.4 },
  { x: 1530, y: 100, s: 1.1 },
  { x: 2080, y: 90, s: 1.3 },
  { x: 2700, y: 110, s: 1.0 },
  { x: 3320, y: 80, s: 1.2 },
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
  player.facing = 1;
  world.cameraX = 0;
  score = 0;
  finished = false;
  coins.forEach((coin) => (coin.taken = false));
  enemies.forEach((enemy) => (enemy.alive = true));
  scoreEl.textContent = "Score: 0";
  setStatus("Running");
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function updatePlayer() {
  if (!player.alive || finished) return;

  if (keys.left) {
    player.vx -= player.speed;
    player.facing = -1;
  }
  if (keys.right) {
    player.vx += player.speed;
    player.facing = 1;
  }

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

function drawCloud(x, y, scale) {
  const w = 28 * scale;
  const h = 20 * scale;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, h);
  ctx.fillRect(x + 16 * scale, y - 10 * scale, w, h);
  ctx.fillRect(x + 34 * scale, y, w, h);
}

function drawBush(x, y) {
  ctx.fillStyle = "#2d9b31";
  ctx.beginPath();
  ctx.arc(x + 18, y, 18, Math.PI, 0);
  ctx.arc(x + 44, y - 6, 24, Math.PI, 0);
  ctx.arc(x + 74, y, 18, Math.PI, 0);
  ctx.fill();
}

function drawBrick(x, y, w, h) {
  ctx.fillStyle = "#b86a2b";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#7a3f12";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  ctx.strokeStyle = "#8f4e1a";
  for (let row = 1; row < h / 10; row++) {
    ctx.beginPath();
    ctx.moveTo(x, y + row * 10);
    ctx.lineTo(x + w, y + row * 10);
    ctx.stroke();
  }
}

function drawQuestionBlock(x, y) {
  ctx.fillStyle = "#f0b52b";
  ctx.fillRect(x, y, 20, 20);
  ctx.strokeStyle = "#af7300";
  ctx.strokeRect(x, y, 20, 20);
  ctx.fillStyle = "#7f4d00";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("?", x + 6, y + 15);
}

function drawPipe(pipe) {
  const x = pipe.x - world.cameraX;
  const { y, w, h } = pipe;
  ctx.fillStyle = "#26a530";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#3fd54b";
  ctx.fillRect(x + 6, y + 4, 8, h - 8);
  ctx.fillStyle = "#1c7a24";
  ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = "#2fc43a";
  ctx.fillRect(x - 6, y, w + 12, 14);
  ctx.strokeStyle = "#16651d";
  ctx.strokeRect(x - 6, y, w + 12, 14);
}

function drawPlayer() {
  const x = Math.floor(player.x - world.cameraX);
  const y = Math.floor(player.y);

  ctx.fillStyle = player.alive ? "#e12a2a" : "#666";
  ctx.fillRect(x + 6, y + 2, 24, 10); // hat

  ctx.fillStyle = "#f5c28f";
  ctx.fillRect(x + 8, y + 12, 20, 14); // face

  ctx.fillStyle = "#1f57b7";
  ctx.fillRect(x + 7, y + 26, 22, 18); // overalls

  ctx.fillStyle = "#7a3b1c";
  ctx.fillRect(x + 6, y + 44, 10, 4);
  ctx.fillRect(x + 20, y + 44, 10, 4);

  ctx.fillStyle = "#2a1608";
  const eyeX = player.facing === 1 ? x + 21 : x + 13;
  ctx.fillRect(eyeX, y + 16, 3, 4);
  ctx.fillRect(x + 14, y + 20, 9, 3); // mustache
}

function drawEnemy(enemy) {
  const x = Math.floor(enemy.x - world.cameraX);
  const y = Math.floor(enemy.y);
  ctx.fillStyle = "#8d4b1f";
  ctx.fillRect(x, y + 8, enemy.w, enemy.h - 8);
  ctx.fillStyle = "#6e3514";
  ctx.fillRect(x + 2, y, enemy.w - 4, 12);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x + 7, y + 12, 6, 6);
  ctx.fillRect(x + 19, y + 12, 6, 6);
  ctx.fillStyle = "#2b190b";
  ctx.fillRect(x + 8, y + 14, 2, 2);
  ctx.fillRect(x + 20, y + 14, 2, 2);
}

function drawCoin(coin) {
  const x = coin.x - world.cameraX;
  const y = coin.y;
  ctx.fillStyle = "#ffd737";
  ctx.beginPath();
  ctx.ellipse(x, y, 8, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d09d00";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fff08f";
  ctx.fillRect(x - 1, y - 6, 2, 12);
}

function drawBackground() {
  ctx.fillStyle = "#63c7ff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const parallax = world.cameraX * 0.35;
  for (const cloud of clouds) {
    const cx = cloud.x - parallax;
    drawCloud(cx, cloud.y, cloud.s);
  }

  ctx.fillStyle = "#6fbe52";
  for (let i = -1; i < 12; i++) {
    const x = i * 260 - (parallax % 260);
    ctx.beginPath();
    ctx.moveTo(x, world.floorY + 8);
    ctx.quadraticCurveTo(x + 130, 240, x + 260, world.floorY + 8);
    ctx.fill();
  }

  for (let i = -1; i < 10; i++) {
    const x = i * 370 - ((world.cameraX * 0.55) % 370);
    drawBush(x, world.floorY + 6);
  }
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - world.cameraX;
    if (platform.type === "ground") {
      ctx.fillStyle = "#b7772e";
      ctx.fillRect(x, platform.y, platform.w, platform.h);
      ctx.fillStyle = "#8f531f";
      for (let i = 0; i < platform.w; i += 24) {
        ctx.fillRect(x + i, platform.y + 14, 12, 4);
        ctx.fillRect(x + i + 10, platform.y + 34, 14, 4);
      }
    } else {
      drawBrick(x, platform.y, platform.w, platform.h);
      for (let qx = x + 24; qx < x + platform.w - 20; qx += 62) {
        drawQuestionBlock(qx, platform.y - 24);
      }
    }
  }
}

function drawGoal() {
  const flagPoleX = world.width - 80 - world.cameraX;
  ctx.fillStyle = "#d8d8d8";
  ctx.fillRect(flagPoleX, 150, 8, 315);

  ctx.fillStyle = "#2fce53";
  ctx.beginPath();
  ctx.moveTo(flagPoleX + 8, 170);
  ctx.lineTo(flagPoleX + 78, 197);
  ctx.lineTo(flagPoleX + 8, 224);
  ctx.closePath();
  ctx.fill();
}

function draw() {
  drawBackground();
  drawPlatforms();
  pipes.forEach(drawPipe);
  drawGoal();
  coins.forEach((coin) => {
    if (!coin.taken) drawCoin(coin);
  });
  enemies.forEach((enemy) => {
    if (enemy.alive) drawEnemy(enemy);
  });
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
