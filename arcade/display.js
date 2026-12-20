// The simulation owns all state. This layer consumes only visible tiles.
window.Display = (() => {
  const key = "astrocubic-arcade-display",
    root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const modes = ["ascii", "pixel", "led"];
  const cinema = window.HushCinema || window.ArcadeCinema;
  if (cinema) modes.push("cinema");
  let mode = "ascii";
  try {
    const saved = window.HushCinema && localStorage.getItem(key + "-hush") === "cinema" ? "cinema" : localStorage.getItem(key);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  if (cinema && new URLSearchParams(location.search).get("view") === "cinema") mode = "cinema";
  root.dataset.graphics = mode;
  const strip = document.createElement("div");
  strip.className = "display-switch";
  strip.setAttribute("role", "group");
  strip.setAttribute("aria-label", "Graphics");
  for (const name of modes) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.view = name;
    button.textContent = name.toUpperCase();
    button.onclick = () => {
      if (mode === name) return;
      mode = name;
      root.dataset.graphics = mode;
      try {
        localStorage.setItem(key, mode);
        localStorage.removeItem(key + "-hush");
      } catch {}
      refresh();
      transition();
      window.dispatchEvent(new Event("displaychange"));
      window.dispatchEvent(new Event("resize"));
    };
    strip.append(button);
  }
  // Coordinates use a 300 x 400 portrait, cropped like the atlas in display.css.
  function animateWorld() {
    const layer = document.createElement("canvas");
    layer.className = "world-motion";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
    const c = layer.getContext("2d");
    const train = document.body.classList.contains("last-train");
    const forest = document.body.classList.contains("hush");
    const sky = document.body.classList.contains("cut-the-sky");
    const falls = forest
      ? [[207,113,7,35],[222,156,13,14],[186,182,20,22],[147,212,36,35],[116,274,31,39],[150,340,27,24]]
      : sky ? [[73,205,13,170],[162,214,8,74],[130,118,5,30]]
      : train ? [[44,214,9,30],[60,269,10,22]]
      : [[124,191,10,32],[157,205,11,62],[131,277,24,25],[150,315,20,53],[175,333,12,37],[184,377,14,22]];
    const lamps = [[24,336],[149,254],[230,221],[252,143],[273,179],[217,166],[181,161],[132,157],[105,155],[72,151]];
    let frame, last = -100;
    function resize() {
      layer.width = Math.min(innerWidth, 1600);
      layer.height = Math.min(innerHeight, 1600);
    }
    function glow(x,y,r,color,a) {
      const light = c.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,color);
      light.addColorStop(1,"transparent");
      c.globalAlpha = a;
      c.fillStyle = light;
      c.fillRect(x-r,y-r,2*r,2*r);
    }
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (now-last < 40) return;
      last = now;
      const t = now / 1000;
      const w = layer.width, h = layer.height;
      const scale = Math.max(innerWidth/300,innerHeight/400)*1.005;
      c.resetTransform();
      c.clearRect(0,0,w,h);
      c.scale(w/innerWidth,h/innerHeight);
      c.translate((innerWidth-300*scale)/2,(innerHeight-400*scale)/2);
      c.scale(scale,scale);
      c.globalCompositeOperation = "lighter";
      for (const [x,y,width,height] of falls) {
        c.save();
        c.beginPath();
        c.rect(x,y,width,height);
        c.clip();
        for(let i=0;i<width*1.4;i++) {
          const u = (i*0.618 + x*0.013)%1;
          const v = (i*0.347+t*(36+i%7*5)/(height+10))%1;
          c.globalAlpha = (sky || train ? 0.32 : 0.64)*Math.sin(Math.PI*v);
          c.fillStyle = i%3 ? "#72dfff" : "#faffff";
          c.fillRect(x+width*u,y+v*(height+10)-10,0.45+i%2*0.45,3+i%8);
        }
        c.restore();
        if (sky) continue;
        glow(x+width/2,y+height,width*0.8,"#52eaff",0.22+0.1*Math.sin(t*4+x));
        c.fillStyle="#d4ffff";
        for(let i=0;i<14;i++){
          const u = (t*1.8+i*0.37)%1;
          c.globalAlpha = 0.85*(1-u);
          point(c,x+width*((i*0.63)%1)+Math.sin(i)*u*6,y+height-u*(1-u)*(8+i),1);
        }
      }
      if (train) {
        for(const [x,y] of lamps)
          glow(x,y,18,"#ff9330",0.43+0.21*Math.sin(t*3+x)+0.07*Math.sin(t*9+y));
        // A line of illuminated windows follows the distant viaduct.
        for(let i=0;i<13;i++){
          const u = (t*0.089+i*0.012)%1;
          const x = 57+170*u, y = 151+18*u+12*u*u;
          c.globalAlpha = Math.min(1,6*u,6*(1-u));
          c.fillStyle = i===12 ? "#fffddb" : "#ffb043";
          c.fillRect(x,y,1.55,1.8);
          if(i===12) glow(x,y,9,"#ffbf47",c.globalAlpha);
        }
      }
      for(let i=1;i<=105;i++){
        const phase = i*7.31;
        const a = (0.5+0.5*Math.sin(phase+t*(1+i%6*0.41)))**3;
        const x = (i*173.279)%300 + (forest || train ? Math.sin(t+i)*5 : 0);
        const y = forest || train ? 400-((i*91.43+t*(2+i%6))%400) : (i*81.39)%400;
        const color = forest ? "#baff64" : train ? "#ffb657" : i%2 ? "#a6ecff" : "#ffbaff";
        if(a>0.45) glow(x,y,5,color,a*0.48);
        c.globalAlpha = a*0.9;
        c.fillStyle = color;
        point(c,x,y,1.3);
        if(!forest && !train && i%3===0){
          c.fillRect(x-3*a,y-0.22,6*a,0.44);
          c.fillRect(x-0.22,y-3*a,0.44,6*a);
        }
      }
      if(sky) {
        const u = (t%4.8)/1.6;
        if(u<1) for(let i=0;i<36;i++){
          c.globalAlpha = Math.sin(Math.PI*u)*(1-i/36);
          c.fillStyle = i<4 ? "#ffffff" : "#79bbff";
          point(c,270-230*u+i*1.6,65+118*u-i*0.82,1.6);
        }
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      layer.hidden = mode==="cinema" || mode==="ascii" || reduced.matches || document.hidden;
      if(!layer.hidden) {
        resize();
        frame = requestAnimationFrame(draw);
      }
    }
    window.addEventListener("resize",sync);
    window.addEventListener("displaychange",sync);
    document.addEventListener("visibilitychange",sync);
    reduced.addEventListener("change",sync);
    sync();
  }
  animateWorld();
  function mount(anchor) {
    anchor.after(strip);
    refresh();
  }
  function transition() {
    if (reduced.matches) return;
    const fx = document.createElement("canvas");
    fx.className = "display-flash";
    fx.width = innerWidth;
    fx.height = innerHeight;
    document.body.append(fx);
    const c = fx.getContext("2d"),
      start = performance.now();
    document
      .querySelector("main")
      .animate([{ opacity: 0.9 }, { opacity: 0.3 }, { opacity: 1 }], 450);
    function frame(now) {
      const t = (now - start) / 450;
      if (t >= 1) {
        fx.remove();
        return;
      }
      const k = Math.sin(Math.max(0, t) * Math.PI);
      c.clearRect(0, 0, fx.width, fx.height);
      c.globalAlpha = k * 0.86;
      for (let i = 0; i < 580; i++) {
        const x = ((i * 73.123) % 1) * fx.width,
          y = ((i * 23.7521) % 1) * fx.height;
        c.fillStyle = ["#75fff0", "#fffaba", "#fc65cc", "#7595ff"][i % 4];
        point(
          c,
          x + Math.cos(i) * k * 99,
          y + Math.sin(i) * k * 128,
          2 + (i % 5),
        );
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function point(c, x, y, size) {
    if (mode === "led") {
      c.beginPath();
      c.arc(x, y, size * 0.43, 0, Math.PI * 2);
      c.fill();
    } else
      c.fillRect(
        Math.round(x - size / 2),
        Math.round(y - size / 2),
        Math.ceil(size),
        Math.ceil(size),
      );
  }
  function dust(c, s, x, y) {
    if (mode === "ascii") {
      c.fillText(s, x, y);
      return;
    }
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === " ") continue;
      const r = ".*:+#@".indexOf(ch);
      point(c, x + i * 6, y, r === -1 ? 2 : r * 0.26 + 0.7);
      if (ch === "*" || ch === "@") {
        for (const [dx, dy] of [
          [-3, 0],
          [3, 0],
          [0, 3],
          [0, -3],
        ])
          point(c, x + i * 6 + dx, y + dy, 1.45);
      }
    }
  }
  const sprites = {
    pilot: [
      "....1111....",
      "..12222111..",
      ".1221111111.",
      ".1112222231.",
      "111222333331",
      "111333333331",
      ".1113333311.",
      "..11111111..",
      ".1111221111.",
      ".1311331131.",
      ".1.111111.1.",
      "...11..11...",
      "..113..311..",
    ],
    pilotBack: [
      "....1111....",
      "..12222111..",
      ".1221111111.",
      ".1111111111.",
      ".1111111111.",
      "..11111111..",
      "...122221...",
      ".1123333211.",
      ".1122222211.",
      ".1323112311.",
      ".1.122221.1.",
      "...11..11...",
      "..113..311..",
    ],
    pilotRight: [
      "....1111....",
      "...1222111..",
      "..121111111.",
      "..111112231.",
      "..1111223331",
      "..1111233331",
      ".1111111111.",
      "12221111....",
      "12321111111.",
      "1222111..13.",
      ".111111..33.",
      "...11.11....",
      "..13..113...",
    ],
    hunter: [
      "1.....1",
      ".11111.",
      "1121211",
      "1111111",
      ".13331.",
      "1.1.1.1",
      "1.....1",
    ],
    key: [
      ".111...",
      "12.21..",
      "11.11..",
      ".1111..",
      "....1.1",
      ".....11",
      "....1.1",
    ],
    exit: [
      "111111.",
      "13..11.",
      "13..11.",
      "13.211.",
      "13..11.",
      "13..11.",
      "1111111",
    ],
    ship: [
      "......2......",
      ".....121.....",
      ".....121.....",
      "....11211....",
      "....12231....",
      "...1222331...",
      "1..1211331..1",
      "2111113311112",
      "1211133311121",
      "1312333332131",
      "1113..3..3111",
      "1..2.....2..1",
      "...3.....3...",
    ],
    engine: [
      "222222..1221.",
      "111111...11..",
      "112221...11..",
      "112221222222.",
      "1133311111122",
      "1111113333112",
      "122221111111.",
      "3333333333331",
      ".212..212.21.",
      ".131..131.11.",
    ],
    car: ["1111111", "1221221", "1221221", "1111111", "3333333", ".2...2."],
    star: [
      "...2...",
      "..121..",
      "1112111",
      ".12221.",
      "..121..",
      ".11.11.",
      ".1...1.",
    ],
    cross: [
      "11...11",
      "111.111",
      ".11111.",
      "..121..",
      ".11111.",
      "111.111",
      "11...11",
    ],
    arrow: ["..1..", ".111.", "11111", "..1..", "..1.."],
  };
  const gold = "#ffb343",
    ice = "#4cedff",
    mint = "#5dffba",
    pink = "#ff58bc",
    hot = "#ff473d",
    white = "#fffeda";
  sprites.pilotLeft = sprites.pilotRight.map(row => [...row].reverse().join(""));
  // Alternate planted and lifted boots without rotating the torso.
  for(const key of ["pilot","pilotBack","pilotRight","pilotLeft"]){
    const rows=sprites[key].slice();
    rows[11]="...11.133...";
    rows[12]="..113.......";
    if(key==="pilotLeft")for(let i=11;i<13;i++)rows[i]=[...rows[i]].reverse().join("");
    sprites[key+"Step"]=rows;
  }
  function sprite(c, name, x, y, size, color, shade, rotation = 0) {
    const s = sprites[name],
      px = size / Math.max(s.length, s[0].length);
    const ramp =
      color === mint
        ? ramps.jade
        : color === ice
          ? ramps.blue
          : color === pink
            ? ramps.rose
            : ramps.amber;
    const light = c.createRadialGradient(x, y, 0, x, y, size * 0.91);
    light.addColorStop(0, color + "60");
    light.addColorStop(1, color + "00");
    c.fillStyle = light;
    c.fillRect(x - size, y - size, 2 * size, 2 * size);
    c.save();
    c.translate(x, y);
    c.rotate((rotation * Math.PI) / 2);
    for (let j = 0; j < s.length; j++)
      for (let i = 0; i < s[j].length; i++) {
        const bit = s[j][i];
        if (bit === ".") continue;
        const top = s[j - 1]?.[i] ?? ".",
          left = s[j][i - 1] ?? ".";
        const lit = top === "." || left === ".";
        const inShade =
          (s[j + 1]?.[i] ?? ".") === "." || (s[j][i + 1] ?? ".") === ".";
        c.fillStyle =
          bit === "1"
            ? color === white
              ? white
              : color === hot
                ? lit
                  ? "#ff6b55"
                  : "#ed2441"
                : color === "#8ebaff" || color === "#43808b"
                  ? color
                  : lit
                    ? ramp[5]
                    : inShade
                      ? ramp[3]
                      : color
            : bit === "2"
              ? white
              : shade;
        point(
          c,
          (i - (s[j].length - 1) / 2) * px,
          (j - (s.length - 1) / 2) * px,
          px,
        );
      }
    c.restore();
  }
  // Each host keeps its original text and size for accessibility and input.
  function surface(el) {
    let canvas = el.querySelector(":scope > .dot-layer");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "dot-layer";
      canvas.setAttribute("aria-hidden", "true");
      el.append(canvas);
    }
    el.classList.add("dot-host");
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(3, Math.max(2, devicePixelRatio));
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    const c = canvas.getContext("2d");
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }
  function bitmap(el) {
    const rows = el.textContent.split("\n"),
      box = surface(el);
    if (!box) return;
    const { c, w, h } = box;
    const cols = Math.max(...rows.map((s) => s.length));
    const pitch = Math.min(w / cols, h / rows.length),
      color = getComputedStyle(el).color;
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, white);
    gradient.addColorStop(0.34, color);
    gradient.addColorStop(1, mode === "led" ? color : "#7883ff");
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < rows[j].length; i++) {
        if (rows[j][i] === " ") continue;
        c.fillStyle = gradient;
        const n = Math.max(2, Math.round(pitch / 1.55)),
          step = pitch / n;
        for (let v = 0; v < n; v++)
          for (let u = 0; u < n; u++) {
            const x = w / 2 + (i - cols / 2) * pitch + (u + 0.5) * step;
            const y = h / 2 + (j - rows.length / 2) * pitch + (v + 0.5) * step;
            c.globalAlpha = 1 - (0.18 * (v + u)) / (n - 1);
            if (mode === "led") point(c, x, y, step);
            else
              c.fillRect(x - step / 2, y - step / 2, step * 0.92, step * 0.92);
          }
        c.globalAlpha = 1;
      }
  }
  // Paint into a logical pixel lattice first. Back-to-front occlusion keeps
  // dark borders and cast shadows opaque even under the LED bloom pass.
  const ramps = {
    iron: [
      "#080d22",
      "#181b35",
      "#303455",
      "#505b80",
      "#818fae",
      "#bfcee8",
      "#f6fcff",
    ],
    amber: [
      "#240f24",
      "#571c31",
      "#963131",
      "#db4f26",
      "#ff8b25",
      "#ffc453",
      "#fff3b1",
    ],
    blue: [
      "#060d28",
      "#101c50",
      "#163980",
      "#186ec3",
      "#28baff",
      "#75edff",
      "#edffff",
    ],
    jade: [
      "#041828",
      "#063341",
      "#09535a",
      "#169887",
      "#3ddab3",
      "#91ffdb",
      "#f5ffdf",
    ],
    rose: [
      "#1c0a31",
      "#400e4e",
      "#791564",
      "#bd2586",
      "#ff4eae",
      "#ff98d5",
      "#ffe8fb",
    ],
  };
  function illustration(el, id, t) {
    const box = surface(el);
    if (!box) return;
    const { c, w, h } = box;
    const W = id > 3 ? 48 : 112,
      H = 44,
      scale = Math.min(w / W, h / H);
    const layer = Array(W * H);
    const { iron: I, amber: A, blue: B, jade: J, rose: R } = ramps;
    function px(x, y, color) {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && y >= 0 && x < W && y < H) layer[x + y * W] = color;
    }
    function rect(x, y, a, b, color) {
      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++) px(x + i, y + j, color);
    }
    function bevel(x, y, a, b, p) {
      rect(x - 1, y - 1, a + 2, b + 2, I[0]);
      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++) {
          const l =
            i === 0 || j === 0
              ? 6
              : i === a - 1 || j === b - 1
                ? 1
                : i === 1 || j === 1
                  ? 5
                  : i === a - 2 || j === b - 2
                    ? 2
                    : i + j < (a + b) * 0.46
                      ? 4
                      : 3;
          px(x + i, y + j, p[l]);
        }
    }
    function globe(x, y, r, p, squash = 1) {
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const u = i / r,
            v = j / (r * squash),
            d = u * u + v * v;
          if (d > 1) continue;
          const light = -0.51 * u - 0.65 * v + 0.56 * Math.sqrt(1 - d);
          const tone =
            d > 0.93
              ? 0
              : light > 0.94
                ? 6
                : light > 0.77
                  ? 5
                  : light > 0.52
                    ? 4
                    : light > 0.23
                      ? 3
                      : light > -0.15
                        ? 2
                        : d > 0.74
                          ? 2
                          : 1;
          px(x + i, y + j, p[tone]);
        }
    }
    function ring(x, y, r, ry, p, offset = 0) {
      for (let i = 0; i < r * 8; i++) {
        const a = (i * Math.PI) / (r * 4);
        px(
          x + r * Math.cos(a),
          y + ry * Math.sin(a) + offset * Math.cos(a),
          p[Math.round(3 - 2 * Math.cos(a) - Math.sin(a))],
        );
      }
    }
    function ship(cx, cy, p, dir) {
      const paint = (x, y, val) =>
        dir === 0 ? px(cx + y, cy - x, val) : px(cx + x * dir, cy + y, val);
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          const width = 9 - j + Math.floor(Math.sin(t * 0.8 + j) * 2);
          for (let i = 0; i < width; i++)
            paint(-11 - i, sign * (6 + (j % 3)), p[i < 3 ? 6 : i < 6 ? 4 : 2]);
        }
        for (let y = 3; y < 16; y++) {
          const start = -13 + Math.floor((16 - y) * 0.52),
            end = 12 - y * 1.38;
          for (let x = start; x <= end; x++)
            paint(
              x,
              sign * y,
              p[
                x === start
                  ? 0
                  : x > end - 1
                    ? 6
                    : x > end - 3
                      ? 4
                      : y === 9 || y === 10
                        ? 5
                        : sign < 0
                          ? 3
                          : 2
              ],
            );
        }
        for (let x = -12; x < 4; x++)
          for (let j = 0; j < 4; j++)
            paint(
              x,
              sign * (6 + j),
              j === 0 || j === 3
                ? p[2]
                : x === -12
                  ? p[6]
                  : j === 1
                    ? p[5]
                    : p[3],
            );
      }
      for (let x = -12; x <= 17; x++) {
        const half = Math.max(0, Math.floor((18 - x) * 0.22));
        for (let j = -half; j <= half; j++)
          paint(
            x,
            j,
            j === -half
              ? I[6]
              : j === half
                ? I[1]
                : j < 0
                  ? I[5]
                  : j === 0
                    ? p[5]
                    : p[3],
          );
      }
      for (let x = -5; x <= 8; x++) {
        const v = Math.round(
          3 * Math.sqrt(Math.max(0, 1 - ((x - 1) / 7) ** 2)),
        );
        for (let j = -v; j <= v; j++)
          paint(
            x,
            j,
            j === -v || j === v
              ? I[0]
              : j < 0 && x < 4
                ? p[6]
                : j === 0
                  ? p[4]
                  : p[1],
          );
      }
    }
    if (id === 1) {
      // Passenger cars, sunlit boiler, running gear and a moving coupling rod.
      for (let x = 0; x < W; x++) {
        px(x, 36, A[6]);
        px(x, 37, I[2]);
        px(x, 39, A[2]);
        if ((x + t * 2) % 7 < 3) rect(x, 38, 1, 3, I[3]);
      }
      for (let i = 0; i < 8; i++) {
        const x = 76 - i * 5 - (t % 5),
          y = 9 - Math.round(i * 0.68 + Math.sin(t * 0.35 + i));
        globe(x, y, 2 + Math.floor(i / 3), i < 3 ? I : A, 0.68);
      }
      for (const x of [2, 26]) {
        bevel(x, 18, 22, 13, A);
        bevel(x, 16, 22, 3, I);
        for (let i = 0; i < 4; i++) {
          const col = x + 2 + i * 5;
          rect(col, 20, 4, 6, A[1]);
          rect(col, 21, 3, 4, A[5]);
          rect(col, 21, 2, 3, A[6]);
          px(col + 2, 24, A[4]);
        }
        rect(x, 27, 22, 1, A[6]);
        rect(x, 30, 23, 2, I[2]);
      }
      bevel(51, 12, 16, 18, A);
      bevel(49, 10, 20, 3, I);
      bevel(54, 15, 10, 8, B);
      rect(58, 15, 1, 8, I[0]);
      bevel(77, 10, 5, 11, I);
      bevel(75, 9, 9, 3, A);
      for (let i = 0; i < 25; i++)
        for (let j = 0; j < 12; j++)
          px(
            66 + i,
            18 + j,
            (i % 9 === 0 ? A : I)[[2, 5, 6, 5, 4, 4, 3, 3, 2, 1, 1, 0][j]],
          );
      globe(90, 24, 6, I);
      globe(93, 23, 3, A);
      rect(93, 22, 3, 2, A[6]);
      for (let x = 0; x < 16; x++)
        for (let y = -x * 0.32; y <= x * 0.32; y++)
          if ((x + Math.round(y) + t) % 3 !== 0)
            px(96 + x, 23 + y, A[x < 4 ? 6 : x < 10 ? 4 : 2]);
      rect(49, 29, 44, 3, A[2]);
      rect(49, 29, 44, 1, A[5]);
      for (let j = 0; j < 5; j++) rect(91, 30 + j, 3 + j, 1, A[5 - j]);
      for (const x of [7, 19, 31, 43, 56, 68, 80, 89]) {
        const r = x >= 50 && x < 88 ? 5 : 3;
        globe(x, 35 - r, r, I);
        ring(x, 35 - r, r - 1, r - 1, A);
        px(x, 35 - r, A[6]);
      }
      const angle = t * 0.85;
      rect(56 + 2 * Math.cos(angle), 30 + 2 * Math.sin(angle), 25, 1, I[6]);
      for (let i = 0; i < 9; i++)
        px((t * 3 + i * 17) % 100, 41 + (i % 3), A[3 + (i % 3)]);
    } else if (id === 2) {
      for (let n = 0; n < 5; n++) {
        const r = 17 + ((t + 9 * n) % 45);
        ring(55, 21, r, r * 0.43, J);
      }
      // An explorer with a tinted glass visor, a backpack and a signal lamp.
      const cy = 17 + Math.round(Math.sin(t * 0.4));
      bevel(41, cy + 4, 9, 13, I);
      bevel(47, cy + 8, 17, 11, J);
      for (const x of [47, 57]) bevel(x, cy + 17, 7, 5, I);
      bevel(44, cy + 11, 6, 6, J);
      bevel(64, cy + 9, 6, 6, J);
      bevel(53, cy + 11, 8, 4, I);
      rect(54, cy + 12, 4, 1, J[6]);
      globe(55, cy, 14, J, 0.9);
      globe(58, cy, 12, I, 0.7);
      globe(59, cy, 11, B, 0.65);
      rect(53, cy - 4, 5, 1, J[6]);
      rect(52, cy - 3, 2, 2, J[6]);
      for (let i = 0; i < 6; i++)
        rect(
          54 + i * 2,
          cy + 1,
          2,
          1 + Math.round(1 + Math.sin(t * 0.6 + i)),
          B[2],
        );
      globe(43, cy + 1, 4, I);
      globe(43, cy + 1, 2, J);
      rect(44, cy - 14, 1, 9, I[4]);
      globe(44, cy - 14, 2, R);
      globe(19, 22, 5, A);
      globe(19, 22, 2, I);
      rect(23, 21, 11, 3, A[4]);
      rect(23, 21, 11, 1, A[6]);
      rect(32, 23, 2, 4, A[4]);
      rect(28, 23, 2, 3, A[3]);
      globe(92, 20, 8, R, 0.9);
      rect(85, 18, 15, 5, R[0]);
      for (const x of [87, 95]) rect(x, 19, 3, 2, R[6]);
      for (let j = 0; j < 4; j++)
        rect(
          86 + j * 4,
          25,
          2,
          4 + Math.round(Math.sin(t * 0.6 + j) * 2),
          R[2],
        );
    } else if (id === 3) {
      for (let i = 0; i < 67; i++)
        px((i * 31 + t) % 112, (i * 17) % 43, I[i % 5]);
      ring(56, 21, 17, 5, I, -6);
      for (let j = -12; j <= 12; j++)
        for (let i = -12; i <= 12; i++)
          if (Math.abs(i * j) < 9 && Math.abs(i) + Math.abs(j) < 13)
            px(56 + i, 21 + j, A[4]);
      globe(56, 21, 6, A);
      rect(55, 19, 2, 5, A[6]);
      rect(54, 20, 4, 2, A[6]);
      ship(22, 17 + Math.round(2 * Math.sin(t * 0.32)), B, 1);
      ship(90, 26 - Math.round(2 * Math.sin(t * 0.32)), R, -1);
      for (const i of [0, 8]) {
        rect(39 + ((t + i) % 12), 15, 3, 1, B[6]);
        rect(69 - ((t + i) % 12), 27, 3, 1, R[6]);
      }
    } else if (id === 4) {
      ring(24, 22, 23, 5, R, -10);
      globe(24, 22, 15, A);
      for (let x = -22; x <= 22; x++) {
        const y = Math.round(22 - x * 0.45 + Math.sqrt(1 - (x / 23) ** 2) * 5);
        rect(x + 24, y, 1, 3, R[2]);
        rect(x + 24, y, 1, 1, R[6]);
      }
    } else if (id === 5) ship(24, 21, J, 0);
    else {
      for (const [x, y, p] of [
        [0, 0, B],
        [1, 0, B],
        [2, 0, B],
        [1, 1, B],
        [3, 1, R],
        [4, 1, R],
        [3, 0, R],
        [0, 2, A],
        [1, 2, A],
        [2, 2, A],
        [2, 1, A],
      ])
        bevel(21 + x * 14, 1 + y * 14, 13, 13, p);
    }
    // Refine diagonal silhouettes using their neighbours and shade individual dots.
    const divisions = Math.max(1, Math.round(scale / 1.45));
    const pitch = scale / divisions;
    c.save();
    c.translate((w - W * scale) / 2, (h - H * scale) / 2);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          center = layer[i];
        const above = layer[i - W],
          below = layer[i + W],
          left = x ? layer[i - 1] : null,
          right = x < W - 1 ? layer[i + 1] : null;
        if (!center && !above && !below) continue;
        for (let v = 0; v < divisions; v++)
          for (let u = 0; u < divisions; u++) {
            const a = 2 * u + 1 - divisions,
              b = 2 * v + 1 - divisions;
            const hSide = a < 0 ? left : right,
              vSide = b < 0 ? above : below;
            let color = center;
            if (
              a &&
              b &&
              left !== right &&
              above !== below &&
              hSide === vSide &&
              Math.abs(a) + Math.abs(b) >= divisions
            )
              color = hSide;
            if (!color) continue;
            const xx = x * scale + u * pitch,
              yy = y * scale + v * pitch;
            c.fillStyle = color;
            c.globalAlpha = 1 - ((a + b + 2 * divisions) * 0.042) / divisions;
            if (mode === "led")
              point(c, xx + pitch * 0.5, yy + pitch * 0.5, pitch);
            else c.fillRect(xx, yy, pitch + 0.07, pitch + 0.07);
          }
      }
    c.restore();
  }
  function poster(el, id, t) {
    if (mode === "cinema" && cinema.poster) {
      el.classList.add("dot-host");
      el.querySelector(".dot-layer")?.remove();
      return;
    }
    illustration(el, id, t);
  }
  function grid(
    el,
    game,
    tiles,
    cols,
    rows,
    run,
    side = 0,
    t = 0,
    effect = null,
  ) {
    if (mode === "ascii") return;
    if (mode === "cinema" && cinema.ready) {
      cinema.render(el, tiles, cols, rows, run, effect, side);
      return;
    }
    const box = surface(el);
    if (!box) return;
    const { c, w, h } = box;
    const demo = rows !== 25,
      dx = w / cols,
      dy = demo ? h / 13 : h / rows,
      base = demo ? dy : 0;
    const size = Math.min(dx, dy);
    const train = game === "last-train",
      hush = game === "hush";
    const tick = reduced.matches ? 0 : t;
    const center = (i) => [
      ((i % cols) + 0.5) * dx,
      base + (Math.floor(i / cols) + 0.5) * dy,
    ];
    function glow(x, y, r, color, strength) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color + "00");
      c.globalAlpha = strength;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
      c.globalAlpha = 1;
    }
    if (run) {
      if (hush) {
        const [x, y] = center(run.p);
        glow(x, y, size * 4, mint, 0.23);
        if (run.danger < 6) glow(x, y, size * 7, hot, 0.19);
      } else if (train) {
        const [x, y] = center(run.body[0]);
        glow(x, y, size * 2.6, gold, 0.36);
        for (let i = 0; i < 14; i++) {
          const u = ((run.t * 2 + i * 29) % 100) / 100;
          c.fillStyle = i % 3 ? "#ffae4b99" : "#ffdecaaa";
          point(
            c,
            x + Math.sin(i * 17 + tick * 0.17) * u * size * 1.25,
            y - u * size * 2,
            1.35,
          );
        }
      } else {
        for (const [j, player] of run.players.entries()) {
          const [x, y] = center(player.p),
            tint = j === side ? ice : pink;
          glow(x, y, size * 3, tint, 0.37);
          const line = player.line;
          if (line.length) {
            c.save();
            c.beginPath();
            c.moveTo(...center(player.home));
            for (const k of line) c.lineTo(...center(k));
            c.lineWidth = 2;
            c.shadowBlur = 9;
            c.strokeStyle = c.shadowColor = tint;
            c.stroke();
            c.restore();
          }
        }
      }
    }
    function tile(i, x, y, ch, cl, alpha) {
      function icon(name, col, shade = gold, r = 0, s = 1) {
        sprite(c, name, x, y, size * s, col, shade, r);
      }
      function dots(color, x0, y0, nx, ny, width = dx, height = dy) {
        c.fillStyle = color;
        if (mode === "pixel") {
          c.fillRect(x0, y0, width, height);
          if (width > 6 && height > 6) {
            c.fillStyle = "#03082065";
            c.fillRect(x0 + width - 2, y0, 2, height);
            c.fillRect(x0, y0 + height - 2, width, 2);
            c.fillStyle = "#ecffff36";
            c.fillRect(x0, y0, width, 1.6);
            c.fillRect(x0, y0, 1.4, height);
          }
          return;
        }
        if (ny > 1 && nx > 1) {
          c.globalAlpha = alpha * 0.72;
          c.fillRect(x0, y0, width, height);
          c.globalAlpha = alpha;
        }
        nx = Math.max(nx, Math.round(width / 1.8));
        ny = Math.max(ny, Math.round(height / 1.8));
        for (let j = 0; j < ny; j++)
          for (let k = 0; k < nx; k++) {
            c.fillStyle = color;
            c.globalAlpha = alpha * (ny === 1 ? 1 : 1 - (0.4 * j) / ny - (0.24 * k) / nx);
            point(
              c,
              x0 + ((k + 0.5) * width) / nx,
              y0 + ((j + 0.5) * height) / ny,
              Math.min(width / nx, height / ny),
            );
          }
        c.globalAlpha = alpha;
      }
      function mark(color, z = 0.26) {
        c.fillStyle = color;
        point(c, x, y, z * size);
      }
      function label(text, color) {
        c.fillStyle = color;
        c.font = "bold " + Math.floor(size * 1.04) + "px monospace";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(text, x, y);
      }
      if (!train && !hush) {
        const owner = run?.land[i] ?? (ch === "#" ? 1 : ch === "%" ? 2 : 0);
        if (owner) {
          const mine = owner === side + 1;
          dots(
            mine ? "#0b647f" : "#80216c",
            x - dx / 2,
            y - dy / 2,
            4,
            6,
            dx - 0.5,
            dy - 0.5,
          );
          if ((i + Math.floor(tick / 3)) % 5 === 0)
            mark(mine ? ice : pink, 0.25);
        }
        if (ch === "O" || ch === "X") {
          const r = size * (ch === "O" ? 0.77 : 1.25);
          for (let n = 0; n < 22; n++) {
            const theta = n * 0.29 + tick * 0.12;
            c.fillStyle = n % 3 ? pink : white;
            point(
              c,
              x + Math.cos(theta) * r,
              y + Math.sin(theta) * r * 0.45 - Math.cos(theta) * r * 0.4,
              1.25,
            );
          }
        }
        if (ch === "X" && !reduced.matches) {
          for (let j = 0; j < 18; j++) {
            const r = size * (0.6 + ((tick + j * 7) % 13) * 0.11);
            c.fillStyle = j % 2 ? gold : hot;
            point(c, x + r * Math.sin(j * 2.4), y + r * Math.cos(j * 2.4), 1.6);
          }
        }
        if (ch === "@" || ch === "&") {
          const mine = ch === "@",
            p = run?.players[mine ? side : 1 - side];
          c.fillStyle = "#050b25";
          c.fillRect(
            x - size * 0.58,
            y - size * 0.58,
            size * 1.16,
            size * 1.16,
          );
          icon(
            "ship",
            mine ? ice : pink,
            mine ? "#3470ff" : "#bb34ff",
            p?.d ?? (mine ? 1 : 3),
            1.39,
          );
        } else if ("O*X".includes(ch))
          icon(
            "star",
            ch === "X" ? hot : ch === "O" ? pink : gold,
            white,
            0,
            ch === "X" ? 1.4 : 0.85 + 0.12 * Math.sin(tick * 0.5),
          );
        else if (ch === "+" && !["span", "mark"].includes(cl))
          mark(cl === "em" ? pink : ice, 0.65);
        else if (cl === "strong") mark(white, 0.65);
        else if (ch === "·") mark("#568aaa", 0.15);
        return;
      }
      if (ch === " ") return;
      if (hush) {
        if (ch === "#") {
          const dark = cl === "i";
          const light = (i * 41) % 5;
          dots(
            dark
              ? "#13433d"
              : ["#154139", "#14433b", "#103634", "#1b4440", "#123734"][light],
            x - dx * 0.47,
            y - dy * 0.47,
            4,
            6,
            dx * 0.94,
            dy * 0.94,
          );
          dots(
            dark ? "#397964" : mint,
            x - dx * 0.47,
            y - dy * 0.47,
            4,
            1,
            dx * 0.94,
            dy * 0.15,
          );
          c.fillStyle = dark ? "#102828" : "#0d4542";
          c.fillRect(x - dx * 0.44, y - dy * 0.07, dx * 0.88, 1);
          c.fillRect(
            x + dx * (i % 2 ? 0.17 : -0.17),
            y - dy * 0.33,
            1,
            dy * 0.27,
          );
          c.fillRect(x - dx * (i % 2 ? 0.17 : -0.17), y, 1, dy * 0.31);
          c.fillStyle = dark ? "#206453" : "#81f8bd";
          for (let m = 0; m <= light; m++)
            point(
              c,
              x - dx * 0.36 + m * 1.7,
              y - dy * 0.24 + Math.sin(i + m) * 1.5,
              1.3,
            );
        } else if (ch === "@" || ch === "e")
          icon(
            ch === "e" ? "pilot" : ["pilotBack","pilotRight","pilot","pilotLeft"][cinema?.facing?.(el,run,tiles,cols) ?? 2] + (!reduced.matches && run?.steps%2 ? "Step" : ""),
            ch === "e" ? "#43808b" : mint, "#2489c6", 0, 1.36,
          );
        else if (ch === "X") icon("hunter", hot, "#700828", 0, 1.1);
        else if (ch === "k") icon("key", gold, white);
        else if (ch === "E") icon("exit", mint, ice);
        else
          mark(
            ch === "!" ? hot : cl === "ins" ? "#226452" : ice,
            ch === "*" ? 0.65 : 0.24,
          );
        return;
      }
      if (cl === "ins") {
        mark("#975034", 0.17);
        return;
      }
      const track = run?.track[i] ?? ch;
      c.fillStyle = "#926453";
      if ("=+".includes(track))
        for (let k = -1; k <= 1; k++)
          c.fillRect(x + k * dx * 0.34, y - dy * 0.21, 1.4, dy * 0.45);
      if ("|+".includes(track))
        for (let k = -1; k <= 1; k++)
          c.fillRect(x - dx * 0.31, y + k * dy * 0.34, dx * 0.63, 1.6);
      if ("=+".includes(track))
        for (const v of [-1, 1])
          dots(
            v < 0 ? "#ffcc7d" : "#d98954",
            x - dx / 2,
            y + v * dy * 0.14,
            5,
            1,
            dx,
            2,
          );
      if ("|+".includes(track))
        for (const v of [-1, 1])
          dots(
            v < 0 ? "#ffcc7d" : "#d98954",
            x + v * dx * 0.19,
            y - dy / 2,
            1,
            7,
            2,
            dy,
          );
      if (ch === "@") {
        const dir = run?.dir ?? 1;
        c.save();
        c.translate(x, y);
        if (dir === 3) c.scale(-1, 1);
        else if (dir === 0 || dir === 2) c.rotate(((dir - 1) * Math.PI) / 2);
        c.fillStyle = "#1d0e1a";
        c.fillRect(-size * 0.65, -size * 0.56, size * 1.3, size * 1.12);
        sprite(c, "engine", 0, 0, size * 1.34, gold, hot);
        c.fillStyle = white;
        point(c, size * 0.54, 0, 2.4);
        c.fillStyle = gold;
        point(c, -size * 0.35, -size * (0.69 + (tick % 4) * 0.07), 2);
        c.restore();
      } else if (ch === "#" || (ch === "=" && cl === "car"))
        icon("car", gold, hot);
      else if (ch === "X") icon("cross", hot, white, 0, 0.82);
      else if ("^>v<".includes(ch)) {
        dots(
          cl === "s" ? "#8d1525" : "#08503a",
          x - dx * 0.47,
          y - dy * 0.38,
          4,
          5,
          dx * 0.94,
          dy * 0.76,
        );
        icon("arrow", white, white, "^>v<".indexOf(ch), 0.79);
      } else if (/[0-9A]/.test(ch)) {
        c.fillStyle = "#10091d";
        c.fillRect(x - dx * 0.48, y - dy * 0.46, dx * 0.96, dy * 0.92);
        c.fillStyle = ch === "A" ? mint : gold;
        c.fillRect(x - dx * 0.48, y - dy * 0.45, dx * 0.96, 1.4);
        dots(
          ch === "A" ? "#0b725c" : "#59341a",
          x - dx * 0.48,
          y - dy * 0.42,
          4,
          5,
          dx * 0.96,
          dy * 0.84,
        );
        label(ch, ch === "A" ? mint : white);
      } else if (cl === "del") icon("car", "#8ebaff", "#557bee");
      else if (cl === "strong") mark(gold, 0.6);
    }
    for (let i = 0; i < tiles.length; i++) {
      const [ch, cl, alpha = 1] = tiles[i];
      if (hush) {
        c.globalAlpha = alpha;
        if(tiles[i][3]==="floor" || (demo && ch!=="#" && i>=cols && i<cols*(rows-1) && i%cols && i%cols!==cols-1)){
          c.fillStyle="#c2ab78a6";
          c.fillRect((i%cols)*dx,base+Math.floor(i/cols)*dy,dx+.2,dy+.2);
        }
      }
      tile(
        i,
        ((i % cols) + 0.5) * dx,
        base + (Math.floor(i / cols) + 0.5) * dy,
        String(ch),
        cl,
        alpha,
      );
    }
    c.globalAlpha = 1;
    if (run && !train && !hush) {
      for (const [j, player] of run.players.entries()) {
        const [x, y] = center(player.p),
          tint = j === side ? ice : pink;
        c.save();
        c.translate(x, y);
        c.rotate((player.d * Math.PI) / 2);
        for (let m = 0; m < 12; m++) {
          const z = (tick + m * 3) % 13;
          c.fillStyle = z < 4 ? white : tint;
          c.globalAlpha = 1 - z / 14;
          point(
            c,
            (m % 2 ? 1 : -1) * size * 0.27,
            size * (0.45 + z * 0.058),
            1.6 - z * 0.08,
          );
        }
        c.restore();
      }
    }
    if (effect && !reduced.matches) {
      const age = t - effect.t;
      if (age >= 0 && age < 12) {
        const cx = (effect.x + 0.5) * dx,
          cy = (effect.y + 0.5) * dy;
        const tint = hush ? mint : train ? gold : ice;
        const r = hush
          ? Math.min(effect.r, age * 1.2) * dx
          : dx * (age * 0.58 + 0.7);
        c.save();
        c.globalAlpha = (12 - age) / 12;
        c.shadowColor = tint;
        c.shadowBlur = 4;
        for (let n = 0; n < 96; n++) {
          const a = (n * Math.PI) / 48,
            dist = r * (hush ? 1 : 0.4 + (0.6 * ((n * 41) % 73)) / 73);
          c.fillStyle = n % 4 ? tint : white;
          point(c, cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 1.6);
        }
        c.restore();
      }
    }
    if (demo) {
      c.font = "bold 13px monospace";
      c.textAlign = "center";
      c.fillStyle = white;
      c.fillText(el.textContent.split("\n").at(-1), w / 2, h - dy * 0.85);
    }
  }
  function lesson(el, game) {
    if (mode === "ascii") return;
    const tiles = el.textContent
      .split("\n")
      .slice(0, 9)
      .join("")
      .split("")
      .map((ch) => [ch, ""]);
    grid(el, game, tiles, 27, 9);
  }
  function refresh() {
    for (const b of strip.children)
      b.setAttribute("aria-pressed", String(mode === b.dataset.view));
    if (mode === "ascii") {
      for (const el of document.querySelectorAll(".dot-host")) {
        el.querySelector(".dot-layer")?.remove();
        el.classList.remove("dot-host");
      }
      return;
    }
    for (const el of document.querySelectorAll(
      ".title,.ascii-title,.mode-art,.status-ascii,.start-ascii",
    ))
      bitmap(el);
    document.querySelectorAll(".card pre").forEach((el, i) => poster(el, i, 0));
    document
      .querySelectorAll(".mission-start .ship")
      .forEach((el, i) => poster(el, i ? 4 : 5, 0));
    const art = document.querySelector(".art[aria-hidden]");
    if (art)
      poster(
        art,
        ["", "last-train", "hush", "cut-the-sky"].indexOf(
          document.body.className,
        ),
        0,
      );
  }
  window.addEventListener("resize", refresh);
  return {
    mount,
    refresh,
    dust,
    grid,
    lesson,
    poster,
    get enabled() {
      return mode !== "ascii";
    },
  };
})();
