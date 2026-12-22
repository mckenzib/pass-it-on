// A small WebGL 2 engine: rounded shapes, one sun with soft shadows, glossy sea, sky, and glowing dots.
// Everything to draw is queued with put/glow/puff each frame, then drawn by render().

import { Pace } from './pace';

export type V3 = [number, number, number];
export type Mat = Float32Array;
/** Part way from one sky and light to another. */
export function blend(a: Look, b: Look, t: number): Look {
  const v = (x: V3, y: V3) => x.map((n, i) => mix(n, y[i], t)) as V3;
  return { top: v(a.top, b.top), low: v(a.low, b.low), fog: v(a.fog, b.fog), light: v(a.light, b.light), sun: norm(v(a.sun, b.sun)), ambient: mix(a.ambient, b.ambient, t), haze: mix(a.haze, b.haze, t), gloss: mix(a.gloss, b.gloss, t) };
}
export interface Look { top: V3; low: V3; fog: V3; light: V3; ambient: number; sun: V3; haze: number; gloss: number }

export const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** '#rrggbb' to linear light. */
export const hex = (s: string): V3 => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2) as V3;
export const tint = (c: V3, f: (v: number) => number): V3 => c.map(f) as V3;

// ---- Matrices (column-major) ----
export const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return tint(v, x => x / l); };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function mul(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
export const chain = (...m: Mat[]): Mat => m.reduce(mul);
export const move = (x: number, y: number, z: number): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const scale = (x: number, y = x, z = x): Mat => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const turnY = (a: number): Mat => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
export const turnZ = (a: number): Mat => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
function lookAt(eye: V3, at: V3): { m: Mat; x: V3; y: V3; z: V3 } {
  const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]), x, y, z };
}
const perspective = (fov: number, aspect: number, near: number, far: number): Mat => {
  const t = 1 / Math.tan(fov / 2);
  return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
};
const ortho = (size: number, near: number, far: number): Mat =>
  new Float32Array([1 / size, 0, 0, 0, 0, 1 / size, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);

// ---- Shapes. Kept as plain data and uploaded on first use, so they survive a lost graphics context. ----
export interface Mesh { points: Float32Array; index: Uint32Array; vao: WebGLVertexArrayObject | null; made: number }
const mesh = (points: number[], index: number[]): Mesh => ({ points: new Float32Array(points), index: new Uint32Array(index), vao: null, made: -1 });

const boxes = new Map<string, Mesh>();
/** A box with rounded edges, centred on 0. */
export function roundBox(w: number, h: number, d: number, r = 0.15, k = 4): Mesh {
  const key = [w, h, d, r, k].join();
  const known = boxes.get(key);
  if (known) return known;
  const H = [w / 2, h / 2, d / 2], points: number[] = [], index: number[] = [];
  r = Math.min(r, ...H);
  const line = (a: number): number[] => {
    const o: number[] = [];
    for (let i = 0; i <= k; i++) o.push(-H[a] + r - r * Math.tan((1 - i / k) * Math.PI / 4));
    return [...o, ...o.map(x => -x).reverse()];
  };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, B = line(b), C = line(c), base = points.length / 6;
    for (const x of B) for (const y of C) {
      const p = [0, 0, 0];
      p[a] = s * H[a]; p[b] = x; p[c] = y;
      const inner = p.map((q, i) => clamp(q, -H[i] + r, H[i] - r)), n = norm(p.map((q, i) => q - inner[i]) as V3);
      points.push(...inner.map((q, i) => q + n[i] * r), ...n);
    }
    for (let i = 0; i < B.length - 1; i++) for (let j = 0; j < C.length - 1; j++) {
      const q = base + i * C.length + j, t = q + C.length;
      if (s > 0) index.push(q, t, q + 1, t, t + 1, q + 1); else index.push(q, q + 1, t, t, q + 1, t + 1);
    }
  }
  const m = mesh(points, index);
  boxes.set(key, m);
  return m;
}
/** A cone or drum standing on y = 0. */
export function cone(r0: number, r1: number, h: number, sides = 24): Mesh {
  const points: number[] = [], index: number[] = [], up = (r0 - r1) / h;
  for (let i = 0; i <= sides; i++) {
    const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = norm([c, up, s]);
    points.push(c * r0, 0, s * r0, ...n, c * r1, h, s * r1, ...n);
  }
  for (let i = 0; i < sides; i++) { const q = i * 2; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const t = points.length / 6;
  points.push(0, h, 0, 0, 1, 0);
  for (let i = 0; i <= sides; i++) {
    const a = i / sides * Math.PI * 2;
    points.push(Math.cos(a) * r1, h, Math.sin(a) * r1, 0, 1, 0);
    if (i) index.push(t, t + i + 1, t + i);
  }
  return mesh(points, index);
}
export const BALL = roundBox(1, 1, 1, 0.5, 7);
export const FLOOR = mesh([-1, 0, -1, 0, 1, 0, 1, 0, -1, 0, 1, 0, -1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], [0, 2, 1, 1, 2, 3]);
export const RING = (() => {
  const points: number[] = [], index: number[] = [], n = 40;
  for (let i = 0; i <= n; i++) {
    const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    points.push(c, 0, s, 0, 1, 0, c * 0.78, 0, s * 0.78, 0, 1, 0);
    if (i < n) { const q = i * 2; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  return mesh(points, index);
})();

// ---- Shaders ----
const SKY = `uniform vec3 skyTop, skyLow, sunC, sun;
vec3 skyAt(vec3 d){ float h=clamp(d.y*1.6+.12,0.,1.); vec3 c=mix(skyLow,skyTop,pow(h,.7)); float s=max(dot(d,sun),0.); return c+sunC*(pow(s,10.)*.12+pow(s,300.)*1.2); }
vec3 film(vec3 c){ c*=.92; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }`;
const VERTEX = `layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 Mo, VP; out vec3 w, wn, lp;
void main(){ vec4 a=Mo*vec4(p,1.); w=a.xyz; wn=mat3(Mo)*n; lp=p; gl_Position=VP*a; }`;
const SOLID = SKY + `in vec3 w, wn, lp; out vec4 o;
uniform vec3 col, top, eye, fogC; uniform float amb0, alpha, emit, gloss, time, fogD; uniform bool sea; uniform highp sampler2D sh; uniform mat4 LP;
float shade(vec3 n){ vec4 a=LP*vec4(w+n*.05,1.); vec3 c=a.xyz*.5+.5; if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1)))) return 1.; 
  // Compared by hand, as some phones get a shadow sampler wrong. Weighting the outer taps by where we are in the texel keeps edges smooth.
  vec2 t=c.xy*SIZE-.5, f=fract(t); ivec2 b=ivec2(floor(t)); float s=0.;
  for(int i=-2;i<=3;i++) for(int j=-2;j<=3;j++){ float k=(i==-2?1.-f.x:i==3?f.x:1.)*(j==-2?1.-f.y:j==3?f.y:1.); s+=k*step(c.z-.0014,texelFetch(sh,clamp(b+ivec2(i,j),ivec2(0),ivec2(int(SIZE)-1)),0).r); }
  return s/25.; }
void main(){
  vec3 n=normalize(wn), v=normalize(eye-w); float d=distance(eye,w), fg=1.-exp(-pow(d*fogD,2.));
  if(sea && emit>.5){                                     // lava: bright melt with dark crusts drifting on it. It is hottest at emit 1, and cold rock at .5
    vec2 q=abs(n.y)>.5?w.xz*.5:vec2((w.x+w.z)*.5,w.y*.3+time*.35); for(int i=0;i<4;i++) q+=.6*sin(q.yx*1.6+time*.16+float(i)*1.9);
    float k=.5+.5*sin(q.x*1.5)*cos(q.y*1.4), pulse=.92+.08*sin(time*1.3+q.x);
    vec3 c=mix(mix(vec3(1.5,.62,.1),top,smoothstep(.0,.26,k))*pulse,col,smoothstep(.45,.8,k)*.9);
    c=mix(mix(vec3(.05,.04,.06),vec3(.09,.075,.1),k),c,smoothstep(.5,1.,emit));
    o=vec4(film(mix(c,fogC,fg*.8)),1); return; }
  if(sea){
    vec2 q=w.xz, r=vec2(0); for(int i=0;i<5;i++){ float f=.35*pow(1.7,float(i)); vec2 k=vec2(cos(float(i)*2.1+.4),sin(float(i)*2.1+.4)); r+=k*cos(dot(q,k)*f+time*(.8+float(i)*.3))*.07; }
    r*=1./(1.+d*.02); n=normalize(vec3(r.x,1.,r.y)); float F=.04+.8*pow(1.-max(dot(n,v),0.),5.); vec3 R=reflect(-v,n); R.y=abs(R.y);
    float s=shade(vec3(0,1,0)); vec3 c=mix(mix(col,top,.5+r.x*2.5)*(.55+.45*s),skyAt(R),F)+sunC*pow(max(dot(R,sun),0.),220.)*1.6*s;
    o=vec4(film(mix(c,fogC,fg)),1); return; }
  vec3 c=mix(col,top,smoothstep(.55,.75,n.y)); if(emit<.5) c*=mix(.8,1.,clamp(lp.y*.22+.9,0.,1.));
  float nl=max(dot(n,sun),0.), s=nl>0.?shade(n):0.;
  vec3 amb=mix(vec3(.34,.32,.42),mix(skyLow,vec3(1),.35)*amb0,n.y*.5+.5), L=c*(amb+sunC*nl*s*1.05), hv=normalize(v+sun);
  L+=sunC*gloss*(pow(max(dot(n,hv),0.),90.)*.9*s+pow(1.-max(dot(n,v),0.),3.)*.3*skyLow);
  L=mix(L,c*1.5,emit); o=vec4(film(mix(L,fogC,fg*(1.-emit*.6))),alpha); }`;
const SKY_VERTEX = `out vec2 q; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; q=p; gl_Position=vec4(p,1.,1.); }`;
const SKY_PIXEL = SKY + `in vec2 q; uniform vec3 fx,fy,fz; uniform vec2 lens; out vec4 o; void main(){ o=vec4(film(skyAt(normalize(-fz+fx*q.x*lens.x+fy*q.y*lens.y))),1); }`;
const DOT_VERTEX = `layout(location=0) in vec3 p; layout(location=1) in vec3 k; layout(location=2) in vec4 c; uniform mat4 VP; uniform vec3 fx,fy; out vec2 q; out vec4 cc; out float kind;
void main(){ q=k.xy; cc=c; kind=sign(k.z); gl_Position=VP*vec4(p+(fx*k.x+fy*k.y)*abs(k.z),1.); }`;
const DOT_PIXEL = `in vec2 q; in vec4 cc; in float kind; out vec4 o; void main(){ float r=length(q); if(r>1.) discard; float a=kind>0.?pow(1.-r,2.):smoothstep(1.,.8,r); o=vec4(cc.rgb*cc.a*a, kind>0.?0.:cc.a*a); }`;

interface Program { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
interface Gpu { solid: Program; shadow: Program; sky: Program; dots: Program; shadowMap: WebGLTexture; shadowFrame: WebGLFramebuffer; dotVao: WebGLVertexArrayObject; dotBuffer: WebGLBuffer }

let gl: WebGL2RenderingContext;
let gpu: Gpu | null = null;
let made = 0;                    // counts graphics contexts, so shapes know when to upload again
const SHADOW_SIZE = 2048;

function program(vertex: string, pixel: string): Program {
  const p = gl.createProgram()!;
  for (const [type, body] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, pixel]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\n#define SIZE ' + SHADOW_SIZE + '.\n' + body);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Shader: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const u: Program['u'] = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number; i < n; i++) {
    const name = gl.getActiveUniform(p, i)!.name;
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

function setUp(): void {
  made++;
  const shadowMap = gl.createTexture()!, shadowFrame = gl.createFramebuffer()!;
  gl.bindTexture(gl.TEXTURE_2D, shadowMap);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowMap, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const dotVao = gl.createVertexArray()!, dotBuffer = gl.createBuffer()!;
  gl.bindVertexArray(dotVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer);
  for (const [i, n, at] of [[0, 3, 0], [1, 3, 12], [2, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, at); }
  gl.bindVertexArray(null);
  gpu = { solid: program(VERTEX, SOLID), shadow: program(VERTEX, 'void main(){}'), sky: program(SKY_VERTEX, SKY_PIXEL), dots: program(DOT_VERTEX, DOT_PIXEL), shadowMap, shadowFrame, dotVao, dotBuffer };
}

/** Starts WebGL 2 on the canvas. False if the browser does not have it. */
export function startEngine(canvas: HTMLCanvasElement, onLost: () => void): boolean {
  const found = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!found) return false;
  gl = found;
  setUp();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gpu = null; onLost(); });
  canvas.addEventListener('webglcontextrestored', setUp);
  return true;
}

function bind(m: Mesh): void {
  if (m.made !== made) {
    m.made = made;
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.points, gl.STATIC_DRAW);
    for (const [i, at] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, at); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
  }
  gl.bindVertexArray(m.vao);
}

// ---- The queue ----
export interface Paint { top?: V3; alpha?: number; emit?: number; gloss?: number; sea?: boolean; noShadow?: boolean }
let queue: (Paint & { m: Mesh; at: Mat; col: V3 })[] = [];
let dots: [number, number, number, number, V3, number][] = [];
export const put = (m: Mesh, at: Mat, col: V3, o: Paint = {}): void => { queue.push({ m, at, col, ...o }); };
/** A soft light. */
export const glow = (x: number, y: number, z: number, size: number, col: V3, a = 1): void => { dots.push([x, y, z, size, col, a]); };
/** A solid little disc facing the camera. */
export const puff = (x: number, y: number, z: number, size: number, col: V3, a = 1): void => { dots.push([x, y, z, -size, col, a]); };

export const camera: { eye: V3; at: V3 } = { eye: [0, 6, 12], at: [0, 0, 0] };

/** How much the camera sees up and down, in radians. */
export const fieldOfView = (aspect: number): number => (aspect < 1.2 ? 1.12 : 0.9);
const pace = new Pace();
let seen: Mat | null = null;
/** Where a point was on the page in the last picture drawn. */
export function onPage(x: number, y: number, z: number): { x: number; y: number } | null {
  if (!seen) return null;
  const at = (r: number) => seen![r] * x + seen![4 + r] * y + seen![8 + r] * z + seen![12 + r], w = at(3);
  return w > 0.1 ? { x: (at(0) / w + 1) / 2 * innerWidth, y: (1 - at(1) / w) / 2 * innerHeight } : null;
}

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
/** Draws and empties the queue. Shadows are sharpest around `focus`. */
export function render(look: Look, focus: V3, time: number): void {
  const items = queue, lights = dots;
  queue = []; dots = [];
  if (!gpu || gl.isContextLost()) return;
  pace.frame(performance.now());
  const canvas = gl.canvas as HTMLCanvasElement, dpr = Math.min(devicePixelRatio || 1, 1.75) * pace.sharpness;
  const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const aspect = w / h, fov = fieldOfView(aspect), V = lookAt(camera.eye, camera.at), VP = mul(perspective(fov, aspect, 0.2, 420), V.m);
  seen = VP;
  const c = tint(focus, x => Math.round(x * 4) / 4), LP = mul(ortho(30, 1, 130), lookAt([0, 1, 2].map(i => c[i] + look.sun[i] * 60) as V3, c).m);

  const { solid: P, shadow: Q, sky: K, dots: D } = gpu;
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, gpu.shadowFrame);
  gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(Q.p);
  gl.uniformMatrix4fv(Q.u.VP, false, LP);
  for (const d of items) if (!d.noShadow) { gl.uniformMatrix4fv(Q.u.Mo, false, d.at); bind(d.m); gl.drawElements(gl.TRIANGLES, d.m.index.length, gl.UNSIGNED_INT, 0); }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, w, h);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const air = (p: Program) => { gl.uniform3fv(p.u.skyTop, look.top); gl.uniform3fv(p.u.skyLow, look.low); gl.uniform3fv(p.u.sunC, look.light); gl.uniform3fv(p.u.sun, look.sun); };
  gl.useProgram(K.p); air(K);
  gl.uniform3fv(K.u.fx, V.x); gl.uniform3fv(K.u.fy, V.y); gl.uniform3fv(K.u.fz, V.z);
  gl.uniform2f(K.u.lens, Math.tan(fov / 2) * aspect, Math.tan(fov / 2));
  gl.depthMask(false); gl.bindVertexArray(null); gl.depthFunc(gl.LEQUAL);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.depthMask(true);

  gl.useProgram(P.p); air(P);
  gl.uniformMatrix4fv(P.u.VP, false, VP); gl.uniformMatrix4fv(P.u.LP, false, LP);
  gl.uniform3fv(P.u.eye, camera.eye); gl.uniform3fv(P.u.fogC, look.fog);
  gl.uniform1f(P.u.fogD, look.haze); gl.uniform1f(P.u.time, time); gl.uniform1f(P.u.amb0, look.ambient);
  gl.uniform1i(P.u.sh, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gpu.shadowMap);
  const draw = (d: typeof items[number]) => {
    gl.uniformMatrix4fv(P.u.Mo, false, d.at);
    gl.uniform1i(P.u.sea, d.sea ? 1 : 0);
    gl.uniform3fv(P.u.col, d.col); gl.uniform3fv(P.u.top, d.top ?? d.col);
    gl.uniform1f(P.u.alpha, d.alpha ?? 1); gl.uniform1f(P.u.emit, d.emit ?? 0); gl.uniform1f(P.u.gloss, d.gloss ?? look.gloss);
    bind(d.m);
    gl.drawElements(gl.TRIANGLES, d.m.index.length, gl.UNSIGNED_INT, 0);
  };
  const clear = (d: typeof items[number]) => (d.alpha ?? 1) < 0.995;
  for (const d of items) if (!clear(d)) draw(d);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  for (const d of items) if (clear(d)) { if (d.m === RING) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); draw(d); }
  gl.disable(gl.CULL_FACE);

  if (lights.length) {
    const a = new Float32Array(lights.length * 60);
    let n = 0;
    for (const [x, y, z, size, col, alpha] of lights) {
      const r = col[0] ** 0.4545, g = col[1] ** 0.4545, b = col[2] ** 0.4545;
      for (const [i, j] of CORNERS) { a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = i; a[n++] = j; a[n++] = size; a[n++] = r; a[n++] = g; a[n++] = b; a[n++] = alpha; }
    }
    gl.useProgram(D.p);
    gl.uniformMatrix4fv(D.u.VP, false, VP); gl.uniform3fv(D.u.fx, V.x); gl.uniform3fv(D.u.fy, V.y);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.bindVertexArray(gpu.dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, gpu.dotBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, lights.length * 6);
    gl.depthMask(true);
  }
  gl.disable(gl.BLEND);
  gl.bindVertexArray(null);
}
