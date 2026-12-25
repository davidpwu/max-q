// The website version: right files, nothing private or Claude-only, and scripts unchanged from the source.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) process.exitCode = 1; };
execFileSync(process.execPath, [path.join(root, 'build.js'), 'https://example.test/']);
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8'), src = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), files = fs.readdirSync(dist);
const list = h => [...h.matchAll(/<script src="([\w-]+\.js)/g)].map(m => m[1]), scripts = list(src);
ok('same scripts in the same order', scripts.length > 10 && list(html).join() === scripts.join());
ok('every script copied unchanged', scripts.every(f => fs.readFileSync(path.join(dist, f)).equals(fs.readFileSync(path.join(root, f)))));
ok('every script has a version tag', (html.match(/\.js\?v=[0-9a-f]{8}"/g) || []).length === scripts.length);
ok('only expected files', files.every(f => scripts.includes(f) || ['index.html', ...fs.readdirSync(path.join(root, 'site'))].includes(f)));
ok('no mention of Claude on the page', !/claude/i.test(html));
ok('link preview uses the address once, without a double slash', html.includes('content="https://example.test/preview.jpg"') && !html.includes('example.test//'));
ok('preview picture, icon, and not-found page are there', ['preview.jpg', 'icon.svg', 'touch-icon.png', '404.html'].every(f => files.includes(f)));
ok('not-found page links to the right address', fs.readFileSync(path.join(dist, '404.html'), 'utf8').includes('href="https://example.test/"'));
execFileSync(process.execPath, [path.join(root, 'build.js')], { env: { ...process.env, SITE_URL: '', CF_PAGES_URL: '' } });
ok('works with no address given', !/og:image|canonical/.test(fs.readFileSync(path.join(dist, 'index.html'), 'utf8')));
