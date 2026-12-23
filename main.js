const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Layout & UI elements
const hud = document.getElementById("hud");
const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");
const gameoverScreen = document.getElementById("gameover-screen");

const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resumeBtn = document.getElementById("resume-btn");
const restartBtn = document.getElementById("restart-btn");
const playAgainBtn = document.getElementById("play-again-btn");

const distanceValue = document.getElementById("distance-value");
const speedValue = document.getElementById("speed-value");
const timeValue = document.getElementById("time-value");
const finalDistance = document.getElementById("final-distance");
const finalTime = document.getElementById("final-time");
const difficultyButtons = document.querySelectorAll(".difficulty-btn");

const DIFFICULTY_SPEEDS = {
  calm: 24,
  rapids: 34,
  storm: 46,
};

const BANK_WIDTH = 56;

const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  boost: false,
};

const gameState = {
  mode: "start", // "start" | "playing" | "paused" | "gameover"
  difficulty: "calm",
  scrollOffset: 0,
  distance: 0,
  speed: DIFFICULTY_SPEEDS.calm,
  baseSpeed: DIFFICULTY_SPEEDS.calm,
  elapsedSeconds: 0,
  lastTimestamp: 0,
  animationFrameId: null,
  player: {
    x: canvas.width / 2,
    y: canvas.height - 110,
    width: 34,
    height: 64,
    vx: 0,
    tilt: 0,
  },
};

function setScreen(mode) {
  gameState.mode = mode;
  startScreen.classList.toggle("hidden", mode !== "start");
  pauseScreen.classList.toggle("hidden", mode !== "paused");
  gameoverScreen.classList.toggle("hidden", mode !== "gameover");
  hud.classList.toggle("hidden", mode === "start");
}

function formatTime(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateHud() {
  distanceValue.textContent = `${Math.floor(gameState.distance)} m`;
  speedValue.textContent = `${Math.round(gameState.speed)} kt`;
  timeValue.textContent = formatTime(gameState.elapsedSeconds);
}

function resetRun() {
  const baseSpeed = DIFFICULTY_SPEEDS[gameState.difficulty] ?? DIFFICULTY_SPEEDS.calm;
  gameState.distance = 0;
  gameState.baseSpeed = baseSpeed;
  gameState.speed = baseSpeed;
  gameState.elapsedSeconds = 0;
  gameState.player.x = canvas.width / 2;
  gameState.player.y = canvas.height - 110;
  gameState.player.vx = 0;
  gameState.player.tilt = 0;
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
  finalDistance.textContent = `${Math.floor(gameState.distance)} m`;
  finalTime.textContent = formatTime(gameState.elapsedSeconds);
  setScreen("gameover");
}

function drawWaterBackground() {
  const { width, height } = canvas;

  // Base river gradient
  const waterGrad = ctx.createLinearGradient(0, 0, 0, height);
  waterGrad.addColorStop(0, "#0b3b5c");
  waterGrad.addColorStop(1, "#062338");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 0, width, height);

  // Riverbanks on left and right
  ctx.fillStyle = "#164e3a";
  ctx.fillRect(0, 0, BANK_WIDTH, height);
  ctx.fillRect(width - BANK_WIDTH, 0, BANK_WIDTH, height);

  ctx.fillStyle = "#22c55e33";
  ctx.fillRect(BANK_WIDTH - 6, 0, 6, height);
  ctx.fillRect(width - BANK_WIDTH, 0, 6, height);

  // Scrolling lane markers
  const laneCount = 4;
  const playableWidth = width - BANK_WIDTH * 2;
  const laneWidth = playableWidth / laneCount;
  const dashLength = 34;
  const dashGap = 28;
  const patternStep = dashLength + dashGap;
  const offset = gameState.scrollOffset % patternStep;

  ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
  ctx.lineWidth = 3;
  ctx.setLineDash([dashLength, dashGap]);

  for (let i = 1; i < laneCount; i++) {
    const x = BANK_WIDTH + laneWidth * i;
    ctx.beginPath();
    ctx.moveTo(x, -patternStep + offset);
    ctx.lineTo(x, height + patternStep);
    ctx.stroke();
  }

  ctx.setLineDash([]);

  // Subtle scrolling water ripples
  const rippleStep = 90;
  const rippleOffset = (gameState.scrollOffset * 0.85) % rippleStep;
  ctx.strokeStyle = "rgba(125, 211, 252, 0.1)";
  ctx.lineWidth = 2;
  for (let y = -rippleStep + rippleOffset; y < height + rippleStep; y += rippleStep) {
    for (let lane = 0; lane < laneCount; lane++) {
      const rx = BANK_WIDTH + laneWidth * (lane + 0.5) + ((lane % 2 === 0 ? 1 : -1) * 14);
      ctx.beginPath();
      ctx.moveTo(rx - 14, y);
      ctx.quadraticCurveTo(rx, y - 5, rx + 14, y);
      ctx.stroke();
    }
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
  player.x += player.vx * dt;

  const targetTilt = (player.vx / maxSteerSpeed) * 0.18;
  player.tilt += (targetTilt - player.tilt) * Math.min(1, dt * 12);

  // Clamp boat inside riverbanks
  const minX = BANK_WIDTH + player.width / 2 + 6;
  const maxX = canvas.width - BANK_WIDTH - player.width / 2 - 6;
  if (player.x <= minX) {
    player.x = minX;
    player.vx = Math.max(0, player.vx);
  } else if (player.x >= maxX) {
    player.x = maxX;
    player.vx = Math.min(0, player.vx);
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
    // Gentle coasting back toward baseSpeed
    gameState.speed += (gameState.baseSpeed - gameState.speed) * Math.min(1, dt * 2.2);
  }

  gameState.speed = Math.max(minSpeed, Math.min(maxSpeed, gameState.speed));

  // Subtle vertical surge based on speed ratio
  const speedRatio = (gameState.speed - gameState.baseSpeed) / gameState.baseSpeed;
  const targetY = canvas.height - 110 - speedRatio * 18;
  player.y += (targetY - player.y) * Math.min(1, dt * 6);

  gameState.scrollOffset += gameState.speed * 7 * dt;
  gameState.distance += gameState.speed * 0.5 * dt;
  gameState.elapsedSeconds += dt;
  updateHud();
}

function drawBoat() {
  const { player } = gameState;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);

  // Wake trail
  ctx.fillStyle = keys.boost ? "rgba(34, 211, 238, 0.38)" : "rgba(186, 230, 253, 0.22)";
  ctx.beginPath();
  ctx.moveTo(-10, player.height / 2 - 4);
  ctx.lineTo(10, player.height / 2 - 4);
  ctx.lineTo(16, player.height / 2 + (keys.boost ? 34 : 20));
  ctx.lineTo(-16, player.height / 2 + (keys.boost ? 34 : 20));
  ctx.closePath();
  ctx.fill();

  // Boat hull
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(0, -player.height / 2);
  ctx.quadraticCurveTo(player.width / 2, -6, player.width / 2 - 2, player.height / 2);
  ctx.lineTo(-player.width / 2 + 2, player.height / 2);
  ctx.quadraticCurveTo(-player.width / 2, -6, 0, -player.height / 2);
  ctx.closePath();
  ctx.fill();

  // Accent stripe & cockpit
  ctx.fillStyle = "#06b6d4";
  ctx.fillRect(-6, -12, 12, 28);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-4, -6, 8, 14);

  ctx.restore();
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
  }

  drawWaterBackground();
  if (gameState.mode !== "start") {
    drawBoat();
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

// Keyboard controls
function setKeyState(code, isPressed) {
  if (code === "ArrowLeft" || code === "KeyA") keys.left = isPressed;
  if (code === "ArrowRight" || code === "KeyD") keys.right = isPressed;
  if (code === "ArrowUp" || code === "KeyW") keys.up = isPressed;
  if (code === "ArrowDown" || code === "KeyS") keys.down = isPressed;
  if (code === "Space") keys.boost = isPressed;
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
});

// Button wiring
startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
resumeBtn.addEventListener("click", resumeGame);
restartBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);

setScreen("start");
gameState.animationFrameId = requestAnimationFrame(gameLoop);
