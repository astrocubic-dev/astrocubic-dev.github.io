// Perspective world geometry for CINEMA. Only receives the visible tile stream.
window.HushValley = (() => {
  const canvas = document.createElement("canvas");
  canvas.className = "dot-layer valley";
  let gl,
    prog,
    buffer,
    uniforms,
    lastTiles,
    vertices,
    count,
    failed = false;
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    failed = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    failed = false;
    prog = lastTiles = null;
  });
  const vs = `
  attribute vec3 pos;
  attribute vec2 uv;
  attribute vec4 face;
  uniform vec4 camera;
  uniform vec3 focus;
  varying vec2 tex;
  varying vec4 info;
  varying vec3 world;
  void main(){
    vec2 a=pos.xy-camera.xy;
    float u=.951057*a.x-.309017*a.y;
    float v=.309017*a.x+.951057*a.y;
    float z=pos.z;
    // Lower only masonry in front of an open passage and near the player.
    if(face.x>.5 && face.w>.5){
      float near=1.-smoothstep(.8,2.,distance(pos.xy,focus.xy));
      z*=.53-.36*near;
    }
    float depth=1.-(.71934*v+.69466*z)/10.6;
    vec2 clip=vec2(u*camera.z,(-.69466*v+.71934*z)*camera.w-.095*depth);
    gl_Position=vec4(clip,depth-1.,depth);
    tex=uv;info=face;world=vec3(pos.xy,z);
  }`;
  const fs = `
  precision highp float;
  uniform sampler2D stone;
  uniform vec3 focus;
  uniform vec3 flame;
  varying vec2 tex;
  varying vec4 info;
  varying vec3 world;
  void main(){
    vec2 cell=fract(world.xy+.5);
    vec2 edge=min(cell,1.-cell);
    float d=distance(world.xy,focus.xy);
    float lamp=1./(1.+1.65*dot(world-flame,world-flame));
    vec3 base=texture2D(stone,tex).rgb;
    vec3 col;
    if(info.x<.5){
      float seam=smoothstep(.0,.028,min(edge.x,edge.y));
      float ao=1.;
      vec4 flags=mod(floor(info.w/vec4(1.,2.,4.,8.)),2.);
      ao-=dot(flags,1.-smoothstep(vec4(.0),vec4(.28,.2,.37,.12),vec4(cell.x,1.-cell.x,cell.y,1.-cell.y)))*.28;
      vec2 ray=normalize(flame.xy-world.xy+vec2(.001));
      vec4 away=max(vec4(ray.x,-ray.x,ray.y,-ray.y),vec4(0.));
      ao-=dot(flags*away,1.-smoothstep(vec4(0.),vec4(.44),vec4(cell.x,1.-cell.x,cell.y,1.-cell.y)))*.17;
      col=(base.bgr*vec3(.87,.87,.99)+vec3(.26,.255,.20))*ao*(.72+seam*.28);
      col+=vec3(.36,.73,.49)*lamp;
      col+=vec3(.12,.17,.23)*pow(base.b,2.)*seam;
    }else{
      float side=info.y;
      col=base*side+vec3(.013,.029,.044);
      if(info.x<1.5){
        float grout=1.-smoothstep(.001,.024,min(edge.x,edge.y));
        col*=1.-.23*grout;
      }else{
        float age=fract(world.z*4.);
        col*=.52+.43*smoothstep(.0,.37,world.z)+.05*sin(world.z*24.);
        col+=vec3(.025,.035,.04)*smoothstep(.8,.99,age);
      }
      col+=vec3(.09,.37,.185)*lamp*side;
    }
    float mist=.5+.25*sin(world.x*1.1+focus.z*.52+world.y)+.25*sin(world.y*1.8-focus.z*.45);
    col=mix(col,vec3(.09,.19,.255),smoothstep(2.,8.,d)*mist*.54);
    gl_FragColor=vec4(col,info.z*(1.-smoothstep(5.8,10.,d)));
  }`;
  function init(ruins) {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });
    if (!gl) return false;
    prog = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    uniforms = Object.fromEntries(
      ["camera", "focus", "flame"].map((n) => [
        n,
        gl.getUniformLocation(prog, n),
      ]),
    );
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, n, offset] of [
      ["pos", 3, 0],
      ["uv", 2, 3],
      ["face", 4, 5],
    ]) {
      const id = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(id);
      gl.vertexAttribPointer(id, n, gl.FLOAT, false, 36, offset * 4);
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ruins);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return true;
  }
  function build(tiles, fx, fy) {
    const data = [];
    for (let n = 0; n < tiles.length; n++) {
      const [ch, , a = 1, type] = tiles[n],
        x = n % 25,
        y = Math.floor(n / 25);
      const memory = ch === "·";
      if ((!type && !memory) || Math.abs(fx - x) > 11 || Math.abs(fy - y) > 11)
        continue;
      const seed = (n * 313) % 251,
        shade = memory ? 0.23 : Math.pow(a, 0.68);
      const walk = (j) => tiles[j]?.[3] === "floor";
      const l = x > 0 && walk(n - 1),
        r = x < 24 && walk(n + 1),
        b = walk(n + 25),
        t = walk(n - 25);
      const floor = type === "floor";
      const cut = floor
        ? Number(!l) + 2 * !r + 4 * !t + 8 * !b
        : Number(t || l || r);
      function quad(p, q, r, s, kind, lit) {
        const u = (kind === 1 ? 0.51 : 0.01) + seed * 0.00067,
          v = (kind === 2 ? 0.51 : 0.01) + ((seed * 17) % 251) * 0.00066;
        const size = kind === 2 ? 0.28 : 0.238;
        function push(pt, i, j) {
          data.push(...pt, u + i * size, v + j * size, kind, lit, shade, cut);
        }
        push(p, 0, 0);
        push(q, 1, 0);
        push(r, 1, 1);
        push(p, 0, 0);
        push(r, 1, 1);
        push(s, 0, 1);
      }
      function block(w, z, h, lit) {
        const top = [
          [x - w, y - w, h],
          [x + w, y - w, h],
          [x + w, y + w, h],
          [x - w, y + w, h],
        ];
        const low = top.map(([u, v]) => [u, v, z]);
        quad(...top, floor ? 0 : 1, lit);
        if (floor) return;
        for (let k = 0; k < 4; k++) {
          const m = (k + 1) % 4;
          quad(
            top[k],
            top[m],
            low[m],
            low[k],
            2,
            [0.39, 0.58, 0.92, 0.68][k] * lit,
          );
        }
      }
      if (floor) block(0.502, 0, 0, 1);
      else {
        const high = 0.97 + (seed % 5) * 0.063;
        block(0.494, 0, high, 0.76);
        block(0.509, high, high + 0.09, 1.21);
        if (seed % 5 === 2 && !t && !l && !r) {
          block(0.34, high + 0.09, high + 0.57, 0.86);
          block(0.39, high + 0.57, high + 0.69, 1.18);
        }
      }
    }
    vertices = new Float32Array(data);
    count = vertices.length / 9;
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
    lastTiles = tiles;
  }
  function draw(v, ruins, fx, fy, w, h, time) {
    if (failed) return null;
    try {
      if (!prog && !init(ruins)) {
        failed = true;
        return null;
      }
      if (!canvas.isConnected) v.el.insertBefore(canvas, v.canvas);
      const ratio = Math.min(devicePixelRatio || 1, v.slow > 8 ? 1.15 : 1.75);
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (lastTiles !== v.tiles) build(v.tiles, fx, fy);
      const s = Math.min(w / 6.65, h / 6);
      const cx = Math.min(21.85, Math.max(2.15, fx)),
        cy = Math.min(21.75, Math.max(2.25, fy));
      gl.uniform4f(uniforms.camera, cx, cy, (2 * s) / w, (2 * s) / h);
      gl.uniform3f(uniforms.focus, fx, fy, time);
      const side = [1, 0, -1, 0][v.dir],
        front = [0, 1, 0, -1][v.dir];
      gl.uniform3f(
        uniforms.flame,
        fx + side * 0.34 + front * 0.21,
        fy + front * 0.34 - side * 0.21,
        0.52,
      );
      gl.drawArrays(gl.TRIANGLES, 0, count);
      return (x, y, z = 0) => {
        const u = (x - cx) * 0.951057 - (y - cy) * 0.309017,
          b = (x - cx) * 0.309017 + (y - cy) * 0.951057;
        const scale =
          s / Math.max(0.28, 1 - (0.71934 * b + 0.69466 * z) / 10.6);
        return [
          w * 0.5 + u * scale,
          h * 0.5475 + (0.69466 * b - 0.71934 * z) * scale,
          scale,
        ];
      };
    } catch (err) {
      failed = true;
      canvas.remove();
      console.warn("HUSH terrain fallback", err);
      return null;
    }
  }
  return { draw };
})();
