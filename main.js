const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Layout & UI elements
const hud = document.getElementById("hud");
const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");
const gameoverScreen = document.getElementById("gameover-screen");
const victoryScreen = document.getElementById("victory-screen");

const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resumeBtn = document.getElementById("resume-btn");
const restartBtn = document.getElementById("restart-btn");
const playAgainBtn = document.getElementById("play-again-btn");
const victoryPlayAgainBtn = document.getElementById("victory-play-again-btn");

const scoreValue = document.getElementById("score-value");
const distanceValue = document.getElementById("distance-value");
const speedValue = document.getElementById("speed-value");
const targetsValue = document.getElementById("targets-value");
const checkpointValue = document.getElementById("checkpoint-value");
const timeValue = document.getElementById("time-value");
const finalScore = document.getElementById("final-score");
const finalDistance = document.getElementById("final-distance");
const finalTime = document.getElementById("final-time");
const victoryEyebrow = document.getElementById("victory-eyebrow");
const victoryTitle = document.getElementById("victory-title");
const victorySubtitle = document.getElementById("victory-subtitle");
const victoryScore = document.getElementById("victory-score");
const victoryTime = document.getElementById("victory-time");
const victoryBonus = document.getElementById("victory-bonus");
const victoryRank = document.getElementById("victory-rank");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");

const DIFFICULTY_SPEEDS = {
  calm: 24,
  rapids: 34,
  storm: 46,
};

const DIFFICULTY_SPAWN_INTERVALS = {
  calm: 1.25,
  rapids: 0.95,
  storm: 0.7,
};

const FINISH_DISTANCES = {
  calm: 800,
  rapids: 1200,
  storm: 1600,
};

const CHECKPOINT_TIME_LIMITS = {
  calm: 15,
  rapids: 13,
  storm: 11,
};

const PAR_TIMES = {
  calm: 38,
  rapids: 40,
  storm: 42,
};

const CHECKPOINT_INTERVAL = 250;
const DIFFICULTY_CURRENT_STRENGTH = {
  calm: 45,
  rapids: 75,
  storm: 105,
};

const BANK_WIDTH = 56;

const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  boost: false,
};

const p2Keys = {
  left: false,
  right: false,
  up: false,
  down: false,
};

const gameState = {
  mode: "start", // "start" | "playing" | "paused" | "gameover" | "victory"
  difficulty: "calm",
  scrollOffset: 0,
  score: 0,
  distance: 0,
  finishDistance: FINISH_DISTANCES.calm,
  nextCheckpoint: CHECKPOINT_INTERVAL,
  checkpointTimeLeft: CHECKPOINT_TIME_LIMITS.calm,
  checkpointBannerTimer: 0,
  speedLimitActive: false,
  currentDirection: 1,
  currentFlipTimer: 3.2,
  currentShiftBannerTimer: 0,
  rainDrops: [],
  splashes: [],
  lightningAlpha: 0,
  lightningTimer: 4.0,
  lightningBolt: [],
  speed: DIFFICULTY_SPEEDS.calm,
  baseSpeed: DIFFICULTY_SPEEDS.calm,
  elapsedSeconds: 0,
  lastTimestamp: 0,
  animationFrameId: null,
  obstacles: [],
  obstacleSpawnTimer: 0,
  targets: [],
  targetsCollected: 0,
  player: {
    x: canvas.width / 2 - 40,
    y: canvas.height - 110,
    width: 32,
    height: 60,
    vx: 0,
    tilt: 0,
    color: "#06b6d4",
  },
  player2: {
    x: canvas.width / 2 + 40,
    y: canvas.height - 110,
    width: 32,
    height: 60,
    vx: 0,
    tilt: 0,
    color: "#f97316",
  },
};

function setScreen(mode) {
  gameState.mode = mode;
  startScreen.classList.toggle("hidden", mode !== "start");
  pauseScreen.classList.toggle("hidden", mode !== "paused");
  gameoverScreen.classList.toggle("hidden", mode !== "gameover");
  victoryScreen.classList.toggle("hidden", mode !== "victory");
  hud.classList.toggle("hidden", mode === "start");
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateHud() {
  scoreValue.textContent = `${Math.floor(gameState.score)}`;
  distanceValue.textContent = `${Math.floor(gameState.distance)} / ${gameState.finishDistance} m`;
  speedValue.textContent = `${Math.round(gameState.speed)} kt`;
  const tA = gameState.targets[0]?.collected ? "✓" : "○";
  const tB = gameState.targets[1]?.collected ? "✓" : "○";
  targetsValue.textContent = `A:${tA} B:${tB}`;
  checkpointValue.textContent = `${Math.max(0, gameState.checkpointTimeLeft).toFixed(1)}s`;
  timeValue.textContent = formatTime(gameState.elapsedSeconds);
}

function createTargets() {
  const d1 = Math.round(gameState.finishDistance * 0.3);
  const d2 = Math.round(gameState.finishDistance * 0.65);
  return [
    { id: "A", label: "TARGET A", targetDistance: d1, color: "#fbbf24", collected: false, xOffset: -70 },
    { id: "B", label: "TARGET B", targetDistance: d2, color: "#34d399", collected: false, xOffset: 70 },
  ];
}

function resetRun() {
  const baseSpeed = DIFFICULTY_SPEEDS[gameState.difficulty] ?? DIFFICULTY_SPEEDS.calm;
  gameState.score = 0;
  gameState.distance = 0;
  gameState.finishDistance = FINISH_DISTANCES[gameState.difficulty] ?? FINISH_DISTANCES.calm;
  gameState.nextCheckpoint = CHECKPOINT_INTERVAL;
  gameState.checkpointTimeLeft =
    CHECKPOINT_TIME_LIMITS[gameState.difficulty] ?? CHECKPOINT_TIME_LIMITS.calm;
  gameState.checkpointBannerTimer = 0;
  gameState.speedLimitActive = false;
  gameState.currentDirection = 1;
  gameState.currentFlipTimer = 3.2;
  gameState.currentShiftBannerTimer = 0;
  gameState.rainDrops = Array.from({ length: 120 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    len: 14 + Math.random() * 14,
    speed: 520 + Math.random() * 240,
  }));
  gameState.splashes = [];
  gameState.lightningAlpha = 0;
  gameState.lightningTimer = 3.5 + Math.random() * 3.5;
  gameState.lightningBolt = [];
  gameState.baseSpeed = baseSpeed;
  gameState.speed = baseSpeed;
  gameState.elapsedSeconds = 0;
  gameState.obstacles = [];
  gameState.obstacleSpawnTimer = 0.6;
  gameState.targets = createTargets();
  gameState.targetsCollected = 0;
  gameState.player.x = canvas.width / 2 - 40;
  gameState.player.y = canvas.height - 110;
  gameState.player.vx = 0;
  gameState.player.tilt = 0;
  gameState.player2.x = canvas.width / 2 + 40;
  gameState.player2.y = canvas.height - 110;
  gameState.player2.vx = 0;
  gameState.player2.tilt = 0;
  // Update heavy rain, splashes, and lightning
  for (const drop of gameState.rainDrops) {
    drop.x -= 110 * dt;
    drop.y += drop.speed * dt;
    if (drop.y > canvas.height || drop.x < 0) {
      drop.x = Math.random() * (canvas.width + 120);
      drop.y = -20;
    }
  }

  // Boat water splashes
  if (Math.random() < 0.45) {
    gameState.splashes.push({
      x: player.x + (Math.random() - 0.5) * player.width * 0.9,
      y: player.y + player.height * 0.35,
      radius: 3 + Math.random() * 4,
      alpha: 0.75,
    });
  }
  for (let i = gameState.splashes.length - 1; i >= 0; i--) {
    const s = gameState.splashes[i];
    s.radius += 28 * dt;
    s.alpha -= 1.6 * dt;
    s.y += scrollDelta * 0.5;
    if (s.alpha <= 0) {
      gameState.splashes.splice(i, 1);
    }
  }

  // Lightning timer & flash decay
  gameState.lightningTimer -= dt;
  if (gameState.lightningTimer <= 0) {
    gameState.lightningAlpha = 0.75;
    gameState.lightningTimer = 4.0 + Math.random() * 4.5;
    const startX = 120 + Math.random() * (canvas.width - 240);
    gameState.lightningBolt = [{ x: startX, y: 0 }];
    let bx = startX;
    for (let by = 45; by <= 260; by += 45) {
      bx += (Math.random() - 0.5) * 70;
      gameState.lightningBolt.push({ x: bx, y: by });
    }
  }
  if (gameState.lightningAlpha > 0) {
    gameState.lightningAlpha = Math.max(0, gameState.lightningAlpha - 2.4 * dt);
  }

  updateHud();
}

function startGame() {
  resetRun();
  setScreen("playing");
}

function pauseGame() {
  if (gameState.mode === "playing") {
    setScreen("paused");
  }
}

function resumeGame() {
  if (gameState.mode === "paused") {
    gameState.lastTimestamp = performance.now();
    setScreen("playing");
  }
}

function endGame() {
  finalScore.textContent = `${Math.floor(gameState.score)}`;
  finalDistance.textContent = `${Math.floor(gameState.distance)} m`;
  finalTime.textContent = formatTime(gameState.elapsedSeconds);
  setScreen("gameover");
}

function winGame() {
  const parTime = PAR_TIMES[gameState.difficulty] ?? PAR_TIMES.calm;
  const quickBonus = Math.max(0, Math.round((parTime - gameState.elapsedSeconds) * 25));
  const multipliers = { calm: 1.0, rapids: 1.25, storm: 1.5 };
  const mult = multipliers[gameState.difficulty] ?? 1.0;

  gameState.score = Math.round((gameState.score + 500 + quickBonus) * mult);
  // Update heavy rain, splashes, and lightning
  for (const drop of gameState.rainDrops) {
    drop.x -= 110 * dt;
    drop.y += drop.speed * dt;
    if (drop.y > canvas.height || drop.x < 0) {
      drop.x = Math.random() * (canvas.width + 120);
      drop.y = -20;
    }
  }

  // Boat water splashes
  if (Math.random() < 0.45) {
    gameState.splashes.push({
      x: player.x + (Math.random() - 0.5) * player.width * 0.9,
      y: player.y + player.height * 0.35,
      radius: 3 + Math.random() * 4,
      alpha: 0.75,
    });
  }
  for (let i = gameState.splashes.length - 1; i >= 0; i--) {
    const s = gameState.splashes[i];
    s.radius += 28 * dt;
    s.alpha -= 1.6 * dt;
    s.y += scrollDelta * 0.5;
    if (s.alpha <= 0) {
      gameState.splashes.splice(i, 1);
    }
  }

  // Lightning timer & flash decay
  gameState.lightningTimer -= dt;
  if (gameState.lightningTimer <= 0) {
    gameState.lightningAlpha = 0.75;
    gameState.lightningTimer = 4.0 + Math.random() * 4.5;
    const startX = 120 + Math.random() * (canvas.width - 240);
    gameState.lightningBolt = [{ x: startX, y: 0 }];
    let bx = startX;
    for (let by = 45; by <= 260; by += 45) {
      bx += (Math.random() - 0.5) * 70;
      gameState.lightningBolt.push({ x: bx, y: by });
    }
  }
  if (gameState.lightningAlpha > 0) {
    gameState.lightningAlpha = Math.max(0, gameState.lightningAlpha - 2.4 * dt);
  }

  updateHud();

  const rank =
    gameState.elapsedSeconds <= parTime * 0.75
      ? "S"
      : gameState.elapsedSeconds <= parTime
        ? "A"
        : "B";

  if (gameState.difficulty === "calm") {
    victoryEyebrow.textContent = "EASY MODE COMPLETE";
    victoryTitle.textContent = "CALM WATERS MASTERED!";
    victorySubtitle.textContent = "You completed Easy Mode! Try Rapids (Medium) next.";
  } else if (gameState.difficulty === "rapids") {
    victoryEyebrow.textContent = "MEDIUM MODE COMPLETE";
    victoryTitle.textContent = "RAPIDS CONQUERED!";
    victorySubtitle.textContent = "You mastered Medium Mode! Ready for Storm?";
  } else {
    victoryEyebrow.textContent = "HARD MODE COMPLETE";
    victoryTitle.textContent = "STORM CHAMPION!";
    victorySubtitle.textContent = "You conquered the toughest river sprint!";
  }

  victoryScore.textContent = `${Math.floor(gameState.score)}`;
  victoryTime.textContent = formatTime(gameState.elapsedSeconds);
  victoryBonus.textContent = `+${quickBonus} (${mult}x)`;
  victoryRank.textContent = rank;

  // Spawn championship victory celebration particles
  const colors = ["#fbbf24", "#22d3ee", "#34d399", "#f472b6", "#ffffff"];
  gameState.celebrationParticles = Array.from({ length: 75 }, () => ({
    x: canvas.width * (0.15 + Math.random() * 0.7),
    y: canvas.height * (0.2 + Math.random() * 0.4),
    vx: (Math.random() - 0.5) * 260,
    vy: -120 - Math.random() * 180,
    size: 4 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  setScreen("victory");
}

function getWaterCurrent(worldY) {
  const strength =
    (DIFFICULTY_CURRENT_STRENGTH[gameState.difficulty] ?? DIFFICULTY_CURRENT_STRENGTH.calm) * 1.35;
  // Sudden directional current reversals combined with river wave
  return Math.sin(worldY * 0.0045) * strength * gameState.currentDirection;
}

function getRiverGeometry(worldY) {
  const { width } = canvas;
  const center = width / 2;

  // New fast-flowing canyon map (1800px cycle):
  // 0..650: Sharp zig-zag hairpin turns
  // 650..1250: Ultra-narrow rocky channel
  // 1250..1800: Fast S-bend into narrow chute
  const cycle = ((worldY % 1800) + 1800) % 1800;

  let offsetX = 0;
  let halfWidth = 125;

  if (cycle < 650) {
    // Sharp turns
    const t = cycle / 650;
    offsetX = Math.sin(t * Math.PI * 4) * 190;
    halfWidth = 120;
  } else if (cycle < 1250) {
    // Narrow channel
    const t = (cycle - 650) / 600;
    offsetX = Math.sin(t * Math.PI * 2) * 130;
    halfWidth = 90 + Math.cos(t * Math.PI * 2) * 14;
  } else {
    // Fast S-bend
    const t = (cycle - 1250) / 550;
    offsetX = Math.cos(t * Math.PI * 3) * 165;
    halfWidth = 108;
  }

  const riverCenter = Math.max(150, Math.min(width - 150, center + offsetX));
  return {
    leftEdge: riverCenter - halfWidth,
    rightEdge: riverCenter + halfWidth,
    riverCenter,
    splitHalfWidth: 0,
  };
}

function drawWaterBackground() {
  const { width, height } = canvas;

  // Base terrain (riverbanks / land)
  ctx.fillStyle = "#15803d";
  ctx.fillRect(0, 0, width, height);

  const step = 12;

  // Draw sandy shoreline & blue river channel
  for (let y = 0; y < height; y += step) {
    const worldY = gameState.scrollOffset + (height - y);
    const geom = getRiverGeometry(worldY);

    // Sandy outer bank
    ctx.fillStyle = "#d97706";
    ctx.fillRect(geom.leftEdge - 10, y, geom.rightEdge - geom.leftEdge + 20, step + 1);

    // Blue water
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(geom.leftEdge, y, geom.rightEdge - geom.leftEdge, step + 1);

    // Central branching island
    if (gameState.difficulty === "storm") {
    // Extreme challenge: whirlpools, dangerous rocks, moving barrels, and timed gates
    types = ["whirlpool", "rock", "barrel", "timedGate", "multiGate"];
  } else if (geom.splitHalfWidth > 10) {
      const islandLeft = geom.riverCenter - geom.splitHalfWidth;
      const islandWidth = geom.splitHalfWidth * 2;

      ctx.fillStyle = "#d97706";
      ctx.fillRect(islandLeft - 8, y, islandWidth + 16, step + 1);

      ctx.fillStyle = "#166534";
      ctx.fillRect(islandLeft, y, islandWidth, step + 1);
    }
  }

  // Label the two branching paths when split
  const midWorldY = gameState.scrollOffset + height * 0.5;
  const midGeom = getRiverGeometry(midWorldY);
  if (midGeom.splitHalfWidth > 35) {
    const leftBranchX = (midGeom.leftEdge + (midGeom.riverCenter - midGeom.splitHalfWidth)) / 2;
    const rightBranchX = (midGeom.riverCenter + midGeom.splitHalfWidth + midGeom.rightEdge) / 2;

    ctx.save();
    ctx.font = "700 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(187, 247, 208, 0.85)";
    ctx.fillText("EASY PATH", leftBranchX, height * 0.5);
    ctx.fillStyle = "rgba(254, 202, 202, 0.9)";
    ctx.fillText("HARD PATH", rightBranchX, height * 0.5);
    ctx.restore();
  }

  // Animated water ripples & directional current arrows
  const rippleStep = 85;
  const rippleOffset = (gameState.scrollOffset * 0.9) % rippleStep;
  ctx.strokeStyle = "rgba(224, 242, 254, 0.2)";
  ctx.lineWidth = 2;
  for (let y = -rippleStep + rippleOffset; y < height + rippleStep; y += rippleStep) {
    const worldY = gameState.scrollOffset + (height - y);
    const geom = getRiverGeometry(worldY);
    const currentX = getWaterCurrent(worldY);
    const rx = geom.riverCenter + (geom.splitHalfWidth > 10 ? 150 : 0);
    if (rx > geom.leftEdge + 20 && rx < geom.rightEdge - 20) {
      ctx.beginPath();
      ctx.moveTo(rx - 16, y);
      ctx.quadraticCurveTo(rx, y - 6, rx + 16, y);
      ctx.stroke();

      // Subtle directional current chevron when current is strong
      if (Math.abs(currentX) > 15) {
        const dir = Math.sign(currentX);
        ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
        ctx.beginPath();
        ctx.moveTo(rx - dir * 6, y + 14);
        ctx.lineTo(rx + dir * 6, y + 18);
        ctx.lineTo(rx - dir * 6, y + 22);
        ctx.stroke();
        ctx.strokeStyle = "rgba(224, 242, 254, 0.2)";
      }
    }
  }
}

function drawTargets() {
  const pixelsPerMeter = 14;
  for (const target of gameState.targets) {
    if (target.collected) continue;
    const remaining = target.targetDistance - gameState.distance;
    const ty = gameState.player.y - remaining * pixelsPerMeter;
    if (ty < -50 || ty > canvas.height + 50) continue;

    const worldY = gameState.scrollOffset + (canvas.height - ty);
    const geom = getRiverGeometry(worldY);
    const tx = Math.max(
      geom.leftEdge + 28,
      Math.min(geom.rightEdge - 28, geom.riverCenter + target.xOffset)
    );
    target.screenX = tx;
    target.screenY = ty;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.strokeStyle = target.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = target.color;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(target.label, 0, -26);
    ctx.restore();
  }
}

function drawFinishLine() {
  const remaining = gameState.finishDistance - gameState.distance;
  const pixelsPerMeter = 14;
  const finishY = gameState.player.y - remaining * pixelsPerMeter;

  if (finishY < -80 || finishY > canvas.height + 80) return;

  const trackWidth = canvas.width - BANK_WIDTH * 2;
  const squareSize = 20;
  const cols = Math.ceil(trackWidth / squareSize);

  // Unique finish area: glowing harbor zone behind finish line
  ctx.save();
  ctx.fillStyle = "rgba(34, 211, 238, 0.18)";
  ctx.fillRect(BANK_WIDTH, finishY - 60, trackWidth, 100);

  // Checkered finish line
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#0f172a";
      ctx.fillRect(
        BANK_WIDTH + c * squareSize,
        finishY + r * squareSize,
        Math.min(squareSize, canvas.width - BANK_WIDTH - (BANK_WIDTH + c * squareSize)),
        squareSize
      );
    }
  }

  // Finish arch banner
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fillRect(canvas.width / 2 - 110, finishY - 42, 220, 28);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.strokeRect(canvas.width / 2 - 110, finishY - 42, 220, 28);
  ctx.fillStyle = "#fbbf24";
  ctx.font = "800 14px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FINISH HARBOR", canvas.width / 2, finishY - 28);
  ctx.restore();
}

function drawCheckpointBanner() {
  if (gameState.currentShiftBannerTimer > 0) {
    ctx.save();
    ctx.fillStyle = "rgba(8, 47, 73, 0.88)";
    ctx.fillRect(canvas.width / 2 - 115, 166, 230, 28);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(canvas.width / 2 - 115, 166, 230, 28);
    ctx.fillStyle = "#bae6fd";
    ctx.font = "700 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CURRENT SHIFT!", canvas.width / 2, 180);
    ctx.restore();
  }

  if (gameState.speedLimitActive) {
    ctx.save();
    ctx.fillStyle = "rgba(180, 83, 9, 0.85)";
    ctx.fillRect(canvas.width / 2 - 115, 130, 230, 28);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(canvas.width / 2 - 115, 130, 230, 28);
    ctx.fillStyle = "#fef3c7";
    ctx.font = "700 13px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SPEED RESTRICTION: 28 KT", canvas.width / 2, 144);
    ctx.restore();
  }

  if (gameState.checkpointBannerTimer <= 0) return;

  ctx.save();
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(canvas.width / 2 - 140, 84, 280, 38);
  ctx.strokeStyle = "#22d3ee";
  ctx.lineWidth = 2;
  ctx.strokeRect(canvas.width / 2 - 140, 84, 280, 38);

  ctx.fillStyle = "#22d3ee";
  ctx.font = "700 16px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CHECKPOINT! +100 PTS", canvas.width / 2, 103);
  ctx.restore();
}

function spawnObstacle() {
  const spawnWorldY = gameState.scrollOffset + canvas.height + 50;
  const geom = getRiverGeometry(spawnWorldY);

  let minX = geom.leftEdge + 36;
  let maxX = geom.rightEdge - 36;
  let types = [
    "rock",
    "wood",
    "island",
    "log",
    "gate",
    "barrel",
    "crate",
    "spinner",
    "bridge",
    "timedGate",
    "narrowPassage",
    "whirlpool",
    "platform",
    "slidingBarrier",
    "movingBridge",
    "multiGate",
    "rotatingBarrier",
  ];

  if (gameState.difficulty === "storm") {
    // Extreme challenge: whirlpools, dangerous rocks, moving barrels, and timed gates
    types = ["whirlpool", "rock", "barrel", "timedGate", "multiGate"];
  } else if (geom.splitHalfWidth > 10) {
    // Two different paths with different obstacle arrangements and difficulty
    if (Math.random() < 0.5) {
      // Left path: easier obstacles
      maxX = geom.riverCenter - geom.splitHalfWidth - 32;
      types = ["rock", "wood", "crate"];
    } else {
      // Right path: harder obstacles
      minX = geom.riverCenter + geom.splitHalfWidth + 32;
      types = ["whirlpool", "spinner", "barrel", "log"];
    }
  }
  if (maxX <= minX) return;
  const type = types[Math.floor(Math.random() * types.length)];
  const x = minX + Math.random() * (maxX - minX);

  if (type === "rock") {
    const radius = 18 + Math.random() * 7;
    gameState.obstacles.push({ type, x, y: -50, radius });
  } else if (type === "wood") {
    const width = 46 + Math.random() * 14;
    const height = 22 + Math.random() * 6;
    gameState.obstacles.push({ type, x, y: -50, width, height, radius: width * 0.45 });
  } else if (type === "log") {
    const width = 90 + Math.random() * 35;
    const height = 20;
    const vx = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 18);
    gameState.obstacles.push({ type, x, y: -50, width, height, vx, radius: width * 0.5 });
  } else if (type === "gate") {
    const gapWidth = 155 + Math.random() * 30;
    const playableWidth = canvas.width - BANK_WIDTH * 2;
    const minGapX = BANK_WIDTH + gapWidth / 2 + 24;
    const maxGapX = BANK_WIDTH + playableWidth - gapWidth / 2 - 24;
    const gapX = minGapX + Math.random() * (maxGapX - minGapX);
    const gateSpeed = (Math.random() < 0.5 ? -1 : 1) * (28 + Math.random() * 18);
    gameState.obstacles.push({
      type,
      x: canvas.width / 2,
      y: -50,
      gapX,
      gapWidth,
      height: 20,
      vx: gateSpeed,
      radius: 40,
    });
  } else if (type === "barrel") {
    const radius = 16;
    const vx = (Math.random() < 0.5 ? -1 : 1) * (45 + Math.random() * 35);
    gameState.obstacles.push({ type, x, y: -50, radius, vx, angle: 0 });
  } else if (type === "crate") {
    const size = 34;
    gameState.obstacles.push({
      type,
      x,
      y: -50,
      width: size,
      height: size,
      radius: size * 0.55,
      angle: Math.random() * Math.PI,
    });
  } else if (type === "spinner") {
    const radius = 30;
    const angularVelocity = (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 1.4);
    gameState.obstacles.push({ type, x, y: -50, radius, angle: 0, angularVelocity });
  } else if (type === "bridge") {
    const length = 150 + Math.random() * 30;
    const thickness = 16;
    const angularVelocity = (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 0.6);
    gameState.obstacles.push({
      type,
      x: geom.riverCenter,
      y: -70,
      length,
      thickness,
      angle: Math.random() * Math.PI,
      angularVelocity,
      radius: length * 0.5,
    });
  } else if (type === "timedGate") {
    const cycleDuration = 1.8 + Math.random() * 1.8;
    gameState.obstacles.push({
      type,
      x: geom.riverCenter,
      y: -50,
      height: 22,
      timer: Math.random() * cycleDuration,
      cycleDuration,
      openRatio: 0.45 + Math.random() * 0.2,
      isOpen: true,
      radius: 40,
    });
  } else if (type === "multiGate") {
    // Two side-by-side gates with staggered opening timings
    const cycleA = 2.0 + Math.random() * 1.2;
    const cycleB = 2.4 + Math.random() * 1.4;
    gameState.obstacles.push({
      type,
      x: geom.riverCenter,
      y: -50,
      height: 22,
      timerA: Math.random() * cycleA,
      cycleA,
      openA: true,
      timerB: Math.random() * cycleB,
      cycleB,
      openB: false,
      radius: 45,
    });
  } else if (type === "rotatingBarrier") {
    const length = 115 + Math.random() * 25;
    const thickness = 14;
    const angularVelocity = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 0.9);
    gameState.obstacles.push({
      type,
      x,
      y: -60,
      length,
      thickness,
      angle: Math.random() * Math.PI,
      angularVelocity,
      radius: length * 0.5,
    });
  } else if (type === "narrowPassage") {
    const gapWidth = 76 + Math.random() * 14;
    const gapX =
      geom.leftEdge + gapWidth / 2 + 28 + Math.random() * Math.max(10, geom.rightEdge - geom.leftEdge - gapWidth - 56);
    gameState.obstacles.push({
      type,
      x: geom.riverCenter,
      y: -60,
      gapX,
      gapWidth,
      height: 44,
      radius: 45,
    });
  } else if (type === "whirlpool") {
    gameState.obstacles.push({
      type,
      x,
      y: -70,
      radius: 18,
      pullRadius: 140,
      pullStrength: 210,
      angle: 0,
    });
  } else if (type === "platform") {
    const width = 90 + Math.random() * 25;
    const height = 28;
    const vx = (Math.random() < 0.5 ? -1 : 1) * 24;
    gameState.obstacles.push({ type, x, y: -60, width, height, vx, radius: width * 0.5 });
  } else if (type === "slidingBarrier") {
    const width = 95;
    const height = 20;
    const vx = (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 35);
    gameState.obstacles.push({ type, x, y: -50, width, height, vx, radius: width * 0.5 });
  } else if (type === "movingBridge") {
    const width = 130;
    const height = 22;
    const vx = (Math.random() < 0.5 ? -1 : 1) * 65;
    gameState.obstacles.push({ type, x: geom.riverCenter, y: -60, width, height, vx, radius: width * 0.5 });
  } else {
    const radius = 30 + Math.random() * 9;
    gameState.obstacles.push({ type, x, y: -60, radius });
  }
}

function checkObstacleCollision(player, obs) {
  const boatRadius = player.width * 0.42;
  if (
    obs.type === "wood" ||
    obs.type === "log" ||
    obs.type === "crate" ||
    obs.type === "platform" ||
    obs.type === "slidingBarrier" ||
    obs.type === "movingBridge"
  ) {
    const halfW = obs.width / 2;
    const halfH = obs.height / 2;
    const closestX = Math.max(obs.x - halfW, Math.min(player.x, obs.x + halfW));
    const closestY = Math.max(obs.y - halfH, Math.min(player.y, obs.y + halfH));
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    return dx * dx + dy * dy < boatRadius * boatRadius;
  }

  if (obs.type === "gate" || obs.type === "narrowPassage") {
    const halfH = obs.height / 2;
    if (player.y + boatRadius < obs.y - halfH || player.y - boatRadius > obs.y + halfH) {
      return false;
    }
    const gapLeft = obs.gapX - obs.gapWidth / 2;
    const gapRight = obs.gapX + obs.gapWidth / 2;
    return player.x - boatRadius < gapLeft || player.x + boatRadius > gapRight;
  }

  if (obs.type === "timedGate") {
    if (obs.isOpen) return false;
    const halfH = obs.height / 2;
    return !(player.y + boatRadius < obs.y - halfH || player.y - boatRadius > obs.y + halfH);
  }

  if (obs.type === "multiGate") {
    const halfH = obs.height / 2;
    if (player.y + boatRadius < obs.y - halfH || player.y - boatRadius > obs.y + halfH) {
      return false;
    }
    const isLeftSide = player.x < obs.x;
    return isLeftSide ? !obs.openA : !obs.openB;
  }

  if (obs.type === "bridge" || obs.type === "rotatingBarrier") {
    const dx = player.x - obs.x;
    const dy = player.y - obs.y;
    const cos = Math.cos(-obs.angle);
    const sin = Math.sin(-obs.angle);
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;
    const halfL = obs.length / 2;
    const halfT = obs.thickness / 2;
    const closestX = Math.max(-halfL, Math.min(localX, halfL));
    const closestY = Math.max(-halfT, Math.min(localY, halfT));
    const distX = localX - closestX;
    const distY = localY - closestY;
    return distX * distX + distY * distY < boatRadius * boatRadius;
  }

  const dx = player.x - obs.x;
  const dy = player.y - obs.y;
  const hitDist = boatRadius + obs.radius * 0.85;
  return dx * dx + dy * dy < hitDist * hitDist;
}

function drawObstacles() {
  for (const obs of gameState.obstacles) {
    ctx.save();

    if (obs.type === "gate" || obs.type === "narrowPassage") {
      const halfH = obs.height / 2;
      const gapLeft = obs.gapX - obs.gapWidth / 2;
      const gapRight = obs.gapX + obs.gapWidth / 2;

      ctx.fillStyle = obs.type === "gate" ? "#dc2626" : "#475569";
      ctx.fillRect(BANK_WIDTH, obs.y - halfH, gapLeft - BANK_WIDTH, obs.height);
      ctx.fillRect(gapRight, obs.y - halfH, canvas.width - BANK_WIDTH - gapRight, obs.height);

      ctx.fillStyle = obs.type === "gate" ? "#fef08a" : "#94a3b8";
      ctx.beginPath();
      ctx.arc(gapLeft, obs.y, 10, 0, Math.PI * 2);
      ctx.arc(gapRight, obs.y, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      continue;
    }

    if (obs.type === "multiGate") {
      const halfH = obs.height / 2;
      const midX = obs.x;
      // Left gate
      ctx.fillStyle = obs.openA ? "rgba(34, 197, 94, 0.25)" : "#dc2626";
      ctx.fillRect(BANK_WIDTH, obs.y - halfH, midX - BANK_WIDTH - 4, obs.height);
      // Right gate
      ctx.fillStyle = obs.openB ? "rgba(34, 197, 94, 0.25)" : "#dc2626";
      ctx.fillRect(midX + 4, obs.y - halfH, canvas.width - BANK_WIDTH - midX - 4, obs.height);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.openA ? "OPEN" : "CLOSED", (BANK_WIDTH + midX) / 2, obs.y);
      ctx.fillText(obs.openB ? "OPEN" : "CLOSED", (midX + canvas.width - BANK_WIDTH) / 2, obs.y);

      ctx.restore();
      continue;
    }

    if (obs.type === "timedGate") {
      const halfH = obs.height / 2;
      ctx.fillStyle = obs.isOpen ? "rgba(34, 197, 94, 0.25)" : "#dc2626";
      ctx.fillRect(BANK_WIDTH, obs.y - halfH, canvas.width - BANK_WIDTH * 2, obs.height);

      ctx.strokeStyle = obs.isOpen ? "#22c55e" : "#fca5a5";
      ctx.lineWidth = 2;
      ctx.strokeRect(BANK_WIDTH, obs.y - halfH, canvas.width - BANK_WIDTH * 2, obs.height);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.isOpen ? "GATE OPEN" : "GATE CLOSED", canvas.width / 2, obs.y);

      ctx.restore();
      continue;
    }

    if (obs.type === "multiGate") {
      const halfH = obs.height / 2;
      const midX = obs.x;
      // Left gate
      ctx.fillStyle = obs.openA ? "rgba(34, 197, 94, 0.25)" : "#dc2626";
      ctx.fillRect(BANK_WIDTH, obs.y - halfH, midX - BANK_WIDTH - 4, obs.height);
      // Right gate
      ctx.fillStyle = obs.openB ? "rgba(34, 197, 94, 0.25)" : "#dc2626";
      ctx.fillRect(midX + 4, obs.y - halfH, canvas.width - BANK_WIDTH - midX - 4, obs.height);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.openA ? "OPEN" : "CLOSED", (BANK_WIDTH + midX) / 2, obs.y);
      ctx.fillText(obs.openB ? "OPEN" : "CLOSED", (midX + canvas.width - BANK_WIDTH) / 2, obs.y);

      ctx.restore();
      continue;
    }

    ctx.translate(obs.x, obs.y);

    if (obs.type === "rock") {
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#94a3b8";
      ctx.beginPath();
      ctx.arc(-obs.radius * 0.25, -obs.radius * 0.25, obs.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "wood") {
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-halfW, -halfH, obs.width, obs.height);

      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfW, -halfH, obs.width, obs.height);

      ctx.beginPath();
      ctx.moveTo(-halfW + 4, 0);
      ctx.lineTo(halfW - 4, 0);
      ctx.stroke();
    } else if (obs.type === "log") {
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.roundRect(-halfW, -halfH, obs.width, obs.height, 8);
      ctx.fill();

      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-halfW + 10, -3);
      ctx.lineTo(halfW - 10, -3);
      ctx.moveTo(-halfW + 16, 4);
      ctx.lineTo(halfW - 14, 4);
      ctx.stroke();
    } else if (obs.type === "barrel") {
      ctx.rotate(obs.angle || 0);
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-obs.radius + 3, 0);
      ctx.lineTo(obs.radius - 3, 0);
      ctx.stroke();
    } else if (obs.type === "crate") {
      ctx.rotate(obs.angle || 0);
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#b45309";
      ctx.fillRect(-halfW, -halfH, obs.width, obs.height);

      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-halfW, -halfH, obs.width, obs.height);

      ctx.beginPath();
      ctx.moveTo(-halfW, -halfH);
      ctx.lineTo(halfW, halfH);
      ctx.moveTo(halfW, -halfH);
      ctx.lineTo(-halfW, halfH);
      ctx.stroke();
    } else if (obs.type === "spinner") {
      ctx.rotate(obs.angle || 0);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(-obs.radius, -6, obs.radius * 2, 12);
      ctx.fillRect(-6, -obs.radius, 12, obs.radius * 2);

      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "bridge" || obs.type === "rotatingBarrier") {
      ctx.rotate(obs.angle || 0);
      ctx.fillStyle = obs.type === "bridge" ? "#78350f" : "#dc2626";
      ctx.fillRect(-obs.length / 2, -obs.thickness / 2, obs.length, obs.thickness);
      ctx.strokeStyle = obs.type === "bridge" ? "#fde047" : "#fef08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(-obs.length / 2, -obs.thickness / 2, obs.length, obs.thickness);

      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "whirlpool") {
      ctx.rotate(obs.angle || 0);

      // Outer pull zone indicator
      ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, obs.pullRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Animated spiral rings
      for (let r = obs.pullRadius * 0.75; r >= obs.radius; r -= 22) {
        ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 1.45);
        ctx.stroke();
      }

      // Dark vortex center
      ctx.fillStyle = "#082f49";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (obs.type === "platform") {
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#475569";
      ctx.fillRect(-halfW, -halfH, obs.width, obs.height);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfW, -halfH, obs.width, obs.height);

      // Corner pontoons
      ctx.fillStyle = "#f97316";
      ctx.fillRect(-halfW + 3, -halfH + 3, 8, 8);
      ctx.fillRect(halfW - 11, -halfH + 3, 8, 8);
    } else if (obs.type === "slidingBarrier") {
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#eab308";
      ctx.fillRect(-halfW, -halfH, obs.width, obs.height);
      ctx.fillStyle = "#1e293b";
      for (let sx = -halfW + 6; sx < halfW - 10; sx += 20) {
        ctx.fillRect(sx, -halfH + 2, 10, obs.height - 4);
      }
    } else if (obs.type === "movingBridge") {
      const halfW = obs.width / 2;
      const halfH = obs.height / 2;
      ctx.fillStyle = "#64748b";
      ctx.fillRect(-halfW, -halfH, obs.width, obs.height);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfW, -halfH, obs.width, obs.height);
    } else {
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function updatePlaying(dt) {
  const { player } = gameState;
  const steerInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

  // Smooth horizontal steering with inertia & banking tilt
  const maxSteerSpeed = 310;
  const targetVx = steerInput * maxSteerSpeed;
  const steerAccel = steerInput !== 0 ? 10 : 7;
  player.vx += (targetVx - player.vx) * Math.min(1, dt * steerAccel);

  // Sudden current direction reversals (more frequent in Storm extreme challenge)
  gameState.currentFlipTimer -= dt;
  if (gameState.currentFlipTimer <= 0) {
    gameState.currentDirection *= -1;
    gameState.currentFlipTimer =
      gameState.difficulty === "storm" ? 1.6 + Math.random() * 1.4 : 2.5 + Math.random() * 2.0;
    gameState.currentShiftBannerTimer = 1.1;
  }
  if (gameState.currentShiftBannerTimer > 0) {
    gameState.currentShiftBannerTimer = Math.max(0, gameState.currentShiftBannerTimer - dt);
  }

  // Directional water current pushing the boat laterally
  const playerWorldY = gameState.scrollOffset + (canvas.height - player.y);
  const currentForceX = getWaterCurrent(playerWorldY);
  player.x += (player.vx + currentForceX) * dt;

  const targetTilt = (player.vx / maxSteerSpeed) * 0.18;
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 12);

  // Check riverbanks & branching island collision at player's worldY
  const river = getRiverGeometry(playerWorldY);
  const boatHalfW = player.width * 0.42;

  if (player.x - boatHalfW < river.leftEdge || player.x + boatHalfW > river.rightEdge) {
    endGame();
    return;
  }

  if (river.splitHalfWidth > 10) {
    const islandLeft = river.riverCenter - river.splitHalfWidth;
    const islandRight = river.riverCenter + river.splitHalfWidth;
    if (player.x + boatHalfW > islandLeft && player.x - boatHalfW < islandRight) {
      endGame();
      return;
    }
  }

  // Smooth acceleration, braking, and water drag
  const minSpeed = gameState.baseSpeed * 0.55;
  const maxSpeed = gameState.baseSpeed * (keys.boost ? 1.85 : 1.4);

  if (keys.boost) {
    gameState.speed += (maxSpeed - gameState.speed) * Math.min(1, dt * 5.5);
  } else if (keys.up) {
    gameState.speed += (maxSpeed - gameState.speed) * Math.min(1, dt * 3.5);
  } else if (keys.down) {
    gameState.speed += (minSpeed - gameState.speed) * Math.min(1, dt * 6.0);
  } else {
    gameState.speed += (gameState.baseSpeed - gameState.speed) * Math.min(1, dt * 2.2);
  }

  gameState.speed = Math.max(minSpeed, Math.min(maxSpeed, gameState.speed));

  // Speed restriction in narrow canyon sections
  const cycle = ((playerWorldY % 2400) + 2400) % 2400;
  gameState.speedLimitActive = cycle >= 700 && cycle < 1400;
  if (gameState.speedLimitActive && gameState.speed > 28) {
    gameState.speed += (28 - gameState.speed) * Math.min(1, dt * 8);
  }

  // Subtle vertical surge based on speed ratio
  const speedRatio = (gameState.speed - gameState.baseSpeed) / gameState.baseSpeed;
  const targetY = canvas.height - 110 - speedRatio * 18;
  player.y += (targetY - player.y) * Math.min(1, dt * 6);

  const scrollDelta = gameState.speed * 8.5 * dt;
  const distanceDelta = gameState.speed * 0.5 * dt;
  gameState.scrollOffset += scrollDelta;
  gameState.distance += distanceDelta;
  gameState.score += distanceDelta * 2;
  gameState.elapsedSeconds += dt;

  if (gameState.checkpointBannerTimer > 0) {
    gameState.checkpointBannerTimer = Math.max(0, gameState.checkpointBannerTimer - dt);
  }

  // Countdown-based checkpoints
  gameState.checkpointTimeLeft -= dt;
  if (gameState.checkpointTimeLeft <= 0) {
    endGame();
    return;
  }

  if (
    gameState.distance >= gameState.nextCheckpoint &&
    gameState.nextCheckpoint < gameState.finishDistance
  ) {
    gameState.score += 100;
    gameState.nextCheckpoint += CHECKPOINT_INTERVAL;
    gameState.checkpointTimeLeft =
      CHECKPOINT_TIME_LIMITS[gameState.difficulty] ?? CHECKPOINT_TIME_LIMITS.calm;
    gameState.checkpointBannerTimer = 1.6;
  }

  // Separate target tracking: Boat 1 collects Target A, Boat 2 collects Target B
  for (const target of gameState.targets) {
    if (target.collected || target.screenX === undefined || target.screenY === undefined) continue;
    const collector = target.id === "A" ? player : player2;
    const dx = collector.x - target.screenX;
    const dy = collector.y - target.screenY;
    if (dx * dx + dy * dy < 36 * 36) {
      target.collected = true;
      gameState.targetsCollected += 1;
      gameState.score += 150;
    }
  }

  // Finish line check (requires both targets collected)
  if (gameState.distance >= gameState.finishDistance) {
    gameState.distance = gameState.finishDistance;
    if (gameState.targetsCollected >= 2) {
      winGame();
    } else {
      endGame();
    }
    return;
  }

  // Spawn and update river obstacles (stop spawning right before finish line)
  if (gameState.distance < gameState.finishDistance - 45) {
    gameState.obstacleSpawnTimer -= dt;
    if (gameState.obstacleSpawnTimer <= 0) {
      spawnObstacle();
      const baseInterval =
        DIFFICULTY_SPAWN_INTERVALS[gameState.difficulty] ?? DIFFICULTY_SPAWN_INTERVALS.calm;
      gameState.obstacleSpawnTimer = baseInterval * (0.8 + Math.random() * 0.45);
    }
  }

  for (let i = gameState.obstacles.length - 1; i >= 0; i--) {
    const obs = gameState.obstacles[i];
    obs.y += scrollDelta;

    if (obs.type === "log") {
      obs.x += obs.vx * dt;
      const minLogX = BANK_WIDTH + obs.width / 2 + 8;
      const maxLogX = canvas.width - BANK_WIDTH - obs.width / 2 - 8;
      if (obs.x < minLogX || obs.x > maxLogX) {
        obs.vx *= -1;
        obs.x = Math.max(minLogX, Math.min(maxLogX, obs.x));
      }
    } else if (obs.type === "gate") {
      obs.gapX += obs.vx * dt;
      const minGapX = BANK_WIDTH + obs.gapWidth / 2 + 24;
      const maxGapX = canvas.width - BANK_WIDTH - obs.gapWidth / 2 - 24;
      if (obs.gapX < minGapX || obs.gapX > maxGapX) {
        obs.vx *= -1;
        obs.gapX = Math.max(minGapX, Math.min(maxGapX, obs.gapX));
      }
    } else if (obs.type === "barrel") {
      obs.x += obs.vx * dt;
      obs.angle += (obs.vx * 0.05) * dt;
      const obsWorldY = gameState.scrollOffset + (canvas.height - obs.y);
      const geom = getRiverGeometry(obsWorldY);
      const minBarrelX = geom.leftEdge + obs.radius + 6;
      const maxBarrelX = geom.rightEdge - obs.radius - 6;
      if (obs.x < minBarrelX || obs.x > maxBarrelX) {
        obs.vx *= -1;
        obs.x = Math.max(minBarrelX, Math.min(maxBarrelX, obs.x));
      }
    } else if (obs.type === "crate") {
      const obsWorldY = gameState.scrollOffset + (canvas.height - obs.y);
      obs.x += getWaterCurrent(obsWorldY) * 0.65 * dt;
      obs.angle += 0.7 * dt;
    } else if (obs.type === "spinner" || obs.type === "bridge" || obs.type === "rotatingBarrier") {
      obs.angle += obs.angularVelocity * dt;
    } else if (obs.type === "timedGate") {
      obs.timer = (obs.timer + dt) % obs.cycleDuration;
      obs.isOpen = obs.timer < obs.cycleDuration * (obs.openRatio || 0.55);
    } else if (obs.type === "multiGate") {
      obs.timerA = (obs.timerA + dt) % obs.cycleA;
      obs.timerB = (obs.timerB + dt) % obs.cycleB;
      obs.openA = obs.timerA < obs.cycleA * 0.5;
      obs.openB = obs.timerB < obs.cycleB * 0.5;
    } else if (obs.type === "whirlpool") {
      obs.angle += 4.2 * dt;
      const dx = obs.x - player.x;
      const dy = obs.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < obs.pullRadius) {
        const pull = obs.pullStrength * (1 - dist / obs.pullRadius);
        player.x += (dx / dist) * pull * dt;
        player.y += (dy / dist) * pull * 0.45 * dt;
      }
    } else if (obs.type === "platform" || obs.type === "slidingBarrier" || obs.type === "movingBridge") {
      obs.x += obs.vx * dt;
      const obsWorldY = gameState.scrollOffset + (canvas.height - obs.y);
      const geom = getRiverGeometry(obsWorldY);
      const minObsX = geom.leftEdge + obs.width / 2 + 6;
      const maxObsX = geom.rightEdge - obs.width / 2 - 6;
      if (obs.x < minObsX || obs.x > maxObsX) {
        obs.vx *= -1;
        obs.x = Math.max(minObsX, Math.min(maxObsX, obs.x));
      }
    }

    if (checkObstacleCollision(player, obs) || checkObstacleCollision(player2, obs)) {
      endGame();
      return;
    }

    if (obs.y - obs.radius > canvas.height + 60) {
      gameState.obstacles.splice(i, 1);
    }
  }

  // Update heavy rain, splashes, and lightning
  for (const drop of gameState.rainDrops) {
    drop.x -= 110 * dt;
    drop.y += drop.speed * dt;
    if (drop.y > canvas.height || drop.x < 0) {
      drop.x = Math.random() * (canvas.width + 120);
      drop.y = -20;
    }
  }

  // Boat water splashes
  if (Math.random() < 0.45) {
    gameState.splashes.push({
      x: player.x + (Math.random() - 0.5) * player.width * 0.9,
      y: player.y + player.height * 0.35,
      radius: 3 + Math.random() * 4,
      alpha: 0.75,
    });
  }
  for (let i = gameState.splashes.length - 1; i >= 0; i--) {
    const s = gameState.splashes[i];
    s.radius += 28 * dt;
    s.alpha -= 1.6 * dt;
    s.y += scrollDelta * 0.5;
    if (s.alpha <= 0) {
      gameState.splashes.splice(i, 1);
    }
  }

  // Lightning timer & flash decay
  gameState.lightningTimer -= dt;
  if (gameState.lightningTimer <= 0) {
    gameState.lightningAlpha = 0.75;
    gameState.lightningTimer = 4.0 + Math.random() * 4.5;
    const startX = 120 + Math.random() * (canvas.width - 240);
    gameState.lightningBolt = [{ x: startX, y: 0 }];
    let bx = startX;
    for (let by = 45; by <= 260; by += 45) {
      bx += (Math.random() - 0.5) * 70;
      gameState.lightningBolt.push({ x: bx, y: by });
    }
  }
  if (gameState.lightningAlpha > 0) {
    gameState.lightningAlpha = Math.max(0, gameState.lightningAlpha - 2.4 * dt);
  }

  updateHud();
}

function drawBoat(boat) {
  ctx.save();
  ctx.translate(boat.x, boat.y);
  ctx.rotate(boat.tilt);

  // Wake trail
  ctx.fillStyle = keys.boost ? "rgba(34, 211, 238, 0.38)" : "rgba(186, 230, 253, 0.22)";
  ctx.beginPath();
  ctx.moveTo(-10, boat.height / 2 - 4);
  ctx.lineTo(10, boat.height / 2 - 4);
  ctx.lineTo(16, boat.height / 2 + (keys.boost ? 34 : 20));
  ctx.lineTo(-16, boat.height / 2 + (keys.boost ? 34 : 20));
  ctx.closePath();
  ctx.fill();

  // Boat hull
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(0, -boat.height / 2);
  ctx.quadraticCurveTo(boat.width / 2, -6, boat.width / 2 - 2, boat.height / 2);
  ctx.lineTo(-boat.width / 2 + 2, boat.height / 2);
  ctx.quadraticCurveTo(-boat.width / 2, -6, 0, -boat.height / 2);
  ctx.closePath();
  ctx.fill();

  // Accent stripe & cockpit
  ctx.fillStyle = boat.color || "#06b6d4";
  ctx.fillRect(-6, -12, 12, 28);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-4, -6, 8, 14);

  ctx.restore();
}

function drawWeatherEffects() {
  const { width, height } = canvas;
  const { player } = gameState;

  // Water splashes
  for (const s of gameState.splashes) {
    ctx.strokeStyle = `rgba(224, 242, 254, ${s.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Heavy rain streaks
  ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of gameState.rainDrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 4, drop.y + drop.len);
  }
  ctx.stroke();

  // Reduced visibility storm fog around the boat (intensified in Storm extreme challenge)
  const isStorm = gameState.difficulty === "storm";
  const visRadius = gameState.lightningAlpha > 0.2 ? (isStorm ? 310 : 360) : isStorm ? 175 : 210;
  const fog = ctx.createRadialGradient(player.x, player.y, 65, player.x, player.y, visRadius);
  fog.addColorStop(0, "rgba(4, 19, 34, 0)");
  fog.addColorStop(1, isStorm ? "rgba(4, 19, 34, 0.78)" : "rgba(4, 19, 34, 0.62)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, 0, width, height);

  // Lightning flash & bolt
  if (gameState.lightningAlpha > 0) {
    ctx.fillStyle = `rgba(224, 242, 254, ${gameState.lightningAlpha * 0.45})`;
    ctx.fillRect(0, 0, width, height);

    if (gameState.lightningAlpha > 0.3 && gameState.lightningBolt.length > 1) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${gameState.lightningAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gameState.lightningBolt[0].x, gameState.lightningBolt[0].y);
      for (let i = 1; i < gameState.lightningBolt.length; i++) {
        ctx.lineTo(gameState.lightningBolt[i].x, gameState.lightningBolt[i].y);
      }
      ctx.stroke();
    }
  }
}

function gameLoop(timestamp) {
  if (!gameState.lastTimestamp) {
    gameState.lastTimestamp = timestamp;
  }
  const dt = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.05);
  gameState.lastTimestamp = timestamp;

  if (gameState.mode === "playing") {
    updatePlaying(dt);
  } else if (gameState.mode === "start") {
    gameState.scrollOffset += 65 * dt;
  } else if (gameState.mode === "victory") {
    for (const p of gameState.celebrationParticles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 280 * dt;
      if (p.y > canvas.height + 20) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
        p.vy = -80 - Math.random() * 140;
      }
    }
  }

  drawWaterBackground();
  if (gameState.mode !== "start") {
    drawFinishLine();
    drawTargets();
    drawObstacles();
    drawBoat(gameState.player);
    drawBoat(gameState.player2);
    drawWeatherEffects();
    drawCheckpointBanner();
  }
  if (gameState.mode === "victory") {
    for (const p of gameState.celebrationParticles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
  }
  gameState.animationFrameId = requestAnimationFrame(gameLoop);
}

// Difficulty selection
difficultyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const selected = btn.dataset.difficulty;
    if (!selected) return;

    gameState.difficulty = selected;
    difficultyButtons.forEach((other) => {
      const isActive = other === btn;
      other.classList.toggle("active", isActive);
      other.setAttribute("aria-pressed", String(isActive));
    });
  });
});

// Keyboard controls (Boat 1: WASD + Space, Boat 2: Arrow keys)
function setKeyState(code, isPressed) {
  if (code === "KeyA") keys.left = isPressed;
  if (code === "KeyD") keys.right = isPressed;
  if (code === "KeyW") keys.up = isPressed;
  if (code === "KeyS") keys.down = isPressed;
  if (code === "Space") keys.boost = isPressed;

  if (code === "ArrowLeft") p2Keys.left = isPressed;
  if (code === "ArrowRight") p2Keys.right = isPressed;
  if (code === "ArrowUp") p2Keys.up = isPressed;
  if (code === "ArrowDown") p2Keys.down = isPressed;
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) {
    event.preventDefault();
  }

  if (event.code === "Escape" || event.code === "KeyP") {
    if (gameState.mode === "playing") {
      pauseGame();
    } else if (gameState.mode === "paused") {
      resumeGame();
    }
    return;
  }

  setKeyState(event.code, true);
});

window.addEventListener("keyup", (event) => {
  setKeyState(event.code, false);
});

window.addEventListener("blur", () => {
  keys.left = false;
  keys.right = false;
  keys.up = false;
  keys.down = false;
  keys.boost = false;
  p2Keys.left = false;
  p2Keys.right = false;
  p2Keys.up = false;
  p2Keys.down = false;
});

// Button wiring
startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
resumeBtn.addEventListener("click", resumeGame);
restartBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);
victoryPlayAgainBtn.addEventListener("click", startGame);

setScreen("start");
gameState.animationFrameId = requestAnimationFrame(gameLoop);
