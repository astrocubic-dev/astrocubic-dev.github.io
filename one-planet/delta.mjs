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
  const W = 852,
    H = 1846,
    N = 143,
    M = 309,
    total = N * M;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, W, H, 0, 0.1, 2000);
  camera.position.z = 1000;
  const X = (i) => (i % N) * 6,
    Y = (i) => (Math.floor(i / N) * H) / (M - 1);
  const source = [221, 466],
    goal = [519, 1167];
  const dist = (x, y, [a, b]) => Math.hypot(x - a, y - b);
  const cuts = new Uint8Array(total),
    history = [],
    heights = new Float32Array(total);
  const arrival = new Float32Array(total),
    field = new T.BufferAttribute(new Float32Array(total * 3), 3);
  const land = new T.PlaneGeometry(W, H, N - 1, M - 1);
  land.translate(W / 2, H / 2, 0);
  land.setAttribute("field", field);
  const texture = new T.TextureLoader().load(
    new URL("valley.webp", import.meta.url).href,
    () => (el("#hint").style.opacity = 1),
    undefined,
    () => hint(tr("배경을 불러오지 못했습니다", "Terrain unavailable")),
  );
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const uniforms = {
    outlet: { value: new T.Vector2(-1000, -1000) },
    art: { value: texture },
    time: { value: 0 },
    front: { value: 0 },
    fill: { value: 0.18 },
    cursor: { value: new T.Vector2(...source) },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
attribute vec3 field;
varying vec3 channel;
varying vec2 uv0;
void main(){
 uv0=uv; channel=field;
 vec3 pos=position;
 pos.y-=channel.x*8.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`,
    fragmentShader: `
varying vec3 channel;
varying vec2 uv0;
uniform sampler2D art;
uniform float time,front,fill;
uniform vec2 cursor,outlet;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float oval(vec2 p,vec2 center,vec2 radius){return length((p-center)/radius);}
void main(){
 vec2 p=vec2(uv0.x,1.-uv0.y)*vec2(852.,1846.);
 vec3 c=texture2D(art,uv0).rgb;
 float grain=noise(p*.45),stone=noise(p*.16);
 float amt=channel.x+.18*(grain-.5)+.12*(stone-.5);
 float route=channel.y/max(.001,channel.z);
 float moving=front-route;
 float wave=noise(vec2(p.x*.069,p.y*.056-time*2.8));
 float creek=step(1385.,p.y)+1.-step(520.,p.y);
 float cyan=smoothstep(.03,.19,c.b-c.r)*creek;
 float sparkle=noise(vec2(p.x*.12,p.y*.36-time*4.));
 float cascade=(1.-smoothstep(.66,1.,oval(p,vec2(190.,363.),vec2(46.,66.))))*smoothstep(.27,.67,c.b);
 c+=vec3(.57,.81,.93)*(cyan*(.26*smoothstep(.72,.98,sparkle)+.13*(wave-.5))+cascade*.46*(wave+sparkle-.73));
 // Wind curls the chimney plume above the copper-roofed house.
 if (p.y>1070. && p.y<1250. && p.x>740.) {
   float rise=1250.-p.y;
   float plume=abs(p.x-786.-.34*rise-7.*sin(time*1.8-rise*.06));
   float density=noise(vec2(p.x*.052,p.y*.036+time*1.45));
   float haze=(1.-smoothstep(0.,9.+rise*.26,plume))*smoothstep(0.,20.,rise)*(1.-smoothstep(66.,176.,rise));
   c=mix(c,vec3(.96,.90,.81),haze*density*.71);
 }
 float lantern=1.-smoothstep(0.,24.,length(p-vec2(644.,1053.)));
 c+=vec3(1.,.58,.12)*lantern*(.14+.06*sin(time*3.));
 // Sun on the wheat and the reservoir walls
 if(p.x>595. && p.y>338. && p.y<696.){
 float wheat=smoothstep(.17,.52,c.r-c.b)*smoothstep(.22,.6,c.g);
 c=mix(c,c*vec3(.49,1.12,.82),wheat*(fill-.18));
 }
 float basin=oval(p,vec2(518.,1181.-fill*12.),vec2(86.,41.+fill*6.));
 float pond=1.-smoothstep(.94,1.,basin);
 float rough=grain*.46+stone*.38+.16*noise(p*.84);
 float dirt=smoothstep(.03,.22,abs(channel.x)+.18*(grain-.5))*smoothstep(27.,61.,length(p-vec2(221.,466.)));
 float lip=smoothstep(.12,.52,abs(channel.x)+.25*(grain-.5))*(1.-smoothstep(.5,.78,abs(amt)));
 float slope=dot(vec2(dFdx(channel.x),dFdy(channel.x)),vec2(-6.,5.));
 vec3 earth=mix(vec3(.16,.08,.038),vec3(.69,.45,.22),rough);
 earth*=clamp(.92+slope*.26,.34,1.65);
 earth+=vec3(.25,.19,.085)*lip*rough;
 c=mix(c,earth,dirt);
 float edge=amt+.09*(wave-.5)+.24*(stone-.5);
 float wet=smoothstep(.55,.68,edge)*smoothstep(.05,.32,channel.z)*smoothstep(-1.2,1.,moving+wave);
 // A narrow spillway bridges the stone rim only after the advancing front arrives.
 vec2 axis=vec2(518.,1174.)-outlet;
 float u=clamp(dot(p-outlet,axis)/max(1.,dot(axis,axis)),0.,1.);
 float spill=length(p-outlet-u*axis);
 float pour=step(0.,outlet.x)*(1.-smoothstep(9.,15.,spill+3.*grain))*(1.-smoothstep(.59,.83,u));
 wet=max(wet,pour);
 if(wet>0. || pond>0.){
 float travel=mix(mix(route*.46,p.y*.07,pour),p.y*.04,pond);
 float streak=noise(vec2(p.x*.085+wave+p.y*.043,travel-time*4.8+stone*.7));
 float ripple=noise(vec2(p.x*.115+wave,p.y*.097+travel-time*3.4+streak*2.));
 float shallows=pond>.5?basin*.65:1.-smoothstep(.45,.96,edge);
 vec3 water=mix(vec3(.036,.155,.163),vec3(.135,.575,.54),.47*shallows+.42*streak+.21*grain);
 water+=vec3(.91,.96,1.)*(smoothstep(.65,.96,ripple)*.72+smoothstep(.8,.98,streak)*.38);
 float foam=(1.-smoothstep(.5,.78,edge))*.65+(1.-smoothstep(0.,6.,moving))*.85;
 water=mix(water,vec3(.88,.98,1.),clamp(foam*(rough+streak*.6),0.,1.)*(1.-pond)*.77);
 water=mix(water,vec3(.78,.93,.94),pour*(.3+.45*wave));
 c=mix(c,water,max(wet,pond*(.24+.76*fill)));
 }
 float ring=abs(oval(p,cursor,vec2(33.,19.))-1.);
 c+=vec3(.37,1.,.76)*(.9*(1.-smoothstep(.025,.105,ring))+.22*exp(-5.*ring));
 gl_FragColor=vec4(c,1.);
}`,
  });
  const terrain = new T.Mesh(land, material);
  scene.add(terrain);
  let dirty = false,
    mode = 0,
    load = 18,
    spent = 0,
    stroke,
    prev,
    finished = false,
    flow = [],
    clock = 0,
    elapsed = 0;
  const limit = 1220,
    offsets = [-N, N, -1, 1];
  for (let i = 0; i < total; i++) {
    const x = X(i),
      y = Y(i);
    heights[i] =
      (923 - y) * 0.104 +
      Math.sin(x * 0.023 + y * 0.011) * 3.1 +
      Math.cos(y * 0.03) * 1.1;
  }
  function rock(x, y) {
    return Math.hypot((x - 385) / 102, (y - 773) / 76) < 1;
  }
  function allowed(x, y) {
    return (
      y >= 450 &&
      y < 1208 &&
      x > 109 &&
      x < 715 &&
      !rock(x, y) &&
      !(x > 563 && y < 708) &&
      !(x > 568 && y > 866) &&
      !(x > 490 && y > 1030) &&
      !(x < 210 && y > 1000) &&
      dist(x, y, source) > 21 &&
      dist(x, y, goal) > 98
    );
  }

  // Smooth the bank over the grid while retaining the exact hydraulic connectivity.
  function rebuild() {
    spent = 0;
    flow = [];
    arrival.fill(-1);
    for (let i = 0; i < total; i++) {
      if (!cuts[i]) continue;
      spent++;
      if (cuts[i] === 1 && dist(X(i), Y(i), source) < 79) {
        arrival[i] = 0;
        flow.push(i);
      }
    }
    for (let j = 0; j < flow.length; j++) {
      const i = flow[j];
      for (const n of offsets.map((o) => i + o)) {
        if (cuts[n] !== 1 || arrival[n] >= 0 || heights[n] > heights[i] + 0.44)
          continue;
        arrival[n] = arrival[i] + 1;
        flow.push(n);
      }
    }
    for (let i = 0; i < total; i++) {
      if (
        !cuts[i] &&
        !field.getX(i) &&
        !field.getZ(i) &&
        (Y(i) < 425 || Y(i) > 1230)
      ) {
        land.attributes.position.setZ(i, heights[i]);
        continue;
      }
      let depth = 0,
        wet = 0,
        path = 0;
      for (let a = -2; a <= 2; a++)
        for (let b = -2; b <= 2; b++) {
          const n = i + a * N + b;
          if (!cuts[n]) continue;
          const w = ((3 - Math.abs(a)) * (3 - Math.abs(b))) / 81;
          if (cuts[n] === 1) depth += w;
          if (cuts[n] === 2) depth -= w;
          if (arrival[n] >= 0) {
            wet += w;
            path += arrival[n] * w;
          }
        }
      field.setXYZ(i, depth, path, wet);
      land.attributes.position.setZ(i, heights[i] - depth * 21);
    }
    field.needsUpdate = land.attributes.position.needsUpdate = true;
    el("#stock").textContent = "⛏ " + (limit - spent);
    grow();
  }
  // A planted pine uses tiered sprays radiating around a tapered trunk.
  const vertices = [],
    colors = [];
  let random = 4824;
  const rnd = () => (random = (random * 16807) % 2147483647) / 2147483647;
  function tri(a, b, c, color) {
    vertices.push(...a, ...b, ...c);
    const col = new T.Color(color);
    for (const k of [0.52, 0.77, 1])
      colors.push(col.r * k, col.g * k, col.b * k);
  }
  tri([-3, 0, 0], [3, 0, 0], [0, 94, 0], 0x9c6238);
  for (let j = 0; j < 190; j++) {
    let a = j * 2.4,
      y = 20 + j * 0.42,
      r = (105 - y) * (0.22 + rnd() * 0.18);
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    for (let t = 0; t < 4; t++) {
      const k = (t + 1) * 0.25;
      tri(
        [x * (k - 0.25) - 5, y + 3, z * k],
        [x * (k - 0.25) + 5, y - 2, z * k],
        [x * k, y + 4 + rnd() * 9, z * k + 2],
        Math.cos(a) < -0.1 ? 0xb0be41 : 0x345022,
      );
    }
  }
  const pine = new T.BufferGeometry();
  pine.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  pine.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const forest = new T.InstancedMesh(
    pine,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    96,
  );
  forest.frustumCulled = false;
  scene.add(forest);
  const dummy = new T.Object3D();
  function grow() {
    let j = 0;
    for (let i = 0; i < total && j < 96; i++) {
      if (cuts[i] !== 3 || i % 6 !== 3 || Math.floor(i / N) % 5 !== 2) continue;
      dummy.position.set(X(i), H - Y(i), 108);
      dummy.rotation.set(-0.48, i, 0);
      dummy.scale.setScalar(0.72 + 0.24 * Math.sin(i));
      dummy.updateMatrix();
      forest.setMatrixAt(j++, dummy.matrix);
    }
    forest.count = j;
    forest.instanceMatrix.needsUpdate = true;
  }
  const spray = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xe5ffff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
    240,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  function droplets(x, y) {
    for (let i = 0; i < 240; i++) {
      let u = (i * 0.617 + elapsed * (1.1 + (i % 9) * 0.1)) % 1;
      const waterfall = i < 150;
      const a = i * 2.4,
        reach = u * (12 + (i % 29));
      dummy.position.set(
        (waterfall ? 190 : x) + Math.cos(a) * reach,
        H -
          (waterfall ? 414 : y) +
          u * (1 - u) * ((i % 54) + 36) -
          Math.sin(a) * reach * 0.6,
        140,
      );
      dummy.rotation.set(0, 0, a);
      dummy.scale.setScalar((1 - u) * 1.86);
      dummy.updateMatrix();
      spray.setMatrixAt(i, dummy.matrix);
    }
    spray.count = flow.length ? 240 : 150;
    spray.instanceMatrix.needsUpdate = true;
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
    clock = 0;
    dirty = false;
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
  let width, height, top;
  function resize() {
    const w = ui.clientWidth,
      h = ui.clientHeight;
    width = W;
    height = Math.min(H, (W * h) / w);
    top = (H - height) * 0.466;
    renderer.setSize(w, h, false);
    Object.assign(camera, { top: H - top, bottom: H - top - height });
    camera.updateProjectionMatrix();
    for (const [s, x, y] of [
      ["#spring", 219, 424],
      ["#tank", 518, 1094],
    ]) {
      Object.assign(el(s).style, {
        left: (100 * x) / W + "%",
        top: ((y - top) / height) * 100 + "%",
      });
    }
  }
  resize();
  window.addEventListener("resize", resize);

  function carve(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width,
      y = top + ((e.clientY - rect.top) / rect.height) * height;
    prev ??= [x, y];
    const n = Math.ceil(dist(x, y, prev) / 4) || 1;
    for (let j = 1; j <= n; j++) {
      const a = prev[0] + ((x - prev[0]) * j) / n,
        b = prev[1] + ((y - prev[1]) * j) / n;
      const cell = Math.round(a / 6) + Math.round((b / H) * (M - 1)) * N;
      for (let dx = -4; dx <= 4; dx++)
        for (let dy = -4; dy <= 4; dy++) {
          let i = cell + dx + dy * N;
          if (
            !allowed(X(i), Y(i)) ||
            Math.hypot(X(i) - a, Y(i) - b) >
              23 +
                2.6 * Math.sin(X(i) * 0.07 + Y(i) * 0.081) +
                1.3 * Math.sin(Y(i) * 0.17 - X(i) * 0.103)
          )
            continue;
          if (!cuts[i] && spent >= limit) continue;
          if (!cuts[i]) spent++;
          cuts[i] = mode + 1;
        }
    }
    prev = [x, y];
    dirty = true;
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
        rebuild();
        dirty = false;
        if (!flow.some((i) => dist(X(i), Y(i), goal) < 124))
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
  let last = 0,
    frame;
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 29) return;
    const dt = Math.min(0.12, (now - last) / 1000);
    last = now;
    elapsed += dt;
    if (dirty) {
      rebuild();
      dirty = false;
    }
    clock = flow.length
      ? Math.min(clock + dt * 37, arrival[flow.at(-1)] + 6)
      : 0;
    let tip,
      connected = false,
      nearest = 124;
    uniforms.outlet.value.set(-1000, -1000);
    for (const i of flow) {
      if (arrival[i] > clock) break;
      tip = i;
      const d = dist(X(i), Y(i), goal);
      if (d < nearest) {
        connected = true;
        nearest = d;
        uniforms.outlet.value.set(X(i), Y(i) + 7);
      }
    }
    const [x, y] =
      stroke != null
        ? prev
        : connected
          ? [uniforms.outlet.value.x, uniforms.outlet.value.y]
          : tip
            ? [X(tip), Y(tip)]
            : source;
    uniforms.time.value = elapsed;
    uniforms.front.value = clock;
    uniforms.fill.value = load / 100;
    uniforms.cursor.value.set(x, y);
    droplets(x, y);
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
        const best = Math.min(
          spent,
          Number(localStorage.deltaValleyBest) || limit,
        );
        localStorage.deltaValleyBest = best;
        hint(
          tr("마을 복구 성공 · 굴착량 ", "Village restored · Soil ") +
            spent +
            tr(" · 최고 ", " · Best ") +
            best +
            "　↻",
        );
      }
    }
    el("#tank").textContent = "◈ " + Math.floor(load) + "%";
    renderer.render(scene, camera);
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
        renderer.dispose();
        ui.remove();
        resolve();
      }),
  );
}
