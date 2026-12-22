/* The figures move a little, as if there were wind. The drawings themselves are not redrawn:
   small areas of each picture lean and settle. Each area is
   [centre x, centre y, half width, half height, sway x, sway y, speed, phase], as fractions of the picture. */
(() => {
const still = matchMedia('(prefers-reduced-motion:reduce)');
const FIGURES = [
  {at: 'dismas/hero.webp', air: 'smoke', from: [.955, .012], parts: [
    [.585, .295, .085, .075, .030, .004, 1.7, 0],     // end of the neckerchief
    [.60, .665, .13, .08, .024, .002, 1.3, 1.2],     // coat, right hem
    [.33, .655, .10, .07, .012, .001, 1.2, 2.6],      // coat, left hem
    [.43, .125, .10, .09, .010, .003, 1.9, .8],       // fur collar
    [.74, .175, .07, .09, .010, .003, 1.9, 1.9],
    [.54, .32, .36, .24, 0, .0045, 1.35, 0]]},        // breath
  {at: ['musashi/musashi.webp', 'musashi/card.webp'], air: 'leaves', parts: [
    [.625, .075, .085, .09, .026, .009, 1.8, 0],      // tied hair
    [.64, .28, .05, .11, .011, .002, 1.5, .9],       // white cloth on his back
    [.405, .505, .05, .06, .015, .004, 1.6, 1.7],   // belt ends
    [.50, .82, .15, .17, .013, 0, 1.0, 2.2],           // hakama
    [.53, .27, .19, .17, 0, .0042, 1.2, 0],           // breath
    [.13, .70, .15, .22, .022, .004, 1.4, .4],        // reeds
    [.29, .76, .10, .17, .017, .004, 1.55, 1.5],
    [.92, .76, .08, .15, .017, .004, 1.45, 2.8]]},
  {at: ['hornet/hornet.webp', 'hornet/card.webp'], air: 'silk', parts: [
    [.77, .19, .20, .16, .013, .016, 1.1, 0],         // silk, upper loop
    [.07, .32, .09, .13, .012, .008, 1.2, 1.4],       // silk, by the mask
    [.78, .50, .10, .13, .013, .008, 1.15, 2.4],      // silk, behind the needle
    [.12, .83, .11, .14, .012, .010, 1.05, .7],       // silk, lower loop
    [.33, .88, .17, .07, .006, .010, 1.05, 1.6],
    [.47, .43, .10, .13, .012, .009, 1.7, .4],        // cloak, back edge
    [.36, .74, .12, .09, .013, .004, 1.5, 1.8],       // cloak, hem
    [.34, .54, .28, .30, 0, .0042, 1.3, 0]]}];        // breath
const N = 8;
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D pic;uniform float t;uniform vec4 a[${N}];uniform vec4 b[${N}];
void main(){vec2 d=vec2(0.);float gust=.62+.24*sin(t*.31)+.14*sin(t*.83+1.7);
for(int i=0;i<${N};i++){vec2 q=(v-a[i].xy)/a[i].zw;float w=max(0.,1.-dot(q,q));w*=w;
float s=sin(t*b[i].z+b[i].w-q.y*.9)+.35*sin(t*b[i].z*1.9+b[i].w*2.-q.x*1.3);
d+=w*b[i].xy*(b[i].x==0.?sin(t*b[i].z):s*gust);}
gl_FragColor=texture2D(pic,v-d);}`;

function sway(img, fig) {
  const c = document.createElement('canvas'), gl = c.getContext('webgl', {premultipliedAlpha: true, antialias: false});
  if (!gl) return null;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }, pr = gl.createProgram();
  sh(gl.VERTEX_SHADER, VERT); sh(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const parts = [...fig.parts]; while (parts.length < N) parts.push([0, 0, 1, 1, 0, 0, 0, 0]);
  gl.uniform4fv(gl.getUniformLocation(pr, 'a'), parts.flatMap(x => x.slice(0, 4)));
  gl.uniform4fv(gl.getUniformLocation(pr, 'b'), parts.flatMap(x => x.slice(4)));
  const time = gl.getUniformLocation(pr, 't');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  c.className = 'sway'; c.setAttribute('aria-hidden', 'true');
  let lost = false; c.addEventListener('webglcontextlost', () => { lost = true; img.style.opacity = ''; c.remove(); });
  const fit = () => {
    const w = img.offsetWidth, h = img.offsetHeight; if (!w || !h || lost) return;
    c.style.left = img.offsetLeft + 'px'; c.style.top = img.offsetTop + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px';
    const k = Math.min(devicePixelRatio || 1, 2, img.naturalWidth / w), W = Math.round(w * k), H = Math.round(h * k);
    if (c.width === W && c.height === H && fit.done) return;
    c.width = W; c.height = H; gl.viewport(0, 0, W, H);
    const s = document.createElement('canvas'); s.width = W; s.height = H;   // shrink once, well, so fine lines stay clean
    const x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); fit.done = true;
  };
  fit(); img.after(c); new ResizeObserver(fit).observe(img);
  const a = img.getAnimations().find(a => a.animationName === 'arrive');   // carry on the fade the picture has begun
  if (a) c.style.animationDelay = 100 - (a.currentTime || 0) + 'ms'; else c.style.animation = 'none';
  return t => { if (lost || !fit.done) return; gl.uniform1f(time, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!c.dataset.on) { c.dataset.on = 1; img.style.opacity = 0; } };
}

// ink in the air, between the ring and the figure: smoke from the pistol, or a few falling leaves
const LEAF = new Path2D('M-30 30Q-26 -14 30 -30 20 22 -30 30Z');
function air(box, img, fig) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'air'; c.setAttribute('aria-hidden', 'true'); img.before(c);
  let W = 0, H = 0; const fit = () => { const k = Math.min(devicePixelRatio || 1, 2); W = c.offsetWidth; H = c.offsetHeight; c.width = W * k; c.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); }; fit(); new ResizeObserver(fit).observe(box);
  if (fig.air === 'leaves') {
    const L = [0, 1, 2, 3, 4].map(i => ({lag: i * 3.4, len: 11 + i * 1.6, x: [1.0, .78, 1.08, .55, .9][i], s: [.52, .36, .44, .30, .40][i], r: i * 1.9}));
    return t => { x.clearRect(0, 0, W, H); for (const l of L) { const q = ((t + 4 + l.lag * 2.1) % (l.len + 3)) / l.len; if (q > 1) continue;
      const X = W * (l.x - q * .72) + Math.sin(q * 9 + l.r) * W * .05, Y = H * (-.04 + q * .98);
      x.save(); x.translate(X, Y); x.rotate(Math.sin(q * 11 + l.r) * 1.1 + l.r); x.scale(l.s * W / 480, l.s * W / 480 * (.45 + .55 * Math.abs(Math.cos(q * 8 + l.r)))); x.globalAlpha = .82 * Math.min(1, q * 8, (1 - q) * 5); x.fillStyle = '#141514'; x.fill(LEAF); x.restore(); } };
  }
  if (fig.air === 'silk') {   // loose threads, drifting through
    const S = [0, 1, 2, 3].map(i => ({len: 15 + i * 2.6, lag: i * 5.3, y: [.24, .62, .42, .80][i], l: [.34, .26, .22, .30][i], r: i * 2.1}));
    return t => { x.clearRect(0, 0, W, H); x.lineCap = 'round'; for (const s of S) { const q = ((t + 5 + s.lag) % (s.len + 2)) / s.len; if (q > 1) continue;
      const X = W * (1.05 - q * 1.35), Y = H * (s.y - q * .10), n = 26;
      x.strokeStyle = '#fff'; x.globalAlpha = .9 * Math.min(1, q * 6, (1 - q) * 6); x.lineWidth = Math.max(1, W * .0022); x.beginPath();
      for (let i = 0; i <= n; i++) { const u = i / n, a = X + u * s.l * W, b = Y + Math.sin(u * 5 - t * .9 + s.r) * H * .032 * (1 - u * .5) + Math.sin(u * 2.2 - t * .35) * H * .02; i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); } x.globalAlpha = 1; };
  }
  return t => { x.clearRect(0, 0, W, H); const w = img.offsetWidth, X0 = img.offsetLeft + w * fig.from[0], Y0 = H - box.clientHeight + img.offsetTop + img.offsetHeight * fig.from[1], n = 30, life = 6;
    for (let i = 0; i < n; i++) { const q = (t / life + i / n) % 1, turn = Math.floor(t / life + i / n) * 1.3 + i * .12, r = w * (.013 + .062 * q);
      const X = X0 + Math.sin(q * 5.2 + turn * .35 - t * .25) * w * .085 * q - w * .05 * q, Y = Y0 - w * .27 * q, a = .27 * Math.min(1, q * 9) * Math.pow(1 - q, 1.4);
      const g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(20,21,20,${a})`); g.addColorStop(1, 'rgba(20,21,20,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); } };
}

function start(img, fig) {
  const box = img.closest('.him'), host = box || img.parentElement;
  if (!box) host.style.position = 'relative';
  const draw = [sway(img, fig), box && air(box, img, fig)].filter(Boolean);
  let on = false, last = 0;
  const tick = now => { if (!on || still.matches) return; if (now - last > 30) { last = now; for (const d of draw) d(now / 1000); } requestAnimationFrame(tick); };
  const go = v => { const was = on; on = v; if (on && !was) requestAnimationFrame(tick); };
  let seen = false; new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; go(seen && !document.hidden); }, {rootMargin: '80px'}).observe(host);
  document.addEventListener('visibilitychange', () => go(seen && !document.hidden));
  still.addEventListener('change', () => { if (still.matches) { go(false); img.style.opacity = ''; host.querySelectorAll('.sway,.air').forEach(c => c.style.display = 'none'); } });
  // the ring and the figure drift apart a little as the pointer moves
  if (box && matchMedia('(hover:hover)').matches) { let x = 0, y = 0, X = 0, Y = 0, run = 0; const ease = () => { X += (x - X) * .07; Y += (y - Y) * .07; box.style.setProperty('--px', X.toFixed(3)); box.style.setProperty('--py', Y.toFixed(3)); run = Math.abs(x - X) + Math.abs(y - Y) > .004 ? requestAnimationFrame(ease) : 0; };
    addEventListener('pointermove', e => { if (!on || still.matches) return; x = e.clientX / innerWidth * 2 - 1; y = e.clientY / innerHeight * 2 - 1; run ||= requestAnimationFrame(ease); }, {passive: true}); }
}
if (!still.matches) for (const fig of FIGURES) for (const at of [fig.at].flat()) for (const img of document.querySelectorAll(`img[src$="${at}"]`)) img.complete && img.naturalWidth ? start(img, fig) : img.addEventListener('load', () => start(img, fig), {once: true});
})();
