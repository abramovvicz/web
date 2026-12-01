import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from './i18n';

export type App = { slug: string; entry: CollectionEntry<'apps'> };

export async function getApps(lang: Lang): Promise<App[]> {
  const entries = await getCollection('apps', ({ id }) => id.startsWith(`${lang}/`));
  return entries
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry) => ({ slug: entry.id.slice(lang.length + 1), entry }));
}
