// Fixed 100 ms clock. The browser, replay verifier and match server share this file.
(() => {
  const W = 25,
    N = W * W,
    D = [-W, 1, W, -1],
    at = (x, y) => y * W + x,
    x = (i) => i % W,
    y = (i) => Math.floor(i / W);
  const inside = (i) => i >= 0 && i < N,
    near = (a, b) => Math.abs(x(a) - x(b)) + Math.abs(y(a) - y(b));
  const around = (i) =>
    D.map((d) => i + d).filter((j) => inside(j) && near(i, j) === 1);
  const grid = (v) => Array(N).fill(v);
  function random(seed) {
    let s = 17;
    for (const c of seed) s = (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0;
    return (n) => ((s = (Math.imul(1664525, s) + 1013904223) >>> 0) >>> 8) % n;
  }
  function distances(start, valid) {
    const q = [start],
      ds = grid(Infinity);
    ds[start] = 0;
    for (const i of q)
      for (const j of around(i))
        if (valid(j) && ds[j] === Infinity) {
          q.push(j);
          ds[j] = ds[i] + 1;
        }
    return ds;
  }
  class Run {
    constructor(game, seed, ai = 0) {
      Object.assign(this, {
        game,
        seed,
        ai,
        t: 0,
        score: 0,
        done: false,
        rand: random(seed),
        limit: { "last-train": 900, hush: 1800, "cut-the-sky": 600 }[game],
      });
      if (game === "last-train") {
        this.track = grid(" ");
        for (let i = 0; i < N; i++)
          if (x(i) >= 2 && x(i) <= 22 && y(i) >= 2 && y(i) <= 22) {
            const a = x(i) % 5 === 2,
              b = y(i) % 5 === 2;
            this.track[i] = a && b ? "+" : a ? "|" : b ? "=" : " ";
          }
        this.stops = {};
        for (let i = 0; i < 25; i++) {
          let j = at(2 + (i % 5) * 5, 2 + Math.floor(i / 5) * 5);
          this.stops[j] = [0, 4, 12, 20, 24].includes(i) ? 0 : 2 + this.rand(8);
        }
        Object.assign(this, {
          body: [at(3, 2), at(2, 2)],
          dir: 1,
          turn: 0,
          brakes: 3,
          next: 4,
          load: 0,
          multi: 1,
          saved: 0,
        });
      } else if (game === "hush") {
        this.map = grid("#");
        this.p = 26;
        this.map[26] = " ";
        const stack = [26];
        while (stack.length) {
          const i = stack.at(-1),
            opts = D.filter(
              (d) =>
                inside(i + 2 * d) &&
                near(i, i + 2 * d) === 2 &&
                this.map[i + 2 * d] === "#",
            );
          if (!opts.length) {
            stack.pop();
            continue;
          }
          const d = opts[this.rand(opts.length)];
          this.map[i + d] = this.map[i + 2 * d] = " ";
          stack.push(i + 2 * d);
        }
        for (let i = 0; i < 95; i++) {
          const j = at(1 + this.rand(23), 1 + this.rand(23));
          if (
            this.map[j - 1] === this.map[j + 1] &&
            this.map[j - W] === this.map[j + W]
          )
            this.map[j] = " ";
        }
        const ds = distances(26, (j) => this.map[j] === " ");
        const cells = this.map
          .map((_, i) => i)
          .filter((i) => isFinite(ds[i]))
          .sort((a, b) => ds[b] - ds[a]);
        Object.assign(this, {
          exit: cells[0],
          keys: [
            cells[Math.floor(cells.length * 0.27)],
            cells[Math.floor(cells.length * 0.55)],
          ],
          hunter: cells[5],
          seen: grid(-1),
          trail: [],
          pulses: 0,
          target: null,
        });
        this.light(26, 5);
      } else {
        this.land = grid(0);
        this.stars = {};
        for (let i = 0; i < N; i++)
          if (y(i) >= 9 && y(i) <= 15)
            this.land[i] = x(i) < 4 ? 1 : x(i) > 20 ? 2 : 0;
        for (let k = 0; k < 10; k++) {
          const i = at(5 + this.rand(7), 2 + this.rand(21));
          this.stars[i] = this.stars[624 - i] = k % 4 ? 8 : 15;
        }
        this.players = [
          { p: 301, d: 1 },
          { p: 323, d: 3 },
        ].map((a) => ({ ...a, home: a.p, line: [], gravity: 0 }));
        this.count();
      }
    }
    choices() {
      let j = this.body[0];
      while (this.track[j] !== "+") j += D[this.dir];
      const dirs = [0, 1, 3]
        .map((v) => (this.dir + v) % 4)
        .filter((v) => this.track[j + D[v]] !== " ");
      return [j, dirs];
    }
    train(k) {
      const [junction, dirs] = this.choices();
      if (k === "S") this.turn = (this.turn + 1) % dirs.length;
      if (k === "B" && this.brakes) {
        this.brakes--;
        this.next += 15;
      }
      if (this.t < this.next) return;
      if (this.body[0] === junction) {
        this.dir = dirs[this.turn];
        this.turn = 0;
      }
      const p = this.body[0] + D[this.dir];
      if (this.body.includes(p)) {
        this.done = true;
        return;
      }
      this.body.unshift(p);
      if (this.stops[p] > 0) {
        this.load += this.stops[p];
        this.stops[p] = -1;
      } else if (this.stops[p] === 0 && this.load) {
        if (this.skip) {
          this.multi = Math.min(8, this.multi + 1);
        } else {
          this.saved += this.load;
          this.score += this.load * 10 * this.multi;
          this.load = 0;
          this.multi = 1;
          if (!Object.values(this.stops).some((v) => v > 0))
            for (const i in this.stops)
              if (this.stops[i] < 0) this.stops[i] = 2 + this.rand(8);
        }
        this.skip = false;
      }
      while (this.body.length > 2 + Math.ceil(this.load / 2)) this.body.pop();
      this.next = this.t + (this.t < 260 ? 4 : this.t < 600 ? 3 : 2);
    }
    light(p, r) {
      for (let i = 0; i < N; i++)
        if (near(p, i) <= r) this.seen[i] = this.t + 32;
    }
    hush(k) {
      const d = "URDL".indexOf(k || " ");
      if (d >= 0 && this.map[this.p + D[d]] === " ") this.p += D[d];
      const r = k === "P" ? 6 : k === "F" ? 12 : 0;
      this.trail.push([this.p, r]);
      const past = this.keys.length < 2 && this.trail[this.t - 81];
      this.echo = past && past[0];
      if (past && past[1]) this.target = past[0];
      if (r) {
        this.light(this.p, r);
        this.pulses++;
        if (r === 12 || near(this.p, this.hunter) <= 11) this.target = this.p;
      }
      this.keys = this.keys.filter((j) => j !== this.p);
      if (this.target != null && this.t % 5 === 0) {
        const ds = distances(this.target, (i) => this.map[i] === " ");
        this.hunter =
          around(this.hunter).find((i) => ds[i] < ds[this.hunter]) ??
          this.hunter;
        if (this.hunter === this.target) this.target = null;
      }
      this.danger = near(this.hunter, this.p);
      if (this.danger === 0) this.done = true;
      else if (this.p === this.exit && !this.keys.length) {
        this.won = this.done = true;
        this.score = (1801 - this.t) * 10000 + 9999 - this.pulses;
      }
    }
    count() {
      this.scores = [1, 2].map((id) =>
        this.land.reduce(
          (s, v, i) => s + (v === id ? 1 + (this.stars[i] || 0) : 0),
          0,
        ),
      );
      this.score = this.scores[0];
    }
    capture(a, id) {
      for (const j of a.line) this.land[j] = id;
      const open = new Set();
      for (let i = 0; i < N; i++)
        if (
          (!x(i) || !y(i) || x(i) === 24 || y(i) === 24) &&
          this.land[i] !== id
        )
          open.add(i);
      for (const i of open)
        for (const j of around(i)) if (this.land[j] !== id) open.add(j);
      for (let i = 0; i < N; i++)
        if (!open.has(i) && this.land[i] !== id) {
          this.land[i] = id;
          if (this.stars[i] === 15) a.gravity = this.t + 60;
        }
      if (a.line.some((i) => this.stars[i] === 15)) a.gravity = this.t + 60;
      a.line = [];
    }
    sky(k, l) {
      if (this.t === 500) this.stars[312] = 60;
      for (const [i, a] of this.players.entries()) {
        let d = "URDL".indexOf((i ? l : k) || " ");
        if (i && this.ai) {
          const r = [0, 4, 6, 9][this.ai],
            u = Math.floor((this.t - 1) / 2) % (4 * r);
          d = [
            3,
            Math.floor(this.t / (8 * r)) % 2 ? 2 : 0,
            1,
            Math.floor(this.t / (8 * r)) % 2 ? 0 : 2,
          ][Math.floor(u / r)];
          if (this.ai === 3 && this.players[0].line.length) {
            const target = this.players[0].line.at(-1);
            if (near(a.p, target) < 6)
              d = D.findIndex((v) => near(a.p + v, target) < near(a.p, target));
          }
        }
        if (d >= 0) a.d = d;
      }
      if (this.t % 2) return;
      for (const i of this.t % 4 ? [0, 1] : [1, 0]) {
        const a = this.players[i],
          b = this.players[1 - i],
          j = a.p + D[a.d];
        if (!inside(j) || near(a.p, j) !== 1) continue;
        if (b.line.includes(j)) {
          b.line = [];
          b.p = b.home;
          b.d = i ? 1 : 3;
        }
        a.p = j;
        if (this.land[j] === i + 1) {
          if (a.line.length) this.capture(a, i + 1);
          a.home = j;
        } else if (a.line.includes(j))
          a.line = a.line.slice(0, a.line.indexOf(j) + 1);
        else a.line.push(j);
        if (a.gravity > this.t && this.t % 10 === 0)
          for (const key of Object.keys(this.stars)) {
            const n = +key,
              v = around(n).find(
                (z) => near(z, a.home) < near(n, a.home) && !this.stars[z],
              );
            if (v != null && this.stars[n] === 8 && near(n, a.home) < 10) {
              this.stars[v] = 8;
              delete this.stars[n];
            }
          }
      }
      this.count();
    }
    step(k, l) {
      if (this.done) return;
      this.t++;
      if (this.game === "last-train") {
        if (k === "K") this.skip = !this.skip;
        this.train(k);
      } else if (this.game === "hush") this.hush(k);
      else this.sky(k, l);
      if (this.t >= this.limit) this.done = true;
    }
  }
  globalThis.Arcade = { Run, near, D };
})();
