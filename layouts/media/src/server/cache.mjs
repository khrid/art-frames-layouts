import {fetchMedia} from './arr.mjs';
import {readConfig,mediaSettings,hostState} from './settings.mjs';

// The last answer of Sonarr and Radarr, kept in memory and in the state folder so a restart
// still shows something. The background refresh runs every few minutes; a render only reads.
const refreshMs=5*60000;
const signature=settings=>JSON.stringify([settings.services.map(item=>[item.id,item.url,item.key.slice(-4)]),settings.days]);

export function createMediaCache({state=hostState,fetch=fetchMedia,clock=()=>Date.now()}={}) {
  let entry=null,loaded=null,running=null;
  const load=()=>loaded ||= state.load().then(value=>{ if (!entry && value?.version===1) entry=value; },()=>{});
  return {
    async refresh(settings) {
      await load();
      if (running) return running;
      running=(async()=>{
        try {
          const value=await fetch(settings,{now:new Date(clock())});
          // A service that failed keeps its last good items.
          if (entry?.signature===signature(settings)) {
            const failed=settings.services.filter(item=>Object.hasOwn(value.errors,item.name)).map(item=>item.id);
            for (const source of failed) {
              value.recent.push(...entry.value.recent.filter(item=>item.source===source));
              value.upcoming.push(...entry.value.upcoming.filter(item=>item.source===source));
              for (const [key,image] of Object.entries(entry.value.posters)) if (key.startsWith(source+':')) value.posters[key] ??= image;
            }
            value.recent.sort((a,b)=>b.at.localeCompare(a.at));
            value.upcoming.sort((a,b)=>a.at.localeCompare(b.at));
          }
          entry={version:1,signature:signature(settings),at:clock(),value};
          await state.save(entry);
        } finally { running=null; }
      })();
      return running;
    },
    async read(settings,{waitMs=3000}={}) {
      await load();
      if (!settings.services.length) return {value:null,at:null};
      if (entry?.signature!==signature(settings)) {
        const pending=this.refresh(settings).catch(()=>{});
        await Promise.race([pending,new Promise(resolve=>setTimeout(resolve,waitMs))]);
      }
      return entry?.signature===signature(settings) ? {value:entry.value,at:entry.at} : {value:null,at:null,loading:true};
    },
  };
}
export const mediaCache=createMediaCache();

export function startMediaRefresh({cache=mediaCache,loadConfig=readConfig,intervalMs=refreshMs}={}) {
  const tick=async()=>{
    try {
      const settings=mediaSettings(await loadConfig());
      if (settings.services.length) await cache.refresh(settings);
    } catch { console.warn('Media background refresh could not complete'); }
  };
  void tick();
  return setInterval(tick,intervalMs);
}
