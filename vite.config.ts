import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import { addPageMetadata } from './src/page-metadata.mjs';
import type { GuideBlock } from './src/guides/catalog';
import { readFile, stat } from 'node:fs/promises';
function umamiAnalytics(): Plugin {
  let settings: { scriptUrl: string; websiteId: string } | null = null;
  return {
    name: 'thoock-umami',
    apply: 'build',
    configResolved(config) {
      const scriptUrl = config.env.VITE_UMAMI_SCRIPT_URL?.trim();
      const websiteId = config.env.VITE_UMAMI_WEBSITE_ID?.trim();
      if (Boolean(scriptUrl) !== Boolean(websiteId)) throw new Error('Set both VITE_UMAMI_SCRIPT_URL and VITE_UMAMI_WEBSITE_ID, or leave both empty.');
      if (scriptUrl && (new URL(scriptUrl).protocol !== 'https:' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(websiteId))) {
        throw new Error('Umami requires an HTTPS script URL and a valid website UUID.');
      }
      settings = scriptUrl && websiteId ? { scriptUrl, websiteId } : null;
    },
    transformIndexHtml() {
      if (!settings) return;
      return [{ tag: 'script', injectTo: 'head', attrs: {
        defer: true, src: settings.scriptUrl, 'data-website-id': settings.websiteId,
        'data-domains': 'thoock.ryuda.me', 'data-exclude-hash': 'true',
      } }];
    },
  };
}

const markdown = new MarkdownIt({ html: false });
const guidePath = /^\/guides(?:\/[a-z0-9-]+){0,2}(?:\/index\.html|\/)?$/;

function guideMarkdown(): Plugin {
  return {
    name: 'thoock-guide-markdown',
    enforce: 'pre',
    transform(source, id) {
      if (!/\/src\/guides\/content\/[^/]+\/[^/]+\.md$/.test(id)) return;
      const match = source.trim().split(/\r?\n\s*\r?\n/);
      const [heading, description, ...body] = match;
      if (!heading?.startsWith('# ') || !description || !body.length) {
        throw new Error(`Guide needs a title, summary and body: ${id}`);
      }
      const content = body.join('\n\n');
      const tokens = markdown.parse(content, {});
      const sections: { id: string; title: string; level: number }[] = [];
      const sectionIds = new Set<string>();
      const relatedUrls = new Set<string>();
      const blocks: GuideBlock[] = [];
      let start = 0;
      const addHtml = (end: number) => {
        if (end > start) blocks.push({ kind: 'html', html: markdown.renderer.render(tokens.slice(start, end), markdown.options, {}) });
      };
      for (const [index, token] of tokens.entries()) {
        if (token.type === 'heading_open' && (token.tag === 'h2' || token.tag === 'h3')) {
          const title = tokens[index + 1].children?.map(child => child.content).join('') || tokens[index + 1].content;
          const slug = title.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
            .replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
          const base = `guide-${slug}`;
          let anchor = base;
          for (let suffix = 2; sectionIds.has(anchor); suffix++) anchor = `${base}-${suffix}`;
          sectionIds.add(anchor);
          token.attrSet('id', anchor);
          sections.push({ id: anchor, title, level: Number(token.tag.slice(1)) });
        }
        for (const child of token.children ?? []) {
          const url = child.type === 'link_open' ? child.attrGet('href') : null;
          if (typeof url === 'string' && url.startsWith('/guides/')) relatedUrls.add(url.split(/[?#]/, 1)[0]);
        }
        if (token.type === 'inline' && tokens[index - 1]?.type === 'paragraph_open'
          && tokens[index + 1]?.type === 'paragraph_close' && token.level === 1) {
          const [link, label, close, ...rest] = token.children ?? [];
          const src = link?.type === 'link_open' ? link.attrGet('href') : null;
          if (typeof src === 'string' && /^\/videos\/[a-z0-9-]+\.mp4(?:#t=\d+(?:,\d+)?)?$/i.test(src)
            && label?.type === 'text' && close?.type === 'link_close' && !rest.length) {
            addHtml(index - 1);
            blocks.push({ kind: 'video', title: label.content, src });
            start = index + 2;
          }
        }
      }
      addHtml(tokens.length);
      return `export default ${JSON.stringify({
        title: heading.slice(2),
        description,
        blocks,
        searchText: content,
        sections,
        relatedUrls: [...relatedUrls],
      })};`;
    },
  };
}

export default defineConfig({
  optimizeDeps: { include: ['lucide-react/dist/esm/icons/search.mjs'] },
  server: { port: 3001, strictPort: true },
  plugins: [
    umamiAnalytics(),
    react(),
    guideMarkdown(),
    {
      name: 'thoock-release-data',
      resolveId(id) {
        if (id === 'virtual:thoock-releases') return '\0thoock-releases';
      },
      async load(id) {
        if (id !== '\0thoock-releases') return;
        const loadJSON = async (name: string) => {
          const path = fileURLToPath(new URL(`./public/releases/${name}.json`, import.meta.url));
          this.addWatchFile(path);
          return JSON.parse(await readFile(path, 'utf8'));
        };
        const index = await loadJSON('index');
        const latest = await loadJSON('latest');
        const history = await Promise.all(index.versions.map((version: string) => loadJSON(version)));
        // Public JSON remains canonical; expose it through Vite's module pipeline
        // instead of importing static public assets as JavaScript in development.
        return `export const latest = ${JSON.stringify(latest)}; export const history = ${JSON.stringify(history)};`;
      },
    },
    {
      name: 'thoock-html',
      apply: 'serve',
      configurePreviewServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const url = new URL(request.url ?? '/', 'http://localhost');
          if (url.pathname.startsWith('/guides/')) {
            const folder = url.pathname.replace(/\/index\.html$/, '').replace(/\/$/, '');
            const exists = guidePath.test(url.pathname) && await stat(`dist${folder}/index.html`).then(file => file.isFile(), () => false);
            if (!exists) {
              response.writeHead(404).end('Guide not found');
              return;
            }
            if (!url.pathname.endsWith('/') && !url.pathname.endsWith('/index.html')) {
              response.writeHead(308, { Location: `${url.pathname}/${url.search}` }).end();
              return;
            }
          }
          if (!['/changelog', '/refund-policy', '/terms', '/privacy', '/guides'].includes(url.pathname)) return next();
          // The directory index is canonical; SPA fallback must not serve the
          // homepage's prerendered HTML for the changelog route.
          response.writeHead(308, { Location: `${url.pathname}/${url.search}` });
          response.end();
        });
      },
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
          const guides = guidePath.test(pathname);
          if (pathname.startsWith('/guides/') && !guides) { response.writeHead(404).end('Guide not found'); return; }
          if (request.method !== 'GET' || (!guides && !['/', '/index.html', '/changelog', '/changelog/', '/changelog/index.html', '/refund-policy', '/refund-policy/', '/refund-policy/index.html', '/terms', '/terms/', '/terms/index.html', '/privacy', '/privacy/', '/privacy/index.html', '/guides', '/guides/', '/guides/index.html'].includes(pathname))) return next();
          try {
            const changelog = pathname.startsWith('/changelog');
            const refund = pathname.startsWith('/refund-policy');
            const terms = pathname.startsWith('/terms');
            const privacy = pathname.startsWith('/privacy');
            const file = guides ? './guides/index.html' : terms ? './terms/index.html' : privacy ? './privacy/index.html' : refund ? './refund-policy/index.html' : changelog ? './changelog/index.html' : './index.html';
            let template = await readFile(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
            const { renderPage, guideRoutes, guideMetadata } = await server.ssrLoadModule('/src/entry-server.tsx');
            if (guides) {
              const canonical = pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
              if (canonical !== '/guides/' && !guideRoutes.includes(canonical)) {
                response.writeHead(404).end('Guide not found');
                return;
              }
              if (pathname !== canonical && !pathname.endsWith('/index.html')) {
                const search = new URL(request.url ?? '/', 'http://localhost').search;
                response.writeHead(308, { Location: canonical + search }).end();
                return;
              }
            }
            template = addPageMetadata(template, pathname, guides ? guideMetadata(pathname) : undefined);
            template = await server.transformIndexHtml(pathname, template);
            const markup = renderPage(guides ? pathname : terms ? '/terms' : privacy ? '/privacy' : refund ? '/refund-policy' : changelog ? '/changelog' : '/');
            response.setHeader('Content-Type', 'text/html; charset=utf-8');
            response.end(template.replace('<div id="root"></div>', `<div id="root" data-prerendered="true">${markup}</div>`));
          } catch (error) {
            next(error);
          }
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      input: {
        home: fileURLToPath(new URL('./index.html', import.meta.url)),
        terms: fileURLToPath(new URL('./terms/index.html', import.meta.url)),
        privacy: fileURLToPath(new URL('./privacy/index.html', import.meta.url)),
        refundPolicy: fileURLToPath(new URL('./refund-policy/index.html', import.meta.url)),
        guides: fileURLToPath(new URL('./guides/index.html', import.meta.url)),
        changelog: fileURLToPath(new URL('./changelog/index.html', import.meta.url)),
      },
    },
  },
});
