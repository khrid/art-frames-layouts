import QRCode from 'qrcode';

// The Wi-Fi QR code that phone cameras read: WIFI:T:WPA;S:<name>;P:<password>;H:false;;
// Backslash, semicolon, comma, colon and double quote are escaped with a backslash.
const escape=value=>value.replace(/([\\;,:"])/g,'\\$1');
export function wifiText({ssid,password,security,hidden}) {
  const parts=[`T:${security}`,`S:${escape(ssid)}`];
  if (security!=='nopass') parts.push(`P:${escape(password)}`);
  if (hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

// An SVG of the code, dark on light, with its quiet zone.
export async function wifiSvg(settings) {
  return QRCode.toString(wifiText(settings),{type:'svg',errorCorrectionLevel:'M',margin:2,color:{dark:'#111111',light:'#ffffff'}});
}
