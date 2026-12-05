// Fork: copy shared/fr.ts (French for the TV screens) into each layout as src/lib/fr.ts.
// Each layout builds in its own Docker context, so each needs its own copy.
// Run `node scripts/sync-fr.mjs` after editing shared/fr.ts; --check fails when a copy differs.
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../shared/fr.ts', import.meta.url), 'utf8');
const layouts = ['morning', 'news', 'weather', 'photos', 'media', 'guests', 'week'];
let stale = [];
for (const layout of layouts) {
  const target = new URL(`../layouts/${layout}/src/lib/fr.ts`, import.meta.url);
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
  if (current === source) continue;
  if (process.argv.includes('--check')) stale.push(layout);
  else { fs.mkdirSync(new URL('.', target), { recursive: true }); fs.writeFileSync(target, source); }
}
if (stale.length) { console.error(`shared/fr.ts differs in: ${stale.join(', ')}. Run node scripts/sync-fr.mjs`); process.exit(1); }
