"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startPanel = document.getElementById("startPanel");
const startButton = document.getElementById("startButton");
const crystalCount = document.getElementById("crystalCount");
const statusText = document.getElementById("statusText");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const keys = {};

const player = {
  x: 64,
  y: 430,
  w: 32,
  h: 42,
  vx: 0,
  vy: 0,
  speed: 4.1,
  jumpForce: 11,
  grounded: false,
  facing: 1
};

const platforms = [
  { x: 0, y: 488, w: 960, h: 52 },
  { x: 0, y: 370, w: 190, h: 22 },
  { x: 250, y: 420, w: 150, h: 22 },
  { x: 455, y: 340, w: 170, h: 22 },
  { x: 690, y: 410, w: 150, h: 22 },
  { x: 790, y: 290, w: 170, h: 22 },
  { x: 130, y: 250, w: 155, h: 22 },
  { x: 360, y: 205, w: 150, h: 22 }
];

const crystals = [
  { x: 92, y: 326, collected: false, phase: 0 },
  { x: 312, y: 374, collected: false, phase: 1.2 },
  { x: 520, y: 294, collected: false, phase: 2.4 },
  { x: 756, y: 364, collected: false, phase: 3.6 },
  { x: 875, y: 244, collected: false, phase: 4.8 }
];

const enemy = {
  x: 700,
  y: 448,
  w: 36,
  h: 40,
  minX: 610,
  maxX: 820,
  vx: 1.35
};

const gate = { x: 870, y: 198, w: 58, h: 92 };
const particles = [];
let running = false;
let won = false;
let lost = false;
let frame = 0;

function rectsOverlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function resetGame() {
  Object.assign(player, {
    x: 64,
    y: 430,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1
  });
  enemy.x = 700;
  enemy.vx = 1.35;
  crystals.forEach((crystal) => {
    crystal.collected = false;
  });
  particles.length = 0;
  won = false;
  lost = false;
  running = true;
  startPanel.classList.add("hidden");
  statusText.textContent = "RUN ACTIVE";
  crystalCount.textContent = "0 / " + crystals.length;
}

function burst(x, y, color, amount = 12) {
  for (let i = 0; i < amount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 3;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 35 + Math.random() * 20,
      color
    });
  }
}

function update() {
  if (!running) return;

  frame += 1;
  const moveLeft = keys.ArrowLeft || keys.KeyA;
  const moveRight = keys.ArrowRight || keys.KeyD;

  if (moveLeft) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (moveRight) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.76;
  }

  if ((keys.ArrowUp || keys.KeyW || keys.Space) && player.grounded) {
    player.vy = -player.jumpForce;
    player.grounded = false;
  }

  player.vy += 0.58;
  player.vy = Math.min(player.vy, 14);

  player.x += player.vx;
  player.x = Math.max(0, Math.min(WIDTH - player.w, player.x));

  player.y += player.vy;
  player.grounded = false;

  for (const platform of platforms) {
    if (rectsOverlap(player, platform)) {
      const previousBottom = player.y - player.vy + player.h;
      if (player.vy >= 0 && previousBottom <= platform.y + 8) {
        player.y = platform.y - player.h;
        player.vy = 0;
        player.grounded = true;
      } else if (player.vy < 0 && player.y < platform.y + platform.h) {
        player.y = platform.y + platform.h;
        player.vy = 0;
      }
    }
  }

  enemy.x += enemy.vx;
  if (enemy.x <= enemy.minX || enemy.x >= enemy.maxX) {
    enemy.vx *= -1;
  }

  for (const crystal of crystals) {
    if (!crystal.collected) {
      const hitbox = { x: crystal.x - 12, y: crystal.y - 16, w: 24, h: 32 };
      if (rectsOverlap(player, hitbox)) {
        crystal.collected = true;
        burst(crystal.x, crystal.y, "#70ffc1", 16);
        const collected = crystals.filter((item) => item.collected).length;
        crystalCount.textContent = collected + " / " + crystals.length;
        statusText.textContent = collected === crystals.length ? "RELAY UNLOCKED" : "CRYSTAL ACQUIRED";
      }
    }
  }

  if (rectsOverlap(player, enemy)) {
    lost = true;
    running = false;
    burst(player.x + player.w / 2, player.y + player.h / 2, "#ff6b78", 24);
    statusText.textContent = "SIGNAL LOST";
  }

  if (player.y > HEIGHT + 80) {
    lost = true;
    running = false;
    statusText.textContent = "SIGNAL LOST";
  }

  if (rectsOverlap(player, gate)) {
    const allCollected = crystals.every((crystal) => crystal.collected);
    if (allCollected) {
      won = true;
      running = false;
      burst(gate.x + gate.w / 2, gate.y + gate.h / 2, "#70ffc1", 40);
      statusText.textContent = "MISSION COMPLETE";
    } else {
      statusText.textContent = "RELAY LOCKED";
    }
  }

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.08;
    particle.life -= 1;
    if (particle.life <= 0) particles.splice(i, 1);
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#081b17");
  gradient.addColorStop(0.62, "#0b2920");
  gradient.addColorStop(1, "#06120f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgba(112, 255, 193, 0.025)";
  for (let x = 0; x < WIDTH; x += 48) {
    ctx.fillRect(x, 0, 1, HEIGHT);
  }
  for (let y = 0; y < HEIGHT; y += 48) {
    ctx.fillRect(0, y, WIDTH, 1);
  }

  ctx.fillStyle = "rgba(112, 255, 193, 0.035)";
  ctx.beginPath();
  ctx.moveTo(0, 410);
  ctx.lineTo(180, 280);
  ctx.lineTo(350, 410);
  ctx.lineTo(520, 230);
  ctx.lineTo(700, 410);
  ctx.lineTo(960, 270);
  ctx.lineTo(960, 488);
  ctx.lineTo(0, 488);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(112, 255, 193, 0.04)";
  ctx.fillRect(38, 80, 110, 24);
  ctx.fillRect(820, 78, 95, 18);
}

function drawPlatforms() {
  for (const platform of platforms) {
    ctx.fillStyle = "#17372d";
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
    ctx.fillStyle = "#70ffc1";
    ctx.fillRect(platform.x, platform.y, platform.w, 3);
    ctx.fillStyle = "rgba(112, 255, 193, 0.12)";
    for (let x = platform.x + 8; x < platform.x + platform.w; x += 24) {
      ctx.fillRect(x, platform.y + 7, 10, 2);
    }
  }
}

function drawCrystals() {
  for (const crystal of crystals) {
    if (crystal.collected) continue;
    const bob = Math.sin(frame * 0.06 + crystal.phase) * 5;
    ctx.save();
    ctx.translate(crystal.x, crystal.y + bob);
    ctx.rotate(frame * 0.018 + crystal.phase);
    ctx.shadowColor = "#70ffc1";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#9affd0";
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawGate() {
  const unlocked = crystals.every((crystal) => crystal.collected);
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.strokeStyle = unlocked ? "#70ffc1" : "#425e54";
  ctx.lineWidth = 4;
  ctx.shadowColor = unlocked ? "#70ffc1" : "transparent";
  ctx.shadowBlur = unlocked ? 22 : 0;
  ctx.strokeRect(0, 0, gate.w, gate.h);
  ctx.fillStyle = unlocked ? "rgba(112, 255, 193, 0.14)" : "rgba(66, 94, 84, 0.18)";
  ctx.fillRect(6, 6, gate.w - 12, gate.h - 6);
  ctx.fillStyle = unlocked ? "#70ffc1" : "#526b62";
  ctx.fillRect(gate.w / 2 - 3, 18, 6, gate.h - 36);
  ctx.restore();
}

function drawEnemy() {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.fillStyle = "#9c4350";
  ctx.shadowColor = "#ff6b78";
  ctx.shadowBlur = 10;
  ctx.fillRect(3, 8, enemy.w - 6, enemy.h - 8);
  ctx.fillStyle = "#ff9aa4";
  ctx.fillRect(8, 16, 6, 5);
  ctx.fillRect(enemy.w - 14, 16, 6, 5);
  ctx.fillStyle = "#3e1820";
  ctx.fillRect(8, 30, enemy.w - 16, 3);
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + player.w / 2, player.y);
  ctx.scale(player.facing, 1);
  ctx.translate(-player.w / 2, 0);
  ctx.fillStyle = "#baffdd";
  ctx.shadowColor = "#70ffc1";
  ctx.shadowBlur = 12;
  ctx.fillRect(6, 0, 20, 8);
  ctx.fillStyle = "#8de1bd";
  ctx.fillRect(4, 8, 24, 24);
  ctx.fillStyle = "#061411";
  ctx.fillRect(20, 13, 4, 4);
  ctx.fillStyle = "#70ffc1";
  ctx.fillRect(0, 32, 10, 10);
  ctx.fillRect(22, 32, 10, 10);
  ctx.restore();
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life / 20);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 3, 3);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay() {
  if (lost || won) {
    ctx.fillStyle = "rgba(2, 10, 8, 0.72)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = "center";
    ctx.fillStyle = won ? "#70ffc1" : "#ff9aa4";
    ctx.font = "700 42px Consolas, monospace";
    ctx.fillText(won ? "MISSION COMPLETE" : "SIGNAL LOST", WIDTH / 2, HEIGHT / 2 - 12);
    ctx.fillStyle = "#caffea";
    ctx.font = "14px Consolas, monospace";
    ctx.fillText("PRESS R TO RUN AGAIN", WIDTH / 2, HEIGHT / 2 + 28);
  }
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawGate();
  drawCrystals();
  drawEnemy();
  drawPlayer();
  drawParticles();
  drawOverlay();
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const controlledKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW", "KeyR"];
  if (controlledKeys.includes(event.code)) event.preventDefault();
  keys[event.code] = true;

  if (event.code === "KeyR") {
    resetGame();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

startButton.addEventListener("click", resetGame);
draw();
loop();
