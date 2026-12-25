(() => {
  const $ = id => document.getElementById(id);
  let C = siteContent;
  if (location.search.includes("preview")) {
    try {
      const d = JSON.parse(localStorage.getItem("xmasDraft")) || {};
      C = { ...C, ...d, music: { ...C.music, ...d.music }, effects: { ...C.effects, ...d.effects } };
    } catch {}
  }
  const E = C.effects, M = C.music;
  const fill = s => String(s ?? "").replace(/\{(name|sender|gaming)\}/g,
    (_, k) => ({ name: C.recipientName, sender: C.senderName, gaming: C.gamingName })[k]);
  const el = (tag, text, parent, cls) => {
    const n = document.createElement(tag);
    if (text) n.textContent = fill(text);
    if (cls) n.className = cls;
    parent.append(n);
    return n;
  };

  /* ---------- Content ---------- */
  document.title = fill(C.pageTitle);
  document.querySelectorAll("[data-t]").forEach(n => n.textContent = fill(C[n.dataset.t]));
  C.bengaliPhrases.forEach(p => {
    const d = el("div", "", $("phrases"));
    el("dt", p.phrase, d).lang = "bn-Latn";
    el("dd", p.meaning, d);
  });
  C.compliments.forEach(c => {
    const card = el("div", "", $("compliments"), "card");
    el("h3", c.title, card);
    c.items.forEach(t => el("p", t, card));
  });
  C.memories.forEach(m => {
    const card = el("div", "", $("memories"), "card");
    if (m.image) {
      const img = el("img", "", card);
      img.src = m.image; img.alt = m.title; img.onerror = () => img.remove();
    }
    el("h3", `${m.emoji || ""} ${m.title}`, card);
    el("p", m.description, card);
    if (m.date) el("small", m.date, card);
  });
  if (!C.memories.length) el("p", C.memoriesEmpty, $("memories"));
  const letterText = $("letter").querySelector('[data-t="letter"]');
  letterText.textContent = ""; letterText.classList.remove("pre");
  fill(C.letter).split("\n\n").forEach((t, i) => el("p", t, letterText, "pre").style.setProperty("--i", i));
  const drifts = document.querySelectorAll(".drift");
  if (E.floatingTypography) C.floatingPhrases.forEach((t, i) => {
    const s = el("span", t, drifts[i % 2]);
    s.style.cssText = `--i:${i};--t:${7 + i % 5 * 1.7}s;--x:${i % 2 ? -12 : 12}px`;
  });
  if (!E.ambientLighting) document.body.classList.add("plain");

  // Words rise in one after another when scrolled into view
  const intro = document.querySelector('[data-t="introduction"]');
  intro.textContent = "";
  intro.replaceWith(...fill(C.introduction).split("\n\n").map(t => Object.assign(document.createElement("p"), { textContent: t, className: "lead" })));
  const texts = document.querySelectorAll("main h2, #intro .hello, #intro .lead");
  texts.forEach(n => {
    const words = n.textContent.split(" ");
    n.textContent = "";
    n.classList.add("words");
    words.forEach((word, i) => { el("span", "", n).textContent = word; n.lastChild.style.setProperty("--i", i); n.append(" "); });
  });

  /* ---------- Sound effects: synthesised, no samples ---------- */
  let ac;
  const wake = () => {
    ac = ac || (window.AudioContext && new AudioContext());
    ac?.resume();
  };
  const voice = (source, at, length, level) => {
    const g = ac.createGain(), t = ac.currentTime + at;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + .03);
    g.gain.exponentialRampToValueAtTime(.0001, t + length);
    source.connect(g).connect(ac.destination);
    source.start(t); source.stop(t + length);
  };
  const bells = (notes, at = 0, gap = .12) => notes.forEach((f, i) => {
    const o = ac.createOscillator(); o.frequency.value = f;
    voice(o, at + i * gap, 1.1, .035);
  });
  const rustle = (length, pitch) => {
    const buffer = ac.createBuffer(1, ac.sampleRate * length, ac.sampleRate);
    buffer.getChannelData(0).forEach((_, i, a) => a[i] = Math.random() * 2 - 1);
    const src = ac.createBufferSource(), band = ac.createBiquadFilter();
    src.buffer = buffer; band.type = "bandpass"; band.frequency.value = pitch;
    const pipe = { connect: n => (src.connect(band).connect(n), n), start: t => src.start(t), stop: t => src.stop(t) };
    voice(pipe, 0, length, .05);
  };
  const sfx = (on, play) => { if (on && ac) play(); };
  /* ---------- Music: your own audio file, looping from loopStart ---------- */
  const player = $("player"), audio = new Audio(), from = Number(M.loopStart) || 0;
  const track = document.querySelector(".track"), stage = $("stage");
  const setOpen = open => {
    stage.hidden = !open;
    (open ? $("slot") : player).append(track);
    document.body.classList.toggle("playing-view", open);
    $("expand").setAttribute("aria-expanded", open);
    (open ? $("close") : $("expand")).focus({ preventScroll: true });
  };
  const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  C.songLines.forEach(l => el("li", l.text, $("lines")).onclick = () => { audio.currentTime = Number(l.at); startSong(); });
  const note = text => { $("musicError").textContent = text; $("musicError").hidden = !text; };
  const clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, "0")}`;
  const startSong = () => {
    wanted = true;
    if (audio.currentTime < from) audio.currentTime = from;
    audio.play().then(() => note("")).catch(() => note(audio.error ? M.missingMessage : M.tapHint));
  };
  const caption = $("caption");
  let shown, wanted = false;
  const sync = () => {
    const now = audio.currentTime;
    $("time").textContent = clock(now);
    if (audio.duration) { $("seek").value = now / audio.duration * 100; $("length").textContent = clock(audio.duration); }
    const line = audio.paused ? null : C.songLines.filter(l => Number(l.at) <= now).pop();
    if (line === shown) return;
    shown = line;
    [...$("lines").children].forEach((li, i) => {
      const current = C.songLines[i] === line;
      li.classList.toggle("on", current);
      if (current) $("lines").scrollTo({ top: li.offsetTop - $("lines").clientHeight / 2, behavior: "smooth" });
    });
    caption.textContent = line ? fill(line.text) : "";
    caption.classList.remove("show");
    if (line) { void caption.offsetWidth; caption.classList.add("show"); }
  };
  const state = () => {
    const on = !audio.paused;
    player.classList.toggle("playing", on);
    ["play", "play2"].forEach(id => {
      $(id).innerHTML = icon(on ? "M7 5h4v14H7zM13 5h4v14h-4z" : "M8 5l12 7-12 7z");
      $(id).setAttribute("aria-label", on ? M.pauseLabel : M.playLabel);
    });
    sync();
  };
  if (M.enabled) {
    player.classList.toggle("left", M.position === "bottom-left");
    $("song").textContent = M.title;
    $("artist").textContent = M.artist;
    $("art").src = $("big").src = $("veil").src = M.cover;
    $("song2").textContent = M.title;
    $("artist2").textContent = M.artist;
    $("expand").setAttribute("aria-label", M.expandLabel);
    $("expand").onclick = () => setOpen(true);
    $("close").onclick = () => setOpen(false);
    addEventListener("keydown", e => { if (e.key === "Escape" && !stage.hidden) setOpen(false); });
    $("like").onclick = () => $("like").setAttribute("aria-pressed", $("like").getAttribute("aria-pressed") !== "true");
    $("back").onclick = () => { audio.currentTime = from; startSong(); };
    $("skip").onclick = () => audio.currentTime = Math.min(audio.currentTime + 10, audio.duration || 0);
    audio.volume = .8;
    $("volume").oninput = e => audio.volume = e.target.value;
    state();
    audio.preload = "auto";
    const names = [M.src, ...["snowman.mp3.mp3", "Snowman - Sia.mp3", "Snowman_-_Sia.mp3"].map(n => "assets/audio/" + n)];
    audio.src = M.src;
    (async () => {
      for (const name of names) {
        const r = await fetch(encodeURI(name)).catch(() => null);
        if (!r?.ok) continue;
        const blob = await r.blob();
        if (audio.paused) { audio.src = URL.createObjectURL(blob); note(""); if (wanted) startSong(); }
        return;
      }
      note(M.missingMessage);
    })();
    audio.onplay = audio.onpause = state;
    audio.ontimeupdate = sync;
    audio.onended = () => { audio.currentTime = from; audio.play(); };
    $("play").onclick = $("play2").onclick = () => audio.paused ? startSong() : audio.pause();
    $("seek").oninput = e => { if (audio.duration) audio.currentTime = Math.max(from, e.target.value / 100 * audio.duration); };
  }

  /* ---------- Block Rush: original pixel runner ---------- */
  const game = $("game"), g2 = game.getContext("2d");
  const box = (x, y, w, h, c) => { g2.fillStyle = c; g2.fillRect(Math.round(x), Math.round(y), w, h); };
  const FLOOR = 256, GOAL = 10;
  let run = null, raf;
  const present = (x, y) => {
    box(x, y + 6, 30, 24, "#14222b"); box(x + 2, y + 8, 26, 20, "#6fdbe0"); box(x + 18, y + 8, 10, 20, "#2499a9");
    box(x - 2, y + 4, 34, 9, "#14222b"); box(x, y + 6, 30, 5, "#aef3f8");
    box(x + 11, y + 6, 8, 22, "#e51b2c"); box(x + 5, y - 2, 8, 7, "#e51b2c"); box(x + 17, y - 2, 8, 7, "#e51b2c"); box(x + 12, y, 6, 6, "#8c0f1c");
  };
  const hero = (x, y, t, air) => {
    const step = air ? 5 : Math.sin(t * 16) * 5;
    box(x + 5 + step, y + 34, 8, 14, "#233a5e"); box(x + 17 - step, y + 34, 8, 14, "#1a2c49");
    box(x + 3, y + 18, 24, 18, "#c81e3a"); box(x + 12, y + 18, 6, 18, "#fbfaf9");
    box(x + 4, y - 2, 22, 20, "#f2c29b"); box(x + 17, y + 6, 4, 4, "#2f1a1f"); box(x + 24, y + 6, 3, 4, "#2f1a1f");
    box(x + 2, y - 6, 26, 6, "#fbfaf9"); box(x + 6, y - 14, 18, 8, "#c81e3a"); box(x, y - 14, 8, 8, "#fbfaf9");
  };
  const paint = () => {
    const s = run || { t: 0, dist: 0, y: FLOOR - 48, blocks: [], gifts: [], bits: [], score: 0, lives: 3, shake: 0, safe: 0 };
    g2.save();
    g2.translate(s.shake > 0 ? Math.random() * 8 - 4 : 0, 0);
    box(-8, 0, 656, 320, "#152447"); box(520, 36, 40, 40, "#f6efc9");
    for (let i = 0; i < 40; i++) box((i * 97 - s.dist * .1 % 640 + 640) % 640, (i * 53 + s.t * (20 + i % 3 * 12)) % 250, 3, 3, "#ffffffaa");
    for (let i = 0; i < 7; i++) {
      const x = (i * 128 - s.dist * .3 % 896 + 896) % 896 - 100;
      for (let r = 0; r < 4; r++) box(x + 36 - r * 12, 160 + r * 24, 24 + r * 24, 24, r % 2 ? "#1d4a4a" : "#235956");
    }
    for (let x = -(s.dist % 32); x < 660; x += 32) {
      box(x, FLOOR, 32, 64, "#7a5134"); box(x, FLOOR, 32, 12, "#f4f8ff"); box(x + 6, FLOOR + 24, 7, 7, "#5d3c26"); box(x + 20, FLOOR + 44, 7, 7, "#946843");
    }
    s.blocks.forEach(b => { for (let n = 0; n < b.tall; n++) { const y = FLOOR - 32 * (n + 1); box(b.x, y, 32, 32, "#2f6f99"); box(b.x + 3, y + 3, 26, 26, "#8fd3f4"); box(b.x + 7, y + 7, 9, 4, "#fff"); } });
    s.gifts.forEach(p => present(p.x, p.y + Math.sin(s.t * 5 + p.x / 40) * 3));
    if (!(s.safe > 0 && s.t * 12 % 2 < 1)) hero(90, s.y, s.t, s.y < FLOOR - 48);
    s.bits.forEach(b => box(b.x, b.y, 6, 6, b.c));
    g2.font = "700 20px 'Space Mono',monospace"; g2.fillStyle = "#fff";
    g2.fillText(`GIFTS ${s.score}/${GOAL}`, 16, 32);
    for (let i = 0; i < 3; i++) { const x = 16 + i * 28, c = i < s.lives ? "#ff4d64" : "#ffffff33"; box(x, 46, 8, 8, c); box(x + 12, 46, 8, 8, c); box(x, 52, 20, 6, c); box(x + 6, 58, 8, 6, c); }
    g2.restore();
  };
  const finish = won => {
    const s = run; run = null; cancelAnimationFrame(raf);
    $("score").textContent = fill(won ? C.gameWin : C.gameLose) + ` (${s.score}/${GOAL})`;
    $("start").hidden = false;
    if (won) sfx(E.openingSound, () => bells([784, 988, 1175, 1568]));
  };
  const jump = () => {
    if (!run || run.jumps > 1) return;
    run.vy = -600; run.jumps++;
    sfx(E.openingSound, () => bells([520 + run.jumps * 140], 0));
  };
  const spray = (x, y, c) => { for (let i = 0; i < 14; i++) run.bits.push({ x, y, c, vx: Math.random() * 300 - 150, vy: -Math.random() * 280, life: .7 }); };
  const tick = now => {
    const s = run; if (!s) return;
    const dt = Math.min(now - s.last || 16, 40) / 1000; s.last = now; s.t += dt;
    const speed = 230 + s.score * 12;
    s.dist += speed * dt; s.shake -= dt; s.safe -= dt;
    s.vy += 1700 * dt; s.y += s.vy * dt;
    if (s.y >= FLOOR - 48) { s.y = FLOOR - 48; s.vy = 0; s.jumps = 0; }
    if ((s.next -= dt) <= 0) {
      s.next = 1.15 + Math.random() * .6;
      const tall = Math.random() < .3 ? 2 : 1;
      s.blocks.push({ x: 660, tall });
      s.gifts.push({ x: 660, y: FLOOR - 32 * tall - 80 - Math.random() * 30 });
    }
    s.blocks.forEach(b => {
      b.x -= speed * dt;
      if (s.safe <= 0 && b.x < 112 && b.x + 32 > 96 && s.y + 48 > FLOOR - 32 * b.tall + 4) { s.lives--; s.safe = 1.2; s.shake = .3; spray(110, s.y + 20, "#8fd3f4"); sfx(E.openingSound, () => rustle(.25, 400)); }
    });
    s.gifts = s.gifts.filter(p => {
      p.x -= speed * dt;
      const got = p.x < 122 && p.x + 30 > 90 && p.y < s.y + 48 && p.y + 30 > s.y - 14;
      if (got) { s.score++; spray(p.x + 15, p.y + 15, "#ffd66b"); sfx(E.openingSound, () => bells([1319, 1760], 0, .06)); }
      return !got && p.x > -40;
    });
    s.blocks = s.blocks.filter(b => b.x > -40);
    s.bits = s.bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 700 * dt; return (b.life -= dt) > 0; });
    paint();
    if (s.score >= GOAL || s.lives <= 0) return finish(s.score >= GOAL);
    raf = requestAnimationFrame(tick);
  };
  $("start").onclick = () => {
    wake(); $("start").hidden = true; $("score").textContent = "";
    run = { t: 0, dist: 0, y: FLOOR - 48, vy: 0, jumps: 0, next: .6, blocks: [], gifts: [], bits: [], score: 0, lives: 3, shake: 0, safe: 0 };
    game.focus({ preventScroll: true });
    raf = requestAnimationFrame(tick);
  };
  game.onpointerdown = e => { e.preventDefault(); jump(); };
  addEventListener("keydown", e => { if (run && (e.code === "Space" || e.code === "ArrowUp")) { e.preventDefault(); if (!e.repeat) jump(); } });
  paint();

  /* ---------- Her reply: shared or copied by her, nothing is stored ---------- */
  let mood = "";
  C.feedbackChoices.forEach(t => {
    const b = el("button", t, $("choices"), "chip");
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      mood = fill(t);
      [...$("choices").children].forEach(c => c.setAttribute("aria-pressed", c === b));
    };
  });
  $("reply").placeholder = $("reply").ariaLabel = C.feedbackPlaceholder;
  $("send").onclick = async () => {
    const text = [mood, $("reply").value.trim()].filter(Boolean).join("\n");
    if (!text) return;
    try {
      if (navigator.share) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      $("sent").textContent = fill(C.feedbackCopied);
    } catch (e) { if (e.name !== "AbortError") $("sent").textContent = C.feedbackFailed; }
  };

  /* ---------- Atmosphere: one canvas, pre-drawn sprites ---------- */
  const still = E.respectReducedMotion && matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.toggle("still", still);
  const canvas = $("snow"), ctx = canvas.getContext("2d");
  const sprite = (rgb, crystal) => {
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.35, `rgba(${rgb},.8)`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    if (!crystal) x.fillRect(0, 0, 32, 32);
    else {
      x.strokeStyle = `rgb(${rgb})`; x.lineWidth = 2; x.translate(16, 16);
      for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 14); x.moveTo(0, 8); x.lineTo(4, 12); x.moveTo(0, 8); x.lineTo(-4, 12); x.stroke(); }
    }
    return c;
  };
  const white = sprite("255,255,255"), blue = sprite("140,158,190"), gold = sprite("255,220,150"),
    crystalW = sprite("255,255,255", true), crystalB = sprite("140,158,190", true);
  let w, h, flakes = [], sparks = [], last = 0;
  const rand = (a, b) => a + Math.random() * (b - a);
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(180, w * h / 6500 | 0);
    flakes = Array.from({ length: n }, (_, i) => {
      const layer = i < n * .3 ? 0 : i < n * .65 ? 1 : i < n * .93 ? 2 : 3; // dust, far, middle, near
      return { layer, x: rand(0, w), y: rand(0, h), p: rand(0, 7), spin: rand(-.6, .6),
        size: [rand(2, 4), rand(3, 5), rand(6, 9), rand(12, 20)][layer],
        speed: [rand(-3, 3), rand(12, 22), rand(26, 42), rand(48, 70)][layer],
        alpha: [.3, .5, .7, .45][layer] * rand(.6, 1) };
    }).filter(f => f.layer ? E.snowfall : E.backgroundParticles);
  };
  const draw = (img, x, y, size, alpha, turn) => {
    ctx.globalAlpha = alpha;
    if (!turn) return ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.drawImage(img, -size / 2, -size / 2, size, size); ctx.restore();
  };
  const foot = document.querySelector("footer");
  const frame = t => {
    const dt = Math.min(t - last, 50) / 1000; last = t;
    const inside = document.body.classList.contains("inside");
    const wind = Math.sin(t / 5300) * 9 + Math.sin(t / 2100) * 4;
    if (still) return;
    ctx.clearRect(0, 0, w, h);
    const footTop = inside ? foot.getBoundingClientRect().top : 0;
    flakes.forEach(f => {
      f.y += f.speed * dt; f.x += (wind * (f.layer + 1) / 3 + Math.sin(t / 1400 + f.p) * 8) * dt;
      if (f.y > h + 20) { f.y = -20; f.x = rand(0, w); }
      f.x = (f.x + w) % w; f.y = f.y < -20 ? h : f.y;
      const crystal = f.layer === 3 && f.p > 3, light = inside && f.y < footTop;
      draw(crystal ? (light ? crystalB : crystalW) : (light ? blue : white), f.x, f.y, f.size, f.alpha, crystal && t / 1000 * f.spin);
    });
    sparks = sparks.filter(s => (s.life -= dt) > 0);
    sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += s.g * dt; draw(s.img, s.x, s.y, s.size, Math.min(1, s.life)); });
    requestAnimationFrame(frame);
  };
  resize(); addEventListener("resize", resize);
  if (!still) requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => document.body.classList.toggle("asleep", document.hidden));
  const burst = (node, count, img, spread, lift, g) => {
    if (still) return;
    const r = node.getBoundingClientRect();
    for (let i = 0; i < count; i++) sparks.push({ img, g, x: r.left + r.width / 2 + rand(-35, 35), y: r.top + r.height * .45,
      vx: rand(-spread, spread), vy: rand(-lift, -lift / 3), size: rand(4, 10), life: rand(1, 2) });
  };

  /* ---------- Timeline ---------- */
  const soft = "cubic-bezier(.22,.61,.36,1)", heavy = "cubic-bezier(.65,0,.25,1)";
  // Resolves when the animation ends; a cancelled one never breaks the sequence
  const go = (node, frames, duration, easing = soft, delay = 0) => node.animate(frames,
    { duration: still ? 1 : duration, delay: still ? 0 : delay, easing, fill: "forwards" }).finished.catch(() => {});
  const faces = names => names.split(" ").map(n => `<i class="face ${n}"></i>`).join("");
  document.querySelectorAll(".gift").forEach(g => g.innerHTML =
    `<span class="halo"></span><span class="shadow"></span><span class="cube"><span class="body">${faces("f r b l floor")}</span>
     <span class="light"></span><span class="lid">${faces("f r b l top")}<span class="bow"><i></i><i></i><b></b></span></span></span>`);

  const unwrap = async (gift, big) => {
    const q = s => gift.querySelector(s);
    const [left, right] = gift.querySelectorAll(".bow i");
    gift.classList.add("busy");
    // 1. Anticipation
    await Promise.all([
      go(q(".halo"), [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1.2)" }], big ? 800 : 400),
      go(gift, [{ transform: "none" }, { transform: "translateY(-12px) scale(1.04)" }], big ? 800 : 400),
      big && go($("dim"), [{ opacity: 0 }, { opacity: 1 }], 800)
    ]);
    // 2. Ribbon
    sfx(E.openingSound, () => rustle(.5, 2600));
    await Promise.all([[left, -1], [right, 1]].map(([loop, d]) => go(loop, [
      { transform: `rotate(${-25 * d}deg)` },
      { transform: `translate(${d * 8}px,-6px) rotate(${-8 * d}deg)`, offset: .35 },
      { transform: `translate(${d * 52}px,42px) rotate(${35 * d}deg)`, opacity: 0 }], big ? 850 : 500, heavy)));
    await go(q(".bow b"), [{ opacity: 1 }, { opacity: 0, transform: "scale(.4)" }], 200);
    // 3 and 4. Lid and light
    sfx(E.openingSound, () => bells([1047, 1319, 1568, 2093], .2, .09));
    burst(gift, big ? 70 : 30, gold, 90, 230, 90);
    if (big) burst(gift, 40, white, 220, 260, 140);
    await Promise.all([
      go(q(".lid"), [{ transform: "translateY(0) rotateX(0) rotateZ(0)" },
        { transform: "translateY(-38px) rotateX(3deg) rotateZ(-1deg)", offset: .3 },
        { transform: `translateY(${big ? -105 : -70}px) rotateX(26deg) rotateZ(-13deg)` }], big ? 1200 : 800, heavy),
      go(q(".light"), [{ opacity: 0 }, { opacity: 1 }], 800, soft, 250)
    ]);
  };

  const reveal = new IntersectionObserver(list => list.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.transitionDelay = i * 110 + "ms";
    e.target.classList.add("in");
    reveal.unobserve(e.target);
  }), { threshold: .12 });

  let opened = false;
  $("open").onclick = $("gift").onclick = async () => {
    if (opened) return;
    opened = true;
    $("open").disabled = true;
    // Audio and music start inside the click, before anything is awaited
    wake();
    sfx(E.openingSound, () => bells([784, 988, 1175]));
    if (M.enabled) {
      player.classList.remove("away");
      if (M.autoplayOnGiftOpen) startSong();
    }
    $("landing").classList.add("opening");
    await unwrap($("gift"), true);
    // 5. Light fills the screen, scenes swap underneath it
    sfx(E.openingSound, () => bells([523, 659, 784, 1047], 0, .06));
    await go($("flash"), [{ opacity: 0 }, { opacity: 1 }], 800, heavy);
    $("landing").hidden = true;
    $("main").hidden = false;
    document.body.classList.add("inside");
    scrollTo({ top: 0, behavior: "instant" });
    document.querySelectorAll("#phrases > div, .card, .envelope, #gift2, #surprise")
      .forEach(n => { n.classList.add("reveal-item"); reveal.observe(n); });
    texts.forEach(n => reveal.observe(n));
    $("first").focus({ preventScroll: true });
    await go($("flash"), [{ opacity: 1 }, { opacity: 0 }], 1100);
  };

  // Envelope: opening is a list of animations, closing plays them backwards
  const env = $("envelope"), part = s => env.querySelector(s);
  let steps = [], busy = false;
  const step = async (node, frames, ms) => {
    const a = node.animate(frames, { duration: still ? 1 : ms, easing: heavy, fill: "forwards" });
    steps.push(a);
    await a.finished;
  };
  env.onclick = async () => {
    if (busy) return;
    busy = true;
    wake();
    sfx(E.envelopeSound, () => rustle(.7, 1500));
    if (!steps.length) {
      env.setAttribute("aria-expanded", "true");
      await step(part(".seal"), [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(12px) scale(1.25) rotate(14deg)" }], 450);
      await step(part(".flap"), [{ transform: "rotateX(0)" }, { transform: "rotateX(180deg)" }], 800);
      part(".flap").style.zIndex = 0;
      await step(part(".paper"), [{ transform: "translateY(0)" }, { transform: "translateY(-48%)" }], 900);
      $("letter").hidden = false;
      $("letter").parentNode.classList.add("lit");
      sfx(E.envelopeSound, () => bells([1175, 1568], 0, .18));
    } else {
      $("letter").hidden = true;
      $("letter").parentNode.classList.remove("lit");
      for (let i = steps.length - 1; i >= 0; i--) {
        if (i === 1) part(".flap").style.zIndex = "";
        steps[i].reverse();
        await steps[i].finished;
      }
      steps.forEach(a => a.cancel()); steps = [];
      env.setAttribute("aria-expanded", "false");
    }
    busy = false;
  };

  let unwrapped = false;
  $("surprise").onclick = $("gift2").onclick = async () => {
    if (unwrapped) return;
    unwrapped = true;
    $("surprise").disabled = true;
    wake();
    await unwrap($("gift2"), false);
    const section = $("gift2").parentNode;
    await go(section, [{ transform: "scale(1)" }, { transform: "scale(1.035)", offset: .5 }, { transform: "scale(1)" }], 900, heavy);
    $("final").hidden = false;
    sfx(E.openingSound, () => bells([784, 1047, 1319], 0, .16));
    $("final").scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  };
  $("top").onclick = () => scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  $("egg").setAttribute("aria-label", C.easterEggLabel);
  $("egg").onclick = () => $("eggMsg").textContent = fill(C.easterEggMessage);

  // Idle: the snowman peeks in after a quiet spell and leaves on any activity
  let idle;
  const rest = () => {
    $("buddy").classList.remove("peek");
    clearTimeout(idle);
    idle = setTimeout(() => $("buddy").classList.add("peek"), 7000);
  };
  ["pointermove", "pointerdown", "keydown", "scroll"].forEach(type => addEventListener(type, rest, { passive: true }));
  rest();

  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))])
    .then(() => document.body.classList.add("ready"));
})();
