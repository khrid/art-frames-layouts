import { defineMiddleware } from 'astro:middleware';
import { frenchResponse } from './lib/fr';
import sample from './fixtures/sample.json';
import sampleWeek from './fixtures/sample-week.json';
import { week } from '#server/week.mjs';
import { settings } from '#server/settings.mjs';

// Development: ?data=sample shows a made-up family week without any calendar link.
const school = (title: string) => ['École', 'Judo', 'Congé'].includes(title);
const sampleCalendar = async (url: string, days: string[]) => ({ events: Object.fromEntries(days.map((day, index) => [day, (sampleWeek as any[])[index % sampleWeek.length].filter((event: any) => school(event.title) === url.endsWith('school')).map((event: any) => ({ ...event, starts_at: `${day}T${event.all_day ? '00:00' : event.time.slice(0, 5)}:00+01:00`, ends_at: `${day}T${event.all_day ? '23:59' : event.time.slice(-5)}:00+01:00` }))])) });
const sampleConfig = { calendars: [{ title: 'Famille', color: '#8850a8', url: 'https://calendar.google.com/sample' }, { title: 'École', color: '#2f7d6b', url: 'https://calendar.google.com/school' }] };

export const onRequest = defineMiddleware(async (context, next) => {
  let snapshot = context.locals.snapshot as Record<string, any> | undefined;
  const useSample = import.meta.env.DEV && context.url.searchParams.get('data') === 'sample';
  if (!snapshot && import.meta.env.DEV) snapshot = { ...structuredClone(sample), now: new Date().toISOString() };
  if (!snapshot) return new Response(null, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  const page = useSample
    ? await week(snapshot, sampleConfig, { fetchCalendar: sampleCalendar as any })
    : await week(snapshot, await settings(), { deferWhenSyncing: !import.meta.env.DEV });
  if (page.syncing && !import.meta.env.DEV) return new Response(null, { status: 202, headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' } });
  context.locals.page = page;
  const response = await next();
  response.headers.set('Cache-Control', 'no-store');
  return frenchResponse(response); // fork: French screens
});
