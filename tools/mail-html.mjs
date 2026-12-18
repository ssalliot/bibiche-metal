// Metal Radar : mail des nouveautés en VRAI HTML, construit à partir de la page (index.html).
// Seb lit ses mails dans Apple Mail (macOS, iPadOS, iOS) : WebKit, donc on reprend tel quel le CSS de la page
// (grilles, couleurs, polices Anton/Inter) -> large sur ordinateur, empilé sur iPhone, texte vivant, mode sombre conservé
// grâce à <meta name="color-scheme">. Envoi par SMTP (tools/envoi-mail.mjs) : aucun nettoyage du HTML par Gmail.
// Contenu (Seb, 17/12) : pas d'édito ; sections rouge, bleue, violette, orange toujours présentes, avec seulement les
// cartes apparues ce jour-là, chaque section seulement si elle en a ; sans bandeau d'édition ni grands titres (petit libellé seul) ;
// pas de boutons d'action (Play, Infos, Salle, Billets...), pas de statistiques, ni anecdote ni objet ; « Date de génération du mail » (date, heure, durée) tout en bas.
// Usage: node mail-html.mjs <dossier du site> <outdir> [AAAA-MM-JJ]  ->  <outdir>/final.html, texte.txt, attachments.json ([])
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const T0 = Date.now();
const [,, site, outdir, dayArg] = process.argv;
const SITE = 'https://ssalliot.github.io/metal-radar/';
const day = dayArg || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
fs.mkdirSync(outdir, { recursive: true });
const src = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const grab = n => { const i = src.indexOf('const ' + n + '='); const j = src.indexOf('];', i); return src.slice(i + 6 + n.length + 1, j + 1); };
const ctx = {}; vm.createContext(ctx);
const fresh = vm.runInContext('(' + grab('NEWK') + ')', ctx).filter(k => k[2] === day).map(k => String(k[1]).toLowerCase());
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
await p.goto('file://' + path.resolve(site, 'index.html'), { waitUntil: 'networkidle' }).catch(() => {});
await p.waitForTimeout(500);
const SECS = { s10: '.gig', s12: '.row', festivals: '.gig', sgr: '.watch > *' };
const g = p.locator('#sgr button', { hasText: 'Voir tous vos groupes' }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(300); }
for (const id of Object.keys(SECS)) {
  const nb = p.locator(`#${id} button`, { hasText: /^\s*Nouveau/ }); if (await nb.count()) { await nb.first().click(); await p.waitForTimeout(200); }
  for (let k = 0; k < 5; k++) { const more = p.locator(`#${id} button.more:visible`, { hasText: /Voir/ }); if (!(await more.count())) break; await more.first().click(); await p.waitForTimeout(200); }
}
const out = await p.evaluate(({ SECS, fresh, SITE }) => {
  const kill = e => e && e.remove();
  const vis = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
  ['edito', 'sperso', 'sia', 'c10', 'c12', 'cfe', 'cgr', 'wcount'].forEach(i => kill(document.getElementById(i)));
  document.querySelectorAll('main > .top, nav.jump, .deco, dialog, script, noscript, iframe').forEach(kill);
  const texts = [], raws = []; const counts = {};
  for (const [id, sel] of Object.entries(SECS)) {
    const s = document.getElementById(id); if (!s) continue;
    [...s.querySelectorAll('*')].filter(e => /^(Replier|Voir tou)/.test((e.innerText || '').trim()) && e.offsetHeight < 90).forEach(e => kill(e.closest('[class*=more]') || e));
    s.querySelectorAll('.filters, .chips, .stats, button, .mp, .glbtn, .gsub, .ghint').forEach(kill);
    // pas de boutons d'action (Play, Infos, Salle, Billets, Affiche, Maps) : la liste des nouveautés seule (Seb, 18/12)
    s.querySelectorAll('.act, .yb, .btns, a.ic, .cnt').forEach(kill);
    let n = 0;
    for (const r of [...s.querySelectorAll(sel)]) {
      if (!vis(r)) { kill(r); continue; }
      const t = r.innerText.toLowerCase();
      if (fresh.some(name => t.includes(name))) { n++; texts.push(r.innerText.replace(/\s+/g, ' ').trim()); raws.push({ id, text: r.innerText }); } else kill(r);
    }
    counts[id] = n;
    // une section n'apparaît que si elle a des nouveautés
    if (!n) { kill(s); continue; }
  }
  // tout ce qui est encore masqué disparaît (le mail n'a pas de JavaScript)
  [...document.body.querySelectorAll('*')].reverse().forEach(e => { if (e.isConnected && getComputedStyle(e).display === 'none') e.remove(); });
  // pas de bandeau rouge d'édition, pas de grand titre : seul le petit libellé de chaque section reste (Seb, 17/12)
  document.querySelectorAll('header .strip, main section .bh h2').forEach(kill);
  // pied : date de génération du mail, remplie à la fin (date, heure, durée)
  const gt = document.getElementById('gentime'); if (gt) gt.innerHTML = '@@GENTIME@@';
  const main = document.querySelector('main');
  // le pied de page de la page (« Dernière mise à jour ») reste tout en bas, après le bouton
  main.insertAdjacentHTML('beforeend', `<div class="mr-foot"><a class="mr-btn" href="${SITE}">VOIR TOUT LE RADAR</a></div>`);
  // liens et images absolus, plus d'attributs d'événements
  document.querySelectorAll('[href]').forEach(e => e.setAttribute('href', new URL(e.getAttribute('href'), SITE).href));
  document.querySelectorAll('img[src]').forEach(e => { e.setAttribute('src', new URL(e.getAttribute('src'), SITE).href); e.removeAttribute('loading'); });
  document.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/.test(a.name)) e.removeAttribute(a.name); }));
  document.querySelectorAll('[style*="url("]').forEach(e => e.setAttribute('style', e.getAttribute('style').replace(/url\((['"]?)(?!https?:|data:)([^'")]+)\1\)/g, (m, q, u) => `url(${q}${new URL(u, SITE).href}${q})`)));
  const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/url\((['"]?)(?!https?:|data:)([^'")]+)\1\)/g, (m, q, u) => `url(${q}${new URL(u, SITE).href}${q})`);
  return { css, body: document.body.innerHTML, bodyClass: document.body.className, counts, texts, raws };
}, { SECS, fresh, SITE });
await b.close();
const now = new Date();
const quand = now.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  + ' à ' + now.toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).replace(':', ' h ');
const sec = Math.max(1, Math.round((Date.now() - T0) / 1000));
const duree = sec < 60 ? `${sec} seconde${sec > 1 ? 's' : ''}` : `${Math.floor(sec / 60)} min ${String(sec % 60).padStart(2, '0')} s`;
out.body = out.body.replace('@@GENTIME@@', `<b>Date de génération du mail :</b> ${quand}, généré en ${duree}.`);
const n = Object.values(out.counts).reduce((a, c) => a + c, 0);
const extra = `
:root{color-scheme:dark only;supported-color-schemes:dark}
html,body{margin:0;overflow-x:hidden;max-width:100%}
.mr-all{width:100%;max-width:100vw;overflow:hidden;position:relative}
.mr-none{margin:10px 0 0;font:600 17px Inter,Arial,sans-serif;color:#d8d0c4;opacity:.85}
.mr-foot{text-align:center;padding:40px 20px 34px}
.mr-btn{display:inline-block;padding:16px 30px;background:#f39a2b;color:#111!important;font:400 26px Anton,Impact,sans-serif;text-decoration:none;letter-spacing:.02em}
.mr-sig{margin:16px 0 0;font:13px Inter,Arial,sans-serif;color:#8a8278}
`;
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark only"><meta name="supported-color-schemes" content="dark"><title>Metal Radar</title>
<link href="https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
<style>${out.css}\n${extra}</style></head><body class="${out.bodyClass}"><div style="display:none;max-height:0;overflow:hidden">${n} nouveauté${n > 1 ? 's' : ''} rock et métal aujourd’hui.</div><div class="mr-all">${out.body}</div></body></html>`;
fs.writeFileSync(path.join(outdir, 'final.html'), html);
fs.writeFileSync(path.join(outdir, 'attachments.json'), '[]');
// éléments bruts (texte de chaque nouveauté par section) pour le résumé WhatsApp court
fs.writeFileSync(path.join(outdir, 'nouveautes.json'), JSON.stringify(out.raws));
fs.writeFileSync(path.join(outdir, 'texte.txt'), ['Metal Radar : les nouveautés du ' + day, '', ...out.texts.map(t => '- ' + t), '', 'Tout le radar : ' + SITE].join('\n'));
console.log(JSON.stringify({ day, new: n, ...out.counts, bytes: html.length }));
