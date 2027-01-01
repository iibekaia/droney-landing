const config = window.DRONEY_DOWNLOADS || {};
const i18n = window.DRONEY_I18N;
// Until then every location and drone is open online too (ALL_OPEN_UNTIL in the simulator's edition.online.ts).
// The pages hold the lasting text, so it comes back by itself once the date has passed.
const ALL_OPEN_ONLINE_UNTIL = Date.parse('2027-01-14T00:00:00+04:00');
if (Date.now() < ALL_OPEN_ONLINE_UNTIL) for (const key of ['online.note', 'online.text']) document.querySelector(`[data-i18n="${key}"]`).innerHTML = i18n.t(`${key}.open`);
const platforms = [
 ['windowsSetup','Windows','download.installer','Setup-win-x64.exe','windows_setup'],
 ['windowsPortable','Windows','download.portable','Portable-win-x64.exe','windows_portable'],
 ['mac','macOS','Intel + Apple Silicon','mac-universal.dmg','mac'],
 ['linux','Linux','x64 · AppImage','linux-x86_64.AppImage','linux']
];
// The visitor's own system gets the filled button. Phones match none: DRONEY is for computers.
const agent = navigator.userAgent;
const yours = /Android|iPhone|iPad|Mobile/.test(agent) ? '' : /Windows/.test(agent) ? 'windowsSetup' : /Mac/.test(agent) ? 'mac' : /Linux|X11/.test(agent) ? 'linux' : '';
const downloads = document.querySelector('#downloads'), translated = [], links = {};
for (const [key,title,description,file,event] of platforms) {
 const row = document.createElement('article'); row.className = key === yours ? 'platform yours' : 'platform';
 const name = document.createElement('h3'); name.textContent = title;
 const about = document.createElement('p');
 translated.push(() => {
  about.textContent = description.startsWith('download.') ? i18n.t(description) : description;
  if (key === yours) { const mine = document.createElement('span'); mine.textContent = i18n.t('download.yours'); about.append(mine); }
 });
 const filename = document.createElement('small'); filename.textContent = config.version ? `droney-${config.version}-${file}` : file;
 let valid = false; try { valid = new URL(config[key]).protocol === 'https:'; } catch {}
 const action = document.createElement(valid ? 'a' : 'button'); translated.push(() => { action.textContent = i18n.t(valid ? 'download.action' : 'download.soon'); });
 if (valid) { action.href = config[key]; action.rel = 'noopener'; action.dataset.download = event; } else { action.disabled = true; }
 row.append(name, about, filename, action); downloads.append(row); links[key] = { action, filename };
}
translated.push(()=>{document.querySelector('#releaseNote').textContent=config.version?i18n.t('download.version',{version:config.version}):i18n.t(platforms.some(([key])=>config[key])?'download.latest':'download.pending');});
const translate=()=>translated.forEach(update=>update());translate();
// Swap in the latest GitHub release; the downloads.js links stay if the API fails or an asset is missing.
fetch('https://api.github.com/repos/iibekaia/droney-releases/releases/latest').then(r=>r.ok?r.json():Promise.reject(r.status)).then(release=>{
 const version=String(release.tag_name).replace(/^v/,'');
 const assets=platforms.map(([key,,,file])=>[key,(release.assets||[]).find(a=>a.name===`droney-${version}-${file}`&&a.browser_download_url.startsWith('https://'))]);
 if(assets.some(([key,asset])=>!asset||links[key].action.tagName!=='A'))return;
 for(const [key,asset] of assets){config[key]=links[key].action.href=asset.browser_download_url;links[key].filename.textContent=asset.name;}
 config.version=version;translate();
}).catch(()=>{});
// The small-screen menu closes once a link in it is used, or on a press anywhere else.
const menu = document.querySelector('.menu');
document.addEventListener('click', event => { if (menu.open && (event.target.closest('.menu a') || !menu.contains(event.target))) menu.open = false; });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
