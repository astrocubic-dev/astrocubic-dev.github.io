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
      HushMotion.load();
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
 float luminance=(.16+.012*sin(time*5.))*exp(-d*d*.68)+wave.w*ring*.42;
 vec3 rgb=vec3(.12,1.,.54)*luminance+vec3(.42,.67,.87)*(.08+ray*.085)*mist;
 rgb+=vec3(1.,.04,.01)*source.w*smoothstep(.24,.52,abs(p.x/space.x-.5))*(.17+.065*sin(time*5.));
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
      if (!key && !tiles[i][3] && ch !== "·") continue;
      c.globalAlpha = key ? 1 : Math.max(0.23, a);
      c.fillStyle = key || (tiles[i][3] === "floor" ? "#e8d7b0" : "#225354");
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
    let dx = demo ? w / cols : Math.min(w / 8.5, h / 7),
      dy = demo ? h / (rows + 2) : dx * 0.94;
    const progress =
      demo || reduced.matches
        ? 1
        : clamp((now - view.since) / (view.speed ? 96 : 142), 0, 1);
    const fx = demo ? x : view.fromX + (x - view.fromX) * progress,
      fy = demo ? y : view.fromY + (y - view.fromY) * progress;
    view.lastX = fx;
    view.lastY = fy;
    const ox = demo
      ? 0
      : clamp(w / 2 - (fx + 0.5) * dx, w - cols * dx - dx, dx);
    const oy = demo
      ? dy * 0.5
      : clamp(h * 0.55 - (fy + 0.5) * dy, h - rows * dy - dy * 1.55, dy * 1.55);
    let px = ox + (fx + 0.5) * dx,
      py = oy + (fy + 0.5) * dy;
    const project = !demo && HushValley.draw(view, ruins, fx, fy, w, h, time);
    if (project) {
      c.clearRect(0, 0, w, h);
      [px, py, dx] = project(fx, fy);
      dy = dx * 0.69466;
      py -= dx * 0.32;
      if (!view.forest) {
        view.el.style.background =
          "linear-gradient(#02152596,#010916ac),url(./ruins.webp) 100% 100%/210% 215%";
        view.forest = true;
      }
      for (let i = 0; i < tiles.length; i++) {
        if (tiles[i][3] !== "floor") continue;
        const [u, v, s] = project(i % cols, Math.floor(i / cols));
        if (u < -s || u > w + s || v < -s || v > h + s) continue;
        c.save();
        c.translate(u, v);
        c.transform(0.95, 0.215, -0.31, 0.66, 0, 0);
        c.globalAlpha = tiles[i][2];
        HushMotion.terrain(c, i, -s * 0.5, -s * 0.5, s, s, time);
        c.restore();
      }
    } else {
      c.fillStyle = "#020b11";
      c.fillRect(0, 0, w, h);
      // Distant canopy is decorative and independent of unexplored geometry.
      c.globalAlpha = 0.16;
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
      // Keep the footprint exact. Only a visible floor can define a wall edge.
      const floors = (i) =>
        demo
          ? tiles[i] &&
            tiles[i][0] !== "#" &&
            i % cols > 0 &&
            i % cols < cols - 1 &&
            i >= cols &&
            i < cols * (rows - 1)
          : tiles[i]?.[3] === "floor";
      for (let j = Math.floor(-oy / dy) - 1; j <= (h - oy) / dy + 1; j++) {
        for (let i = 0; i < cols; i++) {
          const pos = j * cols + i,
            left = ox + i * dx,
            top = oy + j * dy;
          if (left > w || left + dx < 0 || j < 0 || j >= rows) continue;
          const [ch, , a = 1, type] = tiles[pos];
          const floor = floors(pos),
            memory = ch === "·";
          if (!floor && type !== "wall" && ch !== "#" && !memory) continue;
          const seed = i * 137 + j * 59,
            sx = 8 + (seed % 330),
            sy = 8 + ((seed * 17) % 330);
          const u = i > 0 && floors(pos - 1),
            r = i + 1 < cols && floors(pos + 1);
          const above = floors(pos - cols),
            below = floors(pos + cols);
          c.save();
          c.translate(left, top);
          c.globalAlpha = memory ? 0.19 : Math.pow(a, 0.74);
          if (floor) {
            // Joined flagstones read as a continuous walkable ribbon.
            c.fillStyle = "#918978";
            c.fillRect(0, 0, dx + 0.7, dy + 0.7);
            c.save();
            c.globalAlpha *= 0.49;
            c.drawImage(ruins, sx, sy, 155, 155, 0, 0, dx + 0.5, dy + 0.5);
            c.restore();
            c.fillStyle = ["#f3d4a229", "#ead6b828", "#e6d9c026"][seed % 3];
            c.fillRect(0, 0, dx, dy);
            c.fillStyle = "#e8dcc926";
            c.fillRect(1, 1, dx * 0.94, 1);
            if (seed % 5 === 1) {
              c.strokeStyle = "#18272a47";
              c.lineWidth = 0.75;
              c.beginPath();
              c.moveTo(dx * 0.19, 0);
              c.lineTo(dx * 0.31, dy * 0.21);
              c.lineTo(dx * 0.25, dy * 0.27);
              c.lineTo(dx * 0.41, dy * 0.42);
              c.stroke();
            }
            c.fillStyle = "#14151f39";
            c.fillRect(0, dy - 1, dx, 1);
            c.fillStyle = "#f9e7b628";
            c.fillRect(0, 0, dx, 1);
            if (!demo) HushMotion.terrain(c, pos, 0, 0, dx, dy, time);
            c.fillStyle = "#0c121c53";
            if (!u) c.fillRect(0, 0, dx * 0.075, dy);
            if (!r) c.fillRect(dx * 0.925, 0, dx * 0.075, dy);
            if (!above) c.fillRect(0, 0, dx, dy * 0.11);
            if (!below) c.fillRect(0, dy * 0.93, dx, dy * 0.07);
          } else {
            const rise = below ? dy * 0.34 : 0,
              lip = dy - rise;
            c.drawImage(ruins, 512 + sx, sy, 160, 160, 0, 0, dx + 1, lip + 1);
            c.fillStyle = "#02151daa";
            c.fillRect(0, 0, dx + 1, lip + 1);
            if (below) {
              c.drawImage(ruins, sx, 512 + sy, 160, 96, 0, lip, dx + 1, rise);
              c.fillStyle = "#000714a8";
              c.fillRect(0, lip, dx + 1, rise);
              c.fillStyle = "#01050be0";
              c.fillRect(0, dy - 2, dx, 2);
            }
            c.fillStyle = memory ? "#719595" : "#52887c";
            const rim = Math.max(1, dx * 0.046);
            if (u) c.fillRect(0, 0, rim, lip);
            if (r) c.fillRect(dx - rim, 0, rim, lip);
            if (above) c.fillRect(0, 0, dx, rim);
            if (below) {
              c.fillStyle = "#79b099";
              c.fillRect(0, lip - rim, dx, rim);
              c.fillStyle = "#193d32";
              c.fillRect(dx * 0.42, lip, dx * 0.05, rise);
            }
          }
          c.restore();
        }
      }
      c.globalAlpha = 1;
    }
    const shadow = c.createRadialGradient(px, py, dx * 0.4, px, py, dx * 7);
    shadow.addColorStop(0, "#00121100");
    shadow.addColorStop(1, "#01091699");
    c.fillStyle = shadow;
    c.fillRect(0, 0, w, h);
    halo(
      c,
      px,
      py,
      dx * 2.1,
      "#15ff81",
      view.death ? Math.max(0, 0.26 - (now - view.death) / 1500) : 0.16,
    );
    for (let i = 0; i < tiles.length; i++) {
      const [ch, , alpha = 1] = tiles[i];
      if (!colors[ch] || ch === "@") continue;
      const [cx, cy, local] = project
        ? project(i % cols, Math.floor(i / cols), ch === "k" ? 0.32 : 0.19)
        : [
            ox + ((i % cols) + 0.5) * dx,
            oy + (Math.floor(i / cols) + 0.5) * dy,
            dx,
          ];
      if (cx < -dx || cx > w + dx || cy < -dy || cy > h + dy) continue;
      if (
        ch === "X" &&
        HushMotion.hunter(view, cx, cy, local, alpha, now, project)
      )
        continue;
      sprite(c, ch, cx, cy, local, alpha * (ch === "e" ? 0.48 : 1), time);
    }
    if (!demo)
      HushMotion.ripple(
        view,
        project ? project(x, y)[0] : ox + (x + 0.5) * dx,
        project ? project(x, y)[1] : oy + (y + 0.56) * dy,
        dx,
        now,
      );
    const lamp =
      player >= 0 && HushMotion.traveler(view, px, py, dx, now, halo);
    if (player >= 0 && !lamp) sprite(c, "@", px, py, dx, 1, time, view.dir);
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
    const [ax, ay] = project
      ? project(effect?.x ?? x, effect?.y ?? y)
      : [
          ox + ((effect?.x ?? x) + 0.5) * dx,
          oy + ((effect?.y ?? y) + 0.5) * dy,
        ];
    if (
      !light?.paint(
        w,
        h,
        dx,
        dy,
        lamp?.[0] ?? px,
        lamp?.[1] ?? py,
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
    v.dir = facing(el, run, tiles, cols);
    HushMotion.update(v, run, now);
    if (run && v.player !== run.p) {
      v.fromX = v.lastX ?? v.player % cols;
      v.fromY = v.lastY ?? Math.floor(v.player / cols);
      v.player = run.p;
      v.since = now;
    }

    Object.assign(v, { tiles, cols, rows, run, effect, tick: now });
    paint(v, now);
    if (!run || v.pending || reduced.matches) return;
    function frame(t) {
      if (
        current !== v ||
        !el.isConnected ||
        document.hidden ||
        (run.done && !(t - v.death < 480)) ||
        document.querySelector("dialog[open]") ||
        reduced.matches
      ) {
        v.pending = false;
        return;
      }
      v.slow = clamp((v.slow || 0) + (t - v.check > 27 ? 2 : -0.25), 0, 20);
      v.check = t;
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
