import { defineMiddleware } from 'astro:middleware';
import { frenchResponse } from './lib/fr';
import sample from './fixtures/sample.json';
import { mediaPage } from '#server/page.mjs';
import { readConfig } from '#server/settings.mjs';
import { sampleCache, sampleConfig } from '#server/sample.mjs';

// Production renders the host's snapshot from the saved cache. Development can add
// ?data=sample for fixtures, with art=on to show the artwork behind.
export const onRequest = defineMiddleware(async (context, next) => {
  const query = context.url.searchParams;
  let page;
  if (import.meta.env.DEV && query.get('data') === 'sample') {
    const snapshot: Record<string, any> = structuredClone(sample);
    if (query.get('art') === 'on') snapshot.display_settings = { show_art: true };
    page = await mediaPage(snapshot, sampleConfig, { cache: sampleCache(new Date(snapshot.now)), waitMs: 0 });
  } else {
    let snapshot = context.locals.snapshot;
    if (!snapshot && import.meta.env.DEV) snapshot = { ...structuredClone(sample), now: new Date().toISOString() };
    if (!snapshot) return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    page = await mediaPage(snapshot, await readConfig());
  }
  context.locals.page = page;
  const response = await next();
  response.headers.set('Cache-Control', 'no-store');
  return frenchResponse(response); // fork: French screens
});
