// Each game downloads only its own pre-rendered sound bank. Times are seconds.
window.FilmSound = (() => {
  const cues = window.CinemaCues;
  const isTrain = document.body.classList.contains("last-train");
  const cinema = () => document.documentElement.dataset.graphics === "cinema";
  let ctx,
    buffer,
    pending,
    bus,
    send,
    room,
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
      const seconds = cues.hunter ? 1.84 : isTrain ? 0.73 : 1.3;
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
      send.gain.value = cues.hunter ? 0.15 : isTrain ? 0.1 : 0.32;
      send.connect(reverb).connect(bus);
    }
    if (!pending && !buffer) {
      pending = fetch(
        isTrain
          ? "./cinema.mp3?v=28"
          : cues.hunter
            ? "./cinema.mp3?v=27"
            : "./cinema.mp3?v=26",
      )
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
    if (game === "last-train" && name === "latch") {
      vol = Math.min(vol * 0.45, 0.053);
      rate = 1;
    }
    const when = ctx.currentTime + delay;
    if (when - (last[name] ?? -1) < 0.057) return;
    last[name] = when;
    voice(name, vol, rate, pan, delay);
  }
  function ambience() {
    if (room || !running || !cinema()) return;
    room = voice(
      "room",
      game === "hush" ? 0.046 : game === "last-train" ? 0.19 : 0.104,
      1,
      0,
      0,
      true,
    );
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
    room = null;
    if (!ctx) return;
    bus.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
    for (const src of voices) src.stop(ctx.currentTime + 0.05);
  }
  function finish(win) {
    if (!running) return;
    running = false;
    if (room) {
      room.level.gain.setTargetAtTime(0, ctx.currentTime, 0.11);
      room.src.stop(ctx.currentTime + 0.6);
    }
    room = null;
    if (game === "last-train") return;
    voice(win ? "reward" : "impact", 0.38, win ? 1 : 0.85);
    if (!win && game === "ascii-drop") voice("break", 0.22, 0.72, 0.15, 0.09);
  }
  function hush(a, prev, k) {
    if (!running) return;
    if (a.p !== prev.p) {
      const surface = window.HushMotion.ground(a.p);
      const loud = a.steps % 6 === 0;
      const pan = a.steps % 2 ? 0.15 : -0.15;
      const name = surface === 0 ? "water" : surface < 4 ? "moss" : "stone";
      hit(
        name + (a.steps % 3),
        (loud ? 0.27 : 0.18) * (surface === 0 ? 0.48 : 1),
        0.94 * vary(0.055),
        pan,
      );
      if (a.steps % 6 === 5) hit("heart", 0.2, 1.17);
    } else if (k && "URDL".includes(k)) hit("stone0", 0.14, 0.72);
    if (k === "F" || k === "P") {
      hit("pulse", k === "F" ? 0.115 : 0.065, k === "F" ? 0.69 : 1.12);
      if (k === "F") hit("lantern", 0.038, 0.82, -0.35, 0.15);
    }
    if (prev.keys > a.keys.length) hit("key", 0.36);
    if (a.danger < 9 && a.danger > 0) {
      const near = 1 - a.danger / 9;
      const dx = (a.hunter % 25) - (a.p % 25),
        dy = Math.floor(a.hunter / 25) - Math.floor(a.p / 25);
      const pan = (0.95 * dx - 0.31 * dy) / Math.max(1, a.danger);
      if (a.t >= (state.pulse || 0)) {
        hit("heart", 0.064 + 0.18 * near, 0.92 + 0.28 * near);
        state.pulse = a.t + Math.round(9 - near * 5);
      }
      if (a.hunter !== prev.hunter && a.t >= (state.stalk || 0)) {
        hit("hunter", 0.04 + 0.14 * near, vary(0.13), pan);
        state.stalk = a.t + 6;
      }
    }
  }
  function train(a, prev, k) {
    if (!running) return;
    if (k === "S" || k === "K" || a.crossed !== prev.crossed)
      hit("latch", 0.08);
    if (room && prev.pos !== a.body[0]) {
      const pace = clamp((4 - a.next + a.t) / 3);
      room.level.gain.setTargetAtTime(0.15 + pace * 0.06, ctx.currentTime, 0.5);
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
