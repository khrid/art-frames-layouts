// Development fixtures: the screen with sample shows and films, no network.
import {createMediaCache} from './cache.mjs';

export const sampleConfig={services:[{id:'sonarr',kind:'Sonarr',url:'http://nas.local:8989',key:'0123456789abcdef0123456789abcdef'},{id:'radarr',kind:'Radarr',url:'http://nas.local:7878',key:'0123456789abcdef0123456789abcdef'}],recent_count:'6',upcoming_days:'7'};

export function sampleValue(now) {
  const at=hours=>new Date(now.valueOf()+hours*3600000).toISOString();
  return {
    recent:[
      {kind:'episode',source:'sonarr',poster:1,title:'Slow Horses',detail:'S05E03 · Hello Goodbye',at:at(-1),quality:'WEBDL-1080p'},
      {kind:'movie',source:'radarr',poster:2,title:'Le Comte de Monte-Cristo',detail:'2024',at:at(-5),quality:'Bluray-1080p'},
      {kind:'episode',source:'sonarr',poster:3,title:'Severance',detail:'S02E10 · Cold Harbor',at:at(-26),quality:'WEBDL-2160p'},
      {kind:'movie',source:'radarr',poster:4,title:'Dune : Deuxième partie',detail:'2024',at:at(-50),quality:'Bluray-2160p'},
      {kind:'episode',source:'sonarr',poster:5,title:'The Bear',detail:'S04E01 · Groundhog',at:at(-80),quality:'WEBDL-1080p'},
      {kind:'movie',source:'radarr',poster:6,title:'Anatomie d’une chute',detail:'2023',at:at(-120),quality:'Bluray-1080p'},
    ],
    upcoming:[
      {kind:'episode',source:'sonarr',poster:1,title:'Slow Horses',detail:'S05E04 · Scars',at:at(3),ready:false},
      {kind:'episode',source:'sonarr',poster:7,title:'Pluribus',detail:'S01E06',at:at(26),ready:false},
      {kind:'movie',source:'radarr',poster:8,title:'Avatar : De feu et de cendres',detail:'Au cinéma',at:at(120),ready:false},
    ],
    playing:[{title:'Slow Horses S05E02',who:'Emily',percent:42,paused:false,source:'Plex'}],
    downloads:[{source:'SABnzbd',speed:'92.4 M',paused:false,items:[{title:'The.Bear.S04E02.1080p.WEB.h264',percent:63,left:'0:00:41'}]}],
    errors:{},posters:{},
  };
}

export function sampleCache(now) {
  const value=sampleValue(now);
  return createMediaCache({state:{load:async()=>null,save:async()=>{}},fetch:async()=>value,clock:()=>now.valueOf()});
}
