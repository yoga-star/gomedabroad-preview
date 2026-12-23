// GoMedAbroad story: a camera that really moves through space. Each picture is projected onto its own depth, so walking forward
// shifts near things more than far things. Plain WebGL2, no libraries.
import D from './story-data.js';
import { SHOTS, WORDS, RATE } from './story-path.js';
const F = .8, A = 9 / 16, T = A / F, rad = Math.PI / 180, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const dir = new URL('../story/', import.meta.url).href;
const SOFT = { s11: [3.2, 7] }; // beyond a picture's edge everything goes soft: [how soft, how quickly]. The lecture hall keeps a hint of its floorboards
const EDGE = { s09: .05 }; // how far a cut-out person or bed runs on, as a mirror image, below its picture before it has faded away

/* ---------- the path ---------- */
const FLIP = [[-1, 0, 0], [0, 0, -1], [0, -1, 0]], ID = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], mul = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), mulT = (m, v) => [0, 1, 2].map(i => m[0][i] * v[0] + m[1][i] * v[1] + m[2][i] * v[2]);
const REST = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, rol: 0, zm: 1 }, CH = Object.keys(REST);
function track(keys, s0, s1) { // smooth curve through keys, with the given speeds at both ends
  const n = keys.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++) { if (!i) m.push(s0 ?? (n > 1 ? d[0] * .6 : 0)); else if (i === n - 1) m.push(s1 ?? d[n - 2] * .6); else if (d[i - 1] * d[i] <= 0) m.push(0); else { const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; m.push((a + b) / (a / d[i - 1] + b / d[i])); } }
  return p => { if (n === 1) return keys[0][1]; if (p <= keys[0][0]) return keys[0][1] + m[0] * (p - keys[0][0]); if (p >= keys[n - 1][0]) return keys[n - 1][1] + m[n - 1] * (p - keys[n - 1][0]);
    let i = 0; while (p > keys[i + 1][0]) i++; const h = keys[i + 1][0] - keys[i][0], t = (p - keys[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * keys[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
export const shots = []; export let total = 0;
{ let from = null; // speeds and pose handed over by the previous shot
  SHOTS.forEach((S, i) => {
    const me = D[S.s], N = SHOTS[i + 1], nx = N && D[N.s], L = S.link && { ...S.link, M: S.link.m === 'flip' ? FLIP : ID }, sh = { ...S, i, id: S.id || S.s, d: me, t0: total, link: L }; let end = {}, spd = {};
    if (L?.t === 'hole') { // where the camera must be for the opening to fill the whole screen
      const [u0, v0, u1, v1] = L.r, X0 = (u0 - me.cx) / F * L.z, X1 = (u1 - me.cx) / F * L.z, Y1 = (me.cy - v0) * T * L.z, Y0 = (me.cy - v1) * T * L.z, d1 = Math.min((X1 - X0) * F, (Y1 - Y0) / T) * .95;
      const x = (X0 + X1) / 2 - d1 * (.5 - (N.lens || [nx.cx])[0]) / F, ly = (N.lens || [0, nx.cy])[1], lo = Y0 + (1 - ly) * T * d1, hi = Y1 - ly * T * d1, Z = L.Z || 1; end = { x, y: clamp(L.y ?? (L.o ? L.o[1] : (lo + hi) / 2), lo, hi), z: L.z - d1 * Z, yaw: 0, pit: 0, rol: 0, zm: Z }; spd = { z: d1 * RATE * (Z > 1 ? L.v || 1 : 1) }; L.o ||= [end.x, end.y, end.z + L.k * (L.D || 0)]; L.d1 = d1;
    }
    sh.f = {}; const last = {}, ls = {};
    for (const c of CH) { let k = (S[c] || []).slice(); if (from && !(k[0] && k[0][0] === 0)) k.unshift([0, from.v[c]]); else if (!k[0] || k[0][0] !== 0) k.unshift([0, REST[c]]);
      if (c in end && k.at(-1)[0] !== 1) k.push([1, end[c]]); const auto = from && !(S[c] && S[c][0] && S[c][0][0] === 0);
      sh.f[c] = track(k, auto ? from.s[c] * S.len : undefined, L?.t === 'hole' ? (spd[c] || 0) * S.len : i === SHOTS.length - 1 ? 0 : S.e && c in S.e ? S.e[c] * S.len : undefined); last[c] = sh.f[c](1); ls[c] = (sh.f[c](1) - sh.f[c](.999)) / .001 / S.len; }
    const l0 = S.lens || [me.cx, me.cy], l1 = !N || (L.t === 'fade' && !L.o) ? l0 : N.lens || [nx.cx, nx.cy]; sh.f.cx = track([[0, l0[0]], [.2, l0[0]], [1, l1[0]]], 0, 0); sh.f.cy = track([[0, l0[1]], [.2, l0[1]], [1, l1[1]]], 0, 0);
    const fk = (S.fx || [[0, .5]]).slice(); if (N) fk.push([1, (N.fx || [[0, .5]])[0][1]]); sh.f.fx = track(fk.filter((k, j) => !j || k[0] > fk[j - 1][0]), 0, 0);
    const w1 = N ? (L.t === 'fade' && !L.o ? S.w : N.w * L.k) : S.w; sh.f.w = p => S.w * Math.pow(w1 / S.w, clamp(p)); if (S.word) sh.word = track(S.word, 0, 0); if (S.mv) { sh.mv = {}; for (const n in S.mv) { sh.mv[n] = {}; for (const c in S.mv[n]) sh.mv[n][c] = track(S.mv[n][c], 0, 0); } }
    from = null; if (L && (L.o || L.t === 'hole')) { const P = mul(L.M, [last.x - L.o[0], last.y - L.o[1], last.z - L.o[2]]).map(v => v / L.k), V = mul(L.M, [ls.x, ls.y, ls.z]).map(v => v / L.k); from = { v: { x: P[0], y: P[1], z: P[2], yaw: last.yaw, pit: L.m ? -90 - last.pit : last.pit, rol: last.rol + (L.m ? 180 : 0), zm: last.zm }, s: { x: V[0], y: V[1], z: V[2], yaw: ls.yaw, pit: L.m ? -ls.pit : ls.pit, rol: ls.rol, zm: ls.zm } }; }
    total += S.len; shots.push(sh);
  }); }
const cam = (sh, p) => { const g = c => sh.f[c](p), yaw = g('yaw') * rad, pit = g('pit') * rad, rol = g('rol') * rad, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pit), cp = Math.cos(pit), sr = Math.sin(rol), cr = Math.cos(rol);
  const f = [sy * cp, sp, cy * cp], r0 = [cy, 0, -sy], u0 = [f[1] * r0[2] - f[2] * r0[1], f[2] * r0[0] - f[0] * r0[2], f[0] * r0[1] - f[1] * r0[0]];
  return { o: [g('x'), g('y'), g('z')], r: r0.map((v, i) => v * cr + u0[i] * sr), u: u0.map((v, i) => v * cr - r0[i] * sr), f, cx: g('cx'), cy: g('cy'), fx: g('fx'), zm: g('zm'), w: g('w') }; };
const link = (C, L) => ({ ...C, o: mul(L.M, C.o.map((v, i) => v - L.o[i])).map(v => v / L.k), r: mul(L.M, C.r), u: mul(L.M, C.u), f: mul(L.M, C.f) });
const unlink = (C, L) => ({ ...C, o: mulT(L.M, C.o.map(v => v * L.k)).map((v, i) => v + L.o[i]), r: mulT(L.M, C.r), u: mulT(L.M, C.u), f: mulT(L.M, C.f) });

/* ---------- drawing ---------- */
const VS = `#version 300 es
precision highp float;layout(location=0)in vec3 a;uniform vec4 r,L;uniform vec2 c,k;uniform mat3 R;uniform vec3 o;uniform float n,w;out vec3 p;out float d;
void main(){vec2 q=w>0.?mix(r.xy,r.zw,a.xy):a.xy;float z=w>0.?w:a.z;p=vec3((q.x-c.x)/.8*z,(c.y-q.y)*.703125*z,z);vec3 e=R*(p-o);d=e.z;gl_Position=vec4(((L.x-L.z)*e.z+.8*e.x)*2.*k.x,(e.y/.703125-(L.y-.5-L.w)*e.z)*2.*k.y,e.z-2.*n,e.z);}`;
const FS = `#version 300 es
precision highp float;in vec3 p;in float d;uniform sampler2D t,m;uniform vec4 r,e;uniform vec2 c,nf;uniform vec3 hc;uniform float al,op,hz,pz,st,zh,bk;uniform vec4 cu,am;uniform vec4 pc;uniform vec3 o;out vec4 O;
float fe(float e,float x){return e>0.?smoothstep(0.,e,x):e<0.?smoothstep(e,0.,x):1.;}
void main(){vec2 q=vec2(c.x+.8*p.x/p.z,c.y-p.y/(p.z*.703125)),s=(q-r.xy)/(r.zw-r.xy),s0=s;float bi=0.;if(am.z>0.){vec2 w=(am.xy-r.xy)/(r.zw-r.xy),g=s-w,s1;if(am.z>2.5&&am.z<3.5)s1=1.-abs(mod(s,2.)-1.);else if(am.z>1.5&&am.z<2.5)s1=clamp(s,.003,.997);else{vec2 k=(mix(vec2(.003),vec2(.997),step(0.,g))-w)/(g+(step(0.,g)*2.-1.)*1e-6);s1=w+g*min(1.,min(k.x,k.y));}if(am.z<2.5||am.z>3.5)bi=am.w*min(1.,length(s-s1)*bk);s=s1;}else if(am.z<0.)s.y=1.-abs(mod(s.y,2.)-1.);vec2 jx=dFdx(q)*vec2(1.,.5625),jy=dFdy(q)*vec2(1.,.5625);vec4 x=texture(t,s);if(bi>0.){float W=float(textureSize(t,0).x)/(r.z-r.x);x=textureLod(t,s,max(0.,.5*log2(W*W*min(dot(jx,jx),dot(jy,jy))+1e-9))+bi);}float b=al;if(am.z>3.5){vec4 y=texture(t,vec2(s0.x<0.?-s0.x*.5:s0.x>1.?1.-(s0.x-1.)*.5:s0.x,clamp(s0.y,0.,1.)));x=mix(x,y,smoothstep(.16,.09,abs(q.y-am.y))*smoothstep(.4985,.5,abs(s0.x-.5)));}
if(cu.x>0.&&s.x<0.||cu.y>0.&&s.y<0.||cu.z>0.&&s.x>1.||cu.w>0.&&s.y>1.)discard;
if(op>0.){b*=1.-op*texture(m,q).r;if(zh>0.&&p.z>zh*1.02){vec3 w=o+(p-o)*((zh-o.z)/(p.z-o.z));b*=1.-op*texture(m,vec2(c.x+.8*w.x/w.z,c.y-w.y/(w.z*.703125))).r;}}
b*=fe(e.x,q.x)*fe(e.y,q.y)*fe(e.z,1.-q.x)*fe(e.w,1.-q.y);
if(pz>0.){vec3 w=o+(p-o)*((pz-o.z)/(p.z-o.z));vec2 g=vec2(c.x+.8*w.x/w.z,c.y-w.y/(w.z*.703125)),h=smoothstep(pc.xy-.002,pc.xy,g)*smoothstep(pc.zw+.002,pc.zw,g);b*=h.x*h.y;}
b*=smoothstep(nf.x,nf.y,d);if(st>0.){float e2=dot(jx,jx)+dot(jy,jy),dt=abs(jx.x*jy.y-jx.y*jy.x)+1e-12;b*=smoothstep(st*1.5,st,e2/dt*.5);}x.rgb=mix(x.rgb,hc*x.a,hz);O=x*b;if(O.a<.004)discard;}`;
const VQ = `#version 300 es
layout(location=0)in vec3 a;out vec2 s;void main(){s=a.xy;gl_Position=vec4(a.xy*2.-1.,0,1);}`, FQ = `#version 300 es
precision mediump float;in vec2 s;uniform sampler2D t;uniform float al;out vec4 O;void main(){O=vec4(texture(t,s).rgb*al,al);}`;
const VP = `#version 300 es
precision highp float;layout(location=0)in vec3 a;uniform vec4 L,b;uniform vec2 k;uniform mat3 R;uniform vec3 o;uniform float n,tm,px;out float v;
void main(){vec3 q=vec3(a.x*b.x,a.y*b.y,a.z*b.z)+vec3(sin(tm*.5+a.y*40.)*.25,-tm*(.7+a.x*.5),cos(tm*.4+a.x*40.)*.25)*b.w;vec3 h=vec3(b.xyz);q=mod(q-o+h*.5,h)-h*.5;vec3 e=R*q;gl_Position=vec4(((L.x-L.z)*e.z+.8*e.x)*2.*k.x,(e.y/.703125-(L.y-.5-L.w)*e.z)*2.*k.y,e.z-2.*n,e.z);
float s=px*(.6+a.z*.8)*b.w/max(e.z,.01);gl_PointSize=clamp(s,1.,px*.05);v=smoothstep(.04,.16,e.z/b.z)*smoothstep(.5,.3,e.z/b.z)*min(1.,s);}`, FP = `#version 300 es
precision mediump float;in float v;uniform float al;out vec4 O;void main(){float g=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,g)*v*al;O=vec4(a);}`;

export function Story(canvas, opt = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const P1 = prog(VS, FS), PQ = prog(VQ, FQ), PS = prog(VP, FP), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const vao = (v, idx) => { const o = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); let e; if (idx) { e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { o, b, e, n: idx ? idx.length : v.length / 3, t: idx instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT }; };
  const quad = vao(new Float32Array([0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1])); const flakes = (() => { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, v = new Float32Array(900 * 3); for (let i = 0; i < v.length; i++) v[i] = r(); return vao(v); })();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const tex = (img, wrap = gl.CLAMP_TO_EDGE, sharp) => { const t = gl.createTexture(), w = img.width, h = img.height; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, img instanceof HTMLCanvasElement); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (aniso && !sharp) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };

  /* loading: files stay compressed in memory, pictures go to the graphics card only near the camera */
  const files = {}, live = {}, queue = []; const get = u => files[u] ||= fetch(dir + u).then(r => { if (!r.ok) throw new Error(u); return r.blob(); }); const bmp = async u => createImageBitmap(await get(u), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }), set = opt.small ? 'm/' : '';  // phones have their own, smaller set of pictures
  const grids = {}; const grid = id => grids[id] ||= (async () => { const m = D[id], raw = new Uint8Array(await new Response((await get(id + '.bin')).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); let o = 0;
    return m.layers.map(l => { let { nx, ny } = l, v = new Float32Array(nx * ny * 3); const n = nx * ny, s = (l.hi - l.lo) / 65535; let q = 0, first = 0, j = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, j++) { const e = raw[o + j] << 8 | raw[o + n + j]; if (!x) q = first = first + e & 65535; else q = q + e & 65535; v[j * 3] = l.g[0] + (l.g[2] - l.g[0]) * x / (nx - 1); v[j * 3 + 1] = l.g[1] + (l.g[3] - l.g[1]) * y / (ny - 1); v[j * 3 + 2] = Math.exp(l.lo + s * q); } o += n * 2; if (!l.a) [v, nx, ny] = skirt(l, v, nx, ny);
      const I = new (nx * ny > 65535 ? Uint32Array : Uint16Array)((nx - 1) * (ny - 1) * 6); let i = 0; for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) { const a = y * nx + x; I[i++] = a; I[i++] = a + nx; I[i++] = a + 1; I[i++] = a + 1; I[i++] = a + nx; I[i++] = a + nx + 1; } return { v, I }; }); })();
  const ADD = [.05, .13, .28, .6, 1.4, 3, 7], K = ADD.length; // floors, walls and ceilings run on past the picture as flat planes: 1/z stays a straight line
  const skirt = (l, v, nx, ny) => { const X = nx + 2 * K, Y = ny + 2 * K, o = new Float32Array(X * Y * 3), at = (i, n, a, b) => i < K ? a - ADD[K - 1 - i] : i >= K + n ? b + ADD[i - K - n] : a + (b - a) * (i - K) / (n - 1), I = (x, y) => (y * X + x) * 3 + 2, M = 4;
    for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const k = (y * X + x) * 3; o[k] = at(x, nx, l.g[0], l.g[2]); o[k + 1] = at(y, ny, l.g[1], l.g[3]); if (x >= K && x < K + nx && y >= K && y < K + ny) o[k + 2] = 1 / v[((y - K) * nx + x - K) * 3 + 2]; }
    const go = (e, i, d, dd) => { const a = o[e], g = (a - o[i]) / d; return clamp(a + g * dd, a * .12, a * 7); }, du = (l.g[2] - l.g[0]) / (nx - 1) * M, dv = (l.g[3] - l.g[1]) / (ny - 1) * M;
    for (let y = K; y < K + ny; y++) for (let i = 0; i < K; i++) { o[I(K - 1 - i, y)] = go(I(K, y), I(K + M, y), du, ADD[i]); o[I(K + nx + i, y)] = go(I(K + nx - 1, y), I(K + nx - 1 - M, y), du, ADD[i]); }
    for (let x = 0; x < X; x++) for (let i = 0; i < K; i++) { o[I(x, K - 1 - i)] = go(I(x, K), I(x, K + M), dv, ADD[i]); o[I(x, K + ny + i)] = go(I(x, K + ny - 1), I(x, K + ny - 1 - M), dv, ADD[i]); }
    for (let k = 2; k < o.length; k += 3) o[k] = 1 / o[k]; return [o, X, Y]; };
  const word = w => { const c = document.createElement('canvas'), x = c.getContext('2d'), S = 460, f = `600 ${S}px "Inter Tight",sans-serif`; x.font = f; x.letterSpacing = '-18px'; const m = x.measureText(w.text), W = Math.ceil(m.width) + 24, up = Math.ceil(m.actualBoundingBoxAscent) + 12, dn = Math.ceil(Math.max(0, m.actualBoundingBoxDescent)) + 12; c.width = W; c.height = up + dn; x.font = f; x.letterSpacing = '-18px'; x.fillStyle = '#fff'; x.fillText(w.text, 12, up); return { img: c, h: (up + dn) / W / A, base: up / (up + dn) }; };
  function load(id) { if (live[id]) return live[id].ok; const m = D[id], me = live[id] = { L: [], ready: false }; const job = f => new Promise((y, n) => queue.push(() => { if (live[id] !== me) return y(); try { f(); y(); } catch (e) { n(e); } }));
    me.ok = (async () => { const g = grid(id), im = m.layers.map(l => bmp(set + l.src)), hole = m.hole && bmp(m.hole), G = await g; const js = m.layers.map(async (l, i) => { const b = await im[i]; await job(() => { me.L[i] = { ...l, v: vao(G[i].v, G[i].I), tx: tex(b) }; b.close?.(); }); }); if (hole) js.push(hole.then(b => job(() => { me.hole = tex(b); b.close(); })));
      for (const w of WORDS) if (w.s === id) js.push(document.fonts.load('600 100px "Inter Tight"').then(() => job(() => { const k = word(w); (me.words ||= []).push({ ...w, ...k, tx: tex(k.img) }); }))); await Promise.all(js); me.ready = live[id] === me; })(); me.ok.catch(() => {}); return me.ok; }
  function drop(id) { const m = live[id]; if (!m) return; delete live[id]; for (const l of m.L) if (l) { gl.deleteTexture(l.tx); gl.deleteVertexArray(l.v.o); gl.deleteBuffer(l.v.b); gl.deleteBuffer(l.v.e); } if (m.hole) gl.deleteTexture(m.hole); for (const w of m.words || []) gl.deleteTexture(w.tx); }

  let W = 0, H = 0, kx = 1, ky = 1, copy = null, cw = 0, ch = 0; const zoom = 1.035; let up = 0;
  function size(w, h) { W = canvas.width = w; H = canvas.height = h; const a = w / h; if (a < 16 / 9) { ky = zoom; kx = zoom * (16 / 9) / a; } else { kx = zoom; ky = zoom * a / (16 / 9); } gl.viewport(0, 0, W, H); }
  const lens = (u, C, n) => { gl.uniform3fv(u.o, C.o); gl.uniformMatrix3fv(u.R, false, [C.r[0], C.u[0], C.f[0], C.r[1], C.u[1], C.f[1], C.r[2], C.u[2], C.f[2]]); const hw = Math.min(.5, .5 / kx); gl.uniform4f(u.L, C.cx, C.cy, clamp(C.fx, hw, 1 - hw), up); gl.uniform2f(u.k, kx * C.zm, ky * C.zm); gl.uniform1f(u.n, n); };
  function scene(sh, C, o = {}) { const id = sh.s, S = live[id], p = clamp(o.p ?? 0); if (!S?.ready) return false; const m = D[id], u = P1.u, n = m.near || C.w * .5; gl.useProgram(P1.p); gl.enable(gl.DEPTH_TEST); gl.uniform1i(u.t, 0); gl.uniform1i(u.m, 1); lens(u, C, n); gl.uniform2f(u.c, m.cx, m.cy); gl.uniform3fv(u.hc, o.hc || [.97, .965, .95]); gl.uniform1f(u.hz, o.hz || 0);
    if (S.hole) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.hole); gl.activeTexture(gl.TEXTURE0); }
    for (const l of S.L) { const mv = sh.mv?.[l.n], al = (o.al ?? 1) * (o.layers?.[l.n] ?? 1) * (mv?.al ? clamp(mv.al(p)) : 1); if (al > .003) { if (mv) gl.uniform3f(u.o, C.o[0] - (mv.x?.(p) || 0), C.o[1] - (mv.y?.(p) || 0), C.o[2] - (mv.z?.(p) || 0)); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4fv(u.r, l.r); gl.uniform1f(u.al, al); gl.uniform1f(u.op, l === S.L[0] && S.hole ? o.open || 0 : 0); gl.uniform1f(u.zh, sh.link?.t === 'hole' && C.o[2] < sh.link.z ? sh.link.z : 0); gl.uniform4fv(u.cu, l.a && !l.ext ? l.b || [1, 1, 1, 1] : [0, 0, 0, 0]); gl.uniform4fv(u.e, l.a && l.b && !l.ext ? l.b.map(b => b ? 0 : -(EDGE[id] || .11)) : o.over && l.fe || [0, 0, 0, 0]); gl.uniform4f(u.am, m.vp?.[0] ?? m.cx, m.vp?.[1] ?? m.cy, l.a ? (l.b && !l.ext && l.n !== 'roof' && l.n !== 'front' ? -1 : 0) : m.go || 1, SOFT[id]?.[0] ?? 6); gl.uniform1f(u.bk, SOFT[id]?.[1] ?? 12); gl.uniform1f(u.st, l.a ? l.st ?? 2.4 : l.st ?? 0); gl.uniform2f(u.nf, l.a ? l.nf?.[0] ?? 0 : -9, l.a ? l.nf?.[1] ?? .3 : -8); gl.uniform1f(u.w, 0); const pc = o.see && C.o[2] < o.see[4] - .02 ? o.see : null; gl.uniform1f(u.pz, pc ? pc[4] : 0); if (pc) gl.uniform4f(u.pc, pc[0], pc[1], pc[2], pc[3]); gl.bindTexture(gl.TEXTURE_2D, l.tx); gl.bindVertexArray(l.v.o); gl.drawElements(gl.TRIANGLES, l.v.n, l.v.t, 0); if (mv) gl.uniform3fv(u.o, C.o); }
      const wa = sh.word ? clamp(sh.word(p)) : 1; if (wa > .003) for (const w of S.words || []) if (w.after === l.n) { const vis = Math.min(1, W / H / (16 / 9)) / zoom, k = Math.min(w.w, vis * .9), hh = k * w.h; gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4f(u.r, w.u - k / 2, w.v - hh * w.base, w.u + k / 2, w.v + hh * (1 - w.base)); gl.uniform1f(u.al, (o.al ?? 1) * wa); gl.uniform1f(u.op, 0); gl.uniform4f(u.cu, 1, 1, 1, 1); gl.uniform4f(u.am, 0, 0, 0, 0); gl.uniform4f(u.e, 0, 0, 0, 0); gl.uniform2f(u.nf, -9, -8); gl.uniform1f(u.pz, 0); gl.uniform1f(u.st, 0); gl.uniform1f(u.w, w.z); gl.bindTexture(gl.TEXTURE_2D, w.tx); gl.bindVertexArray(quad.o); gl.drawArrays(gl.TRIANGLES, 0, 6); } }
    return true; }
  function snow(C, b, al, tm) { if (al < .01) return; const u = PS.u; gl.useProgram(PS.p); gl.disable(gl.DEPTH_TEST); lens(u, C, .02); gl.uniform4fv(u.b, b); gl.uniform1f(u.tm, tm); gl.uniform1f(u.px, H * .03); gl.uniform1f(u.al, al); gl.bindVertexArray(flakes.o); gl.drawArrays(gl.POINTS, 0, flakes.n); }
  const grab = () => { gl.bindTexture(gl.TEXTURE_2D, copy ||= gl.createTexture()); if (cw !== W || ch !== H) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); cw = W; ch = H; } else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); };
  const paste = al => { gl.useProgram(PQ.p); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, copy); gl.uniform1i(PQ.u.t, 0); gl.uniform1f(PQ.u.al, al); gl.bindVertexArray(quad.o); gl.drawArrays(gl.TRIANGLES, 0, 6); };

  const whole = (S, C, o) => { const L = S.link; let ok = true; if (L?.see) ok = scene(shots[S.i + 1], link(C, L), { see: L.see }); return scene(S, C, o) && ok; }; // a scene together with whatever stands behind its window
  function draw(t, mx = 0, my = 0, tm = 0) { t = clamp(t, 0, total - 1e-6); up = (.5 / zoom - .5 / ky) * .95 * (1 - ss(0, .9, t)); // the first screen of a wide, low window shows the lower part of the picture
    let i = 0; while (i < shots.length - 1 && t >= shots[i + 1].t0) i++;
    const S = shots[i], p = (t - S.t0) / S.len, L = S.link, V = i && shots[i - 1], K = V && V.link, N = shots[i + 1]; const C = cam(S, p); for (let j = 0; j < 3; j++) C.o[j] += (C.r[j] * mx + C.u[j] * my) * C.w;
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); let ok = true; const extra = (id, c, al = 1) => { if (id === 's10' || id === 's10b') snow(c, id === 's10' ? [16, 12, 24, 1] : [10, 8, 16, .6], al * .9, tm); };
    if (K && p < K.b && K.t !== 'hole') { const q = p / K.b, vp = 1 + .14 * (1 - Math.exp((S.t0 - t) / V.len / .14)), B = K.o ? unlink(C, K) : { ...cam(V, vp) };
      if (K.t === 'over') { ok = scene(V, B, { p: 1 }) && ok; ok = whole(S, C, { p, over: 1 }) && ok; }
      else { const m = ss(0, 1, mix(K.mid ?? .5, 1, q)), li = K.li || 0; if (li) { gl.clearColor(.97, .965, .95, 1); gl.clear(gl.COLOR_BUFFER_BIT); } ok = scene(V, B, { p: 1, hz: li * ss(0, .55, m) }) && ok; extra(V.s, B, 1 + li * 2); grab(); gl.clear(gl.COLOR_BUFFER_BIT); ok = scene(S, C, { p, hz: li * (1 - ss(.35, 1, m)) }) && ok; extra(S.s, C); paste(1 - m); } }
    else if (L?.see) ok = whole(S, C, { p });
    else if (L && p > L.a) { const q = (p - L.a) / (1 - L.a);
      if (L.t === 'hole') { const op = ss(L.a, L.b, p), B = link(C, L), hc = L.hc || [.97, .965, .95]; gl.clearColor(hc[0], hc[1], hc[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); ok = scene(N, B, { edge: .12 * (1 - ss(L.b, 1, p)), hz: (1 - ss(L.a, mix(L.b, 1, .35), p)) * (L.hz ?? .85), hc: L.hc }) && ok; extra(N.s, B, op); ok = scene(S, C, L.layer ? { p, layers: { [L.layer]: 1 - op } } : { p, open: op }) && ok; extra(S.s, C); }
      else if (L.t === 'over') { ok = scene(S, C, { p }) && ok; ok = whole(N, link(C, L), { over: 1, al: L.a1 ? ss(L.a, L.a1, p) : 1 }) && ok; }
      else { const m = ss(0, 1, q * (L.mid ?? .5)), li = L.li || 0, B = L.o ? link(C, L) : cam(N, (t - N.t0) / N.len); if (li) { gl.clearColor(.97, .965, .95, 1); gl.clear(gl.COLOR_BUFFER_BIT); } ok = scene(S, C, { p, hz: li * ss(0, .55, m) }) && ok; extra(S.s, C, 1 + li * 2); grab(); gl.clear(gl.COLOR_BUFFER_BIT); ok = scene(N, B, { hz: li * (1 - ss(.35, 1, m)) }) && ok; extra(N.s, B); paste(1 - m); } }
    else { ok = scene(S, C, { p }); extra(S.s, C); }
    return ok; }
  const need = t => { t = clamp(t, 0, total - 1e-6); let i = 0; while (i < shots.length - 1 && t >= shots[i + 1].t0) i++; return i; };
  function around(t, ahead = 2, behind = 1) { const i = need(t), want = []; for (let j = 0; j <= ahead; j++) if (shots[i + j]) want.push(shots[i + j].s); for (let j = 1; j <= behind; j++) if (shots[i - j]) want.push(shots[i - j].s); const keep = new Set(want); for (let j = -2; j <= ahead + 1; j++) if (shots[i + j]) keep.add(shots[i + j].s); for (const id in live) if (!keep.has(id)) drop(id); want.forEach(load); return want; }
  const uses = t => { t = clamp(t, 0, total - 1e-6); const i = need(t), S = shots[i], p = (t - S.t0) / S.len, L = S.link, K = i ? shots[i - 1].link : null, u = [S.s]; if (K && p < K.b && K.t !== 'hole') u.push(shots[i - 1].s); if (L && (L.see || p > L.a)) { u.push(shots[i + 1].s); if (L.t === 'over' && shots[i + 1].link?.see) u.push(shots[i + 2].s); } return u; };
  const can = t => uses(t).every(id => live[id]?.ready); // is everything seen at this moment on the graphics card?
  const pump = (n = 1) => { while (n-- && queue.length) queue.shift()(); return queue.length; };
  return { gl, size, draw, load, drop, around, pump, live, need, get, can, get w() { return W; }, get h() { return H; } };
}
