/* Makes sitemap.xml and, with Playwright, the sharing image og/home.jpg.
   node build.cjs                               sitemap only
   PLAYWRIGHT=/path/to/playwright node build.cjs   sitemap and sharing image   */
const fs = require('fs'), path = require('path');
const SITE = 'https://leaves32.github.io/leaves/', at = (...p) => path.join(__dirname, ...p);

fs.writeFileSync(at('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${SITE}</loc></url>\n</urlset>\n`);

/* Sharing image, 1200 x 630, photographed from the site itself */
if (process.env.PLAYWRIGHT) (async () => {
  const { chromium } = require(process.env.PLAYWRIGHT), br = await chromium.launch(); fs.mkdirSync(at('og'), { recursive: true });
  const shot = async (hash, css, file, wait) => {
    const g = await br.newPage({ viewport: { width: 1200, height: 630 }, locale: 'en-CA', reducedMotion: 'reduce' });
    await g.goto('file://' + at('index.html') + '?lang=en' + hash); await g.addStyleTag({ content: css }); await g.evaluate(() => document.fonts.ready);
    await g.waitForTimeout(wait); await g.screenshot({ path: at('og', file), type: 'jpeg', quality: 88 }); await g.close(); console.log('og/' + file);
  };
  await Promise.all([
    shot('', '.top{display:none!important}.hero{height:630px;display:grid;align-items:center;padding:0!important}.tell{min-height:84px!important}', 'home.jpg', 1500)
  ]);
  await br.close();
})();
