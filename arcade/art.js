const font = {
  A: "0e111f1111",
  B: "1e111e111e",
  C: "0f1010100f",
  D: "1e1111111e",
  E: "1f101e101f",
  F: "1f101e1010",
  G: "0f1017110f",
  H: "11111f1111",
  I: "1f0404041f",
  J: "070202120c",
  K: "11121c1211",
  L: "101010101f",
  M: "111b151111",
  N: "1119151311",
  O: "0e1111110e",
  P: "1e111e1010",
  Q: "0e1111150f",
  R: "1e111e1211",
  S: "0f100e011e",
  T: "1f04040404",
  U: "111111110e",
  V: "1111110a04",
  W: "1111151b11",
  X: "110a040a11",
  Y: "110a040404",
  Z: "1f0204081f",
};
function title(s) {
  return (
    '<pre class="title" role="img" aria-label="' +
    s +
    '">' +
    Array.from({ length: 5 }, (_, i) =>
      [...s]
        .map((c) =>
          parseInt((font[c] || "0000000000").slice(i * 2, i * 2 + 2), 16)
            .toString(2)
            .padStart(5, "0")
            .replaceAll("0", " ")
            .replaceAll("1", "#"),
        )
        .join(" "),
    ).join("\n") +
    "</pre>"
  );
}
const games = ["ascii-drop", "last-train", "hush", "cut-the-sky"],
  names = ["ASCII DROP", "LAST TRAIN", "HUSH", "CUT THE SKY"],
  colors = ["#af9aff", "#ffc05c", "#87ffc4", "#65eeff"];
const mini = [
  "  [][]    \n    [][]  \n[]  [][][]\n[][][][][]",
  "    .::o  \n __||___  \n[__]__D>  \n=o=o==o===",
  " .-~~~-.  \n( ( @ ) ) \n `-...-´  \n   /!\\    ",
  " *---+  . \n/    | .* \n+----* /  \n .  +--+  ",
];
const tag = [
  "BLOCKS / VS AI",
  "RESCUE / GHOST RACE",
  "ESCAPE / SOUND",
  "TERRITORY / LIVE 1V1",
];
function artwork(n, t) {
  const lines = Array.from({ length: 11 }, () => Array(43).fill(" "));
  function put(x, y, s) {
    [...s].forEach((c, i) => {
      if (lines[y] && x + i >= 0 && x + i < 43) lines[y][x + i] = c;
    });
  }
  for (let i = 0; i < 41; i++)
    put(
      (i * 17 + 43 * 50 - (Math.floor(t / 3) % 43)) % 43,
      (i * i) % 11,
      i % 5 ? "·" : "+",
    );
  if (n === 1) {
    for (let i = 0; i < 9; i++)
      put(
        29 - i * 3,
        ((i * 9) >> 4) + 1 - i + (i > 2 ? i - 3 : 0),
        ["o", "O", "o", "~"][(t + i) % 4],
      );
    put(0, 3, "                          __||__  ____");
    put(0, 4, "  _________   _________  |      ||_[]_|");
    put(0, 5, " | [] [] []| | [] [] []| |======||    |>");
    put(0, 6, " |_________|=|_________|=|______||____|>>");
    put(0, 7, "   (o) (o)     (o) (o)     (O) (O) (o)");
    put(0, 8, "=".repeat(43));
    put(0, 9, "//    ".repeat(9).slice(t % 6));
  } else if (n === 2) {
    for (let i = 0; i < 43; i++)
      for (let j = 0; j < 11; j++) {
        const r = Math.round(Math.hypot(i - 21, 2 * (j - 5)));
        if ((r + 30 - (t % 6)) % 6 < 2)
          put(i, j, " .:;+#"[5 - Math.min(5, r >> 2)]);
      }
    put(17, 4, " /-----\\ ");
    put(17, 5, "(   @   )");
    put(17, 6, " \\-----/ ");
  } else {
    for (let i = 0; i < 11; i++) {
      put(0, i, "#".repeat(Math.round(8 + 5 * Math.sin((i + t / 3) / 2))));
      put(31 + Math.round(5 * Math.cos((i + t / 3) / 2)), i, "%".repeat(20));
    }
    put(9, 2, "@-------+      *");
    put(17, 3, "|");
    put(17, 4, "|    .");
    put(17, 5, "+---*    +-----&");
    put(26, 6, "|");
    put(20, 7, "*-----+");
  }
  return lines
    .map((a) => a.join(""))
    .join("\n")
    .replace(/[%&*O@]+/g, (s) => "<em>" + s + "</em>");
}
// Draw the scenery in CSS pixels; keep the game simulation on its own clock.
(() => {
  const canvas = document.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const game = document.body.className;
  let w = 0,
    h = 0,
    stars = [],
    last = 0,
    previousArt = -1,
    stride = 1,
    slowFrames = 0;
  const tau = Math.PI * 2;
  const tones = {
    "last-train": ["#ff765a", "#ffb551", "#ffefb7", "#b695ff", "#f58d6f"],
    hush: ["#12ac95", "#4de7be", "#b9ffe4", "#03b6d7", "#67c8c8"],
    "cut-the-sky": ["#76f6ff", "#5088ff", "#c1d4ff", "#f07aff", "#ac64ff"],
    arcade: ["#82ffc3", "#b991ff", "#8af7ff", "#88acff", "#ffc472"],
  }[game];
  function resize() {
    w = innerWidth;
    h = innerHeight;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.font = "10px Menlo, monospace";
    let seed = 1709;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    stars = Array.from(
      { length: Math.min(4400, Math.max(1600, Math.round((w * h) / 225))) },
      () => ({
        x: rand(),
        y: rand(),
        z: rand(),
        r: rand() ** 1.25,
        g: "...:+=*#@"[Math.floor(rand() * 9)],
      }),
    );
  }
  function glyph(c, x, y, color, alpha) {
    if (x < -90 || x > w + 5 || y < 0 || y > h + 10) return;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = color;
    Display.dust(ctx, c, x, y);
  }
  function halo(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function night(t) {
    const horizon = h * 0.77,
      mid = w * 0.5;
    halo(
      w * 0.68,
      horizon - h * 0.08,
      Math.min(h * 0.56, w * 0.65),
      "#dc5125",
      0.58,
    );
    halo(w * 0.18, h * 0.33, Math.min(h * 0.48, w * 0.6), "#932661", 0.38);
    // A striped sun, seen behind layers of passing apartment blocks.
    const r = Math.min(w * 0.18, h * 0.115);
    for (let j = -r; j < r; j += 8) {
      const count = Math.floor(Math.sqrt(r * r - j * j) / 6);
      if (j < 0 || Math.floor(j / 8) % 3)
        glyph(
          "=".repeat(2 * count),
          w * 0.68 - 6 * count,
          horizon - r * 0.86 + j,
          "#ffb63b",
          0.45,
        );
    }
    for (let layer = 0; layer < 2; layer++) {
      const width = layer ? 42 : 27,
        shift = t * (layer ? 32 : 13);
      for (let i = 0; i < w / width + 2; i++) {
        const s =
          stars[(i + Math.floor(shift / width) + layer * 53) % stars.length];
        const x = i * width - (shift % width);
        const floors = 2 + Math.floor(((layer ? 0.1 : 0.21) * h * s.r) / 9),
          roof = horizon - floors * 9;
        ctx.globalAlpha = 0.97;
        ctx.fillStyle = layer ? "#100e20" : "#24152d";
        ctx.fillRect(x, roof, width - 2, horizon - roof);
        glyph(layer ? "______" : "____", x, roof, "#f48167", 0.55);
        if (s.y > 0.62) {
          glyph("|", x + 6, roof - 6, "#f6988d", 0.5);
          glyph(
            "*",
            x + 6,
            roof - 14,
            "#ff4824",
            0.7 + 0.28 * Math.sin(3 * t + i),
          );
        }
        for (let j = 1; j < floors; j++) {
          const q = stars[(Math.floor(s.x * 400) + j) % stars.length];
          glyph(
            (layer
              ? [": · :", "| : |", "::  :", " : ::"]
              : [": .", " ::", ". .", "| :"])[Math.floor(q.z * 4)],
            x + 3,
            roof + j * 9,
            q.y > 0.28 ? "#ffad52" : "#bd9bff",
            0.18 + q.x * 0.64,
          );
        }
      }
    }
    glyph("=".repeat(Math.ceil(w / 6)), 0, horizon, "#ff9566", 0.67);
    for (let i = 0; i < 32; i++) {
      const z = ((i / 32 + t * 0.28) % 1) ** 2;
      const y = horizon + z * (h - horizon);
      const span = 6 + w * z * 0.29;
      glyph(
        "=".repeat(Math.floor(span / 2.4)),
        mid - span * 1.25,
        y,
        "#da6744",
        0.2 + 0.28 * z,
      );
      glyph("/", mid - span, y, "#ffdc86", 0.95);
      glyph("\\", mid + span, y, "#ffdc86", 0.95);
    }
    for (let i = 0; i < stars.length; i += stride) {
      const s = stars[i],
        x = ((((s.x - t * (0.008 + 0.14 * s.z ** 3)) % 1) + 1) % 1) * w;
      if (s.y < 0.68 && i % 4 === 0)
        glyph(s.g, x, s.y * h, tones[i % 5], 0.15 + 0.5 * s.r);
      if (i % 9 === 0)
        glyph(
          s.z > 0.6 ? "---=" : "..",
          x,
          horizon + h * 0.23 * s.y,
          tones[i % 3],
          0.2 + 0.7 * s.z,
        );
    }
  }
  function signal(t) {
    const cy = Math.min(h * 0.3, 247),
      cx = w / 2;
    const radius = Math.hypot(w, h) * 0.58;
    halo(cx, cy, Math.min(w * 0.75, h * 0.56), "#006c59", 0.74);
    halo(w * 0.22, h * 0.88, h * 0.42, "#004e62", 0.53);
    for (let i = 0; i < stars.length; i += stride) {
      const s = stars[i];
      if (i % 3 === 0) {
        const y = ((s.y + t * (0.018 + 0.05 * s.z)) % 1) * h;
        glyph(
          s.g,
          Math.round((w * s.x) / 12) * 12,
          y,
          tones[i % 5],
          0.08 + 0.28 * s.z,
        );
        continue;
      }
      const angle = s.x * tau;
      const r = ((((i % 7) + t * 0.52) % 7) / 7) * radius;
      const d = r + 6 * (s.y - 0.5);
      const beam = (s.x + t * 0.109) % 1;
      glyph(
        s.z > 0.92 ? "+" : s.z > 0.65 ? ":" : ".",
        cx + d * Math.cos(angle),
        cy + d * Math.sin(angle) * 0.8,
        tones[i % 5],
        (0.12 + 0.44 * s.z + 0.37 * beam ** 9) * (1 - (r / radius) * 0.8),
      );
    }
    // A traveling trace with sharp peaks and a dim reflected waveform.
    const y = h * 0.84;
    for (let x = 0; x < w; x += 6) {
      const k = (x / w) * 13 + t * 2;
      const amp =
        (0.12 + 0.88 * Math.pow(Math.abs(Math.cos(k * 0.66)), 7)) *
        (0.35 + 0.65 * Math.abs(Math.sin(k * 3.8))) *
        Math.min(95, h * 0.115);
      for (let j = 0; j < amp; j += 8) {
        glyph(
          j + 8 >= amp ? "*" : ":",
          x,
          y - j,
          "#7dfec6",
          0.4 + (0.5 * j) / amp,
        );
        glyph(".", x, y + j * 0.7, "#40d9e4", 0.54 - (j / amp) * 0.4);
      }
      glyph("-", x, y, "#96ffda", 0.55);
    }
  }
  function cosmos(t) {
    const radius = Math.min(w * 0.73, h * 0.66);
    for (let j = 0; j < 2; j++) {
      const cx = w * (j ? 0.81 : w < 780 ? 0.055 : 0.19),
        cy = h * (j ? 0.82 : w < 780 ? 0.18 : 0.29);
      const colors = j
        ? ["#fff0ff", "#ff99fa", "#f058e0", "#a47cff"]
        : ["#f4ffff", "#8dffff", "#52cbff", "#877aff"];
      halo(cx, cy, radius * 0.88, j ? "#641581" : "#095d99", 0.67);
      halo(cx, cy, radius * 0.21, j ? "#ff7def" : "#46eaff", 0.48);
      for (let i = j; i < stars.length; i += stride * 2) {
        const s = stars[i],
          a =
            ((i % 3) * tau) / 3 +
            s.r * 5.8 +
            s.z * (0.47 + s.r) +
            t * (j ? 0.14 : -0.14);
        const x = radius * s.r * Math.cos(a),
          y = radius * (s.r * Math.sin(a) * 0.46 + 0.11 * (s.y - 0.5));
        glyph(
          s.g,
          cx + x * 0.88 + y * 0.48,
          cy + y * 0.88 - x * 0.48,
          colors[Math.min(3, Math.floor(s.r * 4))],
          (0.3 + 0.22 * Math.sin(t * 1.7 + i) + 0.4 * s.x) * (1 - 0.65 * s.r),
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      const p = ((t + j * 2.6) % 7.8) / 2;
      if (p < 1)
        glyph(
          "...---*",
          p * (w + 70) - 70,
          h * (0.12 + j * 0.26 + p * 0.2),
          "#e2faff",
          Math.sin(p * Math.PI),
        );
    }
  }
  function paint(now) {
    if (w !== innerWidth || h !== innerHeight) resize();
    const t = motion.matches ? 0 : now / 1000;
    const art = document.querySelector(".art[aria-hidden]");
    const frame = Math.floor(t * 9);
    if (art && frame !== previousArt) {
      if (Display.enabled) Display.poster(art, index, frame);
      else art.innerHTML = artwork(index, frame);
      previousArt = frame;
    }
    const live = document.body.classList.contains("live");
    canvas.style.opacity = live
      ? ".52"
      : document.querySelector(".lesson,article,table")
        ? ".44"
        : "1";
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#040714";
    ctx.fillRect(0, 0, w, h);
    if (game === "last-train") night(t);
    else if (game === "hush") signal(t);
    else cosmos(t);
    for (let i = 0; i < stars.length; i += 7 * stride) {
      const s = stars[i];
      glyph(
        s.g,
        s.x * w,
        s.y * h,
        tones[i % 5],
        0.23 + 0.18 * Math.sin(i + t * 1.6),
      );
    }
    // Keep the text area quieter than the skyline and margins.
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "#0306109c");
    fade.addColorStop(0.28, "#03061022");
    fade.addColorStop(0.48, "#03061079");
    fade.addColorStop(0.82, "#03061000");
    ctx.globalAlpha = 1;
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  }
  function tick(now) {
    const interval = motion.matches
      ? 500
      : document.body.classList.contains("live")
        ? 75
        : 45;
    if (now - last >= interval || innerWidth !== w || innerHeight !== h) {
      last = now;
      const start = performance.now();
      paint(now);
      if (performance.now() - start > 18 && ++slowFrames > 8) stride = 2;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
