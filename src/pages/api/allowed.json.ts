import type { APIRoute } from 'astro';
import { getApps } from '../../apps';
import { languages } from '../../i18n';

// The list public/api/vote.php accepts, built from the app files so it cannot drift.
export const GET: APIRoute = async () => {
  const allowed: Record<string, string[]> = {};
  for (const lang of languages) {
    for (const { slug, entry } of await getApps(lang)) {
      if (entry.data.wanted.length === 0) continue;
      allowed[slug] = [...new Set([...(allowed[slug] ?? []), ...entry.data.wanted])];
    }
  }
  return new Response(JSON.stringify(allowed), { headers: { 'Content-Type': 'application/json' } });
};
