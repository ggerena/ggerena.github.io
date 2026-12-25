window.MochiGames = (() => {
  let activeCleanup = null;

  function stop() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function createSession() {
    const timers = new Set();
    const intervals = new Set();
    let rafId = 0;
    let ended = false;

    return {
      isEnded: () => ended,
      setTimeout(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!ended) fn();
        }, ms);
        timers.add(id);
        return id;
      },
      setInterval(fn, ms) {
        const id = setInterval(() => {
          if (!ended) fn();
        }, ms);
        intervals.add(id);
        return id;
      },
      setRaf(id) {
        rafId = id;
      },
      cleanup() {
        ended = true;
        timers.forEach((id) => clearTimeout(id));
        intervals.forEach((id) => clearInterval(id));
        timers.clear();
        intervals.clear();
        if (rafId) cancelAnimationFrame(rafId);
      }
    };
  }

  function finishGame(session, body, hud, title, summary, reward, onReward) {
    if (session.isEnded()) return;
    session.cleanup();
    activeCleanup = null;
    hud.textContent = `+${reward} ⭐`;
    body.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'game-result';
    const h = document.createElement('h3');
    h.textContent = title;
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = summary;
    box.append(h, p);
    body.appendChild(box);
    onReward(reward);
  }

  function buildTubScene(body) {
    const scene = document.createElement('div');
    scene.className = 'tub-scene';
    const cat = document.createElement('div');
    cat.className = 'tub-cat';
    cat.textContent = '🐱';
    const foam = document.createElement('div');
    foam.className = 'tub-foam';
    scene.append(cat, foam);
    body.appendChild(scene);
    return { cat, foam };
  }

  function startBubbles(body, hud, onReward, playTone) {
    stop();
    const session = createSession();
    activeCleanup = () => session.cleanup();
    body.innerHTML = '';

    const st = { popped: 0, points: 0, timeLeft: 20 };
    hud.textContent = '🫧 0 · 20s';
    const { cat, foam } = buildTubScene(body);
    const slots = [
      { x: 14, y: 12 }, { x: 58, y: 12 },
      { x: 24, y: 42 }, { x: 64, y: 44 },
      { x: 12, y: 66 }, { x: 52, y: 68 }
    ];
    const used = new Set();

    const spawnBubble = () => {
      if (used.size >= 4) return;
      const free = slots.map((_, i) => i).filter((i) => !used.has(i));
      if (!free.length) return;
      const idx = free[Math.floor(Math.random() * free.length)];
      used.add(idx);

      const isSpecial = (st.popped + used.size) % 5 === 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bubble-btn${isSpecial ? ' bubble-special' : ''}`;
      btn.textContent = isSpecial ? '✨' : '🫧';
      btn.style.left = `${slots[idx].x}%`;
      btn.style.top = `${slots[idx].y}%`;

      const remove = () => { used.delete(idx); btn.remove(); };
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (session.isEnded() || !btn.isConnected) return;
        remove();
        st.popped += 1;
        st.points += isSpecial ? 3 : 1;
        playTone(isSpecial ? 860 : 540 + Math.min(st.popped * 20, 300), 0.08);
        cat.textContent = st.popped % 5 === 0 ? '😻' : '😺';
        foam.style.opacity = String(Math.max(0.15, 1 - st.popped * 0.05));
        hud.textContent = `🫧 ${st.popped} · ${st.timeLeft}s`;
        session.setTimeout(() => { cat.textContent = '🐱'; }, 350);
      });

      body.appendChild(btn);
      session.setTimeout(() => { if (btn.isConnected) remove(); }, 2600);
    };

    spawnBubble();
    session.setInterval(spawnBubble, 700);
    session.setInterval(() => {
      st.timeLeft -= 1;
      hud.textContent = `🫧 ${st.popped} · ${st.timeLeft}s`;
      if (st.timeLeft <= 0) {
        const reward = Math.min(20, 5 + st.points);
        finishGame(session, body, hud, '¡Gatito reluciente! 🫧🐱', `Reventaste ${st.popped} burbujas y ganaste +${reward} ⭐`, reward, onReward);
      }
    }, 1000);
  }

  function buildTeaDom(body) {
    const topRow = document.createElement('div');
    topRow.className = 'tea-barista';
    const cat = document.createElement('span');
    cat.textContent = '🐱';
    const pot = document.createElement('span');
    pot.className = 'tea-pot';
    pot.textContent = '🫖';
    topRow.append(cat, pot);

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
    btn.textContent = 'Mantén para servir tecito 🍵';

    const hint = document.createElement('p');
    hint.className = 'muted small';
    hint.textContent = 'Suelta dentro de la franja verde.';
    body.append(topRow, cup, btn, hint);
    return { cat, pot, target, fill, btn, hint };
  }

  function teaFeedback(level, zone) {
    if (level >= zone.min && level <= zone.max) return { exact: true, text: '¡Justo! Qué rico tecito ✨' };
    if (level < zone.min) return { exact: false, text: 'Faltó poquito, ¡igual rico! 💕' };
    return { exact: false, text: '¡Bien llenita! 🍵' };
  }

  function startTea(body, hud, onReward, playTone) {
    stop();
    const session = createSession();
    activeCleanup = () => session.cleanup();
    body.innerHTML = '';

    const zones = [{ min: 58, max: 84 }, { min: 64, max: 84 }, { min: 68, max: 84 }];
    const st = { round: 0, level: 0, pouring: false, locked: false, ptr: null, lastTs: 0, points: 0 };
    hud.textContent = '🍵 Taza 1/3';
    const ui = buildTeaDom(body);

    const applyZone = () => {
      const z = zones[st.round];
      ui.target.style.bottom = `${z.min}%`;
      ui.target.style.height = `${z.max - z.min}%`;
    };
    applyZone();

    const completeCup = () => {
      st.pouring = false;
      st.locked = true;
      st.ptr = null;
      ui.pot.classList.remove('pouring');
      const fb = teaFeedback(st.level, zones[st.round]);
      st.points += fb.exact ? 5 : 2;
      playTone(fb.exact ? 760 : 500, 0.12);
      ui.cat.textContent = fb.exact ? '😻' : '😺';
      ui.hint.textContent = fb.text;
      st.round += 1;
      if (st.round >= 3) {
        session.setTimeout(() => {
          const reward = Math.min(20, 5 + st.points);
          finishGame(session, body, hud, '¡Tecito gatuno listo! 🍵🐱', `Serviste 3 tazas y ganaste +${reward} ⭐`, reward, onReward);
        }, 650);
        return;
      }
      session.setTimeout(() => {
        st.level = 0;
        ui.fill.style.height = '0%';
        ui.cat.textContent = '🐱';
        applyZone();
        hud.textContent = `🍵 Taza ${st.round + 1}/3`;
        ui.hint.textContent = 'Suelta dentro de la franja verde.';
        st.locked = false;
      }, 650);
    };

    const tick = (ts) => {
      if (!st.pouring || session.isEnded()) return;
      const dt = Math.min(0.05, (ts - st.lastTs) / 1000);
      st.lastTs = ts;
      st.level = Math.min(100, st.level + dt * 24);
      ui.fill.style.height = `${st.level}%`;
      if (st.level >= 100) return completeCup();
      session.setRaf(requestAnimationFrame(tick));
    };

    ui.btn.addEventListener('pointerdown', (e) => {
      if (st.pouring || st.locked || st.round >= 3) return;
      st.ptr = e.pointerId;
      ui.btn.setPointerCapture(e.pointerId);
      st.pouring = true;
      st.lastTs = performance.now();
      ui.pot.classList.add('pouring');
      playTone(420, 0.06);
      session.setRaf(requestAnimationFrame(tick));
    });
    ui.btn.addEventListener('pointerup', (e) => { if (st.pouring && e.pointerId === st.ptr) completeCup(); });
    ui.btn.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== st.ptr) return;
      st.pouring = false;
      st.ptr = null;
      st.level = 0;
      ui.pot.classList.remove('pouring');
      ui.fill.style.height = '0%';
    });
  }

  function drawFish(ctx, x, y, color, isGold) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-21, -7);
    ctx.lineTo(-21, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4A3742';
    ctx.beginPath();
    ctx.arc(6, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (isGold) {
      ctx.strokeStyle = '#FFF8F3';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCatchFrame(ctx, canvas, st, dt, hud, playTone) {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#E8F7FF');
    grad.addColorStop(1, '#FFF8F3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = st.fishes.length - 1; i >= 0; i -= 1) {
      const f = st.fishes[i];
      f.y += f.vy * dt;
      drawFish(ctx, f.x, f.y, f.color, f.isGold);
      if (Math.abs(f.x - st.px) < 30 && Math.abs(f.y - 196) < 24) {
        st.fishes.splice(i, 1);
        st.caught += 1;
        const pts = f.isGold ? 3 : 1;
        st.points += pts;
        st.bounce = 1;
        st.pops.push({ x: f.x, y: 184, txt: `+${pts}`, life: 0.65 });
        playTone(f.isGold ? 880 : 640, 0.08);
        hud.textContent = `🐟 ${st.caught} · ${st.timeLeft}s`;
      } else if (f.y > canvas.height + 20) {
        st.fishes.splice(i, 1);
      }
    }

    st.bounce = Math.max(0, st.bounce - dt * 5);
    const catY = 202 - Math.sin(st.bounce * Math.PI) * 8;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '34px sans-serif';
    ctx.fillText('🐱', st.px, catY - 12);
    ctx.font = '24px sans-serif';
    ctx.fillText('🧺', st.px, catY + 14);

    for (let i = st.pops.length - 1; i >= 0; i -= 1) {
      const p = st.pops[i];
      p.life -= dt;
      p.y -= dt * 36;
      if (p.life <= 0) {
        st.pops.splice(i, 1);
      } else {
        ctx.globalAlpha = p.life / 0.65;
        ctx.fillStyle = '#FB6F92';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(p.txt, p.x, p.y);
        ctx.globalAlpha = 1;
      }
    }
  }

  function startCatch(body, hud, onReward, playTone) {
    stop();
    const session = createSession();
    activeCleanup = () => session.cleanup();
    body.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 250;
    canvas.className = 'catch-canvas';
    body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const st = { px: 150, bounce: 0, caught: 0, points: 0, timeLeft: 20, ptr: null, lastTs: performance.now(), fishes: [], pops: [] };

    const updatePos = (e) => {
      const rect = canvas.getBoundingClientRect();
      st.px = Math.max(28, Math.min(canvas.width - 28, ((e.clientX - rect.left) / rect.width) * canvas.width));
    };
    canvas.addEventListener('pointerdown', (e) => { if (st.ptr === null) { st.ptr = e.pointerId; canvas.setPointerCapture(e.pointerId); updatePos(e); } });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerId === st.ptr) updatePos(e); });
    const rel = (e) => { if (e.pointerId === st.ptr) st.ptr = null; };
    canvas.addEventListener('pointerup', rel);
    canvas.addEventListener('pointercancel', rel);

    const spawnFish = () => {
      const isGold = Math.random() < 0.18;
      const color = isGold ? '#FFD166' : (Math.random() < 0.5 ? '#72EFDD' : '#FF8FAB');
      st.fishes.push({ x: 26 + Math.random() * (canvas.width - 52), y: -14, vy: isGold ? 128 : 92 + Math.random() * 38, color, isGold });
    };

    spawnFish();
    session.setInterval(spawnFish, 680);
    session.setInterval(() => {
      st.timeLeft -= 1;
      hud.textContent = `🐟 ${st.caught} · ${st.timeLeft}s`;
      if (st.timeLeft <= 0) {
        const reward = Math.min(20, 5 + st.points);
        finishGame(session, body, hud, '¡Pesca gatuna lista! 🐱🐟', `¡Atrapaste ${st.caught} pececitos! Ganaste +${reward} ⭐`, reward, onReward);
      }
    }, 1000);

    const loop = (ts) => {
      if (session.isEnded()) return;
      const dt = Math.min(0.05, (ts - st.lastTs) / 1000);
      st.lastTs = ts;
      drawCatchFrame(ctx, canvas, st, dt, hud, playTone);
      session.setRaf(requestAnimationFrame(loop));
    };

    hud.textContent = '🐟 0 · 20s';
    session.setRaf(requestAnimationFrame(loop));
  }

  return { startBubbles, startTea, startCatch, stop };
})();
