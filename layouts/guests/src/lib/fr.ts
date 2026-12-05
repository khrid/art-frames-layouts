// Fork: French for the TV screens (copied into each layout as src/lib/fr.ts by scripts/sync-fr.mjs).
// The layouts build their pages in English; the middleware passes the finished HTML through
// translateHtml(), which translates each text node and a few attributes from the catalog below.
// A text that is not in the catalog stays as it is, so upstream changes never break a screen.
// Times such as "7:05 AM" or "3 PM" become 24-hour times ("07:05", "15h").

const exact: Record<string, string> = {
  // Days, months
  Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi', Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche',
  Mon: 'Lun', Tue: 'Mar', Wed: 'Mer', Thu: 'Jeu', Fri: 'Ven', Sat: 'Sam', Sun: 'Dim',
  Today: 'Aujourd’hui', Tomorrow: 'Demain', Yesterday: 'Hier', 'Just now': 'À l’instant',
  'This weekend': 'Ce week-end', 'This week': 'Cette semaine', 'Later today': 'Plus tard aujourd’hui', 'Next hours': 'Prochaines heures',
  Now: 'Maintenant',
  // Weather
  Weather: 'Météo', 'News & weather': 'Actualités et météo', Outside: 'Dehors', 'Outside · Saved forecast': 'Dehors · Prévisions enregistrées',
  High: 'Max.', Low: 'Min.', Sunrise: 'Lever', Sunset: 'Coucher', Humidity: 'Humidité', 'Rain chance today': 'Risque de pluie aujourd’hui',
  Rain: 'Pluie', 'Chance of rain': 'Risque de pluie', 'Rain chance': 'Risque de pluie', Snow: 'Neige', 'Snow chance': 'Risque de neige',
  'Clear skies': 'Ciel dégagé', Clear: 'Dégagé', Sunny: 'Ensoleillé', 'Mostly clear': 'Plutôt dégagé', 'Partly cloudy': 'Partiellement nuageux',
  Cloudy: 'Nuageux', Overcast: 'Couvert', Fog: 'Brouillard', Foggy: 'Brouillard', Drizzle: 'Bruine', 'Freezing drizzle': 'Bruine verglaçante',
  'Light rain': 'Pluie faible', 'Heavy rain': 'Forte pluie', 'Freezing rain': 'Pluie verglaçante', 'Light snow': 'Neige faible',
  'Heavy snow': 'Fortes chutes de neige', Showers: 'Averses', 'Heavy showers': 'Fortes averses', 'Snow showers': 'Averses de neige',
  Thunderstorms: 'Orages', 'Storms with hail': 'Orages avec grêle', 'Conditions unavailable': 'Conditions indisponibles',
  'Weather is unavailable.': 'Météo indisponible.', 'Weather is unavailable': 'Météo indisponible', 'Weather unavailable': 'Météo indisponible',
  'Weather provider is unavailable': 'Le service météo est indisponible', 'Loading the forecast…': 'Chargement des prévisions…',
  'Location unavailable': 'Lieu introuvable', 'No city set': 'Aucune ville définie',
  'Set your city in this layout’s settings to see the weather.': 'Indique ta ville dans les réglages de cette vue pour voir la météo.',
  'The saved forecast is out of date.': 'Les prévisions enregistrées sont périmées.', 'The weather service is unavailable.': 'Le service météo est indisponible.',
  'Open-Meteo could not be reached.': 'Impossible de joindre Open-Meteo.', 'Open-Meteo did not respond in time.': 'Open-Meteo n’a pas répondu à temps.',
  'Open-Meteo is limiting requests.': 'Open-Meteo limite les requêtes.', 'Open-Meteo refused the request.': 'Open-Meteo a refusé la requête.',
  'Open-Meteo resolved to a blocked address.': 'Open-Meteo pointe vers une adresse bloquée.', 'The forecast is larger than the download limit.': 'Les prévisions dépassent la limite de téléchargement.',
  'Couldn’t find the city': 'Ville introuvable', 'Couldn’t refresh.': 'Actualisation impossible.',
  // News
  Headlines: 'À la une', 'Top stories': 'À la une', World: 'Monde', Nation: 'Suisse', Business: 'Économie', Technology: 'Technologie',
  Entertainment: 'Divertissement', Science: 'Science', Sports: 'Sport', Health: 'Santé', 'U.S.': 'États-Unis',
  'No recent headlines.': 'Pas de titres récents.', 'Headlines couldn’t load': 'Impossible de charger les titres',
  'Showing the topics that loaded.': 'Affichage des rubriques chargées.', 'Showing saved headlines': 'Affichage des titres enregistrés',
  'Google News could not be reached.': 'Impossible de joindre Google Actualités.', 'Google News did not respond in time.': 'Google Actualités n’a pas répondu à temps.',
  'Google News is limiting requests.': 'Google Actualités limite les requêtes.', 'Google News returned an unreadable feed.': 'Google Actualités a renvoyé un flux illisible.',
  'The feed is larger than the download limit.': 'Le flux dépasse la limite de téléchargement.', 'Google News refused the request.': 'Google Actualités a refusé la requête.',
  'Google News has no feed for this topic.': 'Google Actualités n’a pas de flux pour cette rubrique.', 'Google News moved this feed.': 'Google Actualités a déplacé ce flux.',
  'Google News resolved to a blocked address.': 'Google Actualités pointe vers une adresse bloquée.', 'The news service is unavailable.': 'Le service d’actualités est indisponible.',
  // Morning
  Calendar: 'Agenda', Tasks: 'Tâches', 'Calendar downloads run in the background': 'Les téléchargements d’agenda se font en arrière-plan', 'No events scheduled.': 'Aucun événement prévu.', 'Loading calendar events…': 'Chargement des événements…',
  'Calendar data is unavailable.': 'Les données de l’agenda sont indisponibles.', 'Calendars aren’t connected.': 'Aucun agenda connecté.',
  'Check calendar access in this layout’s settings.': 'Vérifie l’accès à l’agenda dans les réglages de cette vue.',
  'Check the saved private iCal link.': 'Vérifie le lien iCal privé enregistré.', 'No response before the calendar timeout.': 'Pas de réponse avant le délai de l’agenda.',
  'Showing available calendars': 'Affichage des agendas disponibles', 'Showing saved calendar data': 'Affichage des données d’agenda enregistrées',
  'The calendar did not return a readable iCal feed.': 'L’agenda n’a pas renvoyé de flux iCal lisible.', 'The calendar feed exceeds the download limit.': 'Le flux de l’agenda dépasse la limite de téléchargement.',
  'The calendar service could not be reached.': 'Impossible de joindre le service d’agenda.', 'The calendar service is limiting requests.': 'Le service d’agenda limite les requêtes.',
  'The calendar service timed out.': 'Le service d’agenda a dépassé le délai.', 'This calendar contains an unsupported recurrence.': 'Cet agenda contient une récurrence non prise en charge.',
  'This calendar contains too much display data.': 'Cet agenda contient trop de données à afficher.', 'This calendar exceeds the event limit.': 'Cet agenda dépasse la limite d’événements.',
  'This calendar exceeds the processing limit.': 'Cet agenda dépasse la limite de traitement.', 'This calendar took too long to process.': 'Le traitement de cet agenda a pris trop de temps.',
  'Use the secret iCal address in this layout’s settings.': 'Utilise l’adresse iCal secrète dans les réglages de cette vue.',
  'Use the secret iCal address instead of a calendar webpage.': 'Utilise l’adresse iCal secrète plutôt qu’une page web d’agenda.',
  'All day': 'Toute la journée', 'all day': 'toute la journée',
  'Add a few pieces or connect a calendar to begin.': 'Ajoute quelques œuvres ou connecte un agenda pour commencer.',
  'Your collection,': 'Ta collection,', 'your own rhythm.': 'à ton rythme.',
  // Photos
  Photos: 'Photos', 'Loading…': 'Chargement…', 'The album has no photos yet.': 'L’album ne contient pas encore de photos.',
  'Add a Google Photos shared album link in this layout’s settings.': 'Ajoute le lien d’un album partagé Google Photos dans les réglages de cette vue.',
  'Couldn’t download photos from the album. The layout will try again.': 'Impossible de télécharger les photos de l’album. La vue réessaiera.',
  'Couldn’t reach Google Photos. The layout will try again.': 'Impossible de joindre Google Photos. La vue réessaiera.',
  'Couldn’t read the album. Google may have changed the page. Check that link sharing is on for the album, then try again later.': 'Impossible de lire l’album. Google a peut-être modifié la page. Vérifie que le partage par lien est activé, puis réessaie plus tard.',
  'The album link led to an unexpected page. Copy the album’s Share link again.': 'Le lien de l’album mène à une page inattendue. Recopie le lien de partage de l’album.',
  'The album link no longer works. Check that the album is still shared.': 'Le lien de l’album ne fonctionne plus. Vérifie que l’album est toujours partagé.',
  'This link isn’t a Google Photos shared album link. Copy the album’s Share link again.': 'Ce lien n’est pas celui d’un album partagé Google Photos. Recopie le lien de partage de l’album.',
};

const months: Record<string, string> = {
  January: 'janvier', February: 'février', March: 'mars', April: 'avril', May: 'mai', June: 'juin', July: 'juillet',
  August: 'août', September: 'septembre', October: 'octobre', November: 'novembre', December: 'décembre',
  Jan: 'janv.', Feb: 'févr.', Mar: 'mars', Apr: 'avr.', Jun: 'juin', Jul: 'juil.', Aug: 'août', Sep: 'sept.', Oct: 'oct.', Nov: 'nov.', Dec: 'déc.',
};

const patterns: Array<[string, string]> = [
  ['{a:n} min ago', 'il y a {a} min'], ['{a:n} hr ago', 'il y a {a} h'], ['{a:n} days ago', 'il y a {a} jours'],
  ['{a:n} min', '{a} min'], ['{a:n} hr', '{a} h'], ['{a:n} hr {b:n} min', '{a} h {b} min'],
  ['{a:n}d', '{a} j'], ['{a:n}d {b:n}h', '{a} j {b} h'], ['{a:n}d {b:n}h {c:n}m', '{a} j {b} h {c} min'], ['{a:n}d {b:n}m', '{a} j {b} min'],
  ['Duration: {a}', 'Durée : {a}'],
  ['Updated {a}', 'Mis à jour {a}'], ['Forecast updated {a}', 'Prévisions mises à jour {a}'],
  ['{a} couldn’t load', '{a} : chargement impossible'], ['{a} couldn’t refresh. {b}', '{a} : actualisation impossible. {b}'],
  ['{a} couldn’t refresh', '{a} : actualisation impossible'], ['{a} couldn’t sync', '{a} : synchronisation impossible'],
  ['Updating {a}', 'Mise à jour de {a}'], ['{a} +{b:n} more', '{a} +{b}'],
  ['Feels like {a}', 'Ressenti {a}'], ['Rain {a}', 'Pluie {a}'], ['High {a}', 'Max. {a}'], ['Low {a}', 'Min. {a}'],
  ['Couldn’t find “{a}”. Check the city in this layout’s settings.', 'Ville « {a} » introuvable. Vérifie la ville dans les réglages de cette vue.'],
  ['Couldn’t refresh. {a}', 'Actualisation impossible. {a}'],
  ['Calendar {a} is unavailable', 'L’agenda {a} est indisponible'], ['Calendar {a}', 'Agenda {a}'],
  ['Highest chance around {a}', 'Risque maximal vers {a}'], ['{a} earlier', '{a} plus tôt'], ['{a} later', '{a} plus tard'],
  ['{a} – {b}', '{a} – {b}'],
  ['{a}, {b}', '{a}, {b}'],
];

// Shorter words where a column is narrow, by the class of the element that holds the text.
const byClass: Record<string, Record<string, string>> = {
  'week-name': { Today: 'Auj.' },
  // Morning: the time column of an event is as narrow as "All day".
  'range-start': { 'All day': 'Journée' },
};

const SPACE = /\s+/g;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const compiled = patterns.map(([source, target]) => {
  const names: string[] = [];
  const body = source.split(/(\{[a-z](?::n)?\})/).map(part => {
    const m = /^\{([a-z])(:n)?\}$/.exec(part);
    if (m) { names.push(m[1]); return m[2] ? '(\\d+)' : '([\\s\\S]+?)'; }
    return escapeRe(part);
  }).join('');
  const loose = source.replace(/\{[a-z](?::n)?\}/g, '').replace(/\s/g, '').length < 8;
  return { re: new RegExp('^' + body + '$'), names, target, loose };
});

const pad = (n: number) => String(n).padStart(2, '0');
const hour24 = (h: string, p: string) => (Number(h) % 12) + (p.toUpperCase() === 'PM' ? 12 : 0);
// "7:05 AM" -> "07:05", "3 PM" -> "15h", "7–9 AM" -> "7h–9h".
export function clock24(text: string): string {
  return text
    .replace(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s?[–-]\s?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s?(AM|PM)\b/gi, (_a, h1, m1, h2, m2, p) => {
      let start = hour24(h1, p); const end = hour24(h2, p);
      if (start > end) start = hour24(h1, p.toUpperCase() === 'PM' ? 'AM' : 'PM');
      const f = (h: number, m?: string) => m ? `${pad(h)}:${m}` : `${h}h`;
      return `${f(start, m1)}–${f(end, m2)}`;
    })
    .replace(/\b(1[0-2]|0?[1-9]):([0-5]\d)\s?(AM|PM)\b/gi, (_a, h, m, p) => `${pad(hour24(h, p))}:${m}`)
    .replace(/\b(1[0-2]|0?[1-9])\s?(AM|PM)\b/gi, (_a, h, p) => `${hour24(h, p)}h`);
}

// "December 4" -> "4 décembre", "Dec 4" -> "4 déc.", "June 3, 2018" -> "3 juin 2018".
function dates(text: string): string {
  return text.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.? (\d{1,2})(?:, (\d{4}))?\b/g,
    (_a, month, day, year) => `${day} ${months[month]}${year ? ' ' + year : ''}`);
}

function lookup(text: string, depth = 0): string | null {
  const key = text.replace(SPACE, ' ').trim();
  if (!key) return null;
  if (Object.hasOwn(exact, key)) return exact[key];
  if (depth > 3) return null;
  for (const p of compiled) {
    const m = key.match(p.re);
    if (!m) continue;
    const values = m.slice(1);
    if (p.loose && values.some(v => v.length > 30 || v.split(' ').length > 4)) continue;
    const out: Record<string, string> = {};
    p.names.forEach((name, i) => { out[name] = lookup(values[i], depth + 1) ?? fixups(values[i]); });
    return p.target.replace(/\{([a-z])\}/g, (_a, name) => out[name] ?? '');
  }
  return null;
}
const fixups = (text: string) => dates(clock24(text));

export function t(text: string): string {
  if (!text || !text.trim()) return text;
  const start = text.match(/^\s*/)![0], end = text.match(/\s*$/)![0];
  const core = text.trim();
  const found = lookup(core) ?? lookup(fixups(core));
  if (found !== null) return start + found + end;
  // "Source · 5 min ago": each part on its own.
  if (core.includes(' · ')) return start + core.split(' · ').map(part => t(part)).join(' · ') + end;
  return start + fixups(core) + end;
}

const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (_a, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#x27': "'" } as Record<string, string>)[e]);
const encode = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TOKENS = /(<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\2\s*>|<[^>]+>)/gi;

export function translateHtml(html: string): string {
  let out = '', last = 0, classes: string[] = [];
  const text = (raw: string) => {
    const plain = decode(raw);
    const short = classes.map(name => byClass[name]?.[plain.trim()]).find(Boolean);
    const next = short ? plain.replace(plain.trim(), short) : t(plain);
    return next === plain ? raw : encode(next);
  };
  for (const m of html.matchAll(TOKENS)) {
    const between = html.slice(last, m.index);
    if (between) out += text(between);
    let token = m[0];
    // The classes of the last opened element, for byClass.
    if (/^<[a-z]/i.test(token)) classes = (/\sclass="([^"]*)"/.exec(token)?.[1] || '').split(/\s+/).filter(Boolean);
    if (/^<html\b/i.test(token)) token = token.replace(/lang="[^"]*"/, 'lang="fr"');
    out += token;
    last = m.index! + m[0].length;
  }
  const rest = html.slice(last);
  if (rest) out += text(rest);
  return out;
}

// The middleware's last step: translate an HTML response, keep anything else as it is.
// LAYOUT_LANGUAGE=en keeps the upstream English screens (the upstream tests use it).
export async function frenchResponse(response: Response): Promise<Response> {
  if (process.env.LAYOUT_LANGUAGE === 'en') return response;
  if (!(response.headers.get('content-type') || '').includes('text/html')) return response;
  const body = translateHtml(await response.text());
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}
