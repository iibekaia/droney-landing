// Names the main buttons' clicks in Microsoft Clarity, which records clicks by itself but not by name.
// Loaded on every built page. The names are what the Clarity dashboard filters by, so keep them stable.
const online = 'https://fly.droney.ge/';
function eventOf(link) {
 if (link.dataset.download) return `download_${link.dataset.download}`;
 if (link.dataset.lang) return link.classList.contains('active') ? '' : `language_${link.dataset.lang}`;
 return link.href.startsWith(online) ? 'online_open' : '';
}
function track(event) {
 const link = event.target.closest?.('a'), name = link && eventOf(link);
 if (name) window.clarity?.('event', name);
}
document.addEventListener('click', track);
// The middle button opens a link in a new tab without a click event.
document.addEventListener('auxclick', event => { if (event.button === 1) track(event); });
