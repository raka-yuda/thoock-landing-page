export type GuideBlock =
  | { kind: 'html'; html: string }
  | { kind: 'video'; title: string; src: string };

export interface GuideArticle {
  title: string;
  description: string;
  blocks: GuideBlock[];
  searchText: string;
  sections: { id: string; title: string; level: number }[];
  relatedUrls: string[];
}

const collections = [
  { slug: 'getting-started', title: 'Getting started', description: 'Install, activate, and set up Thoock.' },
  { slug: 'plan-and-create', title: 'Plan and create', description: 'Find ideas and start a still or motion design.' },
  { slug: 'review-and-metadata', title: 'Review and metadata', description: 'Import, refine, and describe the files in your batch.' },
  { slug: 'prepare-for-submission', title: 'Prepare for submission', description: 'Check agency readiness and prepare an export package.' },
];

const sources = import.meta.glob<GuideArticle>('./content/*/*.md', { eager: true, import: 'default' });

export const guideCollections = collections.map(collection => {
  const url = `/guides/${collection.slug}/`;
  const articles = Object.entries(sources)
    .filter(([path]) => path.startsWith(`./content/${collection.slug}/`))
    .map(([path, article]) => {
      const slug = path.split('/').pop()!.slice(0, -3);
      return { ...article, slug, url: `${url}${slug}/` };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
  return { ...collection, url, articles };
});

export const guideRoutes = guideCollections.flatMap(collection => [
  collection.url,
  ...collection.articles.map(article => article.url),
]);

type GuideCollection = typeof guideCollections[number];
type CatalogArticle = GuideCollection['articles'][number];

export function relatedGuides(article: CatalogArticle, collection: GuideCollection) {
  const linked = article.relatedUrls.flatMap(url => findGuide(url).article ?? []);
  const candidates = new Map<string, CatalogArticle>();
  for (const candidate of [...linked, ...collection.articles]) {
    if (candidate.url !== article.url) candidates.set(candidate.url, candidate);
  }
  return Array.from(candidates.values()).slice(0, 4);
}

export function findGuide(pathname: string) {
  const canonicalPath = pathname.replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
  const collection = guideCollections.find(item => canonicalPath.startsWith(item.url));
  const article = collection?.articles.find(item => item.url === canonicalPath);
  return { collection: article || collection?.url === canonicalPath ? collection : undefined, article };
}

export function guideMetadata(pathname: string) {
  const { collection, article } = findGuide(pathname);
  const entry = article ?? collection;
  return {
    title: entry ? `${entry.title} | Thoock Guides` : 'Thoock Guides',
    description: entry?.description ?? 'Explore Thoock features and find answers for your stock workflow.',
    url: entry?.url ?? '/guides/',
    isArticle: Boolean(article),
  };
}
