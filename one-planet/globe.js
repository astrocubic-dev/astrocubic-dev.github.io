let angle = 0.6,
  zoom = 1;
const actions = () => [
  ["sea", "바다 확장", "Oceans", "+6 수분　−2 열", "+6 water　−2 heat"],
  ["trees", "숲 조성", "Forests", "+6 숲　−2 수분", "+6 forest　−2 water"],
  ["life", "생명 진화", "Evolution", "+3 숲　+2 기술", "+3 forest　+2 tech"],
  ["city", "도시 건설", "City", "+7 기술　+4 열", "+7 tech　+4 heat"],
  ["clean", "대기 정화", "Clean air", "−6 열　−12 위험", "−6 heat　−12 risk"],
  ["rock", "운석 유도", "Asteroid", "+9 기술　+25 위험", "+9 tech　+25 risk"],
  [
    "lava",
    "화산 활성화",
    "Volcano",
    "+10 기술　−3 숲　+6 열　+30 위험",
    "+10 tech　−3 forest　+6 heat　+30 risk",
  ],
  [
    "space",
    "우주 개발",
    "Spaceflight",
    "+5 기술　−2 수분",
    "+5 tech　−2 water",
  ],
];
function actionName(k) {
  return k === "arrival"
    ? tr("개척자 도착", "New settler")
    : k === "storm"
      ? tr("대재난 · 숲 −15 기술 −10", "Cataclysm · forest −15 tech −10")
      : actions().find((a) => a[0] === k)?.[ko ? 1 : 2] || "";
}
function shader(el) {
  const gl = el.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
  });
  if (!gl) return;
  const prog = gl.createProgram();
  for (const [kind, source] of [
    [
      gl.VERTEX_SHADER,
      "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}",
    ],
    [
      gl.FRAGMENT_SHADER,
      `
 precision highp float;
 uniform vec4 world;
 uniform vec3 eye;
 uniform vec3 sites[5];
 uniform vec4 view;
 // Sample the volume at the rotated sphere normal. No planar UV or polar seam.
 vec4 hash4(vec4 p){
   p=fract(p*.1031);
   p*=p+33.33;
   return fract(p*(p+p));
 }
 float noise(vec3 p){
   vec3 cell=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   vec4 corners=dot(cell,vec3(1.,157.,113.))+vec4(0.,1.,157.,158.);
   vec4 values=mix(hash4(corners),hash4(corners+113.),f.z);
   vec2 rows=mix(values.xz,values.yw,f.x);
   return mix(rows.x,rows.y,f.y);
 }
 float fb(vec3 p){
   float sum=0., weight=.52;
   // Rotate the lattice between octaves to avoid axis-aligned ridges.
   const mat3 turn=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
   for(int i=0;i<5;i++){
     sum+=weight*noise(p);
     p=turn*p*2.04+vec3(3.1,7.7,1.2);
     weight*=.49;
   }
   return sum;
 }
 vec3 spin(vec3 n,float a){
   return vec3(n.x*cos(a)+n.z*sin(a),n.y,n.z*cos(a)-n.x*sin(a));
 }
 void main(){
   vec2 xy=(gl_FragCoord.xy/512.-.5)*2.35/view.z;
   float r=length(xy);
   if(eye.z==0. && r>=1.){gl_FragColor=vec4(.21,.67,1.,.56*exp(-24.*(r-1.)));return;}
   vec3 n=vec3(xy,sqrt(max(0.,1.-r*r)));
   if(eye.z>0.){
     vec2 uv=(gl_FragCoord.xy/512.*1000.-vec2(500.,715.))/570.;
     vec3 ray=normalize(vec3(uv.x,-.8660254-.5*uv.y,-.5+.8660254*uv.y));
     vec3 cam=eye/1800.;
     float b=dot(cam,ray);
     float h=b*b-dot(cam,cam)+1.;
     if(h<0. || b>0.){
       gl_FragColor=vec4(vec3(.16,.55,1.)*exp(-24.*abs(h)),.68);return;
     }
     vec3 hit=cam-ray*(b+sqrt(h));
     n=hit*vec3(1.,-1.,1.);
     r=1.-max(0.,-dot(hit,ray));
   }
   vec3 o=spin(n,view.x);
   vec3 seed=vec3(4.1,8.9,2.5)+mod(view.w*vec3(3.,7.,13.),29.);
   vec3 p=o*3.35+seed;
   float detail=fb(o*24.+seed);
   float land=fb(p)+.16*(detail-.5)-.36-world.x*.38;
   vec3 light=normalize(vec3(-.85,.63,.33));
   float sun=smoothstep(-.22,.72,dot(n,light));
   float coast=exp(-abs(land)*37.);
   vec3 ocean=mix(vec3(.009,.062,.203),vec3(.03,.59,.68),coast);
   if(eye.z>0.){
     float ridges=fb(o*90.+seed);
     float relief=fb(o*320.+seed);
     ocean*=.75+.5*ridges+.15*sin(700.*o.x+view.y*2.+relief*14.);
     land+=.045*(ridges-.5);
     detail=mix(detail,relief,.45);
   }
   float moist=fb(o*7.1+seed.yzx);
   float veg=smoothstep(.45-world.y*.42,.73-world.y*.42,moist);
   vec3 rock=mix(vec3(.69,.46,.25),vec3(.055,.39,.24),veg);
   rock=mix(rock,vec3(.8,.76,.69),smoothstep(.12,.29,land));
   rock*=.48+.66*detail+.35*noise(o*144.);
   vec3 base=mix(ocean,rock,smoothstep(-.003,.003,land));
   base=mix(base,vec3(.93,.99,1.),smoothstep(.91,.99,abs(n.y)+.18*detail-.2*world.w));
   if(eye.z>0.){
     sun=.6+.36*sun;
     for(int i=0;i<5;i++){
       vec3 site=sites[i];
       float dist=length(n.xy*1800.-site.xy);
       if(site.z>0.)base=mix(base,site.z<1.5?ocean+vec3(.0,.26,.33):site.z<2.5?vec3(.07,.64,.28)*(.55+detail):site.z<3.5?vec3(.25,.8,1.):vec3(1.,.29,.04),1.-smoothstep(46.,95.,dist+detail*20.));
     }
   }
   vec3 color=base*(.075+sun*1.22);
   if(land>0.)color+=vec3(1.,.55,.13)*step(.86-.25*world.z,noise(o*195.))*smoothstep(.42,.74,moist)*(1.-sun);
   vec3 air=spin(n,view.x+view.y*.003);
   vec3 q=air*6.8+seed.zxy;
   float swirl=fb(q*.63);
   float clouds=smoothstep(.525,.745,fb(q+vec3(swirl,-swirl,swirl)*1.8));
   color=mix(color,vec3(.85,.93,1.)*(.12+sun),clouds*(eye.z>0.?.15:.87));
   float rim=pow(eye.z>0.?r:1.-n.z,2.4);
   color+=vec3(.11,.56,1.)*rim*(.55+sun);
   color+=vec3(1.,.32,.08)*world.w*world.w*.17;
   gl_FragColor=vec4(color,1.);
 }
`,
    ],
  ]) {
    const sh = gl.createShader(kind);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error("WebGL");
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const p = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const world = gl.getUniformLocation(prog, "world"),
    view = gl.getUniformLocation(prog, "view");
  const eye = gl.getUniformLocation(prog, "eye"),
    sites = gl.getUniformLocation(prog, "sites[0]");
  return (t, w) => {
    gl.uniform3fv(eye, camera || [0, 0, 0]);
    if (camera) gl.uniform3fv(sites, footprints);
    gl.uniform4f(
      world,
      w.water / 100,
      w.forest / 100,
      w.tech / 100,
      w.heat / 100,
    );
    gl.uniform4f(view, angle, t, zoom, w.season % 256);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
function renderPlanet() {
  let el = $("#globe"),
    draw;
  if (mode === "cinema")
    try {
      draw = shader(el);
    } catch {
      el.replaceWith((el = el.cloneNode()));
    }
  if (!draw) {
    const c = el.getContext("2d");
    draw = (t, w) => {
      c.clearRect(0, 0, 512, 512);
      const s = mode === "cinema" ? 3 : mode === "ascii" ? 11 : 7;
      c.font = "11px monospace";
      for (let j = 0; j < 512; j += s)
        for (let i = 0; i < 512; i += s) {
          const x = (i - 256) / (217 * zoom),
            y = (j - 256) / (217 * zoom),
            z = Math.sqrt(1 - x * x - y * y);
          if (!z) continue;
          const u = Math.atan2(x, z) + angle,
            b =
              Math.sin(u * 3 + y * 7) +
              Math.sin(6 * u - y * 12) +
              Math.sin(7 * u + y * 4) +
              0.32 * Math.sin(22 * u + y * 29);
          const l = Math.max(0.16, 0.48 * z - 0.62 * x - 0.4 * y + 0.25);
          c.fillStyle =
            "hsl(" +
            (Math.abs(y) > 0.88
              ? 190
              : b > w.water / 35 - 0.8
                ? 164 - w.heat
                : 207) +
            " 72% " +
            l * (Math.abs(y) > 0.88 ? 89 : 42) +
            "%)";
          if (mode === "ascii")
            c.fillText("·:+*#@"[Math.min(5, Math.floor(l * 5))], i, j);
          else if (mode === "led") {
            c.beginPath();
            c.arc(i, j, s * 0.4, 0, 7);
            c.fill();
          } else c.fillRect(i, j, s, s);
        }
    };
  }
  if (mode === "cinema" && el.getContext("webgl")) el.dataset.depth = "1";
  let drag,
    last = 0;
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId);
    drag = e.clientX;
  };
  el.onpointermove = (e) => {
    if (drag != null) {
      angle += (drag - e.clientX) * 0.012;
      drag = e.clientX;
    }
  };
  el.onlostpointercapture = el.onpointerup = () => {
    drag = null;
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame(t) {
    if (!el.isConnected) return;
    if (
      screen !== "delta" &&
      !document.hidden &&
      t - last > (camera ? 15 : 45)
    ) {
      if (screen === "home" && drag == null && !reduced)
        angle += Math.min(t - last, 80) * 0.00009;
      draw(reduced ? 0 : t / 1000, data.world);
      last = t;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function planetHome() {
  camera = null;
  root.innerHTML =
    tabs() +
    '<h1>ONE PLANET</h1><div id="age" class="tag"></div><canvas id="globe" width="512" height="512"></canvas><div class="row">' +
    button("zoomout", "−") +
    '<select id="region" aria-label="Region">' +
    names()
      .map((n, i) => '<option value="' + i + '">' + n + "</option>")
      .join("") +
    "</select>" +
    button("zoomin", "＋") +
    "</div>" +
    '<section class="deltaCall"><small>DAWN DELTA　 /　 01</small><strong>' +
    tr("마을에 물을 보내세요 · 개인 연습", "Water the valley · Solo") +
    "</strong>" +
    button(
      "delta",
      tr("지표면으로 내려가기　↓", "Descend to the valley　↓"),
      "primary",
    ) +
    "</section>" +
    briefing() +
    '<section class="panel"><div id="meters" class="meter"></div><p id="head"></p></section><div class="row">' +
    button("settlers", tr("내 정착민", "Settlers")) +
    button("archive", tr("역사관", "Archive")) +
    button("guide", tr("안내", "Guide")) +
    '</div><div class="panel" id="summary"><header><b>PLANET TIMES</b>' +
    button("share", tr("공유", "Share")) +
    '</header><p id="headline"></p><div id="feed"></div></div>' +
    go("after-you", "AFTER YOU");
  $("#task").onchange = (e) => {
    task = +e.target.value;
    $("#effect").textContent = effect();
  };
  $("#region").value = region;
  $("#region").onchange = (e) => {
    region = +e.target.value;
    angle = (region * Math.PI) / 3;
  };
  updateWorld();
  renderPlanet();
}
function updateWorld() {
  const w = data.world,
    age =
      w.tech >= 85
        ? 4
        : w.tech >= 40
          ? 3
          : w.forest >= 35
            ? 2
            : w.water >= 35
              ? 1
              : 0;
  $("#age").textContent =
    "N° " +
    String(w.season + 1).padStart(3, "0") +
    "　·　" +
    tr(
      ["태동기", "해양기", "생명기", "문명기", "우주시대"][age],
      ["MAGMA", "OCEAN", "LIFE", "CIVILIZATION", "SPACE"][age],
    ) +
    "　·　" +
    status();
  $("#meters").innerHTML = ["water", "forest", "tech", "heat"]
    .map(
      (k, i) =>
        "<span>" +
        tr(["수분", "숲", "기술", "열"][i], k) +
        "<b>" +
        w[k] +
        '</b><i style="background:linear-gradient(to right,' +
        ["#63d8ff", "#76efbb", "#c8aaff", "#ff9970"][i] +
        " " +
        w[k] +
        '%,#ffffff20 0)"></i></span>',
    )
    .join("");
  $("#head").textContent =
    tr("행동력 ", "Energy ") +
    data.energy +
    "/6　·　" +
    tr("위험 ", "Risk ") +
    w.risk +
    "%　·　" +
    tr("정착민 ", "Settlers ") +
    w.citizens;
  if (data.energy < 6 && !data.offline)
    $("#head").textContent +=
      tr(" · 충전 ", " · +1 in ") + Math.ceil(data.next / 60) + tr("분", "m");
  const events = data.news || [];
  $("#headline").textContent = tr(
    "이번 시즌 " +
      w.turns +
      "번의 선택으로 정착민 " +
      w.citizens +
      "명의 세계가 달라졌습니다.",
    "This season · " + w.turns + " actions and " + w.citizens + " arrivals.",
  );
  const day = data.daily?.[0];
  if (day)
    $("#headline").textContent =
      day.day +
      " UTC · " +
      tr(
        "새 정착민 " +
          day.arrivals +
          "명, 행성 변화 " +
          (day.changes - day.arrivals) +
          "건. " +
          (w.risk >= 70
            ? "대재난 경보가 발령됐습니다."
            : w.forest >= 50
              ? "행성의 절반이 녹지로 덮였습니다."
              : "생태계가 변화하고 있습니다."),
        day.arrivals +
          " arrivals, " +
          (day.changes - day.arrivals) +
          " events. " +
          (w.risk >= 70 ? "Disaster warning." : "The biosphere is evolving."),
      );
  $("#feed").innerHTML =
    events
      .slice(0, 7)
      .map(
        (e) =>
          "<section>" +
          e.created.slice(5, 16).replace("T", " ") +
          " UTC　" +
          names()[e.region] +
          " · " +
          actionName(e.kind) +
          (e.mine ? " ✦" : "") +
          "</section>",
      )
      .join("") || tr("첫 변화를 만들어 보세요.", "Make the first change.");
}
async function planetAction(id) {
  if (id === "delta") {
    busy = true;
    const { valley } = await import("./delta.mjs?v=4");
    const exit = valley(ko);
    screen = "delta";
    exit.then(() => {
      home();
      refresh();
    });
    return;
  }
  if (id === "zoomin" || id === "zoomout") {
    zoom = Math.min(1.8, Math.max(0.7, zoom + (id === "zoomin" ? 0.2 : -0.2)));
    return;
  }
  if (id === "guide")
    return dialog(
      "ONE PLANET",
      "<section>" +
        instructions() +
        "</section>" +
        tr(
          "<section>지구를 돌려 보고 지역을 고르세요. 모든 참가자가 같은 행성을 바꿉니다. 지역은 사건이 기록되는 장소이며 효과는 전 지구에 적용됩니다.</section><section>한 번에 행동력 1개를 쓰고 2시간마다 1개씩, 최대 6개까지 회복합니다. 위험이 100에 도달하고 3개 이상의 계정이 위험 행동을 하면 대재난이 발생합니다.</section><section>6시간마다 기후와 숲이 서로 영향을 줍니다. 한 시즌은 30일이며 개척자 기록은 남습니다. 실제 과학 예측이 아닌 게임입니다.</section>",
          "<section>Rotate the globe, pick a region and change the shared world. Events are local, effects global. One energy per move. Recover one every two hours up to six.</section><section>At 100 risk with three contributors a disaster strikes. Climate and forests interact every six hours. Each season lasts 30 days. This is a fictional simulation.</section>",
        ),
    );
  if (id === "archive")
    return dialog(
      tr("역사관", "Archive"),
      (data.daily || [])
        .map(
          (v) =>
            "<section>" +
            v.day +
            "　" +
            v.arrivals +
            tr("명 도착 · 재난 ", " arrivals · storms ") +
            v.storms +
            "</section>",
        )
        .join("") +
        [data.world, ...(data.history || [])]
          .map(
            (w) =>
              "<section>№ " +
              (w.season + 1) +
              " · " +
              w.citizens +
              tr("명 정착 · 재난 ", " settlers · storms ") +
              w.disaster +
              " · " +
              tr("기술 ", "Tech ") +
              w.tech +
              "</section>",
          )
          .join(""),
    );
  if (id === "settlers")
    return dialog(
      tr("내 정착민", "Settlers"),
      (data.mine || [])
        .map((e) => {
          const days = Math.floor(
              (Date.now() - Date.parse(e.created)) / 86400000,
            ),
            job = (e.id + e.region) % 4;
          const local = e.local_event;
          const duty =
            local === "storm"
              ? tr("재난 복구팀 합류", "Rebuilding after disaster")
              : local === "city"
                ? tr("신도시 이주", "Moved to a new city")
                : local === "space"
                  ? tr("우주 탐사단 합류", "Joined the space mission")
                  : local === "trees" || local === "life"
                    ? tr("생태 보호구역 근무", "Working at a sanctuary")
                    : null;
          return (
            "<section>№ " +
            e.id +
            "　" +
            names()[e.region] +
            " · " +
            e.created.slice(0, 10) +
            "<br>" +
            tr(
              ["생태학자", "탐험가", "기술자", "천문학자"][job],
              ["Ecologist", "Explorer", "Engineer", "Astronomer"][job],
            ) +
            " · " +
            (e.season !== data.world.season
              ? tr("역사관", "Archived")
              : days > 6
                ? tr("연구소장", "Director")
                : days > 1
                  ? tr("지역 대표", "Delegate")
                  : tr("정착 중", "Settling")) +
            (duty ? "<br>" + duty : "") +
            (e.local_event
              ? "<br>" +
                tr("지역 소식 · ", "Local · ") +
                actionName(e.local_event)
              : "") +
            "</section>"
          );
        })
        .join("") ||
        tr(
          "AFTER YOU에서 오늘의 첫 탈출에 성공하면 이곳에 도착합니다.",
          "Escape in AFTER YOU to send a settler here.",
        ),
    );
  if (id === "practice" || id === "launch") return fly(id === "practice");
  if (id === "sync") return land();
}
boot();
