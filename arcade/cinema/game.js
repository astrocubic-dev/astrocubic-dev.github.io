// Read-only presentation for LAST TRAIN, CUT THE SKY and ASCII DROP.
window.ArcadeCinema = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const train = document.body.classList.contains("last-train");
  const gridGame = train || document.body.classList.contains("cut-the-sky");
  const heritage = new Image();
  const fleet = new Image();
  const sheet = new Image(),
    stock = new Image();
  let ready = false,
    loading = false,
    current;
  const enabled = () => document.documentElement.dataset.graphics === "cinema";
  async function load() {
    if (!enabled()) {
      if (document.body.classList.contains("arcade"))
        for (const link of document.querySelectorAll(".card")) link.search = "";
      return;
    }
    if (loading || ready) return;
    if (navigator.serviceWorker)
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage("cache-cinema"))
        .catch(() => {});
    if (document.body.classList.contains("arcade")) {
      for (const link of document.querySelectorAll(".card"))
        link.search = "?view=cinema";
    }
    if (!gridGame) return;
    loading = true;
    try {
      if (train && window.Depot) heritage.src = "./engines.webp";
      if (train) fleet.src = "../arcade/cinema/fleet.webp";
      if (train) stock.src = "../arcade/cinema/rolling-stock.webp";
      sheet.src = "../arcade/cinema/pieces.webp";
      await sheet.decode();
      ready = true;
    } catch {
      /* Standard tile renderer stays available offline. */
    } finally {
      loading = false;
    }
  }
  addEventListener("displaychange", load);
  addEventListener("DOMContentLoaded", load);
  addEventListener("online", load);
  function shatter(board, rows) {
    if (!enabled() || reduced.matches) return;
    const box = board.getBoundingClientRect();
    for (const row of rows)
      for (let n = 0; n < 16; n++) {
        const el = document.createElement("i"),
          size = 4 + Math.random() * 9;
        el.className = "cinema-shard";
        const jewel =
          board.children[row * 10 + (n % 10)]?.style.getPropertyValue(
            "--piece",
          ) || "#70daff";
        el.style.cssText =
          "--jewel:" +
          jewel +
          ";width:" +
          size +
          "px;height:" +
          size * 1.45 +
          "px;left:" +
          (box.left + (box.width * (n + 0.5)) / 16) +
          "px;top:" +
          (box.top + (box.height * (row + 0.5)) / 20) +
          "px";
        document.body.append(el);
        const x = (Math.random() - 0.5) * 115,
          y = 20 + Math.random() * 78;
        el.animate(
          [
            { transform: "translate(0,0)" },
            {
              transform:
                "translate(" + x * 0.5 + "px,-" + y + "px) rotate(160deg)",
              offset: 0.36,
            },
            {
              transform: "translate(" + x + "px,65px) rotate(390deg)",
              opacity: 0,
            },
          ],
          { duration: 450 + Math.random() * 300 },
        ).finished.finally(() => el.remove());
      }
  }
  const gold = "#ffb74f",
    ice = "#35eaff",
    rose = "#ff359f",
    red = "#ff342d";
  function halo(c, x, y, r, color, alpha = 1) {
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = alpha;
    const fill = c.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, color);
    fill.addColorStop(1, color + "00");
    c.fillStyle = fill;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  function line(c, x, y, X, Y, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function icon(c, id, x, y, d, w, h, col) {
    c.save();
    c.translate(x, y);
    c.rotate((d * Math.PI) / 2);
    c.shadowColor = col;
    c.shadowBlur = w * 0.2;
    c.drawImage(
      sheet,
      (id % 2) * 384,
      id < 2 ? 0 : 384,
      384,
      384,
      -w / 2,
      -h / 2,
      w,
      h,
    );
    c.restore();
  }
  function sign(c, ch, x, y, color, size, box = false) {
    c.save();
    c.translate(x, y);
    if (box) {
      c.fillStyle = "#0d121df5";
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.beginPath();
      c.roundRect(-size * 0.69, -size * 0.71, size * 1.38, size * 1.42, 3);
      c.fill();
      c.stroke();
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold " + size + "px monospace";
    c.lineWidth = 3;
    c.strokeStyle = "#080911";
    c.strokeText(ch, 0, 0);
    c.shadowColor = color;
    c.shadowBlur = 5;
    c.fillStyle = color;
    c.fillText(ch, 0, 0);
    c.restore();
  }
  function burst(c, x, y, t, color, s) {
    if (reduced.matches || t < 0 || t > 1) return;
    c.save();
    c.globalAlpha = 1 - t;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        r = s * t * (1 + (i % 5) * 0.45);
      line(
        c,
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        x + Math.cos(a) * (r + 3),
        y + Math.sin(a) * (r + 3),
        i % 2 ? color : "#fff",
        1.5,
      );
    }
    c.restore();
  }
  function railway(c, x, y, X, Y, w) {
    const len = Math.hypot(X - x, Y - y);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(Y - y, X - x));
    c.fillStyle = "#090a10";
    c.fillRect(0, -w * 0.52, len, w * 1.15);
    c.fillStyle = "#5f3924";
    c.fillRect(0, -w * 0.44, len, w * 0.88);
    for (let i = 0; i < len; i += Math.max(3, w * 0.29)) {
      c.fillStyle = "#1c1414";
      c.fillRect(i, -w * 0.43, 2, w * 0.86);
    }
    for (let k of [-1, 1]) {
      line(c, 0, w * 0.32 * k, len, w * 0.32 * k, "#100c13", 2.8);
      line(c, 0, w * 0.32 * k, len, w * 0.32 * k, "#ffcb91", 1.05);
      line(c, 0, w * 0.51 * k, len, w * 0.51 * k, "#b17e54", 0.7);
    }
    c.restore();
  }
  const point = (i) => [i % 25, Math.floor(i / 25)];
  const quarter = Math.PI / 2;
  function routeMap(v, top, j, dir, bad, ghost) {
    const { c, w, h, run: a } = v;
    const size = Math.min(14, (h - top) / 9, w / 22);
    const map = (i) => {
      const [x, y] = point(i);
      return [
        w * (0.12 + 0.038 * (x - 2)),
        top + (h - top) * (0.14 + 0.036 * (y - 2)),
      ];
    };
    c.save();
    const height = h - top;
    const rim = c.createLinearGradient(0, top, w, h);
    ["#6a4627", "#f5ce8d", "#3f2c1e", "#a8794e", "#ecd3a1", "#624525"].forEach(
      (v, i) => rim.addColorStop(i / 5, v),
    );
    c.fillStyle = rim;
    c.fillRect(0, top, w, height);
    const glass = c.createRadialGradient(
      w * 0.44,
      top + height * 0.24,
      0,
      w * 0.5,
      top + height * 0.6,
      w * 0.56,
    );
    glass.addColorStop(0, "#18363e");
    glass.addColorStop(0.7, "#071c24");
    glass.addColorStop(1, "#030910");
    c.beginPath();
    c.roundRect(3, top + 3, w - 6, height - 6, 9);
    c.fillStyle = glass;
    c.fill();
    c.strokeStyle = "#241810";
    c.lineWidth = 2;
    c.stroke();
    for (let u = 10; u < w; u += 10)
      line(c, u, top + 6, u, h - 6, "#90decb12", 0.6);
    for (let v = top + 9; v < h - 6; v += 9)
      line(c, 6, v, w - 6, v, "#90decb13", 0.6);
    for (const u of [w * 0.046, w * 0.954]) {
      for (const v of [top + height * 0.12, top + height * 0.88]) {
        c.fillStyle = rim;
        c.beginPath();
        c.arc(u, v, 3, 0, 7);
        c.fill();
        line(c, u - 2, v - 1, u + 2, v + 1, "#352313", 1);
      }
      for (let i = 0; i <= 16; i++) {
        const v = top + height * (0.24 + i * 0.032);
        line(c, u - 2, v, u + (i % 4 ? 1 : 5), v, "#d8c2908a", 1);
      }
    }
    for (let k = 2; k <= 22; k += 5) {
      for (const [u, v] of [
        [25 * k + 2, 25 * k + 22],
        [50 + k, 550 + k],
      ]) {
        line(c, ...map(u), ...map(v), "#050d14", 4);
        line(c, ...map(u), ...map(v), "#739895", 1.3);
      }
    }
    const head = a.body[0],
      color = dir === bad ? red : ice;
    line(c, ...map(head), ...map(j), color, 2);
    const [x, y] = map(j);
    const [dx, dy] = map(j + Arcade.D[dir] * 5);
    line(c, x, y, dx, dy, color, 2);
    for (const i of ghost) halo(c, ...map(i), size * 0.6, "#bd95ff");
    for (let k = 1; k < a.body.length; k++)
      line(c, ...map(a.body[k - 1]), ...map(a.body[k]), gold, 4);
    for (const [i, n] of Object.entries(a.stops)) {
      const [X, Y] = map(+i);
      c.fillStyle = "#071619";
      c.strokeStyle = n === 0 ? "#6bdeba" : "#987957";
      c.lineWidth = 0.9;
      c.beginPath();
      c.arc(X, Y, size * 0.62, 0, 7);
      c.fill();
      c.stroke();
      if (+i === j) {
        c.strokeStyle = color;
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(X, Y, size * 0.78, 0, Math.PI * 2);
        c.stroke();
      }
      sign(c, n < 0 ? "·" : n || "A", X, Y, n ? gold : "#73ffd5", size);
    }
    if (bad >= 0) sign(c, "×", ...map(j + 2 * Arcade.D[bad]), red, size * 1.45);
    if (dir !== bad)
      sign(c, "↑→↓←"[dir], (x + dx) / 2, (y + dy) / 2, color, size * 1.2);
    halo(c, ...map(head), size * 1.25, color, 0.56);
    sign(c, "▲▶▼◀"[a.dir], ...map(head), "#fff", size * 1.15);
    c.restore();
  }

  function rails(v, now) {
    const { c, w, h, run: a, tiles, effect } = v;
    const top = h * 0.76,
      step = Math.min(w * 0.35, top * 0.273),
      time = reduced.matches ? 0 : now / 1000;
    const t = reduced.matches
      ? 1
      : Math.min(1, Math.max(0, (now - v.changed) / v.duration));
    const position = (k) => {
      const p = point(a.body[k]),
        start = point(v.previous?.[k] ?? a.body[k]);
      return p.map((n, i) => start[i] + t * (n - start[i]));
    };
    const [cx, cy] = position(0);
    // Rotate around the engine via the shorter arc, including north/west turns.
    const turn = ((a.dir - v.heading + 5) % 4) - 1;
    const angle = (v.heading + turn * t * t * (3 - 2 * t)) * quarter;
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    function project(x, y) {
      const u = (x - cx) * cos + (y - cy) * sin,
        z = (x - cx) * sin - (y - cy) * cos;
      const scale = step / (1 + 0.24 * Math.max(-2, z));
      return [w / 2 + scale * u, top * 0.67 - scale * z, scale, z];
    }
    const xy = (i) => project(...point(i)).slice(0, 2);
    const [j, dirs, bad] = a.choices(),
      dir = dirs[a.turn];
    const ghost = [];
    for (let i = 0; i < 625; i++) if (tiles[i][1] === "del") ghost.push(i);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, top);
    c.clip();
    const cab = window.TrainView?.draw(
      c,
      w,
      top,
      cx,
      cy,
      angle,
      a,
      position,
      project,
      stock,
      sign,
      ghost,
      v.duration,
    );
    if (!cab) {
      // Build visible spans of the elevated railway in camera space.
      const spans = [];
      for (let axis = 0; axis < 2; axis++)
        for (let k = 2; k <= 22; k += 5) {
          const at = (s, r = 0) =>
            axis ? project(k + r, s) : project(s, k + r);
          for (let i = 2; i < 22; i++) {
            const [x, y, s, z] = at(i + 0.5);
            if (z < -2 || z > 12 || x < -1.6 * s || x > w + 1.6 * s) continue;
            spans.push({ i, at, z, s });
          }
        }
      spans.sort((a, b) => b.z - a.z);
      for (const { at, i, s, z } of spans) {
        c.globalAlpha = Math.min(1, (12 - z) / 4);
        const [x, y] = at(i),
          [X, Y] = at(i + 1);
        if (Math.min(y, Y) >= 0 && Math.abs(X - x) > s * 0.5) {
          c.save();
          c.transform(X - x, Y - y, 0, s, x, y);
          const stone = c.createLinearGradient(0, 0, 0, 2.4);
          stone.addColorStop(0, "#594a43");
          stone.addColorStop(0.32, "#22232d");
          stone.addColorStop(1, "#11182600");
          c.fillStyle = stone;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(1, 0);
          c.lineTo(1, 2.4);
          c.lineTo(0.89, 2.4);
          c.lineTo(0.89, 0.85);
          c.bezierCurveTo(0.89, 0.22, 0.11, 0.22, 0.11, 0.85);
          c.lineTo(0.11, 2.4);
          c.lineTo(0, 2.4);
          c.fill();
          c.restore();
        }
        for (const [r, color] of [
          [0.3, "#887966"],
          [0.27, "#29252a"],
        ]) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(...at(i - 0.008, -r).slice(0, 2));
          c.lineTo(...at(i + 1.008, -r).slice(0, 2));
          c.lineTo(...at(i + 1.008, r).slice(0, 2));
          c.lineTo(...at(i - 0.008, r).slice(0, 2));
          c.fill();
        }
        for (let m = 0; m < 7; m++) {
          const b = i + m / 7;
          line(
            c,
            ...at(b, -0.225).slice(0, 2),
            ...at(b, 0.225).slice(0, 2),
            m % 2 ? "#624b3f" : "#775d49",
            s * 0.082,
          );
          line(
            c,
            ...at(b, -0.225).slice(0, 2),
            ...at(b, 0.225).slice(0, 2),
            "#bc9c744d",
            s * 0.016,
          );
        }
      }
      for (const { at, i, s, z } of spans) {
        c.globalAlpha = Math.min(1, (12 - z) / 4);
        for (const r of [-0.14, 0.14]) {
          const from = at(i, r).slice(0, 2),
            to = at(i + 1, r).slice(0, 2);
          line(c, ...from, ...to, "#0f141b", s * 0.06);
          line(c, ...from, ...to, r < 0 ? "#deb98b" : "#acc2cc", s * 0.023);
          const [x, y] = at(i + 0.5, r * 1.97);
          halo(c, x, y, s * 0.09, gold, 0.7);
        }
      }
      c.globalAlpha = 1;
      for (const [i, n] of Object.entries(a.stops)) {
        const [x, y, s, z] = project(...point(+i));
        if (n >= 0 && z > 0.55 && z < 10)
          sign(
            c,
            n || "A",
            x,
            y,
            n ? gold : "#73ffd5",
            Math.max(11, s * 0.22),
            true,
          );
      }
      for (const i of ghost) halo(c, ...xy(i), step * 0.24, "#b599ff");
      for (let k = a.body.length - 1; k >= 0; k--) {
        const [x, y, s] = project(...position(k));
        if (y > top + s || x < -s || x > w + s) continue;
        const [X, Y] = k ? project(...position(k - 1)) : [x, y - 1];
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(X - x, y - Y));
        if (!k) {
          const beam = c.createLinearGradient(0, -s * 0.47, 0, -s * 1.7);
          beam.addColorStop(0, "#ffe5afbb");
          beam.addColorStop(1, "#ffd69000");
          c.fillStyle = beam;
          c.beginPath();
          c.moveTo(0, -s * 0.4);
          c.lineTo(-s * 0.43, -s * 1.7);
          c.lineTo(s * 0.43, -s * 1.7);
          c.fill();
        }
        // Axles and coupling follow the actual coach centres, including corners.
        if (k)
          line(c, 0, 0, 0, -Math.hypot(X - x, Y - y), "#ba9e79", s * 0.075);
        for (const sign of [-1, 1])
          for (const r of [-0.31, 0, 0.31]) {
            const offset = reduced.matches
              ? 0
              : Math.sin((a.t / 10 + t) * 6 + r) * 0.026;
            line(
              c,
              s * 0.148 * sign,
              (r - 0.08) * s,
              s * 0.148 * sign,
              (r + 0.08) * s,
              "#241c1c",
              s * 0.062,
            );
            line(
              c,
              s * 0.172 * sign,
              (r + offset) * s,
              s * 0.177 * sign,
              (r + offset + 0.045) * s,
              "#d4b486",
              s * 0.028,
            );
          }
        if (stock.naturalWidth) {
          c.shadowBlur = 12;
          c.shadowColor = "#000";
          c.shadowOffsetX = 5;
          const engine = (window.Journey?.engine || 0) - 1;
          const historic =
            a.kit?.engine ?? (engine < 0 ? window.Depot?.selected : undefined);
          if (!k && historic !== undefined && heritage.naturalWidth) {
            c.save();
            const width = historic === 4 ? 0.415 : 0.37;
            c.beginPath();
            c.roundRect((-s * width) / 2, -s * 0.53, s * width, s * 1.06, [
              s * 0.14,
              s * 0.14,
              s * 0.038,
              s * 0.038,
            ]);
            c.clip();
            c.drawImage(
              heritage,
              historic * 307.2 + (historic === 4 ? 32 : 48),
              0,
              historic === 4 ? 244 : 210,
              1024,
              (-s * width) / 2,
              -s * 0.53,
              s * width,
              s * 1.06,
            );
            c.restore();
          } else if (!k && engine >= 0 && fleet.naturalWidth) {
            const unit = fleet.naturalWidth / 3;
            c.drawImage(
              fleet,
              ((engine % 3) + 0.25) * unit,
              Math.floor(engine / 3) * unit,
              unit / 2,
              unit,
              -s * 0.3,
              -s * 0.54,
              s * 0.6,
              s * 1.08,
            );
          } else
            c.drawImage(
              stock,
              k ? 507 : 36,
              0,
              438,
              960,
              -s * 0.293,
              -s * 0.54,
              s * 0.586,
              s * 1.08,
            );
          c.shadowBlur = 0;
          c.shadowOffsetX = 0;
        } else icon(c, k ? 1 : 0, 0, 0, 0, s, s, gold);
        if (!k) {
          halo(c, 0, -s * 0.54, s * 0.31, gold);
          halo(c, 0, -s * 0.54, s * 0.08, "#ffffff");
          for (let m = 0; m < 17; m++) {
            const f = (time * 0.84 + m / 17) % 1;
            halo(
              c,
              s * f * (0.48 + 0.13 * Math.sin(f * 9)),
              s * (f * 1.35 - 0.53),
              s * (0.1 + 0.28 * f),
              "#c3d5e2",
              0.23 * (1 - f),
            );
          }
        }
        c.restore();
      }
      if (effect)
        burst(
          c,
          ...project(effect.x, effect.y).slice(0, 2),
          (a.t - effect.t) / 7,
          gold,
          step * 0.18,
        );
    }
    // Lift the signal above the cab when the locomotive reaches the switch.
    const [jx, jy] = xy(j),
      size = cab
        ? Math.min(23, w * 0.06, top * 0.055)
        : Math.min(29, w * 0.08, top * 0.09);
    const x = cab ? w / 2 : Math.max(size * 2, Math.min(w - size * 2, jx)),
      y = cab ? top * 0.365 : Math.max(size * 2.6, Math.min(top * 0.43, jy));
    for (const d of dirs) {
      const relative = (d - a.dir + 4) % 4;
      const X = x + Math.sin(relative * quarter) * size * 1.55,
        Y = y - Math.cos(relative * quarter) * size * 1.55;
      const color = d === bad ? red : d === dir ? ice : "#acc1d2";
      line(c, x, y, X, Y, color, d === dir ? 3 : 1);
      sign(
        c,
        d === bad && d !== dir ? "×" : "↑→↓←"[relative],
        X,
        Y,
        color,
        d === dir ? size : size * 0.69,
        true,
      );
    }
    if (cab) cab(dir === bad, (dir - a.dir + 4) % 4);
    c.restore();
    routeMap(v, top, j, dir, bad, ghost);
  }
  // Two layers drift across the existing nebula. No drift under reduced motion.
  function stardust(c, w, h, t) {
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 1; i < 225; i++) {
      const depth = ((i % 5) + 1) / 5,
        x = (((i * 0.618034) % 1) * w + t * depth * 2.5) % w,
        y = (((i * i * 0.172183) % 1) * h + t * depth * 1.9) % h;
      c.globalAlpha = (0.32 + 0.13 * Math.sin(i * 51 + t * 1.4)) * depth + 0.12;
      c.fillStyle = i % 3 ? "#abdfff" : "#ffdaae";
      c.fillRect(x, y, 0.42 + depth, 0.42 + depth);
      if (i % 19 === 0) {
        c.fillRect(x - 2, y, 5, 0.6);
        c.fillRect(x, y - 2, 0.6, 5);
      }
    }
    c.restore();
  }
  function vessel(c, x, y, d, s, mine, t) {
    const tint = mine ? ice : rose;
    c.save();
    c.translate(x, y);
    c.rotate((d * Math.PI) / 2);
    halo(c, 0, 0, s * 1.55, tint, 0.34);
    for (const side of [-1, 1]) {
      const X = s * side * 0.35,
        len = s * (2.15 + 0.18 * Math.sin(t * 11 + side));
      const jet = c.createLinearGradient(0, s * 0.56, 0, len);
      jet.addColorStop(0, "#ffffff");
      jet.addColorStop(0.32, tint);
      jet.addColorStop(1, tint + "00");
      c.fillStyle = jet;
      c.beginPath();
      c.moveTo(X - s * 0.15, s * 0.56);
      c.lineTo(X + s * 0.15, s * 0.56);
      c.lineTo(X, len);
      c.fill();
      halo(c, X, s * 0.84, s * 0.49, tint, 0.82);
    }
    c.shadowColor = "#030619";
    c.shadowBlur = 5;
    c.filter = "brightness(1.32) contrast(1.1)";
    icon(c, mine ? 2 : 3, 0, 0, 0, s * 2.72, s * 2.83, tint);
    c.filter = "none";
    c.shadowBlur = 0;
    halo(c, 0, -s * 0.15, s * 0.34, tint, 0.9);
    c.fillStyle = "white";
    c.beginPath();
    c.arc(0, -0.15 * s, s * 0.075, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  function sector(c, x, y, dx, dy, col, i) {
    c.fillStyle = col === ice ? "#00548bc4" : "#86104cc4";
    c.fillRect(x, y, dx + 0.4, dy + 0.4);
    c.fillStyle =
      col + ["13", "1f", "0a", "0a", "11", "0d", "14"][(i * 17) % 7];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + dx, y);
    c.lineTo(x + dx, y + dy);
    c.fill();
    c.fillStyle = col + "40";
    c.fillRect(x, y, dx, 0.65);
    c.fillRect(x, y, 0.65, dy);
    if ((i * 31) % 17 < 3) {
      line(c, x + dx * 0.5, y, x + dx * 0.5, y + dy * 0.35, col + "64", 0.75);
      line(
        c,
        x + dx * 0.5,
        y + dy * 0.35,
        x + dx * 0.75,
        y + dy * 0.55,
        col + "64",
        0.75,
      );
      c.fillStyle = col + "99";
      c.fillRect(x + dx * 0.75 - 1, y + dy * 0.55 - 1, 2, 2);
    }
    c.fillStyle = col + "ad";
    c.fillRect(x - 0.6, y - 0.6, 1.5, 1.5);
  }
  function star(c, x, y, s, col, phase = 0, nova = false) {
    halo(c, x, y, s * 2.25, col, 0.58);
    if (col === rose || nova) {
      c.save();
      c.translate(x, y);
      c.rotate(-0.47);
      c.strokeStyle = col;
      c.lineWidth = 1.15;
      c.beginPath();
      c.ellipse(0, 0, s * 1.39, s * 0.46, 0, 0, 2 * Math.PI);
      c.stroke();
      const angle = phase * 1.8;
      halo(
        c,
        Math.cos(angle) * s * 1.39,
        Math.sin(angle) * s * 0.46,
        s * 0.37,
        "#fff8c4",
        0.95,
      );
      if (nova) {
        c.rotate(1.4);
        c.beginPath();
        c.ellipse(0, 0, s * 1.7, s * 0.52, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.restore();
    }
    halo(c, x, y, s * 0.76, col, 0.8);
    c.fillStyle = "#fffadb";
    c.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4,
        r = j % 2 ? s * 0.28 : s;
      c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
    }
    c.closePath();
    c.fill();
  }
  function sky(v, now) {
    const { w, h, c, run: a, side, effect } = v,
      dx = w / 25,
      dy = h / 25,
      s = Math.min(dx, dy);
    const center = (i) => [
      ((i % 25) + 0.5) * dx,
      (Math.floor(i / 25) + 0.5) * dy,
    ];
    const color = (id) => (id === side + 1 ? ice : rose);
    const t = reduced.matches ? 0 : now * 0.001;
    stardust(c, w, h, t);
    if (!v.lastLand || v.lastRun !== a) {
      v.lastRun = a;
      v.flights = [];
      v.lastLand = a.land.slice();
      v.claims = new Map();
    }
    for (let i = 0; i < 625; i++) {
      const id = a.land[i];
      if (v.lastLand[i] !== id) {
        v.lastLand[i] = id;
        if (!reduced.matches) v.claims.set(i, now);
      }
      if (!id) continue;
      const x = (i % 25) * dx,
        y = Math.floor(i / 25) * dy,
        col = color(id);
      sector(c, x, y, dx, dy, col, i);
      if (v.claims.has(i)) {
        const age = (now - v.claims.get(i)) / 480;
        if (age < 1) {
          c.fillStyle = col + "55";
          c.fillRect(x, y, dx, dy * (1 - age));
        } else v.claims.delete(i);
      }
      const edge = (j, X, Y, u, r) => {
        if (a.land[j] === id) return;
        line(c, X, Y, u, r, col + "21", 10);
        line(c, X, Y, u, r, col + "64", 5);
        line(c, X, Y, u, r, col, 2);
        line(c, X, Y, u, r, "#ffffffc0", 0.7);
      };
      edge(i - 25, x, y, x + dx, y);
      edge(i + 25, x, y + dy, x + dx, y + dy);
      edge(i % 25 ? i - 1 : -1, x, y, x, y + dy);
      edge(i % 25 < 24 ? i + 1 : -1, x + dx, y, x + dx, y + dy);
    }
    for (const [n, value] of Object.entries(a.stars)) {
      if (!value) continue;
      star(
        c,
        ...center(+n),
        s *
          (value === 60 ? 0.94 : value === 15 ? 0.61 : 0.42) *
          (1 + 0.12 * Math.sin(t * 4 + n * 1)),
        value === 15 ? rose : gold,
        t + Number(n),
        value === 60,
      );
    }
    for (const [id, p] of a.players.entries()) {
      const col = color(id + 1),
        position = center(p.p);
      let f = v.flights[id];
      if (!f || f.p !== p.p) {
        const old = f?.p;
        const smooth =
          !reduced.matches &&
          !v.el.closest(".review") &&
          [1, 25].includes(Math.abs(old - p.p));
        f = v.flights[id] = {
          p: p.p,
          start: now,
          origin: smooth ? center(old) : position,
        };
      }
      const u = Math.min(1, (now - f.start) / 130);
      const [x, y] = position.map(
        (z, i) => f.origin[i] + (z - f.origin[i]) * u,
      );

      c.save();
      c.lineJoin = "round";
      c.lineCap = "round";
      if (p.line.length) {
        c.beginPath();
        c.moveTo(...center(p.home));
        for (const j of p.line) if (j !== p.p) c.lineTo(...center(j));
        c.lineTo(x, y);
        for (const [width, tint] of [
          [s * 1.13, col + "15"],
          [s * 0.72, col + "50"],
          [s * 0.31, col],
          [1.5, "white"],
        ]) {
          c.strokeStyle = tint;
          c.lineWidth = width;
          c.stroke();
        }
        if (!reduced.matches) {
          c.setLineDash([s * 0.65, s * 4]);
          c.lineDashOffset = -t * s * 3;
          c.lineWidth = s * 0.18;
          c.strokeStyle = "#ffffffbd";
          c.stroke();
          c.setLineDash([]);
        }
      }
      if (p.cooldown > a.t - 1)
        burst(c, x, y, (a.t + 62 - p.cooldown) / 8, col, s * 1.3);
      if (p.gravity > a.t) {
        c.setLineDash([4, 6]);
        c.lineDashOffset = -t * 20;
        c.strokeStyle = col;
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(x, y, s * 1.65, 0, Math.PI * 2);
        c.stroke();
      }
      vessel(c, x, y, p.d, s, id === side, t);
      c.restore();
    }
    if (effect)
      burst(
        c,
        (effect.x + 0.5) * dx,
        (effect.y + 0.5) * dy,
        (a.t - effect.t) / 7,
        ice,
        s,
      );
  }
  function lesson(v) {
    const { tiles, w, h, c, el } = v,
      dx = w / 27,
      dy = h / 11,
      s = Math.min(dx, dy);
    if (train) {
      railway(c, dx, dy * 3, 26 * dx, dy * 3, s);
      railway(c, dx * 11.5, dy * 3, dx * 11.5, dy * 8, s);
      railway(c, 2 * dx, dy * 8, 26 * dx, dy * 8, s);
    }
    if (!train) stardust(c, w, h, 0);
    const ships = [];
    for (let i = 0; i < tiles.length; i++) {
      const ch = tiles[i][0],
        x = ((i % 27) + 0.5) * dx,
        y = (Math.floor(i / 27) + 1) * dy;
      if (train) {
        if (ch === "@" || ch === "#")
          icon(
            c,
            ch === "@" ? 0 : 1,
            x,
            y,
            i % 27 === 11 && i / 27 > 3 && i / 27 < 7 ? 2 : 1,
            s * 3,
            s * 1.42,
            gold,
          );
        else if (!" =|+".includes(ch))
          sign(
            c,
            ch,
            x,
            y,
            ch === "X" ? red : ">v".includes(ch) ? ice : gold,
            s,
          );
      } else if (ch === "#" || ch === "%") {
        sector(c, x - dx / 2, y - dy / 2, dx, dy, ch === "#" ? ice : rose, i);
      } else if (ch === "@" || ch === "&") {
        const dir =
          ch === "&"
            ? 3
            : tiles[i + 1]?.[0] === "+"
              ? 3
              : tiles[i - 27]?.[0] === "+"
                ? 2
                : 1;
        ships.push([x, y, dir, ch === "@"]);
      } else if (ch === "*") star(c, x, y, s * 0.68, gold);
      else if (ch === "+") {
        for (const off of [-27, -1, 1, 27]) {
          if (!["+", "@"].includes(tiles[i + off]?.[0])) continue;
          const X = x + (Math.abs(off) === 1 ? dx * Math.sign(off) : 0),
            Y = y + (Math.abs(off) === 27 ? dy * Math.sign(off) : 0);
          line(c, x, y, X, Y, ice + "66", 8);
          line(c, x, y, X, Y, ice, 3);
          line(c, x, y, X, Y, "white", 1);
        }
      }
    }
    for (const [x, y, d, mine] of ships) vessel(c, x, y, d, s, mine, 0);
    if (!train) return;
    sign(
      c,
      el.textContent.split("\n").at(-1),
      w / 2,
      h - dy * 0.7,
      "#ffffff",
      14,
    );
  }
  function paint(v, now) {
    const { el, c, run } = v,
      w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(
      2,
      Math.max(devicePixelRatio, 1.5),
      1540 / Math.max(w, h),
    );
    const width = Math.round(w * ratio),
      height = Math.round(h * ratio);
    if (c.canvas.width !== width || c.canvas.height !== height) {
      c.canvas.width = width;
      c.canvas.height = height;
    }
    v.w = w;
    v.h = h;
    c.setTransform(width / w, 0, 0, height / h, 0, 0);
    c.clearRect(0, 0, w, h);
    if (!run) return lesson(v);
    const t = reduced.matches ? 0 : now / 1000;
    for (let i = 0; i < 55; i++) {
      const x = ((i * 93.379) % 1) * w,
        y = ((i * 69.737) % 1) * h;
      if (train)
        halo(
          c,
          x,
          (y + h - ((t * 7) % h)) % h,
          2.7,
          gold,
          0.44 + 0.32 * Math.sin(t * 2 + i),
        );
      else halo(c, x, y, 3, ice, 0.45 + 0.44 * Math.sin(t * 3 + i));
    }
    if (train) rails(v, now);
    else sky(v, now);
  }
  function render(el, tiles, cols, rows, run, effect, side) {
    if (current?.el !== el || !current.c.canvas.isConnected) {
      const canvas = document.createElement("canvas");
      canvas.className = "dot-layer cinema-scene";
      canvas.setAttribute("aria-hidden", "true");
      el.querySelector(".dot-layer")?.remove();
      el.classList.add("dot-host");
      el.append(canvas);
      current = { el, c: canvas.getContext("2d"), last: 0 };
    }
    const v = current;
    if (train && run && v.positions?.[0] !== run.body[0]) {
      v.previous = v.run === run ? v.positions : null;
      v.heading = v.previous ? v.direction : run.dir;
      v.direction = run.dir;
      v.duration = Math.max(90, 100 * (run.next - run.t));
      v.positions = run.body.slice();
      v.changed = performance.now();
    }
    Object.assign(v, { tiles, run, effect, side });
    paint(v, performance.now());
    if (!run || v.pending || reduced.matches) return;
    function frame(now) {
      if (
        v !== current ||
        !el.isConnected ||
        document.hidden ||
        run.done ||
        document.querySelector("dialog[open]") ||
        reduced.matches
      ) {
        v.pending = false;
        return;
      }
      if (now - v.last >= 32) {
        paint(v, now);
        v.last = now;
      }
      requestAnimationFrame(frame);
    }
    v.pending = true;
    requestAnimationFrame(frame);
  }
  return {
    render,
    shatter,
    poster: true,
    get ready() {
      return ready;
    },
  };
})();
