// Fork: French TV screens (shared/fr.ts, copied into each layout).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { t, translateHtml, clock24 } from '../shared/fr.ts';

test('every layout has the current copy of shared/fr.ts', () => {
  execFileSync(process.execPath, [new URL('./sync-fr.mjs', import.meta.url).pathname, '--check']);
});

test('words, dates and 24-hour times', () => {
  assert.equal(t('Friday'), 'Vendredi');
  assert.equal(t('December 4'), '4 décembre');
  assert.equal(t('Friday, December 4'), 'Vendredi, 4 décembre');
  assert.equal(clock24('7:05 AM'), '07:05');
  assert.equal(clock24('3 PM'), '15h');
  assert.equal(clock24('11–1 PM'), '11h–13h');
  assert.equal(t('Partly cloudy'), 'Partiellement nuageux');
  assert.equal(t('Feels like 3°'), 'Ressenti 3°');
});

test('a source and an age keep the source as it is', () => {
  assert.equal(t('Metro Ledger · 48 min ago'), 'Metro Ledger · il y a 48 min');
  assert.equal(t('Le Nouvelliste · Just now'), 'Le Nouvelliste · À l’instant');
});

test('headlines and unknown text stay as they are', () => {
  const headline = 'Valais, la neige arrive enfin sur les stations ce week-end';
  assert.equal(t(headline), headline);
});

test('HTML: text nodes are translated and escaped, scripts are not touched', () => {
  const html = '<html lang="en"><title>Weather</title><script>const a="Today"</script><p>Today</p><p>&lt;b&gt;Evil&lt;/b&gt; · 5 min ago</p></html>';
  const out = translateHtml(html);
  assert.match(out, /<html lang="fr">/);
  assert.match(out, /<title>Météo<\/title>/);
  assert.match(out, /const a="Today"/);
  assert.match(out, /<p>Aujourd’hui<\/p>/);
  assert.match(out, /<p>&lt;b&gt;Evil&lt;\/b&gt; · il y a 5 min<\/p>/);
});

test('a narrow column gets the short word', () => {
  const out = translateHtml('<li class="today"><span class="week-name" data-x>Today</span><span>Today</span></li>');
  assert.match(out, /<span class="week-name" data-x>Auj\.<\/span><span>Aujourd’hui<\/span>/);
});

test('an all-day event keeps a short word in the time column', () => {
  assert.match(translateHtml('<div class="event-time"><span class="range-start">All day</span></div>'), />Journée</);
});

test('durations', () => {
  assert.equal(t('1 hr'), '1 h');
  assert.equal(t('2 hr 30 min'), '2 h 30 min');
  assert.equal(t('3d 2h'), '3 j 2 h');
});
