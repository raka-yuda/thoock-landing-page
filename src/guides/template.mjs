const escape = value => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function guideTemplate(template, { title, description, url }) {
  return template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/, (_, prefix) => prefix + escape(description))
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, prefix) => prefix + escape(title))
    .replace(/(<link rel="canonical" href=")[^"]*/, (_, prefix) => prefix + `https://thoock.ryuda.me${url}`);
}
