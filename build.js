// Website version:  node build.js [https://address]   writes dist/, ready for any static host.
// The Claude version is published straight from the source files and doesn't use this.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const at = f => path.join(__dirname, f), out = at('dist'), site = (process.argv[2] || process.env.SITE_URL || process.env.CF_PAGES_URL || '').replace(/\/+$/, '');
let html = fs.readFileSync(at('index.html'), 'utf8');
const swap = (from, to) => { if (html.split(from).length !== 2) throw Error('build.js expected this once in index.html: ' + from); html = html.replace(from, () => to); };

const title = 'Max Q: an engineering playground', about = 'Fly a rocket to orbit, catch a booster with tower arms, tune a robot arm, and learn how machines, aircraft, and rockets really work.';
const meta = html.match(/<meta name="claude:search"[^>]*>/)[0];
swap('<title>Max Q</title>', `<title>${title}</title>`);
swap(meta, [`<meta name="description" content="${about}">`, '<link rel="icon" href="icon.svg" type="image/svg+xml">', '<link rel="apple-touch-icon" href="touch-icon.png">',
  '<meta property="og:type" content="website">', `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${about}">`,
  ...site ? [`<link rel="canonical" href="${site}/">`, `<meta property="og:url" content="${site}/">`, `<meta property="og:image" content="${site}/preview.jpg">`, '<meta property="og:image:alt" content="The Max Q rocket climbing over the coast">', '<meta name="twitter:card" content="summary_large_image">'] : []].join('\n'));
swap(' If you’re signed in to Claude, practice results may also be saved to your account, so they can follow you to another device.', ' They stay on this device, and clearing your browser data erases them.');

// A version tag on each script, so a returning visitor never mixes old and new files
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
const scripts = [];
html = html.replace(/<script src="([\w-]+\.js)"/g, (_, f) => { const b = fs.readFileSync(at(f)); scripts.push(f); fs.writeFileSync(path.join(out, f), b); return `<script src="${f}?v=${crypto.createHash('sha256').update(b).digest('hex').slice(0, 8)}"`; });
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of fs.readdirSync(at('site'))) fs.copyFileSync(at('site/' + f), path.join(out, f));
const lost = path.join(out, '404.html'); fs.writeFileSync(lost, fs.readFileSync(lost, 'utf8').replace(/href="\//g, `href="${site}/`)); // Works in a subfolder too
console.log(`dist/ is ready: ${fs.readdirSync(out).length} files, ${scripts.length} scripts${site ? ', for ' + site : ' (no address given, so link previews have no picture)'}`);
