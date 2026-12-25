(() => {
  const STORAGE_KEY = 'mochimeds_state_v1';
  const TELEMETRY_URL = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';
  const FEEDBACK_URL = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/feedback';
  const GAME_SLUG = 'mochimeds';
  const APP_VERSION = '1.2.1';
  const SESSION_ID = `s${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

  const PETS = [
    { id: 'mochi', name: 'Mochi', emoji: '🐱', body: '#FFFFFF', ear: '#FFB3C6', eye: '#4A3742', stripe: '#FFE5EC' },
    { id: 'miel', name: 'Miel', emoji: '🐈', body: '#FFE5B4', ear: '#FFA69E', eye: '#4A3742', stripe: '#F4A261' },
    { id: 'kuro', name: 'Kuro', emoji: '🐈‍⬛', body: '#4A3F4B', ear: '#FFB3C6', eye: '#FFD166', stripe: '#3A303B' },
    { id: 'nube', name: 'Nube', emoji: '🐾', body: '#F1EFF7', ear: '#E0C3FC', eye: '#4A3742', stripe: '#D8CEF2' }
  ];

  const ACCESSORIES = [
    { id: 'none', name: 'Sin accesorio', emoji: '🐾', cost: 0 },
    { id: 'bell', name: 'Cascabelito', emoji: '🔔', cost: 10 },
    { id: 'flower', name: 'Florcita', emoji: '🌸', cost: 20 },
    { id: 'bow', name: 'Lacito rosa', emoji: '🎀', cost: 30 },
    { id: 'fish', name: 'Pececito', emoji: '🐟', cost: 40 },
    { id: 'crown', name: 'Coronita', emoji: '👑', cost: 55 }
  ];

  const SAMPLE_BLOCKS = [
    { id: 'b1', time: '08:00', title: 'Mañana temprano', weekday: ['Hábito 1 (L–V)'], weekend: ['Hábito 1 (S–D)'] },
    { id: 'b2', time: '09:00', title: 'Desayuno', all: ['Vitamina mañana', 'Vaso de agua'] },
    { id: 'b3', time: '13:45', title: 'Post-almuerzo', all: ['Suplemento tarde'] },
    { id: 'b4', time: '22:30', title: 'Antes de dormir', all: ['Rutina noche', 'Descanso'] }
  ];

  const defaultState = () => ({
    petId: 'mochi',
    petName: 'Mochi',
    accessory: 'none',
    unlocked: ['none'],
    stars: 0,
    sound: true,
    useShortcut: false,
    telemetry: true,
    blocks: [],
    history: {}
  });

  let state = loadState();
  let audioCtx = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return { ...defaultState(), ...JSON.parse(raw) };
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getLogicalDate(now = new Date()) {
    const d = new Date(now);
    if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return { key: `${y}-${m}-${day}`, isWeekend: d.getDay() === 0 || d.getDay() === 6, dateObj: d };
  }

  function getItemsForDay(block, isWeekend) {
    const base = Array.isArray(block.all) ? block.all : [];
    const extra = isWeekend ? (block.weekend || []) : (block.weekday || []);
    return [...base, ...extra];
  }

  function playTone(freq = 540, dur = 0.09) {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {
      return;
    }
  }

  function sendTelemetry(eventName, level) {
    if (!state.telemetry) return;
    const payload = {
      game: GAME_SLUG,
      event: eventName,
      sid: SESSION_ID,
      pwa: window.matchMedia('(display-mode: standalone)').matches ? 1 : 0,
      meta: APP_VERSION
    };
    if (level) payload.level = String(level);
    try {
      fetch(TELEMETRY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(() => {});
    } catch {
      return;
    }
  }

  function countLast7Days() {
    let doneDays = 0;
    const base = getLogicalDate().dateObj;
    const totalBlocks = state.blocks.length;
    if (!totalBlocks) return 0;
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(base);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayLog = state.history[key] || {};
      if (Object.keys(dayLog).length >= totalBlocks) doneDays += 1;
    }
    return doneDays;
  }

  function renderPetSvg() {
    const pet = PETS.find((p) => p.id === state.petId) || PETS[0];
    const acc = ACCESSORIES.find((a) => a.id === state.accessory);
    const accText = acc && acc.id !== 'none'
      ? `<text x="50" y="23" text-anchor="middle" font-size="21">${acc.emoji}</text>`
      : '';
    return `
      <svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">
        <path d="M23 44 L17 20 L40 34 Z" fill="${pet.body}" stroke="#4A3742" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M77 44 L83 20 L60 34 Z" fill="${pet.body}" stroke="#4A3742" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M25 40 L21 26 L35 35 Z" fill="${pet.ear}"/>
        <path d="M75 40 L79 26 L65 35 Z" fill="${pet.ear}"/>
        <circle cx="50" cy="59" r="30" fill="${pet.body}" stroke="#4A3742" stroke-width="3.2"/>
        <path d="M44 31 L46 38 M50 30 L50 38 M56 31 L54 38" stroke="${pet.stripe}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="38" cy="56" r="3.8" fill="${pet.eye}"/>
        <circle cx="62" cy="56" r="3.8" fill="${pet.eye}"/>
        <circle cx="36.8" cy="54.6" r="1.2" fill="#FFFFFF"/>
        <circle cx="60.8" cy="54.6" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="30" cy="63" rx="5" ry="2.8" fill="#FFB3C6" opacity="0.8"/>
        <ellipse cx="70" cy="63" rx="5" ry="2.8" fill="#FFB3C6" opacity="0.8"/>
        <polygon points="48,60 52,60 50,62.5" fill="#FF8FAB"/>
        <path d="M44 64 Q47 67 50 64 Q53 67 56 64" fill="none" stroke="#4A3742" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M16 58 L27 60 M16 64 L27 63 M84 58 L73 60 M84 64 L73 63" stroke="#4A3742" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>
        ${accText}
      </svg>`;
  }

  function renderHeader() {
    const { isWeekend, dateObj } = getLogicalDate();
    const dayName = dateObj.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short' });
    document.getElementById('today-label').textContent = `${dayName} · ${isWeekend ? 'Fin de semana' : 'Lun–Vie'}`;
    document.getElementById('streak-count').textContent = `${countLast7Days()}/7`;
    document.getElementById('star-count').textContent = String(state.stars);
    document.getElementById('sound-toggle').textContent = state.sound ? '🔊' : '🔇';
  }

  function renderPet(customMessage) {
    const stage = document.getElementById('pet-stage');
    stage.innerHTML = renderPetSvg();
    document.getElementById('pet-name').textContent = state.petName || 'Mochi';
    const level = 1 + Math.floor(state.stars / 30);
    document.getElementById('pet-level').textContent = `Nv. ${level}`;
    if (customMessage) document.getElementById('pet-bubble').textContent = customMessage;
  }

  function renderBlocks() {
    const list = document.getElementById('blocks-list');
    const empty = document.getElementById('empty-state');
    const { key, isWeekend } = getLogicalDate();
    const dayLog = state.history[key] || {};
    const paramBlock = new URLSearchParams(window.location.search).get('bloque');

    list.innerHTML = '';
    if (!state.blocks.length) {
      empty.classList.remove('hidden');
      document.getElementById('day-progress-fill').style.width = '0%';
      document.getElementById('day-progress-text').textContent = '0/0 bloques';
      return;
    }
    empty.classList.add('hidden');

    let doneCount = 0;
    state.blocks.forEach((block, idx) => {
      const doneAt = dayLog[block.id];
      if (doneAt) doneCount += 1;
      const items = getItemsForDay(block, isWeekend);

      const card = document.createElement('article');
      card.className = `block-card${doneAt ? ' done' : ''}${paramBlock === block.id ? ' highlight' : ''}`;

      const head = document.createElement('div');
      head.className = 'block-head';
      const time = document.createElement('span');
      time.className = 'block-time';
      time.textContent = block.time || `Bloque ${idx + 1}`;
      const title = document.createElement('h3');
      title.className = 'block-title';
      title.textContent = block.title || `Bloque ${idx + 1}`;
      head.append(time, title);

      const ul = document.createElement('ul');
      ul.className = 'items-ul';
      items.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = `${doneAt ? '✅' : '🌸'} ${item}`;
        ul.appendChild(li);
      });

      const actions = document.createElement('div');
      actions.className = 'block-actions';

      if (doneAt) {
        const meta = document.createElement('span');
        meta.className = 'done-meta';
        meta.textContent = `✓ Listo a las ${doneAt}`;
        const undo = document.createElement('button');
        undo.type = 'button';
        undo.className = 'btn btn-ghost';
        undo.textContent = 'Deshacer';
        undo.addEventListener('click', () => undoBlock(block.id));
        actions.append(meta, undo);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-primary btn-full';
        btn.textContent = '¡Listo, me lo tomé! ✨';
        btn.addEventListener('click', () => completeBlock(block));
        actions.appendChild(btn);
      }

      card.append(head, ul, actions);
      list.appendChild(card);
    });

    const pct = Math.round((doneCount / state.blocks.length) * 100);
    document.getElementById('day-progress-fill').style.width = `${pct}%`;
    document.getElementById('day-progress-text').textContent = `${doneCount}/${state.blocks.length} bloques`;
  }

  function completeBlock(block) {
    const { key } = getLogicalDate();
    if (!state.history[key]) state.history[key] = {};
    const nowStr = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false });
    state.history[key][block.id] = nowStr;
    state.stars += 10;
    saveState();

    playTone(660, 0.1);
    setTimeout(() => playTone(880, 0.14), 90);
    sendTelemetry('block_done', block.id);

    const allDone = Object.keys(state.history[key]).length >= state.blocks.length;
    if (allDone) sendTelemetry('day_complete', 'all');

    renderAll(allDone ? '¡Miau! ¡Día completo, qué orgullo! 🐱🏆' : '¡Purrr! ¡Súper bien! +10 ⭐ para tu gatito ✨');
    bouncePet();
    openCelebrateModal(allDone);

    if (state.useShortcut) {
      setTimeout(() => {
        window.location.href = `shortcuts://run-shortcut?name=MochiListo&input=text&text=${encodeURIComponent(block.id)}`;
      }, 600);
    }
  }

  function undoBlock(blockId) {
    const { key } = getLogicalDate();
    if (state.history[key] && state.history[key][blockId]) {
      delete state.history[key][blockId];
      state.stars = Math.max(0, state.stars - 10);
      saveState();
      sendTelemetry('block_undo', blockId);
      renderAll('Listo, quedó pendiente de nuevo 🌸');
    }
  }

  function bouncePet() {
    const stage = document.getElementById('pet-stage');
    stage.classList.remove('bounce');
    void stage.offsetWidth;
    stage.classList.add('bounce');
  }

  function openCelebrateModal(allDone) {
    document.getElementById('modal-emoji').textContent = allDone ? '🏆' : '🎉';
    document.getElementById('modal-title').textContent = allDone ? '¡Día completo!' : '¡Bloque listo!';
    document.getElementById('modal-msg').textContent = allDone
      ? 'Completaste todos tus bloques de hoy. Ganaste +10 ⭐'
      : 'Ganaste +10 ⭐. ¿Quieres jugar un minijuego cortito?';
    document.getElementById('celebrate-modal').classList.remove('hidden');
  }

  function renderShop() {
    const petPicker = document.getElementById('pet-picker');
    petPicker.innerHTML = '';
    PETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pick-item${state.petId === p.id ? ' selected' : ''}`;
      const em = document.createElement('span');
      em.className = 'pick-emoji';
      em.textContent = p.emoji;
      const nm = document.createElement('strong');
      nm.textContent = p.name;
      btn.append(em, nm);
      btn.addEventListener('click', () => {
        state.petId = p.id;
        state.petName = p.name;
        saveState();
        playTone(620, 0.08);
        renderAll(`¡Hola! Ahora soy ${p.name} 💕`);
      });
      petPicker.appendChild(btn);
    });

    const shop = document.getElementById('shop-grid');
    shop.innerHTML = '';
    ACCESSORIES.forEach((a) => {
      const owned = state.unlocked.includes(a.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pick-item${state.accessory === a.id ? ' selected' : ''}`;
      const em = document.createElement('span');
      em.className = 'pick-emoji';
      em.textContent = a.emoji;
      const nm = document.createElement('strong');
      nm.textContent = a.name;
      const sub = document.createElement('span');
      sub.className = 'small muted';
      sub.textContent = owned ? (state.accessory === a.id ? 'Puesto' : 'Usar') : `${a.cost} ⭐`;
      btn.append(em, nm, sub);
      btn.addEventListener('click', () => {
        if (owned) {
          state.accessory = a.id;
          saveState();
          playTone(680, 0.08);
          renderAll('¡Me encanta este look! ✨');
        } else if (state.stars >= a.cost) {
          state.stars -= a.cost;
          state.unlocked.push(a.id);
          state.accessory = a.id;
          saveState();
          playTone(820, 0.12);
          renderAll(`¡Desbloqueaste ${a.name}! 🎀`);
        } else {
          playTone(320, 0.1);
        }
      });
      shop.appendChild(btn);
    });
  }

  function renderSettings() {
    const box = document.getElementById('settings-blocks');
    box.innerHTML = '';
    state.blocks.forEach((b, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'setting-block';
      const row = document.createElement('div');
      row.className = 'setting-row';
      const t = document.createElement('input');
      t.className = 'input';
      t.style.maxWidth = '92px';
      t.value = b.time || '';
      t.placeholder = '08:00';
      t.addEventListener('change', () => { b.time = t.value.trim(); saveState(); renderBlocks(); });
      const title = document.createElement('input');
      title.className = 'input';
      title.value = b.title || '';
      title.placeholder = 'Nombre del bloque';
      title.addEventListener('change', () => { b.title = title.value.trim(); saveState(); renderBlocks(); });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn';
      del.textContent = '🗑️';
      del.addEventListener('click', () => { state.blocks.splice(idx, 1); saveState(); renderAll(); });
      row.append(t, title, del);
      wrap.appendChild(row);
      box.appendChild(wrap);
    });
    document.getElementById('toggle-shortcut').checked = Boolean(state.useShortcut);
    document.getElementById('toggle-telemetry').checked = Boolean(state.telemetry);
  }

  function switchTab(tabName) {
    window.MochiGames.stop();
    document.querySelectorAll('.tab-panel').forEach((el) => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach((el) => el.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
  }

  function launchGame(kind) {
    const arena = document.getElementById('game-arena');
    const title = document.getElementById('arena-title');
    const hud = document.getElementById('arena-hud');
    const body = document.getElementById('arena-body');
    arena.classList.remove('hidden');
    sendTelemetry('minigame_played', kind);

    const onReward = (stars) => {
      state.stars += stars;
      saveState();
      renderHeader();
      renderPet(`¡Ganamos +${stars} ⭐ jugando! 🎉`);
      renderShop();
    };

    if (kind === 'bubbles') {
      title.textContent = '🫧 Burbujas de Baño';
      window.MochiGames.startBubbles(body, hud, onReward, playTone);
    } else if (kind === 'tea') {
      title.textContent = '🍵 Sirve el Tecito';
      window.MochiGames.startTea(body, hud, onReward, playTone);
    } else {
      title.textContent = '🐟 Atrapa Pececitos';
      window.MochiGames.startCatch(body, hud, onReward, playTone);
    }
  }

  function renderAll(petMsg) {
    renderHeader();
    renderPet(petMsg);
    renderBlocks();
    renderShop();
    renderSettings();
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('sound-toggle').addEventListener('click', () => {
      state.sound = !state.sound;
      saveState();
      renderHeader();
      if (state.sound) playTone(600, 0.08);
    });

    document.getElementById('pet-stage').addEventListener('click', () => {
      playTone(740, 0.08);
      bouncePet();
      const msgs = ['¡Purrr! Gracias por los cariñitos 🐾', '¡Miau! Tú puedes hoy 💕', '¡Agüita y pasito a pasito! 🐱✨'];
      renderPet(msgs[Math.floor(Math.random() * msgs.length)]);
    });

    document.getElementById('btn-go-import').addEventListener('click', () => switchTab('settings'));
    document.getElementById('btn-load-sample').addEventListener('click', () => {
      state.blocks = JSON.parse(JSON.stringify(SAMPLE_BLOCKS));
      saveState();
      renderAll('¡Ejemplo cargado! Puedes editarlo en Ajustes ✨');
    });

    document.getElementById('btn-add-block').addEventListener('click', () => {
      const n = state.blocks.length + 1;
      state.blocks.push({ id: `b${n}`, time: '12:00', title: `Bloque ${n}`, all: ['Nuevo ítem'] });
      saveState();
      renderAll();
    });

    document.getElementById('btn-download-ics').addEventListener('click', () => {
      window.MochiIcs.downloadIcsReminders(state.blocks, document.getElementById('ics-status'));
    });

    document.getElementById('btn-import-json').addEventListener('click', () => {
      const status = document.getElementById('json-status');
      try {
        const parsed = JSON.parse(document.getElementById('json-box').value);
        if (!Array.isArray(parsed.blocks) || parsed.blocks.length > 12) {
          throw new Error('Formato inválido');
        }
        state.blocks = parsed.blocks;
        if (typeof parsed.petName === 'string' && parsed.petName.trim()) state.petName = parsed.petName.trim();
        if (typeof parsed.stars === 'number') state.stars = Math.max(state.stars, parsed.stars);
        saveState();
        renderAll('¡Horario importado 100 % local! 🔒✨');
        status.textContent = '✓ Horario guardado en tu iPhone.';
        switchTab('today');
      } catch {
        status.textContent = 'No se pudo leer el JSON. Revisa que esté completo.';
      }
    });

    document.getElementById('btn-export-json').addEventListener('click', async () => {
      const out = JSON.stringify({ petName: state.petName, stars: state.stars, blocks: state.blocks }, null, 2);
      document.getElementById('json-box').value = out;
      const status = document.getElementById('json-status');
      try {
        await navigator.clipboard.writeText(out);
        status.textContent = '✓ Respaldo copiado al portapapeles.';
      } catch {
        status.textContent = '✓ Respaldo listo en el cuadro para copiar.';
      }
    });

    document.getElementById('toggle-shortcut').addEventListener('change', (e) => {
      state.useShortcut = e.target.checked;
      saveState();
    });

    document.getElementById('toggle-telemetry').addEventListener('change', (e) => {
      state.telemetry = e.target.checked;
      saveState();
    });

    document.querySelectorAll('.game-tile').forEach((tile) => {
      tile.addEventListener('click', () => launchGame(tile.dataset.game));
    });

    document.getElementById('arena-close').addEventListener('click', () => {
      window.MochiGames.stop();
      document.getElementById('game-arena').classList.add('hidden');
    });

    document.getElementById('modal-close').addEventListener('click', () => {
      document.getElementById('celebrate-modal').classList.add('hidden');
    });

    document.getElementById('modal-play').addEventListener('click', () => {
      document.getElementById('celebrate-modal').classList.add('hidden');
      switchTab('games');
      launchGame('bubbles');
    });

    document.getElementById('btn-version').addEventListener('click', () => {
      document.getElementById('feedback-modal').classList.remove('hidden');
    });
    document.getElementById('feedback-close').addEventListener('click', () => {
      document.getElementById('feedback-modal').classList.add('hidden');
    });
    document.getElementById('feedback-send').addEventListener('click', async () => {
      const txt = document.getElementById('feedback-text').value.trim();
      const st = document.getElementById('feedback-status');
      if (!txt) return;
      try {
        await fetch(FEEDBACK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ game: GAME_SLUG, v: APP_VERSION, message: txt })
        });
        document.getElementById('feedback-text').value = '';
        st.textContent = '✓ ¡Gracias por tu idea!';
      } catch {
        st.textContent = 'Sin conexión ahora. Intenta luego.';
      }
    });
  }

  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  bindEvents();
  renderAll();
  sendTelemetry('session_start');
})();
