import fs from 'node:fs/promises';
import {createStateFile} from './state-file.mjs';

// config.json exists only after the user saves settings once. A missing file
// means every manifest default applies.
export async function readConfig() {
  const path=process.env.DAYFRAME_SITE_CONFIG || '.secrets/config.json';
  try {
    if ((await fs.stat(path)).size>150000) throw new Error('Settings too large');
    const result=JSON.parse(await fs.readFile(path,'utf8'));
    if (!result || typeof result!=='object' || Array.isArray(result)) throw new Error('Invalid settings');
    return result;
  } catch (error) { if(error.code==='ENOENT') return {}; throw new Error('Layout settings are unavailable'); }
}

// A Sonarr or Radarr address: http(s), a host, no user or password, no query. A path is kept
// for a reverse proxy (http://nas:8989/sonarr). Anything else is "not set".
export function baseUrl(value) {
  if (typeof value!=='string' || !value.trim()) return '';
  let url;
  try { url=new URL(value.trim()); } catch { return ''; }
  if (!['http:','https:'].includes(url.protocol) || !url.hostname || url.username || url.password || url.search || url.hash) return '';
  return url.origin+url.pathname.replace(/\/+$/,'');
}
// Sonarr, Radarr and SABnzbd keys are 32 letters and digits; a Plex token is about 20 with - and _.
const key=(value,kind)=>{
  const text=typeof value==='string' ? value.trim() : '';
  return (kind==='plex' ? /^[A-Za-z0-9_-]{10,64}$/ : /^[A-Za-z0-9]{20,64}$/).test(text) ? text : '';
};

export const counts=['2','4','6'];
export const horizons=['3','7','14'];
export const kinds={Sonarr:'sonarr',Radarr:'radarr',Plex:'plex',SABnzbd:'sabnzbd'};
// Defaults match layout.json. Each row of "services" is a Sonarr, Radarr, Plex or SABnzbd with its address and key.
export function mediaSettings(config={}) {
  const rows=Array.isArray(config.services) ? config.services.filter(row=>row && typeof row==='object') : [];
  const services=[];
  for (const row of rows.slice(0,6)) {
    const kind=kinds[row.kind],url=baseUrl(row.url),apiKey=key(row.key,kind);
    const id=typeof row.id==='string' && /^[a-z0-9-]{1,64}$/.test(row.id) ? row.id : `${kind}-${services.length}`;
    if (kind && url && apiKey) services.push({id,kind,url,key:apiKey,name:typeof row.name==='string' && row.name.trim() ? row.name.trim().slice(0,40) : row.kind});
  }
  return {
    services,
    count:counts.includes(config.recent_count) ? Number(config.recent_count) : 4,
    days:horizons.includes(config.upcoming_days) ? Number(config.upcoming_days) : 7,
  };
}

export function displaySettings(snapshot) {
  return {show_art:snapshot?.display_settings?.show_art===true};
}

const validZone=zone=>{
  if(typeof zone!=='string' || !zone.trim() || zone.length>64) return false;
  try {new Intl.DateTimeFormat('en-US',{timeZone:zone.trim()}).format();return true;} catch {return false;}
};
export const timezoneOr=(zone,fallback='Europe/Zurich')=>validZone(zone) ? zone.trim() : fallback;
// The background refresh runs without a render, so remember the host's last timezone.
export const hostState=createStateFile(process.env.DAYFRAME_SITE_STATE,'media-cache.json',{maxBytes:3_000_000});
