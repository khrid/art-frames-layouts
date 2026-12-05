import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {weekDays} from '../src/server/dates.mjs';
import {settings,weekSettings} from '../src/server/settings.mjs';
import {week,heading,fitDay} from '../src/server/week.mjs';

test('the week starts today or on Monday', () => {
  assert.deepEqual(weekDays('2026-12-05'),['2026-12-05','2026-12-06','2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-11']);
  assert.deepEqual(weekDays('2026-12-05',{fromMonday:true,count:5}),['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04']);
  assert.deepEqual(weekSettings({start:'Lundi',days:'5 jours'}),{fromMonday:true,count:5});
  assert.deepEqual(weekSettings({}),{fromMonday:false,count:7});
});

test('the heading reads as French', () => {
  assert.equal(heading(['2026-12-05','2026-12-11']),'Du 5 au 11 décembre');
  assert.equal(heading(['2026-11-30','2026-12-06']),'Du 30 novembre au 6 décembre');
  assert.equal(heading(['2027-01-01','2027-01-07']),'Du 1er au 7 janvier');
});

test('a full day keeps to its column and counts the rest', () => {
  const timed=Array.from({length:30},(_,index)=>({title:`Rendez-vous ${index}`}));
  const fitted=fitDay([{title:'Congé'}],timed,7);
  assert.equal(fitted.allDay.length,1);
  assert.ok(fitted.events.length>=6 && fitted.events.length<15);
  assert.equal(fitted.more,30-fitted.events.length);
});

test('with no calendars of its own, the view borrows the Morning dashboard calendars', async () => {
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'week-'));
  const own=path.join(folder,'own.json'),morning=path.join(folder,'morning.json');
  await fs.writeFile(own,JSON.stringify({start:'Lundi'}));
  await fs.writeFile(morning,JSON.stringify({calendars:[{title:'Famille',url:'https://calendar.google.com/a.ics',color:'#8850a8'}],calendar_refresh:'Hourly',city:'Martigny'}));
  const merged=await settings({own,morning});
  assert.equal(merged.calendar_source,'morning');
  assert.equal(merged.calendars[0].title,'Famille');
  assert.equal(merged.calendar_refresh,'Hourly');
  assert.equal(merged.city,undefined);
  assert.equal(merged.start,'Lundi');
  await fs.writeFile(own,JSON.stringify({calendars:[{title:'Perso',url:'https://calendar.google.com/b.ics'}]}));
  const mine=await settings({own,morning});
  assert.equal(mine.calendar_source,'own');
  assert.deepEqual(mine.calendars.map(item=>item.title),['Perso']);
  assert.equal((await settings({own:path.join(folder,'none.json'),morning:path.join(folder,'none.json')})).calendar_source,'none');
});

test('the week sorts each day, dims what is over and shows birthdays first', async () => {
  const snapshot={now:'2026-12-05T10:00:00+01:00',timezone:'Europe/Zurich',art:{image:'/art.jpg'},display_settings:{show_art:true}};
  const config={calendars:[{title:'Famille',url:'https://calendar.google.com/a.ics',color:'#8850a8'},{title:'École',url:'https://calendar.google.com/b.ics',color:'#2f7d6b'}]};
  const fetchCalendar=async(url,days)=>({name:'',events:url.endsWith('a.ics') ? {
    [days[0]]:[
      {all_day:false,time:'18:30 – 19:30',title:'Piscine',starts_at:'2026-12-05T17:30:00Z',ends_at:'2026-12-05T18:30:00Z'},
      {all_day:false,time:'07:45 – 08:15',title:'Crèche',starts_at:'2026-12-05T06:45:00Z',ends_at:'2026-12-05T07:15:00Z'},
      {all_day:true,time:'All day',title:'Repas de Noël',starts_at:'2026-12-05T00:00:00Z',ends_at:'2026-12-06T00:00:00Z'},
      {all_day:true,time:'All day',title:'Anniversaire de Mamie',starts_at:'2026-12-05T00:00:00Z',ends_at:'2026-12-06T00:00:00Z'},
    ]} : {}});
  const page=await week(snapshot,config,{fetchCalendar});
  const today=page.week.columns[0];
  assert.equal(page.week.columns.length,7);
  assert.equal(today.today,true);
  assert.equal(today.name,'samedi');
  assert.equal(today.weekend,true);
  assert.deepEqual(today.allDay.map(item=>item.title),['Anniversaire de Mamie','Repas de Noël']);
  assert.equal(today.allDay[0].birthday,true);
  assert.deepEqual(today.events.map(item=>[item.time,item.title,item.past]),[['07:45','Crèche',true],['18:30','Piscine',false]]);
  assert.equal(today.allDay[1].chip,'rgba(136, 80, 168, .55)');
  assert.equal(page.week.columns[1].empty,true);
  assert.deepEqual(page.week.legend.map(item=>item.name),['Famille','École']);
  assert.deepEqual(page.art,{image:'/art.jpg'});
});

test('a calendar that fails is named, one still syncing asks to wait', async () => {
  const snapshot={now:'2026-12-05T10:00:00+01:00',timezone:'Europe/Zurich',display_settings:{show_art:false},art:{image:'/art.jpg'}};
  const config={calendars:[{title:'Famille',url:'https://calendar.google.com/a.ics'}]};
  const broken=await week(snapshot,config,{fetchCalendar:async()=>{throw Object.assign(new Error('x'),{code:'not-found'});}});
  assert.deepEqual(broken.week.errors,['L’agenda Famille est indisponible.']);
  assert.equal(broken.art,null);
  const syncing=await week(snapshot,config,{deferWhenSyncing:true,fetchCalendar:async()=>{throw Object.assign(new Error('x'),{code:'syncing'});}});
  assert.equal(syncing.syncing,true);
  const none=await week(snapshot,{},{});
  assert.equal(none.week.connected,false);
});
