/* Makes one page per written review, plus sitemap.xml, from the BOOKS list in index.html.
   node build.cjs                               pages only
   PLAYWRIGHT=/path/to/playwright node build.cjs   pages and the sharing images in og/   */
const fs = require('fs'), path = require('path');
const SITE = 'https://leaves32.github.io/leaves/', at = (...p) => path.join(__dirname, ...p);
const home = fs.readFileSync(at('index.html'), 'utf8');
const BOOKS = new Function('return ' + home.match(/const BOOKS=(\[[\s\S]*?\n?\]);\nconst COVER/)[1])();
const icon = home.match(/<link rel="icon"[^>]*>/)[0], fonts = home.match(/<link rel="preconnect"[\s\S]*?rel="stylesheet">/)[0];
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = b => b.t.en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const both = (en, zh) => `<span lang="en">${esc(en)}</span><span lang="zh">${esc(zh)}</span>`;
const paras = (l, s) => `<div lang="${l}">${s.split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join('\n')}</div>`;

const page = b => {
  const s = slug(b), url = `${SITE}books/${s}/`, name = b.t.en === b.t.zh ? b.t.en : `${b.t.en} ${b.t.zh}`;
  const en = b.review.en || b.review.zh, zh = b.review.zh || b.review.en, first = en.split(/\n\s*\n/).slice(0, 2).join(' '), desc = first.length > 180 ? first.slice(0, 177).replace(/\s+\S*$/, '') + '…' : first;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)} · Leaves</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Leaves"><meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(name)}: my review">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}og/${s}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(b.t.en)} pulled out from a shelf of books">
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
.cover{display:block;width:100%;height:auto;position:sticky;top:32px;align-self:start;border:1px solid #14151426}
h1{font:500 clamp(42px,6vw,76px)/1.04 var(--serif);text-wrap:balance}
.by{color:var(--mute);margin-top:14px}.about{color:var(--mute);max-width:40em;margin-top:4px}
.text{font:400 21px/1.72 var(--serif);max-width:33em;margin-top:clamp(28px,4vw,48px)}.text p+p{margin-top:1.15em}
.end{display:flex;flex-wrap:wrap;gap:12px;margin-top:clamp(36px,5vw,56px)}
.end>*{border:1px solid var(--ink);font-weight:600;text-decoration:none;padding:10px 20px;min-height:48px}.end>:hover{background:var(--ink);color:var(--bg)}
@media(max-width:760px){main{grid-template-columns:minmax(0,1fr);padding-top:20px}.cover{position:static;width:148px}main{gap:26px}.text{font-size:20px}nav{gap:6px 18px}}
</style>
</head>
<body>
<nav class="in"><a class="home" href="../../">Leaves</a><a href="../../#books">${both('Book reviews', '书评')}</a><button id="lang" type="button"><span lang="en">中文</span><span lang="zh">English</span></button></nav>
<main class="in">
<img class="cover" src="../../covers/${s}.jpg" alt="Cover of ${esc(b.t.en)}">
<article>
<h1>${both(b.t.en, b.t.zh)}</h1>
<p class="by">${both(b.a.en, b.a.zh)}</p>
<p class="about">${both(b.about.en, b.about.zh)}</p>
<div class="text">
${paras('en', en)}
${paras('zh', zh)}
</div>
<div class="end"><a href="../../#books">${both('Back to the shelf', '回到书架')}</a><button id="copy" type="button" aria-live="polite">${both('Copy link', '复制链接')}</button><a href="mailto:Leaves3206@gmail.com?subject=${encodeURIComponent(b.t.en)}">${both('Write to me about it', '写信跟我聊聊')}</a></div>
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

/* every book needs covers/<name>.jpg, about 400 px wide */
for (const b of BOOKS) if (!fs.existsSync(at('covers', slug(b) + '.jpg'))) console.log('missing cover:', slug(b));
const done = BOOKS.filter(b => b.review.en || b.review.zh);
for (const b of done) { fs.mkdirSync(at('books', slug(b)), { recursive: true }); fs.writeFileSync(at('books', slug(b), 'index.html'), page(b)); console.log('books/' + slug(b)); }
const rooms = fs.existsSync(at('gallery')) ? fs.readdirSync(at('gallery')).filter(r => fs.existsSync(at('gallery', r, 'index.html'))) : [];
fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[SITE, ...done.map(b => `${SITE}books/${slug(b)}/`), ...rooms.map(r => `${SITE}gallery/${r}/`)].map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

/* Sharing images, 1200 x 630, photographed from the site itself */
if (process.env.PLAYWRIGHT) (async () => {
  const { chromium } = require(process.env.PLAYWRIGHT), br = await chromium.launch(); fs.mkdirSync(at('og'), { recursive: true });
  const shot = async (hash, css, file, wait, act, reducedMotion) => {
    const g = await br.newPage({ viewport: { width: 1200, height: 630 }, locale: 'en-CA', reducedMotion });
    await g.goto('file://' + at('index.html') + '?lang=en' + hash); await g.addStyleTag({ content: css }); await g.evaluate(() => document.fonts.ready);
    if (act) await act(g); await g.waitForTimeout(wait); await g.screenshot({ path: at('og', file), type: 'jpeg', quality: 88 }); await g.close(); console.log('og/' + file);
  };
  await Promise.all([
    shot('', 'nav,#pause,#skip,#play{display:none!important}', 'home.jpg', 1500, null, 'reduce'),
    ...done.map(b => shot('#books', 'nav,.cov,.view>.in,.view h1,.view .lead,.note,footer{display:none!important}#books{padding:0!important}.rack{height:630px;display:grid;align-items:center}.rack .in{padding:0!important;gap:56px!important}.pulled{display:block!important}.rack h2{font-size:58px!important}#ba{font-size:20px}#bb{font:400 24px/1.4 var(--serif);color:#f1f1ee}', slug(b) + '.jpg', 900,
      g => g.evaluate(([i, zh]) => { document.querySelectorAll('.spine')[i].click(); document.querySelector('#ba').textContent = zh; document.querySelector('#bb').textContent = 'A review by Leaves'; }, [BOOKS.indexOf(b), b.t.zh === b.t.en ? '' : b.t.zh])))
  ]);
  await br.close();
})();
