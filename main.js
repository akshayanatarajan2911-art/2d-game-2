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
const difficultyButtons = document.querySelectorAll(".difficulty-btn");

const DIFFICULTY_SPEEDS = {
  calm: 24,
  rapids: 34,
  storm: 46,
};

const gameState = {
  mode: "start", // "start" | "playing" | "paused" | "gameover"
  difficulty: "calm",
  scrollOffset: 0,
  distance: 0,
  speed: DIFFICULTY_SPEEDS.calm,
  elapsedSeconds: 0,
  lastTimestamp: 0,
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
  gameState.distance = 0;
  gameState.speed = DIFFICULTY_SPEEDS[gameState.difficulty] ?? DIFFICULTY_SPEEDS.calm;
  gameState.elapsedSeconds = 0;
  updateHud();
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
  const bankWidth = 56;
  ctx.fillStyle = "#164e3a";
  ctx.fillRect(0, 0, bankWidth, height);
  ctx.fillRect(width - bankWidth, 0, bankWidth, height);

  ctx.fillStyle = "#22c55e33";
  ctx.fillRect(bankWidth - 6, 0, 6, height);
  ctx.fillRect(width - bankWidth, 0, 6, height);

  // Scrolling lane markers
  const laneCount = 4;
  const playableWidth = width - bankWidth * 2;
  const laneWidth = playableWidth / laneCount;
  const dashLength = 34;
  const dashGap = 28;
  const patternStep = dashLength + dashGap;
  const offset = gameState.scrollOffset % patternStep;

  ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
  ctx.lineWidth = 3;
  ctx.setLineDash([dashLength, dashGap]);

  for (let i = 1; i < laneCount; i++) {
    const x = bankWidth + laneWidth * i;
    ctx.beginPath();
    ctx.moveTo(x, -patternStep + offset);
    ctx.lineTo(x, height + patternStep);
    ctx.stroke();
  }

  ctx.setLineDash([]);
}

function gameLoop(timestamp) {
  if (!gameState.lastTimestamp) {
    gameState.lastTimestamp = timestamp;
  }
  const dt = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.05);
  gameState.lastTimestamp = timestamp;

  if (gameState.mode === "playing") {
    gameState.scrollOffset += gameState.speed * 7 * dt;
    gameState.distance += gameState.speed * 0.5 * dt;
    gameState.elapsedSeconds += dt;
    updateHud();
  } else if (gameState.mode === "start") {
    gameState.scrollOffset += 65 * dt;
  }

  drawWaterBackground();
  requestAnimationFrame(gameLoop);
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

// Button wiring
startBtn.addEventListener("click", () => {
  resetRun();
  setScreen("playing");
});

pauseBtn.addEventListener("click", () => {
  if (gameState.mode === "playing") {
    setScreen("paused");
  }
});

resumeBtn.addEventListener("click", () => {
  if (gameState.mode === "paused") {
    setScreen("playing");
  }
});

restartBtn.addEventListener("click", () => {
  resetRun();
  setScreen("playing");
});

playAgainBtn.addEventListener("click", () => {
  resetRun();
  setScreen("playing");
});

setScreen("start");
requestAnimationFrame(gameLoop);
