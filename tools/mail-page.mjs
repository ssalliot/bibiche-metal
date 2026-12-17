// Metal Radar : mail des nouveautés rendu à partir de la VRAIE page (index.html), en images découpées autour des liens.
// Seb (17/12/2026) : pas d'édito ; toujours les sections rouge, bleue, violette et orange, affichées comme sur la page,
// avec seulement les cartes nouvelles du jour ; l'anecdote et l'objet du jour en bas.
// Images = pas d'inversion des couleurs par Apple Mail en mode sombre. Envoi SMTP (tools/envoi-mail.mjs), donc pas de limite d'images.
// Usage: node mail-page.mjs <dossier du site (index.html + images)> <outdir> [AAAA-MM-JJ, défaut aujourd'hui Paris]
// Sortie: <outdir>/final.html, attachments.json, texte.txt ; affiche {"day","new",...}
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import vm from 'vm'; import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [,, site, outdir, dayArg] = process.argv;
const SITE = 'https://ssalliot.github.io/bibiche-metal/';
const day = dayArg || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
fs.mkdirSync(outdir, { recursive: true });
for (const f of fs.readdirSync(outdir)) if (/^m\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(outdir, f));
const src = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const grab = n => { const i = src.indexOf('const ' + n + '='); const j = src.indexOf('];', i); return src.slice(i + 6 + n.length + 1, j + 1); };
const ctx = {}; vm.createContext(ctx);
const fresh = vm.runInContext('(' + grab('NEWK') + ')', ctx).filter(k => k[2] === day).map(k => [k[0], String(k[1]).toLowerCase()]);
const W = 560, S = 2.4;
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: 900 }, deviceScaleFactor: S });
await p.goto('file://' + path.resolve(site, 'index.html'), { waitUntil: 'networkidle' }).catch(() => {});
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
const SECS = { s10: '.gig', s12: '.row', festivals: '.gig', sgr: '.watch > *' };
// section orange : déplier la liste
const g = p.locator('#sgr button', { hasText: 'Voir tous vos groupes' }); if (await g.count()) { await g.first().click(); await p.waitForTimeout(300); }
for (const id of Object.keys(SECS)) {
  const nb = p.locator(`#${id} button`, { hasText: /^\s*Nouveau/ }); if (await nb.count()) { await nb.first().click(); await p.waitForTimeout(200); }
  for (let k = 0; k < 5; k++) { const more = p.locator(`#${id} button.more:visible`, { hasText: /Voir/ }); if (!(await more.count())) break; await more.first().click(); await p.waitForTimeout(200); }
}
const res = await p.evaluate(({ SECS, fresh, SITE }) => {
  const hide = e => e && (e.style.display = 'none');
  ['edito', 'sperso'].forEach(i => hide(document.getElementById(i)));
  document.querySelectorAll('main > .top, nav.jump, .deco, dialog').forEach(hide);
  const vis = e => e.offsetParent !== null;
  const counts = {}; const texts = [];
  for (const [id, sel] of Object.entries(SECS)) {
    const s = document.getElementById(id); if (!s) continue;
    // filtres, compteurs et boutons « voir tout » : inutiles dans un mail
    s.querySelectorAll('.filters, .chips, .stats, button.more, .mp, .glbtn, .gsub, .ghint').forEach(hide); s.querySelectorAll('.mp').forEach(e => hide(e.parentElement.children.length === 1 ? e.parentElement : e));
    [...s.querySelectorAll('*')].filter(e => vis(e) && e.offsetHeight < 90 && /^(Replier|Voir tou)/.test((e.innerText || '').trim())).forEach(e => hide(e.closest('[class*=more]') || e));
    s.querySelectorAll('button').forEach(hide);
    let n = 0;
    for (const r of [...s.querySelectorAll(sel)].filter(vis)) {
      const t = r.innerText.toLowerCase();
      if (fresh.some(([, name]) => t.includes(name))) { n++; texts.push(r.innerText.replace(/\s+/g, ' ').trim()); } else hide(r);
    }
    counts[id] = n;
    if (!n) { const box = s.querySelector('.bh') || s.querySelector('h2')?.parentElement || s; const m = document.createElement('p'); m.textContent = 'Rien de nouveau aujourd’hui.'; m.style.cssText = 'margin:8px 0 0;font:600 16px Inter,Arial,sans-serif;color:#d8d0c4;opacity:.85'; box.appendChild(m); }
  }
  const strip = document.querySelector('header .strip .wrap'); if (strip) strip.insertAdjacentHTML('beforeend', ' · les nouveautés');
  const f = document.createElement('div');
  f.innerHTML = `<div style="text-align:center;padding:34px 20px 16px"><a href="${SITE}" style="display:inline-block;padding:16px 28px;background:#f39a2b;color:#111;font:400 24px Anton,Impact,sans-serif;text-decoration:none;letter-spacing:.02em">VOIR TOUT LE RADAR</a></div><div style="text-align:center;padding:0 20px 28px;font:12px Inter,Arial,sans-serif;color:#8a8278">Metal Radar · rock et métal à Paris et en Europe · préparé par Claude 🤘</div>`;
  document.querySelector('main').appendChild(f);
  // « Dernière mise à jour » : tout en bas du mail (Seb, 17/12)
  const maj = [...document.querySelectorAll('main *')].filter(e => /^Dernière mise à jour/.test((e.innerText || '').trim()) && e.offsetParent !== null).sort((a, c) => a.innerText.length - c.innerText.length)[0];
  if (maj) { const box = maj.closest('p,div') || maj; const w = document.createElement('div'); w.style.cssText = 'display:flex;justify-content:center;padding:0 20px 30px'; box.style.cssText += ';border:1px solid #4a4440;border-radius:999px;padding:8px 16px;font:13px/1.4 Inter,Arial,sans-serif;color:#bdb3a6;text-align:center;max-width:440px;margin:0'; w.appendChild(box); f.appendChild(w); }
  document.querySelectorAll('footer').forEach(hide);
  return { counts, texts };
}, { SECS, fresh, SITE });
await p.waitForTimeout(400);
const H = Math.ceil(await p.evaluate(() => document.body.scrollHeight));
// liens : tous les <a href> visibles ; titres de section et en-tête -> la page
const links = await p.evaluate(({ SITE, W }) => {
  const out = [];
  for (const a of document.querySelectorAll('a[href]')) { if (a.offsetParent === null) continue; const r = a.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue; out.push({ href: a.href, t: (a.innerText || a.getAttribute('aria-label') || a.title || 'Écouter').trim().replace(/\s+/g, ' '), x0: Math.max(0, Math.floor(r.left)), x1: Math.min(W, Math.ceil(r.right)), y0: Math.floor(r.top + scrollY), y1: Math.ceil(r.bottom + scrollY) }); }
  const hd = document.querySelector('header'); if (hd) { const r = hd.getBoundingClientRect(); out.push({ href: SITE, t: 'Metal Radar', x0: 0, x1: W, y0: 0, y1: Math.ceil(r.bottom + scrollY) }); }
  return out;
}, { SITE, W });
// découpe : bandes horizontales aux bords des liens, puis cellules autour des liens qui couvrent la bande
const ys = new Set([0, H]); links.forEach(l => { ys.add(l.y0); ys.add(l.y1); });
let Y = [...ys].filter(y => y >= 0 && y <= H).sort((a, c) => a - c);
const Y2 = []; for (let i = 0; i < Y.length; i++) { Y2.push(Y[i]); if (i < Y.length - 1) for (let y = Y[i] + 500; y < Y[i + 1] - 80; y += 500) Y2.push(y); }
Y = Y2.filter((y, i, a) => i === 0 || y - a[i - 1] >= 1);
const att = []; const trs = []; let k = 0;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const shot = async (x0, y0, x1, y1) => { const f = path.join(outdir, `m${k}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 85, clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, fullPage: true }); const sha = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); att.push({ content: `sha256:${sha}:${path.resolve(f)}`, filename: `m${k}.jpg`, mimeType: 'image/jpeg', inline: true }); return k++; };
const img = (i, w, h, alt) => `<img src="cid:att${i}" width="${w}" height="${h}" alt="${esc(alt)}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;margin:0;padding:0">`;
for (let i = 0; i < Y.length - 1; i++) {
  const y0 = Y[i], y1 = Y[i + 1]; if (y1 - y0 < 1) continue;
  const span = links.filter(l => l.y0 <= y0 && l.y1 >= y1 && !(l.x0 === 0 && l.x1 === W && l.t === 'Metal Radar' && false)).sort((a, c) => a.x0 - c.x0 || (c.x1 - c.x0) - (a.x1 - a.x0));
  const cells = []; let x = 0;
  for (const l of span) { if (l.x0 < x) continue; if (l.x0 > x) cells.push([x, l.x0, null]); cells.push([l.x0, l.x1, l]); x = l.x1; }
  if (x < W) cells.push([x, W, null]);
  const out = [];
  for (const [a, c, l] of cells) { if (c - a < 1) continue; const n = await shot(a, y0, c, y1); let im = img(n, c - a, y1 - y0, l ? l.t : ''); if (l) im = `<a href="${esc(l.href)}" style="display:block;text-decoration:none">${im}</a>`; out.push([c - a, im]); }
  if (out.length === 1) trs.push(`<tr><td style="padding:0;line-height:0;font-size:0">${out[0][1]}</td></tr>`);
  else trs.push(`<tr><td style="padding:0;line-height:0;font-size:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>${out.map(([w, im]) => `<td width="${(w / W * 100).toFixed(3)}%" valign="top" style="padding:0;line-height:0;font-size:0">${im}</td>`).join('')}</tr></table></td></tr>`);
}
await p.screenshot({ path: path.join(outdir, 'apercu.png'), fullPage: true });
await b.close();
const n = Object.values(res.counts).reduce((a, c) => a + c, 0);
const pre = `${n} nouveauté${n > 1 ? 's' : ''} rock et métal aujourd’hui.`;
const final = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>Metal Radar</title></head><body style="margin:0;padding:0"><div style="display:none;max-height:0;overflow:hidden">${pre}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:0"><table role="presentation" width="${W}" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${W}px;border-collapse:collapse">${trs.join('\n')}</table></td></tr></table></body></html>`;
fs.writeFileSync(path.join(outdir, 'final.html'), final);
fs.writeFileSync(path.join(outdir, 'attachments.json'), JSON.stringify(att));
fs.writeFileSync(path.join(outdir, 'texte.txt'), ['Metal Radar : les nouveautés du ' + day, '', ...res.texts.map(t => '- ' + t), '', 'Tout le radar : ' + SITE].join('\n'));
console.log(JSON.stringify({ day, new: n, ...res.counts, images: att.length }));
