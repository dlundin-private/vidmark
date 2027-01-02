import { ICE, OPEN, type Scene, type Sky, type View } from './scene';

// The ground, drawn live in a shader: ice with depth and old cracks in it, thin
// ice you can see the dark through, black water, snow, rock, moon and firelight.
// The scene's grid goes in as a small texture; noise makes its edges natural.

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uCam, uGrid, uSigne;
uniform float uLedge, uSwept, uSpring, uS, uYS, uT, uStory, uColour, uStorm, uSight;
uniform vec4 uFires[6], uSky;
uniform sampler2D uState, uNoise, uWater;

// Randomness comes from a small texture: far cheaper on a phone than working it out per pixel.
vec2 hash2(vec2 p){ return texelFetch(uNoise, ivec2(p) & 255, 0).rg; }
float hash(vec2 p){ return hash2(p).x; }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; return texture(uNoise, (i + f*f*(3.0-2.0*f) + 0.5) / 256.0).b; }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
// Distance to the lines between cells: cracks.
float lines(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 r = g + hash2(i + g) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return sqrt(b) - sqrt(a); }
vec4 state(vec2 p){ return texture(uState, p / uGrid); }

void main(){
  vec2 q = (gl_FragCoord.xy - uRes * 0.5) / uS;
  vec2 p = uCam + vec2(q.x, -q.y / uYS);
  vec2 warp = vec2(fbm(p * 1.1), fbm(p * 1.1 + 40.0)) - 0.47;
  vec4 st = state(p + warp * 1.3);
  float n1 = fbm(p * 0.42), n2 = fbm(p * 1.7 + 9.0);
  // Water: the same edge as isOpen in sim.ts, and only a little noise on it, so that what looks like ice bears.
  float wet = texture(uWater, (p + warp * 0.35 + (vec2(fbm(p * 3.7 + 21.0), fbm(p * 3.7 + 63.0)) - 0.47) * 0.35) / uGrid).r;
  float open = smoothstep(0.44, 0.52, wet);
  float thin = smoothstep(0.93, 0.62, st.r) * (1.0 - open) * uStory;
  float land = smoothstep(0.2, 0.34, st.g);
  // Rock stands up a little: its top is drawn further up the screen than its foot.
  float top = smoothstep(0.7, 0.78, state(p + warp * 0.7 + vec2(0.0, 0.75)).g);
  float foot = smoothstep(0.7, 0.78, st.g);

  // --- Ice: colour from its depth, old cracks at two depths that slide past each other.
  vec3 deep = vec3(0.020, 0.075, 0.115);
  vec3 ice = mix(vec3(0.085, 0.235, 0.315), vec3(0.19, 0.42, 0.49), n1);
  ice += (n2 - 0.5) * 0.09;
  vec2 par = (p - uCam) * 0.07;
  float c1 = lines(p * 0.31 + warp * 0.5), c2 = lines((p + par) * 0.62 + 5.0 + warp * 0.4);
  ice += vec3(0.30, 0.44, 0.48) * smoothstep(0.035, 0.0, c1) * 0.55;
  ice += vec3(0.18, 0.32, 0.38) * smoothstep(0.055, 0.0, c2) * 0.35;
  float white = smoothstep(0.03, 0.0, abs(c2 - 0.09)) * 0.06;
  ice += white;
  // Snow blown over it, lying in long drifts.
  float drift = smoothstep(0.50, 0.70, fbm(vec2(p.x * 0.32 + p.y * 0.10, p.y * 0.85)));
  ice = mix(ice, vec3(0.52, 0.65, 0.74) + n2 * 0.10, drift * 0.62 * (1.0 - thin));
  // Thin ice, for someone who was told what to look for: no snow, and the dark showing through.
  vec2 bp = (p + par * 1.6 + warp) * 1.6; vec2 bi = floor(bp); float bh = hash(bi);
  float br = 0.05 + 0.13 * hash(bi + 3.1);
  float bubbles = smoothstep(br, br * 0.55, length(fract(bp) - 0.5 - (hash2(bi) - 0.5) * 0.6)) * step(0.72, bh);
  vec3 thinC = deep + vec3(0.02, 0.055, 0.065) * n2 + vec3(0.10, 0.19, 0.21) * smoothstep(0.05, 0.0, c2) * 0.7 + bubbles * vec3(0.09, 0.15, 0.17);
  ice = mix(ice, thinC, thin * 0.93);
  // Strain: new cracks, bright and sharp, for anyone to see. Close to giving
  // way (GIVES in sim.ts), black water wells up between them and the plates go dark.
  float strain = st.b;
  float c3 = min(lines(p * 1.9 + warp), lines(p * 0.95 + 3.0 + warp));
  float gives = smoothstep(0.60, 0.74, strain);
  ice += vec3(0.75, 0.92, 0.97) * smoothstep(0.02 + min(strain, 0.6) * 0.07, 0.0, c3) * smoothstep(0.03, 0.5, strain) * 0.8;
  float seep = smoothstep(0.34, 0.10, c3);
  ice = mix(ice, vec3(0.004, 0.016, 0.027), gives * (0.45 + 0.5 * seep));
  ice += vec3(0.75, 0.92, 0.97) * gives * smoothstep(0.03, 0.0, abs(c3 - 0.20)) * 0.8;

  // --- Water: black, moving, holding a little of the sky.
  float w1 = fbm(p * vec2(1.1, 2.1) + vec2(uT * 0.17, uT * 0.10)), w2 = fbm(p * vec2(1.6, 3.0) - vec2(uT * 0.13, 0.0));
  vec3 water = vec3(0.004, 0.016, 0.027) + vec3(0.03, 0.12, 0.13) * smoothstep(0.52, 0.72, w1 * 0.55 + w2 * 0.5);
  if (uSpring > 0.0) {
    // Open all the way out, with the sky in it. You see the bottom by the shore.
    float deepness = smoothstep(0.6, 1.0, wet);
    water = mix(vec3(0.20, 0.25, 0.16), mix(vec3(0.055, 0.17, 0.25), vec3(0.10, 0.27, 0.36), n1), deepness);
    water += vec3(0.07, 0.11, 0.12) * smoothstep(0.46, 0.68, w1 * 0.55 + w2 * 0.5) + vec3(0.22, 0.24, 0.22) * smoothstep(0.60, 0.72, w1 * 0.5 + w2 * 0.55);
  }
  vec3 col = mix(ice, water, open);
  float rim = smoothstep(0.62, 0.50, wet) * smoothstep(0.30, 0.44, wet) * (1.0 - land);
  col += vec3(0.42, 0.60, 0.66) * rim * 0.8 * (1.0 - uSpring);
  col += vec3(0.25, 0.75, 0.9) * st.a * (0.35 + 0.65 * smoothstep(0.12, 0.0, c3)) * 0.6;

  // --- Snow on land, and rock.
  float h = fbm(p * 0.9) - fbm(p * 0.9 + vec2(0.18, 0.22));
  vec3 snow = vec3(0.58, 0.66, 0.76) + h * mix(1.3, 0.42, uSky.a) + (n2 - 0.5) * 0.05;
  if (uSpring > 0.0) {
    // New grass coming up through last year's, mud where people walk, and a little snow left where the sun doesn't reach.
    vec3 grass = mix(vec3(0.155, 0.235, 0.075), vec3(0.27, 0.35, 0.12), smoothstep(0.30, 0.62, n1));
    grass = mix(grass, vec3(0.37, 0.33, 0.18), smoothstep(0.50, 0.68, fbm(p * 0.63 + 31.0)) * 0.7);
    grass += h * 0.35 + (fbm(p * vec2(9.0, 4.0)) - 0.47) * 0.10;
    grass = mix(grass, vec3(0.20, 0.155, 0.10), smoothstep(0.58, 0.70, fbm(p * 0.9 + 77.0)) * 0.55);
    snow = mix(grass, vec3(0.66, 0.70, 0.74), smoothstep(0.685, 0.71, fbm(p * 0.48 + 5.0)) * 0.9);
    land = smoothstep(0.50, 0.40, wet);
  }
  col = mix(col, snow, land);
  vec3 rock = mix(vec3(0.075, 0.09, 0.115), vec3(0.15, 0.17, 0.20), fbm(p * vec2(2.6, 1.4)));
  col = mix(col, rock * 0.75, foot);
  vec3 tops = mix(rock * 1.5, snow * 0.92, smoothstep(0.42, 0.56, fbm(p * 1.3 + 3.0)));
  if (uLedge > 0.0 && top > 0.0) {
    // The walls of a gorge: ledge above ledge, snow lying on each, bare stone falling away under it.
    float lp = p.y * 0.62 + fbm(vec2(p.x * 0.28, p.y * 0.12)) * 3.4 + warp.y * 0.5;
    float step_ = fract(lp);
    vec3 face = mix(vec3(0.10, 0.12, 0.155), vec3(0.24, 0.265, 0.32), fbm(vec2(p.x * 2.3 + floor(lp) * 7.0, p.y * 0.55))) * mix(1.15, 0.6, step_);
    float lies = smoothstep(0.34 + n1 * 0.35, 0.26 + n1 * 0.35, step_) * smoothstep(0.0, 0.03, step_);
    tops = mix(face, snow * mix(0.95, 0.72, step_ * 2.0), lies);
  }
  col = mix(col, tops, top);
  float body = max(foot, top);

  // --- Streets and quays: worn stones, with snow lying in the joints and over some of them.
  float pave = smoothstep(0.35, 0.62, texture(uWater, (p + warp * 0.18) / uGrid).g) * land * (1.0 - body);
  if (pave > 0.0) {
    vec2 sp = p * vec2(1.5, 1.9) + warp * 0.12;
    float joint = smoothstep(0.03, 0.17, lines(sp));
    vec3 stone = mix(vec3(0.20, 0.225, 0.27), vec3(0.36, 0.385, 0.43), hash(floor(sp)) * 0.35 + n2 * 0.75) * mix(0.62, 1.0, joint);
    float lies = smoothstep(0.50, 0.66, fbm(p * 0.75 + 17.0));
    col = mix(col, mix(stone, snow * 0.92, lies * 0.8 * (1.0 - uSwept) + (1.0 - joint) * 0.12), pave);
  }

  // --- Light: a low blue moon, less of it the further from Signe, and fire.
  float ds = length((p - uSigne) * vec2(1.0, 1.0));
  float seen = 1.0 - smoothstep(uSight * 0.45, uSight * 1.25, ds);
  vec3 light = vec3(0.46, 0.57, 0.73) * mix(0.32, 1.25, seen);
  // Evening and morning: the sky lights everything, near and far.
  light = mix(light, uSky.rgb, uSky.a);
  float flat_ = 1.0 - body;
  for (int i = 0; i < 6; i++) {
    vec4 f = uFires[i];
    if (f.z <= 0.0) continue;
    vec2 d = p - f.xy;
    float r = length(d);
    float fall = f.w * f.z / (0.55 + r * r * 0.42);
    light += vec3(1.55, 0.72, 0.24) * fall * 0.42 * (1.0 - 0.55 * uSky.a);
    // Its reflection, drawn out toward us over the ice.
    float streak = exp(-abs(d.x) * 1.9) * smoothstep(5.5, 0.0, d.y) * step(0.0, d.y);
    col += vec3(1.0, 0.45, 0.13) * streak * f.w * f.z * 0.05 * (0.4 + n2) * flat_ * (1.0 - land) * (1.0 + open * 1.3);
  }
  col *= light;

  // --- The wind, carrying snow low over everything.
  float gust = fbm(vec2(p.x * 0.34 - uT * (1.1 + uStorm), p.y * 1.25 + uT * 0.12));
  float wisps = smoothstep(0.55, 0.82, gust);
  col += vec3(0.20, 0.27, 0.34) * (1.0 - uSpring) * wisps * (0.18 + uStorm * 0.55) * (1.0 - open * 0.6);
  col = mix(col, vec3(0.15, 0.20, 0.27), uStorm * 0.42 * smoothstep(3.0, 9.5, ds));

  // A memory's worth of colour goes with each one burned.
  float g = dot(col, vec3(0.30, 0.52, 0.18));
  col = mix(vec3(g) * vec3(0.94, 1.0, 1.07), col, uColour);
  vec2 v = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - dot(v, v) * 0.75;
  col = col / (1.0 + col * 0.28) * 1.32;
  col = pow(max(col, 0.0), vec3(0.80));
  o = vec4(col + (hash(gl_FragCoord.xy + floor(fract(uT) * 97.0)) - 0.5) / 160.0, 1.0);
}`;

/** How the place feels just now. */
export interface Mood {
  /** 0..1 */
  storm: number;
  /** How far one can see, in squares. */
  sight: number;
  sky: Sky;
  /** 0..1: how much colour there is left in the world. */
  colour: number;
  /** 0..1: whether thin ice can be told from thick. */
  story: number;
}

export class Ground {
  private readonly gl: WebGL2RenderingContext;
  private readonly u = new Map<string, WebGLUniformLocation | null>();
  private px = new Uint8Array(0);
  /** What is shown, easing toward what is: ice opens and closes, it doesn't blink. */
  private shown = new Float32Array(0);
  private strain = new Float32Array(0);
  private wet = new Uint8Array(0);
  private wetShown = new Float32Array(0);
  private wetTex: WebGLTexture | null = null;
  colour = 1;
  private story = 1;

  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This needs WebGL 2.');
    this.gl = gl;
    const shader = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uLedge', 'uSwept', 'uSpring', 'uRes', 'uCam', 'uGrid', 'uSigne', 'uS', 'uYS', 'uT', 'uStory', 'uColour', 'uStorm', 'uSight', 'uFires', 'uState', 'uNoise', 'uWater', 'uSky']) this.u.set(n, gl.getUniformLocation(prog, n));
    const noise = new Uint8Array(256 * 256 * 4);
    let r = 12345;
    for (let i = 0; i < noise.length; i++) {
      r = (Math.imul(r, 1664525) + 1013904223) | 0;
      noise[i] = r >>> 24;
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(this.u.get('uNoise')!, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.activeTexture(gl.TEXTURE2);
    this.wetTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.wetTex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(this.u.get('uWater')!, 2);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** A new place starts with its own ice, at once. */
  reset(): void {
    this.shown.fill(-1);
    this.colour = 1;
    this.story = 1;
  }

  private fit(size: number): void {
    if (this.shown.length === size) return;
    this.px = new Uint8Array(size * 4);
    this.shown = new Float32Array(size).fill(-1);
    this.strain = new Float32Array(size);
    this.wet = new Uint8Array(size * 2);
    this.wetShown = new Float32Array(size);
  }

  draw(n: Scene, v: View, dt: number, t: number, mood: Mood): void {
    const { gl, u } = this;
    const { w: W, h: H } = n;
    const { storm, sight, sky } = mood;
    this.fit(W * H);
    const k = 1 - Math.exp(-9 * dt);
    this.colour += (mood.colour - this.colour) * (1 - Math.exp(-1.6 * dt));
    this.story += (mood.story - this.story) * (1 - Math.exp(-1.2 * dt));
    for (let i = 0; i < W * H; i++) {
      const g = n.ground[i]!;
      const want = g === ICE ? n.ice[i]! / 2 : 1;
      const was = this.shown[i]!;
      const now = was < 0 ? want : was + (want - was) * k;
      this.shown[i] = now;
      const water = g === ICE && n.ice[i] === OPEN ? 1 : 0;
      // Water opens faster than it closes over: never dry-looking when it isn't.
      this.wetShown[i]! += (water - this.wetShown[i]!) * (was < 0 ? 1 : water ? 1 - (1 - k) ** 3 : k);
      this.wet[i * 2] = this.wetShown[i]! * 255;
      this.wet[i * 2 + 1] = n.paved?.[i] ?? 0;
      this.strain[i]! += (n.stress[i]! - this.strain[i]!) * k;
      this.px[i * 4] = now * 255;
      this.px[i * 4 + 1] = g * 127;
      this.px[i * 4 + 2] = Math.min(1, this.strain[i]!) * 255;
      this.px[i * 4 + 3] = n.glow[i]! * 255;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.px);
    gl.activeTexture(gl.TEXTURE2);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, W, H, 0, gl.RG, gl.UNSIGNED_BYTE, this.wet);
    gl.activeTexture(gl.TEXTURE0);
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(u.get('uRes')!, cw, ch);
    gl.uniform2f(u.get('uCam')!, v.camX, v.camY);
    gl.uniform2f(u.get('uGrid')!, W, H);
    gl.uniform2f(u.get('uSigne')!, n.focus.x, n.focus.y);
    gl.uniform1f(u.get('uS')!, v.s * (cw / this.canvas.clientWidth));
    gl.uniform1f(u.get('uYS')!, v.ys);
    gl.uniform1f(u.get('uT')!, t);
    gl.uniform1f(u.get('uLedge')!, n.paved ? 1 : 0);
    gl.uniform1f(u.get('uSwept')!, n.swept ? 1 : 0);
    gl.uniform1f(u.get('uSpring')!, n.spring ? 1 : 0);
    gl.uniform1f(u.get('uStory')!, this.story);
    gl.uniform1f(u.get('uColour')!, this.colour);
    gl.uniform1f(u.get('uStorm')!, storm);
    gl.uniform1f(u.get('uSight')!, sight);
    gl.uniform4f(u.get('uSky')!, sky[0], sky[1], sky[2], sky[3]);
    const f = new Float32Array(24);
    n.fires.slice(0, 6).forEach((fire, i) => f.set([fire.x, fire.y - 0.2, fire.r, 0.86 + 0.09 * Math.sin(t * 11 + i * 3) + 0.07 * Math.sin(t * 23.7 + i)], i * 4));
    gl.uniform4fv(u.get('uFires')!, f);
    gl.uniform1i(u.get('uState')!, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
