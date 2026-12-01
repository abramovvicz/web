import type { APIRoute } from 'astro';
import { getApps } from '../apps';
import { languages, localePath } from '../i18n';
import { getWorks } from '../works';

export const GET: APIRoute = async ({ site }) => {
  const routes = [
    '/',
    ...(await getApps('en')).map((app) => `/apps/${app.slug}/`),
    '/archive/',
    ...(await getWorks()).map((work) => `/archive/${work.id}/`),
  ];

  const entries = routes.flatMap((route) => {
    const alternates = languages
      .map((lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${new URL(localePath(lang, route), site)}"/>`)
      .join('');
    return languages.map((lang) => `<url><loc>${new URL(localePath(lang, route), site)}</loc>${alternates}</url>`);
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
