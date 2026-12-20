// Visual and acoustic feedback only. The simulation remains the sole authority.
window.HushMotion = (() => {
  const sheets = Array.from({ length: 4 }, () => new Image());
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ground = (i) => (i * 137 + Math.floor(i / 25) * 11) % 9;
  function load() {
    for (const [d, img] of sheets.entries())
      if (!img.naturalWidth) img.src = "./stride" + d + ".webp";
  }
  function update(v, a, now) {
    if (!a) return;
    if (v.player !== a.p) {
      const rushing = now - (v.moved ?? -1000) < 172;
      v.speed = rushing ? 1 : 0;
      v.phase = ((v.phase || 0) + (rushing ? 4 : 8)) % 16;
      v.swing = (v.swing || 0) + [0.65, -1, -0.72, 1][v.dir] * 3.5;
      v.moved = now;
      v.ripple = a.p;
    }
    if (v.pulses < a.pulses) v.raised = now;
    if (v.keys > a.keys.length) v.reach = now;
    if (v.hunter != null && v.hunter !== a.hunter) {
      const d = Arcade.D.indexOf(a.hunter - v.hunter);
      if (d !== -1) {
        v.hdir = d;
        v.hmove = now;
        v.hfrom = v.hunter;
      }
    }
    v.hunter = a.hunter;
    v.keys = a.keys.length;
    v.pulses = a.pulses;
    if (a.done && !a.won && a.danger === 0) v.death ??= now;
  }
  function pose(c, img, k, x, y, size) {
    c.drawImage(
      img,
      (k % 8) * 128,
      Math.floor(k / 8) * 128,
      128,
      128,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
  }
  function hunter(v, x, y, s, alpha, now, project) {
    const d = v.hdir ?? 2,
      img = sheets[d],
      age = now - v.hmove;
    if (!img.naturalWidth || !v.run) return false;
    const c = v.c,
      moving = age < 195 && !reduce.matches;
    if (moving && v.tiles[v.hfrom]?.[2] > 0.35) {
      const lag = clamp(1 - age / 165, 0, 1);
      if (project) {
        const [fromX, fromY] = project(
          v.hfrom % 25,
          Math.floor(v.hfrom / 25),
          0.19,
        );
        x += (fromX - x) * lag;
        y += (fromY - y) * lag;
      } else {
        x -= [0, 1, 0, -1][d] * s * lag;
        y -= [-1, 0, 1, 0][d] * s * lag * 0.94;
      }
    }
    c.save();
    c.globalAlpha = alpha;
    if (!moving && !reduce.matches) {
      y += Math.sin(now * (v.run.target != null ? 0.012 : 0.004)) * s * 0.026;
    }
    // Alert posture is only rendered for already visible enemies.
    if (v.run.target !== null) {
      const forward = [0, 1, 0, -1][d],
        down = [-1, 0, 1, 0][d];
      c.fillStyle = "#ff5943";
      c.beginPath();
      c.moveTo(x - s * 0.09, y - s * 0.87);
      c.lineTo(x + s * 0.09, y - s * 0.87);
      c.lineTo(x, y - s * 0.71);
      c.fill();
      x += forward * s * 0.045;
      y += down * s * 0.045;
    }
    c.shadowColor = v.run.target != null ? "#ff482c" : "#6c2930";
    c.shadowBlur = s * 0.23;
    pose(
      c,
      img,
      24 + (moving ? clamp(Math.floor(age / 25), 0, 7) : 2),
      x,
      y - s * 0.16,
      s * 1.38,
    );
    c.restore();
    return true;
  }
  function traveler(v, x, y, s, now, halo) {
    const { c, dir: d } = v,
      img = sheets[d];
    if (!img.naturalWidth || !v.run) return null;
    const frozen = reduce.matches;
    const age = now - v.moved,
      reach = now - v.reach,
      scan = now - v.raised,
      death = now - v.death;
    const walking = !frozen && age < (v.speed ? 135 : 180);
    let k = 16;
    if (!frozen) {
      if (death >= 0) k = 21 + Math.min(2, Math.floor(death / 130));
      else if (reach < 310) k = reach < 75 || reach > 220 ? 19 : 20;
      else if (scan < 360) k = scan < 75 || scan > 265 ? 17 : 18;
      else if (walking) {
        const span = v.speed ? 4 : 8;
        const t = clamp(age / (v.speed ? 100 : 154), 0, 1);
        k =
          (v.speed ? 32 : 0) +
          ((16 + v.phase - span + Math.floor(t * span)) % 16);
      } else {
        const settled = age - (v.speed ? 135 : 180);
        k =
          settled < 250
            ? 48 + clamp(Math.floor(settled / 31.25), 0, 7)
            : 56 + (Math.floor(now / 240) % 8);
      }
    }
    const dim = death >= 0 ? clamp(1 - death / 390, 0, 1) : 1;
    const dt = clamp((now - (v.lampTime ?? now)) / 1000, 0, 0.04);
    v.lampTime = now;
    const theta = v.angle || 0;
    // Damped pendulum driven by changes of velocity at the wrist.
    const drive = walking ? Math.sin((k * Math.PI) / 8) * 32 : 0;
    v.swing = clamp(
      (v.swing || 0) + (drive - 110 * theta - 9 * (v.swing || 0)) * dt,
      -6,
      6,
    );
    v.angle = frozen ? 0 : clamp(theta + v.swing * dt, -0.52, 0.52);
    const size = s * 1.68;
    const bob = frozen || walking ? 0 : Math.sin(now * 0.003) * s * 0.014;
    const cy = y - s * 0.246 + bob;
    const [ax, ay] = HushHands[d][k];
    const handX = x + ax * size,
      handY = cy + ay * size;
    const lx = handX + Math.sin(v.angle) * s * 0.23,
      ly = handY + Math.cos(v.angle) * s * 0.23;
    c.save();
    c.fillStyle = "#01080999";
    c.beginPath();
    c.ellipse(x - (lx - x) * 0.23, y + s * 0.33, s * 0.39, s * 0.13, 0, 0, 7);
    c.fill();
    c.shadowColor = "#06131bd9";
    c.shadowOffsetX = (x - lx) * 0.3;
    c.shadowBlur = s * 0.075;
    pose(c, img, k, x, cy, size);
    c.restore();
    c.save();
    c.translate(handX, handY);
    c.rotate(-v.angle);
    c.scale(s, s);
    c.strokeStyle = "#edc477";
    c.lineWidth = 0.018;
    c.beginPath();
    c.moveTo(-0.07, 0.15);
    c.lineTo(0, 0);
    c.lineTo(0.07, 0.15);
    c.stroke();
    c.fillStyle = "#30251a";
    c.fillRect(-0.092, 0.125, 0.184, 0.22);
    c.fillStyle = dim > 0.3 ? "#caff83" : "#372d20";
    c.fillRect(-0.062, 0.164, 0.124, 0.134);
    c.fillStyle = "#997439";
    c.fillRect(-0.105, 0.126, 0.21, 0.028);
    c.fillRect(-0.105, 0.309, 0.21, 0.028);
    c.restore();
    halo(c, lx, ly, s * 0.32, "#93ff4d", dim * 0.84);
    halo(c, lx, ly, s * 1.28, "#68ff98", dim * 0.27);
    if (reach < 410 && !frozen)
      halo(c, lx, ly, s * 0.7, "#ffe99a", 0.6 * (1 - reach / 410));
    return [lx, ly];
  }
  function terrain(c, pos, left, top, dx, dy, time) {
    const type = ground(pos);
    c.save();
    if (type === 0) {
      c.fillStyle = "#3674997a";
      c.strokeStyle = "#81d9d67a";
      c.lineWidth = 0.8;
      c.beginPath();
      c.ellipse(
        left + dx * 0.51,
        top + dy * 0.55,
        dx * 0.44,
        dy * 0.31,
        -0.2,
        0,
        7,
      );
      c.fill();
      c.stroke();
      c.fillStyle = "#cdfaff8a";
      c.fillRect(
        left + dx * (0.37 + Math.sin(time * 2) * 0.09),
        top + dy * 0.48,
        dx * 0.22,
        1,
      );
    } else if (type < 4) {
      c.strokeStyle = "#9ac876ae";
      c.lineWidth = 1.35;
      for (let j = 0; j < 6; j++) {
        const x = left + dx * (0.08 + 0.032 * j),
          y = top + dy * 0.82;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(
          x - 2,
          y - 4,
          x + j - 3 + 2 * Math.sin(time * 1.7 + pos),
          y - dy * (0.15 + 0.14 * (j % 2)),
        );
        c.stroke();
      }
    }
    c.restore();
  }
  function ripple(v, x, y, dx, now) {
    const t = (now - v.moved - 68) / 475;
    if (reduce.matches || ground(v.ripple) !== 0 || !(t >= 0 && t < 1)) return;
    const c = v.c;
    c.save();
    c.strokeStyle = "#a2f9ff";
    c.globalAlpha = 0.64 * (1 - t);
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(x, y, dx * (0.16 + t * 0.48), dx * (0.08 + t * 0.24), 0, 0, 7);
    c.stroke();
    for (let i = 0; i < 7; i++) {
      c.fillStyle = "#ccffff";
      c.fillRect(
        x + Math.sin(i * 13) * dx * t * 0.62,
        y - dx * t * (1 - t) * (1 + (i % 3)) * 0.59,
        1.5,
        1.5,
      );
    }
    c.restore();
  }
  // All sounds are synthesized locally. Noise bands model friction and footfalls.
  const buffers = new WeakMap();
  function audio(ctx, a, prev, k) {
    if (!ctx || ctx.state !== "running") return;
    const at = ctx.currentTime;
    function note(f, end, dur, vol, delay = 0, pan = 0, noise = false) {
      const start = at + delay,
        g = ctx.createGain();
      let src, pitch;
      if (noise) {
        if (!buffers.has(ctx)) {
          const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
            samples = buf.getChannelData(0);
          for (let i = 0; i < samples.length; i++)
            samples[i] = Math.random() * 2 - 1;
          buffers.set(ctx, buf);
        }
        src = ctx.createBufferSource();
        src.buffer = buffers.get(ctx);
        const band = ctx.createBiquadFilter();
        band.type = "bandpass";
        band.Q.value = 1.7;
        src.connect(band).connect(g);
        pitch = band.frequency;
      } else {
        src = ctx.createOscillator();
        src.connect(g);
        pitch = src.frequency;
      }
      pitch.setValueAtTime(f, start);
      pitch.exponentialRampToValueAtTime(end, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      if (ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner();
        stereo.pan.value = clamp(pan, -1, 1);
        g.connect(stereo).connect(ctx.destination);
      } else g.connect(ctx.destination);
      src.start(start);
      src.stop(start + dur + 0.01);
    }
    if (a.p !== prev.p) {
      const type = ground(a.p),
        loud = a.steps % 6 === 0;
      note(
        type === 0 ? 460 : type < 4 ? 128 : 218,
        58,
        0.13,
        loud ? 0.19 : 0.071,
      );
      note(
        type === 0 ? 2600 : type < 4 ? 740 : 1350,
        350,
        0.17,
        type === 0 ? 0.17 : 0.07,
        0.018,
        0,
        true,
      );
      note(920, 280, 0.24, 0.037, 0.055, 0, true);
      if (a.steps % 6 === 5) note(290, 222, 0.18, 0.051, 0.03);
      if (a.steps % 2 === 0) note(1540, 1480, 0.16, 0.012, 0.08);
      if (loud) note(89, 48, 0.48, 0.125, 0.035);
    }
    if (k === "P" || k === "F") {
      note(340, 880, 0.34, 0.047);
      note(820, 370, 0.62, 0.034, 0.08);
    }
    if (a.keys.length < prev.keys || a.won)
      [660, 988, 1320, 1661]
        .slice(0, a.won ? 4 : 2)
        .forEach((f, i) => note(f, f, 0.42, 0.052, i * 0.092));
    if (a.t % 40 === 0)
      note(170, 90, 0.94, 0.025, 0, Math.sin(a.t * 0.06) * 0.55, true);
    if (a.danger < 8 && a.t % 5 === 0) {
      const pan = ((a.hunter % 25) - (a.p % 25)) / 6;
      note(82, 40, 0.24, 0.155 - a.danger * 0.014);
      note(69, 44, 0.18, 0.077, 0.135);
      if (a.hunter !== prev.hunter || a.t % 10 === 0)
        note(390, 98, 0.52, 0.19, 0, pan, true);
    }
    if (prev.danger < 5 && a.danger >= 5) note(580, 290, 0.7, 0.11, 0, 0, true);
    if (a.done && !a.won) note(135, 34, 0.49, 0.15);
  }
  return { ground, load, traveler, hunter, terrain, ripple, update, audio };
})();
