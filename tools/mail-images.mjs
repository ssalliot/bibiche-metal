// Transforme le mail HTML (mail-nouveautes.mjs) en mail fait d'images, pour Apple Mail en mode sombre.
// Pourquoi : l'outil Gmail send_message supprime <style>, <meta color-scheme>, background-image et toute image non jointe,
// donc Apple Mail inverse les couleurs en mode sombre ; il n'inverse jamais les images.
// Limite : 10 pièces jointes max par mail (fichiers par référence) -> au plus 10 images :
//   1 en-tête (bannière, édito, carrés), 1 par nouveauté (carte entière cliquable vers Infos/Billets), 1 pied (bouton orange).
//   Au-delà de 8 nouveautés, les suivantes sont regroupées dans la dernière image de leur section, liée à la page.
// Polices réelles de la page (Anton, Inter) via Google Fonts au rendu.
// Usage: node mail-images.mjs <mail.html> <banniere.jpg> <outdir sous /home/user, pas /tmp>
// Sortie: <outdir>/final.html (htmlBody, images en cid:attN), <outdir>/attachments.json (liste ordonnée pour send_message), <outdir>/texte.txt (version texte)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [,, src, banner, outdir] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
for (const f of fs.readdirSync(outdir)) if (/^m\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(outdir, f));
let html = fs.readFileSync(src, 'utf8');
const SITE = 'https://ssalliot.github.io/bibiche-metal/';
html = html.replace('cid:att0', 'file://' + path.resolve(banner))
  .replace('</head>', '<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap" rel="stylesheet"></head>')
  .replace(/Anton,'Avenir Next Condensed',Impact,'Arial Narrow',sans-serif;font-weight:800/g, 'Anton,Impact,sans-serif;font-weight:400')
  .replace(/-apple-system,'Helvetica Neue',Inter,Helvetica,Arial,sans-serif/g, 'Inter,Helvetica,Arial,sans-serif');
const tmp = path.join(outdir, 'render.html'); fs.writeFileSync(tmp, html);
const W = 560, S = 2.4, MAXIMG = 10;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 800 }, deviceScaleFactor: S });
await p.goto('file://' + tmp, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
// une seule zone cliquable par carte : on garde le bouton principal (Infos/Billets), on retire « Écouter » et « Maps »
const info = await p.evaluate(() => {
  document.querySelectorAll('a').forEach(a => { if (/Écouter|Maps/.test(a.textContent)) a.remove(); });
  const top = el => el.getBoundingClientRect().top + scrollY, bot = el => el.getBoundingClientRect().bottom + scrollY;
  const secs = [...document.querySelectorAll('tr[data-sec]')].map(s => ({ id: s.dataset.sec, y: Math.floor(top(s)) }));
  const rows = [...document.querySelectorAll('tr[data-row]')].map(r => ({ href: r.dataset.href, y1: Math.ceil(bot(r)), sec: r.closest('td[bgcolor]')?.parentElement?.previousElementSibling?.dataset?.sec || '', text: r.innerText.replace(/\s+/g, ' ').trim() }));
  const ed = document.querySelector('table[style*="border-left"] td')?.innerText.replace(/\s+/g, ' ').trim() || '';
  return { H: Math.ceil(document.body.scrollHeight), secs, rows, ed };
});
const { H, secs, rows } = info;
// bandes : [y0, y1, lien, alt]
const bands = [];
const firstSec = secs.length ? secs[0].y : H - 140;
bands.push([0, firstSec, SITE, 'Bibiche Metal Newsletter. ' + info.ed]);
let y = firstSec;
const budget = MAXIMG - 2;
rows.forEach((r, i) => {
  const last = i === rows.length - 1 || rows[i + 1].sec !== r.sec;
  if (i < budget - 1 || (i === budget - 1 && rows.length === budget)) { bands.push([y, r.y1, r.href || SITE, r.text]); y = r.y1; }
  else if (last || i === rows.length - 1) { bands.push([y, r.y1, SITE + '#' + r.sec, 'Et d’autres nouveautés sur la page']); y = r.y1; }
});
bands.push([y, H, SITE, 'Voir toute la newsletter']);
const att = []; const trs = [];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
for (const [y0, y1, href, alt] of bands) {
  if (y1 - y0 < 2) continue;
  const k = att.length, f = path.join(outdir, `m${k}.jpg`);
  await p.screenshot({ path: f, type: 'jpeg', quality: 86, clip: { x: 0, y: y0, width: W, height: y1 - y0 }, fullPage: true });
  const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  att.push({ content: `sha256:${sha}:${path.resolve(f)}`, filename: `m${k}.jpg`, mimeType: 'image/jpeg', inline: true });
  trs.push(`<tr><td style="padding:0;line-height:0;font-size:0"><a href="${esc(href)}" style="display:block;text-decoration:none"><img src="cid:att${k}" width="${W}" height="${y1 - y0}" alt="${esc(alt.slice(0, 400))}" style="display:block;width:100%;max-width:${W}px;height:auto;border:0;margin:0;padding:0"></a></td></tr>`);
}
await b.close();
if (att.length > MAXIMG) throw new Error('trop d’images: ' + att.length);
const preheader = (html.match(/<div style="display:none;max-height:0;overflow:hidden">([^<]*)<\/div>/) || [])[1] || '';
const final = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0"><div style="display:none;max-height:0;overflow:hidden">${preheader}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:0"><table role="presentation" width="${W}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${W}px;border-collapse:collapse">${trs.join('\n')}</table></td></tr></table></body></html>`;
fs.writeFileSync(path.join(outdir, 'final.html'), final);
fs.writeFileSync(path.join(outdir, 'attachments.json'), JSON.stringify(att));
const txt = ['Bibiche Metal Newsletter : les nouveautés', '', info.ed, '', ...rows.map(r => '- ' + r.text + (r.href ? ' ' + r.href : '')), '', 'Toute la newsletter : ' + SITE].join('\n');
fs.writeFileSync(path.join(outdir, 'texte.txt'), txt);
console.log(JSON.stringify({ images: att.length, bytes: att.reduce((s, a) => s + fs.statSync(a.content.split(':').slice(2).join(':')).size, 0) }));
