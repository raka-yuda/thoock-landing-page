import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import sharp from 'sharp';
for (const [path, heading] of [['dist/index.html', 'Your stock-content workflow.'], ['dist/changelog/index.html', 'What’s new.'], ['dist/refund-policy/index.html', 'Refund Policy'], ['dist/terms/index.html', 'Terms &amp; Conditions'], ['dist/privacy/index.html', 'Privacy Policy'], ['dist/guides/index.html', '<h1>Guides</h1>']]) {
  const html = await readFile(path, 'utf8');
  assert.match(html, /<h1[ >]/, `${path} must paint meaningful content before React loads`);
  assert.ok(html.includes(heading), `${path} is missing its page heading`);
  assert.ok(html.includes('data-prerendered="true"'), `${path} must hydrate its existing markup`);
  assert.ok(html.includes('/#download'), `${path} is missing download access`);
  console.log(`Static HTML verified: ${path}`);
}

const origin = 'https://thoock.ryuda.me';
const htmlFiles = (await readdir('dist', { recursive: true }))
  .filter(file => file === 'index.html' || file.endsWith('/index.html'));
const verifiedImages = new Set();

for (const file of htmlFiles) {
  const html = await readFile(`dist/${file}`, 'utf8');
  const head = html.split('</head>')[0];
  const canonical = origin + '/' + file.slice(0, -'index.html'.length);
  const tags = Object.fromEntries(Array.from(
    head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g),
    ([, name, content]) => [name, content],
  ));
  assert.ok(head.includes(`<link rel="canonical" href="${canonical}" />`), `${file} is missing its canonical URL`);
  assert.equal(tags['og:url'], canonical, file);
  assert.equal(tags['og:site_name'], 'Thoock', file);
  assert.equal(tags['og:type'], /^guides\/[^/]+\/[^/]+\/index\.html$/.test(file) ? 'article' : 'website', file);
  assert.equal(tags['twitter:card'], 'summary_large_image', file);
  assert.ok(tags.description && tags['og:image:alt'], file);
  assert.equal(tags['og:description'], tags.description, file);
  assert.ok(head.includes(`<title>${tags['og:title']}</title>`), file);
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    assert.equal(tags[`twitter:${key}`], tags[`og:${key}`], file);
  }
  const image = new URL(tags['og:image']);
  assert.equal(image.origin, origin, file);
  assert.match(image.pathname, /^\/social\/[\w-]+\.jpg$/, file);
  assert.equal(tags['og:image:type'], 'image/jpeg', file);
  assert.equal(tags['og:image:width'], '1200', file);
  assert.equal(tags['og:image:height'], '630', file);
  if (file === 'guides/getting-started/overview/index.html') {
    assert.equal(tags['og:title'], 'How to use Thoock | Thoock Guides');
    assert.match(tags['og:description'], /^Follow the whole stock workflow/);
  }
  if (!verifiedImages.has(image.pathname)) {
    const { format, width, height } = await sharp(`dist${image.pathname}`).metadata();
    assert.deepEqual({ format, width, height }, { format: 'jpeg', width: 1200, height: 630 });
    verifiedImages.add(image.pathname);
  }
}

assert.equal(verifiedImages.size, 4);
console.log(`Link previews verified for ${htmlFiles.length} routes`);
