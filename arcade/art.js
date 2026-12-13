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
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
let frame = 0;
setInterval(() => {
  const t = frame++,
    art = document.querySelector(".art");
  if (art) art.innerHTML = artwork(index, t);
  if (document.body.classList.contains("live") && t % 3) return;
  const w = (canvas.width = innerWidth),
    h = (canvas.height = innerHeight);
  ctx.font = "13px monospace";
  for (let i = 0; i < 155; i++) {
    ctx.fillStyle =
      (colors[index] || "#9bfed1") + ["35", "50", "22", "77"][i % 4];
    ctx.fillText(
      "+.·:*"[i % 5],
      (i * 1973 + (index === 1 ? -t * ((i % 4) + 1) : 0) + w * 100000) % w,
      (i * i * 157 + t * (i % 3) * 0.17) % h,
    );
  }
}, 110);
