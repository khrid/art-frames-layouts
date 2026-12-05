import {mediaCache} from './cache.mjs';
import {mediaSettings,displaySettings,timezoneOr} from './settings.mjs';

const problems={
  unauthorized:'clé API refusée',timeout:'pas de réponse à temps',network:'injoignable',
  http:'erreur du service',redirect:'redirection refusée',invalid:'réponse illisible','too-large':'réponse trop grande',
};

export function ago(then,now) {
  const minutes=Math.floor((now-then)/60000);
  if (!Number.isFinite(minutes)) return '';
  if (minutes<1) return 'à l’instant';
  if (minutes<60) return `il y a ${minutes} min`;
  const hours=Math.floor(minutes/60);
  if (hours<24) return `il y a ${hours} h`;
  const days=Math.floor(hours/24);
  return days===1 ? 'hier' : `il y a ${days} jours`;
}

// "Aujourd'hui 21:00", "Demain 06:00", "Mercredi 9 déc."
export function when(iso,now,timezone) {
  const at=new Date(iso);
  const day=date=>new Intl.DateTimeFormat('fr-CH',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  const clock=new Intl.DateTimeFormat('fr-CH',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(at);
  if (day(at)===day(now)) return `Aujourd’hui ${clock}`;
  if (day(at)===day(new Date(now.valueOf()+86400000))) return `Demain ${clock}`;
  const label=new Intl.DateTimeFormat('fr-CH',{timeZone:timezone,weekday:'long',day:'numeric',month:'short'}).format(at);
  return label.charAt(0).toUpperCase()+label.slice(1);
}

export function buildMedia(read,settings,{now,timezone}) {
  if (!settings.services.length) {
    return {message:{title:'Aucun service configuré',detail:'Ajoute Sonarr ou Radarr (adresse et clé API) dans les réglages de cette vue.'}};
  }
  if (!read.value) return {message:{title:read.loading ? 'Chargement…' : 'Médias indisponibles',detail:read.loading ? 'Sonarr et Radarr répondent dans un instant.' : 'Sonarr et Radarr n’ont pas répondu.'}};
  const time=now.valueOf();
  const poster=item=>read.value.posters[`${item.source}:${item.poster}`] || null;
  const recent=read.value.recent.slice(0,settings.count).map(item=>({...item,image:poster(item),age:ago(Date.parse(item.at),time)}));
  const upcoming=read.value.upcoming.filter(item=>Date.parse(item.at)>=time-3*3600000).slice(0,8)
    .map(item=>({...item,image:poster(item),when:when(item.at,now,timezone)}));
  const errors=Object.entries(read.value.errors || {}).map(([name,code])=>`${name} : ${problems[code] || 'indisponible'}`);
  // Plex and SABnzbd: what is playing and downloading right now (only from the last refresh).
  const fresh=read.at && time-read.at<15*60000;
  const playing=fresh ? (read.value.playing || []).map(item=>({...item,line:[item.title,item.who && `par ${item.who}`,Number.isFinite(item.percent) && `${item.percent} %`,item.paused && 'en pause'].filter(Boolean).join(' · ')})) : [];
  const downloads=fresh ? (read.value.downloads || []).flatMap(queue=>queue.items.map(item=>({...item,line:[item.title,Number.isFinite(item.percent) && `${item.percent} %`,queue.paused ? 'en pause' : item.left && item.left!=='0:00:00' && `reste ${item.left}`].filter(Boolean).join(' · ')}))).slice(0,3) : [];
  return {recent,upcoming,playing,downloads,errors,updated:read.at && time-read.at>20*60000 ? `Mis à jour ${ago(read.at,time)}` : ''};
}

export function presentPage(snapshot,media) {
  const {art,...rest}=snapshot;
  const {show_art}=displaySettings(snapshot);
  const image=show_art && typeof art?.image==='string' && /^(?:\/(?!\/)|http:\/\/dayframe\.local\/)/.test(art.image) ? {image:art.image} : null;
  return {...rest,media,art:image};
}

export async function mediaPage(snapshot,config,{cache=mediaCache,waitMs=3000}={}) {
  const parsed=new Date(snapshot.now);
  const now=Number.isFinite(parsed.valueOf()) ? parsed : new Date();
  const timezone=timezoneOr(snapshot.timezone);
  const settings=mediaSettings(config);
  const read=await cache.read(settings,{waitMs});
  return presentPage({...snapshot,timezone},buildMedia(read,settings,{now,timezone}));
}
