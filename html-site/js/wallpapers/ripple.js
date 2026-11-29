// Water-ripple refraction over a 2D canvas: each frame the source canvas is
// uploaded as a texture and redrawn through a shader that bends it around
// expanding rings. Analytic rings (no height-field sim), so it costs nothing
// while idle: the GL canvas hides itself when no ripple is alive.

const MAX = 10, LIFE = 2.6; // ripples alive at once, seconds each

const VS = `attribute vec2 p; varying vec2 uv;
void main() { uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `precision mediump float;
varying vec2 uv;
uniform sampler2D tex;
uniform vec2 res;            // css px
uniform vec4 rip[${MAX}];    // x, y (css px), age (s), strength
void main() {
  vec2 px = vec2(uv.x, 1.0 - uv.y) * res;
  vec2 off = vec2(0.0); float spec = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 r = rip[i];
    if (r.w <= 0.0) continue;
    vec2 d = px - r.xy; float dist = length(d);
    float x = dist - r.z * 230.0;                      // distance behind the front
    float env = exp(-x * x / 3200.0) * exp(-r.z * 1.4) * r.w / (1.0 + dist * 0.004);
    float wave = cos(x * 0.11) * env;
    vec2 dir = dist > 0.0 ? d / dist : vec2(0.0);
    off += dir * wave * 12.0;
    spec += sin(x * 0.11) * env;
  }
  vec2 s = (px - off) / res;
  vec4 c = texture2D(tex, s); // canvas uploads top row first, so v=0 is the top
  gl_FragColor = vec4(c.rgb + max(spec, 0.0) * 0.22 - max(-spec, 0.0) * 0.08, 1.0);
}`;

export function rippleLayer() {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.style.visibility = 'hidden';
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
  const rips = [];
  if (!gl) return { canvas, add() {}, render() {}, destroy() {} }; // ponytail: no WebGL = no ripples, seeds still work

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const uRes = gl.getUniformLocation(prog, 'res'), uRip = gl.getUniformLocation(prog, 'rip');
  const data = new Float32Array(MAX * 4);

  return {
    canvas,
    /** Starts a ring at (x, y) css px; `t` is the wallpaper clock. */
    add(x, y, t, strength = 1) {
      if (rips.length >= MAX) rips.shift();
      rips.push({ x, y, t, strength });
    },
    /** Refracts `src` (the 2D canvas, already drawn this frame). */
    render(src, w, h, t) {
      while (rips.length && t - rips[0].t > LIFE) rips.shift();
      canvas.style.visibility = rips.length ? 'visible' : 'hidden';
      if (!rips.length) return;
      if (canvas.width !== src.width || canvas.height !== src.height) {
        canvas.width = src.width; canvas.height = src.height;
        gl.viewport(0, 0, src.width, src.height);
      }
      data.fill(0);
      rips.forEach((r, i) => data.set([r.x, r.y, t - r.t, r.strength], i * 4));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.uniform2f(uRes, w, h);
      gl.uniform4fv(uRip, data);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
