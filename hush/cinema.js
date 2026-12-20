// HUSH renders a close view plus an overview from the same visible cells as ASCII.
window.HushCinema = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ruins = new Image(),
    actors = new Image(),
    explorer = new Image(),
    moon = new Image();
  let ready = false,
    loading = false;
  async function load() {
    if (
      document.documentElement.dataset.graphics !== "cinema" ||
      ready ||
      loading
    )
      return;
    loading = true;
    if (navigator.serviceWorker && !navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage("cache-cinema"))
        .catch(() => {});
    }
    try {
      moon.src = "./moon.webp";
      ruins.src = "./ruins.webp";
      explorer.src = "./explorer.webp";
      actors.src = "./actors.webp";
      await Promise.all([
        ruins.decode(),
        actors.decode(),
        explorer.decode().catch(() => {}),
      ]);
      ready = true;
    } catch {
      /* The standard pixel grid remains playable when offline. */
    } finally {
      loading = false;
    }
  }
  addEventListener("displaychange", load);
  addEventListener("DOMContentLoaded", load);
  addEventListener("online", load);

  // A shared transparent light pass. Canvas lighting remains available on WebGL loss.
  let light;
  function makeLight() {
    const canvas = document.createElement("canvas");
    canvas.className = "dot-layer cinema-light";
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    });
    if (!gl) return null;
    const program = gl.createProgram();
    function shader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(program, sh);
      gl.deleteShader(sh);
    }
    shader(
      gl.VERTEX_SHADER,
      "attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}",
    );
    shader(
      gl.FRAGMENT_SHADER,
      `precision mediump float;
 uniform vec4 space;
 uniform vec4 source;
 uniform vec4 wave;
 void main(){
 vec2 p=vec2(gl_FragCoord.x,space.y-gl_FragCoord.y)*space.zw;
 float time=source.z;
 float d=length(p-source.xy);
 float pulse=length(p-wave.xy)-wave.z;
 float ring=exp(-abs(pulse)*19.)+.42*exp(-abs(pulse+.46)*24.);
 float mist=.5+.23*sin(p.x*2.+time+sin(p.y*2.))+.24*sin(p.y*3.-time*.62+p.x);
 float ray=pow(.5+.5*cos(p.x*2.4+p.y*1.1+sin(time*.43)),5.);
 float luminance=(.25+.025*sin(time*5.))*exp(-d*d*.68)+wave.w*ring*.69;
 vec3 rgb=vec3(.12,1.,.54)*luminance+vec3(.42,.67,.87)*(.08+ray*.085)*mist;
 rgb+=vec3(1.,.04,.01)*source.w*smoothstep(.24,.52,abs(p.x/space.x-.5))*(.2+.18*sin(time*10.));
 gl_FragColor=vec4(rgb,1.);
 }`,
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const v = gl.getAttribLocation(program, "v");
    gl.enableVertexAttribArray(v);
    gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
    const uniforms = ["space", "source", "wave"].map((k) =>
      gl.getUniformLocation(program, k),
    );
    canvas.style.mixBlendMode = "screen";
    return {
      canvas,
      paint(w, h, dx, dy, x, y, time, danger, px, py, r, alpha) {
        if (gl.isContextLost()) return false;
        const scale = Math.min(1, 720 / Math.max(w, h));
        const width = Math.round(w * scale),
          height = Math.round(h * scale);
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
          gl.viewport(0, 0, width, height);
        }
        gl.uniform4f(
          uniforms[0],
          w / dx,
          height,
          w / width / dx,
          h / height / dy,
        );
        gl.uniform4f(uniforms[1], x / dx, y / dy, time, danger);
        gl.uniform4f(uniforms[2], px / dx, py / dy, r, alpha);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return true;
      },
    };
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const icons = { "@": 0, e: 0, X: 1, k: 2, E: 3 };
  const colors = {
    "@": "#64ffac",
    e: "#70caff",
    X: "#ff3534",
    k: "#ffc341",
    E: "#58fff9",
  };
  function halo(c, x, y, r, color, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = a;
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  // Keep orientation independent of the simulation and replay data.
  const headings = new WeakMap();
  function facing(el, run, tiles, cols) {
    const key = run || el;
    const pos = run ? run.p : tiles.findIndex(([ch]) => ch === "@");
    const previous = headings.get(key);
    if (previous?.pos === pos && previous.steps === run?.steps)
      return previous.dir;
    let dir = previous?.dir ?? (run && run.map[pos + 1] !== " " ? 2 : 1);
    const offsets = [-cols, 1, cols, -1];
    if (run) {
      // Several simulation ticks can occur before a frame is drawn.
      for (let i = run.trail.length - 1; i >= 0; i--) {
        const delta = pos - (run.trail[i - 1]?.[0] ?? 26);
        if (!delta) continue;
        const d = offsets.indexOf(delta);
        if (d >= 0) dir = d;
        break;
      }
    } else if (previous) {
      const d = offsets.indexOf(pos - previous.pos);
      dir = d >= 0 ? d : 1;
    }
    headings.set(key, { pos, dir, steps: run?.steps });
    return dir;
  }
  // Lantern anchors within each square, clockwise from north.
  const lamps = [
    [0.78, 0.43],
    [0.74, 0.45],
    [0.3, 0.5],
    [0.23, 0.45],
  ];
  function sprite(c, ch, x, y, s, alpha, time, dir = 0) {
    const index = icons[ch],
      color = colors[ch];
    c.save();
    c.globalAlpha = alpha;
    const size = s * (ch === "k" ? 0.89 : 1.32);
    y += ch === "k" ? Math.sin(time * 3) * s * 0.06 : -s * 0.24;
    c.fillStyle = "#000a";
    c.beginPath();
    c.ellipse(x, y + size * 0.4, size * 0.41, size * 0.14, 0, 0, Math.PI * 2);
    c.fill();
    halo(c, x, y, size * 0.87, color, 0.52 * alpha);
    c.shadowColor = color;
    c.shadowBlur = s * 0.14;
    const walking = ch === "@" && explorer.naturalWidth > 0;
    const frame = walking ? dir : index;
    const edge = walking ? explorer.naturalWidth / 2 : 384;
    c.drawImage(
      walking ? explorer : actors,
      (frame % 2) * edge,
      Math.floor(frame / 2) * edge,
      edge,
      edge,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
    if (ch === "@") {
      const [lx, ly] = walking ? lamps[dir] : [0.8, 0.47];
      halo(
        c,
        x + size * (lx - 0.5),
        y + size * (ly - 0.5),
        size * 0.19,
        "#9cff41",
        0.78,
      );
    }
    if (ch === "X") halo(c, x, y, size * 0.2, color, 0.63);
    c.restore();
  }
  function overview(c, tiles, w, h, px, py) {
    const u = Math.min(w * 0.21, h * 0.2) / 25;
    c.save();
    c.translate(px > w * 0.58 && py < h * 0.35 ? 12 : w - u * 25 - 12, 12);
    c.fillStyle = "#01090eda";
    c.fillRect(-5, -5, u * 25 + 10, u * 25 + 10);
    c.strokeStyle = "#9ecbb759";
    c.strokeRect(-5, -5, u * 25 + 10, u * 25 + 10);
    for (let i = 0; i < 625; i++) {
      const [ch, , a] = tiles[i],
        key = colors[ch];
      if (!key && ch !== "#" && ch !== "·") continue;
      c.globalAlpha = key ? 1 : Math.max(0.23, a);
      c.fillStyle = key || "#91c9c1";
      const r = key ? u * 0.55 : 0;
      c.fillRect(
        (i % 25) * u - r,
        Math.floor(i / 25) * u - r,
        u + 2 * r,
        u + 2 * r,
      );
    }
    c.restore();
  }
  function paint(view, now) {
    const { el, canvas, c, tiles, cols, rows, run, effect } = view;
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2, 1500 / Math.max(w, h));
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const time = reduced.matches ? 0 : (now / 1000) % 120;
    const demo = !run,
      player = demo ? tiles.findIndex((v) => v[0] === "@") : run.p;
    const x = player % cols,
      y = Math.floor(player / cols);
    const dx = demo ? w / cols : Math.min(w / 8.5, h / 7),
      dy = demo ? h / (rows + 2) : dx * 0.94;
    const progress =
      demo || reduced.matches ? 1 : clamp((now - view.since) / 87, 0, 1);
    const fx = demo ? x : view.fromX + (x - view.fromX) * progress,
      fy = demo ? y : view.fromY + (y - view.fromY) * progress;
    const ox = demo
      ? 0
      : clamp(w / 2 - (fx + 0.5) * dx, w - cols * dx - dx, dx);
    const oy = demo
      ? dy * 0.5
      : clamp(h * 0.55 - (fy + 0.5) * dy, h - rows * dy - dy * 1.55, dy * 1.55);
    const px = ox + (fx + 0.5) * dx,
      py = oy + (fy + 0.5) * dy;
    c.fillStyle = "#020b11";
    c.fillRect(0, 0, w, h);
    // Distant canopy is decorative and independent of unexplored geometry.
    c.globalAlpha = 0.34;
    c.drawImage(ruins, 515, 515, 504, 504, 0, 0, w, h);
    c.globalAlpha = 1;
    if (!demo && moon.naturalWidth && moon.complete) {
      for (const right of [false, true]) {
        const edge = right ? ox + cols * dx : ox;
        if (right ? edge >= w : edge <= 0) continue;
        c.save();
        c.translate(edge, 0);
        if (right) c.scale(-1, 1);
        c.drawImage(moon, 0, 220, 102, 860, -dx, 0, dx, h);
        c.globalCompositeOperation = "screen";
        for (let n = 0; n < 55; n++) {
          c.fillStyle = "rgba(149,225,255," + (0.07 + 0.09 * (n % 3)) + ")";
          c.fillRect(
            -dx * ((n * 0.719) % 1),
            (n * 73 + time * (73 + (n % 8) * 14)) % h,
            0.8,
            2 + (n % 9),
          );
        }
        c.restore();
      }
    }
    const visible = [];
    for (let j = Math.floor(-oy / dy) - 1; j <= (h - oy) / dy + 1; j++) {
      for (let i = Math.floor(-ox / dx) - 1; i <= (w - ox) / dx + 1; i++) {
        const pos = j * cols + i,
          left = ox + i * dx,
          top = oy + j * dy;
        const outside = i < 0 || j < 0 || j >= rows || i >= cols;
        if (outside && (i < 0 || i >= cols)) continue;
        const [ch, cl, a = 1] = outside ? ["", "", 0.67] : tiles[pos];
        const wall = ch === "#",
          memory = ch === "·";
        const seed = Math.abs(i * 137 + j * 59);
        const sx = 8 + (seed % 330),
          sy = 8 + ((seed * 17) % 330);
        const revealed =
          demo ||
          (!outside &&
            (run.seen[pos] >= run.t || Arcade.near(player, pos) < 2));
        c.globalAlpha = outside
          ? 0.61
          : revealed
            ? 0.31 + 0.67 * a
            : memory
              ? 0.18
              : 0.025;
        const tx = outside ? 512 : 0;
        c.drawImage(
          ruins,
          tx + sx,
          (outside ? 512 : 0) + sy,
          160,
          160,
          left,
          top,
          dx + 1,
          dy + 1,
        );
        if (wall || memory)
          visible.push({
            left,
            top,
            sx,
            sy,
            a: memory ? 0.23 : a,
            cl,
            below: tiles[pos + cols]?.[0] === "#",
          });
        else if (revealed && !outside) {
          c.fillStyle = "#628aba38";
          c.fillRect(left, top, dx, dy);
        }
        c.globalAlpha = 1;
      }
    }
    for (const { left, top, sx, sy, a, cl, below } of visible) {
      const rise = dy * 0.45;
      c.globalAlpha = Math.sqrt(a) * (cl === "i" ? 0.78 : 1);
      c.fillStyle = "#000a";
      c.fillRect(left - 1, top - rise, dx + 2, dy + rise + 4);
      c.drawImage(
        ruins,
        sx,
        512 + sy,
        160,
        130,
        left,
        top + dy - rise,
        dx + 1,
        rise + 1,
      );
      c.fillStyle = "#00081264";
      c.fillRect(left, top + dy - rise, dx + 1, rise);
      c.drawImage(
        ruins,
        512 + sx,
        sy,
        160,
        160,
        left,
        top - rise,
        dx + 1,
        dy + 1,
      );
      c.fillStyle = "#88b84336";
      c.fillRect(left, top - rise, dx, dy);
      if (!below) {
        c.fillStyle = "#02090b6b";
        c.fillRect(left, top + dy - rise, dx, 2);
        c.fillStyle = "#03100d99";
        c.fillRect(left, top + dy - rise + 2, 1, rise - 2);
        c.fillStyle = "#caffb9a8";
        c.fillRect(left, top + dy - rise - 1, dx, 1.25);
        const shade = c.createLinearGradient(
          0,
          top + dy - 2,
          0,
          top + dy + dy * 0.27,
        );
        shade.addColorStop(0, "#000810c9");
        shade.addColorStop(1, "#00081000");
        c.fillStyle = shade;
        c.fillRect(left, top + dy - 2, dx, dy * 0.28);
      }
    }
    c.globalAlpha = 1;
    const shadow = c.createRadialGradient(px, py, dx * 0.4, px, py, dx * 7);
    shadow.addColorStop(0, "#00121100");
    shadow.addColorStop(1, "#01091699");
    c.fillStyle = shadow;
    c.fillRect(0, 0, w, h);
    halo(c, px, py, dx * 2.3, "#15ff81", 0.38);
    for (let i = 0; i < tiles.length; i++) {
      const [ch, , alpha = 1] = tiles[i];
      if (!colors[ch] || ch === "@") continue;
      const cx = ox + ((i % cols) + 0.5) * dx,
        cy = oy + (Math.floor(i / cols) + 0.5) * dy;
      if (cx < -dx || cx > w + dx || cy < -dy || cy > h + dy) continue;
      sprite(c, ch, cx, cy, dx, alpha * (ch === "e" ? 0.48 : 1), time);
    }
    if (player >= 0) sprite(c, "@", px, py, dx, 1, time, view.dir);
    if (demo) {
      c.fillStyle = "#031014ed";
      c.fillRect(0, h - dy * 1.5, w, dy * 1.5);
      c.font = "bold 14px monospace";
      c.textAlign = "center";
      c.fillStyle = "#a1ffce";
      c.fillText(el.textContent.split("\n").at(-1), w / 2, h - dy * 0.53);
      return;
    }
    const elapsed = effect
      ? run.t - effect.t + clamp((now - view.tick) / 100, 0, 1)
      : 99;
    const r = elapsed * 0.76,
      alpha = reduced.matches ? 0 : Math.max(0, 1 - r / (effect?.r || 7));
    const ax = ox + ((effect?.x ?? x) + 0.5) * dx,
      ay = oy + ((effect?.y ?? y) + 0.5) * dy;
    if (
      !light?.paint(
        w,
        h,
        dx,
        dy,
        px,
        py,
        time,
        run.danger < 6 && !reduced.matches ? 1 : 0,
        ax,
        ay,
        r,
        alpha,
      ) &&
      alpha
    ) {
      c.strokeStyle = "rgba(90,255,186," + alpha + ")";
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(ax, ay, r * dx, r * dy, 0, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 38; i++) {
      const tx = ((i * 71.3769) % 1) * w + Math.sin(i + time) * 6,
        ty = h - ((i * 89 + time * 6) % h);
      halo(c, tx, ty, 3, "#c3ff88", 0.32 + 0.28 * Math.sin(i + time * 2));
    }
    overview(c, tiles, w, h, px, py);
  }
  let current;
  function render(el, tiles, cols, rows, run, effect) {
    const now = performance.now();
    if (current?.el !== el || !current.canvas.isConnected) {
      const canvas = document.createElement("canvas");
      canvas.className = "dot-layer cinema-scene";
      canvas.setAttribute("aria-hidden", "true");
      el.querySelector(".dot-layer")?.remove();
      el.classList.add("dot-host");
      el.append(canvas);
      if (run) {
        if (light === undefined) {
          try {
            light = makeLight();
          } catch {
            light = null;
          }
        }
        if (light) el.append(light.canvas);
      }
      current = {
        el,
        canvas,
        c: canvas.getContext("2d"),
        last: now,
        since: now,
        fromX: run?.p % cols,
        fromY: Math.floor(run?.p / cols),
        player: run?.p,
      };
    }
    const v = current;
    if (run && v.player !== run.p) {
      v.fromX = v.player % cols;
      v.fromY = Math.floor(v.player / cols);
      v.player = run.p;
      v.since = now;
    }
    v.dir = facing(el, run, tiles, cols);
    Object.assign(v, { tiles, cols, rows, run, effect, tick: now });
    paint(v, now);
    if (!run || v.pending || reduced.matches) return;
    function frame(t) {
      if (
        current !== v ||
        !el.isConnected ||
        document.hidden ||
        run.done ||
        document.querySelector("dialog[open]") ||
        reduced.matches
      ) {
        v.pending = false;
        return;
      }
      if (t - v.last > 32) v.slow = (v.slow || 0) + 1;
      if (t - v.last >= (v.slow > 8 ? 30 : 15)) {
        paint(v, t);
        v.last = t;
      }
      requestAnimationFrame(frame);
    }
    v.pending = true;
    requestAnimationFrame(frame);
  }
  return {
    render,
    facing,
    get ready() {
      return ready;
    },
  };
})();
