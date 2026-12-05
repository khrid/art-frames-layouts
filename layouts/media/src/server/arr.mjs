import http from 'node:http';
import https from 'node:https';

// Sonarr and Radarr (API v3, also served by v4 and v5). They usually run on the home network, so
// unlike the other layouts this one may reach private addresses — but only the two addresses saved
// in its settings, never a redirect elsewhere. The API key goes in a header, never in a URL.
export class ArrError extends Error {
  constructor(code) { super('Media service unavailable'); this.code=code; }
}

export function request(base,apiKey,path,{limit=5_000_000,timeoutMs=10000,accept='application/json'}={}) {
  const url=new URL(base+path);
  const client=url.protocol==='https:' ? https : http;
  return new Promise((resolve,reject)=>{
    const req=client.get(url,{headers:{'X-Api-Key':apiKey,Accept:accept,'User-Agent':'ArtFrames-Media/0.1'},timeout:timeoutMs},res=>{
      if (res.statusCode===401 || res.statusCode===403) { res.resume(); return reject(new ArrError('unauthorized')); }
      if (res.statusCode!==200) { res.resume(); return reject(new ArrError(res.statusCode>=300 && res.statusCode<400 ? 'redirect' : 'http')); }
      const parts=[];let size=0;
      res.on('data',chunk=>{ size+=chunk.length; if (size>limit) { req.destroy(); reject(new ArrError('too-large')); } else parts.push(chunk); });
      res.on('end',()=>resolve({type:res.headers['content-type'] || '',body:Buffer.concat(parts)}));
      res.on('error',()=>reject(new ArrError('network')));
    });
    req.on('timeout',()=>{ req.destroy(); reject(new ArrError('timeout')); });
    req.on('error',error=>reject(error instanceof ArrError ? error : new ArrError('network')));
  });
}

export async function json(base,apiKey,path,options={}) {
  const {body}=await request(base,apiKey,path,options);
  try { return JSON.parse(body.toString('utf8')); } catch { throw new ArrError('invalid'); }
}

// A poster as a data: URL. The renderer has no network, so the page carries the image itself.
export async function poster(base,apiKey,id) {
  if (!Number.isSafeInteger(id) || id<=0) return null;
  try {
    const {type,body}=await request(base,apiKey,`/api/v3/mediacover/${id}/poster-250.jpg`,{limit:1_500_000,accept:'image/*'});
    if (!/^image\/(jpeg|png|webp)/.test(type) || !body.length) return null;
    return `data:${type.split(';')[0]};base64,${body.toString('base64')}`;
  } catch { return null; }
}

const text=(value,max=140)=>typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,max) : '';
const iso=value=>typeof value==='string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const pad=n=>String(n).padStart(2,'0');
const episodeCode=(season,episode)=>Number.isInteger(season) && Number.isInteger(episode) ? `S${pad(season)}E${pad(episode)}` : '';

// Imported episodes (history event 3: downloadFolderImported), newest first.
export function sonarrRecent(data) {
  return (Array.isArray(data?.records) ? data.records : []).map(row=>({
    kind:'episode', source:'sonarr', poster:row.series?.id ?? row.seriesId ?? null,
    title:text(row.series?.title) || 'Série', detail:[episodeCode(row.episode?.seasonNumber,row.episode?.episodeNumber),text(row.episode?.title,80)].filter(Boolean).join(' · '),
    at:iso(row.date), quality:text(row.quality?.quality?.name,24),
  })).filter(item=>item.at);
}
export function radarrRecent(data) {
  return (Array.isArray(data?.records) ? data.records : []).map(row=>({
    kind:'movie', source:'radarr', poster:row.movie?.id ?? row.movieId ?? null,
    title:text(row.movie?.title) || 'Film', detail:Number.isInteger(row.movie?.year) ? String(row.movie.year) : '',
    at:iso(row.date), quality:text(row.quality?.quality?.name,24),
  })).filter(item=>item.at);
}
export function sonarrUpcoming(data) {
  return (Array.isArray(data) ? data : []).map(row=>({
    kind:'episode', source:'sonarr', poster:row.series?.id ?? row.seriesId ?? null,
    title:text(row.series?.title) || 'Série', detail:[episodeCode(row.seasonNumber,row.episodeNumber),text(row.title,80)].filter(Boolean).join(' · '),
    at:iso(row.airDateUtc), ready:row.hasFile===true,
  })).filter(item=>item.at);
}
export function radarrUpcoming(data,{from,to}) {
  const rows=[];
  for (const row of Array.isArray(data) ? data : []) {
    // A film can come out in cinemas, digitally and on disc: keep the dates inside the window.
    for (const [field,label] of [['inCinemas','Au cinéma'],['digitalRelease','En numérique'],['physicalRelease','En DVD/Blu-ray']]) {
      const at=iso(row[field]);
      if (at && at>=from && at<=to) rows.push({kind:'movie',source:'radarr',poster:row.id ?? null,title:text(row.title) || 'Film',detail:label,at,ready:row.hasFile===true});
    }
  }
  return rows;
}

// Everything the screen shows, from every service. A failed service keeps its error code.
export async function fetchMedia(settings,{now=new Date(),fetchJson=json,fetchPoster=poster}={}) {
  const from=now.toISOString(),to=new Date(now.valueOf()+settings.days*86400000).toISOString();
  const result={recent:[],upcoming:[],errors:{},posters:{}};
  await Promise.all(settings.services.map(async service=>{
    const sonarr=service.kind==='sonarr';
    const historyPath='/api/v3/history?page=1&pageSize=30&sortKey=date&sortDirection=descending&eventType=3'+(sonarr ? '&includeSeries=true&includeEpisode=true' : '&includeMovie=true');
    const calendarPath=`/api/v3/calendar?start=${encodeURIComponent(from)}&end=${encodeURIComponent(to)}`+(sonarr ? '&includeSeries=true' : '');
    try {
      const [history,calendar]=await Promise.all([fetchJson(service.url,service.key,historyPath),fetchJson(service.url,service.key,calendarPath)]);
      const tag=item=>({...item,source:service.id});
      result.recent.push(...(sonarr ? sonarrRecent(history) : radarrRecent(history)).map(tag));
      result.upcoming.push(...(sonarr ? sonarrUpcoming(calendar) : radarrUpcoming(calendar,{from,to})).map(tag));
    } catch (error) { result.errors[service.name]=error?.code || 'network'; }
  }));
  result.recent.sort((a,b)=>b.at.localeCompare(a.at));
  result.upcoming.sort((a,b)=>a.at.localeCompare(b.at));
  result.recent=result.recent.slice(0,16);
  result.upcoming=result.upcoming.slice(0,24);
  // Posters for what the screen can show, each once.
  const byId=Object.fromEntries(settings.services.map(service=>[service.id,service]));
  const wanted=new Map();
  for (const item of [...result.recent.slice(0,8),...result.upcoming.slice(0,12)]) {
    const service=byId[item.source];
    if (service && item.poster!=null) wanted.set(`${item.source}:${item.poster}`,[service,item.poster]);
  }
  await Promise.all([...wanted].map(async([key,[service,id]])=>{ const image=await fetchPoster(service.url,service.key,id); if (image) result.posters[key]=image; }));
  return result;
}

const checkWords={
  unauthorized:'clé API refusée',timeout:'pas de réponse dans les 8 secondes',network:'injoignable (adresse ou port faux, ou service arrêté)',
  http:'le service a répondu par une erreur',redirect:'redirection refusée : utilise l’adresse finale',invalid:'réponse illisible : est-ce bien Sonarr ou Radarr ?','too-large':'réponse trop grande',
};
// The Test button of the layout page: one line per service, with the saved settings.
export async function checkServices(config,settings,{fetchJson=json,serviceOf=()=>null}={}) {
  const rows=Array.isArray(config.services) ? config.services.slice(0,4) : [];
  // In parallel, 8 seconds each: the host waits 20 seconds for the whole answer.
  return Promise.all(rows.map(async row=>{
    const name=(typeof row?.name==='string' && row.name.trim()) || row?.kind || 'Service';
    const service=settings.services.find(item=>item.id===row?.id) || serviceOf(row);
    if (!service) return {name,ok:false,detail:'réglage incomplet : type, adresse (http://…) et clé API de 32 caractères'};
    try {
      const status=await fetchJson(service.url,service.key,'/api/v3/system/status',{timeoutMs:8000,limit:200_000});
      const app=typeof status?.appName==='string' ? status.appName : '';
      const expected=service.kind==='sonarr' ? 'Sonarr' : 'Radarr';
      if (app && app!==expected) return {name,ok:false,detail:`cette adresse est un ${app}, pas un ${expected}`};
      return {name,ok:true,detail:`connecté${status?.version ? `, version ${String(status.version).slice(0,20)}` : ''}`};
    } catch (error) { return {name,ok:false,detail:checkWords[error?.code] || 'injoignable'}; }
  }));
}
