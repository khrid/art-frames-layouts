import {guestSettings,displaySettings} from './settings.mjs';
import {wifiSvg} from './wifi.mjs';

export async function guestPage(snapshot,config) {
  const settings=guestSettings(config);
  const {art,...rest}=snapshot;
  const {show_art}=displaySettings(snapshot);
  const image=show_art && typeof art?.image==='string' && /^(?:\/(?!\/)|http:\/\/dayframe\.local\/)/.test(art.image) ? {image:art.image} : null;
  const ready=Boolean(settings.ssid && (settings.security==='nopass' || settings.password.length>=8));
  return {...rest,art:image,guest:{
    title:settings.title,message:settings.message,ssid:settings.ssid,
    password:settings.security==='nopass' ? '' : settings.showPassword ? settings.password : '',
    open:settings.security==='nopass',ready,
    // The SVG comes from the qrcode library: only rect and path elements, no text from the settings.
    qr:ready ? await wifiSvg(settings) : '',
  }};
}
