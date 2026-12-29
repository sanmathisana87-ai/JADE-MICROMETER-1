"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const startPanel = document.getElementById("startPanel");
const endPanel = document.getElementById("endPanel");
const endEyebrow = document.getElementById("endEyebrow");
const endTitle = document.getElementById("endTitle");
const endMessage = document.getElementById("endMessage");
const endScore = document.getElementById("endScore");
const endBonus = document.getElementById("endBonus");
const restartLevelButton = document.getElementById("restartLevelButton");
const nextLevelButton = document.getElementById("nextLevelButton");
const startButton = document.getElementById("startButton");
const instructionsButton = document.getElementById("instructionsButton");
const instructionsPanel = document.getElementById("instructionsPanel");
const tutorialTip = document.getElementById("tutorialTip");
const closeInstructions = document.getElementById("closeInstructions");
const levelCards = document.querySelectorAll(".level-card");
const crystalCount = document.getElementById("crystalCount");
const tokenCount = document.getElementById("tokenCount");
const weightStatus = document.getElementById("weightStatus");
const statusText = document.getElementById("statusText");
const hudLevel = document.getElementById("hudLevel");
const hudScore = document.getElementById("hudScore");
const hudTimer = document.getElementById("hudTimer");
const hudTokens = document.getElementById("hudTokens");
const hudCalibration = document.getElementById("hudCalibration");
const hudObjective = document.getElementById("hudObjective");
const hudProgress = document.getElementById("hudProgress");
const hudProgressText = document.getElementById("hudProgressText");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const LEVEL_TIME_LIMITS = [0, 180, 240, 210];
const SCORE_REWARDS = {
  crystal: 100,
  token: 150,
  bridge: 250,
  objective: 300,
  mission: 500,
  timePerSecond: 10
};
const keys = {};
const touchKeyButtons = document.querySelectorAll("[data-touch-key]");
const touchNodeButtons = document.querySelectorAll("[data-node]");
const FIXED_STEP_MS = 1000 / 60;
const MAX_FRAME_DELTA_MS = 100;
let jumpPressed = false;
let dialDragging = false;
let previousDialAngle = null;
let lastFrameTimestamp = null;
let simulationAccumulator = 0;

const player = {
  x: 470,
  y: 298,
  w: 32,
  h: 42,
  vx: 0,
  vy: 0,
  speed: 4.1,
  jumpForce: 11,
  grounded: false,
  facing: 1
};

const level1Platforms = [
  { x: 0, y: 488, w: 190, h: 52 },
  { x: 130, y: 488, w: 300, h: 12, kind: "bridge", assemblyIndex: 0, nodeIndex: 0, alignedX: 190, alignedWidth: 240 },
  { x: 430, y: 488, w: 190, h: 52 },
  { x: 560, y: 488, w: 270, h: 12, kind: "bridge", assemblyIndex: 0, nodeIndex: 1, alignedX: 620, alignedWidth: 210 },
  { x: 830, y: 488, w: 130, h: 52 },
  { x: 0, y: 400, w: 130, h: 22 },
  { x: 48, y: 300, w: 86, h: 22 },
  { x: 430, y: 340, w: 190, h: 22 },
  { x: 850, y: 410, w: 110, h: 22, kind: "lift", assemblyIndex: 0, nodeIndex: 1, restX: 850, restY: 410, alignedX: 850, alignedY: 382 },
  { x: 850, y: 315, w: 110, h: 22 }
];
const level2Platforms = [
  { x: 0, y: 488, w: 160, h: 52 },
  { x: 160, y: 488, w: 120, h: 12, kind: "bridge", assemblyIndex: 0, nodeIndex: 0, alignedX: 160, alignedWidth: 120 },
  { x: 280, y: 488, w: 120, h: 12, kind: "bridge", assemblyIndex: 0, nodeIndex: 1, alignedX: 280, alignedWidth: 120 },
  { x: 400, y: 488, w: 260, h: 52 },
  { x: 660, y: 488, w: 100, h: 12, kind: "bridge", assemblyIndex: 1, nodeIndex: 0, alignedX: 660, alignedWidth: 100 },
  { x: 760, y: 488, w: 100, h: 12, kind: "bridge", assemblyIndex: 1, nodeIndex: 1, alignedX: 760, alignedWidth: 100 },
  { x: 860, y: 488, w: 100, h: 52 },
  { x: 0, y: 400, w: 104, h: 22 },
  { x: 56, y: 310, w: 82, h: 22 },
  { x: 400, y: 340, w: 260, h: 22 },
  { x: 420, y: 420, w: 82, h: 18 },
  { x: 566, y: 420, w: 78, h: 18 },
  { x: 860, y: 410, w: 100, h: 22, kind: "lift", assemblyIndex: 1, nodeIndex: 1, restX: 860, restY: 410, alignedX: 860, alignedY: 382 },
  { x: 860, y: 315, w: 100, h: 22 }
];
let platforms = level1Platforms.map((platform) => ({ ...platform }));
let bridgePlatforms = platforms.filter((platform) => platform.kind === "bridge");

const crystals = [
  { x: 80, homeX: 80, y: 356, windLeft: 8, windRight: 150, vx: 0, atEdge: false, collected: false, phase: 0 },
  { x: 112, homeX: 112, y: 356, windLeft: 8, windRight: 150, vx: 0, atEdge: false, collected: false, phase: 1.2 },
  { x: 485, homeX: 485, y: 294, windLeft: 430, windRight: 620, vx: 0, atEdge: false, collected: false, phase: 2.4 },
  { x: 875, homeX: 875, y: 365, windLeft: 868, windRight: 952, vx: 0, atEdge: false, collected: false, phase: 3.6 },
  { x: 900, homeX: 900, y: 260, windLeft: 868, windRight: 952, vx: 0, atEdge: false, collected: false, phase: 4.8 }
];
let activeCrystals = [crystals[0], crystals[2], crystals[4]];

const tokens = [
  { x: 55, homeX: 55, y: 380, left: 18, right: 110, vx: 0, collected: false, phase: 0 },
  { x: 520, homeX: 520, y: 320, left: 448, right: 602, vx: 0, collected: false, phase: 1.7 },
  { x: 890, homeX: 890, y: 390, left: 870, right: 944, vx: 0, collected: false, phase: 3.1 },
  { x: 96, homeX: 96, y: 290, left: 62, right: 128, vx: 0, collected: false, phase: 0.8 },
  { x: 455, homeX: 455, y: 320, left: 412, right: 648, vx: 0, collected: false, phase: 2.4 },
  { x: 635, homeX: 635, y: 320, left: 412, right: 648, vx: 0, collected: false, phase: 4.1 },
  { x: 900, homeX: 900, y: 295, left: 870, right: 950, vx: 0, collected: false, phase: 5.2 }
];
let activeTokens = tokens.slice(0, 3);

const marbles = [];
const counterweights = [
  { x: 145, y: 488, w: 32, h: 20, triggered: false },
  { x: 925, y: 488, w: 32, h: 20, triggered: false }
];
const level2Counterweights = [
  { x: 220, y: 488, w: 34, h: 24, phaseOffset: 0, assemblyIndex: 0, nodeIndex: 0, state: "stable", seconds: 0 },
  { x: 340, y: 488, w: 34, h: 24, phaseOffset: 45, assemblyIndex: 0, nodeIndex: 1, state: "stable", seconds: 0 },
  { x: 700, y: 488, w: 34, h: 24, phaseOffset: 90, assemblyIndex: 1, nodeIndex: 0, state: "stable", seconds: 0 },
  { x: 800, y: 488, w: 34, h: 24, phaseOffset: 135, assemblyIndex: 1, nodeIndex: 1, state: "stable", seconds: 0 }
];

const micrometer = {
  x: 560,
  y: 340,
  label: "A",
  requiredRotation: Math.PI * 4,
  alignmentTarget: 0.5,
  alignmentTolerance: 0.015,
  nodes: [
    { label: "WEST", offsetX: -22, rotation: 0, locked: false },
    { label: "EAST", offsetX: 22, rotation: 0, locked: false }
  ],
};
const secondMicrometer = {
  x: 595,
  y: 340,
  label: "B",
  requiredRotation: Math.PI * 4,
  alignmentTarget: 0.5,
  alignmentTolerance: 0.015,
  nodes: [
    { label: "UPPER", offsetX: -22, rotation: 0, locked: false },
    { label: "LOWER", offsetX: 22, rotation: 0, locked: false }
  ]
};
let activeAssemblies = [micrometer];
let selectedAssemblyIndex = 0;
let selectedNodeIndex = 0;

const enemy = {
  x: 850,
  y: 448,
  w: 36,
  h: 40,
  minX: 840,
  maxX: 920,
  vx: 1.35
};

const gate = { x: 870, y: 198, w: 58, h: 92 };
const particles = [];
let running = false;
let won = false;
let lost = false;
let lossReason = "SIGNAL LOST";
let frame = 0;
let runFrames = 0;
let score = 0;
let completionBonus = 0;
let selectedLevel = 1;
const windState = {
  active: false,
  warning: false,
  direction: 1,
  progress: 0
};
const weightCycle = {
  duration: 600,
  warningAt: 300,
  unstableAt: 480
};

function rectsOverlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y;
}

function segmentIntersectsAabb(x0, y0, x1, y1, left, top, right, bottom) {
  let entry = 0;
  let exit = 1;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const axes = [
    [x0, dx, left, right],
    [y0, dy, top, bottom]
  ];

  for (const [origin, delta, min, max] of axes) {
    if (Math.abs(delta) < 0.000001) {
      if (origin < min || origin > max) return false;
      continue;
    }

    let first = (min - origin) / delta;
    let second = (max - origin) / delta;
    if (first > second) [first, second] = [second, first];
    entry = Math.max(entry, first);
    exit = Math.min(exit, second);
    if (entry > exit) return false;
  }

  return exit >= 0 && entry <= 1;
}

function circleHitsRect(circle, rect) {
  const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy < circle.radius * circle.radius;
}

function sweptCircleHitsPlayer(circle, previousPlayerX, previousPlayerY) {
  const radius = circle.radius;
  return segmentIntersectsAabb(
    circle.previousX - previousPlayerX,
    circle.previousY - previousPlayerY,
    circle.x - player.x,
    circle.y - player.y,
    -radius,
    -radius,
    player.w + radius,
    player.h + radius
  );
}

function sweptRectsOverlap(moving, previousX, previousY, target, targetPreviousX, targetPreviousY) {
  const startX = previousX - targetPreviousX;
  const startY = previousY - targetPreviousY;
  const endX = moving.x - target.x;
  const endY = moving.y - target.y;
  return segmentIntersectsAabb(
    startX,
    startY,
    endX,
    endY,
    -moving.w,
    -moving.h,
    target.w,
    target.h
  );
}

function resetGame() {
  Object.keys(keys).forEach((key) => {
    keys[key] = false;
  });
  jumpPressed = false;
  dialDragging = false;
  previousDialAngle = null;
  simulationAccumulator = 0;
  platforms = (selectedLevel === 1 ? level1Platforms : level2Platforms)
    .map((platform) => ({ ...platform }));
  bridgePlatforms = platforms.filter((platform) => platform.kind === "bridge");
  activeAssemblies = selectedLevel === 1
    ? [micrometer]
    : [micrometer, secondMicrometer];
  micrometer.x = selectedLevel === 1 ? 560 : 455;
  secondMicrometer.x = 620;
  activeAssemblies.forEach((assembly) => {
    assembly.nodes.forEach((node, index) => {
      node.offsetX = selectedLevel === 1 ? (index === 0 ? -22 : 22) : (index === 0 ? -35 : 35);
    });
  });
  Object.assign(player, {
    x: selectedLevel === 1 ? 470 : 420,
    y: 298,
    vx: 0,
    vy: 0,
    grounded: false,
    facing: 1
  });
  enemy.x = selectedLevel === 1 ? 850 : 885;
  enemy.vx = selectedLevel === 1 ? 1.1 : selectedLevel === 2 ? 1.55 : 2.05;
  crystals.forEach((crystal) => {
    crystal.collected = false;
    crystal.x = crystal.homeX;
    crystal.vx = 0;
    crystal.atEdge = false;
  });
  activeCrystals = selectedLevel === 1
    ? [crystals[0], crystals[2], crystals[4]]
    : crystals;
  activeTokens = selectedLevel === 1 ? tokens.slice(0, 3) : tokens;
  tokens.forEach((token) => {
    token.x = token.homeX;
    token.vx = 0;
    token.collected = false;
  });
  activeAssemblies.forEach((assembly) => {
    assembly.nodes.forEach((node) => {
      node.rotation = 0;
      node.locked = false;
    });
  });
  updateMechanismPlatforms();
  selectedAssemblyIndex = 0;
  selectedNodeIndex = 0;
  marbles.length = 0;
  counterweights.forEach((weight) => {
    weight.triggered = false;
  });
  level2Counterweights.forEach((weight) => {
    weight.state = "stable";
    weight.seconds = 0;
  });
  particles.length = 0;
  won = false;
  lost = false;
  lossReason = "SIGNAL LOST";
  frame = 0;
  runFrames = 0;
  score = 0;
  completionBonus = 0;
  windState.active = false;
  windState.warning = false;
  windState.direction = 1;
  windState.progress = 0;
  running = true;
  endPanel.hidden = true;
  startPanel.classList.add("hidden");
  statusText.textContent = "RUN ACTIVE";
  crystalCount.textContent = "0 / " + activeCrystals.length;
  tokenCount.textContent = "0 / " + activeTokens.length;
  weightStatus.textContent = selectedLevel === 1 ? "0 / 2 SAFE" : "4 ARMED";
  updateLevel2Counterweights();
  updateTutorialTip();
  updateHud();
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

function isPlayerNearMicrometer(assembly = activeAssemblies[selectedAssemblyIndex], nodeIndex = null) {
  const playerCenterX = player.x + player.w / 2;
  const playerCenterY = player.y + player.h / 2;
  const node = nodeIndex === null ? null : assembly.nodes[nodeIndex];
  const targetX = node ? assembly.x + node.offsetX : assembly.x;
  const targetY = node ? assembly.y - 42 : assembly.y - 40;
  const reach = node ? (selectedLevel === 2 ? 32 : 56) : 88;
  return Math.hypot(
    playerCenterX - targetX,
    playerCenterY - targetY
  ) < reach;
}

function allCrystalsCollected() {
  return activeCrystals.every((crystal) => crystal.collected);
}

function allTokensCollected() {
  return activeTokens.every((token) => token.collected);
}

function updateHud() {
  const assembliesForLevel = selectedLevel === 1
    ? [micrometer]
    : [micrometer, secondMicrometer];
  const allLevelAssembliesCalibrated = assembliesForLevel.every((assembly) =>
    assembly.nodes.every((node) => node.locked)
  );
  const nodes = assembliesForLevel.flatMap((assembly) => assembly.nodes);
  const calibratedCount = nodes.filter((node) => node.locked).length;
  const collectedCrystals = activeCrystals.filter((crystal) => crystal.collected).length;
  const collectedTokens = activeTokens.filter((token) => token.collected).length;
  const totalGoals = nodes.length + activeCrystals.length + activeTokens.length + 1;
  const completedGoals = calibratedCount + collectedCrystals + collectedTokens + (won ? 1 : 0);
  const percent = Math.floor(completedGoals / totalGoals * 100);
  const timeLimit = LEVEL_TIME_LIMITS[selectedLevel] || LEVEL_TIME_LIMITS[3];
  const remainingSeconds = Math.ceil(Math.max(0, timeLimit - runFrames / 60));
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const levelNames = ["Garden Primer", "Dual Assembly", "Imperial"];

  hudLevel.textContent = String(selectedLevel).padStart(2, "0") + " · " +
    (levelNames[selectedLevel - 1] || "Imperial");
  hudScore.textContent = String(score).padStart(6, "0");
  hudTimer.textContent = String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");
  hudTimer.classList.toggle("timer-warning", remainingSeconds <= 30 && remainingSeconds > 10 && running);
  hudTimer.classList.toggle("timer-critical", remainingSeconds <= 10 && running);
  hudTokens.textContent = collectedTokens + " / " + activeTokens.length;
  hudCalibration.textContent = assembliesForLevel.map((assembly) => {
    const locked = assembly.nodes.filter((node) => node.locked).length;
    return assembly.label + " " + locked + "/" + assembly.nodes.length;
  }).join(" · ");
  hudProgress.max = totalGoals;
  hudProgress.value = completedGoals;
  hudProgressText.textContent = percent + "%";

  hudObjective.textContent = !allLevelAssembliesCalibrated
    ? "Calibrate every micrometer node"
    : !allCrystalsCollected()
      ? "Collect every jade crystal"
      : !allTokensCollected()
        ? "Secure every wind token"
        : won
          ? "Relay reached — stage clear"
          : "Reach the relay; avoid active hazards";
}

function showEndScreen() {
  const levelName = ["", "Garden Primer", "Dual Assembly", "Imperial"][selectedLevel] || "Imperial";
  endPanel.dataset.result = won ? "victory" : "game-over";
  endScore.textContent = "FINAL SCORE  " + String(score).padStart(6, "0");

  if (won) {
    const finalLevel = selectedLevel === 3;
    endEyebrow.textContent = finalLevel ? "CAMPAIGN COMPLETE" : "LEVEL CLEARED";
    endTitle.textContent = finalLevel ? "VICTORY" : "LEVEL " + selectedLevel + " CLEAR";
    endMessage.textContent = finalLevel
      ? "All three imperial garden stages are complete."
      : levelName + " complete. Continue to the next terrace.";
    endBonus.textContent = "COMPLETION BONUS  +" + completionBonus;
    endBonus.hidden = false;
    nextLevelButton.hidden = finalLevel;
    if (!finalLevel) {
      nextLevelButton.textContent = "LEVEL " + String(selectedLevel + 1).padStart(2, "0") + "  →";
    }
    restartLevelButton.textContent = finalLevel ? "RESTART CAMPAIGN" : "RESTART LEVEL";
  } else {
    endEyebrow.textContent = "MISSION FAILED";
    endTitle.textContent = "GAME OVER";
    endMessage.textContent = {
      "TIME EXPIRED": "The countdown reached zero.",
      "MARBLE IMPACT": "A rolling marble disrupted the calibration.",
      "COUNTERWEIGHT CRACKED": "A cracked counterweight was activated.",
      "NODE SHOCKWAVE": "An unstable counterweight struck the micrometer node.",
      "SIGNAL LOST": "You fell or collided with a guardian."
    }[lossReason] || lossReason;
    endBonus.hidden = true;
    nextLevelButton.hidden = true;
    restartLevelButton.textContent = "RETRY LEVEL";
  }

  endPanel.hidden = false;
  (won && selectedLevel < 3 ? nextLevelButton : restartLevelButton).focus();
}

function isShieldingFromWind(targetX, targetY) {
  if (!windState.active) return false;
  const playerCenterX = player.x + player.w / 2;
  const playerCenterY = player.y + player.h / 2;
  return Math.abs(playerCenterY - targetY) < 54 &&
    (windState.direction > 0
      ? playerCenterX < targetX && targetX - playerCenterX < 62
      : playerCenterX > targetX && playerCenterX - targetX < 62);
}

function allAssembliesCalibrated() {
  return activeAssemblies.every((assembly) => assembly.nodes.every((node) => node.locked));
}

function updateWind() {
  const period = selectedLevel === 1 ? 720 : selectedLevel === 2 ? 520 : 400;
  const gustDuration = 120;
  const warningDuration = 90;
  const cycle = frame % period;
  const gustStart = period - gustDuration;
  const gustNumber = Math.floor(frame / period);

  windState.direction = gustNumber % 2 === 0 ? 1 : -1;
  windState.warning = cycle >= gustStart - warningDuration && cycle < gustStart;
  windState.active = cycle >= gustStart;
  windState.progress = windState.active ? (cycle - gustStart) / gustDuration : 0;

  for (const crystal of activeCrystals) {
    if (crystal.collected) continue;
    if (windState.active) {
      crystal.vx = Math.max(-1.7, Math.min(1.7, crystal.vx + windState.direction * 0.055));
    } else {
      crystal.vx *= 0.94;
    }

    crystal.x += crystal.vx;
    const leftLimit = crystal.windLeft + 8;
    const rightLimit = crystal.windRight - 8;
    if (crystal.x <= leftLimit || crystal.x >= rightLimit) {
      crystal.x = Math.max(leftLimit, Math.min(rightLimit, crystal.x));
      crystal.vx = 0;
    }
    crystal.atEdge = crystal.x <= leftLimit + 2 || crystal.x >= rightLimit - 2;
  }

  for (const token of activeTokens) {
    if (token.collected) continue;
    const tokenIsShielded = isShieldingFromWind(token.x, token.y);
    if (windState.active && !tokenIsShielded) {
      token.vx = Math.max(-2.4, Math.min(2.4, token.vx + windState.direction * 0.075));
    } else {
      token.vx += (token.homeX - token.x) * 0.002;
      token.vx *= tokenIsShielded ? 0.72 : 0.94;
    }

    token.x += token.vx;
    if (token.x <= token.left || token.x >= token.right) {
      token.x = Math.max(token.left, Math.min(token.right, token.x));
      token.vx *= -0.48;
    }
  }

}

function updateLevel2Counterweights() {
  if (selectedLevel !== 2) return;

  let warningCount = 0;
  let unstableCount = 0;
  for (const weight of level2Counterweights) {
    const phase = (frame + weight.phaseOffset) % weightCycle.duration;
    if (phase >= weightCycle.unstableAt) {
      weight.state = "unstable";
      weight.seconds = Math.ceil((weightCycle.duration - phase) / 60);
      unstableCount += 1;
    } else if (phase >= weightCycle.warningAt) {
      weight.state = "warning";
      weight.seconds = Math.ceil((weightCycle.unstableAt - phase) / 60);
      warningCount += 1;
    } else {
      weight.state = "stable";
      weight.seconds = Math.ceil((weightCycle.warningAt - phase) / 60);
    }
  }

  weightStatus.textContent = unstableCount > 0
    ? unstableCount + " UNSTABLE"
    : warningCount > 0
      ? warningCount + " COUNTING DOWN"
      : level2Counterweights.length + " ARMED";
}

function updateTutorialTip() {
  if (!running) {
    tutorialTip.hidden = true;
    return;
  }

  if (selectedLevel === 2) {
    const urgentWeight = level2Counterweights.find((weight) =>
      weight.state === "unstable" ||
      (weight.state === "warning" && weight.seconds <= 2)
    );
    if (urgentWeight) {
      const assembly = activeAssemblies[urgentWeight.assemblyIndex];
      const node = assembly.nodes[urgentWeight.nodeIndex];
      tutorialTip.textContent = urgentWeight.state === "unstable"
        ? "UNSTABLE COUNTERWEIGHT · EVACUATE " + assembly.label + " / " + node.label + " NOW. Reposition to another node!"
        : "COUNTERWEIGHT WARNING · " + urgentWeight.seconds + "s to instability at " +
          assembly.label + " / " + node.label + ". Move to another node!";
    } else {
      tutorialTip.textContent = allAssembliesCalibrated()
        ? "ADVANCED ROUTE · Cross four bridge spans, collect every crystal and wind token, and time your moves between counterweight cycles."
        : "TWO TABLETS · Select each numbered node and move close to its dial. Calibrate at the gold 50% mark; advance to the next node before its counterweight falls.";
    }
    tutorialTip.hidden = false;
    return;
  }

  if (selectedLevel !== 1) {
    tutorialTip.hidden = true;
    return;
  }

  let message;
  if (!micrometer.nodes[0].locked) {
    message = "STEP 1/4 · WEST NODE: Press 1, then hold E/Q or drag its dial. Stop at the gold 50% tick to lock the west bridge.";
  } else if (!micrometer.nodes[1].locked) {
    message = "STEP 2/4 · EAST NODE: Press 2 and turn its screw-thimble to the gold 50% tick. Each node aligns one bridge.";
  } else if (!allCrystalsCollected() || !allTokensCollected()) {
    const gustMessage = windState.active
      ? "GUST " + (windState.direction > 0 ? "RIGHT" : "LEFT") + " — tokens drift; stand upwind to shield them."
      : windState.warning
        ? "WIND BUILDING — collect nearby tokens or shelter them from the gust."
        : "Collect every light token; stand between an approaching gust and a token to shield it.";
    message = "STEP 3/4 · " + gustMessage + " Watch the wind gauge and marble timing.";
  } else {
    message = "STEP 4/4 · CLEAN RUN: All tokens secured. Reach the east relay with counterweights untouched.";
  }

  tutorialTip.textContent = message;
  tutorialTip.hidden = false;
}

function applyMicrometerRotation(
  amount,
  nodeIndex = selectedNodeIndex,
  assembly = activeAssemblies[selectedAssemblyIndex]
) {
  const node = assembly.nodes[nodeIndex];
  if (!running || !node || !isPlayerNearMicrometer(assembly, nodeIndex) || node.locked || amount === 0) {
    return;
  }

  node.rotation = Math.max(
    0,
    Math.min(assembly.requiredRotation, node.rotation + amount)
  );

  const progress = node.rotation / assembly.requiredRotation;
  if (Math.abs(progress - assembly.alignmentTarget) <= assembly.alignmentTolerance) {
    node.rotation = assembly.requiredRotation * assembly.alignmentTarget;
    node.locked = true;
    score += SCORE_REWARDS.bridge;
    updateMechanismPlatforms();
    const allCalibrated = allAssembliesCalibrated();
    statusText.textContent = assembly.label + " / " + node.label + " BRIDGE CALIBRATED";
    burst(assembly.x + node.offsetX, assembly.y - 39, "#70ffc1", 18);
    if (allCalibrated) {
      statusText.textContent = "ALL BRIDGES CALIBRATED";
      spawnBridgeMarbles();
      burst(assembly.x, assembly.y - 40, "#70ffc1", 32);
    } else {
      for (let nextAssembly = 0; nextAssembly < activeAssemblies.length; nextAssembly += 1) {
        const nextNode = activeAssemblies[nextAssembly].nodes.findIndex((item) => !item.locked);
        if (nextNode < 0) continue;
        selectedAssemblyIndex = nextAssembly;
        selectedNodeIndex = nextNode;
        statusText.textContent = "REPOSITION TO " + activeAssemblies[nextAssembly].label +
          " / " + activeAssemblies[nextAssembly].nodes[nextNode].label;
        break;
      }
    }
  } else {
    const alignment = Math.floor(node.rotation / assembly.requiredRotation * 100);
    statusText.textContent = node.label + " NODE " + alignment + "% — TARGET 50%";
  }
}

function updateMechanismPlatforms() {
  for (const platform of platforms) {
    if (platform.kind === "bridge") {
      const assembly = activeAssemblies[platform.assemblyIndex || 0];
      const node = assembly.nodes[platform.nodeIndex];
      const progress = node.rotation / assembly.requiredRotation;
      const bridgeOffset = (progress - assembly.alignmentTarget) * 60;
      platform.x = platform.alignedX + bridgeOffset;
      platform.w = platform.alignedWidth - bridgeOffset;
      platform.enabled = node.locked;
    } else if (platform.kind === "lift") {
      const assembly = activeAssemblies[platform.assemblyIndex || 0];
      const node = assembly.nodes[platform.nodeIndex];
      const progress = node.rotation / assembly.requiredRotation;
      const liftProgress = Math.max(
        0,
        1 - Math.abs(progress - assembly.alignmentTarget) / assembly.alignmentTarget
      );
      platform.x = platform.restX + (platform.alignedX - platform.restX) * liftProgress;
      platform.y = platform.restY + (platform.alignedY - platform.restY) * liftProgress;
    }
  }
}

function spawnBridgeMarbles() {
  marbles.length = 0;

  bridgePlatforms.forEach((bridge, bridgeIndex) => {
    const radius = 13;
    const speed = selectedLevel === 1 ? 2.2 : selectedLevel === 2 ? 2.8 : 3.2;
    const firstMarble = {
        bridgeIndex,
        x: bridge.x + radius + 14,
        y: bridge.y - radius,
        previousX: bridge.x + radius + 14,
        previousY: bridge.y - radius,
        radius,
        vx: speed,
        vy: 0,
        angle: 0
      };
    marbles.push(firstMarble);

    if (selectedLevel !== 1) {
      marbles.push({
        bridgeIndex,
        x: bridge.x + bridge.w - radius - 14,
        y: bridge.y - radius,
        previousX: bridge.x + bridge.w - radius - 14,
        previousY: bridge.y - radius,
        radius,
        vx: -speed * 0.82,
        vy: 0,
        angle: 0
      });
    }
  });
}

function updateMarbles() {
  for (const marble of marbles) {
    const bridge = bridgePlatforms[marble.bridgeIndex];
    const minX = bridge.x + marble.radius;
    const maxX = bridge.x + bridge.w - marble.radius;

    marble.previousX = marble.x;
    marble.previousY = marble.y;
    marble.vy = Math.min(marble.vy + 0.42, 8);
    marble.y += marble.vy;
    if (marble.y + marble.radius >= bridge.y) {
      marble.y = bridge.y - marble.radius;
      marble.vy = marble.vy > 1.5 ? -marble.vy * 0.12 : 0;
    }

    marble.x += marble.vx;
    marble.vx *= 0.999;
    if (marble.x < minX || marble.x > maxX) {
      marble.x = Math.max(minX, Math.min(maxX, marble.x));
      marble.vx *= -0.92;
      marble.vy = -1.2;
    }
    marble.angle += marble.vx / marble.radius;
  }

  for (let i = 0; i < marbles.length; i += 1) {
    for (let j = i + 1; j < marbles.length; j += 1) {
      const first = marbles[i];
      const second = marbles[j];
      if (first.bridgeIndex !== second.bridgeIndex) continue;

      const distance = Math.abs(second.x - first.x);
      const minimumDistance = first.radius + second.radius;
      if (distance >= minimumDistance) continue;

      const direction = second.x >= first.x ? 1 : -1;
      const overlap = minimumDistance - distance;
      first.x -= direction * overlap / 2;
      second.x += direction * overlap / 2;
      if ((second.vx - first.vx) * direction < 0) {
        const velocity = first.vx;
        first.vx = second.vx * 0.88;
        second.vx = velocity * 0.88;
      }
    }
  }
}

function update() {
  if (!running) return;

  frame += 1;
  runFrames += 1;
  const timeLimit = LEVEL_TIME_LIMITS[selectedLevel] || LEVEL_TIME_LIMITS[3];
  if (runFrames >= timeLimit * 60) {
    runFrames = timeLimit * 60;
    lost = true;
    running = false;
    lossReason = "TIME EXPIRED";
    statusText.textContent = lossReason;
    updateHud();
    showEndScreen();
    return;
  }
  const previousPlayerX = player.x;
  const previousPlayerY = player.y;
  updateWind();
  updateLevel2Counterweights();
  updateMechanismPlatforms();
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
  if (windState.active && player.y + player.h < HEIGHT - 8) {
    const isShelteringToken = activeTokens.some((token) =>
      !token.collected && isShieldingFromWind(token.x, token.y)
    );
    player.vx += windState.direction * (isShelteringToken ? 0.12 : 0.34);
  }

  if (jumpPressed && player.grounded) {
    player.vy = -player.jumpForce;
    player.grounded = false;
  }
  jumpPressed = false;

  player.vy += 0.58;
  player.vy = Math.min(player.vy, 14);

  const previousX = player.x;
  player.x += player.vx;
  player.x = Math.max(0, Math.min(WIDTH - player.w, player.x));

  for (const platform of platforms) {
    if (platform.kind === "bridge" && !platform.enabled) continue;
    const overlapsVertically = player.y < platform.y + platform.h &&
      player.y + player.h > platform.y;
    if (!overlapsVertically) continue;

    if (player.vx > 0 && previousX + player.w <= platform.x &&
        player.x + player.w > platform.x) {
      player.x = platform.x - player.w;
      player.vx = 0;
    } else if (player.vx < 0 && previousX >= platform.x + platform.w &&
        player.x < platform.x + platform.w) {
      player.x = platform.x + platform.w;
      player.vx = 0;
    }
  }

  player.y += player.vy;
  player.grounded = false;

  for (const platform of platforms) {
    if (platform.kind === "bridge" && !platform.enabled) continue;
    const overlapsHorizontally = player.x < platform.x + platform.w &&
      player.x + player.w > platform.x;
    if (!overlapsHorizontally) continue;

    if (player.vy >= 0 && previousPlayerY + player.h <= platform.y &&
        player.y + player.h >= platform.y) {
      player.y = platform.y - player.h;
      player.vy = 0;
      player.grounded = true;
    } else if (player.vy < 0 && previousPlayerY >= platform.y + platform.h &&
        player.y <= platform.y + platform.h) {
      player.y = platform.y + platform.h;
      player.vy = 0;
    }
  }

  const previousEnemyX = enemy.x;
  const previousEnemyY = enemy.y;
  if (selectedLevel > 1) {
    enemy.x += enemy.vx;
    if (enemy.x <= enemy.minX || enemy.x >= enemy.maxX) {
      enemy.vx *= -1;
    }
  }

  for (const crystal of activeCrystals) {
    if (!crystal.collected) {
      const bob = Math.sin(frame * 0.06 + crystal.phase) * 5;
      if (circleHitsRect({ x: crystal.x, y: crystal.y + bob, radius: 12 }, player)) {
        crystal.collected = true;
        score += SCORE_REWARDS.crystal;
        burst(crystal.x, crystal.y + bob, "#70ffc1", 16);
        const collected = activeCrystals.filter((item) => item.collected).length;
        crystalCount.textContent = collected + " / " + activeCrystals.length;
        statusText.textContent = collected === activeCrystals.length ? "ALL CRYSTALS FOUND" : "CRYSTAL ACQUIRED";
      }
    }
  }

  for (const token of activeTokens) {
    if (token.collected) continue;
    const bob = Math.sin(frame * 0.055 + token.phase) * 4;
    if (circleHitsRect({ x: token.x, y: token.y + bob, radius: 10 }, player)) {
      token.collected = true;
      token.vx = 0;
      score += SCORE_REWARDS.token;
      burst(token.x, token.y + bob, "#f3d990", 12);
      const collectedTokens = activeTokens.filter((item) => item.collected).length;
      tokenCount.textContent = collectedTokens + " / " + activeTokens.length;
      statusText.textContent = collectedTokens === activeTokens.length
        ? "ALL LIGHT TOKENS SECURED"
        : "TOKEN SECURED";
    }
  }

  const selectedAssembly = activeAssemblies[selectedAssemblyIndex];
  const nearMicrometer = isPlayerNearMicrometer(selectedAssembly);

  if (nearMicrometer && !allAssembliesCalibrated()) {
    const selectedNode = selectedAssembly.nodes[selectedNodeIndex];
    if (!isPlayerNearMicrometer(selectedAssembly, selectedNodeIndex)) {
      statusText.textContent = "MOVE CLOSER TO " + selectedNode.label + " NODE";
    } else if (selectedNode.locked) {
      statusText.textContent = selectedNode.label + " NODE LOCKED — SELECT ANOTHER NODE";
    } else if (keys.KeyE) {
      applyMicrometerRotation(0.12);
    } else if (keys.KeyQ) {
      applyMicrometerRotation(-0.12);
    } else {
      const alignment = Math.floor(selectedNode.rotation / selectedAssembly.requiredRotation * 100);
      statusText.textContent = selectedAssembly.label + " / " + selectedNode.label +
        " " + alignment + "% — TARGET 50%";
    }
  }

  if (allAssembliesCalibrated()) {
    updateMarbles();
    if (marbles.some((marble) =>
      circleHitsRect(marble, player) ||
      sweptCircleHitsPlayer(marble, previousPlayerX, previousPlayerY)
    )) {
      lost = true;
      running = false;
      lossReason = "MARBLE IMPACT";
      statusText.textContent = lossReason;
      burst(player.x + player.w / 2, player.y + player.h / 2, "#9effd1", 24);
    }
  }

  if (selectedLevel === 1 && running) {
    for (const weight of counterweights) {
      const hitbox = { x: weight.x, y: weight.y - weight.h, w: weight.w, h: weight.h };
      if (!weight.triggered && (
        rectsOverlap(player, hitbox) ||
        sweptRectsOverlap(player, previousPlayerX, previousPlayerY, hitbox, hitbox.x, hitbox.y)
      )) {
        weight.triggered = true;
        lost = true;
        running = false;
        lossReason = "COUNTERWEIGHT CRACKED";
        statusText.textContent = lossReason;
        const triggeredCount = counterweights.filter((item) => item.triggered).length;
        weightStatus.textContent = triggeredCount + " / " + counterweights.length + " TRIGGERED";
        burst(weight.x + weight.w / 2, weight.y - weight.h / 2, "#e1b678", 22);
        break;
      }
    }
  }

  if (selectedLevel === 2 && running) {
    for (const weight of level2Counterweights) {
      const hitbox = { x: weight.x, y: weight.y - weight.h, w: weight.w, h: weight.h };
      const linkedAssembly = activeAssemblies[weight.assemblyIndex];
      const playerAtLinkedNode = isPlayerNearMicrometer(linkedAssembly, weight.nodeIndex);
      if (weight.state === "unstable" &&
          (rectsOverlap(player, hitbox) ||
            sweptRectsOverlap(player, previousPlayerX, previousPlayerY, hitbox, hitbox.x, hitbox.y) ||
            playerAtLinkedNode)) {
        lost = true;
        running = false;
        lossReason = "NODE SHOCKWAVE";
        statusText.textContent = lossReason;
        burst(weight.x + weight.w / 2, weight.y - weight.h / 2, "#ff8068", 26);
        break;
      }
    }
  }

  if (selectedLevel > 1 && (
    rectsOverlap(player, enemy) ||
    sweptRectsOverlap(player, previousPlayerX, previousPlayerY, enemy, previousEnemyX, previousEnemyY)
  )) {
    lost = true;
    running = false;
    lossReason = "SIGNAL LOST";
    burst(player.x + player.w / 2, player.y + player.h / 2, "#ff6b78", 24);
    statusText.textContent = "SIGNAL LOST";
  }

  if (player.y > HEIGHT + 80) {
    lost = true;
    running = false;
    lossReason = "SIGNAL LOST";
    statusText.textContent = "SIGNAL LOST";
  }

  if (running && rectsOverlap(player, gate)) {
    const cleanRun = selectedLevel !== 1 || counterweights.every((weight) => !weight.triggered);
    if (allAssembliesCalibrated() && allCrystalsCollected() && allTokensCollected() && cleanRun) {
      won = true;
      running = false;
      const remainingSeconds = Math.floor(Math.max(0, timeLimit * 60 - runFrames) / 60);
      completionBonus = SCORE_REWARDS.mission + SCORE_REWARDS.objective +
        remainingSeconds * SCORE_REWARDS.timePerSecond;
      score += completionBonus;
      burst(gate.x + gate.w / 2, gate.y + gate.h / 2, "#70ffc1", 40);
      statusText.textContent = "MISSION COMPLETE · +" + completionBonus;
    } else {
      statusText.textContent = !allAssembliesCalibrated()
        ? "ALIGN THE BRIDGES FIRST"
        : !allCrystalsCollected()
          ? "FIND ALL JADE CRYSTALS"
          : !allTokensCollected()
            ? "SECURE ALL WIND TOKENS"
            : "REACH THE RELAY CLEAN";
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
  updateTutorialTip();
  if (frame % 6 === 0 || !running) updateHud();
  if (won || lost) showEndScreen();
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#0d3228");
  gradient.addColorStop(0.48, "#1b4d3b");
  gradient.addColorStop(0.75, "#2d644d");
  gradient.addColorStop(1, "#112c23");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgba(185, 255, 225, 0.65)";
  ctx.beginPath();
  ctx.arc(790, 86, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(13, 50, 40, 0.18)";
  ctx.beginPath();
  ctx.arc(780, 78, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#173b31";
  ctx.beginPath();
  ctx.moveTo(0, 410);
  ctx.lineTo(0, 330);
  ctx.lineTo(110, 220);
  ctx.lineTo(210, 340);
  ctx.lineTo(330, 188);
  ctx.lineTo(470, 340);
  ctx.lineTo(620, 205);
  ctx.lineTo(760, 340);
  ctx.lineTo(880, 230);
  ctx.lineTo(960, 320);
  ctx.lineTo(960, 488);
  ctx.lineTo(0, 488);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#225744";
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.lineTo(130, 300);
  ctx.lineTo(260, 405);
  ctx.lineTo(410, 290);
  ctx.lineTo(580, 405);
  ctx.lineTo(750, 275);
  ctx.lineTo(960, 390);
  ctx.lineTo(960, 488);
  ctx.lineTo(0, 488);
  ctx.closePath();
  ctx.fill();

  drawImperialPavilion();
  drawMoonGate();
  drawGardenTerraces();
  drawGardenPlants();
}

function drawImperialPavilion() {
  ctx.save();
  ctx.translate(35, 88);

  ctx.fillStyle = "#1b3b32";
  ctx.fillRect(18, 92, 154, 90);
  ctx.fillStyle = "#9b9b75";
  ctx.fillRect(10, 178, 170, 8);

  ctx.fillStyle = "#9eaa91";
  ctx.fillRect(35, 112, 15, 66);
  ctx.fillRect(140, 112, 15, 66);
  ctx.fillRect(72, 112, 12, 66);
  ctx.fillRect(106, 112, 12, 66);

  ctx.fillStyle = "#0b211b";
  ctx.beginPath();
  ctx.moveTo(0, 94);
  ctx.lineTo(95, 36);
  ctx.lineTo(190, 94);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#17372d";
  ctx.beginPath();
  ctx.moveTo(18, 90);
  ctx.quadraticCurveTo(95, 18, 172, 90);
  ctx.quadraticCurveTo(95, 64, 18, 90);
  ctx.fill();

  ctx.fillStyle = "#b18b55";
  ctx.fillRect(86, 42, 18, 8);
  ctx.fillRect(91, 50, 8, 18);
  ctx.restore();
}

function drawMoonGate() {
  ctx.save();
  ctx.translate(595, 250);
  ctx.fillStyle = "#6f7764";
  ctx.fillRect(0, 32, 150, 12);
  ctx.fillRect(0, 44, 150, 15);
  ctx.fillRect(18, 59, 12, 94);
  ctx.fillRect(120, 59, 12, 94);

  ctx.fillStyle = "#1a3a30";
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.quadraticCurveTo(75, -18, 150, 32);
  ctx.lineTo(150, 42);
  ctx.quadraticCurveTo(75, 2, 0, 42);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(185, 255, 225, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(75, 151, 48, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawGardenTerraces() {
  const water = ctx.createLinearGradient(0, 480, 0, HEIGHT);
  water.addColorStop(0, "#286853");
  water.addColorStop(1, "#102b25");
  ctx.fillStyle = water;
  ctx.fillRect(0, 480, WIDTH, HEIGHT - 480);

  ctx.strokeStyle = "rgba(185, 255, 225, 0.25)";
  ctx.lineWidth = 2;
  const gaps = selectedLevel === 1
    ? [[190, 430], [620, 830]]
    : [[160, 400], [660, 860]];
  for (const [left, right] of gaps) {
    for (let y = 500; y < HEIGHT; y += 15) {
      const ripple = Math.sin(frame * 0.035 + y * 0.07) * 5;
      ctx.beginPath();
      ctx.moveTo(left + 10 + ripple, y);
      ctx.quadraticCurveTo((left + right) / 2 + ripple, y - 4, right - 10 + ripple, y);
      ctx.stroke();
    }
  }

  ctx.fillStyle = "rgba(5, 21, 16, 0.28)";
  for (const [left, right] of gaps) {
    ctx.fillRect(left - 1, 489, right - left + 2, 7);
  }
}

function drawGardenPlants() {
  const plants = [
    [110, 488, 1],
    [150, 488, 0.8],
    [500, 488, 1.15],
    [555, 488, 0.75],
    [865, 488, 1],
    [925, 488, 0.82],
    [105, 400, 0.62],
    [520, 340, 0.58],
    [900, 410, 0.6],
    [520, 245, 0.55]
  ];

  for (const [x, y, scale] of plants) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#2f6a50";
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(i * 7, -18 - Math.abs(i) * 2, 8, 21, i * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#8fc7a5";
    ctx.fillRect(-2, -25, 4, 26);
    ctx.restore();
  }

  ctx.fillStyle = "#101d19";
  ctx.fillRect(8, 380, 7, 58);
  ctx.fillRect(24, 380, 7, 58);
  ctx.fillStyle = "#70907d";
  ctx.beginPath();
  ctx.moveTo(12, 380);
  ctx.lineTo(6, 367);
  ctx.lineTo(30, 367);
  ctx.lineTo(24, 380);
  ctx.closePath();
  ctx.fill();
}

function drawPlatforms() {
  for (const platform of platforms) {
    if (platform.kind === "bridge") {
      ctx.save();
      ctx.globalAlpha = platform.enabled ? 1 : 0.68;
      ctx.fillStyle = "#4a6655";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
      ctx.fillStyle = "#a0a486";
      ctx.fillRect(platform.x, platform.y, platform.w, 4);
      ctx.fillStyle = "#263f36";
      for (let x = platform.x + 6; x < platform.x + platform.w; x += 14) {
        ctx.fillRect(x, platform.y + 4, 3, platform.h - 4);
      }
      ctx.fillStyle = "#c3b78b";
      ctx.fillRect(platform.x, platform.y, 4, platform.h);
      ctx.fillRect(platform.x + platform.w - 4, platform.y, 4, platform.h);
      ctx.strokeStyle = platform.enabled ? "#70ffc1" : "#d6b46e";
      ctx.lineWidth = 2;
      ctx.setLineDash(platform.enabled ? [] : [6, 4]);
      ctx.strokeRect(platform.x + 1, platform.y + 1, platform.w - 2, platform.h - 2);
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      ctx.fillStyle = "#40594a";
      ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
      ctx.fillStyle = "#a2a58b";
      ctx.fillRect(platform.x, platform.y, platform.w, 4);
      ctx.fillStyle = "#68745f";
      ctx.fillRect(platform.x, platform.y + 4, platform.w, 3);
      ctx.fillStyle = "rgba(17, 39, 30, 0.46)";
      ctx.fillRect(platform.x, platform.y + 7, platform.w, Math.max(0, platform.h - 7));
      ctx.fillStyle = "rgba(203, 197, 151, 0.5)";
      for (let x = platform.x + 36; x < platform.x + platform.w; x += 54) {
        ctx.fillRect(x, platform.y + 1, 2, Math.min(6, platform.h - 1));
      }
      if (platform.kind === "lift") {
        ctx.fillStyle = "#c3a66d";
        ctx.fillRect(platform.x + 8, platform.y + 8, 7, platform.h - 8);
        ctx.fillRect(platform.x + platform.w - 15, platform.y + 8, 7, platform.h - 8);
        ctx.fillStyle = "#b9ffe1";
        ctx.fillRect(platform.x + 8, platform.y + 7, 7, 2);
        ctx.fillRect(platform.x + platform.w - 15, platform.y + 7, 7, 2);
      }
    }
  }
}

function drawCounterweights() {
  if (selectedLevel === 2) {
    for (const weight of level2Counterweights) {
      const top = weight.y - weight.h;
      const warning = weight.state === "warning";
      const unstable = weight.state === "unstable";
      const pulse = Math.sin(frame * 0.24 + weight.phaseOffset) > 0;
      const stoneColor = unstable
        ? (pulse ? "#a5453c" : "#70352f")
        : warning
          ? (pulse ? "#947445" : "#68553a")
          : "#586352";
      const crackColor = unstable ? "#ff856e" : warning ? "#f3d28a" : "#d3bd82";

      ctx.save();
      ctx.shadowColor = unstable ? "#ff6b62" : warning ? "#e8bd67" : "rgba(5, 21, 16, 0.5)";
      ctx.shadowBlur = unstable ? 16 : warning ? 10 : 4;
      ctx.fillStyle = stoneColor;
      ctx.fillRect(weight.x, top + 5, weight.w, weight.h - 5);
      ctx.fillStyle = warning || unstable ? crackColor : "#a09d80";
      ctx.beginPath();
      ctx.moveTo(weight.x, top + 5);
      ctx.lineTo(weight.x + 5, top);
      ctx.lineTo(weight.x + weight.w - 5, top);
      ctx.lineTo(weight.x + weight.w, top + 5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = crackColor;
      ctx.lineWidth = unstable ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(weight.x + 16, top + 1);
      ctx.lineTo(weight.x + 11, top + 8);
      ctx.lineTo(weight.x + 19, top + 12);
      ctx.lineTo(weight.x + 14, top + weight.h - 2);
      ctx.stroke();

      if (warning || unstable) {
        const label = unstable ? "FALLING" : weight.seconds + "s";
        ctx.font = "bold 8px Consolas, monospace";
        const labelWidth = Math.max(30, ctx.measureText(label).width + 8);
        ctx.fillStyle = unstable ? "#54211e" : "#3d3424";
        ctx.fillRect(weight.x + weight.w / 2 - labelWidth / 2, top - 16, labelWidth, 13);
        ctx.strokeStyle = crackColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(weight.x + weight.w / 2 - labelWidth / 2, top - 16, labelWidth, 13);
        ctx.fillStyle = "#fff2d5";
        ctx.textAlign = "center";
        ctx.fillText(label, weight.x + weight.w / 2, top - 7);

        ctx.strokeStyle = unstable
          ? "rgba(255, 105, 87, 0.55)"
          : "rgba(243, 210, 138, 0.38)";
        ctx.beginPath();
        ctx.arc(weight.x + weight.w / 2, top + weight.h / 2, 25 + (warning ? (weight.seconds % 2) * 2 : 4), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    return;
  }

  if (selectedLevel !== 1) return;

  for (const weight of counterweights) {
    const top = weight.y - weight.h;
    ctx.save();
    ctx.shadowColor = weight.triggered ? "#ff6b78" : "rgba(5, 21, 16, 0.6)";
    ctx.shadowBlur = weight.triggered ? 12 : 4;
    ctx.fillStyle = weight.triggered ? "#622f2e" : "#586352";
    ctx.fillRect(weight.x, top + 4, weight.w, weight.h - 4);
    ctx.fillStyle = weight.triggered ? "#a34d46" : "#9b987b";
    ctx.beginPath();
    ctx.moveTo(weight.x, top + 5);
    ctx.lineTo(weight.x + 5, top);
    ctx.lineTo(weight.x + weight.w - 5, top);
    ctx.lineTo(weight.x + weight.w, top + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = weight.triggered ? "#ff6b78" : "#e0bd79";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(weight.x + 15, top + 1);
    ctx.lineTo(weight.x + 11, top + 7);
    ctx.lineTo(weight.x + 19, top + 10);
    ctx.lineTo(weight.x + 14, top + 17);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWindIndicators() {
  const showStreaks = windState.active || windState.warning;
  if (showStreaks) {
    ctx.save();
    ctx.strokeStyle = windState.active
      ? "rgba(191, 255, 228, 0.42)"
      : "rgba(234, 214, 157, 0.22)";
    ctx.lineWidth = windState.active ? 2 : 1;
    for (let i = 0; i < 14; i += 1) {
      const span = WIDTH + 60;
      const movingX = ((frame * windState.direction * (windState.active ? 3 : 1) + i * 83) % span + span) % span;
      const x = windState.direction > 0 ? movingX - 30 : WIDTH - movingX + 30;
      const y = 54 + (i * 37) % 390;
      const length = 12 + (i % 4) * 5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + windState.direction * length, y - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  const panelX = WIDTH - 204;
  const panelY = 12;
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 14, 0.86)";
  ctx.fillRect(panelX, panelY, 190, 34);
  ctx.strokeStyle = windState.active
    ? "#e7c477"
    : windState.warning
      ? "rgba(231, 196, 119, 0.8)"
      : "rgba(112, 255, 193, 0.48)";
  ctx.strokeRect(panelX, panelY, 190, 34);
  ctx.fillStyle = windState.active ? "#f1d38e" : windState.warning ? "#e7c477" : "#b9ffe1";
  ctx.font = "bold 10px Consolas, monospace";
  ctx.textAlign = "left";
  const windLabel = windState.active
    ? "GUSTING"
    : windState.warning
      ? "WIND BUILDING"
      : "WIND CALM";
  ctx.fillText(windLabel, panelX + 9, panelY + 14);
  ctx.textAlign = "right";
  ctx.fillText(
    windState.direction > 0 ? ">> EAST" : "WEST <<",
    panelX + 180,
    panelY + 14
  );
  ctx.fillStyle = "rgba(185, 255, 225, 0.2)";
  ctx.fillRect(panelX + 9, panelY + 23, 172, 4);
  if (windState.active) {
    ctx.fillStyle = "#e7c477";
    ctx.fillRect(panelX + 9, panelY + 23, 172 * (1 - windState.progress), 4);
  } else if (windState.warning) {
    ctx.fillStyle = "#e7c477";
    ctx.fillRect(panelX + 9, panelY + 23, 172, 4);
  }
  ctx.restore();
}

function drawMicrometer() {
  activeAssemblies.forEach((assembly, assemblyIndex) => {
    ctx.save();
    const assemblyLocked = assembly.nodes.every((node) => node.locked);
    ctx.shadowColor = assemblyLocked ? "#70ffc1" : "rgba(5, 21, 16, 0.55)";
    ctx.shadowBlur = assemblyLocked ? 18 : 7;
    ctx.translate(assembly.x, assembly.y);

    ctx.fillStyle = "#263c31";
    ctx.fillRect(-61, -10, 122, 11);
    ctx.fillStyle = "#c3a66d";
    ctx.fillRect(-61, -10, 122, 3);
    ctx.fillStyle = "#355c48";
    ctx.fillRect(-54, -7, 108, 7);
    ctx.fillStyle = "#173f31";
    ctx.fillRect(-56, -78, 112, 65);
    ctx.strokeStyle = "#a0c6a0";
    ctx.lineWidth = 2;
    ctx.strokeRect(-56, -78, 112, 65);
    ctx.strokeStyle = "rgba(214, 180, 110, 0.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-51, -73, 102, 55);

    assembly.nodes.forEach((node, nodeIndex) => {
      const centerX = node.offsetX;
      const centerY = -42;
      const progress = node.rotation / assembly.requiredRotation;
      const linkedWeight = selectedLevel === 2
        ? level2Counterweights.find((weight) =>
          weight.assemblyIndex === assemblyIndex && weight.nodeIndex === nodeIndex)
        : null;
      const nodeWarning = linkedWeight &&
        (linkedWeight.state === "warning" || linkedWeight.state === "unstable");
      const nodeAlertColor = linkedWeight && linkedWeight.state === "unstable"
        ? "#ff705f"
        : "#f3d28a";

      ctx.fillStyle = "#c3a66d";
      ctx.fillRect(centerX - 18, -69, 36, 3);
      ctx.fillRect(centerX - 4, -26, 8, 14);
      ctx.fillStyle = "#7c9b7b";
      ctx.fillRect(centerX - 7, -29, 14, 5);

      ctx.fillStyle = "#a98e57";
      ctx.beginPath();
      ctx.arc(centerX, centerY, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = node.locked ? "#287c59" : "#274a3b";
      ctx.beginPath();
      ctx.arc(centerX, centerY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = assemblyIndex === selectedAssemblyIndex && nodeIndex === selectedNodeIndex
        ? "#efffe1"
        : "#77937a";
      ctx.lineWidth = assemblyIndex === selectedAssemblyIndex && nodeIndex === selectedNodeIndex ? 2 : 1;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 13, 0, Math.PI * 2);
      ctx.stroke();
      if (nodeWarning) {
        ctx.strokeStyle = nodeAlertColor;
        ctx.lineWidth = linkedWeight.state === "unstable" ? 3 : 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 20 + (linkedWeight.state === "unstable" ? Math.sin(frame * 0.2) * 2 : 0), 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(node.rotation);
      ctx.strokeStyle = node.locked ? "#70ffc1" : "#c4a565";
      ctx.lineWidth = 2;
      for (let tick = 0; tick < 12; tick += 1) {
        const angle = tick * Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
        ctx.lineTo(Math.cos(angle) * (tick % 3 === 0 ? 12 : 10), Math.sin(angle) * (tick % 3 === 0 ? 12 : 10));
        ctx.stroke();
      }
      ctx.strokeStyle = "#f5e3a4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -9);
      ctx.stroke();
      ctx.fillStyle = "#f5e3a4";
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = node.locked ? "#70ffc1" : "#e7dba9";
      ctx.font = "bold 7px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(node.label, centerX, -73);
      ctx.fillStyle = "#b9ffe1";
      ctx.font = "7px Consolas, monospace";
      ctx.fillText(Math.floor(progress * 100) + "%", centerX, -15);
      if (nodeWarning) {
        ctx.fillStyle = nodeAlertColor;
        ctx.font = "bold 7px Consolas, monospace";
        ctx.fillText(
          linkedWeight.state === "unstable" ? "EVACUATE" : linkedWeight.seconds + "s TO FALL",
          centerX,
          1
        );
      }
    });

    ctx.fillStyle = "#e7dba9";
    ctx.font = "bold 7px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("JADE TABLET / " + assembly.label, 0, -83);
    ctx.restore();
  });
}

function drawMicrometerPrompt() {
  if (!running) return;
  const assembly = activeAssemblies[selectedAssemblyIndex];
  if (!isPlayerNearMicrometer(assembly)) return;

  ctx.save();
  ctx.font = "bold 10px Consolas, monospace";
  ctx.textAlign = "center";
  const promptWidth = 226;
  const promptX = assembly.x - promptWidth / 2;
  const promptY = assembly.y - 137;
  ctx.fillStyle = "rgba(5, 21, 16, 0.9)";
  ctx.fillRect(promptX, promptY, promptWidth, 67);
  const assemblyLocked = assembly.nodes.every((node) => node.locked);
  ctx.strokeStyle = assemblyLocked ? "#70ffc1" : "rgba(112, 255, 193, 0.75)";
  ctx.strokeRect(promptX, promptY, promptWidth, 67);
  ctx.fillStyle = "#b9ffe1";
  ctx.fillText(
    assemblyLocked
      ? "ASSEMBLY " + assembly.label + " CALIBRATED"
      : "ASSEMBLY " + assembly.label + " • NODE TARGET 50%",
    assembly.x,
    promptY + 13
  );

  assembly.nodes.forEach((node, index) => {
    const rowY = promptY + 22 + index * 13;
    const progress = node.rotation / assembly.requiredRotation;
    ctx.fillStyle = index === selectedNodeIndex ? "#f5e3a4" : "#91bbaa";
    ctx.textAlign = "left";
    ctx.fillText((index + 1) + " " + node.label, promptX + 8, rowY + 5);
    ctx.textAlign = "right";
    ctx.fillStyle = node.locked ? "#70ffc1" : "#b9ffe1";
    ctx.fillText(node.locked ? "LOCKED" : Math.floor(progress * 100) + "%", promptX + promptWidth - 8, rowY + 5);
    const barX = promptX + 70;
    const barWidth = 82;
    ctx.fillStyle = "rgba(185, 255, 225, 0.22)";
    ctx.fillRect(barX, rowY + 1, barWidth, 4);
    ctx.fillStyle = node.locked ? "#70ffc1" : "#4fbf91";
    ctx.fillRect(barX, rowY + 1, barWidth * progress, 4);
    ctx.fillStyle = "#f5e3a4";
    ctx.fillRect(barX + barWidth * assembly.alignmentTarget - 1, rowY - 1, 2, 8);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#b9ffe1";
  ctx.fillText(
    activeAssemblies.length > 1
      ? "TAB ASSEMBLY  •  1/2 NODE  •  E/Q OR DRAG"
      : "1/2 NODE  •  E/Q TURN  •  DRAG DIAL",
    assembly.x,
    promptY + 63
  );
  ctx.restore();
}

function drawMarbles() {
  for (const marble of marbles) {
    ctx.save();
    ctx.translate(marble.x, marble.y);

    ctx.fillStyle = "rgba(2, 12, 9, 0.35)";
    ctx.beginPath();
    ctx.ellipse(0, marble.radius + 3, marble.radius * 1.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(marble.angle);
    const jadeGlass = ctx.createRadialGradient(
      -marble.radius * 0.38,
      -marble.radius * 0.48,
      1,
      0,
      0,
      marble.radius
    );
    jadeGlass.addColorStop(0, "#efffe1");
    jadeGlass.addColorStop(0.22, "#8fffd0");
    jadeGlass.addColorStop(0.62, "#2bba82");
    jadeGlass.addColorStop(1, "#104b39");
    ctx.fillStyle = jadeGlass;
    ctx.shadowColor = "#70ffc1";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, marble.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, marble.radius - 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = "rgba(239, 255, 225, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, marble.radius * 0.4, marble.radius * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(6, 57, 42, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 0, marble.radius * 0.76, marble.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(255, 255, 235, 0.78)";
    ctx.beginPath();
    ctx.ellipse(-marble.radius * 0.38, -marble.radius * 0.42, 3, 2, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCrystals() {
  for (const crystal of activeCrystals) {
    if (crystal.collected) continue;
    const bob = Math.sin(frame * 0.06 + crystal.phase) * 5;
    ctx.save();
    ctx.translate(crystal.x, crystal.y + bob);
    if (crystal.atEdge) {
      const pulse = 18 + Math.sin(frame * 0.12 + crystal.phase) * 2;
      ctx.strokeStyle = "rgba(231, 196, 119, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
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

function drawTokens() {
  for (const token of activeTokens) {
    if (token.collected) continue;
    const bob = Math.sin(frame * 0.055 + token.phase) * 4;
    const nearEdge = token.x <= token.left + 8 || token.x >= token.right - 8;
    ctx.save();
    ctx.translate(token.x, token.y + bob);

    if (windState.active) {
      ctx.strokeStyle = "rgba(241, 211, 142, 0.7)";
      ctx.lineWidth = 1;
      for (let streak = 0; streak < 2; streak += 1) {
        const streakY = (streak - 0.5) * 5;
        ctx.beginPath();
        ctx.moveTo(-windState.direction * 15, streakY);
        ctx.lineTo(-windState.direction * 7, streakY);
        ctx.stroke();
      }
    }

    if (nearEdge) {
      ctx.strokeStyle = "rgba(255, 188, 112, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 15 + Math.sin(frame * 0.12) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(Math.sin(frame * 0.035 + token.phase) * 0.12);
    ctx.shadowColor = "#f3d990";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f3d990";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, -5);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 12);
    ctx.lineTo(-7, 7);
    ctx.lineTo(-8, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff2c3";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#8f6c3e";
    ctx.fillRect(-1, -7, 2, 13);
    ctx.restore();
  }
}

function drawGate() {
  const unlocked = allAssembliesCalibrated() &&
    allCrystalsCollected() &&
    allTokensCollected();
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
  ctx.shadowColor = "rgba(5, 21, 16, 0.45)";
  ctx.shadowBlur = 5;
  ctx.fillStyle = "#17372d";
  ctx.fillRect(4, 35, 11, 7);
  ctx.fillRect(19, 35, 11, 7);

  ctx.shadowColor = "#70ffc1";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#3e8767";
  ctx.beginPath();
  ctx.moveTo(8, 17);
  ctx.lineTo(24, 17);
  ctx.lineTo(29, 36);
  ctx.lineTo(3, 36);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#c3a66d";
  ctx.fillRect(8, 17, 16, 3);
  ctx.fillRect(14, 21, 4, 14);

  ctx.fillStyle = "#e2bf91";
  ctx.fillRect(10, 5, 13, 13);
  ctx.fillStyle = "#18372d";
  ctx.fillRect(20, 9, 3, 3);

  ctx.fillStyle = "#b9e4c8";
  ctx.beginPath();
  ctx.moveTo(5, 7);
  ctx.lineTo(11, 0);
  ctx.lineTo(24, 0);
  ctx.lineTo(29, 7);
  ctx.lineTo(25, 10);
  ctx.lineTo(9, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#d7b76d";
  ctx.fillRect(10, 8, 15, 3);

  ctx.fillStyle = "#d9b97a";
  ctx.fillRect(1, 21, 7, 11);
  ctx.fillRect(24, 21, 7, 11);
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

function draw() {
  drawBackground();
  drawPlatforms();
  drawCounterweights();
  drawWindIndicators();
  drawMicrometer();
  drawGate();
  drawCrystals();
  drawTokens();
  if (selectedLevel > 1) drawEnemy();
  drawPlayer();
  drawMarbles();
  drawMicrometerPrompt();
  drawParticles();
}

function loop() {
function loop(timestamp) {
  if (lastFrameTimestamp === null) lastFrameTimestamp = timestamp;
  const elapsed = Math.min(timestamp - lastFrameTimestamp, MAX_FRAME_DELTA_MS);
  lastFrameTimestamp = timestamp;
  simulationAccumulator += elapsed;

  while (simulationAccumulator >= FIXED_STEP_MS) {
    update();
    simulationAccumulator -= FIXED_STEP_MS;
  }

  draw();
  requestAnimationFrame(loop);
}

function selectNode(index) {
  selectedNodeIndex = index;
  if (running) {
    const assembly = activeAssemblies[selectedAssemblyIndex];
    statusText.textContent = "SELECTED " + assembly.label + " / " +
      assembly.nodes[selectedNodeIndex].label + " NODE";
  }
}

window.addEventListener("keydown", (event) => {
  const controlledKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW", "KeyR", "Tab"];
  if (controlledKeys.includes(event.code)) event.preventDefault();
  if (!event.repeat && ["ArrowUp", "Space", "KeyW"].includes(event.code)) {
    jumpPressed = true;
  }
  keys[event.code] = true;

  if (event.code === "KeyR") {
    resetGame();
  }
  if (event.code === "Digit1" || event.code === "Digit2") {
    selectNode(Number(event.code.slice(-1)) - 1);
  }
  if (event.code === "Tab" && running && !dialDragging && activeAssemblies.length > 1) {
    event.preventDefault();
    selectedAssemblyIndex = (selectedAssemblyIndex + 1) % activeAssemblies.length;
    const assembly = activeAssemblies[selectedAssemblyIndex];
    statusText.textContent = "SELECTED ASSEMBLY " + assembly.label;
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

window.addEventListener("blur", () => {
  Object.keys(keys).forEach((key) => {
    keys[key] = false;
  });
  jumpPressed = false;
});

touchKeyButtons.forEach((button) => {
  const key = button.dataset.touchKey;
  const releaseKey = () => {
    keys[key] = false;
  };

  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    keys[key] = true;
    if (key === "Space") jumpPressed = true;
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointerup", releaseKey);
  button.addEventListener("pointercancel", releaseKey);
  button.addEventListener("lostpointercapture", releaseKey);
});

touchNodeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectNode(Number(button.dataset.node));
  });
});

startButton.addEventListener("click", resetGame);
restartLevelButton.addEventListener("click", () => {
  if (won && selectedLevel === 3) {
    selectedLevel = 1;
    levelCards.forEach((card) => {
      card.classList.toggle("active", Number(card.dataset.level) === selectedLevel);
    });
  }
  resetGame();
});
nextLevelButton.addEventListener("click", () => {
  if (selectedLevel >= 3) return;
  const carriedScore = score;
  selectedLevel += 1;
  levelCards.forEach((card) => {
    card.classList.toggle("active", Number(card.dataset.level) === selectedLevel);
  });
  resetGame();
  score = carriedScore;
  updateHud();
});

function getCanvasPoint(event) {
  const bounds = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * WIDTH / bounds.width,
    y: (event.clientY - bounds.top) * HEIGHT / bounds.height
  };
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !running || allAssembliesCalibrated()) return;
  const point = getCanvasPoint(event);
  let selectedDial = null;
  activeAssemblies.some((assembly, assemblyIndex) => assembly.nodes.some((node, nodeIndex) => {
    const dialX = assembly.x + node.offsetX;
    const dialY = assembly.y - 42;
    if (Math.hypot(point.x - dialX, point.y - dialY) <= 19) {
      selectedDial = { assemblyIndex, nodeIndex };
      return true;
    }
    return false;
  }));
  if (!selectedDial) return;

  const assembly = activeAssemblies[selectedDial.assemblyIndex];
  if (!isPlayerNearMicrometer(assembly, selectedDial.nodeIndex)) {
    statusText.textContent = "MOVE CLOSER TO THE SELECTED NODE";
    return;
  }

  selectedAssemblyIndex = selectedDial.assemblyIndex;
  selectedNodeIndex = selectedDial.nodeIndex;
  const node = assembly.nodes[selectedNodeIndex];
  if (node.locked) {
    statusText.textContent = node.label + " NODE ALREADY CALIBRATED";
    return;
  }
  dialDragging = true;
  previousDialAngle = Math.atan2(
    point.y - (assembly.y - 42),
    point.x - (assembly.x + node.offsetX)
  );
  canvas.setPointerCapture(event.pointerId);
  event.preventDefault();
});

canvas.addEventListener("pointermove", (event) => {
  const point = getCanvasPoint(event);
  if (!dialDragging) {
    const overDial = activeAssemblies.some((assembly) =>
      assembly.nodes.some((node) =>
        Math.hypot(
          point.x - (assembly.x + node.offsetX),
          point.y - (assembly.y - 42)
        ) <= 19
      )
    );
    canvas.style.cursor = overDial
      ? "grab"
      : "default";
    return;
  }

  const assembly = activeAssemblies[selectedAssemblyIndex];
  const node = assembly.nodes[selectedNodeIndex];
  const angle = Math.atan2(
    point.y - (assembly.y - 42),
    point.x - (assembly.x + node.offsetX)
  );
  let delta = angle - previousDialAngle;

  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  previousDialAngle = angle;
  applyMicrometerRotation(delta);
});

function stopDialDrag(event) {
  if (!dialDragging) return;
  dialDragging = false;
  previousDialAngle = null;
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }
}

canvas.addEventListener("pointerup", stopDialDrag);
canvas.addEventListener("pointercancel", stopDialDrag);

instructionsButton.addEventListener("click", () => {
  instructionsPanel.hidden = false;
});

closeInstructions.addEventListener("click", () => {
  instructionsPanel.hidden = true;
});

levelCards.forEach((card) => {
  card.addEventListener("click", () => {
    levelCards.forEach((item) => item.classList.remove("active"));
    card.classList.add("active");
    selectedLevel = Number(card.dataset.level);
    activeAssemblies = selectedLevel === 1
      ? [micrometer]
      : [micrometer, secondMicrometer];
    activeCrystals = selectedLevel === 1
      ? [crystals[0], crystals[2], crystals[4]]
      : crystals;
    activeTokens = selectedLevel === 1 ? tokens.slice(0, 3) : tokens;
    tokens.forEach((token) => {
      token.x = token.homeX;
      token.vx = 0;
      token.collected = false;
    });
    [micrometer, secondMicrometer].forEach((assembly) => {
      assembly.nodes.forEach((node) => {
        node.rotation = 0;
        node.locked = false;
      });
    });
    score = 0;
    runFrames = 0;
    completionBonus = 0;
    won = false;
    crystalCount.textContent = "0 / " + activeCrystals.length;
    tokenCount.textContent = "0 / " + activeTokens.length;
    weightStatus.textContent = selectedLevel === 1 ? "0 / 2 SAFE" : "4 ARMED";
    statusText.textContent = "LEVEL " + card.dataset.level + " READY";
    updateHud();
  });
});

updateMechanismPlatforms();
draw();
requestAnimationFrame(loop);
