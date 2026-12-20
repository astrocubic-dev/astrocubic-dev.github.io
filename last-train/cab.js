// The two windows share the same interpolated position and compass heading.
window.TrainView = (() => {
  const ko =
    document.documentElement.lang === "ko" ||
    navigator.language.startsWith("ko");
  let inside = false;
  try {
    inside = localStorage.getItem("train.cab") === "1";
  } catch {}
  const interior = new Image();
  const landscape = new Image();
  if (inside) interior.src = "../arcade/cinema/cab.webp";
  function label() {
    return inside ? (ko ? "외부" : "CHASE") : ko ? "운전실" : "CAB";
  }
  function stats(el, a) {
    if (!el.querySelector("button")) {
      el.innerHTML =
        '<span><b></b> <i></i>  <em></em>  <em></em></span><button type="button"></button>';
      const button = el.lastElementChild;
      button.textContent = label();
      button.onclick = () => {
        inside = !inside;
        button.textContent = label();
        try {
          localStorage.setItem("train.cab", +inside);
        } catch {}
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
    windowView(w, h, false);
    const beam = c.createRadialGradient(
      w / 2,
      h * 0.65,
      0,
      w / 2,
      h * 0.65,
      h * 0.39,
    );
    beam.addColorStop(0, "#ffe0a535");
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
      glass(c, w, h, time, a.seed);
      const reflection = w * (0.5 + 0.26 * Math.sin((relative * Math.PI) / 2));
      // Preserve the panel's proportions across tall phones and landscape.
      const panelH = Math.min(h * 0.325, w * 0.39);
      const panelTop = h - panelH;
      if (interior.naturalWidth) {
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
        c.translate(X, 149);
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
      dial(903, a.brakes / 3, "BRK");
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
  function glass(c, w, h, time, seed) {
    const n = String(seed).charCodeAt(0) || 1;
    const rand = (i) => {
      const v = Math.sin(i * 17.23 + n) * 43758.54;
      return v - Math.floor(v);
    };
    const cycle = time % 24;
    const rain = Math.max(0, Math.min(1, 8 - cycle, cycle + 0.15));
    const snow = Math.max(0, Math.min(1, cycle - 7, 16 - cycle));
    const wet = Math.max(rain, snow);
    const stage = time % 3.6;
    const wipe = Math.min(1, Math.max(0, (stage - 2.15) / 1.27));
    const f = (1 - Math.cos(2 * Math.PI * wipe)) * 0.5;
    const angle = -2.36 + f * 1.58;
    const radius = Math.hypot(w * 0.33, h * 0.49);
    c.save();
    c.fillStyle = "rgba(184,215,234," + (0.04 + wet * 0.12) + ")";
    c.fillRect(0, 0, w, h * 0.76);
    if (!reduced.matches) {
      for (let i = 0; i < 108 && wet > 0; i++) {
        const p =
          (rand(i) +
            time * (rain * 1.45 + snow * 0.39) * (0.45 + rand(i + 320))) %
          1;
        const X = w * (0.5 + (rand(i + 180) - 0.5) * (1 + p * 0.6) - p * 0.1);
        const Y = h * (0.08 + p * 0.7);
        c.fillStyle = "rgba(239,249,255," + (0.26 + rand(i) * 0.6) * wet + ")";
        c.beginPath();
        if (snow > rain)
          c.arc(X + w * 0.025 * Math.sin(i + time * 3), Y, 1 + p * 1.4, 0, 7);
        else c.ellipse(X, Y, 0.55, h * (0.008 + 0.022 * p), 0.25, 0, 7);
        c.fill();
      }
      // Mask the swept sector, with water rebuilding after each pass.
      c.save();
      if (stage < 0.95 || wipe > 0) {
        c.beginPath();
        c.rect(0, 0, w, h);
        c.moveTo(w * 0.5, h * 0.687);
        c.arc(
          w * 0.5,
          h * 0.687,
          radius,
          -2.36,
          wipe > 0 && wipe < 0.5 ? angle : -0.78,
        );
        c.closePath();
        c.clip("evenodd");
      }
      c.globalAlpha = wet;
      for (let i = 0; i < 150 && wet > 0; i++) {
        const X = w * rand(i + 23),
          Y = h * ((rand(i + 37) + time * 0.014 * (1 + rand(i))) % 0.76);
        const r = 0.7 + rand(i) * 2.5;
        c.beginPath();
        c.ellipse(X, Y, r, r * (1 + rain * 0.6), 0, 0, 7);
        c.fillStyle = rain > snow ? "#06203b61" : "#ecf6ffb3";
        c.fill();
        c.strokeStyle = "#dffaffaf";
        c.lineWidth = 0.7;
        c.beginPath();
        c.arc(X, Y, r, 0.25, 2.3);
        c.stroke();
      }
      c.globalAlpha = 1;
      if (stage > 1.31 && time % 7.2 < 3.6) {
        const age = stage - 1.31;
        const X = w * (0.5 + 0.095 * Math.sin(Math.floor(time / 7.2) * 4)),
          Y = h * (0.337 + 0.031 * age);
        c.globalAlpha = Math.min(
          0.91,
          age * 12,
          Math.max(0, (2.95 - stage) * 4),
        );
        for (let i = 0; i < 52; i++) {
          const r = rand(i + 73),
            u = X + Math.cos(i) * w * 0.17 * r,
            v = Y + Math.sin(i) * h * 0.12 * r;
          const size = (1 - r) ** 2 * w * 0.043 + 0.6;
          const mud = c.createRadialGradient(u, v, 0, u, v, size * 1.25);
          mud.addColorStop(0, "#1d1410ef");
          mud.addColorStop(0.7, "#402915da");
          mud.addColorStop(1, "#a6824d25");
          c.fillStyle = mud;
          c.beginPath();
          c.ellipse(u, v, size, size * (0.65 + age * 0.43), i, 0, 7);
          c.fill();
          c.strokeStyle = "#ffdca15c";
          c.lineWidth = 0.68;
          c.beginPath();
          c.arc(u, v, size * 0.75, 3.9, 4.7);
          c.stroke();
        }
      }
      c.restore();
    }
    c.save();
    c.translate(w * 0.5, h * 0.687);
    c.rotate(reduced.matches || (!wet && time % 7.2 >= 3.6) ? -2.36 : angle);
    c.lineCap = "round";
    for (const [start, end, width, col] of [
      [0, 0.92, 5, "#080e14"],
      [0.31, 1, 7, "#10151a"],
      [0, 0.95, 1, "#97a0a5"],
    ]) {
      c.beginPath();
      c.moveTo(radius * start, 0);
      c.lineTo(radius * end, 0);
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    }
    c.restore();
    c.restore();
  }
  return { stats, draw };
})();
