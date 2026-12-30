/* Makes one page per essay, plus sitemap.xml, from the ESSAYS list in index.html.
   node build.cjs                               pages only
   PLAYWRIGHT=/path/to/playwright node build.cjs   pages and the sharing images in og/   */
const fs = require('fs'), path = require('path');
const SITE = 'https://leaves32.github.io/leaves/', at = (...p) => path.join(__dirname, ...p);
const home = fs.readFileSync(at('index.html'), 'utf8');
const ESSAYS = new Function('return ' + home.match(/const ESSAYS=(\[[\s\S]*?\n?\]);\nconst NAMES/)[1])();
const icon = home.match(/<link rel="icon"[^>]*>/)[0], fonts = home.match(/<link rel="preconnect"[\s\S]*?rel="stylesheet">/)[0];
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = e => e.t.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const both = (en, zh) => `<span lang="en">${esc(en)}</span><span lang="zh">${esc(zh)}</span>`;
const paras = (l, s) => `<div lang="${l}">${s.split(/\n\s*\n/).map(p => p === '---' ? '<hr>' : `<p>${esc(p).replace(/\*\*(.+?)\*\*\s*/, '<strong>$1</strong>')}</p>`).join('\n')}</div>`;

const page = e => {
  const s = slug(e), url = `${SITE}essays/${s}/`, name = e.t.en === e.t.zh ? e.t.en : `${e.t.en} ${e.t.zh}`;
  const { en, zh } = e.body, first = en.split(/\n\s*\n/).slice(0, 2).join(' '), desc = first.length > 180 ? first.slice(0, 177).replace(/\s+\S*$/, '') + '…' : first;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)} · Leaves</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Leaves"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}og/${s}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="A brushed question mark with a red dot">
<meta name="twitter:card" content="summary_large_image">
${icon}
${fonts}
<style>
:root{color-scheme:light;--bg:#dddedb;--ink:#141514;--mute:#4c4f4c;--line:#b4b6b2;--hot:#a82117;--serif:"EB Garamond","Noto Serif SC","Songti SC",Georgia,serif}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Hanken Grotesk","PingFang SC","Microsoft YaHei",system-ui,sans-serif}
html[lang=en] body [lang=zh],html[lang=zh] body [lang=en]{display:none}
h1,p{margin:0}a{color:inherit}button{font:inherit;color:inherit;background:none;border:1px solid var(--ink);cursor:pointer}
:focus-visible{outline:2px solid var(--hot);outline-offset:4px}
.in{width:min(1040px,100% - max(10vw,32px));margin-inline:auto}
nav{display:flex;align-items:center;gap:6px 28px;padding-block:14px}
nav a{text-decoration:none;font-weight:500;padding:10px 0}nav a:hover{text-decoration:underline;text-underline-offset:5px}
nav .home{font:400 30px/1 var(--serif);margin-right:auto}nav button{min-height:44px;padding:0 14px;font-weight:600}
main{display:grid;grid-template-columns:clamp(180px,24vw,270px) minmax(0,1fr);gap:clamp(36px,6vw,80px);padding-block:clamp(28px,6vw,88px) clamp(64px,9vw,120px)}
.cover{display:block;width:100%;height:auto;position:sticky;top:32px;align-self:start;max-width:230px}.cover img{display:block;width:100%;height:auto}
h1{font:500 clamp(42px,6vw,76px)/1.04 var(--serif);text-wrap:balance}
.by{color:var(--mute);margin-top:14px}
.text{font:400 21px/1.72 var(--serif);max-width:33em;margin-top:clamp(28px,4vw,48px)}.text p+p{margin-top:1.15em}
.end{display:flex;flex-wrap:wrap;gap:12px;margin-top:clamp(36px,5vw,56px)}
.end>*{border:1px solid var(--ink);font-weight:600;text-decoration:none;padding:10px 20px;min-height:48px}.end>:hover{background:var(--ink);color:var(--bg)}
@media(max-width:760px){main{grid-template-columns:minmax(0,1fr);padding-top:20px}.cover{position:static;width:148px}main{gap:26px}.text{font-size:20px}nav{gap:6px 18px}}
.text strong{display:block;font-weight:500;font-size:1.22em;line-height:1.35;margin:1.7em 0 .35em}.text hr{width:56px;height:1px;border:0;background:var(--ink);margin:2.2em 0}.from{font-size:15px;color:var(--mute);max-width:46em;margin-top:32px;padding-top:16px;border-top:1px solid var(--line)}@media(max-width:760px){.cover{width:112px}}
</style>
</head>
<body>
<nav class="in"><a class="home" href="../../">Leaves</a><a href="../../#essays">${both('Essays', '随笔')}</a><button id="lang" type="button"><span lang="en">中文</span><span lang="zh">English</span></button></nav>
<main class="in">
<picture class="cover"><source media="(prefers-reduced-motion:reduce)" srcset="still.svg"><img src="sign.svg" width="240" height="350" alt=""></picture>
<article>
<h1>${both(e.t.en, e.t.zh)}</h1>
<p class="by">${both(e.d.en, e.d.zh)}</p>
<div class="text">
${paras('en', en)}
${paras('zh', zh)}
</div>
<p class="from">${both(e.from.en, e.from.zh)} ${e.links.map(([n, u]) => `<a href="${u}">${esc(n)}</a>`).join(', ')}</p>
<div class="end"><a href="../../#essays">${both('All essays', '全部随笔')}</a><button id="copy" type="button" aria-live="polite">${both('Copy link', '复制链接')}</button><a href="mailto:Leaves3206@gmail.com?subject=${encodeURIComponent(e.t.en)}">${both('Write to me about it', '写信跟我聊聊')}</a></div>
</article>
</main>
<script>
const root=document.documentElement,q=new URLSearchParams(location.search).get('lang');let saved;try{saved=localStorage.getItem('home-lang')}catch{}
root.lang=[q,saved].find(l=>l==='en'||l==='zh')||(navigator.language.startsWith('zh')?'zh':'en');
document.getElementById('lang').onclick=()=>{root.lang=root.lang==='en'?'zh':'en';try{localStorage.setItem('home-lang',root.lang)}catch{}};
const copy=document.getElementById('copy'),label=copy.innerHTML,url=document.querySelector('link[rel=canonical]').href;
copy.onclick=async()=>{try{await navigator.clipboard.writeText(url);copy.innerHTML='<span lang="en">Copied</span><span lang="zh">已复制</span>';setTimeout(()=>copy.innerHTML=label,1800)}catch{prompt('',url)}};
</script>
</body>
</html>
`;
};

for (const e of ESSAYS) { if (!fs.existsSync(at('essays', slug(e), 'sign.svg'))) console.log('missing sign:', slug(e)); fs.writeFileSync(at('essays', slug(e), 'index.html'), page(e)); console.log('essays/' + slug(e)); }
fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[SITE, ...ESSAYS.map(e => `${SITE}essays/${slug(e)}/`)].map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

/* Sharing images, 1200 x 630, photographed from the site itself */
if (process.env.PLAYWRIGHT) (async () => {
  const { chromium } = require(process.env.PLAYWRIGHT), br = await chromium.launch(); fs.mkdirSync(at('og'), { recursive: true });
  const shot = async (hash, css, file, wait) => {
    const g = await br.newPage({ viewport: { width: 1200, height: 630 }, locale: 'en-CA', reducedMotion: 'reduce' });
    await g.goto('file://' + at('index.html') + '?lang=en' + hash); await g.addStyleTag({ content: css }); await g.evaluate(() => document.fonts.ready);
    await g.waitForTimeout(wait); await g.screenshot({ path: at('og', file), type: 'jpeg', quality: 88 }); await g.close(); console.log('og/' + file);
  };
  await Promise.all([
    shot('', 'nav,#pause,#skip,#play{display:none!important}', 'home.jpg', 1500),
    ...ESSAYS.map((e, i) => shot('#essays', 'nav,.view>.in,.text,.from,.own,footer{display:none!important}#essays{padding:0!important}.note{height:630px;padding:0!important;display:grid;align-items:center}.essay{border:0!important;margin:0!important;padding:0!important;grid-template-columns:300px 1fr!important;align-items:center;gap:90px!important}.essay h2{font-size:92px!important}.essay .by{font-size:24px}.essay:not(:nth-child(' + (i + 1) + ')){display:none!important}', slug(e) + '.jpg', 900))
  ]);
  await br.close();
})();
