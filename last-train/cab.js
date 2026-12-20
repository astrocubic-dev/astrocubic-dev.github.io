// The two windows share the same interpolated position and compass heading.
window.TrainView = (() => {
  const ko =
    document.documentElement.lang === "ko" ||
    navigator.language.startsWith("ko");
  let inside = true,
    cameraRun;
  const variants = new Image();
  const interior = new Image();
  const landscape = new Image();
  if (document.documentElement.dataset.graphics === "cinema")
    interior.src = "../arcade/cinema/cab.webp";
  function label() {
    return inside ? (ko ? "외부" : "CHASE") : ko ? "운전실" : "CAB";
  }
  function stats(el, a) {
    if (cameraRun !== a) {
      cameraRun = a;
      inside = true;
    }
    if (!el.querySelector("button")) {
      el.innerHTML =
        '<span><b></b> <i></i>  <em></em>  <em></em></span><button type="button"></button>';
      const button = el.lastElementChild;
      button.textContent = label();
      button.onclick = () => {
        inside = !inside;
        button.textContent = label();
      };
    }
    const [pts, multi, load, saved] = el.firstChild.children;
    pts.textContent = String(a.score).padStart(5, "0");
    multi.textContent = "×" + a.multi;
    load.textContent = (ko ? "탑승 " : "IN ") + a.load;
    saved.textContent = (ko ? "구출 " : "SAVED ") + a.saved;
  }
  function panorama(c, w, h, x, y, angle) {
    const src =
      "../arcade/cinema/" +
      (["train", "aurora", "dusk"][document.body.dataset.route] || "train") +
      ".webp";
    if (landscape.getAttribute("src") !== src) landscape.src = src;
    if (!landscape.naturalWidth) return;
    const W = Math.max(
      w * 1.18,
      (h * landscape.naturalWidth) / landscape.naturalHeight,
    );
    const H = Math.max(
      h * 1.35,
      (W * landscape.naturalHeight) / landscape.naturalWidth,
    );
    const u =
      angle / Math.PI -
      0.22 +
      (x * Math.cos(angle) + y * Math.sin(angle)) * 0.007;
    const start = w / 2 - W * (0.5 + u);
    for (let i = Math.floor(-start / W); i * W + start < w; i++) {
      c.save();
      c.translate(
        start + i * W + (i % 2 ? W : 0),
        -(H - h) * (0.33 + 0.17 * Math.sin(angle * 2 + (x + y) * 0.23)),
      );
      if (i % 2) c.scale(-1, 1);
      c.drawImage(landscape, 0, 0, W + 1, H);
      c.restore();
    }
    c.fillStyle = "#07112242";
    c.fillRect(0, 0, w, h);
  }
  function poles(c, project, w, h) {
    const posts = [];
    for (let i = 2; i <= 22; i += 5)
      for (let j = 3; j <= 21; j += 2) {
        if ((j - 2) % 5 === 0) continue;
        for (const p of [
          [i + 0.43, j],
          [j, i - 0.43],
        ]) {
          const [x, y, s, z] = project(...p);
          if (
            z > -0.85 &&
            z < 9 &&
            x > -s * 0.2 &&
            x < w + s * 0.2 &&
            y < h + s
          )
            posts.push([x, y, s, z]);
        }
      }
    for (const [x, y, s, z] of posts.sort((a, b) => b[3] - a[3])) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.globalAlpha = Math.min(1, (9 - z) * 0.25);
      c.fillStyle = "#101623";
      c.fillRect(-0.021, -0.53, 0.042, 0.61);
      c.fillRect(-0.054, -0.59, 0.108, 0.16);
      c.fillStyle = "#bc8050";
      c.fillRect(-0.016, -0.43, 0.008, 0.42);
      c.fillStyle = "#ffe9ab";
      c.fillRect(-0.033, -0.56, 0.066, 0.09);
      const glow = c.createRadialGradient(0, -0.51, 0, 0, -0.51, 0.19);
      glow.addColorStop(0, "#ffbb52ac");
      glow.addColorStop(1, "#ff912000");
      c.fillStyle = glow;
      c.fillRect(-0.2, -0.71, 0.4, 0.4);
      c.restore();
    }
  }
  function draw(
    c,
    w,
    h,
    x,
    y,
    angle,
    a,
    position,
    project,
    stock,
    sign,
    ghost,
    moveDuration,
  ) {
    if (!inside) {
      panorama(c, w, h, x, y, angle);
      poles(c, project, w, h);
      return false;
    }
    if (!interior.getAttribute("src"))
      interior.src = "../arcade/cinema/cab.webp";
    function box(X, Y, W, H, r, color, edge) {
      c.beginPath();
      c.roundRect(X, Y, W, H, r);
      c.fillStyle = color;
      c.fill();
      if (edge) {
        c.strokeStyle = edge;
        c.lineWidth = 1.4;
        c.stroke();
      }
    }
    function windowView(W, H, rear) {
      c.save();
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      if (rear) {
        c.translate(W, 0);
        c.scale(-1, 1);
      }
      const theta = angle + (rear ? Math.PI : 0),
        sin = Math.sin(theta),
        cos = Math.cos(theta);
      panorama(c, W, H, x, y, theta);
      const sway = reduced.matches
        ? 0
        : Math.sin((x + y) * Math.PI * 2) * 0.0024;
      const horizon = H * ((rear ? 0.17 : 0.32) + sway),
        lens = Math.min(W * 1.1, H * 1.55);
      function lensPoint(u, v) {
        const z = (u - x) * sin - (v - y) * cos;
        const s = lens / Math.max(0.15, z + 0.63);
        return [
          W / 2 + s * ((u - x) * cos + (v - y) * sin),
          horizon + s * (rear ? 0.68 : 0.54),
          s,
          z,
        ];
      }
      const spans = [];
      for (let axis = 0; axis < 2; axis++)
        for (let k = 2; k <= 22; k += 5) {
          const at = (i, r) =>
            axis ? lensPoint(k + r, i) : lensPoint(i, k + r);
          for (let i = 2; i < 22; i += 0.25) {
            const [X, Y, S, z] = at(i + 0.125, 0);
            if (z < -0.4 || z > 13 || X < -S || X > W + S || Y > H + S)
              continue;
            spans.push({ i, z, at });
          }
        }
      for (const { i, z, at } of spans.sort((a, b) => b.z - a.z)) {
        c.globalAlpha = Math.min(1, (13 - z) * 0.2);
        function strip(l, r, col, len = 0.253) {
          c.fillStyle = col;
          c.beginPath();
          for (const [t, d] of [
            [i, l],
            [i, r],
            [i + len, r],
            [i + len, l],
          ]) {
            const p = at(t, d);
            c.lineTo(p[0], p[1]);
          }
          c.fill();
        }
        strip(-0.31, 0.31, "#202330");
        strip(-0.28, 0.28, i % 1 === 0 ? "#6d5144" : "#4c3428", 0.105);
        strip(-0.27, 0.27, "#211a18", 0.024);
        strip(-0.28, 0.28, "#a98055", 0.018);
        for (const r of [-0.16, 0.16]) {
          strip(r - 0.023, r + 0.023, "#080e15");
          strip(r - 0.017, r + 0.015, "#867465");
          strip(r - 0.009, r + 0.005, z < 2 ? "#fee3a7" : "#a9bccb");
          if (z < 3) strip(r + 0.017, r + 0.031, "#b69355", 0.056);
        }
      }
      c.globalAlpha = 1;
      poles(c, lensPoint, W, H);
      for (const i of ghost) {
        const [u, v, s, z] = lensPoint(i % 25, Math.floor(i / 25));
        if (z > 0)
          box(u - s * 0.08, v - s * 0.15, s * 0.16, s * 0.22, 3, "#b2a6ffaa");
      }
      if (rear) {
        if (stock.naturalWidth)
          for (let k = a.body.length - 1; k > 0; k--) {
            const [u, v, s, z] = lensPoint(...position(k));
            if (z < 0.05) continue;
            const [U, V] = lensPoint(...position(k - 1));
            c.save();
            c.translate(u, v);
            c.rotate(Math.atan2(U - u, v - V));
            c.drawImage(
              stock,
              507,
              0,
              438,
              960,
              -s * 0.23,
              -s * 0.4,
              s * 0.46,
              s * 0.8,
            );
            c.restore();
          }
      } else
        for (const [i, n] of Object.entries(a.stops)) {
          const [u, v, s, z] = lensPoint(i % 25, Math.floor(i / 25));
          if (n >= 0 && z > 0.25 && z < 10)
            sign(
              c,
              n || "A",
              u,
              Math.max(H * 0.48, v),
              n ? "#ffce76" : "#73ffd5",
              Math.min(24, Math.max(12, s * 0.18)),
              true,
            );
        }
      c.restore();
    }
    const model = a.kit?.engine ?? (window.Depot?.selected || 0);
    if (model && !variants.src) variants.src = "./cabs.webp";
    const parts = a.kit?.levels || [1, 1, 1, 1, 1, 1];
    windowView(w, h, false);
    const beam = c.createRadialGradient(
      w / 2,
      h * 0.65,
      0,
      w / 2,
      h * 0.65,
      h * 0.39 * (1 + 0.15 * (parts[3] - 1)),
    );
    beam.addColorStop(
      0,
      "rgba(255,224,165," + (0.2 + 0.045 * (parts[3] - 1)) + ")",
    );
    beam.addColorStop(1, "#ffde9300");
    c.fillStyle = beam;
    c.fillRect(0, 0, w, h);
    // Composite the glass after the track signals, before the interior trim.
    return (danger, relative) => {
      const now = performance.now();
      if (lastTick !== a.t || lastRun !== a) {
        lastRun = a;
        lastTick = a.t;
        tickStart = now;
      }
      const time = (a.t + Math.min(1, (now - tickStart) / 100)) / 10;
      const rgb = danger ? "255,61,35" : "49,231,255";
      const light = (alpha) => "rgba(" + rgb + "," + alpha + ")";
      const grad = (X, Y, U, V, ...colors) => {
        const g = c.createLinearGradient(X, Y, U, V);
        colors.forEach((color, i) =>
          g.addColorStop(i / (colors.length - 1), color),
        );
        return g;
      };
      function line(X, Y, U, V, color, width) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(U, V);
        c.stroke();
      }
      function disc(X, Y, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(X, Y, r, 0, Math.PI * 2);
        c.fill();
      }
      function bloom(X, Y, r, alpha) {
        const glow = c.createRadialGradient(X, Y, 0, X, Y, r);
        glow.addColorStop(0, light(alpha));
        glow.addColorStop(1, light(0));
        c.fillStyle = glow;
        c.fillRect(X - r, Y - r, 2 * r, 2 * r);
      }
      const brass = (X, Y, U, V) =>
        grad(
          X,
          Y,
          U,
          V,
          "#332316",
          "#f4d798",
          "#8e5a35",
          "#382314",
          "#c69459",
          "#513522",
        );
      const steel = (X, Y, U, V) =>
        grad(X, Y, U, V, "#06090d", "#465362", "#151b22", "#080c10", "#292d34");
      // A continuous perspective behind all three panes, divided by the jambs.
      glass(c, w, h, time, a.seed, parts);
      const reflection = w * (0.5 + 0.26 * Math.sin((relative * Math.PI) / 2));
      // Preserve the panel's proportions across tall phones and landscape.
      const panelH = Math.min(h * 0.325, w * 0.39);
      const panelTop = h - panelH;
      const custom = model > 0 && variants.naturalWidth;
      if (custom) {
        const u = ((model - 1) % 2) * 543,
          v = model > 2 ? 724 : 0;
        c.drawImage(variants, u + 1, v + 1, 541, 414, 0, 0, w, panelTop + 0.5);
        c.drawImage(variants, u + 1, v + 415, 541, 240, 0, panelTop, w, panelH);
      } else if (interior.naturalWidth) {
        c.drawImage(interior, 0, 0, 1086, 795, 0, 0, w, panelTop + 0.5);
        c.drawImage(interior, 0, 795, 1086, 415, 0, panelTop, w, panelH);
      } else {
        box(0, panelTop, w, panelH, 0, steel(0, panelTop, 0, h));
        box(0, 0, w, h * 0.12, 0, steel(0, 0, 0, h * 0.12));
      }
      c.save();
      c.globalCompositeOperation = "screen";
      bloom(reflection, panelTop, w * 0.245, 0.66);
      bloom(w * 0.5, h * 0.085, w * 0.18, 0.14);
      for (const s of [0, 1]) {
        c.save();
        if (s) {
          c.translate(w, 0);
          c.scale(-1, 1);
        }
        line(
          0.091 * w,
          panelTop * 0.28,
          0.15 * w,
          panelTop * 0.945,
          light(0.48),
          w * 0.004,
        );
        bloom(w * 0.125, panelTop * 0.75, w * 0.11, 0.23);
        c.restore();
      }
      c.restore();
      const mw = Math.min(w * 0.425, h * 0.5),
        mh = mw * 0.31,
        mx = (w - mw) / 2,
        my = h * 0.109;
      box(mx - 6, my - 4, mw + 12, mh + 10, 9, "#080809");
      box(mx - 4, my - 3, mw + 8, mh + 6, 7, brass(mx, my, mx + mw, my + mh));
      c.save();
      c.translate(mx, my);
      box(0, 0, mw, mh, 5, "#162534");
      c.clip();
      windowView(mw, mh, true);
      c.fillStyle = grad(
        0,
        0,
        mw,
        mh,
        "#8ad8ff1c",
        "#c3ffff36",
        "#bdeaff08",
        "#698fa926",
      );
      c.fillRect(0, 0, mw, mh);
      c.restore();
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.save();
      c.translate(0, panelTop);
      c.scale(w / 1086, panelH / 415);
      function dial(X, value, title) {
        c.save();
        c.translate(
          custom ? (X < 500 ? 151 : 935) : X,
          custom ? (model > 2 ? 168 : 155) : 149,
        );
        if (custom) c.scale(1.3, 1.24);
        const face = c.createRadialGradient(7, -12, 3, 0, 0, 55);
        face.addColorStop(0, "#ffe498");
        face.addColorStop(0.88, "#edac49");
        face.addColorStop(1, "#c77b2855");
        disc(0, 0, 55, face);
        c.font = "bold 16px monospace";
        c.fillStyle = "#532a0c";
        c.fillText(title, 0, 31);
        c.rotate(2.37 + value * 4.68);
        c.shadowColor = "#481500";
        c.shadowBlur = 3;
        c.shadowOffsetY = 2;
        line(-20, 0, 59, 0, "#381915", 5);
        line(11, 0, 59, 0, "#932700", 2);
        disc(0, 0, 9, "#231911");
        disc(0, 0, 5, "#ae8040");
        c.restore();
      }
      dial(183, Math.min(1, 100 / Math.max(100, moveDuration)), "RATE");
      dial(903, a.brakes / (a.maxBrakes || 3), "BRK");
      for (const [i, label, val, col] of [
        [0, ko ? "탑승" : "IN", a.load, "#ffbf66"],
        [1, ko ? "구출" : "SAVED", a.saved, "#78ffcf"],
        [2, ko ? "제동" : "BRK", a.brakes, "#91cdff"],
      ]) {
        const X = 543 + (i - 1) * 142;
        c.fillStyle = col;
        c.font = "bold 31px sans-serif";
        c.fillText(label, X, 111);
        c.font = "bold 64px monospace";
        c.shadowColor = col;
        c.shadowBlur = 6;
        c.fillText(String(val).padStart(2, "0"), X, 176);
        c.shadowBlur = 0;
        if (i < 2) line(X + 71, 89, X + 71, 196, "#785735", 2);
      }
      c.restore();
    };
  }
  let lastRun, lastTick, tickStart;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Pure functions of the run clock. Never consume the simulation's random stream.
  // Downsample the actual scene (including its signals) through the wet film.
  const fog = document.createElement("canvas");
  fog.width = 56;
  fog.height = 68;
  const film = fog.getContext("2d");
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const left = -2.36,
    span = 1.58,
    period = 3.6;
  function glass(c, w, h, time, seed, parts) {
    const sweepTime = time / (1 - 0.0875 * (parts[1] - 1)),
      residueLife = 1 - 0.1 * (parts[2] - 1);
    const n = String(seed).charCodeAt(0) || 1;
    const rand = (i) => {
      const v = Math.sin(i * 17.23 + n) * 43758.54;
      return v - Math.floor(v);
    };
    const cycle = time % 24;
    const rain = clamp01(Math.min(8 - cycle, cycle + 0.15));
    const snow = clamp01(Math.min(cycle - 7, 16 - cycle));
    const wet = Math.max(rain, snow);
    const pass = Math.floor(sweepTime / period),
      stage = sweepTime - pass * period;
    const dirty = pass % 2 === 0;
    const ox = w * 0.5,
      oy = h * 0.687,
      R = Math.hypot(w * 0.33, h * 0.49);
    const moving = !reduced.matches && (wet > 0 || dirty);
    const phase = moving ? clamp01((stage - 2.15) / 1.27) : 0;
    const angle = left + span * (1 - Math.cos(2 * Math.PI * phase)) * 0.5;
    c.save();
    c.fillStyle = "rgba(184,215,234," + (0.04 + wet * 0.09) + ")";
    c.fillRect(0, 0, w, h * 0.76);
    if (!reduced.matches) {
      // Flakes expand away from the vanishing point. Wind, fall and approach
      // use independent clocks so changing precipitation never teleports them.
      for (let i = 0; i < 110 && rain > 0; i++) {
        const p = (rand(i) + time * (1 + rand(i + 320))) % 1;
        c.globalAlpha = rain * (0.18 + 0.56 * rand(i + 6));
        c.fillStyle = "#d0eaff";
        c.beginPath();
        c.ellipse(
          w * (rand(i + 180) * 1.2 - p * 0.2),
          h * (0.08 + p * 0.66),
          0.55,
          h * (0.008 + 0.022 * p),
          0.25,
          0,
          7,
        );
        c.fill();
      }
      for (let i = 0; i < 290 && snow > 0; i++) {
        const p = (rand(i + 810) + time * (0.32 + rand(i + 360) * 0.58)) % 1;
        const z = 0.21 / (1.13 - p);
        const spin = i + time * (1.7 + rand(i) * 2);
        const X =
          w *
          (0.5 +
            z *
              ((rand(i + 180) - 0.5) * 2.25 +
                0.09 * Math.sin(spin * 0.55) -
                0.13));
        const Y =
          h *
          (0.32 +
            z *
              ((rand(i + 410) - 0.58) * 1.45 +
                p * 0.27 +
                0.036 * Math.sin(spin)));
        if (X < 0 || X > w || Y < 0 || Y > oy) continue;
        const r = ((0.32 + z * (1.2 + rand(i + 320) * 4)) * w) / 370;
        c.globalAlpha =
          snow *
          clamp01(p * 7) *
          clamp01((1 - p) * 9) *
          (0.46 + 0.5 * rand(i + 62));
        c.fillStyle = i % 3 ? "#edf7ff" : "#accce5";
        c.beginPath();
        c.ellipse(
          X,
          Y,
          r * (0.56 + 0.27 * Math.cos(spin)),
          r * 1.28,
          Math.atan2(Y - h * 0.29, X - ox) + 1.57,
          0,
          7,
        );
        c.fill();
        if (r > 1.35) {
          c.globalAlpha *= 0.25;
          c.beginPath();
          c.arc(X, Y, r * 1.8, 0, 7);
          c.fill();
          c.beginPath();
          c.ellipse(
            X + r * Math.sin(spin),
            Y + r * 0.5,
            r * 0.66,
            r * 0.86,
            spin,
            0,
            7,
          );
          c.fill();
        }
      }
      c.globalAlpha = 1;
      const returnAge = stage < 1.15 ? stage + period - 3.42 : stage - 3.42;
      const fading = pass > 0 && stage < 1.15;
      const wiping = phase > 0 && phase < 1;
      if (wiping || phase === 1 || fading) {
        const residue = fading ? pass % 2 === 1 || wet > 0 : moving;
        if (residue) {
          const end = phase > 0 && phase < 0.5 ? angle : left + span;
          const opacity = clamp01(
            1 - Math.max(0, returnAge) / (1.2 * residueLife),
          );
          film.drawImage(c.canvas, 0, 0, fog.width, fog.height);
          c.save();
          c.beginPath();
          c.moveTo(ox, oy);
          c.arc(ox, oy, R, left, end);
          c.closePath();
          c.clip();
          c.globalAlpha = opacity * (wiping ? 0.78 : 0.62);
          c.drawImage(fog, 0, 0, w, c.canvas.height / c.getTransform().d);
          c.globalAlpha = opacity * 0.24;
          c.fillStyle = "#d1e1e0";
          c.fillRect(0, 0, w, oy);
          for (let i = 0; i < 96; i++) {
            c.globalAlpha = opacity * (0.03 + 0.17 * rand(i + 98));
            c.strokeStyle = i % 3 ? "#f5f8f2" : "#465961";
            c.lineWidth = 0.4 + rand(i + 190) * 2.3;
            const start = left + rand(i) * 0.82;
            c.beginPath();
            c.arc(
              ox,
              oy,
              R * (0.2 + rand(i + 80) * 0.79),
              start,
              start + 0.3 + rand(i + 72),
            );
            c.stroke();
          }
          c.restore();
        }
      }
      // For each deposit, solve when the outward blade first reaches it.
      // The load rolls up along the blade, then thins on its return stroke.
      function deposit(X, Y, r, kind, key, alpha) {
        const d = Math.hypot(X - ox, Y - oy),
          bearing = Math.atan2(Y - oy, X - ox);
        const swept = d < R && bearing >= left && bearing <= left + span;
        if (swept && pass > 0 && stage < 1.2)
          alpha *= clamp01((stage - 0.12 - rand(key) * 0.85) * 3);
        if (alpha <= 0.005) return;
        if (swept && phase > 0 && (phase >= 0.5 || angle >= bearing)) {
          const contact =
            Math.acos(1 - (2 * (bearing - left)) / span) / (2 * Math.PI);
          const drag = phase - contact;
          const forward = phase < 0.5;
          const dist = Math.min(R, d + drag * R * (0.04 + 0.13 * rand(key)));
          const front =
            angle + ((forward ? 1 : -1) * (4 + r * 0.54)) / Math.max(15, dist);
          const from = forward
            ? Math.max(bearing, angle - 0.48)
            : Math.min(left + span, angle + 0.38);
          const opacity =
            alpha * (forward ? 1 : 0.46) * clamp01((1 - phase) * 6);
          c.globalAlpha =
            opacity * (kind === 2 ? 0.14 : kind === 3 ? 0.17 : 0.26);
          c.strokeStyle =
            kind === 3
              ? "#715c34"
              : kind === 2
                ? "#f9f5dd"
                : kind === 1
                  ? "#d9eeff"
                  : "#b2d9e9";
          c.lineWidth = Math.max(0.6, r * (kind >= 2 ? 0.68 : 0.63));
          c.beginPath();
          c.arc(ox, oy, dist, from, angle, !forward);
          c.stroke();
          X = ox + dist * Math.cos(front);
          Y = oy + dist * Math.sin(front);
          alpha = opacity;
          r *= forward ? 0.88 : 0.59;
        }
        c.globalAlpha = alpha;
        if (kind === 0) {
          c.beginPath();
          c.ellipse(X, Y, r, r * 1.46, 0, 0, 7);
          c.fillStyle = "#05223773";
          c.fill();
          c.strokeStyle = "#e2faffc2";
          c.lineWidth = 0.68;
          c.beginPath();
          c.arc(X, Y, r, 0.25, 2.3);
          c.stroke();
        } else {
          c.fillStyle =
            kind === 3
              ? key % 2
                ? "#443b23"
                : "#716439"
              : kind === 2
                ? key % 3
                  ? "#f5f1da"
                  : "#d7d5c3"
                : "#def2ff";
          c.beginPath();
          c.ellipse(X, Y, r, r * (0.54 + rand(key) * 0.84), key, 0, 7);
          c.fill();
          c.strokeStyle = kind === 1 ? "#d5eaff45" : "#ffffff88";
          c.lineWidth = 0.65;
          c.beginPath();
          c.arc(X, Y, r * 0.74, 3.65, 4.86);
          c.stroke();
        }
      }
      for (let i = 0; i < 174 && wet > 0; i++) {
        const X = w * rand(i + 23),
          Y = h * ((rand(i + 37) + time * 0.014 * (1 + rand(i))) % 0.76);
        const r = 0.65 + rand(i) * 2.45;
        const melt = (rand(i + 90) + time * 0.32) % 1;
        const frost = snow > rain && melt < 0.63;
        deposit(
          X,
          Y,
          r * (frost ? 1.21 - melt : 1),
          frost ? 1 : 0,
          i,
          wet * residueLife * (frost ? 0.72 - melt * 0.65 : 0.71),
        );
        if (frost && r > 1.65) {
          for (let j = 0; j < 4; j++) {
            const u = i + j * 2.4;
            deposit(
              X + r * Math.sin(u),
              Y + r * Math.cos(u),
              r * 0.53,
              1,
              i + j,
              wet * (0.52 - melt * 0.54),
            );
          }
        }
      }
      if (dirty && stage > 1.31 && stage < 1.31 + 2.29 * residueLife) {
        const age = stage - 1.31;
        const X = w * (0.5 + 0.095 * Math.sin(pass * 2)),
          Y = h * (0.337 + 0.016 * age);
        const impact = clamp01(age * 14);
        for (let i = 0; i < 92; i++) {
          const core = i >= 76;
          const spread = rand(i + 73) ** 1.8 * (core ? 0.28 : 1);
          const u = X + Math.cos(i) * w * 0.177 * spread * impact;
          const v = Y + Math.sin(i) * h * 0.117 * spread * impact;
          const size =
            impact * (0.8 + w * (core ? 0.016 : 0.027) * (1 - spread) ** 2);
          deposit(u, v, size, core ? 3 : 2, i, 0.93);
          if (i % 11 === 0)
            for (let k = 1; k <= 5; k++)
              deposit(
                u,
                v + k * age * size * 0.64,
                size * (k === 5 ? 0.37 : 0.26),
                2,
                i + k,
                0.68,
              );
        }
      }
    }
    c.globalAlpha = 1;
    c.save();
    c.translate(ox, oy);
    c.rotate(angle);
    if (parts[1] === 5) {
      c.fillStyle = "#171f24";
      c.fillRect(R * 0.31, 5, R * 0.69, 3);
    }
    c.lineCap = "round";
    for (const [start, end, width, col] of [
      [0, 0.92, 5, "#080e14"],
      [0.31, 1, 7, "#10151a"],
      [0, 0.95, 1, "#97a0a5"],
    ]) {
      c.beginPath();
      c.moveTo(R * start, 0);
      c.lineTo(R * end, 0);
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    }
    c.restore();
    c.restore();
  }
  return {
    stats,
    draw,
    get inside() {
      return inside;
    },
  };
})();
