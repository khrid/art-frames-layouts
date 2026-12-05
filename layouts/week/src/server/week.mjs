// Fork: the family week. One column per day, from the same calendars as the Morning dashboard.
import {ProviderError} from './fetch.mjs';
import {calendarCache,cacheKey} from './calendar-cache.mjs';
import {calendarParser,parsed} from './calendar-parser.mjs';
import {localDate,weekDays,syncDay} from './dates.mjs';
import {calendarFeeds,calendarSchedule,calendarTimezone,hostTimezone,weekSettings,displaySettings} from './settings.mjs';

const wait=async(pending,deadline,limit=1500)=>{
  let timer;
  try {await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(resolve,Math.min(limit,Math.max(1,deadline-Date.now())));})]);}
  finally {clearTimeout(timer);}
};

// The same steps as the Morning dashboard's calendar(): saved export first, background refresh.
export async function calendar(url,days,timezone,name,color,now,{deadline=Date.now()+17000,refreshMs=86400000,timeoutMs=90000,syncAt='03:00',cache=calendarCache,parser=calendarParser}={}) {
  if(deadline<=Date.now()) throw new ProviderError('timeout');
  const options={feed:cacheKey(url),days,timezone,name,color,now};
  const feed=cache.get(url,{refreshMs,timeoutMs,refreshKey:refreshMs===86400000 ? syncDay(new Date(now),timezone,syncAt) : null,validate:text=>parsed(parser,text,options)});
  if(!feed.text && feed.pending && !feed.error) await wait(feed.pending,deadline,3000);
  if(!feed.text) throw feed.error || (feed.pending ? new ProviderError('syncing') : new ProviderError());
  const state=parser.get(feed.text,options);
  let value=state.value;
  if(!value && state.pending && !state.error) {
    value=parser.latest(options.feed,options);
    if(!value) {await wait(state.pending,deadline);value=state.value;}
  }
  if(!value) throw state.error || new ProviderError('syncing');
  return value;
}

const BIRTHDAY=/anniv|birthday|geburtstag|compleanno/i;
const chip=hex=>{const value=/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#af2842';return `rgba(${[1,3,5].map(at=>parseInt(value.slice(at,at+2),16)).join(', ')}, .55)`;};
const clean=(value,max)=>String(value ?? '').replace(/\s+/g,' ').trim().slice(0,max);

// The TV renderer runs no script, so each column is fitted here, in the page's `u` units (see index.astro).
export const FIT={height:38.5,allDay:2.05,eventPad:.95,line:1.3,charsPerLine:{5:28,7:19}};
const titleLines=(title,count)=>Math.min(2,Math.max(1,Math.ceil(title.length/(FIT.charsPerLine[count] || 19))));

export function fitDay(allDay,timed,count) {
  let used=0;
  const shownAllDay=[],shown=[];
  const room=height=>used+height<=FIT.height-(FIT.line+.4); // keep a line for "+N"
  for(const event of allDay) {
    const height=event.birthday && event.title.length>(FIT.charsPerLine[count] || 19)-3 ? FIT.allDay+FIT.line : FIT.allDay;
    if(!room(height)) break;
    used+=height;shownAllDay.push(event);
  }
  for(const event of timed) {
    const height=FIT.eventPad+FIT.line*(1+titleLines(event.title,count));
    if(!room(height)) break;
    used+=height;shown.push(event);
  }
  return {allDay:shownAllDay,events:shown,more:allDay.length+timed.length-shownAllDay.length-shown.length};
}

const dayLabel=(date,timezone)=>{
  const at=new Date(date+'T12:00:00Z');
  const format=options=>new Intl.DateTimeFormat('fr-CH',{timeZone:'UTC',...options}).format(at);
  return {name:format({weekday:'long'}),number:format({day:'numeric'}),month:format({month:'short'})};
};

export function heading(days) {
  const first=new Date(days[0]+'T12:00:00Z'),last=new Date(days.at(-1)+'T12:00:00Z');
  const day=value=>value.getUTCDate()===1 ? '1er' : String(value.getUTCDate());
  const month=value=>new Intl.DateTimeFormat('fr-CH',{timeZone:'UTC',month:'long'}).format(value);
  return first.getUTCMonth()===last.getUTCMonth()
    ? `Du ${day(first)} au ${day(last)} ${month(last)}`
    : `Du ${day(first)} ${month(first)} au ${day(last)} ${month(last)}`;
}

export async function week(snapshot,config,{deferWhenSyncing=false,fetchCalendar=calendar}={}) {
  const {art,...rest}=snapshot;
  const {show_art}=displaySettings(snapshot);
  const image=show_art && typeof art?.image==='string' && /^(?:\/(?!\/)|http:\/\/dayframe\.local\/|data:image\/jpeg;base64,)/.test(art.image) ? {image:art.image} : null;
  const now=new Date(snapshot.now),timezone=calendarTimezone(config,snapshot.timezone);
  void hostTimezone.set(snapshot.timezone);
  const today=localDate(now,timezone);
  const options=weekSettings(config);
  const days=weekDays(today,options);
  const feeds=calendarFeeds(config),schedule=calendarSchedule(config);
  const events=Object.fromEntries(days.map(value=>[value,[]]));
  const calendars=[],errors=[];
  let syncing=false;
  const deadline=Date.now()+17000;
  await Promise.all(feeds.map(async(feed,index)=>{
    const name=clean(feed.title,60);
    const color=feed.color;
    try {
      const found=await fetchCalendar(feed.url,days,timezone,name,color,now.toISOString(),{deadline,...schedule});
      calendars[index]={name:clean(found.name || name,60) || `Agenda ${index+1}`,color};
      for(const value of days) events[value].push(...(found.events?.[value] || []).map(event=>({...event,color})));
    } catch(error) {
      if(error?.code==='syncing') syncing=true;
      else errors.push(name ? `L’agenda ${name} est indisponible.` : `L’agenda ${index+1} est indisponible.`);
      calendars[index]={name:name || `Agenda ${index+1}`,color};
    }
  }));
  const base={...rest,art:image,week:null};
  if(deferWhenSyncing && syncing) return {...base,syncing:true};
  const columns=days.map(date=>{
    const items=events[date].map(event=>({
      title:clean(event.title,160) || 'Sans titre',color:event.color,chip:chip(event.color),allDay:Boolean(event.all_day),
      time:event.all_day ? '' : String(event.time || '').slice(0,5),
      startsAt:Date.parse(event.starts_at) || 0,past:!event.all_day && Date.parse(event.ends_at)<now.valueOf(),
      birthday:BIRTHDAY.test(String(event.title || '')),
    }));
    const allDay=items.filter(item=>item.allDay).sort((a,b)=>Number(b.birthday)-Number(a.birthday) || a.title.localeCompare(b.title,'fr'));
    const timed=items.filter(item=>!item.allDay).sort((a,b)=>a.startsAt-b.startsAt || a.title.localeCompare(b.title,'fr'));
    const weekday=new Date(date+'T12:00:00Z').getUTCDay();
    return {date,...dayLabel(date,timezone),today:date===today,past:date<today,weekend:weekday===0 || weekday===6,...fitDay(allDay,timed,days.length),empty:!items.length};
  });
  const legend=calendars.filter(Boolean).filter((item,index,list)=>list.findIndex(other=>other.name===item.name)===index);
  return {...base,week:{
    heading:heading(days),columns,legend:legend.length>1 ? legend : [],errors,syncing,
    connected:feeds.length>0,source:config.calendar_source || 'own',
  }};
}
