const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: true });
const scoreNum = document.getElementById('scoreNum');
const levelNum = document.getElementById('levelNum');
const paypalContainer = document.getElementById('paypal-button-container');
const unlockMsg = document.getElementById('unlock-msg');
const adBar = document.getElementById('ad-bar');
const bgMusic = document.getElementById('bgMusic');

function resizeCanvas() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ✅ Modern audio handling (no autoplay warning)
let musicStarted = false;
const startMusic = () => {
  if (!musicStarted) {
    bgMusic.volume = 0.3;
    bgMusic.play().catch(() => {});
    musicStarted = true;
  }
};
canvas.addEventListener('pointerdown', startMusic);

// Game state
let score = 0;
let level = 1;
let lantern = { x: canvas.width / 2, y: canvas.height - 50, size: 20, speed: 5 };
let wishes = [];
let obstacles = [];
let frameCount = 0;
let obstacleSpeed = 1;

// Controls
let moveLeft = false;
let moveRight = false;
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') moveLeft = true;
  if (e.key === 'ArrowRight') moveRight = true;
});
addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft') moveLeft = false;
  if (e.key === 'ArrowRight') moveRight = false;
});

// Wish
class Wish {
  constructor() {
    this.x = Math.random() * (canvas.width - 20) + 10;
    this.y = -10;
    this.size = 8;
  }
  update() { this.y += 2 + level * 0.5; }
  draw() {
    ctx.save();
    ctx.beginPath();
    ctx.fillStyle = "#ffd700";
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 8;
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Obstacle
class Obstacle {
  constructor() {
    this.width = Math.random() * 60 + 30;
    this.height = 10;
    this.x = Math.random() * (canvas.width - this.width);
    this.y = -10;
  }
  update() { this.y += obstacleSpeed + level * 0.3; }
  draw() {
    ctx.fillStyle = "#ff004f";
    ctx.fillRect(this.x, this.y, this.width, this.height);
  }
}

// Animation
function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Lantern
  if (moveLeft) lantern.x -= lantern.speed;
  if (moveRight) lantern.x += lantern.speed;
  lantern.x = Math.min(Math.max(lantern.x, lantern.size), canvas.width - lantern.size);

  ctx.save();
  ctx.beginPath();
  ctx.fillStyle = "#ff9f1c";
  ctx.shadowColor = "#ff9f1c";
  ctx.shadowBlur = 12;
  ctx.arc(lantern.x, lantern.y, lantern.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Spawn
  frameCount++;
  if (frameCount % 60 === 0) wishes.push(new Wish());
  if (frameCount % Math.max(40, 120 - level * 5) === 0) obstacles.push(new Obstacle());

  // Wishes
  for (let i = wishes.length - 1; i >= 0; i--) {
    const w = wishes[i];
    w.update();
    w.draw();
    if (w.y > canvas.height) wishes.splice(i, 1);
    const dx = w.x - lantern.x;
    const dy = w.y - lantern.y;
    if (Math.hypot(dx, dy) < w.size + lantern.size) {
      wishes.splice(i, 1);
      score++;
      scoreNum.textContent = score;

      if (score % 10 === 0) {
        level++;
        levelNum.textContent = level;
        obstacleSpeed += 0.5;

        if (level % 3 === 0 && localStorage.getItem('adsRemoved') !== 'true') {
          adBar.textContent = "[Ad Placeholder: Watch Ad]";
          setTimeout(() => adBar.textContent = "", 5000);
        }

        if (level === 5 && localStorage.getItem('adsRemoved') !== 'true') {
          paypalContainer.classList.remove('hidden');
          setupPayPal();
        }
      }
    }
  }

  // Obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.update();
    o.draw();
    if (o.y > canvas.height) obstacles.splice(i, 1);
    if (
      lantern.x + lantern.size > o.x &&
      lantern.x - lantern.size < o.x + o.width &&
      lantern.y + lantern.size > o.y &&
      lantern.y - lantern.size < o.y + o.height
    ) {
      alert("💥 You hit an obstacle! Game Over.");
      resetGame();
      break;
    }
  }

  requestAnimationFrame(animate);
}

function resetGame() {
  score = 0;
  level = 1;
  obstacleSpeed = 1;
  scoreNum.textContent = score;
  levelNum.textContent = level;
  wishes = [];
  obstacles = [];
}

animate();

// PayPal
function setupPayPal() {
  if (!window.paypal) return;
  paypal.Buttons({
    style: { layout: 'vertical', color: 'gold', shape: 'rect', label: 'paypal' },
    createOrder: (data, actions) =>
      actions.order.create({
        purchase_units: [{ description: "Unlock Ad-Free Mode", amount: { value: "10.00" } }]
      }),
    onApprove: (data, actions) =>
      actions.order.capture().then(() => {
        localStorage.setItem('adsRemoved', 'true');
        paypalContainer.classList.add('hidden');
        unlockMsg.classList.remove('hidden');
        adBar.style.display = 'none';
      }),
    onError: err => console.error("PayPal error:", err)
  }).render('#paypal-button-container');
}
