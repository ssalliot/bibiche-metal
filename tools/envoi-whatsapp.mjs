// Envoie un résumé WhatsApp des nouveautés Metal Radar via CallMeBot (gratuit, une clé par personne).
// Usage: WHATSAPP_CALLMEBOT="+336xxxxxxxx:clé,+336yyyyyyyy:clé" node tools/envoi-whatsapp.mjs <dossier mail-images> <nb nouveautés> [test]
// Les numéros et les clés restent dans le secret GitHub WHATSAPP_CALLMEBOT, jamais dans ce dépôt public.
// La 1re entrée est Seb : les envois de test ne partent qu'à elle.
import fs from 'fs'; import path from 'path';
const [,, dir, n, test] = process.argv;
const SITE = 'https://ssalliot.github.io/metal-radar/';
let dest = (process.env.WHATSAPP_CALLMEBOT || '').split(/[,;\s]+/).filter(Boolean).map(e => {
  const i = e.lastIndexOf(':'); return { phone: e.slice(0, i).replace(/[^\d+]/g, ''), key: e.slice(i + 1) };
}).filter(d => d.phone && d.key);
if (!dest.length) { console.log('Secret WHATSAPP_CALLMEBOT absent : pas de WhatsApp.'); process.exit(0); }
if (test) dest = dest.slice(0, 1);
const N = Number(n);
const items = fs.readFileSync(path.join(dir, 'texte.txt'), 'utf8').split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim());
const MAX = 12;
const lignes = items.slice(0, MAX).map(t => '• ' + t);
if (items.length > MAX) lignes.push(`… et ${items.length - MAX} autre${items.length - MAX > 1 ? 's' : ''}`);
const msg = [`🤘 *${test ? '[Test] ' : ''}${N} nouveauté${N > 1 ? 's' : ''} métal*`, '', ...lignes, '', SITE].join('\n');
console.log(msg);
let ok = 0;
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
console.log(`WhatsApp : ${ok}/${dest.length} envoyés`);
if (!ok) process.exit(1);
