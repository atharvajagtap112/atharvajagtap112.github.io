// Liquid glass for the side cards: a WebGL layer between the city canvas and
// the page that redraws the city *through* each card, as thick glass:
// strong refraction in a rounded bevel at the edges, a flat clear centre,
// per-channel dispersion (rainbow fringes), light frost, a bright rim and a
// soft sheen. Static on purpose: no cursor tilt or glare, just the city
// moving behind it. Card content stays as normal HTML on top.

const VS = `attribute vec2 pos; attribute vec3 uvq;
varying vec3 vUvq;
void main() { vUvq = uvq; gl_Position = vec4(pos, 0.0, 1.0); }`;

// separable gaussian (9 taps folded into 5 linear reads), run at 1/4 res
const BLUR_VS = `attribute vec2 pos; varying vec2 v;
void main() { v = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }`;
const BLUR_FS = `precision mediump float;
varying vec2 v; uniform sampler2D src; uniform vec2 dir;
void main() {
  vec3 c = texture2D(src, v).rgb * 0.2270270;
  c += (texture2D(src, v + dir * 1.3846154).rgb + texture2D(src, v - dir * 1.3846154).rgb) * 0.3162162;
  c += (texture2D(src, v + dir * 3.2307692).rgb + texture2D(src, v - dir * 3.2307692).rgb) * 0.0702703;
  gl_FragColor = vec4(c, 1.0);
}`;

const FS = `precision highp float;
varying vec3 vUvq;               // card uv * q, q (perspective-correct)
uniform sampler2D scene, blurred;
uniform vec2 res;                // glass canvas size, device px
uniform vec2 size;               // card size, css px
uniform float radius, dpr, alpha;

float sdBox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
vec2 cl(vec2 s) { return clamp(s, vec2(0.001), vec2(0.999)); }

void main() {
  vec2 uv = vUvq.xy / vUvq.z;
  vec2 p = (uv - 0.5) * size;                       // card-local css px, centred, y down
  float d = sdBox(p, size * 0.5, radius);           // < 0 inside
  float inside = 1.0 - smoothstep(-0.75, 0.75, d);
  if (inside <= 0.0) discard;
  vec2 n = normalize(vec2(sdBox(p + vec2(1, 0), size * 0.5, radius) - sdBox(p - vec2(1, 0), size * 0.5, radius),
                          sdBox(p + vec2(0, 1), size * 0.5, radius) - sdBox(p - vec2(0, 1), size * 0.5, radius)) + 1e-5);

  // lip: a quarter-circle profile. u = 1 at the edge -> 0 where the flat top
  // starts; its slope drives both the refraction and the lighting
  float BEVEL = clamp(min(size.x, size.y) * 0.12, 18.0, 34.0);
  float u = 1.0 - clamp(-d / BEVEL, 0.0, 1.0);
  float slope = min(u / sqrt(max(1.0 - u * u, 1e-3)), 6.0);

  // refraction: the lip pulls the scene inward hard (lens edge), the flat
  // top magnifies a little like a thick slab
  vec2 off = -n * slope * 9.0 - p * 0.05;
  vec2 fc = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec2 base = fc / res, o = off * dpr / res;
  float ca = 0.035 * slope;                          // dispersion grows with the bend
  vec2 sr = cl(base + o * (1.0 - ca)), sg = cl(base + o), sb = cl(base + o * (1.0 + ca));
  vec3 soft  = vec3(texture2D(blurred, sr).r, texture2D(blurred, sg).g, texture2D(blurred, sb).b);
  vec3 sharp = vec3(texture2D(scene, sr).r, texture2D(scene, sg).g, texture2D(scene, sb).b);
  vec3 col = mix(soft, sharp, smoothstep(0.35, 0.95, u) * 0.55); // frosted body, crisper lip

  col = mix(col, vec3(0.94, 0.97, 1.0), 0.10);      // glass reads a touch lighter than what's behind

  // light the lip as a curved 3D surface: it whitens toward the edge
  // (fresnel), a bright highlight band where it faces the key light
  // (top-left), a softer one from the fill (bottom-right); the side turned
  // away darkens a touch
  vec3 N = normalize(vec3(n * slope * 0.6, 1.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 Lk = normalize(vec3(-0.55, -0.65, 0.7)), Lf = normalize(vec3(0.6, 0.6, 0.7));
  col += pow(1.0 - N.z, 1.6) * 0.30;
  // light that enters the top gathers along the inside of the bottom edge
  col += smoothstep(0.4, 0.95, u) * max(n.y, 0.0) * 0.16;
  // big soft highlight inside the top-left
  vec2 hp = p / size + vec2(0.30, 0.34);
  col += exp(-dot(hp, hp) * 12.0) * 0.09;
  // highlight band in the middle of the lip, all along the edges facing the
  // key light (top + left), fainter on the far edges from the fill
  vec2 dk = normalize(Lk.xy);
  float lip = smoothstep(0.15, 0.6, u) * (1.0 - smoothstep(0.85, 1.0, u));
  col += lip * (pow(max(dot(n, dk), 0.0), 2.0) * 0.30 + pow(max(dot(n, -dk), 0.0), 2.0) * 0.12);
  col *= 1.0 - max(dot(n, -normalize(Lk.xy)), 0.0) * u * u * 0.10;

  // thin outer rim
  float rim = smoothstep(-1.8, -0.5, d) * (1.0 - smoothstep(-0.5, 0.5, d));
  col += rim * (0.18 + 0.5 * pow(abs(dot(n, normalize(Lk.xy))), 3.0));

  gl_FragColor = vec4(col, 1.0) * inside * alpha;
}`;

/** Glass behind `cards` (`.glass` elements), refracting `sceneCanvas`.
 *  Returns { destroy } or null when WebGL is unavailable (CSS glass stays). */
export function liquidGlass(sceneCanvas, cards) {
  const canvas = document.createElement('canvas');
  canvas.className = 'liquid-layer';
  canvas.setAttribute('aria-hidden', 'true');
  const opts = { premultipliedAlpha: true, antialias: false };
  const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts); // GLSL 100 runs on both
  if (!gl) return null;
  sceneCanvas.after(canvas);

  const sh = (type, src) => {
    const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  };
  const program = (vs, fs) => {
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    return pr;
  };
  const prog = program(VS, FS), blurProg = program(BLUR_VS, BLUR_FS);
  const U = (pr, n) => gl.getUniformLocation(pr, n);
  const uRes = U(prog, 'res'), uSize = U(prog, 'size'), uRadius = U(prog, 'radius'), uDpr = U(prog, 'dpr'), uAlpha = U(prog, 'alpha');
  const uDir = U(blurProg, 'dir');
  gl.useProgram(prog); gl.uniform1i(U(prog, 'scene'), 0); gl.uniform1i(U(prog, 'blurred'), 1);
  gl.useProgram(blurProg); gl.uniform1i(U(blurProg, 'src'), 0);
  const aPos = gl.getAttribLocation(prog, 'pos'), aUvq = gl.getAttribLocation(prog, 'uvq');
  const aBlur = gl.getAttribLocation(blurProg, 'pos');
  const buf = gl.createBuffer(), quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const mkTex = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const tex = mkTex();
  // two 1/4-res targets the blur ping-pongs between
  const targets = [0, 1].map(() => ({ t: mkTex(), fb: gl.createFramebuffer(), w: 0, h: 0 }));
  const sizeTargets = (w, h) => targets.forEach(T => {
    if (T.w === w && T.h === h) return;
    T.w = w; T.h = h;
    gl.bindTexture(gl.TEXTURE_2D, T.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.t, 0);
  });
  const blurPass = (src, T, dx, dy) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
    gl.viewport(0, 0, T.w, T.h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform2f(uDir, dx, dy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // scene -> A (h) -> B (v) -> A (h) -> B (v): a wide, smooth frost, then
  // restore the state the card pass expects
  const blurScene = () => {
    const [A, B] = targets, st = 2.4;
    gl.disable(gl.BLEND);
    gl.useProgram(blurProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.disableVertexAttribArray(aUvq);
    gl.enableVertexAttribArray(aBlur);
    gl.vertexAttribPointer(aBlur, 2, gl.FLOAT, false, 0, 0);
    blurPass(tex, A, st / A.w, 0); blurPass(A.t, B, 0, st / B.h);
    blurPass(B.t, A, st / A.w, 0); blurPass(A.t, B, 0, st / B.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(aPos); gl.enableVertexAttribArray(aUvq);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 20, 0);
    gl.vertexAttribPointer(aUvq, 3, gl.FLOAT, false, 20, 8);
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // zero-size corner markers: their client rects are the card's true projected
  // corners, whatever 3D tilt or hover lift the CSS applies
  const probes = cards.map(card => {
    card.classList.add('liquid');
    return ['0;0', '100%;0', '100%;100%', '0;100%'].map(at => {
      const [l, t] = at.split(';'), i = document.createElement('i');
      i.className = 'lg-probe'; i.style.left = l; i.style.top = t;
      card.appendChild(i);
      return i;
    });
  });
  const data = new Float32Array(6 * 5);

  let raf = 0, last = 0;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / 30 - 2) return; // the city only redraws at ~30fps
    last = now;
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    let uploaded = false; // only pay for the city upload + blur when a card is showing
    cards.forEach((card, ci) => {
      const side = card.closest('.side');
      const a = side ? +getComputedStyle(side).opacity : 1;
      if (!a || !card.offsetWidth) return;
      if (!uploaded) {
        uploaded = true;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sceneCanvas);
        sizeTargets(Math.max(1, Math.ceil(canvas.width / 4)), Math.max(1, Math.ceil(canvas.height / 4)));
        blurScene();
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uDpr, dpr);
      }
      const P = probes[ci].map(el => { const r = el.getBoundingClientRect(); return [r.left, r.top]; });
      // perspective-correct uv on a projected quad: weight each corner by
      // its distance to the diagonals' crossing (q), divide back per pixel
      const [p0, p1, p2, p3] = P;
      const cross = (ax, ay, bx, by) => ax * by - ay * bx;
      const d1 = [p2[0] - p0[0], p2[1] - p0[1]], d2 = [p3[0] - p1[0], p3[1] - p1[1]];
      const den = cross(d1[0], d1[1], d2[0], d2[1]);
      if (Math.abs(den) < 1e-6) return;
      const s = cross(p1[0] - p0[0], p1[1] - p0[1], d2[0], d2[1]) / den;
      const c = [p0[0] + d1[0] * s, p0[1] + d1[1] * s];
      const dist = p => Math.hypot(p[0] - c[0], p[1] - c[1]);
      const dd = [dist(p0), dist(p1), dist(p2), dist(p3)];
      const q = [(dd[0] + dd[2]) / dd[2], (dd[1] + dd[3]) / dd[3], (dd[2] + dd[0]) / dd[0], (dd[3] + dd[1]) / dd[1]];
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
      const vert = i => [(P[i][0] / W) * 2 - 1, 1 - (P[i][1] / H) * 2, uvs[i][0] * q[i], uvs[i][1] * q[i], q[i]];
      data.set([...vert(0), ...vert(1), ...vert(2), ...vert(0), ...vert(2), ...vert(3)]);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.uniform2f(uSize, card.offsetWidth, card.offsetHeight);
      gl.uniform1f(uRadius, parseFloat(getComputedStyle(card).borderTopLeftRadius) || 24);
      gl.uniform1f(uAlpha, a);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    });
  };
  raf = requestAnimationFrame(frame);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      probes.flat().forEach(p => p.remove());
      cards.forEach(c => c.classList.remove('liquid'));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
