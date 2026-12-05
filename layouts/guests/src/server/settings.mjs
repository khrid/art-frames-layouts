import fs from 'node:fs/promises';

// config.json exists only after the user saves settings once. A missing file
// means every manifest default applies.
export async function readConfig() {
  const path=process.env.DAYFRAME_SITE_CONFIG || '.secrets/config.json';
  try {
    if ((await fs.stat(path)).size>150000) throw new Error('Settings too large');
    const result=JSON.parse(await fs.readFile(path,'utf8'));
    if (!result || typeof result!=='object' || Array.isArray(result)) throw new Error('Invalid settings');
    return result;
  } catch (error) { if(error.code==='ENOENT') return {}; throw new Error('Layout settings are unavailable'); }
}

const line=(value,max)=>typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,max) : '';
export const securities={'WPA/WPA2/WPA3':'WPA','WEP':'WEP','Aucune (réseau ouvert)':'nopass'};

// Defaults match layout.json.
export function guestSettings(config={}) {
  return {
    title:line(config.title,60) || 'Bienvenue',
    message:line(config.message,200),
    ssid:typeof config.ssid==='string' ? config.ssid.trim().slice(0,32) : '',
    password:typeof config.password==='string' ? config.password.slice(0,63) : '',
    security:securities[config.security] || 'WPA',
    hidden:config.hidden===true,
    showPassword:config.show_password!==false,
  };
}

export function displaySettings(snapshot) {
  return {show_art:snapshot?.display_settings?.show_art!==false};
}
