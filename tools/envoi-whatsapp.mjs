// Envoie un résumé WhatsApp des nouveautés Metal Radar.
// Usage: node tools/envoi-whatsapp.mjs <dossier mail-images> <nb nouveautés> [test]
// 1) Green-API (WhatsApp de Seb relié par QR code) : secrets GREENAPI_URL, GREENAPI_ID, GREENAPI_TOKEN.
//    Le message part dans le groupe WhatsApp nommé WHATSAPP_GROUPE (par défaut « Metal Radar »), où Seb ajoute qui il veut.
// 2) CallMeBot (une clé par personne) : secret WHATSAPP_CALLMEBOT="+336xxxxxxxx:clé,+336yyyyyyyy:clé", Seb en premier,
//    les envois de test ne partent qu'à la 1re entrée.
// Numéros, clés et jetons restent dans les secrets GitHub, jamais dans ce dépôt public.
import fs from 'fs'; import path from 'path';
const [,, dir, n, test] = process.argv;
const SITE = 'https://ssalliot.github.io/metal-radar/';
let dest = (process.env.WHATSAPP_CALLMEBOT || '').split(/[,;\s]+/).filter(Boolean).map(e => {
  const i = e.lastIndexOf(':'); return { phone: e.slice(0, i).replace(/[^\d+]/g, ''), key: e.slice(i + 1) };
}).filter(d => d.phone && d.key);
const G = { url: (process.env.GREENAPI_URL || '').trim().replace(/\/+$/, ''), id: (process.env.GREENAPI_ID || '').trim(), token: (process.env.GREENAPI_TOKEN || '').trim() };
const greenOn = G.url && G.id && G.token;
if (G.url && !/^https?:/i.test(G.url)) G.url = 'https://' + G.url;
try { if (G.url) G.url = new URL(G.url).origin; } catch { console.log('GREENAPI_URL illisible (longueur', G.url.length, ')'); }
G.id = G.id.replace(/\D/g, '');
if (!dest.length && !greenOn) { console.log('Aucun secret WhatsApp : pas de WhatsApp.'); process.exit(0); }
if (test) dest = dest.slice(0, 1);
const N = Number(n);
const LIEN = SITE + '#nouveautes'; // ouvre la page avec la carte « Nouveautés » déjà sélectionnée
// Une ligne courte par nouveauté, rangée par section (texte brut des lignes de la page, cf. mail-html.mjs)
const propre = t => t.replace(/Nouveaux?|Nouveau/g, '').replace(/\s+/g, ' ').replace(/\s*·\s*$/, '').trim();
const lignes = s => s.split('\n').map(l => l.trim()).filter(l => l && !/^Nouveaux?$/.test(l));
const court = ({ id, text }) => {
  const L = lignes(text);
  if (id === 's10' || id === 's12') { // 30 / JANV. / Groupes / Salle · style
    const date = `${L[0]} ${(L[1] || '').toLowerCase()}`; const salle = propre(L[3] || '').split(' · ')[0];
    return `${date} · *${propre(L[2] || '')}* · ${salle}`;
  }
  if (id === 'festivals') { // 5 / févr. / Nom / dates · ville, pays · km
    const [dates, ville] = (L[3] || '').split(' · ');
    return `*${propre(L[2] || '')}* · ${(dates || '').replace(/\s*\(.*?\)/, '')} · ${(ville || '').replace(/,\s*France$/, '')}`;
  }
  if (id === 'sgr') { // Groupe / lieu, date km Nouveau ...
    const dates = text.split('\n').slice(1).join('\n').split(/Nouveau/).map(t => t.replace(/\s*[\d\s]+km\s*$/, '').trim()).filter(Boolean);
    return `*${propre(L[0] || '')}* · ${dates.join(' / ')}`;
  }
  return propre(text).slice(0, 80);
};
const SECTIONS = [['s10', '🔴', 'Les 10 prochains jours'], ['s12', '🔵', 'Grandes salles à Paris'], ['festivals', '🟣', 'Festivals'], ['sgr', '🟠', 'Vos groupes']];
let items = [];
try { items = JSON.parse(fs.readFileSync(path.join(dir, 'nouveautes.json'), 'utf8')); } catch {}
const MAXSEC = 5;
const corps = [];
for (const [id, emo, titre] of SECTIONS) {
  const L = items.filter(i => i.id === id).map(court);
  if (!L.length) continue;
  corps.push('', `${emo} *${titre}*`, ...L.slice(0, MAXSEC).map(l => '• ' + l));
  if (L.length > MAXSEC) corps.push(`   … et ${L.length - MAXSEC} autre${L.length - MAXSEC > 1 ? 's' : ''}`);
}
const msg = [`🤘 *${test ? '[Test] ' : ''}${N} nouveauté${N > 1 ? 's' : ''} métal*`, LIEN, ...corps].join('\n');
console.log(msg);
let ok = 0, total = dest.length;
if (greenOn) {
  total++;
  const api = m => `${G.url}/waInstance${G.id}/${m}/${G.token}`;
  const nom = (process.env.WHATSAPP_GROUPE || 'Metal Radar').trim().toLowerCase();
  try {
    let groupes = [];
    for (let essai = 0; essai < 3 && !groupes.length; essai++) {
      if (essai) await new Promise(r => setTimeout(r, 5000));
      groupes = await (await fetch(api('getContacts') + '?group=true')).json();
    }
    const g = groupes.find(c => (c.name || c.contactName || '').trim().toLowerCase() === nom);
    if (!g) throw new Error(`groupe « ${nom} » introuvable parmi ${groupes.length} groupe(s) : ${groupes.map(c => c.name).join(', ')}`);
    const r = await fetch(api('sendMessage'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId: g.id, message: msg, linkPreview: true }) });
    const body = await r.text();
    console.log('WhatsApp groupe :', r.ok ? 'envoyé' : 'échec', '-', body.slice(0, 160));
    if (r.ok) ok++;
  } catch (e) { console.log('WhatsApp groupe : échec -', e.message, e.cause?.code || '', e.cause?.message || '', '| URL', G.url.replace(/\d/g, '#'), '| id', G.id.length, 'chiffres | jeton', G.token.length, 'caractères'); }
}
for (const [i, d] of dest.entries()) {
  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(d.phone)}&apikey=${encodeURIComponent(d.key)}&text=${encodeURIComponent(msg)}`;
  try {
    const r = await fetch(url); const body = (await r.text()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const good = r.ok && !/error|invalid|not active|apikey is not/i.test(body);
    console.log(`WhatsApp n°${i + 1} :`, good ? 'envoyé' : 'échec', '-', body.slice(0, 160));
    if (good) ok++;
  } catch (e) { console.log(`WhatsApp n°${i + 1} : échec -`, e.message); }
  await new Promise(r => setTimeout(r, 3000));
}
console.log(`WhatsApp : ${ok}/${total} envoyés`);
if (!ok) process.exit(1);
