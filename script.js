/*
  Asteroids Arcade
  - Anfängerfreundliche Canvas-Version ohne externe Libraries
  - Steuerung:
      Pfeil links/rechts = drehen
      Pfeil hoch = Schub
      Space = schießen
      R = Neustart
*/

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const keys = {
  ArrowLeft: false,
  ArrowRight: false,
  ArrowUp: false,
  Space: false,
};

let ship;
let bullets;
let asteroids;
let particles;
let stars;
let score;
let lives;
let gameOver;
let shootCooldown;
let asteroidSpawnTimer;
let lastTime = 0;

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function wrapPosition(obj) {
  if (obj.x < 0) obj.x += GAME_WIDTH;
  if (obj.x > GAME_WIDTH) obj.x -= GAME_WIDTH;
  if (obj.y < 0) obj.y += GAME_HEIGHT;
  if (obj.y > GAME_HEIGHT) obj.y -= GAME_HEIGHT;
}

function createStars(count = 120) {
  stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * GAME_WIDTH,
      y: Math.random() * GAME_HEIGHT,
      size: rand(1, 2.5),
      alpha: rand(0.2, 0.9),
      twinkleSpeed: rand(0.2, 1.2),
      twinkleOffset: Math.random() * Math.PI * 2,
    });
  }
}

function createShip() {
  return {
    x: GAME_WIDTH / 2,
    y: GAME_HEIGHT / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 14,
    thrusting: false,
    invulnerableTime: 0,
  };
}

function createAsteroid(size = 3, x = null, y = null) {
  // size: 3 = groß, 2 = mittel, 1 = klein
  const radiusBySize = { 3: 46, 2: 28, 1: 16 };
  const speedBase = { 3: 55, 2: 80, 1: 120 };

  // Wenn keine Position angegeben ist, am Bildschirmrand spawnen
  if (x === null || y === null) {
    const edge = Math.floor(Math.random() * 4);
    if (edge === 0) {
      x = rand(0, GAME_WIDTH);
      y = -20;
    } else if (edge === 1) {
      x = GAME_WIDTH + 20;
      y = rand(0, GAME_HEIGHT);
    } else if (edge === 2) {
      x = rand(0, GAME_WIDTH);
      y = GAME_HEIGHT + 20;
    } else {
      x = -20;
      y = rand(0, GAME_HEIGHT);
    }
  }

  const angle = Math.atan2(GAME_HEIGHT / 2 - y, GAME_WIDTH / 2 - x) + rand(-0.7, 0.7);
  const speed = speedBase[size] + rand(-15, 20);

  // Unregelmäßige Polygon-Punkte für „felsige“ Asteroidenform
  const points = [];
  const pointCount = 10;
  for (let i = 0; i < pointCount; i++) {
    points.push(rand(0.75, 1.2));
  }

  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle: rand(0, Math.PI * 2),
    spin: rand(-1.2, 1.2),
    size,
    radius: radiusBySize[size],
    points,
  };
}

function resetGame() {
  ship = createShip();
  bullets = [];
  particles = [];
  asteroids = [createAsteroid(3), createAsteroid(3), createAsteroid(2)];
  score = 0;
  lives = 3;
  gameOver = false;
  shootCooldown = 0;
  asteroidSpawnTimer = 0;
  createStars();
}

function spawnAsteroidOverTime(delta) {
  asteroidSpawnTimer -= delta;
  if (asteroidSpawnTimer <= 0) {
    asteroids.push(createAsteroid(3));
    // Mit höherem Score spawnen Asteroiden etwas häufiger
    asteroidSpawnTimer = Math.max(1.8, 4 - score * 0.01);
  }
}

function shoot() {
  if (shootCooldown > 0 || gameOver) return;

  const speed = 380;
  bullets.push({
    x: ship.x + Math.cos(ship.angle) * 18,
    y: ship.y + Math.sin(ship.angle) * 18,
    vx: ship.vx + Math.cos(ship.angle) * speed,
    vy: ship.vy + Math.sin(ship.angle) * speed,
    life: 1.1,
    radius: 2,
  });

  shootCooldown = 0.2;
}

function splitAsteroid(index) {
  const asteroid = asteroids[index];
  const sizePoints = { 3: 20, 2: 50, 1: 100 };
  score += sizePoints[asteroid.size];

  for (let i = 0; i < 12; i++) {
    particles.push({
      x: asteroid.x,
      y: asteroid.y,
      vx: rand(-110, 110),
      vy: rand(-110, 110),
      life: rand(0.4, 0.9),
      size: rand(1, 3),
    });
  }

  if (asteroid.size > 1) {
    asteroids.push(createAsteroid(asteroid.size - 1, asteroid.x, asteroid.y));
    asteroids.push(createAsteroid(asteroid.size - 1, asteroid.x, asteroid.y));
  }

  asteroids.splice(index, 1);
}

function hitShip() {
  if (ship.invulnerableTime > 0 || gameOver) return;

  lives -= 1;
  ship.invulnerableTime = 2;
  ship.x = GAME_WIDTH / 2;
  ship.y = GAME_HEIGHT / 2;
  ship.vx = 0;
  ship.vy = 0;

  for (let i = 0; i < 20; i++) {
    particles.push({
      x: ship.x,
      y: ship.y,
      vx: rand(-160, 160),
      vy: rand(-160, 160),
      life: rand(0.5, 1.1),
      size: rand(1.5, 3.5),
    });
  }

  if (lives <= 0) {
    gameOver = true;
  }
}

function update(delta) {
  if (keys.ArrowLeft) ship.angle -= 3.8 * delta;
  if (keys.ArrowRight) ship.angle += 3.8 * delta;

  ship.thrusting = keys.ArrowUp && !gameOver;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * 170 * delta;
    ship.vy += Math.sin(ship.angle) * 170 * delta;
  }

  // Reibung
  ship.vx *= 0.992;
  ship.vy *= 0.992;

  ship.x += ship.vx * delta;
  ship.y += ship.vy * delta;
  wrapPosition(ship);

  if (ship.invulnerableTime > 0) {
    ship.invulnerableTime -= delta;
  }

  if (shootCooldown > 0) {
    shootCooldown -= delta;
  }

  if (!gameOver) {
    spawnAsteroidOverTime(delta);
  }

  // Bullets updaten
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.vx * delta;
    b.y += b.vy * delta;
    b.life -= delta;
    wrapPosition(b);

    if (b.life <= 0) {
      bullets.splice(i, 1);
    }
  }

  // Asteroiden updaten
  for (const a of asteroids) {
    a.x += a.vx * delta;
    a.y += a.vy * delta;
    a.angle += a.spin * delta;
    wrapPosition(a);
  }

  // Partikel updaten
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * delta;
    p.y += p.vy * delta;
    p.life -= delta;

    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  // Bullet-Asteroid-Kollisionen
  for (let bi = bullets.length - 1; bi >= 0; bi--) {
    const b = bullets[bi];

    for (let ai = asteroids.length - 1; ai >= 0; ai--) {
      const a = asteroids[ai];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      const hitDist = a.radius + b.radius;

      if (distSq <= hitDist * hitDist) {
        bullets.splice(bi, 1);
        splitAsteroid(ai);
        break;
      }
    }
  }

  // Schiff-Asteroid-Kollision
  if (!gameOver && ship.invulnerableTime <= 0) {
    for (const a of asteroids) {
      const dx = ship.x - a.x;
      const dy = ship.y - a.y;
      const distSq = dx * dx + dy * dy;
      const hitDist = ship.radius + a.radius * 0.8;

      if (distSq <= hitDist * hitDist) {
        hitShip();
        break;
      }
    }
  }
}

function drawShip() {
  const blink = ship.invulnerableTime > 0 && Math.floor(ship.invulnerableTime * 12) % 2 === 0;
  if (blink) return;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  ctx.strokeStyle = "#d9efff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.stroke();

  if (ship.thrusting) {
    ctx.strokeStyle = "#ff9b52";
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-21 - rand(0, 5), 0);
    ctx.lineTo(-11, 5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAsteroid(a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.angle);
  ctx.strokeStyle = "#a9b4c8";
  ctx.lineWidth = 2;
  ctx.beginPath();

  for (let i = 0; i < a.points.length; i++) {
    const angle = (i / a.points.length) * Math.PI * 2;
    const radius = a.radius * a.points[i];
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawBackground(timeSec) {
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  for (const star of stars) {
    const twinkle = 0.5 + 0.5 * Math.sin(timeSec * star.twinkleSpeed + star.twinkleOffset);
    ctx.fillStyle = `rgba(215, 230, 255, ${star.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHUD() {
  ctx.fillStyle = "#d6e7ff";
  ctx.font = "20px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 20, 30);
  ctx.fillText(`Lives: ${lives}`, 20, 58);

  if (gameOver) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ff7171";
    ctx.font = "bold 56px Arial";
    ctx.fillText("GAME OVER", GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20);

    ctx.fillStyle = "#d6e7ff";
    ctx.font = "24px Arial";
    ctx.fillText("Drücke R für Neustart", GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30);
  }
}

function render(timeSec) {
  drawBackground(timeSec);

  for (const a of asteroids) drawAsteroid(a);

  ctx.fillStyle = "#ffeb99";
  for (const b of bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffcfa0";
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip();
  drawHUD();
}

function gameLoop(timestamp) {
  const timeSec = timestamp / 1000;
  let delta = timeSec - lastTime;
  lastTime = timeSec;

  // Delta deckeln, um Sprünge bei Tab-Wechseln zu vermeiden
  delta = Math.min(delta, 0.033);

  update(delta);
  render(timeSec);

  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (e) => {
  if (e.code in keys) {
    keys[e.code] = true;
    e.preventDefault();
  }

  if (e.code === "Space") {
    shoot();
    e.preventDefault();
  }

  if (e.code === "KeyR") {
    resetGame();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code in keys) {
    keys[e.code] = false;
    e.preventDefault();
  }
});

resetGame();
requestAnimationFrame(gameLoop);
