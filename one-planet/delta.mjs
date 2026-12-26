import * as T from "./three.mjs";
export function valley(ko) {
  const tr = (k, e) => (ko ? k : e);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  const ui = document.createElement("div");
  ui.id = "delta";
  ui.innerHTML = `<header><button id="leave">‹ ${tr("행성", "Orbit")}</button><b>DAWN DELTA</b><span id="stock"></span><button id="reset" aria-label="Reset">↻</button></header><aside id="spring">${tr("수원", "Spring")} ↓</aside><aside id="tank"></aside><footer><div id="hint"></div><div class="tools"><button class="active">${tr("수로 파기", "Dig")}</button><button>${tr("둑 쌓기", "Dam")}</button><button>${tr("숲 심기", "Plant")}</button><button>${tr("되돌리기", "Undo")}</button></div></footer>`;
  const el = (s) => ui.querySelector(s),
    canvas = renderer.domElement;
  ui.prepend(canvas);
  document.body.append(ui);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 20, -20, 0.1, 180);
  scene.background = new T.Color(0xb4d9de);
  scene.add(new T.HemisphereLight(0xfff9ec, 0x998a85, 1.6));
  const sun = new T.DirectionalLight(0xffdfaa, 3.1);
  sun.position.set(-19, 23, -12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 25,
    bottom: -25,
    near: 1,
    far: 80,
  });
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00025;
  scene.add(sun);
  let seed = 847;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const geom = {
    box: new T.BoxGeometry(),
    rock: new T.DodecahedronGeometry(0.5),
    cone: new T.ConeGeometry(0.5, 1, 8),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    dome: new T.SphereGeometry(0.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const batches = {},
    dummy = new T.Object3D(),
    mat = new T.MeshStandardMaterial({ roughness: 0.83, flatShading: true });
  function add(kind, x, y, z, w, h, d, color, rot = 0, tilt = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, rot, tilt);
    dummy.updateMatrix();
    (batches[kind] ??= []).push([dummy.matrix.clone(), new T.Color(color)]);
  }
  function flush() {
    for (const [kind, items] of Object.entries(batches)) {
      const mesh = new T.InstancedMesh(geom[kind], mat, items.length);
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
      items.length = 0;
    }
  }
  const source = [-4, -10],
    goal = [3, 8],
    N = 137,
    H = 257,
    total = N * H;
  const idx = (x, z) => Math.round(x * 4) + 68 + (Math.round(z * 4) + 128) * N;
  const X = (i) => ((i % N) - 68) / 4,
    Z = (i) => (Math.floor(i / N) - 128) / 4;
  const dist = (x, z, [a, b]) => Math.hypot(x - a, z - b);
  const river = (z) => -4 + Math.sin((z + 10) * 0.55) * 0.95;
  const ground = (x, z) =>
    -z * 0.135 +
    0.075 * Math.sin(x * 1.6 + z * 0.5) +
    Math.max(0, Math.abs(x) - 6.5 + Math.sin(z * 0.5)) ** 1.35 * 0.48 +
    Math.max(0, -z - 12) * 0.54;
  const land = new T.PlaneGeometry(34, 64, N - 1, H - 1);
  land.rotateX(-Math.PI / 2);
  const colors = new T.BufferAttribute(new Float32Array(total * 3), 3);
  land.setAttribute("color", colors);
  const grass = document.createElement("canvas");
  grass.width = grass.height = 512;
  const brushCtx = grass.getContext("2d");
  brushCtx.fillStyle = "#fefdeb";
  brushCtx.fillRect(0, 0, 512, 512);
  for (let n = 0; n < 36000; n++) {
    brushCtx.fillStyle = rand() > 0.4 ? "#49310e42" : "#8e960c36";
    brushCtx.fillRect(rand() * 512, rand() * 512, rand() * 2, rand() * 5);
  }
  const texture = new T.CanvasTexture(grass);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(4, 8);
  const terrain = new T.Mesh(
    land,
    new T.MeshStandardMaterial({
      map: texture,
      vertexColors: true,
      flatShading: true,
    }),
  );
  terrain.receiveShadow = terrain.castShadow = true;
  scene.add(terrain);
  const base = [],
    soil = [],
    cuts = new Int8Array(total),
    wet = new Set(),
    history = [],
    blocked = new Set();
  const start = idx(...source),
    end = idx(...goal);
  function protectedArea(x, z) {
    return (
      (x > 4.4 && z > 1) ||
      (x > 2 && z > 10) ||
      (x < -3 && z > 5) ||
      (x > 2.5 && z < -3)
    );
  }
  for (let i = 0; i < total; i++) {
    const x = X(i),
      z = Z(i),
      hill = Math.abs(x) > 7 || z < -12;
    base[i] = ground(x, z) + (rand() - 0.5) * (hill ? 0.55 : 0.06);
    if (z < -10 && Math.abs(x - river(z)) < 1.62) base[i] -= 0.94;
    if (dist(x, z, goal) < 1.6) base[i] = ground(...goal) - 0.44;
    if (protectedArea(x, z) || hill || dist(x, z, [-0.5, -1]) < 1.65)
      blocked.add(i);
    soil[i] = new T.Color(
      hill
        ? 0x495444
        : Math.abs(x - Math.sin(z * 0.49) * 2) < 2.3
          ? 0xb59563
          : 0x76863d,
    ).multiplyScalar(0.62 + rand() * 0.55);
  }
  function pine(x, z, s) {
    let y = ground(x, z);
    add("cyl", x, y + 0.35 * s, z, 0.12 * s, 1.1 * s, 0.12 * s, 0x59351e);
    for (let j = 0; j < 4; j++)
      add(
        "cone",
        x,
        y + (0.68 + j * 0.3) * s,
        z,
        (1.14 - j * 0.19) * s,
        1.08 * s,
        (1.14 - j * 0.19) * s,
        [0x123930, 0x19503a, 0x2f6737, 0x507b3b][j],
        rand(),
      );
  }
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 28 - 14,
      z = rand() * 44 - 23;
    if (
      (Math.abs(x) < 7 && z > -13) ||
      (Math.abs(x - river(z)) < 2.1 && z < -9) ||
      (x > 4 && x < 9 && z > 0 && z < 13)
    )
      continue;
    let s = 0.5 + rand() * 2.4;
    add(
      "rock",
      x,
      ground(x, z),
      z,
      s,
      s * (0.4 + rand()),
      s,
      [0x5f6355, 0x676157, 0x858571][i % 3],
      rand() * 6,
    );
    if (rand() < 0.53) pine(x, z, 0.55 + rand() * 1.4);
  }
  for (let i = 0; i < 5500; i++) {
    const x = rand() * 17 - 8.5,
      z = rand() * 35 - 17;
    if (!protectedArea(x, z) || (x > 2 && z > 0)) continue;
    if (i % 53 === 0) pine(x, z, 0.6 + rand() * 0.6);
    else
      add(
        "box",
        x,
        ground(x, z) + 0.12,
        z,
        0.05,
        0.22 + rand() * 0.21,
        0.06,
        i % 2 ? 0xeeb347 : 0xffd56b,
        rand(),
        rand() * 0.35,
      );
  }
  for (let j = 0; j < 36; j++) {
    const a = j * 2.4,
      r = Math.sqrt(j / 36) * 1.46,
      x = -0.5 + Math.cos(a) * r,
      z = -1 + Math.sin(a) * r;
    add("rock", x, ground(x, z) + 0.25, z, 1, 1.2 - r * 0.53, 1, 0x787b6b, a);
    if (j % 6 === 0) pine(x, z, 1.1);
  }
  function house(x, z, s) {
    let y = ground(x, z);
    add("box", x, y + 0.46 * s, z, 1.35 * s, 1.18 * s, 1.16 * s, 0xe6bd86);
    for (let sign of [-1, 1]) {
      add(
        "box",
        x + sign * 0.39 * s,
        y + 1.23 * s,
        z,
        s,
        0.14 * s,
        1.55 * s,
        0x9d4021,
        0,
        -sign * 0.57,
      );
      add(
        "box",
        x + sign * 0.4 * s,
        y + 0.68 * s,
        z + 0.59 * s,
        0.24 * s,
        0.34 * s,
        0.04,
        0xffcd63,
      );
    }
    add(
      "box",
      x,
      y + 0.36 * s,
      z + 0.59 * s,
      0.32 * s,
      0.76 * s,
      0.05,
      0x53311c,
    );
    add(
      "box",
      x + 0.38 * s,
      y + 1.46 * s,
      z - 0.3 * s,
      0.21 * s,
      0.73 * s,
      0.24 * s,
      0x71534b,
    );
  }
  for (const [x, z] of [
    [5.5, 2],
    [7, 3],
    [5.6, 8],
    [7.2, 9],
    [4, 11],
    [2.5, 12],
    [6, 12],
    [-6, 9],
    [-5, 11],
  ])
    house(x, z, 0.85);
  const hall = ground(6, 5.6);
  add("cyl", 6, hall + 0.7, 5.6, 2.45, 1.9, 2.45, 0xd3b688);
  add("dome", 6, hall + 1.62, 5.6, 2.64, 2.5, 2.64, 0xc16a35);
  add("cyl", 6, hall + 2.93, 5.6, 0.32, 0.58, 0.32, 0xe7ae53);
  for (let j = 0; j < 16; j++) {
    const a = (j * Math.PI) / 8;
    add(
      "box",
      6 + 1.22 * Math.sin(a),
      hall + 0.96,
      5.6 + 1.22 * Math.cos(a),
      0.24,
      0.65,
      0.06,
      0xffb331,
      a,
    );
  }
  const gy = ground(...goal);
  for (let j = 0; j < 34; j++) {
    let a = (j * Math.PI) / 17;
    add(
      "box",
      3 + 1.46 * Math.sin(a),
      gy + 0.19,
      8 + 1.46 * Math.cos(a),
      0.26,
      0.68,
      0.34,
      0xab956e,
      a,
    );
  }
  for (let i = 0; i < 670; i++) {
    const z = -10 - rand() * 12,
      x = river(z) + (rand() > 0.5 ? 1 : -1) * (1.35 + rand() * 1.35);
    const r = 0.14 + rand() * 0.94;
    add(
      "rock",
      x,
      ground(x, z),
      z,
      r,
      r * 0.84,
      r,
      [0x626855, 0x454c49, 0xa49170][i % 3],
      rand(),
    );
  }
  for (let i = 0; i < 1300; i++) {
    let x = rand() * 16 - 8,
      z = rand() * 32 - 16;
    if (Math.abs(x) < 5 || z < -9 || (x > 4 && z > 1 && z < 12)) continue;
    let r = 0.04 + rand() * 0.22;
    add("rock", x, ground(x, z), z, r, r, r, 0xa4a165);
  }
  for (let j = 0; j < 14; j++) {
    let a = (j * Math.PI) / 7;
    add(
      "cyl",
      6 + 1.21 * Math.sin(a),
      hall + 0.65,
      5.6 + 1.21 * Math.cos(a),
      0.12,
      1.92,
      0.12,
      0xffe4ae,
    );
  }
  add("cyl", 6, hall + 1.68, 5.6, 2.71, 0.13, 2.71, 0x553426);
  for (let j = 0; j < 3; j++) {
    let x = 3.8 + j * 1.13,
      z = -4.5 - j * 0.45;
    add("box", x, ground(x, z) + 0.13, z, 1.08, 0.18, 3.6, 0x845a25, 0, 0.01);
  }
  flush();
  const crop = new T.InstancedMesh(
    geom.box,
    new T.MeshStandardMaterial({ color: 0xfcc550 }),
    1050,
  );
  for (let i = 0; i < 1050; i++) {
    let j = i % 3,
      x = 3.8 + j * 1.13 + ((Math.floor(i / 3) % 7) - 3) * 0.142,
      z = -4.5 - j * 0.45 + Math.floor(i / 21) * 0.068 - 1.7;
    put(crop, i, x, ground(x, z) + 0.37, z, 0.085, 0.35 + rand() * 0.24, 0.073);
  }
  scene.add(crop);
  const blue = new T.MeshStandardMaterial({
    color: 0x1dabb9,
    roughness: 0.23,
    metalness: 0.14,
  });
  blue.onBeforeCompile = (shader) => {
    shader.uniforms.riverTime = { value: 0 };
    blue.userData.shader = shader;
    shader.vertexShader =
      "varying vec3 loc;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vec4 localP=vec4(transformed,1.);
#ifdef USE_INSTANCING
localP=instanceMatrix*localP;
#endif
loc=(modelMatrix*localP).xyz;`,
      );
    shader.fragmentShader =
      "uniform float riverTime; varying vec3 loc;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
vec2 p=loc.xz*vec2(4.,2.2)-vec2(0.,riverTime*2.);
float ripple=sin(p.x+cos(p.y*2.))+cos(p.y*3.+sin(p.x*3.))+sin(p.y*7.+cos(p.x*5.))*.52;
outgoingLight=mix(vec3(.002,.085,.125),vec3(.035,.52,.47),.47+ripple*.15)+vec3(.63,.89,.93)*smoothstep(1.62,2.45,ripple);
#include <opaque_fragment>`,
      );
  };
  const fallGeo = new T.PlaneGeometry(1, 1, 18, 96);
  for (let i = 0; i < fallGeo.attributes.position.count; i++) {
    const z = -22 + Math.floor(i / 19) * 0.13,
      x = river(z) + ((i % 19) - 9) * (0.175 + 0.014 * Math.sin(z * 3));
    fallGeo.attributes.position.setXYZ(i, x, ground(x, z) + 0.055, z);
  }
  fallGeo.computeVertexNormals();
  const fall = new T.Mesh(fallGeo, blue);
  scene.add(fall);
  const pool = new T.Mesh(geom.cyl, blue),
    lake = new T.Mesh(geom.cyl, blue);
  pool.scale.set(2.65, 0.2, 2.65);
  lake.scale.set(3.35, 0.55, 3.35);
  lake.position.set(-4, ground(...source) - 0.15, -10);
  scene.add(pool, lake);
  const waterGeo = new T.PlaneGeometry(34, 64, N - 1, H - 1);
  waterGeo.rotateX(-Math.PI / 2);
  const streams = new T.Mesh(waterGeo, blue);
  scene.add(streams);
  const foam = new T.InstancedMesh(
    geom.rock,
    new T.MeshBasicMaterial({ color: 0xdfffff }),
    550,
  );
  const plants = new T.InstancedMesh(geom.cone, mat, 620);
  scene.add(foam, plants);
  for (const m of [foam, plants]) {
    m.frustumCulled = false;
    m.count = 0;
  }
  const ring = new T.Mesh(
    new T.RingGeometry(0.66, 0.73, 48),
    new T.MeshBasicMaterial({
      color: 0x88ffe4,
      side: T.DoubleSide,
      depthTest: false,
      transparent: true,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 9;
  scene.add(ring);
  const brush = new T.Mesh(
    geom.rock,
    new T.MeshBasicMaterial({ color: 0xffce76 }),
  );
  brush.visible = false;
  scene.add(brush);
  function put(m, i, x, y, z, w, h, d) {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
  }
  let mode = 0,
    load = 18,
    spent = 0,
    stroke,
    prev,
    finished = false,
    flow = [],
    clock = 0,
    elapsed = 0;
  const limit = 610;
  function bed(i) {
    return base[i] + (cuts[i] === 1 ? -0.59 : cuts[i] === 2 ? 0.88 : 0);
  }
  function rebuild() {
    spent = 0;
    let trees = 0;
    for (let i = 0; i < total; i++) {
      if (cuts[i]) spent++;
      const d = dist(X(i), Z(i), source);
      land.attributes.position.setY(
        i,
        d < 1.75 ? Math.min(bed(i), lake.position.y - 0.16) : bed(i),
      );
      const c =
        cuts[i] === 1
          ? new T.Color(0x795236)
          : cuts[i] === 2
            ? new T.Color(0xab7342)
            : soil[i];
      colors.setXYZ(i, c.r, c.g, c.b);
      if (cuts[i] === 3) {
        put(plants, trees++, X(i), base[i] + 0.45, Z(i), 0.65, 1.35, 0.65);
      }
    }
    plants.count = trees;
    plants.instanceMatrix.needsUpdate = true;
    land.attributes.position.needsUpdate = colors.needsUpdate = true;
    land.computeVertexNormals();
    land.computeBoundingSphere();
    renderer.shadowMap.needsUpdate = true;
    el("#stock").textContent = "⛏ " + (limit - spent);
    wet.clear();
    flow = [];
    clock = 0;
    for (let i = 0; i < total; i++)
      waterGeo.attributes.position.setY(i, base[i] - 0.74);
    waterGeo.attributes.position.needsUpdate = true;
    // Flood the connected excavated cells downhill. A shallow lip is passable.
    for (let i = 0; i < total; i++)
      if (cuts[i] === 1 && dist(X(i), Z(i), source) <= 1.85) {
        flow.push([i, 0]);
        wet.add(i);
      }
    for (let j = 0; j < flow.length; j++) {
      const [i, t] = flow[j];
      for (const step of [1, -1, N, -N]) {
        const n = i + step;
        if (cuts[n] !== 1 || wet.has(n) || bed(n) > bed(i) + 0.082) continue;
        flow.push([n, t + 1]);
        wet.add(n);
      }
    }
  }
  const hint = (msg) => (el("#hint").textContent = msg);
  const initial = () =>
    hint(
      tr(
        "바위를 돌아 수원과 저수지를 이으세요",
        "Dig around the rocks to reach the reservoir",
      ),
    );
  function reset() {
    cuts.fill(0);
    history.length = 0;
    load = 18;
    finished = false;
    stroke = null;
    rebuild();
    initial();
  }
  reset();
  const tools = ui.querySelectorAll(".tools button");
  tools.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (finished) return;
        if (i === 3) {
          if (history.length) {
            cuts.set(history.pop());
            rebuild();
            initial();
          }
          return;
        }
        mode = i;
        tools.forEach((item, j) => item.classList.toggle("active", j === mode));
        hint(
          [
            tr("물을 보낼 길을 그리세요", "Carve a channel"),
            tr("흐름을 막을 곳을 쓸어 올리세요", "Drag to raise a dam"),
            tr("빈 땅에 나무를 심으세요", "Paint trees on dry ground"),
          ][i],
        );
      }),
  );
  el("#reset").onclick = reset;
  const ray = new T.Raycaster();
  function carve(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      ),
      camera,
    );
    const p = ray.intersectObject(terrain, false)[0]?.point;
    if (!p) return;
    const q = [p.x, p.z];
    prev ??= q;
    let steps = Math.ceil(dist(...prev, q) * 5) || 1;
    for (let j = 1; j <= steps; j++) {
      const x = prev[0] + ((p.x - prev[0]) * j) / steps,
        z = prev[1] + ((p.z - prev[1]) * j) / steps;
      if (Math.abs(x) > 7 || Math.abs(z) > 13) continue;
      const i = idx(x, z);
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++) {
          const n = i + a * N + b;
          if (
            blocked.has(n) ||
            dist(X(n), Z(n), goal) < 1.1 ||
            dist(X(n), Z(n), source) < 1.1 ||
            Math.hypot(X(n) - x, Z(n) - z) > 0.68
          )
            continue;
          if (!cuts[n] && spent >= limit) continue;
          if (!cuts[n]) spent++;
          cuts[n] = mode + 1;
        }
    }
    prev = q;
    brush.visible = true;
    brush.position.copy(p);
    brush.scale.setScalar(0.5);
    const old = flow.length ? clock : 0;
    rebuild();
    clock = old;
  }
  canvas.onpointerdown = (e) => {
    if (stroke != null || finished) return;
    stroke = e.pointerId;
    canvas.setPointerCapture(stroke);
    history.push(cuts.slice());
    if (history.length > 32) history.shift();
    prev = null;
    carve(e);
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId === stroke) carve(e);
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (stroke !== e.pointerId) return;
        stroke = null;
        brush.visible = false;
        if (!flow.some(([i]) => dist(X(i), Z(i), goal) < 1.9))
          hint(
            spent >= limit
              ? tr(
                  "굴착량 소진 · 되돌려 더 짧게 파세요",
                  "Out of soil budget · Undo and shorten the route",
                )
              : flow.length
                ? tr(
                    "물길 끝에서 저수지까지 이어주세요",
                    "Continue from the water’s edge",
                  )
                : tr("수원 가장자리에서 시작하세요", "Start at the spring"),
          );
      };
  const vec = new T.Vector3();
  function label(sel, x, y, z) {
    vec.set(x, y, z).project(camera);
    Object.assign(el(sel).style, {
      left: (vec.x + 1) * 50 + "%",
      top: (1 - vec.y) * 50 + "%",
    });
  }
  function resize() {
    const w = ui.clientWidth,
      h = ui.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h,
      hh = Math.max(15, 9.5 / aspect);
    Object.assign(camera, {
      left: -hh * aspect,
      right: hh * aspect,
      top: hh,
      bottom: -hh,
    });
    camera.position.set(0, 48, 32);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    label("#spring", -4, 2.55, -10);
    label("#tank", 3, gy + 1.7, 8);
  }
  resize();
  window.addEventListener("resize", resize);
  let last = 0,
    frame;
  function draw(now) {
    if (now - last < 31) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    elapsed += dt;
    clock += dt * 26;
    let count = 0,
      bits = 0,
      connected = false,
      front = start;
    for (const [i, t] of flow) {
      if (t > clock) break;
      front = i;
      const x = X(i),
        z = Z(i),
        y = bed(i) + 0.29 + 0.025 * Math.sin(elapsed * 5 - t);
      waterGeo.attributes.position.setY(i, y + 0.13);
      if (dist(x, z, goal) < 1.9) connected = true;
      if (i % 5 === 0)
        put(
          foam,
          bits++,
          x,
          y + 0.14,
          z + ((elapsed * 0.85 + i * 0.31) % 0.5) - 0.25,
          0.065,
          0.04,
          0.19,
        );
    }
    for (let i = 0; i < 140; i++) {
      const u = (elapsed * 0.37 + i * 0.018) % 1,
        x = river(-22 + u * 11) + Math.sin(i * 9) * 1.31,
        z = -22 + u * 11;
      const y = ground(x, z) + 0.16;

      put(foam, bits++, x, y + 0.035, z, 0.05, 0.1, 0.24);
    }
    if (blue.userData.shader)
      blue.userData.shader.uniforms.riverTime.value = elapsed;
    waterGeo.attributes.position.needsUpdate = true;
    crop.material.color
      .set(0xffb439)
      .lerp(new T.Color(0x81d52f), (load - 18) / 82);
    foam.count = bits;
    foam.instanceMatrix.needsUpdate = true;
    ring.position.set(
      X(front),
      front === start ? 1.72 : bed(front) + 0.55,
      Z(front),
    );
    ring.scale.setScalar(1 + 0.09 * Math.sin(elapsed * 4));
    if (connected && !finished) {
      load = Math.min(100, load + dt * 20);
      hint(
        tr(
          "물이 도착했습니다 · 저수지 충전 중",
          "Water flowing · Filling reservoir",
        ),
      );
      if (load === 100) {
        finished = true;
        const best = Math.min(spent, Number(localStorage.deltaBest) || limit);
        localStorage.deltaBest = best;
        hint(
          tr("마을 복구 성공 · 굴착량 ", "Village restored · Soil ") +
            spent +
            tr(" · 최고 ", " · Best ") +
            best +
            "　↻",
        );
      }
    }
    pool.position.set(3, gy - 0.22 + load * 0.006, 8);
    el("#tank").textContent = "◈ " + Math.floor(load) + "%";
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return new Promise(
    (resolve) =>
      (el("#leave").onclick = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", resize);
        scene.traverse((o) => {
          o.geometry?.dispose();
          o.material?.dispose();
          if (o.isInstancedMesh) o.dispose();
        });
        texture.dispose();
        sun.shadow.dispose();
        renderer.dispose();
        ui.remove();
        resolve();
      }),
  );
}
