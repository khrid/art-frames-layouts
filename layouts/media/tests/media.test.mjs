import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fetchMedia,sonarrRecent,radarrUpcoming,checkServices} from '../src/server/arr.mjs';
import {mediaSettings,baseUrl} from '../src/server/settings.mjs';
import {buildMedia,when} from '../src/server/page.mjs';

const KEY='0123456789abcdef0123456789abcdef';

test('settings keep only complete services, with safe addresses',()=>{
  const settings=mediaSettings({services:[
    {id:'a',kind:'Sonarr',url:'http://192.168.20.200:8989/',key:KEY},
    {id:'b',kind:'Radarr',url:'http://user:pw@nas:7878',key:KEY},
    {id:'c',kind:'Radarr',url:'http://nas:7878',key:''},
    {id:'d',kind:'Jellyfin',url:'http://nas:8096',key:KEY},
  ]});
  assert.deepEqual(settings.services.map(item=>[item.id,item.kind,item.url]),[['a','sonarr','http://192.168.20.200:8989']]);
  assert.equal(settings.count,4);
  assert.equal(baseUrl('file:///etc/passwd'),'');
  assert.equal(baseUrl('http://nas/sonarr/?x=1'),'');
  assert.equal(baseUrl('https://nas.example/sonarr/'),'https://nas.example/sonarr');
});

test('imports and releases become short items',()=>{
  const [item]=sonarrRecent({records:[{date:'2026-12-04T17:00:00Z',series:{id:3,title:'Severance'},episode:{seasonNumber:2,episodeNumber:10,title:'Cold Harbor'},quality:{quality:{name:'WEBDL-2160p'}}}]});
  assert.deepEqual([item.title,item.detail,item.quality,item.poster],['Severance','S02E10 · Cold Harbor','WEBDL-2160p',3]);
  const films=radarrUpcoming([{id:8,title:'Avatar',inCinemas:'2026-12-17T00:00:00Z',digitalRelease:'2027-03-01T00:00:00Z'}],{from:'2026-12-04T00:00:00.000Z',to:'2026-12-20T00:00:00.000Z'});
  assert.deepEqual(films.map(item=>item.detail),['Au cinéma']);
});

test('one failing service does not hide the other, and posters come once each',async()=>{
  const settings=mediaSettings({services:[{id:'s',kind:'Sonarr',url:'http://nas:8989',key:KEY},{id:'r',kind:'Radarr',url:'http://nas:7878',key:KEY}]});
  const posters=[];
  const value=await fetchMedia(settings,{now:new Date('2026-12-04T18:00:00Z'),
    fetchJson:async(base,key,path)=>{
      assert.equal(key,KEY);
      if (base.endsWith(':7878')) throw Object.assign(new Error('x'),{code:'unauthorized'});
      return path.includes('/history') ? {records:[{date:'2026-12-04T17:00:00Z',series:{id:1,title:'A'},episode:{seasonNumber:1,episodeNumber:1}},{date:'2026-12-04T16:00:00Z',series:{id:1,title:'A'},episode:{seasonNumber:1,episodeNumber:2}}]} : [];
    },
    fetchPoster:async(base,key,id)=>{posters.push(id);return 'data:image/jpeg;base64,AA==';}});
  assert.deepEqual(value.errors,{Radarr:'unauthorized'});
  assert.equal(value.recent.length,2);
  assert.deepEqual(posters,[1]);
});

test('the page says what to set up, and lists items with French dates',()=>{
  assert.match(buildMedia({value:null},mediaSettings({}),{now:new Date(),timezone:'Europe/Zurich'}).message.title,/Aucun service/);
  const now=new Date('2026-12-04T18:30:00Z');
  assert.equal(when('2026-12-04T20:00:00Z',now,'Europe/Zurich'),'Aujourd’hui 21:00');
  assert.equal(when('2026-12-05T05:00:00Z',now,'Europe/Zurich'),'Demain 06:00');
  assert.match(when('2026-12-09T19:00:00Z',now,'Europe/Zurich'),/^Mercredi 9 déc/);
});

test('the connection test says what is wrong with each service',async()=>{
  const config={services:[
    {id:'s',kind:'Sonarr',url:'http://nas:8989',key:KEY},
    {id:'r',kind:'Radarr',url:'http://nas:8989',key:KEY},
    {id:'x',kind:'Radarr',name:'Radarr 4K',url:'http://nas:7879',key:'short'},
    {id:'b',kind:'Sonarr',name:'Vieux',url:'http://nas:9000',key:KEY},
  ]};
  const results=await checkServices(config,mediaSettings(config),{fetchJson:async(base)=>{
    if (base.endsWith(':9000')) throw Object.assign(new Error('x'),{code:'unauthorized'});
    return {appName:'Sonarr',version:'4.0.10.2544'};
  }});
  assert.deepEqual(results.map(item=>[item.name,item.ok]),[['Sonarr',true],['Radarr',false],['Radarr 4K',false],['Vieux',false]]);
  assert.match(results[0].detail,/version 4\.0\.10/);
  assert.match(results[1].detail,/est un Sonarr, pas un Radarr/);
  assert.match(results[2].detail,/incomplet/);
  assert.match(results[3].detail,/clé API refusée/);
});

test('Plex adds recent items and what is playing; SABnzbd its queue; duplicates show once',async()=>{
  const settings=mediaSettings({services:[
    {id:'s',kind:'Sonarr',url:'http://nas:8989',key:KEY},
    {id:'p',kind:'Plex',url:'http://nas:32400',key:'abcDEF-123_xyz'},
    {id:'z',kind:'SABnzbd',url:'http://nas:8080',key:KEY},
  ]});
  assert.deepEqual(settings.services.map(item=>item.kind),['sonarr','plex','sabnzbd']);
  const calls=[];
  const value=await fetchMedia(settings,{now:new Date('2026-12-04T18:00:00Z'),
    fetchJson:async(base,key,path,options={})=>{
      calls.push([base,path,options.header]);
      if (base.endsWith(':8989')) return path.includes('/history') ? {records:[{date:'2026-12-04T17:00:00Z',series:{id:1,title:'Severance'},episode:{seasonNumber:2,episodeNumber:10}}]} : [];
      if (path.startsWith('/library/recentlyAdded')) return {MediaContainer:{Metadata:[
        {type:'episode',grandparentTitle:'Severance',parentIndex:2,index:10,addedAt:1764867000,grandparentThumb:'/library/metadata/9/thumb/1'},
        {type:'movie',title:'Dune',year:2024,addedAt:1764860000,thumb:'/library/metadata/7/thumb/2'}]}};
      if (path==='/status/sessions') return {MediaContainer:{Metadata:[{type:'movie',title:'Dune',User:{title:'Emily'},viewOffset:30,duration:100,Player:{state:'playing'}}]}};
      return {queue:{speed:'92.4 M',slots:[{filename:'The.Bear.S04E02',percentage:'63',timeleft:'0:00:41'}]}};
    },
    fetchPoster:async()=>null});
  assert.deepEqual(value.recent.map(item=>[item.title,item.source]),[['Severance','s'],['Dune','p']]);
  assert.deepEqual(value.playing.map(item=>[item.title,item.who,item.percent]),[['Dune','Emily',30]]);
  assert.equal(value.downloads[0].items[0].percent,63);
  assert.ok(calls.some(([base,path,header])=>base.endsWith(':32400') && header==='X-Plex-Token'));
  assert.ok(calls.some(([base,path,header])=>base.endsWith(':8080') && header===null && path.includes('apikey=')));
});
