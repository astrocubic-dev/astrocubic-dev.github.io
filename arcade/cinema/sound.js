// Each game downloads only its own pre-rendered sound bank. Times are seconds.
window.FilmSound = (() => {
  const cues = window.CinemaCues;
  const cinema = () => document.documentElement.dataset.graphics === "cinema";
  let ctx,
    buffer,
    pending,
    bus,
    send,
    room,
    rain,
    running = false,
    game = "",
    state = {},
    last = {};
  const voices = new Set();
  const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
  const vary = (amount = 0.07) => 1 + (Math.random() - 0.5) * amount * 2;
  function prepare(context) {
    if (!context || !cinema() || !cues) return;
    if (!ctx) {
      ctx = context;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -15;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.005;
      limiter.release.value = 0.21;
      bus = ctx.createGain();
      bus.gain.value = 0.9;
      bus.connect(limiter).connect(ctx.destination);
      // Decorrelate the two channels with a short, dark impulse response.
      const reverb = ctx.createConvolver();
      const seconds = cues.hunter ? 1.84 : cues.whistle ? 0.73 : 1.3;
      const impulse = ctx.createBuffer(
        2,
        Math.round(ctx.sampleRate * seconds),
        ctx.sampleRate,
      );
      for (let ch = 0; ch < 2; ch++) {
        const b = impulse.getChannelData(ch);
        let sum = 0,
          prev = 0;
        for (
          let i = Math.round(ctx.sampleRate * (0.019 + ch * 0.003));
          i < b.length;
          i++
        ) {
          prev = 0.66 * prev + 0.34 * (Math.random() * 2 - 1);
          b[i] = prev * (1 - i / b.length) ** 4;
          sum += b[i] ** 2;
        }
        const scale = 0.95 / Math.sqrt(sum);
        for (let i = 0; i < b.length; i++) b[i] *= scale;
      }
      reverb.normalize = false;
      reverb.buffer = impulse;
      send = ctx.createGain();
      send.gain.value = cues.hunter ? 0.41 : cues.whistle ? 0.17 : 0.32;
      send.connect(reverb).connect(bus);
    }
    if (!pending && !buffer) {
      pending = fetch("./cinema.mp3?v=26")
        .then((r) => {
          if (!r.ok) throw Error("Audio offline");
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .then((b) => {
          buffer = b;
          if (running) ambience();
        })
        .catch(() => {
          pending = null;
        });
    }
  }
  function voice(name, vol, rate = 1, pan = 0, delay = 0, loop = false) {
    if (
      !buffer ||
      !cues[name] ||
      !cinema() ||
      document.hidden ||
      voices.size > 28
    )
      return;
    const [offset, length] = cues[name],
      src = ctx.createBufferSource(),
      level = ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const start = ctx.currentTime + delay;
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(vol, start + (loop ? 0.48 : 0.002));
    src.connect(level);
    let end = level;
    if (ctx.createStereoPanner) {
      end = ctx.createStereoPanner();
      end.pan.value = clamp(pan, -0.95, 0.95);
      level.connect(end);
    }
    end.connect(bus);
    if (!loop) end.connect(send);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      level.disconnect();
      end.disconnect();
    };
    if (loop) {
      src.loop = true;
      src.loopStart = offset;
      src.loopEnd = offset + length;
      src.start(start, offset);
    } else src.start(start, offset, length);
    return { src, level };
  }
  function hit(name, vol = 0.35, rate = 1, pan = 0, delay = 0) {
    if (!running || !buffer) return;
    const when = ctx.currentTime + delay;
    if (when - (last[name] ?? -1) < 0.057) return;
    last[name] = when;
    voice(name, vol, rate, pan, delay);
  }
  function ambience() {
    if (room || !running || !cinema()) return;
    room = voice("room", game === "hush" ? 0.087 : 0.104, 1, 0, 0, true);
    if (game === "last-train") rain = voice("rain", 0, 1, 0, 0, true);
  }
  function start(context, id) {
    if (!cinema() || !context) return;
    prepare(context);
    if (running && game === id) {
      ambience();
      return;
    }
    game = id;
    state = {};
    last = {};
    running = true;
    if (bus) bus.gain.setTargetAtTime(0.9, ctx.currentTime, 0.015);
    ambience();
  }
  function stop() {
    running = false;
    room = rain = null;
    if (!ctx) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
    for (const src of voices) src.stop(ctx.currentTime + 0.05);
  }
  function finish(win) {
    if (!running) return;
    running = false;
    for (const layer of [rain, room])
      if (layer) {
        layer.level.gain.setTargetAtTime(0, ctx.currentTime, 0.11);
        layer.src.stop(ctx.currentTime + 0.6);
      }
    room = rain = null;
    voice(win ? "reward" : "impact", 0.38, win ? 1 : 0.85);
    if (!win && game === "last-train") voice("brake", 0.24, 0.84, -0.2);
    if (!win && game === "ascii-drop") voice("break", 0.22, 0.72, 0.15, 0.09);
  }
  function hush(a, prev, k) {
    if (!running) return;
    if (a.p !== prev.p) {
      const surface = window.HushMotion.ground(a.p);
      const loud = a.steps % 6 === 0;
      const pan = a.steps % 2 ? 0.15 : -0.15;
      const name = surface === 0 ? "water" : surface < 4 ? "moss" : "stone";
      hit(name + (a.steps % 3), loud ? 0.55 : 0.31, vary(0.1), pan);
      if (a.steps % 2 === 0)
        hit("lantern", 0.046, vary(0.12), pan + 0.25, 0.067);
      if (a.steps % 6 === 5) hit("heart", 0.2, 1.17);
      if (loud) hit("impact", 0.24, 1.35, 0, 0.018);
    } else if (k && "URDL".includes(k)) hit("stone0", 0.14, 0.72);
    if (k === "F" || k === "P") {
      hit("pulse", k === "F" ? 0.46 : 0.32, k === "F" ? 0.69 : 1.12);
      if (k === "F") hit("lantern", 0.104, 0.82, -0.35, 0.15);
    }
    if (prev.keys > a.keys.length) hit("key", 0.36);
    if (a.danger < 9 && a.danger > 0) {
      const near = 1 - a.danger / 9;
      const dx = (a.hunter % 25) - (a.p % 25),
        dy = Math.floor(a.hunter / 25) - Math.floor(a.p / 25);
      const pan = (0.95 * dx - 0.31 * dy) / Math.max(1, a.danger);
      if (a.t >= (state.pulse || 0)) {
        hit("heart", 0.13 + 0.32 * near, 0.92 + 0.28 * near);
        state.pulse = a.t + Math.round(9 - near * 5);
      }
      if (a.hunter !== prev.hunter && a.t >= (state.stalk || 0)) {
        hit("hunter", 0.12 + 0.26 * near, vary(0.13), pan);
        state.stalk = a.t + 6;
      }
    }
  }
  function train(a, prev, k) {
    if (!running) return;
    const seconds = a.t * 0.1;
    if (a.t === 1)
      hit("whistle", 0.32, [0.88, 1, 1.09, 1.18, 0.72][a.kit?.engine ?? 0]);
    if (k === "S" || k === "K" || a.crossed !== prev.crossed)
      hit("latch", 0.32, vary());
    if (a.brakes < prev.brakes) hit("brake", 0.43);
    if (prev.pos !== a.body[0]) {
      const pace = clamp((4 - a.next + a.t) / 3);
      if (room)
        room.src.playbackRate.setTargetAtTime(
          0.81 + pace * 0.43,
          ctx.currentTime,
          0.3,
        );
      hit(
        "rail" + (a.t % 3),
        0.245 - pace * 0.08,
        vary(0.05) * (1 + pace * 0.17),
        a.dir === 1 ? 0.14 : -0.14,
      );
      if ((state.drive = (state.drive || 0) + 1) % 2 === 1)
        hit("piston", 0.145, vary(0.06) + pace * 0.33);
    }
    if (a.load > prev.load) hit("steam", 0.24);
    if (a.saved > prev.saved) hit("reward", 0.33);
    if (a.auto && a.auto === a.t) hit("latch", 0.48, 1.3);
    const weather = seconds % 24;
    if (rain)
      rain.level.gain.setTargetAtTime(
        clamp(8 - weather) * 0.09,
        ctx.currentTime,
        0.25,
      );
    const sweep = seconds / (1 - 0.0875 * ((a.kit?.levels[1] || 1) - 1));
    const cycle = Math.floor(sweep / 3.6);
    if (
      sweep % 3.6 >= 2.15 &&
      state.wiped !== cycle &&
      (weather < 16 || cycle % 2 === 0)
    ) {
      state.wiped = cycle;
      if (
        window.TrainView?.inside &&
        !matchMedia("(prefers-reduced-motion:reduce)").matches
      )
        hit("wipe", 0.13, vary());
    }
  }
  function sky(a, side) {
    if (!running || !a.players) return;
    const ship = a.players[side],
      score = a.scores[side],
      pan = ((ship.p % 25) - 12) / 16;
    if (state.dir !== undefined && ship.d !== state.dir)
      hit("rush", 0.23, vary(0.15), pan);
    if (state.score !== undefined && score > state.score)
      hit(
        "cascade",
        0.27,
        vary() + Math.min(0.28, (score - state.score) / 120),
        pan,
      );
    if (state.length && !ship.line.length && score <= state.score)
      hit("break", 0.32, 0.89, pan);
    if (ship.gravity > a.t && !(state.gravity > a.t)) hit("reward", 0.3, 0.75);
    if (a.t >= 500 && !state.nova) {
      hit("impact", 0.27, 0.8);
      state.nova = true;
    }
    state.dir = ship.d;
    state.score = score;
    state.length = ship.line.length;
    state.gravity = ship.gravity;
  }
  window.addEventListener("pagehide", stop);
  window.addEventListener("displaychange", () => {
    if (!cinema()) stop();
  });
  return { prepare, cinema, start, stop, finish, hit, hush, train, sky };
})();
