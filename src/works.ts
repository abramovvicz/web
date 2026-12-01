import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

const pictures = import.meta.glob<ImageMetadata>('./assets/archive/*/*.webp', {
  eager: true,
  import: 'default',
});

export type Work = {
  id: string;
  data: CollectionEntry<'works'>['data'];
  images: ImageMetadata[];
};

/** All works, newest (highest number) first. */
export async function getWorks(): Promise<Work[]> {
  const entries = await getCollection('works');
  return entries
    .sort((a, b) => b.id.localeCompare(a.id))
    .map((entry) => {
      const images = Object.keys(pictures)
        .filter((path) => path.startsWith(`./assets/archive/${entry.id}/`))
        .sort()
        .map((path) => pictures[path]);
      if (images.length === 0) throw new Error(`Work ${entry.id} has no pictures`);
      return { id: entry.id, data: entry.data, images };
    });
}
