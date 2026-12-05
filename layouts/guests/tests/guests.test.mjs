import assert from 'node:assert/strict';
import {test} from 'node:test';
import {wifiText,wifiSvg} from '../src/server/wifi.mjs';
import {guestSettings} from '../src/server/settings.mjs';
import {guestPage} from '../src/server/page.mjs';

test('the Wi-Fi text escapes special characters',()=>{
  assert.equal(wifiText({ssid:'Maison;Crittin',password:'a:b,c"d\\e',security:'WPA',hidden:false}),'WIFI:T:WPA;S:Maison\\;Crittin;P:a\\:b\\,c\\"d\\\\e;;');
  assert.equal(wifiText({ssid:'Ouvert',password:'x',security:'nopass',hidden:true}),'WIFI:T:nopass;S:Ouvert;H:true;;');
});

test('the QR code is an SVG with no text from the settings',async()=>{
  const svg=await wifiSvg(guestSettings({ssid:'<script>',password:'motdepasse',security:'WPA/WPA2/WPA3'}));
  assert.match(svg,/^<svg/);
  assert.doesNotMatch(svg,/script|motdepasse/);
});

test('the page needs a name and a long enough password, and can hide the password',async()=>{
  const snapshot={now:'2026-12-05T10:00:00+01:00',display_settings:{show_art:true},art:{image:'/dayframe-art.jpg'}};
  assert.equal((await guestPage(snapshot,{ssid:'Invites',password:'court'})).guest.ready,false);
  const page=await guestPage(snapshot,{ssid:'Invites',password:'assez-long',show_password:false});
  assert.equal(page.guest.ready,true);
  assert.equal(page.guest.password,'');
  assert.match(page.guest.qr,/<svg/);
  assert.equal(page.art.image,'/dayframe-art.jpg');
});
