import { defineMiddleware } from 'astro:middleware';
import { frenchResponse } from './lib/fr';
import sample from './fixtures/sample.json';
import { guestPage } from '#server/page.mjs';
import { readConfig } from '#server/settings.mjs';

const sampleConfig = { title: 'Bienvenue chez nous', message: 'Fais comme chez toi !', ssid: 'Crittin-Invites', password: 'soleil-du-valais', security: 'WPA/WPA2/WPA3' };

// Production renders the host's snapshot with the saved settings. Development can add ?data=sample.
export const onRequest = defineMiddleware(async (context, next) => {
  let snapshot = context.locals.snapshot;
  const useSample = import.meta.env.DEV && context.url.searchParams.get('data') === 'sample';
  if (!snapshot && import.meta.env.DEV) snapshot = { ...structuredClone(sample), now: new Date().toISOString() };
  if (!snapshot) return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  context.locals.page = await guestPage(snapshot, useSample ? sampleConfig : await readConfig());
  const response = await next();
  response.headers.set('Cache-Control', 'no-store');
  return frenchResponse(response); // fork: French screens
});
