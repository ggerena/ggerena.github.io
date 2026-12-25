window.MochiGames = (() => {
  let activeCleanup = null;

  function stop() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function finishGame(body, hud, title, reward, onReward) {
    stop();
    hud.textContent = `+${reward} ⭐`;
    body.innerHTML = '';
    const box = document.createElement('div');
    box.style.textAlign = 'center';
    const h = document.createElement('h3');
    h.textContent = title;
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = `¡Qué lindo! Ganaste +${reward} ⭐ para tu mascota.`;
    box.append(h, p);
    body.appendChild(box);
    onReward(reward);
  }

  function startBubbles(body, hud, onReward, playTone) {
    stop();
    body.innerHTML = '';
    let score = 0;
    let timeLeft = 12;
    hud.textContent = `🫧 0 · 12s`;

    const spawnBubble = () => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bubble-btn';
      btn.textContent = Math.random() > 0.3 ? '⭐' : '🫧';
      const maxX = Math.max(20, body.clientWidth - 64);
      const maxY = Math.max(20, body.clientHeight - 64);
      btn.style.left = `${10 + Math.random() * maxX}px`;
      btn.style.top = `${10 + Math.random() * maxY}px`;
      const pop = () => {
        if (!btn.isConnected) return;
        btn.remove();
        score += 1;
        playTone(580 + Math.min(score * 25, 350), 0.08);
        hud.textContent = `🫧 ${score} · ${timeLeft}s`;
      };
      btn.addEventListener('pointerdown', pop);
      body.appendChild(btn);
      setTimeout(() => btn.remove(), 2200);
    };

    spawnBubble();
    const spawner = setInterval(spawnBubble, 650);
    const timer = setInterval(() => {
      timeLeft -= 1;
      hud.textContent = `🫧 ${score} · ${timeLeft}s`;
      if (timeLeft <= 0) {
        const reward = Math.max(5, Math.min(20, 5 + score));
        finishGame(body, hud, '¡Baño espumoso listo! 🫧', reward, onReward);
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawner);
      clearInterval(timer);
    };
  }

  function startTea(body, hud, onReward, playTone) {
    stop();
    body.innerHTML = '';
    let round = 1;
    let level = 0;
    let pouring = false;
    let rafId = 0;
    let totalBonus = 0;
    hud.textContent = `🍵 Ronda 1/3`;

    const cup = document.createElement('div');
    cup.className = 'tea-cup';
    const target = document.createElement('div');
    target.className = 'tea-target';
    const fill = document.createElement('div');
    fill.className = 'tea-fill';
    cup.append(fill, target);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = 'Mantén presionado para servir 🍵';

    const hint = document.createElement('p');
    hint.className = 'muted small';
    hint.textContent = 'Suelta dentro de la franja verde.';

    body.append(cup, btn, hint);

    const tick = () => {
      if (!pouring) return;
      level = Math.min(100, level + 1.35);
      fill.style.height = `${level}%`;
      if (level >= 100) {
        release();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const release = () => {
      if (!pouring) return;
      pouring = false;
      cancelAnimationFrame(rafId);
      const perfect = level >= 64 && level <= 86;
      totalBonus += perfect ? 5 : 2;
      playTone(perfect ? 720 : 480, 0.12);
      hint.textContent = perfect ? '¡Exacto! Qué rico tecito ✨' : '¡Casi! Igual quedó rico 💕';
      round += 1;
      if (round > 3) {
        setTimeout(() => {
          finishGame(body, hud, '¡Tecito listo! 🍵', 5 + totalBonus, onReward);
        }, 450);
      } else {
        setTimeout(() => {
          level = 0;
          fill.style.height = '0%';
          hud.textContent = `🍵 Ronda ${round}/3`;
          hint.textContent = 'Suelta dentro de la franja verde.';
        }, 550);
      }
    };

    btn.addEventListener('pointerdown', () => {
      if (pouring || round > 3) return;
      pouring = true;
      playTone(420, 0.06);
      rafId = requestAnimationFrame(tick);
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);

    activeCleanup = () => {
      pouring = false;
      cancelAnimationFrame(rafId);
    };
  }

  function startCatch(body, hud, onReward, playTone) {
    stop();
    body.innerHTML = '';
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 250;
    canvas.style.width = '100%';
    canvas.style.maxWidth = '320px';
    canvas.style.height = '250px';
    canvas.style.borderRadius = '14px';
    canvas.style.background = '#FFFDF9';
    body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let px = 150;
    let score = 0;
    let timeLeft = 12;
    const drops = [];
    const icons = ['🐟', '🧶', '⭐', '🐾'];
    let rafId = 0;

    const move = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      px = Math.max(24, Math.min(canvas.width - 24, x));
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', move);

    const spawner = setInterval(() => {
      drops.push({
        x: 22 + Math.random() * (canvas.width - 44),
        y: -16,
        vy: 2.1 + Math.random() * 1.4,
        icon: icons[Math.floor(Math.random() * icons.length)]
      });
    }, 520);

    const timer = setInterval(() => {
      timeLeft -= 1;
      hud.textContent = `🐟 ${score} · ${timeLeft}s`;
      if (timeLeft <= 0) {
        const reward = Math.max(6, Math.min(20, 6 + score));
        finishGame(body, hud, '¡Premios gatunos atrapados! 🐱🐟', reward, onReward);
      }
    }, 1000);

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = drops.length - 1; i >= 0; i -= 1) {
        const d = drops[i];
        d.y += d.vy;
        ctx.fillText(d.icon, d.x, d.y);
        if (Math.abs(d.x - px) < 28 && Math.abs(d.y - 218) < 24) {
          drops.splice(i, 1);
          score += 1;
          playTone(640, 0.07);
          hud.textContent = `🐟 ${score} · ${timeLeft}s`;
        } else if (d.y > canvas.height + 20) {
          drops.splice(i, 1);
        }
      }

      ctx.font = '32px sans-serif';
      ctx.fillText('🐱', px, 222);
      rafId = requestAnimationFrame(loop);
    };

    hud.textContent = `🐟 0 · 12s`;
    rafId = requestAnimationFrame(loop);

    activeCleanup = () => {
      clearInterval(spawner);
      clearInterval(timer);
      cancelAnimationFrame(rafId);
    };
  }

  return { startBubbles, startTea, startCatch, stop };
})();
