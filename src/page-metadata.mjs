const origin = 'https://thoock.ryuda.me';

const pages = {
  '/': {
    title: 'Thoock | A desktop workspace for microstock contributors',
    description: 'Research stock ideas, create images and motion, and prepare files and metadata for submission with Thoock Desktop.',
    image: 'home',
  },
  '/guides/': {
    title: 'Guides | Thoock',
    description: 'Learn how to set up Thoock, create and review stock assets, and prepare your next batch for submission.',
    image: 'guides',
  },
  '/changelog/': {
    title: 'Changelog | Thoock',
    description: 'See what’s new in Thoock Desktop. Read release notes and find downloads for available versions.',
    image: 'changelog',
  },
  '/terms/': {
    title: 'Terms & Conditions | Thoock',
    description: 'Terms for Thoock license purchases, trials, activation, and use of AI providers.',
    image: 'brand',
  },
  '/privacy/': {
    title: 'Privacy Policy | Thoock',
    description: 'How Thoock handles checkout, licensing, website analytics, and desktop workspace information.',
    image: 'brand',
  },
  '/refund-policy/': {
    title: 'Refund Policy | Thoock',
    description: 'Refund eligibility, the seven-day request window, and support for Thoock license purchases.',
    image: 'brand',
  },
};

const imageDescriptions = {
  home: 'Your microstock workflow, in one place. The Thoock Review Queue shows a batch of stock images.',
  guides: 'Thoock Guides. The desktop metadata editor shows a stock image with editable title and keywords.',
  changelog: 'What’s new in Thoock. The desktop image editor shows a preview and editing controls.',
  brand: 'The Thoock wordmark and green aperture logo.',
};

const escape = value => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

export function addPageMetadata(template, pathname, guide) {
  const path = pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  const page = pages[path] ?? { ...guide, image: 'guides' };
  const url = new URL(guide?.url ?? path, origin).href;
  const image = new URL(`/social/${page.image}-v1.jpg`, origin).href;
  const alt = imageDescriptions[page.image];

  const tags = [
    `<title>${escape(page.title)}</title>`,
    `<link rel="canonical" href="${escape(url)}" />`,
    ...[
      ['name', 'description', page.description],
      ['property', 'og:site_name', 'Thoock'],
      ['property', 'og:type', guide?.isArticle ? 'article' : 'website'],
      ['property', 'og:title', page.title],
      ['property', 'og:description', page.description],
      ['property', 'og:url', url],
      ['property', 'og:image', image],
      ['property', 'og:image:type', 'image/jpeg'],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['property', 'og:image:alt', alt],
      ['name', 'twitter:card', 'summary_large_image'],
      ['name', 'twitter:title', page.title],
      ['name', 'twitter:description', page.description],
      ['name', 'twitter:image', image],
      ['name', 'twitter:image:alt', alt],
    ].map(([attribute, name, value]) => `<meta ${attribute}="${name}" content="${escape(value)}" />`),
  ];
  return template.replace('</head>', () => `${tags.join('\n    ')}\n  </head>`);
}
