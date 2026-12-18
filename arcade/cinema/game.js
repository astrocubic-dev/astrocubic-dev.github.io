// Read-only presentation for LAST TRAIN, CUT THE SKY and ASCII DROP.
window.ArcadeCinema = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const train = document.body.classList.contains("last-train");
  const gridGame = train || document.body.classList.contains("cut-the-sky");
  const sheet = new Image();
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
      for (let n = 0; n < 24; n++) {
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
          (box.left + (box.width * (n + 0.5)) / 24) +
          "px;top:" +
          (box.top + (box.height * (row + 0.5)) / 20) +
          "px";
        document.body.append(el);
        const x = (Math.random() - 0.5) * 160,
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
  function viaduct(c, x, y, X, w) {
    const grad = c.createLinearGradient(0, y, 0, y + w * 4);
    grad.addColorStop(0, "#715141");
    grad.addColorStop(0.25, "#30262a");
    grad.addColorStop(1, "#090b1800");
    const gap = (X - x) / 3;
    for (let i = 0; i < 3; i++) {
      const a = x + gap * i,
        b = a + gap;
      c.beginPath();
      c.moveTo(a, y);
      c.lineTo(b, y);
      c.lineTo(b, y + 4 * w);
      c.lineTo(b - w * 0.2, y + 4 * w);
      c.bezierCurveTo(b, y - w * 0.04, a, y - w * 0.04, a + w * 0.2, y + w * 4);
      c.lineTo(a, y + w * 4);
      c.closePath();
      c.fillStyle = grad;
      c.fill();
      halo(c, a, y + w, w, gold, 0.32);
    }
  }
  function rails(v, now) {
    const { c, w, h, run: a, tiles, effect } = v,
      s = Math.min(w / 24, h / 29);
    const at = (x, y) => [
      w / 2 + (((x - 12) * w) / 23) * (0.81 + y * 0.009),
      h * (0.115 + 0.033 * y + 0.00018 * y * y),
    ];
    const xy = (i) => at(i % 25, Math.floor(i / 25));
    if (
      !v.bridge ||
      v.bridge.width !== c.canvas.width ||
      v.bridge.height !== c.canvas.height
    ) {
      const bg = (v.bridge = document.createElement("canvas"));
      bg.width = c.canvas.width;
      bg.height = c.canvas.height;
      const b = bg.getContext("2d");
      b.scale(bg.width / w, bg.height / h);
      for (let j = 2; j <= 22; j += 5) {
        const [x, y] = at(2, j),
          [X] = at(22, j),
          size = s * (0.7 + j * 0.016);
        viaduct(b, x, y, X, size);
        for (let i = 2; i <= 22; i += 5)
          if (j > 2) railway(b, ...at(i, j - 5), ...at(i, j), size);
        railway(b, x, y, X, y, size);
      }
    }
    c.drawImage(v.bridge, 0, 0, w, h);
    const [j, dirs, bad] = a.choices(),
      dir = dirs[a.turn];
    for (const [i, n] of Object.entries(a.stops)) {
      if (n < 0 || a.body.includes(+i)) continue;
      const [x, y] = xy(+i);
      sign(c, n || "A", x, y, n ? gold : "#73ffd5", s * 0.87, true);
    }
    for (let i = 0; i < 625; i++)
      if (tiles[i][1] === "del") halo(c, ...xy(i), s, ice, 0.85);
    const time = reduced.matches ? 0 : now / 1000;
    for (let i = a.body.length - 1; i >= 0; i--) {
      const p = a.body[i],
        d = i ? Arcade.D.indexOf(a.body[i - 1] - p) : a.dir;
      const [endX, endY] = xy(p),
        [startX, startY] = xy(v.previous?.[i] ?? p);
      const blend = reduced.matches ? 1 : Math.min(1, (now - v.changed) / 95);
      const x = startX + (endX - startX) * blend,
        y = startY + (endY - startY) * blend;
      const len =
        d % 2 ? (w / 23) * (0.81 + Math.floor(p / 25) * 0.009) : h * 0.04;
      const yaw = d < 0 ? a.dir : d;
      icon(c, i ? 1 : 0, x, y, yaw, s * 4.1, len * (i ? 1.1 : 1.58), gold);
      if (i === 0) {
        c.save();
        c.translate(x, y);
        c.rotate((yaw * Math.PI) / 2);
        halo(c, 0, -len * 0.62, s * 1.55, gold, 0.92);
        halo(c, 0, -len * 0.55, s * 0.38, "#fff4ce");
        for (let k = 0; k < 10; k++) {
          const z = (time * 0.85 + k * 0.1) % 1;
          halo(
            c,
            Math.sin(z * 6) * s * 0.5,
            z * s * 3,
            s * (0.28 + z),
            "#bcd0eb",
            0.32 * (1 - z),
          );
        }
        c.restore();
      }
    }
    const [jx, jy] = xy(j),
      [tx, ty] = xy(j + Arcade.D[dir]);
    const danger = dir === bad;
    if (bad >= 0) sign(c, "×", ...xy(j + Arcade.D[bad]), red, s * 1.6);
    const ratio = danger ? 0.43 : 0.83;
    sign(
      c,
      "↑→↓←"[dir],
      jx + (tx - jx) * ratio,
      jy + (ty - jy) * ratio,
      danger ? "#ffb770" : ice,
      s * 1.57,
    );
    if (effect)
      burst(c, ...at(effect.x, effect.y), (a.t - effect.t) / 7, gold, s);
  }
  function star(c, x, y, s, col) {
    halo(c, x, y, s * 2, col, 0.68);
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
    for (let i = 0; i < 625; i++) {
      const id = a.land[i];
      if (!id) continue;
      const x = (i % 25) * dx,
        y = Math.floor(i / 25) * dy,
        col = color(id);
      c.fillStyle = col + ["53", "69", "48", "57"][(i * 13) % 4];
      c.fillRect(x, y, dx + 0.4, dy + 0.4);
      c.strokeStyle = col + "60";
      c.lineWidth = 0.65;
      c.strokeRect(x + 1, y + 1, dx - 2, dy - 2);
      const edge = (j, X, Y, u, r) => {
        if (a.land[j] === id) return;
        line(c, X, Y, u, r, col + "42", 6);
        line(c, X, Y, u, r, col, 2);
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
      );
    }
    for (const [id, p] of a.players.entries()) {
      const col = color(id + 1),
        [x, y] = center(p.p);
      c.save();
      c.lineJoin = "round";
      c.lineCap = "round";
      if (p.line.length) {
        c.beginPath();
        c.moveTo(...center(p.home));
        for (const j of p.line) c.lineTo(...center(j));
        for (const [width, tint] of [
          [s * 0.72, col + "38"],
          [s * 0.31, col],
          [1.5, "white"],
        ]) {
          c.strokeStyle = tint;
          c.lineWidth = width;
          c.stroke();
        }
      }
      if (p.cooldown > a.t - 1)
        burst(c, x, y, (a.t + 62 - p.cooldown) / 8, col, s * 1.3);
      c.translate(x, y);
      c.rotate((p.d * Math.PI) / 2);
      halo(c, 0, s * 0.8, s * 1.4, col, 0.7);
      line(c, 0, s * 0.6, 0, s * (1.5 + 0.24 * Math.sin(t * 19)), col, 3);
      icon(c, id === side ? 2 : 3, 0, 0, 0, s * 2.1, s * 2.18, col);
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
        c.fillStyle = (ch === "#" ? ice : rose) + "88";
        c.fillRect(x - dx / 2, y - dy / 2, dx - 1, dy - 1);
      } else if (ch === "@" || ch === "&")
        icon(
          c,
          ch === "@" ? 2 : 3,
          x,
          y,
          ch === "@" ? 1 : 3,
          s * 1.5,
          s * 1.7,
          ch === "@" ? ice : rose,
        );
      else if (ch === "*") star(c, x, y, s * 0.54, gold);
      else if (ch === "+") {
        c.fillStyle = ice;
        c.fillRect(x - s * 0.34, y - s * 0.34, s * 0.68, s * 0.68);
      } else if (ch !== " ") sign(c, ch, x, y, ice, s);
    }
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
      v.previous = v.positions;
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
