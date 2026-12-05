import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';

// The built server: Morning calendars borrowed read-only, private links never in the page.
test('the production server renders the week from the Morning dashboard calendars', async()=>{
  const directory=await fs.mkdtemp('/tmp/art-frames-week-');
  const socket=path.join(directory,'site.sock'),own=path.join(directory,'config.json'),morning=path.join(directory,'morning.json');
  await fs.writeFile(own,JSON.stringify({start:'Lundi'}));
  await fs.writeFile(morning,JSON.stringify({calendars:[{title:'Famille',url:'https://127.0.0.1/SYNTHETIC-PRIVATE-FEED',color:'#8850a8'}]}));
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DAYFRAME_SITE_SOCKET:socket,DAYFRAME_SITE_CONFIG:own,DAYFRAME_CALENDAR_CONFIG:morning,DAYFRAME_SITE_STATE:directory},stdio:['ignore','pipe','pipe']});
  try {
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Website socket did not become ready')),10000);
      child.stdout.once('data',()=>{clearTimeout(timer);resolve();});
      child.once('exit',()=>{clearTimeout(timer);reject(new Error('Website failed to start'));});
    });
    const request=snapshot=>new Promise((resolve,reject)=>{
      const body=JSON.stringify(snapshot);
      const req=http.request({socketPath:socket,path:'/index.html',method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},res=>{
        const parts=[];res.on('data',part=>parts.push(part));res.on('end',()=>resolve({status:res.statusCode,html:Buffer.concat(parts).toString()}));
      });
      req.on('error',reject);req.end(body);
    });
    const snapshot={now:'2026-12-05T10:00:00+01:00',timezone:'Europe/Zurich',data:{},display_settings:{show_art:false},art:{image:'/dayframe-art.jpg'}};
    let page=await request(snapshot);
    for(let tries=0;page.status===202 && tries<20;tries++) {await new Promise(done=>setTimeout(done,300));page=await request(snapshot);}
    assert.equal(page.status,200);
    assert.match(page.html,/Du 30 novembre au 6 décembre/);
    assert.match(page.html,/L’agenda Famille est indisponible/);
    assert.doesNotMatch(page.html,/SYNTHETIC-PRIVATE-FEED/);
    assert.doesNotMatch(page.html,/dayframe-art\.jpg/);
    assert.match(page.html,/data-dayframe-server-rendered/);
  } finally {child.kill();}
});
