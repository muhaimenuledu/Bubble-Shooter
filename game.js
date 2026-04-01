(function () {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const scoreText = document.getElementById("score-text");
  const livesText = document.getElementById("lives-text");
  const timeText = document.getElementById("time-text");
  const menu = document.getElementById("menu");
  const startBtn = document.getElementById("start-btn");

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const keys = new Set();
  const mouse = { x: WIDTH / 2, y: HEIGHT / 2, down: false };

  const state = {
    mode: "start",
    score: 0,
    lives: 5,
    timeLeft: 60,
    spawnCooldown: 0.8,
    spawnTimer: 0.4,
    shootCooldown: 0.16,
    shootTimer: 0,
    player: {
      x: WIDTH / 2,
      y: HEIGHT - 48,
      speed: 320,
      radius: 22,
      angle: -Math.PI / 2,
    },
    darts: [],
    balloons: [],
    nextId: 1,
    frame: 0,
  };

  function resetGame() {
    state.mode = "playing";
    state.score = 0;
    state.lives = 5;
    state.timeLeft = 60;
    state.spawnTimer = 0.2;
    state.shootTimer = 0;
    state.player.x = WIDTH / 2;
    state.player.y = HEIGHT - 48;
    state.player.angle = -Math.PI / 2;
    state.darts = [];
    state.balloons = [];
    state.frame = 0;
    menu.classList.add("hidden");
    render();
  }

  function worldFromMouse(event) {
    const rect = canvas.getBoundingClientRect();
    const sx = WIDTH / rect.width;
    const sy = HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * sx,
      y: (event.clientY - rect.top) * sy,
    };
  }

  function spawnBalloon() {
    const radius = 18 + Math.random() * 16;
    const speed = 40 + Math.random() * 60;
    state.balloons.push({
      id: state.nextId++,
      x: 40 + Math.random() * (WIDTH - 80),
      y: HEIGHT + radius + Math.random() * 50,
      vx: (Math.random() - 0.5) * 30,
      vy: -speed,
      radius,
      colorHue: 330 + Math.random() * 90,
    });
  }

  function shoot() {
    if (state.mode !== "playing" || state.shootTimer > 0) return;
    const angle = state.player.angle;
    state.shootTimer = state.shootCooldown;
    state.darts.push({
      id: state.nextId++,
      x: state.player.x + Math.cos(angle) * 30,
      y: state.player.y + Math.sin(angle) * 30,
      vx: Math.cos(angle) * 480,
      vy: Math.sin(angle) * 480,
      radius: 5,
    });
  }

  function setMenuText(textLines) {
    const card = menu.querySelector(".menu-card");
    card.innerHTML = "";
    const title = document.createElement("h1");
    title.textContent = textLines[0];
    card.appendChild(title);
    for (let i = 1; i < textLines.length; i += 1) {
      const p = document.createElement("p");
      p.textContent = textLines[i];
      card.appendChild(p);
    }
    const button = document.createElement("button");
    button.id = "start-btn";
    button.textContent = "Start Game";
    button.addEventListener("click", resetGame);
    card.appendChild(button);
  }

  function update(dt) {
    if (state.mode !== "playing") return;

    state.frame += 1;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.mode = "won";
      menu.classList.remove("hidden");
      setMenuText([
        "Round Over",
        `Score: ${state.score}`,
        "You survived the balloon rush.",
        "Press Enter or click Start Game to play again.",
      ]);
      return;
    }

    const movingLeft = keys.has("arrowleft") || keys.has("a");
    const movingRight = keys.has("arrowright") || keys.has("d");
    const moveDir = (movingRight ? 1 : 0) - (movingLeft ? 1 : 0);
    state.player.x += moveDir * state.player.speed * dt;
    state.player.x = Math.max(30, Math.min(WIDTH - 30, state.player.x));

    const dx = mouse.x - state.player.x;
    const dy = mouse.y - state.player.y;
    state.player.angle = Math.atan2(dy, dx);

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(0.25, state.spawnCooldown - state.score * 0.01);
      spawnBalloon();
    }

    if (mouse.down) {
      shoot();
    }
    state.shootTimer = Math.max(0, state.shootTimer - dt);

    for (const dart of state.darts) {
      dart.x += dart.vx * dt;
      dart.y += dart.vy * dt;
    }

    for (const balloon of state.balloons) {
      balloon.x += balloon.vx * dt;
      balloon.y += balloon.vy * dt;
      balloon.x = Math.max(balloon.radius, Math.min(WIDTH - balloon.radius, balloon.x));
      if (balloon.x === balloon.radius || balloon.x === WIDTH - balloon.radius) {
        balloon.vx *= -1;
      }
    }

    const aliveDarts = [];
    for (const dart of state.darts) {
      if (dart.x > -20 && dart.x < WIDTH + 20 && dart.y > -20 && dart.y < HEIGHT + 20) {
        aliveDarts.push(dart);
      }
    }
    state.darts = aliveDarts;

    const remainingBalloons = [];
    for (const balloon of state.balloons) {
      if (balloon.y + balloon.radius < 0) {
        state.lives -= 1;
        continue;
      }
      let popped = false;
      for (let i = 0; i < state.darts.length; i += 1) {
        const dart = state.darts[i];
        const dist = Math.hypot(dart.x - balloon.x, dart.y - balloon.y);
        if (dist < dart.radius + balloon.radius) {
          state.score += 10;
          state.darts.splice(i, 1);
          popped = true;
          break;
        }
      }
      if (!popped) remainingBalloons.push(balloon);
    }
    state.balloons = remainingBalloons;

    if (state.lives <= 0) {
      state.mode = "lost";
      menu.classList.remove("hidden");
      setMenuText([
        "Game Over",
        `Score: ${state.score}`,
        "Too many balloons escaped.",
        "Press Enter or click Start Game to try again.",
      ]);
    }
  }

  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grad.addColorStop(0, "#8ad7ff");
    grad.addColorStop(0.7, "#a7e8ff");
    grad.addColorStop(1, "#d9f5ff");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    for (let i = 0; i < 4; i += 1) {
      const cx = ((state.frame * 0.4 + i * 180) % (WIDTH + 220)) - 110;
      const cy = 70 + i * 80;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 55, 23, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 3, 50, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const { x, y, angle } = state.player;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#1d4f70";
    ctx.fillRect(-8, -6, 42, 12);
    ctx.restore();

    ctx.fillStyle = "#234f6d";
    ctx.beginPath();
    ctx.arc(x, y, state.player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4d8bb3";
    ctx.beginPath();
    ctx.arc(x - 8, y - 8, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBalloons() {
    for (const balloon of state.balloons) {
      const color = `hsl(${balloon.colorHue} 88% 60%)`;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(balloon.x, balloon.y, balloon.radius * 0.82, balloon.radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(50,50,50,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(balloon.x, balloon.y + balloon.radius - 2);
      ctx.lineTo(balloon.x, balloon.y + balloon.radius + 22);
      ctx.stroke();
    }
  }

  function drawDarts() {
    ctx.fillStyle = "#f3a31f";
    for (const dart of state.darts) {
      ctx.beginPath();
      ctx.arc(dart.x, dart.y, dart.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOverlay() {
    if (state.mode === "playing") return;
    ctx.fillStyle = "rgba(5, 30, 40, 0.4)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px Trebuchet MS";
    ctx.textAlign = "center";
    if (state.mode === "start") {
      ctx.fillText("Balloon Shooter", WIDTH / 2, HEIGHT / 2 - 20);
      ctx.font = "20px Trebuchet MS";
      ctx.fillText("Press Start to Begin", WIDTH / 2, HEIGHT / 2 + 24);
    } else if (state.mode === "lost") {
      ctx.fillText("Game Over", WIDTH / 2, HEIGHT / 2);
    } else if (state.mode === "won") {
      ctx.fillText("Round Clear", WIDTH / 2, HEIGHT / 2);
    }
  }

  function render() {
    drawSky();
    drawBalloons();
    drawDarts();
    drawPlayer();
    drawOverlay();

    scoreText.textContent = `Score: ${state.score}`;
    livesText.textContent = `Lives: ${state.lives}`;
    timeText.textContent = `Time: ${state.timeLeft.toFixed(1)}`;
  }

  function renderGameToText() {
    const payload = {
      coordinateSystem: "origin=(0,0) top-left; +x right; +y down",
      mode: state.mode,
      player: {
        x: Number(state.player.x.toFixed(1)),
        y: Number(state.player.y.toFixed(1)),
        angle: Number(state.player.angle.toFixed(3)),
        speed: state.player.speed,
        shootCooldownRemaining: Number(state.shootTimer.toFixed(3)),
      },
      balloons: state.balloons.map((b) => ({
        id: b.id,
        x: Number(b.x.toFixed(1)),
        y: Number(b.y.toFixed(1)),
        vx: Number(b.vx.toFixed(1)),
        vy: Number(b.vy.toFixed(1)),
        r: Number(b.radius.toFixed(1)),
      })),
      darts: state.darts.map((d) => ({
        id: d.id,
        x: Number(d.x.toFixed(1)),
        y: Number(d.y.toFixed(1)),
        vx: Number(d.vx.toFixed(1)),
        vy: Number(d.vy.toFixed(1)),
      })),
      score: state.score,
      lives: state.lives,
      timeLeft: Number(state.timeLeft.toFixed(2)),
    };
    return JSON.stringify(payload);
  }

  window.render_game_to_text = renderGameToText;
  window.advanceTime = (ms) => {
    const step = 1000 / 60;
    const count = Math.max(1, Math.round(ms / step));
    for (let i = 0; i < count; i += 1) {
      update(1 / 60);
    }
    render();
  };

  let lastTime = 0;
  let accumulator = 0;
  const fixedDelta = 1 / 60;

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    accumulator += dt;
    while (accumulator >= fixedDelta) {
      update(fixedDelta);
      accumulator -= fixedDelta;
    }
    render();
    requestAnimationFrame(loop);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener("keydown", (event) => {
    keys.add(event.key.toLowerCase());
    if (event.key === " " || event.key === "Spacebar") {
      shoot();
    }
    if (event.key.toLowerCase() === "f") {
      toggleFullscreen();
    }
    if (event.key === "Enter" && state.mode !== "playing") {
      resetGame();
    }
  });

  document.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  });

  canvas.addEventListener("mousemove", (event) => {
    const pos = worldFromMouse(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
  });

  canvas.addEventListener("mousedown", (event) => {
    if (event.button !== 0) return;
    const pos = worldFromMouse(event);
    mouse.x = pos.x;
    mouse.y = pos.y;
    mouse.down = true;
    shoot();
  });

  canvas.addEventListener("mouseup", () => {
    mouse.down = false;
  });

  canvas.addEventListener("mouseleave", () => {
    mouse.down = false;
  });

  startBtn.addEventListener("click", resetGame);

  render();
  requestAnimationFrame(loop);
})();
