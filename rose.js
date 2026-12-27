/* The black rose on the homepage, made of leaves. Scrolling follows it from the flower (Musashi) down the stem (Stoicism)
   to the root (first principles). Nothing is loaded: the leaf shapes are drawn on a canvas, every petal is a curved
   surface with leaves laid along it, and one shader moves the leaves. The words and their timing are in index.html. */
(() => {
const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const stage = $('.trip'), pin = $('.pin'), still = matchMedia('(prefers-reduced-motion:reduce)');

const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
const gl = cv.getContext('webgl2', {alpha: false, antialias: true, powerPreference: 'high-performance'});
if (!gl) return;

/* ---------- small maths ---------- */
let seed = 1645; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, TAU = Math.PI * 2;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (p, a, b) => clamp((p - a) / (b - a)), ease = v => v * v * (3 - 2 * v), mix = (a, b, k) => a + (b - a) * k;
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), q = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + q[0] * s + k[0] * d, v[1] * c + q[1] * s + k[1] * d, v[2] * c + q[2] * s + k[2] * d]; };

/* ---------- leaf shapes: eight across; red channel = blade, dark = vein ---------- */
const sheet = document.createElement('canvas'); sheet.width = 2048; sheet.height = 512; {
  const x = sheet.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  const blade = (i, w, f, veins, slope = .32) => { const cx = i * 256 + 128, Y = t => 500 - t * 488; x.save(); x.beginPath(); x.rect(i * 256 + 2, 0, 252, 512); x.clip(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx, Y(0));
    for (let s = -1; s < 2; s += 2) for (let k = 0; k <= 120; k++) { const t = s < 0 ? k / 120 : 1 - k / 120; x.lineTo(cx + s * w * f(t), Y(t)); }
    x.fill(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = '#000'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx, Y(0)); x.lineTo(cx, Y(.95)); x.stroke(); x.lineWidth = 3;
    for (let v = 1; v <= veins; v++) { const t = .06 + v / (veins + 1) * .78; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx, Y(t)); x.quadraticCurveTo(cx + s * w * .5, Y(t + slope * .35), cx + s * w * .92, Y(t + slope * .8)); x.stroke(); } } x.restore(); };
  const S = Math.sin, PI = Math.PI;
  blade(0, 66, t => Math.pow(S(PI * Math.pow(t, .8)), 1.1), 6);                                             // lance
  blade(1, 112, t => Math.pow(S(PI * Math.pow(t, .72)), .85) * (1 - .25 * t), 6);                           // beech
  blade(2, 36, t => Math.pow(S(PI * Math.pow(t, .9)), .9), 0);                                              // willow
  blade(3, 116, t => t < .02 ? 0 : Math.pow(S(PI * Math.pow(t, .55)), .8) * (1 - .15 * t), 5);              // linden
  blade(4, 104, t => { const b = Math.pow(S(PI * Math.pow(t, .74)), .9), z = (t * 15) % 1; return b * (1 + .13 * (z < .75 ? z / .75 : (1 - z) * 4) - .06); }, 7);  // rose leaf, toothed
  blade(5, 112, t => Math.pow(S(PI * Math.pow(t, .8)), .7) * (.62 + .38 * Math.abs(S(t * PI * 4.2 + .4))), 4, .24);  // oak
  { const cx = 6 * 256 + 128; x.save(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(cx - 4, 505); x.quadraticCurveTo(cx - 6, 330, cx - 118, 170); x.quadraticCurveTo(cx - 80, 60, cx - 10, 52); x.quadraticCurveTo(cx - 6, 120, cx, 170); x.quadraticCurveTo(cx + 6, 120, cx + 12, 52); x.quadraticCurveTo(cx + 84, 62, cx + 118, 172); x.quadraticCurveTo(cx + 8, 330, cx + 5, 505); x.fill(); x.globalCompositeOperation = 'source-atop'; x.strokeStyle = '#000'; x.lineWidth = 3; for (let i = -5; i < 6; i++) { x.beginPath(); x.moveTo(cx, 400); x.quadraticCurveTo(cx + i * 6, 260, cx + i * 21, 70 + Math.abs(i) * 14); x.stroke(); } x.restore(); }  // ginkgo
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(7 * 256 + 60, 505); x.quadraticCurveTo(7 * 256 + 112, 260, 7 * 256 + 128, 10); x.quadraticCurveTo(7 * 256 + 146, 270, 7 * 256 + 200, 505); x.fill();  // thorn
}

/* ---------- where each leaf lives ---------- */
/* groups: 0 petals, 3 the red leaf, 4 stem, 5 leaves on the stem, 6 loose in the wind, 7 roots */
const I = []; // P3 size | T3 shape | N3 tone | u group s1 s2 | alt4
const put = (P, size, T, shape, N, tone, u, g, alt = [0, 0, 0, 0]) => I.push(...P, size, ...T, shape, ...N, tone, u, g, R(), R(), ...alt);
const VARIED = [0, 0, 1, 1, 4, 4, 2, 3, 5, 6], pick = () => VARIED[R() * VARIED.length | 0];

// the rose, petal by petal: tight at the heart, cupped in the middle, rolled back at the outside. a runs across a petal, b from its base to its lip
const PETALS = 30, lean = v => spin(v, [1, 0, 0], .50);
const FORM = Array.from({length: PETALS}, (_, i) => { const f = i / (PETALS - 1); return {f, yaw: i * 2.44 + (R() - .5) * .25, half: mix(1.75, .80, Math.pow(f, .55)), rad: .085 + .74 * Math.pow(f, .95), top: 1.08 - .50 * Math.pow(f, 1.5) + (R() - .5) * .05, roll: .02 + .46 * Math.pow(f, 2), skew: mix(.34, .10, f), wave: R() * 6}; });
const surface = (i, a, b) => { const {f, yaw, half, rad, top, roll, skew, wave} = FORM[i], cut = 1 - .20 * Math.pow(Math.abs(a), 2.6) + .035 * Math.pow(1 - Math.abs(a), 5) * f, q = b * cut, out = Math.max(0, q - .70) / .30;
  let r = rad * (.10 + .90 * Math.pow(Math.sin(Math.min(1, q * 1.18) * Math.PI / 2), .8)) * (1 + skew * a), y = top * Math.pow(q, 1.18);
  r += roll * .62 * out * out - (1 - f) * .055 * out + .020 * f * Math.sin(a * 6 + wave) * q; y -= roll * .42 * Math.pow(out, 2.4) - .025 * f * Math.sin(a * 5 + wave * 2) * q;
  const w = yaw + a * half * (.42 + .58 * Math.sin(Math.min(1, q * 1.35) * Math.PI / 2)); return [r * Math.sin(w), y - .14, r * Math.cos(w)]; };
const petal = (g, i0, i1, count, alt) => { const e = 1e-3, A = []; let sum = 0;
  for (let i = i0; i < i1; i++) { let s = 0, m = 0; for (let k = 0; k < 160; k++) { const a = R() * 2 - 1, b = .05 + .91 * R(), P = surface(i, a, b), d = len(cross(sub(surface(i, a + e, b), P), sub(surface(i, a, b + e), P))) / (e * e); s += d; m = Math.max(m, d); } A.push([i, s / 160, m]); sum += s / 160; }
  let n = 0; A.forEach(([i, s, m], z) => { const to = z === A.length - 1 ? count : Math.round(n + count * s / sum); let guard = 0, h = R();
    while (n < to && guard++ < 60000) { h++; const lip = R() < .26, a = lip ? (R() * 2 - 1) * .99 : ((h * .7548777) % 1 * 2 - 1) * .96, b = lip ? .945 + .055 * R() : .06 + .86 * ((h * .5698403) % 1), P = surface(i, a, b), da = sub(surface(i, a + e, b), P), db = sub(surface(i, a, b + e), P);
      if (!lip && R() > len(cross(da, db)) / (e * e) / m) continue;
      const N = norm(cross(da, db)).map(v => lip || R() < .5 ? v : -v), Ta = norm(da), Tb = norm(db), u = (i + .5 + a * .4) / PETALS; let T = lip ? norm(add(Ta, Tb, (R() - .5) * .95)) : norm(add(Tb, Ta, (b > .74 ? a * 1.6 : a * .4) + (R() - .5) * .9)); if (lip && R() < .5) T = T.map(v => -v);
      const size = mix(.105, .235, Math.pow(u, .7)) * (lip ? .52 : b > .74 ? 1.1 : 1.55) * (.8 + R() * .4), lift = lip ? 0 : .20;
      put(lean(add(P, N, lip ? (R() - .5) * .014 : size * .10 + R() * .006)), size, lean(norm(add(T, N, lift))), lip ? [0, 2, 0, 1][R() * 4 | 0] : pick(), lean(norm(add(N, T, -lift))), lip ? .86 + R() * .14 : b * b * .30 + R() * R() * .52, u, g, alt ? alt(n) : undefined); n++; } }); };
petal(0, 0, PETALS, 9000);

// stem, with thorns and three branches of leaves
const L = 7.2, stem = v => [.26 * Math.sin(v * 4.2), -.12 - v * L, -.42 * (1 - Math.min(1, v * 5)) ** 2 + .10 * Math.sin(v * 3 + 1)], along = v => norm(sub(stem(v + .004), stem(v)));
const side = (T, a) => { const s = norm(cross(T, [.3, .1, 1])); return spin(s, T, a); };
for (let i = 0, n = 2300; i < n; i++) { const v = i / n, T = along(v), a = R() * TAU, N = side(T, a), rad = .040 + .012 * v; put(add(stem(v), N, rad * (.5 + R() * .5)), .17 + R() * .13, norm(add(T.map(q => -q), N, .10 * R())), R() < .7 ? 2 : 0, N, .22 + R() * .4, v, 4); }
for (let i = 0, n = 26; i < n; i++) { const v = (i + .8) / (n + 1), T = along(v), a = i * 2.4, N = side(T, a); for (let k = 0; k < 4; k++) put(add(stem(v), N, .03), .24, norm(add(N, T, -.35)), 7, spin(norm(cross(N, T)), N, k * .8), .25, v, 4); }
// sepals under the flower
for (let i = 0; i < 5; i++) for (let k = 0; k < 16; k++) { const a = i / 5 * TAU, q = k / 16, d = [Math.sin(a), 0, Math.cos(a)], P = add(add([0, -.16, 0], d, .05 + q * .36), [0, 1, 0], -.18 * Math.sin(q * 2.6)); put(lean(P), .22 * (1 - q * .5), lean(norm(add(d, [0, -1, 0], .3))), 2, lean(norm(add([0, -1, 0], d, .3))), .3 + R() * .3, .95, 4); }
const branch = (v0, a, big) => { const P0 = stem(v0), out = norm(add([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], .42)), at = q => add(add(P0, out, q * 1.35 * big), [0, 1, 0], -.34 * q * q * big), g = 5;
  for (let k = 0; k < 110; k++) { const q = k / 110, T = norm(sub(at(q + .01), at(q))); put(add(at(q), side(T, R() * TAU), .011), .13, T, 2, side(T, R() * TAU), .3 + R() * .3, v0, g); }
  const leaflet = (q, yaw, s) => { const T = norm(sub(at(q + .01), at(q))), up = norm([0, .30, 1]), d = norm(add(spin(T, up, yaw), [0, -1, 0], .22)); put(add(at(q), d, s * .36), s, d, 4, norm(sub(up, d.map(z => z * dot(up, d)))), .55 + R() * .25, v0 + R() * .02, g); };
  leaflet(1, 0, .78 * big); for (const q of [.5, .82]) for (const s of [-1, 1]) leaflet(q, s * 1.05, .66 * big * (.8 + q * .25)); };
branch(.27, .25, 1.0); branch(.43, 2.9, 1.1); branch(.60, .1, 1.12);

// leaves carried by the wind, and the roots with the red leaf at their end
const GROUND = -.12 - L; {
  for (let i = 0; i < 620; i++) put([R(), mix(-6.6, .9, R()), mix(-2.6, 1.7, R())], .09 + R() * .17, norm([R() - .5, R() - .5, R() - .5]), pick(), norm([R() - .5, R() - .5, R() - .5]), .2 + R() * .5, R(), 6);
  const X0 = stem(1)[0], grow = (P, d, l, rad, u, lv) => { const n = Math.ceil(l / .035); for (let i = 0; i < n; i++) { const q = i / n; d = norm(add(d, [(R() - .5) * .34 - (lv ? 0 : (P[0] - X0) * .16), (R() - .5) * .16 - (lv ? .02 : .10), (R() - .5) * .26])); P = add(P, d, l / n); const w = rad * (1 - q * .72), m = Math.ceil(1 + w * 85);
      for (let k = 0; k < m; k++) { const N = side(d, R() * TAU); put(add(P, N, w * R()), .07 + w * 1.6 + R() * .05, norm(add(d, N, (R() - .5) * .3)), R() < .8 ? 2 : 0, N, .45 + R() * .5, u + q * l * .16, 7); }
      if (lv < 3 && R() < (lv ? .055 : .15) && q > .04) { const s = R() < .5 ? -1 : 1; grow(P, norm([s * (1 + R() * .7), -.30 - R() * .5, (R() - .5) * .9]), l * (lv ? .5 : .52) * (1 - q * .42), w * .55, u + q * l * .16, lv + 1); } } return [P, d]; };
  const [E] = grow(stem(1), [0, -1, 0], 3.1, .085, 0, 0), SEED = add(E, [0, -.32, 0]);
  put(SEED, .62, norm([.06, -1, 0]), 1, [0, 0, 1], 1, 1, 3);
}

/* ---------- programs ---------- */
const NOISE = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}`;
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 q;layout(location=1) in vec4 a0;layout(location=2) in vec4 a1;layout(location=3) in vec4 a2;layout(location=4) in vec4 a3;layout(location=5) in vec4 a4;
uniform mat4 V;uniform vec4 pr;uniform vec2 off;uniform float t,gather,wind,roots,cut,side,broad,shelf;uniform vec4 plane;
out vec2 uv;out vec3 vn_;out float tone,grp,cutd;
vec3 rot(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
float sm(float v){v=clamp(v,0.,1.);return v*v*(3.-2.*v);}
void main(){
  vec3 P=a0.xyz,T=a1.xyz,N=a2.xyz;float sz=a0.w,u=a3.x,g=a3.y,s1=a3.z,s2=a3.w,tum=0.;tone=a2.w;grp=g;
  vec3 ax=normalize(vec3(s1-.5,s2-.5,fract(s1*7.7)-.5)+.001);
  bool petal=g<2.5;
  // the whole flower breathes a little
  float br=sin(t*.6+u*5.)*.010*smoothstep(.2,1.,u);if(petal)P+=N*br;
    if(g>4.5&&g<5.5){float f=sin(t*1.7+u*9.+P.x*1.4)*(.05+.15*wind);P.y+=f*.12*abs(P.x);T=rot(T,vec3(0.,0.,1.),f);N=rot(N,vec3(0.,0.,1.),f);}
    if(g>5.5&&g<6.5){float x=fract(P.x+t*(.035+.045*s1));P.x=mix(-5.2,5.2,x);P.y+=sin(x*9.+s2*20.+t*.4)*.35;P.z+=cos(x*7.+s1*20.)*.3;tum=t*(.6+s2)+x*14.;sz*=smoothstep(s1*.8,s1*.8+.2,wind);}
    if(g>6.5)sz*=sm(roots*1.25*8.-u*8.*1.0);
    if(g>2.5&&g<3.5){sz*=sm((roots-.72)*3.6);T=rot(T,vec3(0.,0.,1.),sin(t*.6)*.05);}
  if(gather<1.){float k=1.-sm(gather*1.7-u*.45-s1*.25);k*=k;P+=(vec3(s1-.5,s2-.35,fract(s1*13.)-.5)*vec3(7.,5.,5.)+vec3(sin(t+s1*20.),cos(t*.8+s2*20.),0.)*.5)*k;tum+=k*(7.*s2+3.);}
  if(tum!=0.){T=rot(T,ax,tum);N=rot(N,ax,tum);}
  if(g>5.5&&g<6.5){vec4 z=V*vec4(P,1.);vec2 c=vec2(z.x*pr.x,z.y*pr.y)/-z.z+off;sz*=broad>.5?smoothstep(-.12,.12,c.x):1.;}   // and never over them
  if(broad<.5){vec4 z=V*vec4(P,1.);sz*=smoothstep(0.,.05+.22*s1*s1,z.y*pr.y/-z.z+off.y-shelf);}                          // on tall screens the stem comes apart above the words
  vec3 W=cross(T,N);float y=q.y-.42,cu=(y*y*.55-q.x*q.x*.9)*(g>3.5&&g<5.5||petal?.35:1.);
  vec3 p=P+(W*q.x*.5+T*y+N*cu)*sz;
  vec4 v=V*vec4(p,1.);
  cutd=1.;if(cut>0.&&g<4.5){vec2 c=v.xy-plane.xy,n=plane.zw;cutd=dot(c,n)*side;v.xy+=vec2(n.y,-n.x)*side*cut;v.xy+=n*side*cut*.10;}
  vn_=mat3(V)*N;uv=vec2((a1.w+.5+q.x*.98)/8.,1.-q.y);
  gl_Position=vec4(v.x*pr.x+off.x*-v.z,v.y*pr.y+off.y*-v.z,(v.z*pr.z+pr.w),-v.z);
}`;
const FS = `#version 300 es
precision highp float;in vec2 uv;in vec3 vn_;in float tone,grp,cutd;uniform sampler2D tex;out vec4 o;
void main(){
  if(cutd<0.)discard;vec4 s=texture(tex,uv);float a=clamp((s.a-.5)/max(fwidth(s.a),.001)+.5,0.,1.);if(a<.04)discard;
  vec3 n=normalize(vn_);float blade=s.r/max(s.a,.01),l=dot(n,normalize(vec3(-.45,.72,.55)));l=abs(l)*(l<0.?.55:1.);
  vec3 c;
  if(grp>2.5&&grp<3.5)c=mix(vec3(.44,.075,.05),vec3(.659,.129,.090),blade);                    // the only red
  else if(grp>6.5){float k=.50+.42*tone;c=vec3(.867,.871,.859)*k*mix(.7,1.,blade);}             // roots, pale in the dark
  else{float lit=smoothstep(.70,.95,tone);float k=.036+.19*tone*tone+l*l*(.05+.30*tone*tone)+lit*(.01+.15*l);k+=(1.-blade)*(.06+.13*tone);c=vec3(k,k*1.015,k);}
  o=vec4(c,a);
}`;
const BG = `#version 300 es
precision highp float;uniform vec2 res;uniform float t,m,line,wash;uniform vec4 disc;out vec4 o;${NOISE}
const vec3 PAPER=vec3(.867,.871,.859),MIST=vec3(.749,.757,.741),DARK=vec3(.055,.059,.055);
void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),p=px/m;
  vec3 c=mix(MIST,PAPER,smoothstep(0.,1.,px.y/res.y)*.35);
    float d=length(px-disc.xy)-disc.z*(1.+.012*(vn(p*9.)-.5));float dry=vn(vec2(p.x*6.+floor(p.y*130.)*3.7,p.y*130.));
    c=mix(c,vec3(.965,.968,.960)-.05*smoothstep(.7,.97,dry),smoothstep(1.5,-1.5,d));
    c=mix(c,PAPER,.5*smoothstep(.0,.5,fbm(p*vec2(1.2,3.)+vec2(t*.03,line*.0004))-.35)*wash);
    float g=(px.y-line)/m+.10*(fbm(p*vec2(3.,2.)+4.)-.5)+.022*(vn(p*vec2(60.,26.))-.5);
    c=mix(c,vec3(.078,.082,.078),smoothstep(-.05,.0,g)*.55);c=mix(c,DARK,smoothstep(-.004,.006,g));
  o=vec4(c+(h1(px)-.5)*.022,1.);}`;
const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; } return {p, u: new Proxy({}, {get: (o, k) => k in o ? o[k] : o[k] = gl.getUniformLocation(p, k)})}; };
const leafP = make(VS, FS), bgP = make('#version 300 es\nlayout(location=0) in vec2 q;void main(){gl_Position=vec4(q.x*4.,q.y*4.-1.,0.,1.);}', BG); if (!leafP || !bgP) return;
const strip = []; for (let i = 0; i <= 5; i++) for (const x of [-.5, 0, .5]) strip.push(x, i / 5); const idx = []; for (let i = 0; i < 5; i++) for (const k of [0, 1]) { const a = i * 3 + k; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(I), gl.STATIC_DRAW);
for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 80, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
const COUNT = I.length / 20;
const bgV = gl.createVertexArray(); gl.bindVertexArray(bgV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, 0, .5, 0, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
{ const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);

/* ---------- the scroll ---------- */
/* a shot: where the camera looks (y), from how high (degrees), how large one unit is and where it lands, as shares of the window */
const wide = () => W / H > 1.05;
const shots = () => { const w = wide(), k = w ? Math.min(H, W * .62) / H : Math.min(H * .70, W * 1.42) / H, X = w ? .68 : .5, X0 = w ? .735 : .5, low = w && H < 560, small = !w && H < 700; return [
  [0, .12, 14, .275 * k, X0, w ? .54 : .40], [.09, .12, 14, .275 * k, X0, w ? .54 : .40], [.16, .10, 14, .30 * k, X, w ? .5 : .36], [.34, .10, 14, .30 * k, X, w ? .5 : .36],
  [.50, w ? -3.2 : -1.9, 6, .205 * k, X, w ? .5 : .34], [.68, w ? -3.9 : -2.3, 6, .205 * k, X, w ? .5 : .34], [.84, GROUND - (low ? 2.2 : 1.75), 3, (w ? .215 : small ? .125 : .175) * k, X, w ? .52 : small ? .17 : .23], [1, GROUND - (low ? 2.35 : 1.95), 3, (w ? .215 : small ? .125 : .175) * k, X, w ? .52 : small ? .17 : .23]]; };
let W = 0, H = 0, K = 1, quality = 1, S = [];
const fit = () => { W = pin.clientWidth; H = pin.clientHeight; if (!W || !H) return; K = Math.min(devicePixelRatio || 1, 2) * quality; const w = Math.round(W * K), h = Math.round(H * K); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } S = shots(); };
const shot = p => { let i = 0; while (i < S.length - 2 && p > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], k = ease(span(p, a[0], b[0])); return a.map((v, j) => mix(v, b[j], k)); };
const blade = $('.blade');
function paint(p, t, gather) {
  const [, ty, el, size, cx, cy] = shot(p), e = el * Math.PI / 180, F = 1 / Math.tan(.24), D = F / (2 * size), eye = [0, ty + D * Math.sin(e), D * Math.cos(e)];
  const f = norm(sub([0, ty, 0], eye)), r = [1, 0, 0], up = cross(r, f), V = [r[0], up[0], -f[0], 0, r[1], up[1], -f[1], 0, r[2], up[2], -f[2], 0, -dot(r, eye), -dot(up, eye), dot(f, eye), 1];
  const near = D * .15, far = D + 14, ox = cx * 2 - 1, oy = 1 - cy * 2, asp = W / H, m = Math.min(cv.width, cv.height);
  const at = P => { const v = [dot(r, P) + V[12], dot(up, P) + V[13], -dot(f, P) + V[14]]; return [(.5 + (v[0] * F / asp / -v[2] + ox) / 2) * W, (.5 - (v[1] * F / -v[2] + oy) / 2) * H, F / -v[2] * H / 2]; };
  gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.useProgram(bgP.p); gl.bindVertexArray(bgV);
  const d = at([0, .24, -.6]), g = at([0, GROUND, 0]); root.classList.toggle('under', g[1] < 32);
  gl.uniform2f(bgP.u.res, cv.width, cv.height); gl.uniform1f(bgP.u.t, t); gl.uniform1f(bgP.u.m, m); gl.uniform1f(bgP.u.line, g[1] * K); gl.uniform1f(bgP.u.wash, span(p, .34, .5)); gl.uniform4f(bgP.u.disc, d[0] * K, d[1] * K, d[2] * 1.42 * K, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(leafP.p); gl.bindVertexArray(vao); const u = leafP.u;
  gl.uniformMatrix4fv(u.V, false, V); gl.uniform4f(u.pr, F / asp, F, (far + near) / (near - far), 2 * far * near / (near - far)); gl.uniform2f(u.off, ox, oy); gl.uniform1f(u.t, t); gl.uniform1f(u.gather, gather);
  gl.uniform1f(u.broad, +wide()); gl.uniform1f(u.shelf, 1 - 2 * shelf / H); gl.uniform1f(u.wind, span(p, .36, .50) * (1 - span(p, .70, .80))); gl.uniform1f(u.roots, span(p, .72, .93));
  // one cut through the flower
  const c = span(p, .175, .20) * (1 - ease(span(p, .31, .355))), n = [Math.sin(.42), Math.cos(.42)], vy = dot(up, [0, .2, 0]) + V[13]; gl.uniform4f(u.plane, 0, vy, ...n);
  gl.uniform1f(u.cut, c * .11);
  for (const s of c ? [1, -1] : [1]) { gl.uniform1f(u.side, s); gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, COUNT); }
  { const q = at([0, .2, 0]), draw = ease(span(p, .165, .185)), gone = span(p, .30, .35), l = q[2] * 3.3; blade.style.cssText = draw && gone < 1 ? `width:${l}px;transform:translate(${q[0] - l / 2}px,${q[1] - 3}px) rotate(${.42}rad);clip-path:polygon(0 50%,${draw * 60}% 0,${draw * 100}% 45%,${draw * 60}% 100%);opacity:${1 - gone}` : 'opacity:0'; }
}
let shelf = 1e4;
const words = $$('[data-at]', pin).map(e => ({e, at: e.dataset.at.split(',').map(Number)}));
function speak(p) {
  shelf = H + 60;   for (const {e, at: [a, b, c, d]} of words) { const v = p < b ? ease(a < 0 ? 1 : span(p, a, b)) : 1 - ease(span(p, c, d)); if (v > .001 && !wide()) shelf = Math.min(shelf, H + 60 + (Math.min(...[...e.children].map(c => c.offsetTop)) - 14 - H - 60) * v); if (e._v === v) continue; e._v = v; e.style.opacity = v; e.style.visibility = v > .01 ? 'visible' : 'hidden'; e.style.translate = `0 ${(p < b ? 1 - v : v - 1) * 22}px`; }
  root.classList.toggle('pale', p > .775); root.classList.toggle('along', p > .07);
}

/* ---------- running ---------- */
let now = 0, last = 0, born = 0, clock = 0, seen = true, slow = 0, frames = 0, key = '';
const read = () => clamp(scrollY / Math.max(1, stage.offsetHeight - pin.offsetHeight)), STOPS = [0, .26, .60, .93, 1];
function tick(ms) {
  requestAnimationFrame(tick); if (!seen || document.hidden || !W) return;
  if (still.matches) { const p = STOPS[Math.min(4, read() * 4.999 | 0)], k = p + '|' + cv.width + '|' + cv.height; if (k !== key) { key = k; speak(p); paint(p, 6, 1); } return; }
  const dt = Math.min(.05, (ms - last) / 1000 || .016), to = read(); last = ms; if (!root.classList.contains('still')) clock += dt; born += dt; now = Math.abs(to - now) > .3 ? to : now + (to - now) * (1 - Math.exp(-dt * 6)); if (Math.abs(to - now) < .00004) now = to;
  speak(now); paint(now, clock, clamp(born / 3.4));
  if (++frames > 50) { slow = slow * .95 + dt * .05; if (slow > .026 && quality > .55) { quality -= .15; slow = 0; frames = 0; fit(); } }
}
pin.prepend(cv); root.classList.add('live'); fit(); new ResizeObserver(() => { fit(); key = ''; }).observe(pin);
new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }).observe(stage);
cv.addEventListener('webglcontextlost', () => { root.classList.remove('live', 'pale', 'along', 'under'); cv.remove(); seen = false; });
requestAnimationFrame(tick);
})();
