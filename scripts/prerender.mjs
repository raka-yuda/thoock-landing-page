import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { addPageMetadata } from '../src/page-metadata.mjs';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
});
try {
  const { renderPage, guideRoutes, guideMetadata } = await server.ssrLoadModule('/src/entry-server.tsx');
  const guideIndex = await readFile('dist/guides/index.html', 'utf8');
  for (const [pathname, output] of [['/', 'dist/index.html'], ['/changelog', 'dist/changelog/index.html'], ['/refund-policy', 'dist/refund-policy/index.html'], ['/terms', 'dist/terms/index.html'], ['/privacy', 'dist/privacy/index.html'], ['/guides/', 'dist/guides/index.html'], ...guideRoutes.map(path => [path, `dist${path}index.html`])]) {
    const isGuide = pathname.startsWith('/guides/');
    const source = isGuide ? guideIndex : await readFile(output, 'utf8');
    const template = addPageMetadata(source, pathname, isGuide ? guideMetadata(pathname) : undefined);
    await mkdir(dirname(output), { recursive: true });
    const markup = renderPage(pathname);
    await writeFile(output, template.replace('<div id="root"></div>', `<div id="root" data-prerendered="true">${markup}</div>`));
    console.log(`Prerendered ${pathname}`);
  }
} finally {
  await server.close();
}
