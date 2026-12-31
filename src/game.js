(() => {
  const VW = 1280;
  const VH = 720;
  const canvas = document.getElementById("world");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudClock = document.getElementById("hud-clock");
  const hudChNum = document.getElementById("hud-ch-num");
  const hudChName = document.getElementById("hud-ch-name");
  const btnSound = document.getElementById("btn-sound");
  const titleScreen = document.getElementById("title-screen");
  const objectivePill = document.getElementById("objective-pill");
  const dialogueBar = document.getElementById("dialogue-bar");
  const dialogueSpeaker = document.getElementById("dialogue-speaker");
  const dialogueText = document.getElementById("dialogue-text");
  const dialogueNext = document.getElementById("dialogue-next");
  const dialogueSkip = document.getElementById("dialogue-skip");
  const finaleDock = document.getElementById("finale-dock");
  const toastEl = document.getElementById("toast");
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalCard = document.getElementById("modal-card");
  const fadeCurtain = document.getElementById("fade-curtain");
  const chapterBanner = document.getElementById("chapter-banner");
  const cbNum = document.getElementById("cb-num");
  const cbTitle = document.getElementById("cb-title");

  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 200;
  grainCanvas.height = 200;
  const gctx = grainCanvas.getContext("2d");
  for (let i = 0; i < 200 * 200; i++) {
    const x = i % 200;
    const y = Math.floor(i / 200);
    const v = 216 + Math.floor(Math.random() * 39);
    gctx.fillStyle = `rgba(${v},${v - 7},${v - 14},0.038)`;
    gctx.fillRect(x, y, 1, 1);
  }
  const grainPattern = ctx.createPattern(grainCanvas, "repeat");

  const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  const verb = isTouch ? "Tap" : "Click";

  const state = {
    started: false,
    chapter: 0,
    time: 0,
    clockText: "11:59",
    hintIndex: 0,
    transitioning: false,
    modalOpen: false,
    letterOpen: false,
    toastTimer: null,
    bannerTimer: null,
    camX: 0,
    skyFlash: 0,
    skyFlashCol: "#ffd8a0",

    player: { x: 240, y: 556, tx: 240, ty: 556, facing: 1, walkPhase: 0, pendingInteract: null },
    friend: { x: 185, y: 556, facing: 1, walkPhase: 0 },
    pointer: { x: -100, y: -100 },
    hoveredId: null,
    keys: {},

    dlg: {
      active: false,
      lines: [],
      index: 0,
      speaker: "11:59",
      shownChars: 0,
      charTimer: 0,
      onDone: null
    },

    ch1: { ticket: false, board: false, stamp: false, unlocked: false, dial: [0, 0, 0] },
    ch2: { notesFound: [false, false, false, false], ordered: false, nahiUnlocked: false, packSeen: false },
    ch3: {
      boatX: 430, boatY: 475, boatVx: 0, boatVy: 0, boatFacing: 1,
      inBoat: true,
      wakeTimer: 0,
      lanterns: [
        { x: 250, y: 495, collected: false, label: "Warmth" },
        { x: 640, y: 455, collected: false, label: "Laughter" },
        { x: 820, y: 520, collected: false, label: "Quiet" },
        { x: 910, y: 452, collected: false, label: "Starlight" },
        { x: 520, y: 558, collected: false, label: "5 Hours" }
      ],
      dawnActive: false,
      dawnProgress: 0,
      dawnDone: false
    },
    ch4: {
      panes: [0, 2, 1], // target: [0=teal, 1=amber, 2=violet]
      bloomProgress: 0,
      bloomed: false,
      hasRose: false,
      phoneRinging: false,
      phoneAnswered: false,
      japanSeen: false,
      vinylsSeen: [false, false, false],
      playingVinyl: -1
    },
    ch5: {
      garden: 2,  // target 8
      harbour: 9, // target 3
      gardenVis: 2,
      harbourVis: 9,
      bellSway: 0,
      bellWave: 0,
      chimed: false,
      choices: ["keep", "keep", "keep", "leave", "leave", "leave"],
      reflected: false,
      releasedLanterns: []
    },
    ch6: {
      readLetter: false,
      counting: false,
      countdown: 10,
      countdownTimer: 0,
      midnight: false,
      skyLit: 0,
      wishLanterns: []
    }
  };

  const ripples = [];
  const bursts = [];
  const steamWisps = [];
  const rockets = [];
  const sparks = [];
  let burstTimer = 0;

  const stars = Array.from({ length: 135 }, () => ({
    x: Math.random() * (VW + 560) - 280,
    y: Math.random() * 410,
    r: 0.7 + Math.random() * 2.0,
    p: Math.random() * Math.PI * 2,
    s: 0.7 + Math.random() * 1.8
  }));
  const rain = Array.from({ length: 82 }, () => ({
    x: Math.random() * (VW + 160) - 80,
    y: Math.random() * VH,
    len: 10 + Math.random() * 16,
    speed: 310 + Math.random() * 190
  }));
  const petals = Array.from({ length: 34 }, () => ({
    x: Math.random() * VW,
    y: Math.random() * VH,
    vx: -18 - Math.random() * 26,
    vy: 20 + Math.random() * 26,
    r: 3 + Math.random() * 3.6,
    rot: Math.random() * Math.PI * 2,
    col: Math.random() > 0.32 ? "#eab4c6" : "#c79ce8"
  }));
  const fireflies = Array.from({ length: 28 }, () => ({
    x: Math.random() * VW,
    y: 200 + Math.random() * 380,
    p: Math.random() * Math.PI * 2,
    s: 0.7 + Math.random() * 1.3
  }));
  const dust = Array.from({ length: 36 }, () => ({
    x: Math.random() * VW,
    y: 110 + Math.random() * 480,
    vx: (Math.random() - 0.5) * 12,
    vy: -6 - Math.random() * 11,
    r: 1 + Math.random() * 2.3
  }));
  const windowRain = Array.from({ length: 24 }, () => ({
    xOff: (Math.random() - 0.5) * 190,
    y: 185 + Math.random() * 215,
    sp: 22 + Math.random() * 36,
    winIdx: Math.floor(Math.random() * 3)
  }));

  const farSkyline = Array.from({ length: 28 }, (_, i) => ({
    bx: i * 68 - 280,
    bw: 56 + (i * 23 % 44),
    bh: 110 + ((i * 59) % 165)
  }));
  const skylineWindows = [];
  for (let b = 0; b < 26; b++) {
    const bw = 54 + (b * 19 % 58);
    const bx = b * 72 - 260;
    const bh = 120 + ((b * 73) % 190);
    const cols = Math.floor((bw - 14) / 14);
    const rows = Math.floor((bh - 20) / 18);
    const wins = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (Math.random() < 0.68) {
          wins.push({
            x: bx + 10 + c * 14,
            y: 520 - bh + 16 + r * 18,
            litBase: Math.random() < 0.34,
            circuit: Math.floor(Math.random() * 10),
            color: Math.random() < 0.72 ? "#ffd28d" : "#7ed4cb"
          });
        }
      }
    }
    skylineWindows.push({ bx, by: 520 - bh, bw, bh, wins });
  }

  const geminiStars = [
    [220, 120], [255, 112], [236, 156], [268, 152],
    [248, 198], [282, 194], [225, 232], [295, 234]
  ];
  const geminiLinks = [
    [0, 2], [1, 3], [0, 1], [2, 3], [2, 4], [3, 5], [4, 6], [5, 7]
  ];

  let view = { scale: 1, ox: 0, oy: 0, cssW: VW, cssH: VH };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const scaleX = w / VW;
    const scaleY = h / VH;
    const scale = Math.max(Math.min(scaleX, scaleY), Math.max(scaleX, scaleY) * 0.78);
    view = {
      dpr,
      cssW: w,
      cssH: h,
      scale,
      ox: (w - VW * scale) / 2,
      oy: (h - VH * scale) / 2
    };
  }
  window.addEventListener("resize", resize);
  resize();

  function clientToWorld(cx, cy) {
    return {
      x: (cx - view.ox) / view.scale - state.camX,
      y: (cy - view.oy) / view.scale
    };
  }

  function spawnRipple(x, y, color = "#7ed4cb", maxR = 46, thick = 2) {
    ripples.push({ x, y, r: 4, maxR, alpha: 0.75, color, thick });
  }

  function spawnSparkles(x, y, color = "#ffd8a0", count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const sp = 35 + Math.random() * 95;
      bursts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 18,
        life: 0.6 + Math.random() * 0.55,
        maxLife: 1.15,
        color,
        r: 2 + Math.random() * 2.8
      });
    }
  }

  function syncSoundButton() {
    const anyOn = window.sound.musicOn || window.sound.sfxOn;
    btnSound.textContent = anyOn ? "♪" : "✕";
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function glow(x, y, r, color, alpha = 0.5) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSkyGradient(top, mid, bot) {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, top);
    g.addColorStop(0.58, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(-420, -240, VW + 840, VH + 480);
  }

  function drawStars(alpha = 1) {
    ctx.save();
    for (const s of stars) {
      const tw = 0.42 + 0.58 * Math.sin(state.time * s.s + s.p);
      ctx.globalAlpha = alpha * tw;
      ctx.fillStyle = s.r > 2 ? "#ffe8bd" : "#d8eeff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGemini(ox = 0, oy = 0, alpha = 0.38) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = "rgba(180, 224, 240, 0.5)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const [a, b] of geminiLinks) {
      ctx.moveTo(geminiStars[a][0], geminiStars[a][1]);
      ctx.lineTo(geminiStars[b][0], geminiStars[b][1]);
    }
    ctx.stroke();
    for (let i = 0; i < geminiStars.length; i++) {
      const [sx, sy] = geminiStars[i];
      const pulse = 0.7 + 0.3 * Math.sin(state.time * 1.4 + i);
      glow(sx, sy, 12 * pulse, "#cfefff", 0.55);
      ctx.fillStyle = i < 2 ? "#ffe6ba" : "#e8f6ff";
      ctx.beginPath();
      ctx.arc(sx, sy, i < 2 ? 2.8 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMoon(x, y, r, color = "#fff1cf") {
    glow(x, y, r * 3.4, "rgba(255, 224, 165, 0.34)", 0.75);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(185, 165, 132, 0.16)";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.18, r * 0.22, 0, Math.PI * 2);
    ctx.arc(x + r * 0.28, y + r * 0.22, r * 0.16, 0, Math.PI * 2);
    ctx.arc(x - r * 0.05, y + r * 0.35, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLightCone(x, y, bottomW, h, color = "#ffd082", alpha = 0.12) {
    ctx.save();
    const lg = ctx.createLinearGradient(x, y, x, y + h);
    lg.addColorStop(0, color);
    lg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + 10, y);
    ctx.lineTo(x + bottomW / 2, y + h);
    ctx.lineTo(x - bottomW / 2, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawRain(alpha = 0.22) {
    ctx.save();
    ctx.strokeStyle = `rgba(210, 232, 255, ${alpha})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const r of rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawClockFace(x, y, r, hourStr, minuteStr, isMidnight = false) {
    glow(x, y, r * 2.3, isMidnight ? "rgba(126,212,203,0.48)" : "rgba(244,185,115,0.4)", 0.62);
    ctx.save();
    ctx.fillStyle = "#121a2d";
    ctx.strokeStyle = isMidnight ? "#7ed4cb" : "#e6b46e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 224, 170, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r - 8, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const r1 = r - 12;
      const r2 = i % 3 === 0 ? r - 22 : r - 17;
      ctx.strokeStyle = i % 3 === 0 ? "#ffd8a0" : "rgba(255,216,160,0.5)";
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2);
      ctx.stroke();
    }

    const mAng = isMidnight ? -Math.PI / 2 : -Math.PI / 2 - Math.PI / 30;
    const hAng = isMidnight ? -Math.PI / 2 : -Math.PI / 2 - Math.PI / 180;
    ctx.strokeStyle = "#fff1dc";
    ctx.lineCap = "round";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(hAng) * (r * 0.48), y + Math.sin(hAng) * (r * 0.48));
    ctx.stroke();

    ctx.strokeStyle = isMidnight ? "#7ed4cb" : "#f4b973";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(mAng) * (r * 0.7), y + Math.sin(mAng) * (r * 0.7));
    ctx.stroke();

    ctx.fillStyle = "#ffd8a0";
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `600 ${Math.round(r * 0.28)}px "Cormorant Garamond", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = isMidnight ? "#9ef0e6" : "#ffe0ad";
    ctx.fillText(`${hourStr}:${minuteStr}`, x, y + r * 0.42);
    ctx.restore();
  }

  function drawLanternString(x1, y1, x2, y2, sag, count = 7, color = "#ffd082") {
    ctx.save();
    ctx.strokeStyle = "rgba(35, 28, 30, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + sag;
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();

    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
      const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
      const sway = Math.sin(state.time * 1.4 + i) * 2.2;
      glow(bx + sway, by + 6, 30, color, 0.3);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx + sway, by + 5, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9ec";
      ctx.beginPath();
      ctx.arc(bx + sway, by + 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSkyline(litFactor = 0, yShift = 0) {
    ctx.save();
    ctx.translate(-state.camX * 0.25, yShift - 24);
    ctx.fillStyle = "rgba(18, 29, 54, 0.65)";
    for (const b of farSkyline) {
      ctx.fillRect(b.bx, 520 - b.bh, b.bw, b.bh + 180);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(0, yShift);
    for (const b of skylineWindows) {
      ctx.fillStyle = "#0b1222";
      ctx.fillRect(b.bx, b.by, b.bw, b.bh + 200);
      ctx.strokeStyle = "rgba(255, 214, 155, 0.08)";
      ctx.lineWidth = 1;
      ctx.strokeRect(b.bx, b.by, b.bw, b.bh);
      for (const w of b.wins) {
        const shouldLit = w.litBase || (litFactor * 10 > w.circuit);
        if (shouldLit) {
          ctx.fillStyle = w.color;
          ctx.globalAlpha = 0.88;
          ctx.fillRect(w.x, w.y, 7, 10);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = "rgba(35, 52, 85, 0.42)";
          ctx.fillRect(w.x, w.y, 7, 10);
        }
      }
    }
    ctx.restore();
  }

  function drawCharacter(x, y, facing, walkPhase, opts = {}) {
    const {
      isHer = true,
      hasRose = false,
      scale = 1,
      seated = false,
      rimColor = null
    } = opts;
    const moving = Math.abs(Math.sin(walkPhase)) > 0.06 && !seated;
    const breath = Math.sin(state.time * 2.1 + (isHer ? 0 : 1.3)) * 1.1;
    const bob = seated ? breath * 0.7 : Math.abs(Math.sin(walkPhase)) * 5.2 + breath * 0.4;
    const swing = moving ? Math.sin(walkPhase) * 9.5 : 0;

    ctx.save();
    ctx.translate(x, y - bob);
    ctx.scale(facing * scale, scale);

    if (rimColor) {
      glow(4, -46, 56, rimColor, 0.18);
    }

    // shadow
    if (!seated) {
      ctx.fillStyle = "rgba(5, 8, 18, 0.36)";
      ctx.beginPath();
      ctx.ellipse(0, bob + 2, 22, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legs / boots
    ctx.lineCap = "round";
    ctx.strokeStyle = "#1c2030";
    ctx.lineWidth = 7.2;
    if (!seated) {
      ctx.beginPath();
      ctx.moveTo(-6, -24);
      ctx.lineTo(-6 + swing * 0.85, -2);
      ctx.moveTo(6, -24);
      ctx.lineTo(6 - swing * 0.85, -2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(14, -14);
      ctx.lineTo(18, 0);
      ctx.stroke();
    }

    // Coat / sweater body with subtle painterly highlight
    ctx.fillStyle = isHer ? "#f3e6d3" : "#1c2942";
    ctx.strokeStyle = "#1b1c26";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -56);
    ctx.quadraticCurveTo(-18, -32, -16, -20);
    ctx.lineTo(16, -20);
    ctx.quadraticCurveTo(18, -32, 14, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // rim light
    ctx.strokeStyle = rimColor || (isHer ? "rgba(255, 255, 255, 0.36)" : "rgba(126, 212, 203, 0.28)");
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(12, -52);
    ctx.quadraticCurveTo(15, -35, 13, -24);
    ctx.stroke();

    // teal scarf
    if (isHer) {
      const scarfSway = Math.sin(state.time * 3.1 + walkPhase) * 5.5 + (moving ? -8 : -2);
      ctx.fillStyle = "#3caea3";
      ctx.strokeStyle = "#1b1c26";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, -55);
      ctx.quadraticCurveTo(0, -49, 12, -55);
      ctx.lineTo(10, -46);
      ctx.quadraticCurveTo(0, -42, -10, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-8, -48);
      ctx.quadraticCurveTo(-22 + scarfSway * 0.4, -38, -25 + scarfSway, -23);
      ctx.lineTo(-16 + scarfSway, -21);
      ctx.quadraticCurveTo(-14 + scarfSway * 0.4, -36, -2, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#2b6e6a";
      ctx.beginPath();
      ctx.moveTo(-10, -56);
      ctx.lineTo(10, -56);
      ctx.lineTo(6, -47);
      ctx.lineTo(-6, -47);
      ctx.closePath();
      ctx.fill();
    }

    // Held Purple Rose
    if (hasRose && isHer) {
      ctx.save();
      ctx.translate(16, -36);
      ctx.rotate(0.28 + Math.sin(state.time * 2.2) * 0.05);
      ctx.strokeStyle = "#2e7f6d";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.lineTo(0, -10);
      ctx.stroke();
      glow(0, -13, 18, "rgba(184,136,230,0.7)", 0.72);
      ctx.fillStyle = "#c99bff";
      ctx.beginPath();
      ctx.arc(0, -13, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a4fc7";
      ctx.beginPath();
      ctx.arc(-2, -14, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Head
    ctx.fillStyle = "#fde6cf";
    ctx.strokeStyle = "#1b1c26";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -72, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair with warm highlight strand
    ctx.fillStyle = isHer ? "#241d2e" : "#1c1f2b";
    ctx.beginPath();
    if (isHer) {
      ctx.arc(-1, -74, 17, Math.PI * 0.85, Math.PI * 2.1);
      ctx.quadraticCurveTo(15, -62, 12, -52);
      ctx.quadraticCurveTo(18, -70, 6, -82);
      ctx.quadraticCurveTo(-18, -84, -18, -50);
      ctx.quadraticCurveTo(-12, -58, -14, -68);
    } else {
      ctx.arc(0, -75, 16.5, Math.PI * 0.92, Math.PI * 2.08);
      ctx.quadraticCurveTo(8, -74, -2, -79);
      ctx.quadraticCurveTo(-12, -75, -16, -72);
    }
    ctx.fill();

    // Hair sheen
    ctx.strokeStyle = "rgba(165, 155, 210, 0.25)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-2, -74, 13, Math.PI * 1.15, Math.PI * 1.62);
    ctx.stroke();

    // Tiny purple rose hairpin if collected
    if (hasRose && isHer) {
      ctx.fillStyle = "#c99bff";
      ctx.beginPath();
      ctx.arc(-8, -80, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#7a3fb5";
      ctx.beginPath();
      ctx.arc(-8.6, -80.4, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Expressive eyes (periodic blink)
    const blink = Math.sin(state.time * 0.9 + (isHer ? 0 : 1.7)) > 0.975;
    ctx.fillStyle = "#221a28";
    if (blink) {
      ctx.fillRect(3, -72, 4, 1.5);
      ctx.fillRect(10, -72, 3.5, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(5, -72, 2.2, 0, Math.PI * 2);
      ctx.arc(11.5, -72, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(5.7, -72.8, 0.85, 0, Math.PI * 2);
      ctx.arc(12.1, -72.8, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blush & gentle smile
    ctx.fillStyle = "rgba(229, 138, 158, 0.44)";
    ctx.beginPath();
    ctx.ellipse(3, -67, 3.3, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -67, 2.6, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#6e4247";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(8, -66, 3.2, 0.15, Math.PI - 0.25);
    ctx.stroke();

    ctx.restore();
  }

  function drawHotspotMarker(x, y, label, done = false, color = "#ffd8a0", isHover = false) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3.1 + x * 0.02);
    const r = isHover ? 16 : 11 + pulse * 3;
    ctx.save();
    if (!done) {
      glow(x, y, r * 2.5, color, isHover ? 0.6 : 0.3);
      ctx.strokeStyle = color;
      ctx.globalAlpha = isHover ? 0.98 : 0.68;
      ctx.lineWidth = isHover ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 9 - pulse * 2);
      ctx.lineTo(x + 9 + pulse * 2, y);
      ctx.lineTo(x, y + 9 + pulse * 2);
      ctx.lineTo(x - 9 - pulse * 2, y);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, isHover ? 4.3 : 2.9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(126, 212, 203, 0.8)";
      ctx.beginPath();
      ctx.arc(x, y, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const dist = Math.hypot(state.player.x - x, state.player.y - y);
    if (label && (isHover || (!done && dist < 145))) {
      ctx.globalAlpha = isHover ? 1 : 0.93;
      ctx.font = '600 14px "Nunito", "Segoe UI", sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + 22;
      const ph = 28;
      const py = y - 42;
      roundRect(x - pw / 2, py - ph / 2, pw, ph, 14);
      ctx.fillStyle = "rgba(14, 22, 40, 0.9)";
      ctx.fill();
      ctx.strokeStyle = isHover ? color : "rgba(255, 244, 228, 0.3)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#fff4e4";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, py + 0.5);
    }
    ctx.restore();
  }

  // Toast & Chapter entry banner
  function showToast(msg, ms = 3000) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  function showChapterBanner(num, title) {
    cbNum.textContent = `Chapter ${num}`;
    cbTitle.textContent = title;
    chapterBanner.classList.add("show");
    clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => chapterBanner.classList.remove("show"), 2700);
  }

  // Dialogue system
  function startDialogue(lines, speaker = "11:59", onDone = null) {
    if (!lines || !lines.length) {
      if (onDone) onDone();
      return;
    }
    state.dlg.active = true;
    state.dlg.lines = lines;
    state.dlg.index = 0;
    state.dlg.speaker = speaker;
    state.dlg.shownChars = 0;
    state.dlg.charTimer = 0;
    state.dlg.onDone = onDone;
    dialogueSpeaker.textContent = speaker;
    dialogueText.textContent = "";
    dialogueBar.classList.remove("hidden");
    objectivePill.classList.add("hidden");
    window.sound.setDuck(0.55);
  }

  function advanceDialogue() {
    if (!state.dlg.active) return;
    const current = state.dlg.lines[state.dlg.index] || "";
    if (state.dlg.shownChars < current.length) {
      state.dlg.shownChars = current.length;
      dialogueText.textContent = current;
      return;
    }
    window.sound.playClick();
    state.dlg.index++;
    if (state.dlg.index >= state.dlg.lines.length) {
      closeDialogue();
    } else {
      state.dlg.shownChars = 0;
      state.dlg.charTimer = 0;
      dialogueText.textContent = "";
    }
  }

  function closeDialogue() {
    if (!state.dlg.active) return;
    const cb = state.dlg.onDone;
    state.dlg.active = false;
    state.dlg.onDone = null;
    dialogueBar.classList.add("hidden");
    window.sound.setDuck(1.0);
    updateObjective();
    if (cb) cb();
  }

  dialogueBar.addEventListener("click", (e) => {
    if (e.target === dialogueSkip) return;
    advanceDialogue();
  });
  dialogueSkip.addEventListener("click", (e) => {
    e.stopPropagation();
    closeDialogue();
  });

  // Modal system
  function openModal(html, { isLetter = false, onClose = null } = {}) {
    state.modalOpen = true;
    state.letterOpen = isLetter;
    modalCard.className = isLetter ? "modal-card letter-card" : "modal-card";
    modalCard.innerHTML = html;
    modalBackdrop.classList.add("open");
    modalBackdrop.setAttribute("aria-hidden", "false");
    modalBackdrop._onClose = onClose;
    if (isLetter) window.sound.setDuck(0.38);
  }

  function closeModal() {
    if (!state.modalOpen) return;
    const cb = modalBackdrop._onClose;
    modalBackdrop._onClose = null;
    state.modalOpen = false;
    const wasLetter = state.letterOpen;
    state.letterOpen = false;
    state.ch4.playingVinyl = -1;
    modalBackdrop.classList.remove("open");
    modalBackdrop.setAttribute("aria-hidden", "true");
    if (wasLetter) window.sound.setDuck(1.0);
    if (cb) cb();
  }

  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop && !state.letterOpen) closeModal();
  });

  function renderLetterHtml(text) {
    return text
      .split(/\n\n+/)
      .map(para => {
        const escaped = para
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");
        return `<p>${escaped}</p>`;
      })
      .join("");
  }

  function updateObjective() {
    if (!state.started || state.chapter === 0 || state.dlg.active || (state.chapter === 6 && state.ch6.midnight)) {
      objectivePill.classList.add("hidden");
      return;
    }
    let msg = "";
    const ch = state.chapter;
    if (ch === 1) {
      if (!state.ch1.ticket || !state.ch1.board || !state.ch1.stamp) {
        msg = "Explore the ticket, departure board & brass punch";
      } else if (!state.ch1.unlocked) {
        msg = "Open the gate dial (7 • 5 • 0)";
      } else {
        msg = "Step through the glowing archway";
      }
    } else if (ch === 2) {
      const count = state.ch2.notesFound.filter(Boolean).length;
      if (!state.ch2.ordered) {
        msg = count < 4 ? `Collect the memory scraps (${count}/4) • Try the radio too` : "Arrange the four notes at the counter";
      } else {
        msg = "Open the teal album to head toward the lake";
      }
    } else if (ch === 3) {
      const l = state.ch3.lanterns.filter(v => v.collected).length;
      if (!state.ch3.dawnActive) {
        msg = `Glide the boat to gather lanterns (${l}/5) • ${verb} the pier bench to stay till sunrise`;
      } else if (!state.ch3.dawnDone) {
        msg = "Watching the sky turn from 2:00 AM to 7:00 AM...";
      } else {
        msg = `${verb} the pier path to visit the flower shop`;
      }
    } else if (ch === 4) {
      if (!state.ch4.bloomed) {
        msg = "Align the 3 stained-glass prisms (Teal • Amber • Violet)";
      } else if (!state.ch4.hasRose) {
        msg = "Take the bloomed purple rose";
      } else if (!state.ch4.phoneAnswered) {
        msg = "Answer the ringing phone";
      } else {
        msg = "Visit Lantern Lane or Vinyls, or exit to the Clockmaker";
      }
    } else if (ch === 5) {
      if (!state.ch5.chimed) {
        msg = "Align Garden (IVY) & Harbour (TIDE), then ring the chime";
      } else if (!state.ch5.reflected) {
        msg = "Open the Keep & Leave boxes behind the bench";
      } else {
        msg = "Take the glowing rooftop lift";
      }
    } else if (ch === 6) {
      if (!state.ch6.readLetter) {
        msg = "Open the teal-sealed letter on the table";
      } else if (!state.ch6.counting) {
        msg = "Step under the clock to begin 12:00 AM";
      }
    }
    if (msg) {
      objectivePill.textContent = msg;
      objectivePill.classList.remove("hidden");
    } else {
      objectivePill.classList.add("hidden");
    }
  }

  function goToChapter(n, instant = false) {
    if (state.transitioning) return;
    const apply = () => {
      state.chapter = n;
      state.hintIndex = 0;
      steamWisps.length = 0;
      ripples.length = 0;
      bursts.length = 0;
      closeDialogue();
      closeModal();
      window.sound.setChapter(n);

      const meta = window.STORY.Chapters[n - 1];
      hudChNum.textContent = `Chapter ${meta.num} of 6`;
      hudChName.textContent = meta.title;
      state.clockText = n === 3 ? "02:00" : (n === 6 && state.ch6.midnight ? "12:00" : "11:59");
      hudClock.textContent = state.clockText;
      hud.classList.remove("hidden");
      finaleDock.classList.toggle("hidden", !(n === 6 && state.ch6.midnight));
      showChapterBanner(meta.num, meta.title);

      if (n === 1) {
        state.player.x = 200; state.player.y = 556; state.player.facing = 1;
        state.friend.x = 138; state.friend.y = 556; state.friend.facing = 1;
        startDialogue(window.STORY.Intro, "11:59");
      } else if (n === 2) {
        state.player.x = 220; state.player.y = 562; state.player.facing = 1;
        state.friend.x = 160; state.friend.y = 562; state.friend.facing = 1;
        startDialogue(window.STORY.Party, "Chez Nous");
      } else if (n === 3) {
        state.player.x = state.ch3.boatX; state.player.y = state.ch3.boatY;
        state.friend.x = state.ch3.boatX - 28; state.friend.y = state.ch3.boatY;
      } else if (n === 4) {
        state.player.x = 230; state.player.y = 558; state.player.facing = 1;
        state.friend.x = 172; state.friend.y = 558; state.friend.facing = 1;
      } else if (n === 5) {
        state.player.x = 240; state.player.y = 558; state.player.facing = 1;
        state.friend.x = 180; state.friend.y = 558; state.friend.facing = 1;
      } else if (n === 6) {
        state.player.x = 340; state.player.y = 556; state.player.facing = 1;
        state.friend.x = 278; state.friend.y = 556; state.friend.facing = 1;
      }
      state.player.tx = state.player.x;
      state.player.ty = state.player.y;
      state.player.pendingInteract = null;
      updateObjective();
    };

    if (instant) {
      apply();
      return;
    }
    state.transitioning = true;
    fadeCurtain.classList.add("active");
    setTimeout(() => {
      apply();
      setTimeout(() => {
        fadeCurtain.classList.remove("active");
        state.transitioning = false;
      }, 220);
    }, 520);
  }

  function getHotspots() {
    const ch = state.chapter;
    if (ch === 1) {
      return [
        { id: "ticket", x: 300, y: 494, r: 44, label: "Abandoned Ticket", done: state.ch1.ticket, color: "#ffd8a0" },
        { id: "board", x: 560, y: 344, r: 78, label: "Departure Board", done: state.ch1.board, color: "#7ed4cb" },
        { id: "stamp", x: 830, y: 468, r: 46, label: "Brass Punch", done: state.ch1.stamp, color: "#ffd8a0" },
        { id: "gate", x: 1090, y: 420, r: 58, label: state.ch1.unlocked ? "Enter Chez Nous ›" : "Platform Gate Dial", done: false, color: state.ch1.unlocked ? "#7ed4cb" : "#f4b973" }
      ];
    }
    if (ch === 2) {
      return [
        { id: "note0", x: 255, y: 465, r: 36, label: "Scrap IV", done: state.ch2.notesFound[0] },
        { id: "note1", x: 430, y: 485, r: 36, label: "Scrap I", done: state.ch2.notesFound[1] },
        { id: "note2", x: 635, y: 465, r: 36, label: "Scrap III", done: state.ch2.notesFound[2] },
        { id: "note3", x: 790, y: 492, r: 36, label: "Scrap II", done: state.ch2.notesFound[3] },
        { id: "pack", x: 145, y: 515, r: 40, label: "Gaming Backpack", done: state.ch2.packSeen, color: "#b888e6" },
        { id: "radio", x: 520, y: 392, r: 36, label: "Vintage Radio", done: state.ch2.nahiUnlocked, color: "#e59ab2" },
        { id: "counter", x: 955, y: 458, r: 44, label: "Arrange Scraps", done: state.ch2.ordered, color: "#ffd8a0" },
        { id: "album", x: 1095, y: 445, r: 44, label: state.ch2.ordered ? "Open Teal Album ›" : "Locked Album", done: false, color: "#7ed4cb" }
      ];
    }
    if (ch === 3) {
      return [
        { id: "bench", x: 1085, y: 382, r: 60, label: state.ch3.dawnDone ? "Walk to Florist ›" : "Watch Sunrise (2→7 AM)", done: false, color: "#ffd8a0" }
      ];
    }
    if (ch === 4) {
      return [
        { id: "japan", x: 135, y: 410, r: 48, label: "Lantern Lane", done: state.ch4.japanSeen, color: "#eab4c6" },
        { id: "pane0", x: 420, y: 270, r: 46, label: "Glass I", done: state.ch4.panes[0] === 0, color: "#7ed4cb", hideMarker: true },
        { id: "pane1", x: 560, y: 235, r: 46, label: "Glass II", done: state.ch4.panes[1] === 1, color: "#ffd8a0", hideMarker: true },
        { id: "pane2", x: 700, y: 270, r: 46, label: "Glass III", done: state.ch4.panes[2] === 2, color: "#c99bff", hideMarker: true },
        { id: "rose", x: 560, y: 472, r: 48, label: state.ch4.bloomed ? "Take Purple Rose" : "Sleeping Bud", done: state.ch4.hasRose, color: "#c99bff" },
        { id: "phone", x: 870, y: 468, r: 42, label: state.ch4.phoneRinging ? "Answer Phone!" : "Rotary Phone", done: state.ch4.phoneAnswered, color: state.ch4.phoneRinging ? "#ffd8a0" : "#e59ab2" },
        { id: "vinyl", x: 1015, y: 455, r: 42, label: "Vinyl Corner", done: state.ch4.vinylsSeen.every(Boolean), color: "#b888e6" },
        { id: "tower", x: 1148, y: 428, r: 48, label: state.ch4.phoneAnswered ? "Clockmaker's Tower ›" : "Rue Horloge", done: false, color: "#7ed4cb" }
      ];
    }
    if (ch === 5) {
      return [
        { id: "dialG", x: 355, y: 310, r: 66, label: `Garden Dial (${state.ch5.garden})`, done: state.ch5.garden === 8, color: "#7ed4cb" },
        { id: "dialH", x: 645, y: 310, r: 66, label: `Harbour Dial (${state.ch5.harbour})`, done: state.ch5.harbour === 3, color: "#ffd8a0" },
        { id: "chime", x: 500, y: 432, r: 42, label: "Ring Brass Chime", done: state.ch5.chimed, color: "#ffd8a0" },
        { id: "boxes", x: 895, y: 475, r: 54, label: "Keep & Leave Boxes", done: state.ch5.reflected, color: "#c99bff" },
        { id: "lift", x: 1125, y: 418, r: 52, label: state.ch5.reflected ? "Rooftop Lift ›" : "Sealed Lift", done: false, color: "#7ed4cb" }
      ];
    }
    if (ch === 6) {
      return [
        { id: "letter", x: 500, y: 485, r: 48, label: "Teal-Sealed Letter", done: state.ch6.readLetter, color: "#7ed4cb" },
        { id: "arch", x: 960, y: 440, r: 50, label: "Save Keepsake Card", done: false, color: "#eab4c6" },
        { id: "midnight", x: 690, y: 300, r: 62, label: state.ch6.midnight ? "Encore Fireworks!" : "Step into 2027", done: false, color: "#ffd8a0" }
      ];
    }
    return [];
  }

  function interact(id) {
    window.sound.playClick();
    const ch = state.chapter;

    if (ch === 1) {
      if (id === "ticket") {
        state.ch1.ticket = true;
        spawnSparkles(300, 488, "#ffd8a0", 12);
        startDialogue([window.STORY.TicketClue], "Ticket");
      } else if (id === "board") {
        state.ch1.board = true;
        spawnSparkles(560, 266, "#7ed4cb", 12);
        startDialogue([window.STORY.BoardClue], "Departures");
      } else if (id === "stamp") {
        state.ch1.stamp = true;
        spawnSparkles(830, 462, "#ffd8a0", 12);
        startDialogue([window.STORY.StampClue], "Brass Punch");
      } else if (id === "gate") {
        if (state.ch1.unlocked) { goToChapter(2); return; }
        openGateDialModal();
      }
    }

    else if (ch === 2) {
      if (id.startsWith("note")) {
        const idx = Number(id.slice(4));
        state.ch2.notesFound[idx] = true;
        const n = window.STORY.Notes[idx];
        const coords = [[255, 465], [430, 485], [635, 465], [790, 492]][idx];
        spawnSparkles(coords[0], coords[1], "#ffd8a0", 14);
        startDialogue([n.text], "Memory Scrap");
      } else if (id === "pack") {
        state.ch2.packSeen = true;
        spawnSparkles(145, 515, "#b888e6", 12);
        startDialogue([window.STORY.BackpackNote], "Backpack Tag");
      } else if (id === "radio") {
        openRadioModal();
      } else if (id === "counter") {
        if (state.ch2.ordered) { showToast("The scraps are already arranged. Open the teal album!"); return; }
        if (state.ch2.notesFound.filter(Boolean).length < 4) {
          startDialogue(["The conversation feels incomplete. Find all four scraps tucked around the café first."], "Counter");
          return;
        }
        openNotesModal();
      } else if (id === "album") {
        if (!state.ch2.ordered) {
          startDialogue(["An album clasp made of four torn sentences. Arrange them at the counter first."], "Teal Album");
          return;
        }
        goToChapter(3);
      }
    }

    else if (ch === 3) {
      if (id === "bench") {
        if (state.ch3.dawnDone) { goToChapter(4); return; }
        if (!state.ch3.dawnActive) {
          state.ch3.dawnActive = true;
          state.ch3.inBoat = false;
          state.player.x = 1045; state.player.y = 408; state.player.tx = 1045; state.player.ty = 408;
          state.friend.x = 1105; state.friend.y = 408;
          window.sound.playReward();
          spawnSparkles(1085, 382, "#ffd8a0", 18);
          startDialogue(window.STORY.Lake, "Five Hours", () => {
            if (state.ch3.dawnProgress > 0.72) {
              state.ch3.dawnDone = true;
              updateObjective();
            }
          });
        }
      }
    }

    else if (ch === 4) {
      if (id === "japan") {
        state.ch4.japanSeen = true;
        spawnSparkles(135, 350, "#eab4c6", 16);
        startDialogue(window.STORY.Japan, "Lantern Lane");
      } else if (id.startsWith("pane")) {
        if (state.ch4.bloomed) return;
        const idx = Number(id.slice(4));
        const px = [420, 560, 700][idx];
        const py = [270, 235, 270][idx];
        state.ch4.panes[idx] = (state.ch4.panes[idx] + 1) % 3;
        const col = ["#7ed4cb", "#ffd8a0", "#c99bff"][state.ch4.panes[idx]];
        const chimePitch = [7, 11, 14][state.ch4.panes[idx]];
        window.sound.playTone(chimePitch, 0.14, 0.9, "harp");
        spawnRipple(px, py, col, 64, 2.5);
        if (state.ch4.panes[0] === 0 && state.ch4.panes[1] === 1 && state.ch4.panes[2] === 2) {
          state.ch4.bloomed = true;
          window.sound.playReward();
          spawnSparkles(560, 456, "#c99bff", 28);
          showToast("The stained glass aligns — the purple rose blooms!");
        }
      } else if (id === "rose") {
        if (!state.ch4.bloomed) {
          startDialogue(["A sleeping bud waits for three colours: Teal (dew), Amber (sun), and Violet (leaf). Click the glass panes above."], "Conservatory");
          return;
        }
        if (!state.ch4.hasRose) {
          state.ch4.hasRose = true;
          state.ch4.phoneRinging = true;
          window.sound.playReward();
          spawnSparkles(560, 456, "#c99bff", 22);
          startDialogue(["A purple rose. Yours to keep for the rest of the night."], "Conservatory", () => {
            window.sound.playPhoneRing();
          });
        }
      } else if (id === "phone") {
        if (!state.ch4.hasRose) {
          startDialogue(["A quiet vintage phone. It hasn't rung yet."], "Phone");
          return;
        }
        state.ch4.phoneRinging = false;
        state.ch4.phoneAnswered = true;
        spawnSparkles(870, 462, "#ffd8a0", 14);
        startDialogue(window.STORY.Phone, "On the Line");
      } else if (id === "vinyl") {
        openVinylModal();
      } else if (id === "tower") {
        if (!state.ch4.phoneAnswered) {
          startDialogue(["Something in this glasshouse is still waiting for you."], "Rue Horloge");
          return;
        }
        goToChapter(5);
      }
    }

    else if (ch === 5) {
      if (id === "dialG") {
        state.ch5.garden = (state.ch5.garden + 1) % 12;
        window.sound.playGearTurn();
        if (state.ch5.garden === 8) {
          spawnSparkles(355, 310, "#7ed4cb", 16);
          showToast("Garden dial set to IVY (8)", 1800);
        }
      } else if (id === "dialH") {
        state.ch5.harbour = (state.ch5.harbour + 1) % 12;
        window.sound.playGearTurn();
        if (state.ch5.harbour === 3) {
          spawnSparkles(645, 310, "#ffd8a0", 16);
          showToast("Harbour dial set to TIDE (3)", 1800);
        }
      } else if (id === "chime") {
        if (state.ch5.garden === 8 && state.ch5.harbour === 3) {
          state.ch5.chimed = true;
          state.ch5.bellSway = 1.0;
          state.ch5.bellWave = 1.0;
          window.sound.playReward();
          spawnRipple(500, 432, "#ffd8a0", 150, 3);
          spawnSparkles(500, 432, "#ffd8a0", 20);
          startDialogue(["The brass bell answers softly. The Keep & Leave boxes are open."], "Clockmaker");
        } else {
          state.ch5.bellSway = 0.45;
          startDialogue(["The hands are still out of harmony. Line Garden to IVY (8) and Harbour to TIDE (3)."], "Brass Chime");
        }
      } else if (id === "boxes") {
        if (!state.ch5.chimed) {
          startDialogue(["Sealed by the brass chime. Align both dials first."], "Lantern Boxes");
          return;
        }
        openReflectionModal();
      } else if (id === "lift") {
        if (!state.ch5.reflected) {
          startDialogue(["The Keep & Leave boxes are waiting. There are no wrong choices."], "Rooftop Lift");
          return;
        }
        goToChapter(6);
      }
    }

    else if (ch === 6) {
      if (id === "letter") {
        openLetterModal();
      } else if (id === "arch") {
        downloadKeepsakeCard();
      } else if (id === "midnight") {
        if (state.ch6.midnight) {
          launchFireworkBurst(5);
          return;
        }
        if (!state.ch6.readLetter) {
          startDialogue(["There’s a teal-sealed letter waiting for you on the table first."], "Rooftop");
          return;
        }
        if (!state.ch6.counting) {
          state.ch6.counting = true;
          state.ch6.countdown = 10;
          state.ch6.countdownTimer = 0;
          window.sound.playCountdownBeat(10);
          showToast("11:59:50…", 1000);
        }
      }
    }

    updateObjective();
  }

  // Modals
  function openGateDialModal() {
    const d = state.ch1.dial;
    const target = [7, 5, 0];
    const render = () => {
      openModal(`
        <button class="modal-close" type="button" id="m-close">×</button>
        <div class="modal-kicker">Platform VII Gate</div>
        <div class="modal-title">The Last Departure</div>
        <p class="modal-desc">Match the platform number and the two minute digits of the LYS service leaving after 23:30.</p>
        <div class="clue-strip">${state.ch1.board ? "LYS  23:50  •  Platform VII" : "Hint: inspect the ticket, board & punch on the platform."}</div>
        <div class="dial-row">
          ${[0, 1, 2].map(i => `
            <div class="dial-slot">
              <button class="dial-btn" data-up="${i}" type="button">▲</button>
              <div class="dial-val ${d[i] === target[i] ? "matched" : ""}">${d[i]}</div>
              <button class="dial-btn" data-dn="${i}" type="button">▼</button>
              <span class="dial-label">${i === 0 ? "Plat" : i === 1 ? "Min 1" : "Min 2"}</span>
            </div>
          `).join("")}
        </div>
        <div class="choice-row">
          <button class="primary-btn" id="m-submit" type="button">Unlock Gate</button>
        </div>
      `);
      document.getElementById("m-close").onclick = closeModal;
      modalCard.querySelectorAll("[data-up]").forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.up);
          d[i] = (d[i] + 1) % 10;
          window.sound.playSoftTick();
          render();
        };
      });
      modalCard.querySelectorAll("[data-dn]").forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.dn);
          d[i] = (d[i] + 9) % 10;
          window.sound.playSoftTick();
          render();
        };
      });
      document.getElementById("m-submit").onclick = () => {
        if (d[0] === 7 && d[1] === 5 && d[2] === 0) {
          state.ch1.unlocked = true;
          window.sound.playReward();
          spawnSparkles(1090, 440, "#ffd8a0", 26);
          closeModal();
          showToast("The brass gate clicks open — golden light spills out!");
          updateObjective();
          setTimeout(() => goToChapter(2), 950);
        } else {
          showToast("Not quite — Platform VII at 23:50 becomes 7 • 5 • 0.", 2400);
        }
      };
    };
    render();
  }

  function openRadioModal() {
    openModal(`
      <button class="modal-close" type="button" id="m-close">×</button>
      <div class="modal-kicker">Chez Nous Radio</div>
      <div class="modal-title">A Very Serious Question</div>
      <p class="modal-desc">Will you promise to keep smiling through 2027, or are you about to give your signature answer?</p>
      <div class="choice-row">
        <button class="soft-btn accent" id="m-yes" type="button">Fine, Yes</button>
        <button class="soft-btn" id="m-nahi" type="button">Nahi</button>
      </div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-yes").onclick = () => {
      closeModal();
      startDialogue(window.STORY.Yes, "Radio");
    };
    document.getElementById("m-nahi").onclick = () => {
      state.ch2.nahiUnlocked = true;
      window.sound.playReward();
      spawnSparkles(520, 392, "#e59ab2", 22);
      closeModal();
      showToast("Nahi means Nahi.", 3400);
      startDialogue(window.STORY.Nahi, "Radio");
    };
  }

  function openNotesModal() {
    const picked = [];
    const render = () => {
      openModal(`
        <button class="modal-close" type="button" id="m-close">×</button>
        <div class="modal-kicker">Chez Nous Counter</div>
        <div class="modal-title">Piece the Beginning Together</div>
        <p class="modal-desc">Tap the four scraps in order so each line flows into the next (greeting → question → reply → joke).</p>
        <div class="note-list">
          ${window.STORY.Notes.map((n, idx) => {
            const pos = picked.indexOf(idx);
            return `
              <button class="note-card ${pos >= 0 ? "picked" : ""}" data-note="${idx}" type="button">
                <span class="note-badge">${pos >= 0 ? pos + 1 : "•"}</span>
                <span>${n.text}</span>
              </button>
            `;
          }).join("")}
        </div>
        <div class="choice-row">
          <button class="soft-btn" id="m-clear" type="button">Reset order</button>
        </div>
      `);
      document.getElementById("m-close").onclick = closeModal;
      document.getElementById("m-clear").onclick = () => { picked.length = 0; render(); };
      modalCard.querySelectorAll("[data-note]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.note);
          const exist = picked.indexOf(idx);
          if (exist >= 0) picked.splice(exist, 1);
          else picked.push(idx);
          window.sound.playSoftTick();
          if (picked.length === 4) {
            const orders = picked.map(i => window.STORY.Notes[i].order);
            if (orders.join("") === "0123") {
              state.ch2.ordered = true;
              window.sound.playReward();
              spawnSparkles(1095, 445, "#7ed4cb", 24);
              closeModal();
              showToast("The teal album unlocked.");
              updateObjective();
            } else {
              showToast("Almost — try greeting, then question, then reply, then joke.", 2600);
              picked.length = 0;
              render();
            }
          } else {
            render();
          }
        };
      });
    };
    render();
  }

  function openVinylModal() {
    const vCols = ["#b888e6", "#ffd8a0", "#7ed4cb"];
    const render = () => {
      openModal(`
        <button class="modal-close" type="button" id="m-close">×</button>
        <div class="modal-kicker">Vinyl Corner</div>
        <div class="modal-title">Records on the Shelf</div>
        <p class="modal-desc">Tap a sleeve to spin it, read its note, and hear a little chord.</p>
        <div class="note-list">
          ${window.STORY.Vinyls.map((v, i) => `
            <button class="note-card ${state.ch4.playingVinyl === i ? "picked" : ""}" data-vinyl="${i}" type="button">
              <span class="vinyl-disc ${state.ch4.playingVinyl === i ? "spinning" : ""}" style="--vinyl-col:${vCols[i]}"></span>
              <span><strong>${v.label}</strong> — ${v.note}</span>
            </button>
          `).join("")}
        </div>
      `);
      document.getElementById("m-close").onclick = closeModal;
      modalCard.querySelectorAll("[data-vinyl]").forEach(btn => {
        btn.onclick = () => {
          const i = Number(btn.dataset.vinyl);
          state.ch4.vinylsSeen[i] = true;
          state.ch4.playingVinyl = i;
          const v = window.STORY.Vinyls[i];
          window.sound.playVinylChord(v.notes);
          showToast(`♪ ${v.label} • ${v.note}`, 2600);
          render();
        };
      });
    };
    render();
  }

  function openReflectionModal() {
    const render = () => {
      openModal(`
        <button class="modal-close" type="button" id="m-close">×</button>
        <div class="modal-kicker">Clockmaker's Boxes</div>
        <div class="modal-title">Keep or Leave Behind</div>
        <p class="modal-desc">There are no wrong choices here. Decide what you'd like to carry into 2027, and what you're ready to let float away.</p>
        <div class="symbol-grid">
          ${window.STORY.Symbols.map((sym, i) => `
            <div class="symbol-row">
              <span class="symbol-name">${sym}</span>
              <div class="symbol-toggle">
                <button class="pill-opt ${state.ch5.choices[i] === "keep" ? "active-keep" : ""}" data-s="${i}" data-v="keep" type="button">Keep</button>
                <button class="pill-opt ${state.ch5.choices[i] === "leave" ? "active-leave" : ""}" data-s="${i}" data-v="leave" type="button">Leave</button>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="choice-row">
          <button class="primary-btn" id="m-reflect-done" type="button">Close the boxes</button>
        </div>
      `);
      document.getElementById("m-close").onclick = closeModal;
      modalCard.querySelectorAll("[data-s]").forEach(btn => {
        btn.onclick = () => {
          state.ch5.choices[Number(btn.dataset.s)] = btn.dataset.v;
          window.sound.playSoftTick();
          render();
        };
      });
      document.getElementById("m-reflect-done").onclick = () => {
        state.ch5.reflected = true;
        state.ch5.releasedLanterns = [];
        window.STORY.Symbols.forEach((sym, i) => {
          if (state.ch5.choices[i] === "leave") {
            state.ch5.releasedLanterns.push({
              x: 820 + Math.random() * 140,
              y: 470,
              vx: (Math.random() - 0.5) * 18,
              vy: -36 - Math.random() * 22,
              label: sym,
              alpha: 1
            });
          }
        });
        window.sound.playReward();
        spawnSparkles(895, 475, "#c99bff", 24);
        closeModal();
        startDialogue(window.STORY.Reflection, "Keeper of Time", updateObjective);
      };
    };
    render();
  }

  function openLetterModal() {
    openModal(`
      <button class="modal-close" type="button" id="m-close" aria-label="Close letter">×</button>
      <div class="letter-seal"><span class="letter-seal-dot"></span> For Mi Cielo • 01 Jan 2027</div>
      <div class="letter-body">${renderLetterHtml(window.STORY.Letter)}</div>
      <div class="letter-footer">
        <button class="letter-done-btn" id="m-letter-done" type="button">Done reading</button>
      </div>
    `, {
      isLetter: true,
      onClose: () => {
        state.ch6.readLetter = true;
        spawnSparkles(500, 485, "#7ed4cb", 18);
        updateObjective();
      }
    });
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-letter-done").onclick = closeModal;
  }

  function openWishModal() {
    openModal(`
      <button class="modal-close" type="button" id="m-close">×</button>
      <div class="modal-kicker">Sky Lantern • 2027</div>
      <div class="modal-title">Release a Wish</div>
      <p class="modal-desc">Write a tiny wish for 2027 and watch it float gently into the midnight sky.</p>
      <input class="wish-input" id="wish-text" type="text" maxlength="44" placeholder="Something gentle you hope for..." />
      <div class="choice-row">
        <button class="primary-btn" id="m-launch-wish" type="button">Let it float</button>
      </div>
    `);
    const inp = document.getElementById("wish-text");
    setTimeout(() => inp.focus(), 60);
    document.getElementById("m-close").onclick = closeModal;
    const launch = () => {
      const txt = inp.value.trim() || "More laughter in 2027";
      state.ch6.wishLanterns.push({
        x: 380 + Math.random() * 520,
        y: 520,
        vy: -32 - Math.random() * 14,
        sway: Math.random() * Math.PI * 2,
        text: txt
      });
      window.sound.playReward();
      closeModal();
      showToast("Watch it float up into 2027.", 2800);
    };
    document.getElementById("m-launch-wish").onclick = launch;
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") launch(); });
  }

  function openMenuModal() {
    openModal(`
      <button class="modal-close" type="button" id="m-close">×</button>
      <div class="modal-kicker">11:59 • One More Minute With You</div>
      <div class="modal-title">Menu</div>
      <div class="menu-section">
        <div class="menu-section-title">Sound</div>
        <div class="choice-row" style="justify-content:flex-start;">
          <button class="soft-btn ${window.sound.musicOn ? "accent" : ""}" id="m-music" type="button">Music: ${window.sound.musicOn ? "On" : "Off"}</button>
          <button class="soft-btn ${window.sound.sfxOn ? "accent" : ""}" id="m-sfx" type="button">SFX: ${window.sound.sfxOn ? "On" : "Off"}</button>
        </div>
      </div>
      <div class="menu-section">
        <div class="menu-section-title">Jump to Chapter</div>
        <div class="chapter-list">
          ${window.STORY.Chapters.map(c => `
            <button class="ch-jump ${state.chapter === c.num ? "current" : ""}" data-ch="${c.num}" type="button">
              <small>CH ${c.num}</small>
              ${c.title}
            </button>
          `).join("")}
        </div>
      </div>
      <div class="choice-row" style="justify-content:space-between; margin-top:6px;">
        <button class="soft-btn" id="m-hint" type="button">Need a hint?</button>
        ${state.ch2.nahiUnlocked ? `<span style="font-size:0.76rem;color:#ffd8a0;align-self:center;">Nahi means Nahi</span>` : ""}
      </div>
      <div class="menu-brand">© kenforkei</div>
    `);
    document.getElementById("m-close").onclick = closeModal;
    document.getElementById("m-music").onclick = (e) => {
      const next = !window.sound.musicOn;
      window.sound.setMusicOn(next);
      e.target.textContent = `Music: ${next ? "On" : "Off"}`;
      e.target.classList.toggle("accent", next);
      syncSoundButton();
    };
    document.getElementById("m-sfx").onclick = (e) => {
      const next = !window.sound.sfxOn;
      window.sound.setSfxOn(next);
      e.target.textContent = `SFX: ${next ? "On" : "Off"}`;
      e.target.classList.toggle("accent", next);
      syncSoundButton();
    };
    document.getElementById("m-hint").onclick = () => {
      closeModal();
      triggerHint();
    };
    modalCard.querySelectorAll("[data-ch]").forEach(btn => {
      btn.onclick = () => {
        const target = Number(btn.dataset.ch);
        closeModal();
        goToChapter(target);
      };
    });
  }

  function triggerHint() {
    if (state.chapter === 0) return;
    const list = window.STORY.Hints[state.chapter - 1] || [];
    const txt = list[state.hintIndex % list.length];
    state.hintIndex++;
    showToast(`Hint: ${txt}`, 4400);
  }

  function downloadKeepsakeCard() {
    const kc = document.createElement("canvas");
    kc.width = 1200;
    kc.height = 750;
    const k = kc.getContext("2d");

    const g = k.createLinearGradient(0, 0, 0, 750);
    g.addColorStop(0, "#091224");
    g.addColorStop(0.55, "#152542");
    g.addColorStop(1, "#20334f");
    k.fillStyle = g;
    k.fillRect(0, 0, 1200, 750);

    // Stars
    for (let i = 0; i < 85; i++) {
      k.fillStyle = i % 3 === 0 ? "#ffd8a0" : "#d8eeff";
      k.globalAlpha = 0.3 + Math.random() * 0.65;
      k.beginPath();
      k.arc(50 + Math.random() * 1100, 50 + Math.random() * 380, 0.9 + Math.random() * 2.1, 0, Math.PI * 2);
      k.fill();
    }
    k.globalAlpha = 1;

    // Gemini constellation corner
    k.save();
    k.translate(20, 40);
    k.strokeStyle = "rgba(180,224,240,0.45)";
    k.lineWidth = 1.3;
    k.beginPath();
    for (const [a, b] of geminiLinks) {
      k.moveTo(geminiStars[a][0], geminiStars[a][1]);
      k.lineTo(geminiStars[b][0], geminiStars[b][1]);
    }
    k.stroke();
    for (const [sx, sy] of geminiStars) {
      k.fillStyle = "#ffe6ba";
      k.beginPath();
      k.arc(sx, sy, 2.8, 0, Math.PI * 2);
      k.fill();
    }
    k.restore();

    // fireworks
    [
      { x: 960, y: 165, c: "#ffd8a0" },
      { x: 830, y: 215, c: "#7ed4cb" },
      { x: 350, y: 155, c: "#c99bff" }
    ].forEach(b => {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        k.strokeStyle = b.c;
        k.globalAlpha = 0.65;
        k.lineWidth = 2.2;
        k.beginPath();
        k.moveTo(b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12);
        k.lineTo(b.x + Math.cos(a) * 52, b.y + Math.sin(a) * 52);
        k.stroke();
      }
    });
    k.globalAlpha = 1;

    // Minimalist skyline silhouette at bottom
    k.fillStyle = "#0b1221";
    for (let i = 0; i < 20; i++) {
      const bw = 54 + (i * 21 % 48);
      const bh = 68 + ((i * 47) % 110);
      k.fillRect(i * 64 - 12, 750 - bh, bw, bh);
      k.fillStyle = i % 2 === 0 ? "rgba(255,216,160,0.42)" : "rgba(126,212,203,0.34)";
      for (let r = 0; r < 3; r++) {
        k.fillRect(i * 64 + 6, 750 - bh + 16 + r * 18, 6, 9);
        k.fillRect(i * 64 + 22, 750 - bh + 16 + r * 18, 6, 9);
      }
      k.fillStyle = "#0b1221";
    }

    // Double ornamental border
    k.strokeStyle = "rgba(244, 185, 115, 0.58)";
    k.lineWidth = 3;
    k.strokeRect(36, 36, 1128, 678);
    k.strokeStyle = "rgba(126, 212, 203, 0.35)";
    k.lineWidth = 1;
    k.strokeRect(50, 50, 1100, 650);

    // Purple rose emblem
    k.fillStyle = "#c99bff";
    k.beginPath();
    k.arc(600, 225, 18, 0, Math.PI * 2);
    k.fill();
    k.fillStyle = "#8a4fc7";
    k.beginPath();
    k.arc(595, 222, 10, 0, Math.PI * 2);
    k.fill();
    k.strokeStyle = "#3caea3";
    k.lineWidth = 3.2;
    k.beginPath();
    k.moveTo(600, 243);
    k.lineTo(600, 276);
    k.stroke();

    // Text
    k.textAlign = "center";
    k.fillStyle = "#7ed4cb";
    k.font = '600 22px "Caveat", cursive';
    k.fillText("01 Jan 2027  ·  for Mi Cielo", 600, 340);

    k.fillStyle = "#ffd8a0";
    k.font = '600 82px "Cormorant Garamond", Georgia, serif';
    k.fillText("Happy New Year, Mi Cielo", 600, 428);

    k.fillStyle = "#fff4e4";
    k.font = 'italic 33px "Cormorant Garamond", Georgia, serif';
    k.fillText("I hope 2027 is everything you've been wishing for.", 600, 492);

    k.fillStyle = "rgba(255, 244, 228, 0.72)";
    k.font = '500 20px "Nunito", sans-serif';
    k.fillText("11:59  -  One More Minute With You", 600, 588);
    k.fillStyle = "rgba(255, 244, 228, 0.45)";
    k.font = '500 14px "Nunito", sans-serif';
    k.fillText("© kenforkei", 600, 620);

    const a = document.createElement("a");
    a.download = "mi-cielo-2027.png";
    a.href = kc.toDataURL("image/png");
    a.click();
    showToast("Saved as mi-cielo-2027.png", 3000);
  }

  function launchFirework(tx, ty) {
    const palettes = [
      ["#ffd8a0", "#f4b973", "#fff4e4"],
      ["#7ed4cb", "#3caea3", "#e5fffc"],
      ["#c99bff", "#e59ab2", "#f7e8ff"],
      ["#ffd99a", "#e59ab2", "#fff5e8"]
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const finalTx = tx ?? (220 + Math.random() * 840);
    const finalTy = ty ?? (105 + Math.random() * 205);
    rockets.push({
      x: finalTx + (Math.random() - 0.5) * 90,
      y: 520,
      tx: finalTx,
      ty: finalTy,
      t: 0,
      dur: 0.72 + Math.random() * 0.25,
      pal
    });
    window.sound.playFireworkLaunch();
  }

  function launchFireworkBurst(count = 3) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => launchFirework(210 + Math.random() * 860, 100 + Math.random() * 200), i * 280);
    }
  }

  // Update simulation
  function update(dt) {
    state.time += dt;
    state.skyFlash = Math.max(0, state.skyFlash - dt * 1.8);

    // gentle camera parallax
    const targetCam = (state.chapter === 0 || state.chapter === 3) ? 0 : Math.max(-28, Math.min(28, (640 - state.player.x) * 0.055));
    state.camX += (targetCam - state.camX) * Math.min(1, dt * 3.5);

    // rain
    for (const r of rain) {
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y > VH + 20) { r.y = -20; r.x = Math.random() * (VW + 180) - 90; }
    }
    // Window rain droplets in Café
    for (const wr of windowRain) {
      wr.y += wr.sp * dt;
      if (wr.y > 410) { wr.y = 185; wr.xOff = (Math.random() - 0.5) * 190; }
    }
    // Petals
    for (const p of petals) {
      p.x += p.vx * dt + Math.sin(state.time * 1.6 + p.rot) * 14 * dt;
      p.y += p.vy * dt;
      p.rot += dt * 1.4;
      if (p.y > VH + 20) { p.y = -15; p.x = Math.random() * (VW + 200); }
      if (p.x < -20) p.x = VW + 15;
    }
    // Dust motes
    for (const d of dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < 100) { d.y = 580; d.x = Math.random() * VW; }
    }

    // Steam wisps (Ch 1 train & Ch 2/6 tea)
    if (state.chapter === 1 && Math.random() < dt * 4.5) {
      steamWisps.push({ x: 140 + Math.random() * 26, y: 365, vx: 12 + Math.random() * 16, vy: -26 - Math.random() * 16, r: 8, alpha: 0.24 });
    } else if (state.chapter === 2 && Math.random() < dt * 2.4) {
      steamWisps.push({ x: [262, 434, 636][Math.floor(Math.random() * 3)], y: 478, vx: Math.sin(state.time) * 6, vy: -18 - Math.random() * 10, r: 5, alpha: 0.22 });
    } else if (state.chapter === 6 && Math.random() < dt * 1.8) {
      steamWisps.push({ x: 468, y: 474, vx: 5, vy: -18, r: 4.5, alpha: 0.2 });
    }
    for (let i = steamWisps.length - 1; i >= 0; i--) {
      const s = steamWisps[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.r += dt * 12;
      s.alpha -= dt * 0.14;
      if (s.alpha <= 0) steamWisps.splice(i, 1);
    }

    // Ripples & sparkle bursts
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 4.2) + dt * 18;
      rp.alpha -= dt * 0.95;
      if (rp.alpha <= 0) ripples.splice(i, 1);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 88 * dt;
      b.life -= dt;
      if (b.life <= 0) bursts.splice(i, 1);
    }

    // shortest arc ease for ch5 dials
    const easeDial = (cur, target) => {
      let diff = ((target - cur + 18) % 12) - 6;
      if (Math.abs(diff) < 0.01) return target;
      return (cur + diff * Math.min(1, dt * 9) + 12) % 12;
    };
    state.ch5.gardenVis = easeDial(state.ch5.gardenVis, state.ch5.garden);
    state.ch5.harbourVis = easeDial(state.ch5.harbourVis, state.ch5.harbour);
    state.ch5.bellSway = Math.max(0, state.ch5.bellSway - dt * 0.55);
    state.ch5.bellWave = Math.max(0, state.ch5.bellWave - dt * 0.7);

    // Typewriter dialogue
    if (state.dlg.active) {
      const line = state.dlg.lines[state.dlg.index] || "";
      if (state.dlg.shownChars < line.length) {
        state.dlg.charTimer += dt * 46;
        const next = Math.min(line.length, Math.floor(state.dlg.charTimer));
        if (next !== state.dlg.shownChars) {
          state.dlg.shownChars = next;
          dialogueText.textContent = line.slice(0, next);
        }
        dialogueNext.textContent = `${verb} to finish ›`;
      } else {
        const dLabel = state.dlg.index < state.dlg.lines.length - 1 ? `${verb.toLowerCase()} to continue ›` : `${verb.toLowerCase()} to close`;
        dialogueNext.textContent = dLabel;
      }
    }

    if (!state.started || state.chapter === 0) return;

    const kx = (state.keys["ArrowRight"] || state.keys["d"] || state.keys["D"] ? 1 : 0) -
               (state.keys["ArrowLeft"] || state.keys["a"] || state.keys["A"] ? 1 : 0);
    const ky = (state.keys["ArrowDown"] || state.keys["s"] || state.keys["S"] ? 1 : 0) -
               (state.keys["ArrowUp"] || state.keys["w"] || state.keys["W"] ? 1 : 0);

    // Chapter 3 peaceful boat gliding + wake ripples
    if (state.chapter === 3 && state.ch3.inBoat && !state.modalOpen) {
      const speed = 200;
      if (kx || ky) {
        state.ch3.boatVx += (kx * speed - state.ch3.boatVx) * Math.min(1, dt * 4.2);
        state.ch3.boatVy += (ky * speed * 0.62 - state.ch3.boatVy) * Math.min(1, dt * 4.2);
        if (kx !== 0) state.ch3.boatFacing = kx > 0 ? 1 : -1;
        state.player.tx = state.ch3.boatX;
        state.player.ty = state.ch3.boatY;
      } else {
        const dx = state.player.tx - state.ch3.boatX;
        const dy = state.player.ty - state.ch3.boatY;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          const sp = Math.min(185, dist * 1.85);
          state.ch3.boatVx += ((dx / dist) * sp - state.ch3.boatVx) * Math.min(1, dt * 4.2);
          state.ch3.boatVy += ((dy / dist) * sp - state.ch3.boatVy) * Math.min(1, dt * 4.2);
          if (Math.abs(dx) > 6) state.ch3.boatFacing = dx > 0 ? 1 : -1;
        } else {
          state.ch3.boatVx *= Math.pow(0.08, dt);
          state.ch3.boatVy *= Math.pow(0.08, dt);
        }
      }
      state.ch3.boatX = Math.max(130, Math.min(930, state.ch3.boatX + state.ch3.boatVx * dt));
      state.ch3.boatY = Math.max(415, Math.min(585, state.ch3.boatY + state.ch3.boatVy * dt));
      state.player.x = state.ch3.boatX;
      state.player.y = state.ch3.boatY;

      const bSpeed = Math.hypot(state.ch3.boatVx, state.ch3.boatVy);
      state.ch3.wakeTimer += dt * (0.6 + bSpeed * 0.02);
      if (bSpeed > 18 && state.ch3.wakeTimer > 0.34) {
        state.ch3.wakeTimer = 0;
        spawnRipple(state.ch3.boatX - state.ch3.boatFacing * 56, state.ch3.boatY + 26, "rgba(255,228,180,0.65)", 38, 1.5);
      }

      for (const l of state.ch3.lanterns) {
        if (!l.collected && Math.hypot(l.x - state.ch3.boatX, l.y - state.ch3.boatY) < 58) {
          l.collected = true;
          window.sound.playTone(7 + Math.floor(Math.random() * 8), 0.14, 1.8, "harp");
          spawnSparkles(l.x, l.y, "#ffd8a0", 20);
          spawnRipple(l.x, l.y + 12, "#ffd8a0", 65, 2);
          showToast(`Memory gathered: ${l.label}`, 1700);
          updateObjective();
        }
      }
    } else if (!state.modalOpen && !state.dlg.active) {
      if (kx !== 0) {
        state.player.tx = Math.max(95, Math.min(1190, state.player.x + kx * 26));
        state.player.pendingInteract = null;
      }
      const dx = state.player.tx - state.player.x;
      const speed = 268;
      if (Math.abs(dx) > 6) {
        const step = Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
        state.player.x = Math.max(95, Math.min(1190, state.player.x + step));
        state.player.facing = dx > 0 ? 1 : -1;
        state.player.walkPhase += dt * 11;
      } else {
        state.player.walkPhase *= Math.pow(0.001, dt);
        if (state.player.pendingInteract) {
          const pid = state.player.pendingInteract;
          state.player.pendingInteract = null;
          interact(pid);
        }
      }

      const targetFx = state.player.x - state.player.facing * 64;
      const fdx = targetFx - state.friend.x;
      if (Math.abs(fdx) > 8) {
        state.friend.x += Math.sign(fdx) * Math.min(Math.abs(fdx), 236 * dt);
        state.friend.facing = fdx > 0 ? 1 : -1;
        state.friend.walkPhase += dt * 10;
      } else {
        state.friend.walkPhase *= Math.pow(0.001, dt);
        state.friend.facing = state.player.facing;
      }
      state.friend.y = state.player.y;
    }

    // Chapter 3 Sunrise tween
    if (state.chapter === 3 && state.ch3.dawnActive && state.ch3.dawnProgress < 1) {
      state.ch3.dawnProgress = Math.min(1, state.ch3.dawnProgress + dt / 22);
      const minsTotal = Math.floor(120 + state.ch3.dawnProgress * 300);
      const hh = String(Math.floor(minsTotal / 60)).padStart(2, "0");
      const mm = String(minsTotal % 60).padStart(2, "0");
      state.clockText = `${hh}:${mm}`;
      hudClock.textContent = state.clockText;
      if (state.ch3.dawnProgress >= 1) {
        state.ch3.dawnDone = true;
        updateObjective();
      }
    }

    // Chapter 4 rose bloom & phone ring
    if (state.chapter === 4 && state.ch4.bloomed && state.ch4.bloomProgress < 1) {
      state.ch4.bloomProgress = Math.min(1, state.ch4.bloomProgress + dt * 0.72);
    }
    if (state.chapter === 4 && state.ch4.phoneRinging && Math.floor(state.time * 10) % 28 === 0) {
      if (!state._lastRing || state.time - state._lastRing > 2.2) {
        state._lastRing = state.time;
        window.sound.playPhoneRing();
      }
    }

    // Chapter 5 released lanterns
    if (state.chapter === 5) {
      for (const l of state.ch5.releasedLanterns) {
        l.x += (l.vx + Math.sin(state.time * 1.5) * 12) * dt;
        l.y += l.vy * dt;
        l.alpha = Math.max(0, l.alpha - dt * 0.08);
      }
    }

    // Chapter 6 countdown
    if (state.chapter === 6 && state.ch6.counting && !state.ch6.midnight) {
      state.ch6.countdownTimer += dt;
      if (state.ch6.countdownTimer >= 1.0) {
        state.ch6.countdownTimer -= 1.0;
        state.ch6.countdown--;
        const sec = 60 - state.ch6.countdown;
        if (state.ch6.countdown > 0) {
          state.clockText = `11:59:${String(sec).padStart(2, "0")}`;
          hudClock.textContent = state.clockText;
          window.sound.playCountdownBeat(state.ch6.countdown);
          state.ch6.skyLit = Math.min(1, (10 - state.ch6.countdown) / 10);
        } else {
          state.ch6.counting = false;
          state.ch6.midnight = true;
          state.ch6.skyLit = 1;
          state.clockText = "12:00";
          hudClock.textContent = "12:00";
          window.sound.playMidnightChord();
          launchFireworkBurst(6);
          finaleDock.classList.remove("hidden");
          updateObjective();
          setTimeout(() => startDialogue(window.STORY.Endings, "2027"), 1700);
        }
      }
    }

    if (state.chapter === 6 && state.ch6.midnight) {
      burstTimer += dt;
      if (burstTimer > 2.2) {
        burstTimer = 0;
        launchFirework(180 + Math.random() * 920, 95 + Math.random() * 215);
      }
      for (const wl of state.ch6.wishLanterns) {
        wl.y += wl.vy * dt;
        wl.x += Math.sin(state.time * 1.1 + wl.sway) * 14 * dt;
      }
      state.ch6.wishLanterns = state.ch6.wishLanterns.filter(w => w.y > -80);
    }

    // Rockets & multi-layer sparks
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;
      if (r.t >= r.dur) {
        window.sound.playFireworkBurst();
        state.skyFlash = 0.16;
        state.skyFlashCol = r.pal[0];
        // Outer willow ring
        const count = 42;
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
          const sp = 75 + Math.random() * 140;
          sparks.push({
            x: r.tx, y: r.ty,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            life: 1.3 + Math.random() * 0.85,
            maxLife: 2.0,
            color: r.pal[k % r.pal.length],
            size: 2.3 + Math.random() * 2.2
          });
        }
        // Inner delicate heart/ring core
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          sparks.push({
            x: r.tx, y: r.ty,
            vx: Math.cos(a) * 52,
            vy: Math.sin(a) * 52,
            life: 0.95,
            maxLife: 0.95,
            color: "#fff8ec",
            size: 2.1
          });
        }
        rockets.splice(i, 1);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt;
      s.vx *= Math.pow(0.28, dt);
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    // Hover & cursor feedback
    state.hoveredId = null;
    if (!state.modalOpen && !state.dlg.active) {
      for (const h of getHotspots()) {
        if (Math.hypot(state.pointer.x - h.x, state.pointer.y - h.y) <= h.r + 6) {
          state.hoveredId = h.id;
          break;
        }
      }
    }
    canvas.style.cursor = (state.hoveredId || state.dlg.active) ? "pointer" : "default";
  }

  function lerpHex(a, b, t) {
    const ah = parseInt(a.slice(1), 16), bh = parseInt(b.slice(1), 16);
    const ar = ah >> 16, ag = (ah >> 8) & 255, ab = ah & 255;
    const br = bh >> 16, bg = (bh >> 8) & 255, bb = bh & 255;
    return `rgb(${Math.round(ar + (br - ar) * t)},${Math.round(ag + (bg - ag) * t)},${Math.round(ab + (bb - ab) * t)})`;
  }

  // Scene Renderers
  function renderTitleScene() {
    drawSkyGradient("#091022", "#14203b", "#22314e");
    drawStars(0.95);
    drawGemini(-20, -10, 0.35);
    drawMoon(980, 155, 44);
    // subtle skyline tower shadow below text
    ctx.fillStyle = "#0e1526";
    ctx.fillRect(585, 515, 110, 220);
    ctx.beginPath();
    ctx.moveTo(575, 515);
    ctx.lineTo(640, 445);
    ctx.lineTo(705, 515);
    ctx.closePath();
    ctx.fill();
    drawSkyline(0.32, 120);

    for (let i = 0; i < 7; i++) {
      const lx = 120 + i * 180 + Math.sin(state.time * 0.7 + i) * 28;
      const ly = 560 - ((state.time * 18 + i * 90) % 460);
      glow(lx, ly, 38, "rgba(255, 198, 115, 0.45)", 0.55);
      ctx.fillStyle = "#ffcf82";
      roundRect(lx - 6, ly - 9, 12, 16, 4);
      ctx.fill();
    }
    drawRain(0.14);
  }

  function renderChapter1() {
    drawSkyGradient("#0a1225", "#15223d", "#24324f");
    drawStars(0.75);
    drawMoon(210, 130, 34);

    // Vintage arched roof + trusses
    ctx.fillStyle = "#11192a";
    ctx.fillRect(-360, 0, VW + 720, 108);
    ctx.strokeStyle = "rgba(244, 185, 115, 0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-360, 108);
    ctx.lineTo(VW + 360, 108);
    ctx.stroke();

    // Curved iron ribs
    ctx.strokeStyle = "rgba(58, 72, 98, 0.55)";
    ctx.lineWidth = 3;
    for (const px of [140, 440, 740, 1010]) {
      ctx.fillStyle = "#141d31";
      ctx.fillRect(px - 10, 108, 20, 452);
      ctx.beginPath();
      ctx.arc(px + 150, 180, 150, Math.PI, Math.PI * 1.48);
      ctx.stroke();
      // lamp cone
      glow(px + 45, 148, 42, "#ffd082", 0.55);
      drawLightCone(px + 45, 148, 220, 385, "#ffd082", 0.085);
    }

    // Hanging station clock
    ctx.strokeStyle = "#3a3f50";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(360, 108);
    ctx.lineTo(360, 175);
    ctx.stroke();
    drawClockFace(360, 215, 44, "11", "59", false);

    // train steam
    for (const s of steamWisps) {
      ctx.fillStyle = `rgba(220, 232, 248, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vintage parked indigo train
    ctx.fillStyle = "#17263f";
    roundRect(40, 370, 960, 150, 18);
    ctx.fill();
    ctx.strokeStyle = "#3caea3";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#2b4263";
    ctx.fillRect(40, 466, 960, 8);
    for (let i = 0; i < 6; i++) {
      const wx = 86 + i * 145;
      glow(wx + 48, 425, 62, "rgba(255, 205, 128, 0.35)", 0.48);
      ctx.fillStyle = "#f4be75";
      roundRect(wx, 396, 96, 56, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(18, 26, 42, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 48, 396);
      ctx.lineTo(wx + 48, 452);
      ctx.stroke();
    }
    // Headlamp glow
    glow(995, 446, 90, "#ffe8b8", 0.5);

    // departure board
    ctx.fillStyle = "#0e1526";
    roundRect(450, 202, 222, 126, 10);
    ctx.fill();
    ctx.strokeStyle = "#e6b46e";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffd8a0";
    ctx.font = '600 13px "Nunito", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText("DEPARTURES  •  PLAT", 470, 227);
    ctx.fillStyle = "#7ed4cb";
    ctx.font = '600 15px "Cormorant Garamond", serif';
    ctx.fillText("LYS   21:35   IV", 470, 256);
    if (state.ch1.board) {
      ctx.fillStyle = "rgba(126, 212, 203, 0.22)";
      roundRect(462, 265, 198, 24, 6);
      ctx.fill();
    }
    ctx.fillStyle = state.ch1.board ? "#fff8ec" : "#f4b973";
    ctx.fillText("LYS   23:50   VII", 470, 282);
    ctx.fillStyle = "rgba(255,244,228,0.58)";
    ctx.fillText("IRIS  23:59   V", 470, 308);

    // Platform floor + wet amber reflections
    const fg = ctx.createLinearGradient(0, 520, 0, VH);
    fg.addColorStop(0, "#1d2638");
    fg.addColorStop(1, "#0f1522");
    ctx.fillStyle = fg;
    ctx.fillRect(-360, 520, VW + 720, 260);
    ctx.fillStyle = "#d9a45b";
    ctx.fillRect(-360, 522, VW + 720, 4);

    // Puddle reflections under train windows
    for (let i = 0; i < 6; i++) {
      const wx = 134 + i * 145;
      ctx.fillStyle = "rgba(244, 190, 117, 0.11)";
      ctx.beginPath();
      ctx.ellipse(wx, 548, 34 + Math.sin(state.time * 2 + i) * 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bench with ticket
    ctx.fillStyle = "#5c3d2e";
    roundRect(240, 494, 120, 14, 4);
    ctx.fill();
    ctx.fillRect(252, 508, 10, 42);
    ctx.fillRect(338, 508, 10, 42);
    if (!state.ch1.ticket) {
      glow(300, 488, 24, "rgba(255, 220, 160, 0.65)", 0.6);
      ctx.fillStyle = "#f9f1e4";
      ctx.save();
      ctx.translate(300, 488);
      ctx.rotate(-0.12);
      ctx.fillRect(-11, -5, 22, 10);
      ctx.restore();
    }

    // Brass punch counter
    ctx.fillStyle = "#483329";
    roundRect(780, 468, 100, 82, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(244,185,115,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f4b973";
    roundRect(816, 452, 28, 18, 4);
    ctx.fill();

    // Glowing archway gate
    ctx.save();
    ctx.fillStyle = state.ch1.unlocked ? "#f7c784" : "#131c30";
    ctx.strokeStyle = "#e6b46e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(1090, 420, 62, Math.PI, 0);
    ctx.lineTo(1152, 550);
    ctx.lineTo(1028, 550);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (state.ch1.unlocked) glow(1090, 465, 180, "rgba(255, 210, 130, 0.58)", 0.72);
    ctx.restore();

    drawLanternString(140, 140, 440, 140, 32, 5);
    drawLanternString(740, 140, 1010, 140, 28, 4);

    drawCharacter(state.friend.x, state.friend.y, state.friend.facing, state.friend.walkPhase, { isHer: false, rimColor: "rgba(255,214,155,0.35)" });
    drawCharacter(state.player.x, state.player.y, state.player.facing, state.player.walkPhase, { isHer: true, rimColor: "rgba(255,214,155,0.42)" });
    drawRain(0.2);
  }

  function renderChapter2() {
    drawSkyGradient("#211a26", "#2c222e", "#1d1620");

    // Rainy arched windows with sliding droplets
    const winXs = [180, 560, 880];
    winXs.forEach((wx, wi) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(wx, 280, 110, Math.PI, 0);
      ctx.lineTo(wx + 110, 415);
      ctx.lineTo(wx - 110, 415);
      ctx.closePath();
      ctx.fillStyle = "#121f38";
      ctx.fill();
      ctx.clip();
      glow(wx - 35, 340, 95, "rgba(244, 185, 115, 0.3)", 0.72);
      glow(wx + 55, 310, 74, "rgba(126, 212, 203, 0.22)", 0.6);
      drawRain(0.24);
      // Sliding glass streaks
      ctx.strokeStyle = "rgba(220, 240, 255, 0.35)";
      ctx.lineWidth = 1.6;
      for (const wr of windowRain) {
        if (wr.winIdx !== wi) continue;
        ctx.beginPath();
        ctx.moveTo(wx + wr.xOff, wr.y);
        ctx.lineTo(wx + wr.xOff, wr.y + 12);
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = "#5c4034";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(wx, 280, 110, Math.PI, 0);
      ctx.lineTo(wx + 110, 415);
      ctx.lineTo(wx - 110, 415);
      ctx.closePath();
      ctx.stroke();
    });

    // Wall art sketches
    for (const [fx, fy] of [[365, 250], [715, 250]]) {
      ctx.fillStyle = "#3a2926";
      roundRect(fx - 30, fy - 38, 60, 76, 6);
      ctx.fill();
      ctx.fillStyle = "#efe3cf";
      ctx.fillRect(fx - 22, fy - 30, 44, 60);
      ctx.strokeStyle = "#4d7874";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy - 4, 12, 0, Math.PI * 2);
      ctx.moveTo(fx, fy + 8);
      ctx.lineTo(fx, fy + 22);
      ctx.stroke();
    }

    // Wainscoting & warm wooden floor planks
    ctx.fillStyle = "#33221d";
    ctx.fillRect(-360, 415, VW + 720, 115);
    ctx.fillStyle = "#241714";
    ctx.fillRect(-360, 530, VW + 720, 260);
    ctx.strokeStyle = "rgba(244,185,115,0.1)";
    ctx.lineWidth = 1.5;
    for (let x = -280; x < VW + 360; x += 88) {
      ctx.beginPath();
      ctx.moveTo(x, 530);
      ctx.lineTo(x + (x - 640) * 0.25, VH);
      ctx.stroke();
    }

    // corner plants
    const drawPlant = (px, py) => {
      ctx.fillStyle = "#8e513e";
      roundRect(px - 18, py - 24, 36, 30, 6);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        const sway = Math.sin(state.time * 1.6 + i) * 0.08;
        ctx.save();
        ctx.translate(px, py - 24);
        ctx.rotate(i * 0.35 + sway);
        ctx.fillStyle = i % 2 === 0 ? "#2d6f62" : "#3a8878";
        ctx.beginPath();
        ctx.ellipse(0, -24, 9, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };
    drawPlant(75, 536);
    drawPlant(1195, 536);

    // Fairy lights
    drawLanternString(40, 88, 640, 110, 54, 8, "#ffd48d");
    drawLanternString(640, 110, 1240, 82, 48, 8, "#ffd48d");

    // Sign above counter
    ctx.fillStyle = "#162426";
    roundRect(885, 128, 250, 54, 12);
    ctx.fill();
    ctx.strokeStyle = "#7ed4cb";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff4e4";
    ctx.font = '600 22px "Cormorant Garamond", serif';
    ctx.textAlign = "center";
    ctx.fillText("CHEZ NOUS", 1010, 162);

    // tables & mugs
    for (const [ti, tx] of [260, 430, 635, 790].entries()) {
      ctx.fillStyle = "#5b3b2e";
      roundRect(tx - 48, 490, 96, 12, 5);
      ctx.fill();
      ctx.fillRect(tx - 4, 502, 8, 52);
      ctx.fillRect(tx - 24, 548, 48, 6);
      if (ti < 3) {
        ctx.fillStyle = "#efe3cf";
        roundRect(tx + 14, 478, 12, 12, 2);
        ctx.fill();
      }
    }

    // Steam wisps above cups
    for (const s of steamWisps) {
      ctx.fillStyle = `rgba(255, 240, 220, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scraps on tables
    const noteCoords = [[255, 465], [430, 485], [635, 465], [790, 492]];
    noteCoords.forEach(([nx, ny], idx) => {
      if (!state.ch2.notesFound[idx]) glow(nx, ny, 30, "rgba(255, 224, 165, 0.58)", 0.58);
      ctx.fillStyle = state.ch2.notesFound[idx] ? "rgba(126,212,203,0.48)" : "#f9f1e4";
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(idx % 2 === 0 ? -0.14 : 0.12);
      ctx.fillRect(-13, -9, 26, 18);
      ctx.restore();
    });

    // Gaming backpack
    ctx.fillStyle = "#1c2233";
    roundRect(122, 492, 46, 56, 12);
    ctx.fill();
    ctx.strokeStyle = "#b888e6";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Vintage radio
    ctx.fillStyle = "#4d3126";
    roundRect(475, 412, 90, 12, 4);
    ctx.fill();
    ctx.fillStyle = "#2b5e5b";
    roundRect(492, 376, 56, 38, 8);
    ctx.fill();
    ctx.fillStyle = "#ffd8a0";
    ctx.beginPath();
    ctx.arc(510, 395, 8, 0, Math.PI * 2);
    ctx.fill();

    // Counter + progress badge + Teal Album
    ctx.fillStyle = "#4b2e24";
    roundRect(910, 460, 235, 92, 10);
    ctx.fill();
    ctx.strokeStyle = "#e6b46e";
    ctx.lineWidth = 2;
    ctx.stroke();

    const foundCount = state.ch2.notesFound.filter(Boolean).length;
    ctx.fillStyle = state.ch2.ordered ? "#7ed4cb" : "#ffd8a0";
    ctx.font = '600 13px "Nunito", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(state.ch2.ordered ? "Album open" : `Scraps: ${foundCount}/4`, 965, 505);

    if (state.ch2.ordered) glow(1095, 445, 56, "rgba(126, 212, 203, 0.72)", 0.7);
    ctx.fillStyle = state.ch2.ordered ? "#3caea3" : "#22454a";
    roundRect(1068, 434, 54, 24, 5);
    ctx.fill();
    ctx.strokeStyle = "#ffd8a0";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawCharacter(state.friend.x, state.friend.y, state.friend.facing, state.friend.walkPhase, { isHer: false, rimColor: "rgba(255,204,132,0.34)" });
    drawCharacter(state.player.x, state.player.y, state.player.facing, state.player.walkPhase, { isHer: true, rimColor: "rgba(255,204,132,0.4)" });
  }

  function renderChapter3() {
    const p = state.ch3.dawnProgress;
    const top = p < 0.5
      ? lerpHex("#081126", "#2a2852", p * 2)
      : lerpHex("#2a2852", "#4e7ea8", (p - 0.5) * 2);
    const mid = p < 0.5
      ? lerpHex("#132342", "#6e4e7a", p * 2)
      : lerpHex("#6e4e7a", "#f0a587", (p - 0.5) * 2);
    const bot = p < 0.5
      ? lerpHex("#1e3656", "#a86d7f", p * 2)
      : lerpHex("#a86d7f", "#f9cf9b", (p - 0.5) * 2);
    drawSkyGradient(top, mid, bot);

    drawStars(Math.max(0, 1 - p * 1.4));

    // sunrise clouds
    if (p > 0.15) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.65, p * 0.8);
      ctx.fillStyle = lerpHex("#534a78", "#ffd4c2", Math.max(0, (p - 0.25) / 0.75));
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 340 + state.time * 10) % (VW + 260)) - 130;
        const cy = 120 + (i % 2) * 58;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 90, 22, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 42, cy - 12, 54, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawMoon(310, 145 + p * 140, 36, lerpHex("#fff1cf", "#ffe9d2", p));
    if (p > 0.35) {
      const sp = (p - 0.35) / 0.65;
      const sy = 430 - sp * 170;
      glow(760, sy, 240, "rgba(255, 200, 128, 0.58)", sp * 0.88);
      ctx.fillStyle = "#ffe2a6";
      ctx.beginPath();
      ctx.arc(760, sy, 50, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant serene hills
    ctx.fillStyle = lerpHex("#0e192f", "#2f334f", p);
    ctx.beginPath();
    ctx.moveTo(-360, 395);
    ctx.quadraticCurveTo(220, 310, 520, 385);
    ctx.quadraticCurveTo(860, 315, VW + 360, 395);
    ctx.lineTo(VW + 360, 440);
    ctx.lineTo(-360, 440);
    ctx.closePath();
    ctx.fill();

    // Lake water
    const wg = ctx.createLinearGradient(0, 395, 0, VH);
    wg.addColorStop(0, lerpHex("#162c4a", "#d99d8c", p * 0.85));
    wg.addColorStop(0.5, lerpHex("#0e1f38", "#4e6d8f", p * 0.75));
    wg.addColorStop(1, lerpHex("#081224", "#1b334f", p * 0.6));
    ctx.fillStyle = wg;
    ctx.fillRect(-360, 395, VW + 720, 380);

    // Moon / Sun shimmer column on water
    const shimmerX = p > 0.45 ? 760 : 310;
    for (let i = 0; i < 14; i++) {
      const sy = 415 + i * 16;
      const sw = 24 + i * 7 + Math.sin(state.time * 2.5 + i) * 14;
      ctx.fillStyle = `rgba(255, 224, 175, ${0.22 - i * 0.012})`;
      ctx.fillRect(shimmerX - sw / 2, sy, sw, 4);
    }

    // weeping willow
    ctx.save();
    ctx.fillStyle = "#101b2e";
    ctx.beginPath();
    ctx.moveTo(-360, 395);
    ctx.quadraticCurveTo(25, 385, 128, 412);
    ctx.quadraticCurveTo(60, 446, -360, 456);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#17253a";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(46, 405);
    ctx.quadraticCurveTo(58, 305, 108, 255);
    ctx.stroke();
    ctx.strokeStyle = lerpHex("#1d3b46", "#3d6a63", p);
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 12; i++) {
      const sway = Math.sin(state.time * 1.1 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(48 + i * 9, 252 + (i % 3) * 12);
      ctx.quadraticCurveTo(45 + i * 10 + sway, 320, 42 + i * 11 + sway * 1.3, 386 + (i % 2) * 16);
      ctx.stroke();
    }
    ctx.restore();

    // Floating memory lanterns on the lake
    for (const l of state.ch3.lanterns) {
      if (l.collected) continue;
      const bob = Math.sin(state.time * 2.2 + l.x * 0.03) * 4;
      glow(l.x, l.y + bob, 48, "rgba(255, 208, 128, 0.55)", 0.65);
      ctx.fillStyle = "#ffd8a0";
      roundRect(l.x - 8, l.y - 12 + bob, 16, 18, 5);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 208, 128, 0.3)";
      ctx.beginPath();
      ctx.ellipse(l.x, l.y + 18 + bob, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden pier + bench + 5-star lantern constellation indicator
    ctx.fillStyle = "#3d2821";
    ctx.fillRect(960, 412, 360, 26);
    for (const px of [990, 1090, 1190]) {
      ctx.fillStyle = "#2b1c17";
      ctx.fillRect(px, 438, 14, 150);
    }
    ctx.fillStyle = "#1c2233";
    ctx.fillRect(1170, 280, 7, 134);
    glow(1173, 280, 76, "rgba(255, 205, 130, 0.6)", 0.68);
    ctx.fillStyle = "#ffd8a0";
    ctx.beginPath();
    ctx.arc(1173, 280, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5c3d2e";
    roundRect(1025, 386, 115, 12, 4);
    ctx.fill();
    ctx.fillRect(1038, 398, 8, 22);
    ctx.fillRect(1120, 398, 8, 22);

    // boat & oar
    const bx = state.ch3.boatX;
    const by = state.ch3.boatY;
    const bBob = Math.sin(state.time * 2.1) * 3.5;
    if (state.ch3.inBoat) {
      drawCharacter(bx - 22 * state.ch3.boatFacing, by + 18 + bBob, state.ch3.boatFacing, 0, { isHer: false, scale: 0.78, seated: true });
      drawCharacter(bx + 18 * state.ch3.boatFacing, by + 18 + bBob, state.ch3.boatFacing, 0, { isHer: true, scale: 0.78, seated: true });
    } else {
      drawCharacter(state.player.x, state.player.y, -1, 0, { isHer: true, scale: 0.85, seated: true });
      drawCharacter(state.friend.x, state.friend.y, -1, 0, { isHer: false, scale: 0.85, seated: true });
    }

    ctx.save();
    ctx.translate(bx, by + bBob);
    const bMoving = Math.hypot(state.ch3.boatVx, state.ch3.boatVy) > 15;
    if (bMoving && state.ch3.inBoat) {
      ctx.save();
      ctx.rotate(Math.sin(state.time * 6) * 0.45);
      ctx.strokeStyle = "#8a624b";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.lineTo(-14, 34);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#5d3b2b";
    ctx.strokeStyle = "#2b1c17";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-64, 4);
    ctx.quadraticCurveTo(-48, 32, 0, 32);
    ctx.quadraticCurveTo(48, 32, 64, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    glow(56 * state.ch3.boatFacing, -6, 38, "rgba(255, 214, 145, 0.7)", 0.72);
    ctx.fillStyle = "#ffd8a0";
    ctx.beginPath();
    ctx.arc(56 * state.ch3.boatFacing, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p > 0.55) {
      ctx.strokeStyle = "rgba(42, 32, 48, 0.65)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const birdX = ((state.time * 42 + i * 240) % (VW + 120)) - 60;
        const birdY = 170 + Math.sin(state.time * 3 + i) * 18 + i * 15;
        ctx.beginPath();
        ctx.moveTo(birdX - 8, birdY);
        ctx.quadraticCurveTo(birdX - 4, birdY - 6, birdX, birdY);
        ctx.quadraticCurveTo(birdX + 4, birdY - 6, birdX + 8, birdY);
        ctx.stroke();
      }
    }
  }

  function renderChapter4() {
    drawSkyGradient("#111b2f", "#1a2a3e", "#182436");
    drawStars(0.65);

    // Conservatory glass arches + iron mullions
    ctx.save();
    ctx.strokeStyle = "rgba(126, 212, 203, 0.25)";
    ctx.lineWidth = 4;
    for (let x = 220; x <= 920; x += 140) {
      ctx.beginPath();
      ctx.arc(x, 260, 140, Math.PI, 0);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x, 530);
      ctx.stroke();
      ctx.lineWidth = 4;
    }
    ctx.restore();

    // Swaying hanging ivy vines
    ctx.strokeStyle = "rgba(60, 150, 125, 0.55)";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 8; i++) {
      const vx = 250 + i * 105;
      const len = 75 + (i % 3) * 38;
      const sw = Math.sin(state.time * 1.4 + i) * 8;
      ctx.beginPath();
      ctx.moveTo(vx, 120);
      ctx.quadraticCurveTo(vx + sw, 120 + len * 0.5, vx + sw * 1.4, 120 + len);
      ctx.stroke();
      ctx.fillStyle = "rgba(86, 178, 150, 0.65)";
      for (let l = 1; l <= 3; l++) {
        ctx.beginPath();
        ctx.arc(vx + sw * (l * 0.4), 120 + len * (l * 0.28), 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cherry blossom tree (Lantern Lane)
    ctx.fillStyle = "#3a272a";
    ctx.fillRect(118, 355, 22, 195);
    glow(130, 320, 120, "rgba(234, 180, 198, 0.38)", 0.68);
    ctx.fillStyle = "#e3a6be";
    [[125, 325, 56], [86, 346, 38], [166, 344, 41], [128, 294, 36]].forEach(([bx, by, br]) => {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#1c2432";
    ctx.fillRect(-360, 530, VW + 720, 260);
    ctx.strokeStyle = "rgba(126, 212, 203, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-360, 530);
    ctx.lineTo(VW + 360, 530);
    ctx.stroke();

    // Terracotta flower pots along floor
    for (const [fx, col] of [[315, "#c99bff"], [430, "#eab4c6"], [685, "#c99bff"], [785, "#7ed4cb"]]) {
      ctx.fillStyle = "#8a4f3d";
      roundRect(fx - 14, 506, 28, 24, 5);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, 498, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // stained-glass prisms
    const colors = ["#3caea3", "#f4b973", "#b888e6"];
    const glyphs = ["Drop", "Sun", "Leaf"];
    const px = [420, 560, 700];
    const py = [270, 235, 270];
    px.forEach((x, i) => {
      const col = colors[state.ch4.panes[i]];
      ctx.save();
      const bg = ctx.createLinearGradient(x, py[i], 560, 470);
      bg.addColorStop(0, col);
      bg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = state.ch4.panes[i] === i ? 0.34 : 0.13;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x - 24, py[i] + 24);
      ctx.lineTo(x + 24, py[i] + 24);
      ctx.lineTo(598, 495);
      ctx.lineTo(522, 495);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      glow(x, py[i], 60, col, state.ch4.panes[i] === i ? 0.68 : 0.3);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, py[i], 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff4e4";
      ctx.lineWidth = state.ch4.panes[i] === i ? 3.5 : 2;
      ctx.stroke();
      ctx.fillStyle = "#101727";
      ctx.font = '700 13px "Nunito", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(glyphs[state.ch4.panes[i]], x, py[i] + 5);

      // target color hint dot
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.arc(x, py[i] + 42, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // purple rose
    ctx.fillStyle = "#2b374d";
    roundRect(530, 496, 60, 56, 8);
    ctx.fill();
    if (!state.ch4.hasRose) {
      const bloom = state.ch4.bloomProgress;
      const ry = 456 - bloom * 14;
      ctx.strokeStyle = "#3caea3";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(560, 496);
      ctx.lineTo(560, ry + 6);
      ctx.stroke();

      // Leaves
      ctx.fillStyle = "#2f8a78";
      ctx.beginPath();
      ctx.ellipse(548, 480, 10, 4.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(572, 476, 10, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();

      glow(560, ry, 28 + bloom * 56, "rgba(184,136,230,0.75)", 0.35 + bloom * 0.52);
      if (state.ch4.bloomed) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + state.time * 0.25;
          ctx.fillStyle = i % 2 === 0 ? "#c99bff" : "#a870e6";
          ctx.beginPath();
          ctx.arc(560 + Math.cos(a) * (10 * bloom), ry + Math.sin(a) * (8 * bloom), 10 * bloom + 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#7a3fb5";
        ctx.beginPath();
        ctx.arc(560, ry, 7 * bloom + 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "#5e4a78";
        ctx.beginPath();
        ctx.arc(560, ry, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Side table with Rotary Phone
    ctx.fillStyle = "#4b322b";
    roundRect(830, 488, 82, 64, 6);
    ctx.fill();
    const ringShake = state.ch4.phoneRinging ? Math.sin(state.time * 42) * 3 : 0;
    if (state.ch4.phoneRinging) glow(870, 470, 62, "rgba(255, 216, 160, 0.72)", 0.72);
    ctx.fillStyle = "#c76c7d";
    roundRect(850 + ringShake, 464, 42, 24, 6);
    ctx.fill();
    ctx.fillStyle = "#2b1c20";
    roundRect(844 + ringShake, 456, 54, 9, 4);
    ctx.fill();

    // Vinyl shelf
    ctx.fillStyle = "#36262f";
    roundRect(965, 428, 102, 122, 8);
    ctx.fill();
    ["#b888e6", "#ffd8a0", "#7ed4cb"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(977 + i * 28, 444, 22, 34);
    });

    // Exit arch
    ctx.fillStyle = state.ch4.phoneAnswered ? "#f4be75" : "#151f33";
    ctx.strokeStyle = "#7ed4cb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1148, 432, 46, Math.PI, 0);
    ctx.lineTo(1194, 548);
    ctx.lineTo(1102, 548);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (const p of petals) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawCharacter(state.friend.x, state.friend.y, state.friend.facing, state.friend.walkPhase, { isHer: false, rimColor: "rgba(184,136,230,0.28)" });
    drawCharacter(state.player.x, state.player.y, state.player.facing, state.player.walkPhase, { isHer: true, hasRose: state.ch4.hasRose, rimColor: "rgba(184,136,230,0.36)" });
  }

  function renderChapter5() {
    drawSkyGradient("#141928", "#222130", "#1a1722");

    // Tall arched midnight clocktower window behind center
    ctx.save();
    ctx.beginPath();
    ctx.arc(500, 235, 165, Math.PI, 0);
    ctx.lineTo(665, 530);
    ctx.lineTo(335, 530);
    ctx.closePath();
    ctx.fillStyle = "#0e172c";
    ctx.fill();
    ctx.clip();
    drawStars(0.5);
    drawMoon(500, 145, 28);
    ctx.restore();

    // Swinging ornate brass pendulum
    ctx.save();
    const pAng = Math.sin(state.time * 1.65) * 0.24;
    ctx.translate(500, 120);
    ctx.rotate(pAng);
    ctx.strokeStyle = "rgba(244, 185, 115, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 320);
    ctx.stroke();
    glow(0, 320, 40, "#ffd8a0", 0.38);
    ctx.fillStyle = "#d9a45b";
    ctx.beginPath();
    ctx.arc(0, 320, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Background rotating gears
    const drawGear = (x, y, r, teeth, speed, color) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(state.time * speed);
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        ctx.fillStyle = color;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(r - 4, -6, 16, 12);
        ctx.restore();
      }
      ctx.restore();
    };
    drawGear(500, 260, 155, 16, 0.08, "rgba(244, 185, 115, 0.14)");
    drawGear(230, 190, 90, 12, -0.14, "rgba(126, 212, 203, 0.12)");
    drawGear(860, 210, 115, 14, -0.11, "rgba(244, 185, 115, 0.11)");

    ctx.fillStyle = "#261c1c";
    ctx.fillRect(-360, 530, VW + 720, 260);

    // Smoothly eased brass dials
    const drawDial = (x, y, valVis, target, title, sub, col) => {
      const ok = Math.abs(((target - valVis + 18) % 12) - 6) < 0.15;
      glow(x, y, 92, ok ? col : "rgba(255,214,155,0.22)", ok ? 0.68 : 0.35);
      ctx.save();
      ctx.fillStyle = "#101626";
      ctx.strokeStyle = ok ? col : "#d8a866";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = i === target ? col : "rgba(255,244,228,0.45)";
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 46, y + Math.sin(a) * 46, i === target ? 5.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const ha = (valVis / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = ok ? col : "#fff4e4";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ha) * 38, y + Math.sin(ha) * 38);
      ctx.stroke();
      ctx.fillStyle = "#ffd8a0";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff4e4";
      ctx.font = '600 14px "Cormorant Garamond", serif';
      ctx.textAlign = "center";
      ctx.fillText(title, x, y + 84);
      ctx.fillStyle = col;
      ctx.font = '600 12px "Nunito", sans-serif';
      ctx.fillText(sub, x, y + 102);
      ctx.restore();
    };
    drawDial(355, 310, state.ch5.gardenVis, 8, "Garden Dial", "Target: IVY (8)", "#7ed4cb");
    drawDial(645, 310, state.ch5.harbourVis, 3, "Harbour Dial", "Target: TIDE (3)", "#ffd8a0");

    // Swaying Brass Chime Bell
    const ready = state.ch5.garden === 8 && state.ch5.harbour === 3;
    if (ready) glow(500, 432, 60, "rgba(255, 216, 160, 0.72)", 0.68);
    ctx.save();
    ctx.translate(500, 412);
    ctx.rotate(Math.sin(state.time * 18) * state.ch5.bellSway * 0.28);
    ctx.fillStyle = ready ? "#ffd8a0" : "#9c7b52";
    ctx.beginPath();
    ctx.arc(0, 20, 24, Math.PI, 0);
    ctx.lineTo(26, 44);
    ctx.lineTo(-26, 44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Keep & Leave wooden boxes
    ctx.fillStyle = "#2c5d59";
    roundRect(825, 488, 66, 48, 8);
    ctx.fill();
    ctx.fillStyle = "#62437d";
    roundRect(905, 488, 66, 48, 8);
    ctx.fill();
    ctx.fillStyle = "#fff4e4";
    ctx.font = '600 12px "Nunito", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("Keep", 858, 516);
    ctx.fillText("Leave", 938, 516);

    for (const l of state.ch5.releasedLanterns) {
      ctx.save();
      ctx.globalAlpha = l.alpha;
      glow(l.x, l.y, 40, "rgba(201, 155, 255, 0.58)", 0.72);
      ctx.fillStyle = "#e6d2ff";
      roundRect(l.x - 10, l.y - 12, 20, 24, 6);
      ctx.fill();
      ctx.font = '500 12px "Nunito", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(l.label, l.x, l.y + 28);
      ctx.restore();
    }

    ctx.fillStyle = state.ch5.reflected ? "#7ed4cb" : "#182032";
    ctx.strokeStyle = "#ffd8a0";
    ctx.lineWidth = 3;
    roundRect(1080, 380, 90, 158, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 226, 175, 0.45)";
    for (const d of dust) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCharacter(state.friend.x, state.friend.y, state.friend.facing, state.friend.walkPhase, { isHer: false, rimColor: "rgba(255,214,155,0.32)" });
    drawCharacter(state.player.x, state.player.y, state.player.facing, state.player.walkPhase, { isHer: true, hasRose: state.ch4.hasRose, rimColor: "rgba(255,214,155,0.38)" });
  }

  function renderChapter6() {
    const mid = state.ch6.midnight;
    drawSkyGradient(mid ? "#0a1228" : "#0b1327", mid ? "#172748" : "#152340", mid ? "#2b3b5d" : "#22314e");
    drawStars(1);
    drawGemini(-15, -18, mid ? 0.55 : 0.35);
    drawMoon(1030, 130, 42);

    // firework sky glow
    if (state.skyFlash > 0.005) {
      ctx.save();
      ctx.globalAlpha = state.skyFlash;
      ctx.fillStyle = state.skyFlashCol;
      ctx.fillRect(-200, -200, VW + 400, VH + 200);
      ctx.restore();
    }

    drawSkyline(state.ch6.skyLit, 45);

    if (mid) {
      ctx.save();
      glow(690, 185, 260, "rgba(255, 214, 145, 0.38)", 0.72);
      ctx.font = '600 96px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe2a6";
      ctx.shadowColor = "rgba(244, 185, 115, 0.78)";
      ctx.shadowBlur = 32;
      ctx.fillText("2027", 690, 212);
      ctx.restore();
    }

    // Rooftop clock pillar
    ctx.fillStyle = "#121a2d";
    ctx.fillRect(654, 295, 72, 235);
    const secStr = state.ch6.counting ? String(60 - state.ch6.countdown).padStart(2, "0") : (mid ? "00" : "59");
    drawClockFace(690, 300, 56, mid ? "12" : "11", mid ? "00" : (state.ch6.counting ? secStr : "59"), mid);

    // Custom Wish Lanterns
    for (const wl of state.ch6.wishLanterns) {
      glow(wl.x, wl.y, 48, "rgba(255, 212, 140, 0.58)", 0.72);
      ctx.fillStyle = "#ffd99a";
      roundRect(wl.x - 13, wl.y - 17, 26, 30, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 244, 228, 0.94)";
      ctx.font = '600 13px "Cormorant Garamond", serif';
      ctx.textAlign = "center";
      ctx.fillText(wl.text, wl.x, wl.y + 30);
    }

    // Fireworks rockets & sparks
    for (const r of rockets) {
      const p = r.t / r.dur;
      const e = 1 - Math.pow(1 - p, 2);
      const rx = r.x + (r.tx - r.x) * e;
      const ry = r.y + (r.ty - r.y) * e;
      glow(rx, ry, 28, "#ffe3b0", 0.75);
      ctx.fillStyle = "#fff4e4";
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Rooftop railing & deck
    ctx.strokeStyle = "rgba(255, 218, 165, 0.38)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-360, 492);
    ctx.lineTo(VW + 360, 492);
    ctx.stroke();
    for (let x = -300; x < VW + 340; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 492);
      ctx.lineTo(x, 535);
      ctx.stroke();
    }
    ctx.fillStyle = "#192030";
    ctx.fillRect(-360, 532, VW + 720, 260);

    // Overhead festoon fairy lights
    drawLanternString(40, 110, 690, 175, 42, 7, "#ffd8a0");
    drawLanternString(690, 175, 1240, 108, 42, 7, "#7ed4cb");

    // Cushion chairs flanking bistro table
    ctx.fillStyle = "#3a2931";
    roundRect(410, 502, 34, 42, 6);
    ctx.fill();
    roundRect(558, 502, 34, 42, 6);
    ctx.fill();

    // Bistro table with steaming teapot & Teal-Sealed Letter
    ctx.fillStyle = "#54372d";
    roundRect(450, 496, 104, 12, 5);
    ctx.fill();
    ctx.fillRect(496, 508, 10, 48);

    // Ceramic teapot
    ctx.fillStyle = "#efe3cf";
    ctx.beginPath();
    ctx.arc(468, 488, 9, 0, Math.PI * 2);
    ctx.fill();
    for (const s of steamWisps) {
      ctx.fillStyle = `rgba(255, 240, 220, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!state.ch6.readLetter) glow(508, 485, 38, "rgba(126, 212, 203, 0.72)", 0.68);
    ctx.fillStyle = "#f9f1e4";
    roundRect(490, 479, 36, 18, 3);
    ctx.fill();
    ctx.fillStyle = "#2f968e";
    ctx.beginPath();
    ctx.arc(508, 488, 5, 0, Math.PI * 2);
    ctx.fill();

    // Photo Keepsake Arch on right
    ctx.strokeStyle = "#eab4c6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(960, 445, 58, Math.PI, 0);
    ctx.lineTo(1018, 532);
    ctx.moveTo(902, 445);
    ctx.lineTo(902, 532);
    ctx.stroke();
    glow(960, 415, 76, "rgba(229, 154, 178, 0.28)", 0.62);

    const rim = mid ? "rgba(255, 218, 155, 0.45)" : "rgba(126, 212, 203, 0.34)";
    drawCharacter(state.friend.x, state.friend.y, state.friend.facing, state.friend.walkPhase, { isHer: false, rimColor: rim });
    drawCharacter(state.player.x, state.player.y, state.player.facing, state.player.walkPhase, { isHer: true, hasRose: state.ch4.hasRose, rimColor: rim });
  }

  function render() {
    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = "#090e1b";
    ctx.fillRect(0, 0, view.cssW, view.cssH);

    ctx.translate(view.ox + state.camX * view.scale, view.oy);
    ctx.scale(view.scale, view.scale);

    if (state.chapter === 0) renderTitleScene();
    else if (state.chapter === 1) renderChapter1();
    else if (state.chapter === 2) renderChapter2();
    else if (state.chapter === 3) renderChapter3();
    else if (state.chapter === 4) renderChapter4();
    else if (state.chapter === 5) renderChapter5();
    else if (state.chapter === 6) renderChapter6();

    // fireflies
    if ([3, 4, 6].includes(state.chapter)) {
      for (const f of fireflies) {
        const alpha = 0.24 + 0.46 * Math.sin(state.time * f.s + f.p);
        glow(f.x + Math.sin(state.time * 0.6 + f.p) * 18, f.y + Math.cos(state.time * 0.5 + f.p) * 12, 12, "#ffe2a6", alpha);
      }
    }

    // Dynamic ripples & sparkle pops
    for (const rp of ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = rp.thick;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * (state.chapter === 3 ? 0.35 : 0.72), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const b of bursts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Interactive hotspot markers
    if (state.started && state.chapter > 0 && !state.modalOpen && !state.dlg.active) {
      for (const h of getHotspots()) {
        if (!h.hideMarker) {
          drawHotspotMarker(h.x, h.y, h.label, h.done, h.color || "#ffd8a0", state.hoveredId === h.id);
        }
      }
    }

    if (grainPattern) {
      ctx.fillStyle = grainPattern;
      ctx.fillRect(-420, -240, VW + 840, VH + 480);
    }

    ctx.restore();
  }

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Input listeners
  canvas.addEventListener("pointermove", (e) => {
    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.started || state.modalOpen) return;
    window.sound.init();
    if (state.dlg.active) { advanceDialogue(); return; }
    const pt = clientToWorld(e.clientX, e.clientY);
    state.pointer.x = pt.x;
    state.pointer.y = pt.y;

    for (const h of getHotspots()) {
      if (Math.hypot(pt.x - h.x, pt.y - h.y) <= h.r + 12) {
        if (state.chapter === 3 && state.ch3.inBoat) {
          interact(h.id);
        } else if (Math.abs(state.player.x - h.x) < 120 || state.chapter === 4 || state.chapter === 5 || h.id === "board" || h.id === "midnight") {
          interact(h.id);
        } else {
          state.player.tx = Math.max(95, Math.min(1190, h.x));
          state.player.pendingInteract = h.id;
          spawnRipple(h.x, h.y, h.color || "#ffd8a0", 36, 1.8);
        }
        return;
      }
    }

    if (state.chapter === 3 && state.ch3.inBoat) {
      state.player.tx = Math.max(130, Math.min(930, pt.x));
      state.player.ty = Math.max(415, Math.min(585, pt.y));
      spawnRipple(state.player.tx, state.player.ty, "#7ed4cb", 40, 1.8);
    } else {
      state.player.tx = Math.max(95, Math.min(1190, pt.x));
      state.player.pendingInteract = null;
      spawnRipple(state.player.tx, state.player.y + 4, "#7ed4cb", 30, 1.6);
    }
  });

  window.addEventListener("keydown", (e) => {
    state.keys[e.key] = true;
    if (e.key === " " || e.key === "Enter") {
      if (state.dlg.active) { e.preventDefault(); advanceDialogue(); }
    } else if (e.key === "Escape") {
      if (state.modalOpen && !state.letterOpen) closeModal();
    }
  });
  window.addEventListener("keyup", (e) => { state.keys[e.key] = false; });

  document.getElementById("btn-begin").addEventListener("click", () => {
    window.sound.init();
    window.sound.playReward();
    state.started = true;
    titleScreen.classList.add("hidden");
    goToChapter(1);
  });

  document.getElementById("btn-hint").addEventListener("click", () => {
    window.sound.init();
    triggerHint();
  });

  btnSound.addEventListener("click", () => {
    window.sound.init();
    const next = !(window.sound.musicOn || window.sound.sfxOn);
    window.sound.setMusicOn(next);
    window.sound.setSfxOn(next);
    syncSoundButton();
    showToast(next ? "Sound on" : "Sound muted", 1400);
  });

  document.getElementById("btn-menu").addEventListener("click", () => {
    window.sound.init();
    openMenuModal();
  });

  document.getElementById("btn-read-letter").addEventListener("click", openLetterModal);
  document.getElementById("btn-wish-lantern").addEventListener("click", openWishModal);
  document.getElementById("btn-encore").addEventListener("click", () => launchFireworkBurst(5));
  document.getElementById("btn-keepsake").addEventListener("click", downloadKeepsakeCard);
})();
