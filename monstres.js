(function () {
  "use strict";

  const WORLD_WIDTH = 1000;
  const WORLD_HEIGHT = 640;
  const WORLD_MARGIN = 26;
  const MONSTER_RADIUS = 24;
  const MONSTER_HIT_HEIGHTS = [40, 80, 120];
  const FENCE_THICKNESS = 12;
  const STORAGE_KEY = "pa2-monster-world-v1";
  const CORRIDOR_WALLS = [
    { x: 220, y: 140, w: 28, h: 180 },
    { x: 220, y: 292, w: 250, h: 28 },
    { x: 442, y: 210, w: 28, h: 110 },
    { x: 552, y: 140, w: 28, h: 180 },
    { x: 530, y: 292, w: 250, h: 28 },
    { x: 752, y: 140, w: 28, h: 180 },
    { x: 360, y: 470, w: 280, h: 28 }
  ];
  const ARCADE_OBSTACLES = {
    meadow: [
      { x: 450, y: 160, w: 70, h: 55 },
      { x: 650, y: 170, w: 80, h: 60 },
      { x: 220, y: 480, w: 70, h: 55 },
      { x: 720, y: 470, w: 70, h: 60 }
    ],
    corridors: [
      { x: 100, y: 300, w: 60, h: 50 },
      { x: 840, y: 380, w: 60, h: 50 },
      { x: 650, y: 540, w: 60, h: 45 }
    ]
  };
  const ARCADE_STARS = {
    meadow: [
      { id: "meadow-star-1", x: 560, y: 260 },
      { id: "meadow-star-2", x: 160, y: 330 },
      { id: "meadow-star-3", x: 840, y: 330 },
      { id: "meadow-star-4", x: 840, y: 560 },
      { id: "meadow-star-5", x: 160, y: 440 }
    ],
    corridors: [
      { id: "corridors-star-1", x: 120, y: 220 },
      { id: "corridors-star-2", x: 350, y: 180 },
      { id: "corridors-star-3", x: 650, y: 180 },
      { id: "corridors-star-4", x: 880, y: 220 },
      { id: "corridors-star-5", x: 500, y: 440 }
    ]
  };
  const ARCADE_TRAPS = {
    meadow: [
      { id: "meadow-spring-1", x: 350, y: 300, r: 42 },
      { id: "meadow-spring-2", x: 760, y: 320, r: 42 },
      { id: "meadow-spring-3", x: 400, y: 100, r: 42 }
    ],
    corridors: [
      { id: "corridors-spring-1", x: 320, y: 400, r: 42 },
      { id: "corridors-spring-2", x: 680, y: 400, r: 42 },
      { id: "corridors-spring-3", x: 500, y: 250, r: 42 }
    ]
  };
  const SPAWNS = {
    meadow: [
      { x: 120, y: 120 },
      { x: 880, y: 120 },
      { x: 120, y: 520 },
      { x: 880, y: 520 },
      { x: 500, y: 120 },
      { x: 500, y: 520 },
      { x: 500, y: 320 }
    ],
    corridors: [
      { x: 110, y: 100 },
      { x: 890, y: 100 },
      { x: 110, y: 550 },
      { x: 890, y: 550 },
      { x: 500, y: 90 },
      { x: 500, y: 570 },
      { x: 500, y: 390 }
    ]
  };

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function normalizeRect(x0, y0, x1, y1) {
    return {
      x: Math.min(x0, x1),
      y: Math.min(y0, y1),
      w: Math.abs(x1 - x0),
      h: Math.abs(y1 - y0)
    };
  }

  function circleIntersectsRect(x, y, radius, rect) {
    const nearestX = clamp(x, rect.x, rect.x + rect.w);
    const nearestY = clamp(y, rect.y, rect.y + rect.h);
    const dx = x - nearestX;
    const dy = y - nearestY;
    return dx * dx + dy * dy <= radius * radius;
  }

  function rectanglesOverlap(a, b, padding) {
    const pad = padding || 0;
    return a.x - pad < b.x + b.w + pad &&
      a.x + a.w + pad > b.x - pad &&
      a.y - pad < b.y + b.h + pad &&
      a.y + a.h + pad > b.y - pad;
  }

  function gateMetrics(pen) {
    const gap = Math.min(100, Math.max(72, pen.w * 0.3));
    return {
      gap: gap,
      x: pen.x + (pen.w - gap) / 2,
      y: pen.y + pen.h - FENCE_THICKNESS,
      centerX: pen.x + pen.w / 2,
      centerY: pen.y + pen.h - FENCE_THICKNESS / 2
    };
  }

  function getFenceRects(pen) {
    const gate = gateMetrics(pen);
    const bottomY = pen.y + pen.h - FENCE_THICKNESS;
    const rightX = gate.x + gate.gap;
    const rects = [
      { x: pen.x, y: pen.y, w: pen.w, h: FENCE_THICKNESS },
      { x: pen.x, y: pen.y, w: FENCE_THICKNESS, h: pen.h },
      { x: pen.x + pen.w - FENCE_THICKNESS, y: pen.y, w: FENCE_THICKNESS, h: pen.h },
      { x: pen.x, y: bottomY, w: gate.x - pen.x, h: FENCE_THICKNESS },
      { x: rightX, y: bottomY, w: pen.x + pen.w - rightX, h: FENCE_THICKNESS }
    ];
    if (pen.locked) {
      rects.push({ x: gate.x, y: gate.y, w: gate.gap, h: FENCE_THICKNESS });
    }
    return rects;
  }

  function obstaclesForWorld(world, walls) {
    const base = walls || (world === "corridors" ? CORRIDOR_WALLS : []);
    return base.concat(ARCADE_OBSTACLES[world] || []);
  }

  function starsForWorld(world) {
    return ARCADE_STARS[world] || [];
  }

  function trapsForWorld(world) {
    return ARCADE_TRAPS[world] || [];
  }

  function starAtPosition(x, y, world, collectedStars) {
    const collected = collectedStars || [];
    return starsForWorld(world).find(star => {
      return !collected.includes(star.id) && Math.hypot(x - star.x, y - star.y) < 42;
    }) || null;
  }

  function trapAtPosition(x, y, world) {
    return trapsForWorld(world).find(trap => {
      return Math.hypot(x - trap.x, y - trap.y) < trap.r + MONSTER_RADIUS;
    }) || null;
  }

  function isPositionValid(x, y, radius, world, pens, walls) {
    if (x - radius < WORLD_MARGIN || x + radius > WORLD_WIDTH - WORLD_MARGIN ||
        y - radius < WORLD_MARGIN || y + radius > WORLD_HEIGHT - WORLD_MARGIN) {
      return false;
    }
    const obstacles = obstaclesForWorld(world, walls);
    if (obstacles.some(rect => circleIntersectsRect(x, y, radius, rect))) {
      return false;
    }
    return !(pens || []).some(pen => {
      if (pen.world && pen.world !== world) {
        return false;
      }
      return getFenceRects(pen).some(rect => circleIntersectsRect(x, y, radius, rect));
    });
  }

  function penPlacementValid(pen, pens, world, walls) {
    if (pen.w < 140 || pen.h < 120 ||
        pen.x < WORLD_MARGIN || pen.y < WORLD_MARGIN ||
        pen.x + pen.w > WORLD_WIDTH - WORLD_MARGIN ||
        pen.y + pen.h > WORLD_HEIGHT - WORLD_MARGIN) {
      return false;
    }
    const obstacles = obstaclesForWorld(world, walls);
    if (obstacles.some(rect => rectanglesOverlap(pen, rect, 10))) {
      return false;
    }
    return !(pens || []).some(other => {
      if (other.world && other.world !== world) {
        return false;
      }
      return rectanglesOverlap(pen, other, 14);
    });
  }

  function makeId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
      return globalThis.crypto.randomUUID();
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      WORLD_WIDTH,
      WORLD_HEIGHT,
      WORLD_MARGIN,
      MONSTER_RADIUS,
      CORRIDOR_WALLS,
      ARCADE_OBSTACLES,
      ARCADE_STARS,
      ARCADE_TRAPS,
      clamp,
      normalizeRect,
      circleIntersectsRect,
      rectanglesOverlap,
      gateMetrics,
      getFenceRects,
      obstaclesForWorld,
      starsForWorld,
      trapsForWorld,
      starAtPosition,
      trapAtPosition,
      isPositionValid,
      penPlacementValid
    };
    return;
  }

  function init() {
    const $ = selector => document.querySelector(selector);
    const $$ = selector => Array.from(document.querySelectorAll(selector));
    const drawCanvas = $("#draw-canvas");
    const drawContext = drawCanvas.getContext("2d", { willReadFrequently: true });
    const worldCanvas = $("#world-canvas");
    const world3D = window.MonsterWorld3D ? window.MonsterWorld3D.create(worldCanvas) : null;
    const worldContext = world3D ? null : worldCanvas.getContext("2d");
    worldCanvas.dataset.rendering = world3D ? "3d" : "2d";
    const colors = [
      { value: "#264653", name: "noir" },
      { value: "#ef476f", name: "rose" },
      { value: "#ff8c42", name: "orange" },
      { value: "#ffd166", name: "jaune" },
      { value: "#06d6a0", name: "vert" },
      { value: "#118ab2", name: "bleu" },
      { value: "#9b5de5", name: "violet" },
      { value: "#f15bb5", name: "fuchsia" },
      { value: "#8d5a3b", name: "marron" }
    ];
    const runtime = {
      screen: "home",
      sound: true,
      tool: "brush",
      color: colors[0].value,
      size: 18,
      history: [],
      drawing: false,
      drawPointer: null,
      lastPoint: null,
      buildMode: false,
      buildStart: null,
      buildCurrent: null,
      worldPointer: null,
      draggedId: null,
      dragOffset: { x: 0, y: 0 },
      dragOrigin: null,
      images: new Map(),
      motions: new Map(),
      trapCooldowns: new Map(),
      lastFrame: 0,
      audioContext: null
    };
    let state = freshState();

    function freshState() {
      return { version: 1, currentWorld: "meadow", monsters: [], pens: [], collectedStars: [] };
    }

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          return freshState();
        }
        const data = JSON.parse(raw);
        if (!data || data.version !== 1) {
          return freshState();
        }
        const loaded = freshState();
        loaded.currentWorld = data.currentWorld === "corridors" ? "corridors" : "meadow";
        const validStarIds = new Set(Object.values(ARCADE_STARS).flat().map(star => star.id));
        loaded.collectedStars = (Array.isArray(data.collectedStars) ? data.collectedStars : []).filter((id, index, ids) => {
          return typeof id === "string" && validStarIds.has(id) && ids.indexOf(id) === index;
        });
        loaded.monsters = (Array.isArray(data.monsters) ? data.monsters : []).filter(monster => {
          return monster && typeof monster.id === "string" &&
            typeof monster.image === "string" && monster.image.startsWith("data:image/png;base64,");
        }).map((monster, index) => {
          const positions = {};
          ["meadow", "corridors"].forEach(world => {
            const saved = monster.positions && monster.positions[world];
            const fallback = SPAWNS[world][index % SPAWNS[world].length];
            positions[world] = {
              x: saved && Number.isFinite(saved.x) ? saved.x : fallback.x,
              y: saved && Number.isFinite(saved.y) ? saved.y : fallback.y
            };
          });
          return {
            id: monster.id,
            name: typeof monster.name === "string" && monster.name.trim() ? monster.name.trim().slice(0, 20) : "Mon monstre",
            image: monster.image,
            positions: positions
          };
        });
        loaded.pens = (Array.isArray(data.pens) ? data.pens : []).filter(pen => {
          return pen && typeof pen.id === "string" &&
            (pen.world === "meadow" || pen.world === "corridors") &&
            ["x", "y", "w", "h"].every(key => Number.isFinite(pen[key]));
        }).map(pen => ({
          id: pen.id,
          world: pen.world,
          x: pen.x,
          y: pen.y,
          w: pen.w,
          h: pen.h,
          locked: Boolean(pen.locked)
        })).filter(pen => penPlacementValid(pen, [], pen.world));
        return loaded;
      } catch (error) {
        return freshState();
      }
    }

    function saveState() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        localStorage.setItem("pa2-sound", String(runtime.sound));
        return true;
      } catch (error) {
        const target = runtime.screen === "world" ? $("#world-message") : $("#draw-message");
        if (target) {
          target.textContent = "La sauvegarde est indisponible dans ce navigateur.";
        }
        return false;
      }
    }

    function speak(text) {
      if (!runtime.sound || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "fr-FR";
        utterance.rate = 0.82;
        utterance.pitch = 1.08;
        const voices = window.speechSynthesis.getVoices();
        const frenchVoice = voices.find(voice => voice.lang && voice.lang.toLowerCase().startsWith("fr"));
        if (frenchVoice) {
          utterance.voice = frenchVoice;
        }
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        return;
      }
    }

    function playNotes(notes) {
      if (!runtime.sound) {
        return;
      }
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
          return;
        }
        if (!runtime.audioContext) {
          runtime.audioContext = new AudioContextClass();
        }
        const context = runtime.audioContext;
        const start = context.currentTime;
        notes.forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = start + index * 0.09;
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(frequency, at);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(0.09, at + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.start(at);
          oscillator.stop(at + 0.24);
        });
      } catch (error) {
        return;
      }
    }

    function updateSoundButton() {
      const button = $("#sound-toggle");
      button.textContent = runtime.sound ? "🔊" : "🔇";
      button.setAttribute("aria-pressed", String(runtime.sound));
      button.setAttribute("aria-label", runtime.sound ? "Couper la voix" : "Activer la voix");
    }

    function showScreen(name) {
      runtime.screen = name;
      $$(".screen").forEach(section => section.classList.remove("active"));
      $("#" + name + "-screen").classList.add("active");
      runtime.lastFrame = performance.now();
      if (name === "home") {
        updateHome();
      }
      if (name === "draw") {
        updateDrawHint();
      }
      if (name === "world") {
        updateWorldUI();
      }
      window.scrollTo(0, 0);
    }

    function updateHome() {
      const monsterCount = state.monsters.length;
      const penCount = state.pens.length;
      const monsterText = monsterCount === 0 ? "Aucun monstre pour le moment" :
        monsterCount + (monsterCount === 1 ? " monstre dessiné" : " monstres dessinés");
      const penText = penCount === 0 ? "" : " · " + penCount + (penCount === 1 ? " enclos" : " enclos");
      const starText = state.collectedStars.length === 0 ? "" : " · ⭐ " + state.collectedStars.length;
      $("#home-summary").textContent = monsterCount === 0 && penCount === 0 && state.collectedStars.length === 0 ?
        "Ton monde est prêt à être inventé." : monsterText + penText + starText + " · sauvé sur cet appareil";
    }

    function goHome() {
      runtime.buildMode = false;
      runtime.draggedId = null;
      try {
        window.speechSynthesis && window.speechSynthesis.cancel();
      } catch (error) {
        void error;
      }
      saveState();
      showScreen("home");
    }

    function showDraw() {
      $("#draw-message").textContent = "";
      showScreen("draw");
      speak("Dessine ton monstre avec les couleurs. Quand tu as fini, appuie sur Donner vie !");
    }

    function showWorld() {
      ensureMonsterPositions(state.currentWorld);
      showScreen("world");
    }

    function canvasPoint(canvas, event) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * canvas.width / rect.width,
        y: (event.clientY - rect.top) * canvas.height / rect.height
      };
    }

    function worldPoint(event) {
      if (world3D) {
        const point = world3D.screenToWorld(event.clientX, event.clientY);
        if (point) {
          return point;
        }
      }
      return canvasPoint(worldCanvas, event);
    }

    function drawSegment(from, to) {
      drawContext.save();
      drawContext.globalCompositeOperation = runtime.tool === "eraser" ? "destination-out" : "source-over";
      drawContext.strokeStyle = runtime.color;
      drawContext.fillStyle = runtime.color;
      drawContext.lineWidth = runtime.size;
      drawContext.lineCap = "round";
      drawContext.lineJoin = "round";
      if (from.x === to.x && from.y === to.y) {
        drawContext.beginPath();
        drawContext.arc(from.x, from.y, runtime.size / 2, 0, Math.PI * 2);
        drawContext.fill();
      } else {
        drawContext.beginPath();
        drawContext.moveTo(from.x, from.y);
        drawContext.lineTo(to.x, to.y);
        drawContext.stroke();
      }
      drawContext.restore();
    }

    function saveDrawingHistory() {
      try {
        runtime.history.push(drawContext.getImageData(0, 0, drawCanvas.width, drawCanvas.height));
        if (runtime.history.length > 12) {
          runtime.history.shift();
        }
      } catch (error) {
        runtime.history = [];
      }
    }

    function drawingBounds() {
      const pixels = drawContext.getImageData(0, 0, drawCanvas.width, drawCanvas.height).data;
      let minX = drawCanvas.width;
      let minY = drawCanvas.height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < drawCanvas.height; y += 1) {
        for (let x = 0; x < drawCanvas.width; x += 1) {
          if (pixels[(y * drawCanvas.width + x) * 4 + 3] > 12) {
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
          }
        }
      }
      return maxX < 0 ? null : { minX, minY, maxX, maxY };
    }

    function updateDrawHint() {
      let hasDrawing = false;
      try {
        hasDrawing = Boolean(drawingBounds());
      } catch (error) {
        hasDrawing = false;
      }
      $("#paper-hint").classList.toggle("hidden", hasDrawing);
    }

    function clearDrawing() {
      drawContext.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
      runtime.history = [];
      updateDrawHint();
    }

    function croppedDrawing() {
      const bounds = drawingBounds();
      if (!bounds) {
        return null;
      }
      const padding = 24;
      const x = Math.max(0, bounds.minX - padding);
      const y = Math.max(0, bounds.minY - padding);
      const right = Math.min(drawCanvas.width, bounds.maxX + padding + 1);
      const bottom = Math.min(drawCanvas.height, bounds.maxY + padding + 1);
      const cropped = document.createElement("canvas");
      cropped.width = right - x;
      cropped.height = bottom - y;
      cropped.getContext("2d").drawImage(drawCanvas, x, y, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
      return cropped;
    }

    function selectColor(button) {
      runtime.color = button.dataset.color;
      runtime.tool = "brush";
      $$(".color-button").forEach(item => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      updateToolButtons();
    }

    function updateToolButtons() {
      $$("[data-tool]").forEach(button => {
        const selected = button.dataset.tool === runtime.tool;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    function loadMonsterImage(monster) {
      const image = new Image();
      image.src = monster.image;
      runtime.images.set(monster.id, image);
    }

    function pensForWorld(world) {
      return state.pens.filter(pen => pen.world === world);
    }

    function currentPens() {
      return pensForWorld(state.currentWorld);
    }

    function findSpawn(world, monsters, additionalPens) {
      const others = monsters || state.monsters;
      const pens = pensForWorld(world).concat(additionalPens || []);
      const candidates = SPAWNS[world].slice();
      for (let y = 90; y <= WORLD_HEIGHT - 70; y += 85) {
        for (let x = 90; x <= WORLD_WIDTH - 70; x += 100) {
          candidates.push({ x, y });
        }
      }
      const available = candidates.find(point => {
        return isPositionValid(point.x, point.y, MONSTER_RADIUS + 8, world, pens) && others.every(monster => {
          const position = monster.positions[world];
          return !position || Math.hypot(position.x - point.x, position.y - point.y) > 76;
        });
      });
      return available ? { x: available.x, y: available.y } : { x: SPAWNS[world][0].x, y: SPAWNS[world][0].y };
    }

    function ensureMonsterPositions(world) {
      state.monsters.forEach(monster => {
        const position = monster.positions[world];
        if (!position || !isPositionValid(position.x, position.y, MONSTER_RADIUS, world, pensForWorld(world))) {
          const others = state.monsters.filter(other => other.id !== monster.id);
          monster.positions[world] = findSpawn(world, others);
        }
      });
    }

    function materializeMonster() {
      let cropped;
      try {
        cropped = croppedDrawing();
      } catch (error) {
        cropped = null;
      }
      if (!cropped) {
        $("#draw-message").textContent = "Dessine d’abord une petite forme, puis appuie sur Donner vie !";
        speak("Ta feuille est encore blanche. Dessine une forme avant de donner vie !");
        return;
      }
      const monster = {
        id: makeId(),
        name: $("#monster-name").value.trim().slice(0, 20) || "Mon monstre",
        image: cropped.toDataURL("image/png"),
        positions: {
          meadow: findSpawn("meadow", state.monsters),
          corridors: findSpawn("corridors", state.monsters)
        }
      };
      state.monsters.push(monster);
      loadMonsterImage(monster);
      saveState();
      clearDrawing();
      $("#monster-name").value = "";
      showWorld();
      celebrate();
      playNotes([523.25, 659.25, 783.99]);
      $("#world-message").textContent = monster.name + " prend vie dans ton monde !";
      speak(monster.name + " prend vie ! Bravo !");
    }

    function collectedStarCount(world) {
      const ids = starsForWorld(world).map(star => star.id);
      return state.collectedStars.filter(id => ids.includes(id)).length;
    }

    function updateArcadeUI() {
      const total = starsForWorld(state.currentWorld).length;
      const count = collectedStarCount(state.currentWorld);
      const complete = count === total;
      $("#star-count").textContent = count + " / " + total;
      $("#arcade-goal").textContent = complete ?
        "Niveau terminé ! Tu as ramassé toutes les étoiles." :
        "Ramasse les étoiles avec tes monstres. Évite les rochers et amuse-toi avec les ressorts !";
      $("#replay-level").hidden = !complete;
      $("#view-label").textContent = world3D ? "🧊 Vue 3D" : "🗺️ Vue 2D de secours";
    }

    function replayLevel() {
      const ids = starsForWorld(state.currentWorld).map(star => star.id);
      state.collectedStars = state.collectedStars.filter(id => !ids.includes(id));
      state.monsters.forEach(monster => {
        const others = state.monsters.filter(other => other.id !== monster.id);
        monster.positions[state.currentWorld] = findSpawn(state.currentWorld, others);
      });
      runtime.trapCooldowns.clear();
      runtime.motions.clear();
      saveState();
      updateArcadeUI();
      $("#world-message").textContent = "Les étoiles sont revenues et les monstres retournent au départ. À toi de rejouer !";
      speak("Les étoiles sont revenues et les monstres retournent au départ. À toi de rejouer !");
      playNotes([523.25, 659.25, 783.99]);
    }

    function collectArcadeStar(position) {
      const star = starAtPosition(position.x, position.y, state.currentWorld, state.collectedStars);
      if (!star) {
        return;
      }
      state.collectedStars.push(star.id);
      saveState();
      updateArcadeUI();
      celebrate();
      playNotes([659.25, 783.99, 1046.5]);
      const count = collectedStarCount(state.currentWorld);
      const total = starsForWorld(state.currentWorld).length;
      if (count === total) {
        $("#world-message").textContent = "Niveau terminé ! Toutes les étoiles sont ramassées !";
        speak("Bravo ! Niveau terminé ! Tu as ramassé toutes les étoiles !");
      } else {
        $("#world-message").textContent = "Une étoile ! Encore " + (total - count) + " à trouver.";
        speak("Une étoile ! Bravo !");
      }
    }

    function triggerTrap(monster, position, previous, motion, time) {
      const trap = trapAtPosition(position.x, position.y, state.currentWorld);
      if (!trap) {
        return false;
      }
      const key = monster.id + ":" + state.currentWorld + ":" + trap.id;
      const lastTrigger = runtime.trapCooldowns.get(key);
      if (lastTrigger !== undefined && time - lastTrigger < 1800) {
        return false;
      }
      runtime.trapCooldowns.set(key, time);
      let dx = position.x - trap.x;
      let dy = position.y - trap.y;
      if (Math.hypot(dx, dy) < 0.001) {
        dx = -motion.dx;
        dy = -motion.dy;
      }
      const baseAngle = Math.atan2(dy, dx);
      const distance = trap.r + MONSTER_RADIUS + 18;
      const angles = [0, Math.PI / 2, -Math.PI / 2, Math.PI, Math.PI / 4, -Math.PI / 4];
      const target = angles.map(offset => {
        const angle = baseAngle + offset;
        return {
          x: trap.x + Math.cos(angle) * distance,
          y: trap.y + Math.sin(angle) * distance
        };
      }).find(point => isPositionValid(point.x, point.y, MONSTER_RADIUS, state.currentWorld, currentPens()));
      if (target) {
        position.x = target.x;
        position.y = target.y;
      } else {
        position.x = previous.x;
        position.y = previous.y;
      }
      motion.dx *= -1;
      motion.dy *= -1;
      motion.nextTurn = time + 900;
      $("#world-message").textContent = "Boing ! Le tapis-ressort a fait rebondir " + monster.name + ".";
      playNotes([392, 523.25]);
      return true;
    }

    function updateWorldUI() {
      const corridor = state.currentWorld === "corridors";
      $("#world-title").textContent = corridor ? "Les couloirs des monstres" : "La prairie des monstres";
      $("#world-help").textContent = runtime.buildMode ?
        "Glisse sur le sol pour tracer un grand rectangle. Relâche pour créer l’enclos." :
        "Glisse un monstre pour le déplacer. Touche un cadenas pour ouvrir ou fermer.";
      $$("[data-world]").forEach(button => {
        const selected = button.dataset.world === state.currentWorld;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      const buildButton = $("#build-pen");
      buildButton.textContent = runtime.buildMode ? "✓ Terminer" : "🏗️ Construire";
      buildButton.setAttribute("aria-pressed", String(runtime.buildMode));
      const pens = currentPens();
      const allLocked = pens.length > 0 && pens.every(pen => pen.locked);
      const lockButton = $("#lock-all");
      lockButton.disabled = pens.length === 0;
      lockButton.textContent = allLocked ? "🔓 Ouvrir tout" : "🔒 Fermer tout";
      $("#empty-world").classList.toggle("visible", state.monsters.length === 0 && !runtime.buildMode);
      worldCanvas.style.cursor = runtime.buildMode ? "crosshair" : "default";
      updateArcadeUI();
    }

    function setBuildMode(enabled) {
      runtime.buildMode = enabled;
      runtime.buildStart = null;
      runtime.buildCurrent = null;
      runtime.draggedId = null;
      updateWorldUI();
      if (enabled) {
        $("#world-message").textContent = "Glisse un grand rectangle sur le sol pour construire ton enclos.";
        speak("Glisse ton doigt pour tracer un grand rectangle, puis relâche.");
      } else {
        $("#world-message").textContent = "";
      }
    }

    function switchWorld(world) {
      if (world !== "meadow" && world !== "corridors") {
        return;
      }
      runtime.buildMode = false;
      runtime.draggedId = null;
      state.currentWorld = world;
      ensureMonsterPositions(world);
      saveState();
      updateWorldUI();
      const message = world === "corridors" ? "Te voilà dans les couloirs !" : "Te voilà dans la prairie !";
      $("#world-message").textContent = message;
      speak(message);
    }

    function gateAt(point) {
      return currentPens().slice().reverse().find(pen => {
        const gate = gateMetrics(pen);
        return Math.hypot(point.x - gate.centerX, point.y - gate.centerY) < 46;
      });
    }

    function monsterAt(point, event) {
      const hitPoints = [point];
      if (world3D && event) {
        MONSTER_HIT_HEIGHTS.forEach(height => {
          const raisedPoint = world3D.screenToWorld(event.clientX, event.clientY, height);
          if (raisedPoint) {
            hitPoints.push(raisedPoint);
          }
        });
      }
      return state.monsters.slice().reverse().find(monster => {
        const position = monster.positions[state.currentWorld];
        return position && hitPoints.some(hitPoint => {
          return Math.hypot(hitPoint.x - position.x, hitPoint.y - position.y) < 58;
        });
      });
    }

    function togglePen(pen) {
      const candidate = Object.assign({}, pen, { locked: !pen.locked });
      if (candidate.locked) {
        const candidates = currentPens().map(item => item.id === pen.id ? candidate : item);
        const blocked = state.monsters.some(monster => {
          const position = monster.positions[state.currentWorld];
          return position && !isPositionValid(position.x, position.y, MONSTER_RADIUS, state.currentWorld, candidates);
        });
        if (blocked) {
          $("#world-message").textContent = "Éloigne le monstre qui touche la porte, puis touche le cadenas.";
          speak("Le monstre touche la porte. Déplace-le un peu, puis ferme le cadenas.");
          return;
        }
      }
      pen.locked = candidate.locked;
      saveState();
      updateWorldUI();
      const message = pen.locked ? "C’est fermé ! Le monstre reste dans son enclos." : "C’est ouvert ! Le passage est libre.";
      $("#world-message").textContent = message;
      speak(pen.locked ? "L’enclos est fermé à clé !" : "L’enclos est ouvert !");
      playNotes([pen.locked ? 587.33 : 493.88]);
    }

    function toggleAllPens() {
      const pens = currentPens();
      if (!pens.length) {
        return;
      }
      const shouldLock = !pens.every(pen => pen.locked);
      if (shouldLock) {
        const candidates = state.pens.map(pen => pen.world === state.currentWorld ? Object.assign({}, pen, { locked: true }) : pen);
        const blocked = state.monsters.some(monster => {
          const position = monster.positions[state.currentWorld];
          return position && !isPositionValid(position.x, position.y, MONSTER_RADIUS, state.currentWorld, candidates);
        });
        if (blocked) {
          $("#world-message").textContent = "Un monstre touche une porte. Déplace-le avant de fermer.";
          speak("Déplace le monstre qui touche une porte, puis ferme les enclos.");
          return;
        }
      }
      pens.forEach(pen => {
        pen.locked = shouldLock;
      });
      saveState();
      updateWorldUI();
      $("#world-message").textContent = shouldLock ? "Tous les enclos sont fermés !" : "Tous les enclos sont ouverts !";
      speak(shouldLock ? "Tous les enclos sont fermés !" : "Tous les enclos sont ouverts !");
    }

    function finishPen() {
      if (!runtime.buildStart || !runtime.buildCurrent) {
        return;
      }
      const rect = normalizeRect(
        runtime.buildStart.x,
        runtime.buildStart.y,
        runtime.buildCurrent.x,
        runtime.buildCurrent.y
      );
      runtime.buildStart = null;
      runtime.buildCurrent = null;
      if (rect.w < 140 || rect.h < 120) {
        $("#world-message").textContent = "Trace un rectangle plus grand pour que le monstre ait de la place.";
        speak("Encore un peu plus grand !");
        return;
      }
      const candidate = Object.assign({ id: makeId(), world: state.currentWorld, locked: false }, rect);
      if (!penPlacementValid(candidate, currentPens(), state.currentWorld)) {
        $("#world-message").textContent = "Choisis un espace libre, sans mur ni autre enclos.";
        speak("Choisis un autre endroit bien libre.");
        return;
      }
      const allPens = state.pens.concat(candidate);
      const blocked = state.monsters.some(monster => {
        const position = monster.positions[state.currentWorld];
        return position && !isPositionValid(position.x, position.y, MONSTER_RADIUS, state.currentWorld, allPens);
      });
      if (blocked) {
        $("#world-message").textContent = "Un monstre est sur le trait. Déplace-le, puis recommence.";
        speak("Un monstre est sur la clôture. Déplace-le un peu.");
        return;
      }
      state.pens.push(candidate);
      runtime.buildMode = false;
      saveState();
      updateWorldUI();
      $("#world-message").textContent = "Ton enclos est prêt ! Touche son cadenas pour le fermer.";
      speak("Bravo ! Ton enclos est prêt. Touche le cadenas pour le fermer.");
      playNotes([523.25, 659.25]);
    }

    function finishDrag() {
      const monster = state.monsters.find(item => item.id === runtime.draggedId);
      if (!monster) {
        runtime.draggedId = null;
        return;
      }
      const position = monster.positions[state.currentWorld];
      if (!isPositionValid(position.x, position.y, MONSTER_RADIUS, state.currentWorld, currentPens())) {
        monster.positions[state.currentWorld] = runtime.dragOrigin;
        $("#world-message").textContent = "Oups ! Pose ton monstre dans un espace libre.";
        speak("Oups ! Choisis un espace libre pour ton monstre.");
      } else {
        saveState();
        $("#world-message").textContent = monster.name + " est bien installé !";
      }
      runtime.draggedId = null;
      runtime.dragOrigin = null;
    }

    function cancelWorldPointer() {
      if (runtime.draggedId) {
        const monster = state.monsters.find(item => item.id === runtime.draggedId);
        if (monster && runtime.dragOrigin) {
          monster.positions[state.currentWorld] = runtime.dragOrigin;
        }
      }
      runtime.draggedId = null;
      runtime.dragOrigin = null;
      runtime.buildStart = null;
      runtime.buildCurrent = null;
      runtime.worldPointer = null;
    }

    function motionFor(monster, time) {
      const key = monster.id + ":" + state.currentWorld;
      let motion = runtime.motions.get(key);
      if (!motion || time > motion.nextTurn) {
        const angle = Math.random() * Math.PI * 2;
        motion = {
          dx: Math.cos(angle),
          dy: Math.sin(angle),
          speed: 16 + Math.random() * 10,
          nextTurn: time + 1800 + Math.random() * 2600
        };
        runtime.motions.set(key, motion);
      }
      return motion;
    }

    function updateMonsters(delta, time) {
      if (runtime.buildMode) {
        return;
      }
      state.monsters.forEach(monster => {
        if (monster.id === runtime.draggedId) {
          return;
        }
        const position = monster.positions[state.currentWorld];
        const previous = { x: position.x, y: position.y };
        const motion = motionFor(monster, time);
        const nextX = position.x + motion.dx * motion.speed * delta;
        if (isPositionValid(nextX, position.y, MONSTER_RADIUS, state.currentWorld, currentPens())) {
          position.x = nextX;
        } else {
          motion.dx *= -1;
          motion.nextTurn = time + 700;
        }
        const nextY = position.y + motion.dy * motion.speed * delta;
        if (isPositionValid(position.x, nextY, MONSTER_RADIUS, state.currentWorld, currentPens())) {
          position.y = nextY;
        } else {
          motion.dy *= -1;
          motion.nextTurn = time + 700;
        }
        if (triggerTrap(monster, position, previous, motion, time)) {
          return;
        }
        collectArcadeStar(position);
      });
    }

    function roundedRectPath(context, x, y, width, height, radius) {
      const r = Math.min(radius, width / 2, height / 2);
      context.beginPath();
      context.moveTo(x + r, y);
      context.lineTo(x + width - r, y);
      context.quadraticCurveTo(x + width, y, x + width, y + r);
      context.lineTo(x + width, y + height - r);
      context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
      context.lineTo(x + r, y + height);
      context.quadraticCurveTo(x, y + height, x, y + height - r);
      context.lineTo(x, y + r);
      context.quadraticCurveTo(x, y, x + r, y);
      context.closePath();
    }

    function drawMeadow(context) {
      context.fillStyle = "#bfe3a1";
      context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      for (let x = 0; x <= WORLD_WIDTH; x += 80) {
        for (let y = 0; y <= WORLD_HEIGHT; y += 80) {
          const offset = ((x / 80 + y / 80) % 2) * 18;
          context.fillStyle = "rgba(255,255,255,0.07)";
          context.beginPath();
          context.arc(x + offset, y, 38, 0, Math.PI * 2);
          context.fill();
        }
      }
      for (let index = 0; index < 42; index += 1) {
        const x = 48 + (index * 197) % 904;
        const y = 52 + (index * 109) % 536;
        if (index % 3 === 0) {
          context.fillStyle = index % 2 ? "#fff4f8" : "#ffe169";
          for (let petal = 0; petal < 5; petal += 1) {
            const angle = petal * Math.PI * 2 / 5;
            context.beginPath();
            context.arc(x + Math.cos(angle) * 6, y + Math.sin(angle) * 6, 4, 0, Math.PI * 2);
            context.fill();
          }
          context.fillStyle = "#e89b38";
          context.beginPath();
          context.arc(x, y, 3, 0, Math.PI * 2);
          context.fill();
        } else {
          context.strokeStyle = "rgba(42, 157, 143, 0.38)";
          context.lineWidth = 3;
          context.beginPath();
          context.moveTo(x, y + 7);
          context.quadraticCurveTo(x - 5, y, x, y - 7);
          context.quadraticCurveTo(x + 5, y, x, y + 7);
          context.stroke();
        }
      }
      context.strokeStyle = "rgba(255,255,255,0.8)";
      context.lineWidth = 8;
      roundedRectPath(context, WORLD_MARGIN, WORLD_MARGIN, WORLD_WIDTH - WORLD_MARGIN * 2, WORLD_HEIGHT - WORLD_MARGIN * 2, 28);
      context.stroke();
    }

    function drawCorridors(context) {
      context.fillStyle = "#e9e3f4";
      context.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      context.strokeStyle = "rgba(155,93,229,0.09)";
      context.lineWidth = 2;
      for (let x = 0; x <= WORLD_WIDTH; x += 80) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x, WORLD_HEIGHT);
        context.stroke();
      }
      for (let y = 0; y <= WORLD_HEIGHT; y += 80) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(WORLD_WIDTH, y);
        context.stroke();
      }
      CORRIDOR_WALLS.forEach(rect => {
        context.fillStyle = "rgba(38,70,83,0.14)";
        roundedRectPath(context, rect.x + 5, rect.y + 7, rect.w, rect.h, 8);
        context.fill();
        context.fillStyle = "#9b8bb4";
        roundedRectPath(context, rect.x, rect.y, rect.w, rect.h, 8);
        context.fill();
        context.strokeStyle = "#75668f";
        context.lineWidth = 3;
        context.stroke();
        context.strokeStyle = "rgba(255,255,255,0.35)";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(rect.x + 7, rect.y + 8);
        context.lineTo(rect.x + rect.w - 7, rect.y + 8);
        context.stroke();
      });
      context.strokeStyle = "#ffffff";
      context.lineWidth = 8;
      roundedRectPath(context, WORLD_MARGIN, WORLD_MARGIN, WORLD_WIDTH - WORLD_MARGIN * 2, WORLD_HEIGHT - WORLD_MARGIN * 2, 28);
      context.stroke();
    }

    function starPath(context, x, y, outerRadius, innerRadius) {
      context.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const radius = point % 2 === 0 ? outerRadius : innerRadius;
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (point === 0) {
          context.moveTo(px, py);
        } else {
          context.lineTo(px, py);
        }
      }
      context.closePath();
    }

    function drawArcade(context, time) {
      const world = state.currentWorld;
      (ARCADE_OBSTACLES[world] || []).forEach(rect => {
        context.fillStyle = "rgba(38,70,83,0.18)";
        roundedRectPath(context, rect.x + 5, rect.y + 7, rect.w, rect.h, 18);
        context.fill();
        context.fillStyle = "#8999a3";
        roundedRectPath(context, rect.x, rect.y, rect.w, rect.h, 18);
        context.fill();
        context.strokeStyle = "#5f707b";
        context.lineWidth = 3;
        context.stroke();
        context.fillStyle = "rgba(255,255,255,0.28)";
        roundedRectPath(context, rect.x + 12, rect.y + 9, rect.w * 0.45, 12, 6);
        context.fill();
      });
      trapsForWorld(world).forEach(trap => {
        context.fillStyle = "#ffd166";
        context.strokeStyle = "#e76f51";
        context.lineWidth = 4;
        context.beginPath();
        context.arc(trap.x, trap.y, trap.r, 0, Math.PI * 2);
        context.fill();
        context.stroke();
        context.strokeStyle = "#9b5de5";
        context.lineWidth = 5;
        context.beginPath();
        for (let index = 0; index <= 24; index += 1) {
          const angle = index * Math.PI * 2 / 12;
          const radius = 5 + index * 1.1;
          const x = trap.x + Math.cos(angle) * radius;
          const y = trap.y + Math.sin(angle) * radius;
          if (index === 0) {
            context.moveTo(x, y);
          } else {
            context.lineTo(x, y);
          }
        }
        context.stroke();
      });
      starsForWorld(world).filter(star => !state.collectedStars.includes(star.id)).forEach((star, index) => {
        const bob = Math.sin(time / 280 + index) * 5;
        context.fillStyle = "rgba(38,70,83,0.16)";
        context.beginPath();
        context.ellipse(star.x, star.y + 20, 18, 7, 0, 0, Math.PI * 2);
        context.fill();
        starPath(context, star.x, star.y - 8 + bob, 23, 10);
        context.fillStyle = "#ffd166";
        context.fill();
        context.strokeStyle = "#d98b16";
        context.lineWidth = 3;
        context.stroke();
      });
    }

    function drawPen(context, pen) {
      getFenceRects(pen).forEach(rect => {
        context.fillStyle = "rgba(38,70,83,0.16)";
        roundedRectPath(context, rect.x + 3, rect.y + 4, rect.w, rect.h, 5);
        context.fill();
        context.fillStyle = pen.locked ? "#d99a5b" : "#e5b77e";
        roundedRectPath(context, rect.x, rect.y, rect.w, rect.h, 5);
        context.fill();
        context.strokeStyle = "#8a5a44";
        context.lineWidth = 2;
        context.stroke();
      });
      const gate = gateMetrics(pen);
      context.fillStyle = pen.locked ? "#ffd166" : "#e8f7f2";
      context.strokeStyle = pen.locked ? "#b47a16" : "#2a9d8f";
      context.lineWidth = 4;
      context.beginPath();
      context.arc(gate.centerX, gate.centerY, 25, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.font = "28px system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(pen.locked ? "🔒" : "🔓", gate.centerX, gate.centerY + 1);
    }

    function drawBuildPreview(context) {
      if (!runtime.buildMode || !runtime.buildStart || !runtime.buildCurrent) {
        return;
      }
      const rect = normalizeRect(runtime.buildStart.x, runtime.buildStart.y, runtime.buildCurrent.x, runtime.buildCurrent.y);
      context.fillStyle = "rgba(155,93,229,0.18)";
      context.fillRect(rect.x, rect.y, rect.w, rect.h);
      context.strokeStyle = "#9b5de5";
      context.lineWidth = 5;
      context.setLineDash([14, 10]);
      context.strokeRect(rect.x, rect.y, rect.w, rect.h);
      context.setLineDash([]);
    }

    function drawMonster(context, monster, time) {
      const position = monster.positions[state.currentWorld];
      if (!position) {
        return;
      }
      const image = runtime.images.get(monster.id);
      const motion = runtime.motions.get(monster.id + ":" + state.currentWorld);
      const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const phase = monster.id.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
      const bob = reducedMotion ? 0 : Math.sin(time / 260 + phase) * 4;
      const dragging = monster.id === runtime.draggedId;
      context.fillStyle = "rgba(38,70,83,0.2)";
      context.beginPath();
      context.ellipse(position.x, position.y + 34, dragging ? 42 : 34, 12, 0, 0, Math.PI * 2);
      context.fill();
      context.save();
      context.translate(position.x, position.y + bob);
      if (motion && motion.dx < 0) {
        context.scale(-1, 1);
      }
      if (!reducedMotion) {
        context.rotate(Math.sin(time / 340 + phase) * 0.045);
      }
      if (dragging) {
        context.scale(1.15, 1.15);
      }
      if (image && image.complete && image.naturalWidth > 0) {
        const scale = Math.min(100 / image.naturalWidth, 100 / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        context.drawImage(image, -width / 2, -height / 2 - 8, width, height);
      } else {
        context.fillStyle = "#9b5de5";
        context.beginPath();
        context.arc(0, -8, 36, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "white";
        context.font = "bold 34px system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText("★", 0, -8);
      }
      context.restore();
      context.font = "bold 18px 'Segoe UI', system-ui, sans-serif";
      const labelWidth = Math.min(190, context.measureText(monster.name).width + 24);
      const labelY = position.y - 66 + bob;
      context.fillStyle = "rgba(255,255,255,0.92)";
      roundedRectPath(context, position.x - labelWidth / 2, labelY - 15, labelWidth, 30, 15);
      context.fill();
      context.fillStyle = "#264653";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(monster.name, position.x, labelY, labelWidth - 16);
    }

    function drawWorld(time) {
      if (world3D) {
        const buildPreview = runtime.buildMode && runtime.buildStart && runtime.buildCurrent ? normalizeRect(
          runtime.buildStart.x,
          runtime.buildStart.y,
          runtime.buildCurrent.x,
          runtime.buildCurrent.y
        ) : null;
        world3D.render({
          world: state.currentWorld,
          time: time,
          walls: state.currentWorld === "corridors" ? CORRIDOR_WALLS : [],
          obstacles: ARCADE_OBSTACLES[state.currentWorld] || [],
          traps: trapsForWorld(state.currentWorld),
          stars: starsForWorld(state.currentWorld).filter(star => !state.collectedStars.includes(star.id)),
          pens: currentPens().map(pen => Object.assign({}, pen, {
            fences: getFenceRects(pen),
            gate: gateMetrics(pen)
          })),
          monsters: state.monsters.map(monster => ({
            id: monster.id,
            name: monster.name,
            image: monster.image,
            position: monster.positions[state.currentWorld],
            dragged: monster.id === runtime.draggedId
          })),
          buildPreview: buildPreview
        });
        return;
      }
      worldContext.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      if (state.currentWorld === "corridors") {
        drawCorridors(worldContext);
      } else {
        drawMeadow(worldContext);
      }
      drawArcade(worldContext, time);
      currentPens().forEach(pen => drawPen(worldContext, pen));
      drawBuildPreview(worldContext);
      const monsters = state.monsters.slice().sort((a, b) => {
        return a.positions[state.currentWorld].y - b.positions[state.currentWorld].y;
      });
      monsters.forEach(monster => {
        if (monster.id !== runtime.draggedId) {
          drawMonster(worldContext, monster, time);
        }
      });
      const dragged = monsters.find(monster => monster.id === runtime.draggedId);
      if (dragged) {
        drawMonster(worldContext, dragged, time);
      }
    }

    function frame(time) {
      const delta = Math.min(0.04, Math.max(0, (time - runtime.lastFrame) / 1000));
      runtime.lastFrame = time;
      if (runtime.screen === "world") {
        updateMonsters(delta, time);
        drawWorld(time);
      }
      requestAnimationFrame(frame);
    }

    function celebrate() {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      const container = $("#celebration");
      const symbols = ["⭐", "💛", "✨", "💚", "💜"];
      for (let index = 0; index < 20; index += 1) {
        const star = document.createElement("span");
        star.className = "celebration-star";
        star.textContent = symbols[index % symbols.length];
        star.style.left = (35 + Math.random() * 30) + "%";
        star.style.top = (35 + Math.random() * 20) + "%";
        star.style.setProperty("--star-x", (Math.random() * 500 - 250) + "px");
        star.style.setProperty("--star-y", (Math.random() * 450 - 300) + "px");
        star.style.animationDelay = (Math.random() * 0.25) + "s";
        container.appendChild(star);
        setTimeout(() => star.remove(), 1900);
      }
    }

    function buildPalette() {
      const palette = $("#color-palette");
      colors.forEach((color, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "color-button" + (index === 0 ? " selected" : "");
        button.dataset.color = color.value;
        button.style.backgroundColor = color.value;
        button.setAttribute("aria-label", "Couleur " + color.name);
        button.setAttribute("aria-pressed", String(index === 0));
        button.addEventListener("click", () => selectColor(button));
        palette.appendChild(button);
      });
    }

    function bindDrawingEvents() {
      drawCanvas.addEventListener("pointerdown", event => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
          return;
        }
        event.preventDefault();
        runtime.drawing = true;
        runtime.drawPointer = event.pointerId;
        runtime.lastPoint = canvasPoint(drawCanvas, event);
        saveDrawingHistory();
        drawCanvas.setPointerCapture(event.pointerId);
        drawSegment(runtime.lastPoint, runtime.lastPoint);
        updateDrawHint();
      });
      drawCanvas.addEventListener("pointermove", event => {
        if (!runtime.drawing || event.pointerId !== runtime.drawPointer) {
          return;
        }
        event.preventDefault();
        const point = canvasPoint(drawCanvas, event);
        drawSegment(runtime.lastPoint, point);
        runtime.lastPoint = point;
      });
      const stopDrawing = event => {
        if (event.pointerId !== runtime.drawPointer) {
          return;
        }
        runtime.drawing = false;
        runtime.drawPointer = null;
        runtime.lastPoint = null;
        updateDrawHint();
      };
      drawCanvas.addEventListener("pointerup", stopDrawing);
      drawCanvas.addEventListener("pointercancel", stopDrawing);
      drawCanvas.addEventListener("contextmenu", event => event.preventDefault());
      $$("[data-tool]").forEach(button => {
        button.addEventListener("click", () => {
          runtime.tool = button.dataset.tool;
          updateToolButtons();
        });
      });
      $$("[data-size]").forEach(button => {
        button.addEventListener("click", () => {
          runtime.size = Number(button.dataset.size);
          $$("[data-size]").forEach(item => {
            const selected = item === button;
            item.classList.toggle("selected", selected);
            item.setAttribute("aria-pressed", String(selected));
          });
        });
      });
      $("#undo-drawing").addEventListener("click", () => {
        const previous = runtime.history.pop();
        if (previous) {
          drawContext.putImageData(previous, 0, 0);
        }
        updateDrawHint();
      });
      $("#clear-drawing").addEventListener("click", () => {
        if (drawingBounds()) {
          saveDrawingHistory();
          drawContext.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
          updateDrawHint();
        }
      });
      $("#materialize-monster").addEventListener("click", materializeMonster);
      $("#listen-draw").addEventListener("click", () => {
        speak("Choisis une couleur et une taille de crayon. Dessine sur la feuille. Tu peux utiliser la gomme ou Annuler. Quand c’est fini, appuie sur Donner vie !");
      });
    }

    function bindWorldEvents() {
      worldCanvas.addEventListener("pointerdown", event => {
        if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
          return;
        }
        event.preventDefault();
        const point = worldPoint(event);
        runtime.worldPointer = event.pointerId;
        worldCanvas.setPointerCapture(event.pointerId);
        if (runtime.buildMode) {
          runtime.buildStart = point;
          runtime.buildCurrent = point;
          return;
        }
        const pen = gateAt(point);
        if (pen) {
          togglePen(pen);
          runtime.worldPointer = null;
          return;
        }
        const monster = monsterAt(point, event);
        if (monster) {
          const position = monster.positions[state.currentWorld];
          runtime.draggedId = monster.id;
          runtime.dragOffset = { x: position.x - point.x, y: position.y - point.y };
          runtime.dragOrigin = { x: position.x, y: position.y };
          runtime.motions.delete(monster.id + ":" + state.currentWorld);
        }
      });
      worldCanvas.addEventListener("pointermove", event => {
        if (event.pointerId !== runtime.worldPointer) {
          return;
        }
        event.preventDefault();
        const point = worldPoint(event);
        if (runtime.buildMode && runtime.buildStart) {
          runtime.buildCurrent = point;
          return;
        }
        const monster = state.monsters.find(item => item.id === runtime.draggedId);
        if (monster) {
          const position = monster.positions[state.currentWorld];
          position.x = clamp(point.x + runtime.dragOffset.x, WORLD_MARGIN, WORLD_WIDTH - WORLD_MARGIN);
          position.y = clamp(point.y + runtime.dragOffset.y, WORLD_MARGIN, WORLD_HEIGHT - WORLD_MARGIN);
        }
      });
      worldCanvas.addEventListener("pointerup", event => {
        if (event.pointerId !== runtime.worldPointer) {
          return;
        }
        event.preventDefault();
        if (runtime.buildMode) {
          runtime.buildCurrent = worldPoint(event);
          finishPen();
        } else {
          finishDrag();
        }
        runtime.worldPointer = null;
      });
      worldCanvas.addEventListener("pointercancel", cancelWorldPointer);
      worldCanvas.addEventListener("contextmenu", event => event.preventDefault());
      $("#build-pen").addEventListener("click", () => setBuildMode(!runtime.buildMode));
      $("#lock-all").addEventListener("click", toggleAllPens);
      $("#replay-level").addEventListener("click", replayLevel);
      $$("[data-world]").forEach(button => {
        button.addEventListener("click", () => switchWorld(button.dataset.world));
      });
      $("#listen-world").addEventListener("click", () => {
        speak(runtime.buildMode ?
          "Glisse sur le sol pour tracer un grand rectangle, puis relâche pour créer l’enclos." :
          "Glisse un monstre pour le déplacer et ramasser les étoiles. Évite les rochers. Les tapis-ressorts font rebondir les monstres sans leur faire mal. Pour construire une maison, appuie sur Construire. Touche le cadenas pour ouvrir ou fermer la porte.");
      });
    }

    buildPalette();
    try {
      runtime.sound = localStorage.getItem("pa2-sound") !== "false";
    } catch (error) {
      runtime.sound = true;
    }
    state = loadState();
    state.monsters.forEach(loadMonsterImage);
    ensureMonsterPositions("meadow");
    ensureMonsterPositions("corridors");
    updateSoundButton();
    updateHome();
    updateWorldUI();
    updateDrawHint();
    bindDrawingEvents();
    bindWorldEvents();

    $("#home-draw").addEventListener("click", showDraw);
    $("#home-world").addEventListener("click", showWorld);
    $("#draw-back").addEventListener("click", goHome);
    $("#world-back").addEventListener("click", goHome);
    $("#add-monster").addEventListener("click", showDraw);
    $("#sound-toggle").addEventListener("click", () => {
      runtime.sound = !runtime.sound;
      if (!runtime.sound) {
        try {
          window.speechSynthesis && window.speechSynthesis.cancel();
        } catch (error) {
          void error;
        }
      }
      updateSoundButton();
      saveState();
      if (runtime.sound) {
        speak("La voix est activée !");
      }
    });
    $("#reset-world").addEventListener("click", () => {
      const confirmed = window.confirm("Effacer tous les monstres, les enclos et les étoiles de cet appareil ?");
      if (!confirmed) {
        return;
      }
      state = freshState();
      runtime.images.clear();
      runtime.motions.clear();
      runtime.trapCooldowns.clear();
      saveState();
      updateHome();
      updateWorldUI();
      $("#home-summary").textContent = "Ton nouveau monde est prêt !";
    });
    window.addEventListener("pagehide", saveState);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        saveState();
      }
    });
    requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
