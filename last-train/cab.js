// The two windows share the same interpolated position and compass heading.
window.TrainView = (() => {
  const ko =
    document.documentElement.lang === "ko" ||
    navigator.language.startsWith("ko");
  let inside = false;
  try {
    inside = localStorage.getItem("train.cab") === "1";
  } catch {}
  const landscape = new Image();
  function label() {
    return inside ? (ko ? "외부" : "CHASE") : ko ? "운전실" : "CAB";
  }
  function stats(el, a) {
    if (!el.querySelector("button")) {
      el.innerHTML = '<span></span><button type="button"></button>';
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
    el.firstChild.textContent =
      a.score +
      " ×" +
      a.multi +
      (ko ? "  탑승 " : "  IN ") +
      a.load +
      (ko ? "  구출 " : "  SAVED ") +
      a.saved;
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
  ) {
    if (!inside) {
      panorama(c, w, h, x, y, angle);
      poles(c, project, w, h);
      return false;
    }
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
      const horizon = H * (rear ? 0.17 : 0.32),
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
        strip(-0.28, 0.28, "#614536", 0.09);
        strip(-0.28, 0.28, "#a98055", 0.018);
        for (const r of [-0.16, 0.16]) {
          strip(r - 0.023, r + 0.023, "#080e15");
          strip(r - 0.013, r + 0.01, "#ead6b4");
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
    const metal = c.createLinearGradient(0, 0, 0, h);
    ["#111922", "#675044", "#161e27", "#090f18", "#956c43", "#19232a"].forEach(
      (v, i) => metal.addColorStop([0, 0.08, 0.15, 0.76, 0.8, 1][i], v),
    );
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(w, 0);
        c.scale(-1, 1);
      }
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w * 0.113, 0);
      c.lineTo(w * 0.033, h * 0.72);
      c.lineTo(w * 0.19, h * 0.81);
      c.lineTo(0, h);
      c.closePath();
      c.fillStyle = metal;
      c.fill();
      c.strokeStyle = "#a57d53";
      c.stroke();
      c.restore();
    }
    box(0, 0, w, h * 0.072, 0, metal);
    for (const dx of [0.033, 0.967]) {
      for (const dy of [0.1, 0.25, 0.4, 0.6, 0.8, 0.965]) {
        const r = Math.min(3, w * 0.008);
        box(w * dx - r, h * dy - r, 2 * r, 2 * r, r, "#2c2622", "#ba9669");
      }
    }
    const mw = Math.min(w * 0.57, h * 0.66),
      mh = mw * 0.34,
      mx = (w - mw) / 2,
      my = h * 0.025;
    box(mx - 6, my - 5, mw + 12, mh + 11, 10, "#13171c", "#b99763");
    c.save();
    c.translate(mx, my);
    box(0, 0, mw, mh, 6, "#162534");
    c.clip();
    windowView(mw, mh, true);
    c.fillStyle = "#74cbea20";
    c.fillRect(0, 0, mw, mh);
    c.restore();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 10px monospace";
    c.fillStyle = "#f8d4a0";
    c.fillText(ko ? "후방" : "REAR", mx * 0.5, h * 0.04);
    box(0, h * 0.785, w, h * 0.23, 14, metal, "#d4a868");
    const size = Math.min(h * 0.054, w * 0.075);
    for (const [i, label, val, col] of [
      [0, ko ? "탑승" : "ON BOARD", a.load, "#ffc677"],
      [1, ko ? "구출" : "SAVED", a.saved, "#76ffcf"],
      [2, ko ? "제동" : "BRAKE", a.brakes, "#a1d9ff"],
    ]) {
      const X = (w * (i + 0.5)) / 3;
      box(
        X - w * 0.148,
        h * 0.817,
        w * 0.296,
        h * 0.156,
        6,
        "#071116",
        "#896f52",
      );
      c.fillStyle = col;
      c.font = "bold " + Math.max(10, size * 0.53) + "px sans-serif";
      c.fillText(label, X, h * 0.855);
      c.font = "bold " + size + "px monospace";
      c.fillText(String(val).padStart(2, "0"), X, h * 0.925);
    }
    return true;
  }
  return { stats, draw };
})();
