// Bibiche Metal Newsletter : mail des nouveautés (look de la page, adapté aux contraintes Gmail/Apple Mail)
// Gmail rules (outil send_message): pas de <style>/<link> (supprimés), pas de raccourci CSS `background:` (supprimé) -> background-color + bgcolor,
// aucune image sauf pièces jointes inline: bannière = cid:att0 (attachments[0], inline:true, fichier sous /home/user, pas /tmp).
// Polices: pas de webfont possible -> Anton remplacé par Avenir Next Condensed Heavy (Apple) / Impact.
// Usage: node mail-nouveautes.mjs <index.html> <out.html> [YYYY-MM-DD jour de première apparition, défaut aujourd'hui Paris]
import fs from 'fs'; import vm from 'vm';
const [,, src, out, dayArg] = process.argv;
const t = fs.readFileSync(src, 'utf8');
const grab = n => { const i = t.indexOf('const ' + n + '='); const j = t.indexOf('];', i); return t.slice(i + 6 + n.length + 1, j + 1); };
const ctx = {}; vm.createContext(ctx);
const ev = s => vm.runInContext('(' + s + ')', ctx);
const W = ev(grab('W')), Y = ev(grab('Y')), FE = ev(grab('FE')), NEWK = ev(grab('NEWK'));
const day = dayArg || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const ed = (t.match(/<b>Édition n°(\d+)<\/b> · ([^<]+)/) || []);
const fresh = NEWK.filter(k => k[2] === day);
const isNew = (d, s) => fresh.some(([a, b]) => a === d && String(s).toLowerCase().includes(b.toLowerCase()));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MN = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const JN = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const fd = d => { const x = new Date(d + 'T12:00:00'); return [JN[x.getDay()], x.getDate(), MN[x.getMonth()], x.getFullYear()]; };
const SITE = 'https://ssalliot.github.io/bibiche-metal/';
const H = "Anton,'Avenir Next Condensed',Impact,'Arial Narrow',sans-serif;font-weight:800";
const B = "-apple-system,'Helvetica Neue',Inter,Helvetica,Arial,sans-serif";
const RED = '#e3261b';
const lbl = n => n == 5 ? 'Coup de cœur probable' : n == 4 ? 'Très proche de vos goûts' : n == 3 ? 'À écouter' : 'Découverte';
const btn = (href, label) => href ? `<a href="${esc(href)}" style="display:inline-block;padding:11px 16px;background-color:#141210;border:1px solid #3a3430;color:#ffffff;font-weight:700;font-size:15px;text-decoration:none;font-family:${B};margin:0 8px 0 0">${label}</a>` : '';
const nouveau = `<span style="display:inline-block;background-color:#efe6d4;color:#111111;font-size:11px;font-weight:700;padding:3px 8px;font-family:${B};vertical-align:middle;letter-spacing:.03em">NOUVEAU</span>`;
const row = (c, ct, d, dLabel, title, sub, desc, btns, score, href) => { const [j, n, m] = fd(d);
  const sc = score ? (score >= 4 ? `<div style="margin-bottom:6px"><span style="display:inline-block;background-color:${RED};color:#ffffff;font-size:13px;font-weight:700;padding:3px 8px;font-family:${B}">${score}/5 · ${lbl(score)}</span></div>` : `<div style="margin-bottom:4px;color:${RED};font-size:13px;font-weight:700;font-family:${B}">${score}/5 · ${lbl(score)}</div>`) : '';
  return `
<tr data-row="1" data-href="${esc(href || '')}"><td style="padding:0 0 10px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${ct}" style="background-color:${ct};border-left:6px solid ${c}">
<tr><td width="62" valign="top" style="padding:18px 0 16px 16px;color:#ffffff;font-family:${H}"><div style="font-size:32px;line-height:1;font-family:${H}">${dLabel || n}</div><div style="font-size:15px;line-height:1.1;color:#cfc6b8;margin-top:3px;font-family:${H}">${j} ${m}</div></td>
<td valign="top" style="padding:16px 16px 16px 10px;font-family:${B}">${sc}<div style="font-size:17px;font-weight:700;color:#ffffff;line-height:1.3">${esc(title)} ${nouveau}</div>
<div style="font-size:14px;color:#bdb3a6;margin-top:4px">${esc(sub)}</div>${desc ? `<div style="font-size:15px;color:#d8d0c4;margin-top:10px;line-height:1.5">${esc(desc)}</div>` : ''}
<div style="margin-top:14px">${btns}</div></td></tr></table></td></tr>`; };
const section = (id, c, bg, kick, h, rows) => rows.length ? `
<tr data-sec="${id}"><td bgcolor="${c}" style="background-color:${c};height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>
<tr><td bgcolor="${bg}" style="background-color:${bg};padding:30px 20px 22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-bottom:14px"><span style="display:inline-block;background-color:${c};color:#111111;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:5px 10px;font-family:${B}">${kick}</span>
<div style="font-size:34px;line-height:1.1;color:${c};margin-top:10px;font-family:${H}"><a href="${SITE}#${id}" style="color:${c};text-decoration:none;font-family:${H}">${h}</a></div></td></tr>${rows.join('')}</table></td></tr>` : '';
const yt = q => q ? btn('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '▶ Écouter') : '';
const r10 = W.filter(g => isNew(g.d, g.a)).map(g => row(RED, '#1c0605', g.d, '', g.a, `${g.v}${g.t ? ' · ' + g.t : ''}${g.p ? ' · ' + g.p : ''}`, g.x, yt(g.q) + btn(g.u, 'Infos'), g.s, g.u));
const r12 = Y.filter(y => isNew(y[0], y[1])).map(y => row('#4aa3df', '#07131f', y[0], '', y[1], `${y[2]} · ${y[5]}`, '', yt(y[1] + ' live') + btn(y[6], 'Billets'), 0, y[6]));
const rfe = FE.filter(f => isNew(f[1], f[0])).map(f => row('#a78bfa', '#140d26', f[1], '', f[0], `${f[2]} · ${f[3]}, ${f[4]}`, f[7] ? 'Avec ' + f[7] : '', btn(f[8], 'Infos') + btn(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(f[3] + ', ' + f[4])}`, 'Maps'), 0, f[8]));
const n = r10.length + r12.length + rfe.length;
const card = (c, top, num, bot, id) => `<td width="33%" valign="top" style="padding:0 4px"><a href="${SITE}#${id}" style="text-decoration:none"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${c}" style="background-color:${c}"><tr><td style="padding:10px 10px 8px;color:#111111;font-family:${H}"><div style="font-size:15px;line-height:1;white-space:nowrap;font-family:${H}">${top}</div><div style="font-size:58px;line-height:1.05;text-align:center;font-family:${H}">${num}</div><div style="font-size:15px;line-height:1;text-align:right;font-family:${H}">${bot}</div></td></tr></table></a></td>`;
const pl = k => k > 1 ? 'S' : '';
const cards = `<tr><td style="padding:24px 16px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${card(RED, 'À CÔTÉ', r10.length, 'NOUVEAU' + pl(r10.length), 's10')}${card('#4aa3df', 'CETTE ANNÉE', r12.length, 'NOUVEAU' + pl(r12.length), 's12')}${card('#a78bfa', 'FESTIVALS', rfe.length, 'NOUVEAU' + pl(rfe.length), 'sfe')}</tr></table></td></tr>`;
const edito = (t.match(/<div class="edh"><h2>Édito<\/h2><div class="cd" id="cd"><\/div><\/div>\n<p>([\s\S]*?)<\/p>/) || [])[1] || '';
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>Bibiche Metal Newsletter : les nouveautés</title></head>
<body bgcolor="#0f0e0d" style="margin:0;padding:0;background-color:#0f0e0d">
<div style="display:none;max-height:0;overflow:hidden">${n} nouveauté${n > 1 ? 's' : ''} rock et métal depuis la dernière édition.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0f0e0d" style="background-color:#0f0e0d"><tr><td align="center" style="padding:0">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" bgcolor="#0f0e0d" style="max-width:640px;width:100%;background-color:#0f0e0d">
<tr><td bgcolor="#000000" style="background-color:#000000;padding:0;line-height:0;font-size:0"><a href="${SITE}"><img src="cid:att0" width="640" alt="Bibiche Metal Newsletter" style="display:block;width:100%;max-width:640px;height:auto;border:0"></a></td></tr>
<tr><td bgcolor="${RED}" style="background-color:${RED};padding:14px 20px;font-family:${B};font-size:16px;color:#ffffff"><b>Édition n°${ed[1] || ''}</b> · ${esc(ed[2] || '')} · les nouveautés</td></tr>
<tr><td style="padding:26px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#1a1816" style="background-color:#1a1816;border-left:6px solid ${RED}"><tr><td style="padding:20px 22px 22px;font-family:${B};font-size:16px;line-height:1.6;color:#efe6d4"><div style="font-size:34px;line-height:1.1;color:#efe6d4;margin-bottom:10px;font-family:${H}">Édito</div>${edito}</td></tr></table></td></tr>
${cards}
${section('s10', RED, '#5a110c', 'À côté de chez vous', 'Les 10 prochains jours', r10)}
${section('s12', '#4aa3df', '#103a63', 'À réserver', 'Les grandes salles parisiennes', r12)}
${section('sfe', '#a78bfa', '#38226a', 'Road trip', 'Les festivals', rfe)}
${n ? '' : `<tr><td style="padding:10px 20px 20px;font-family:${B};color:#cccccc;font-size:15px">Rien de nouveau depuis la dernière édition.</td></tr>`}
<tr><td align="center" style="padding:30px 20px 18px"><a href="${SITE}" style="display:inline-block;padding:16px 26px;background-color:#f39a2b;color:#111111;font-size:22px;text-decoration:none;font-family:${H};letter-spacing:.02em">VOIR TOUTE LA NEWSLETTER</a></td></tr>
<tr><td style="padding:0 20px 28px;font-family:${B};font-size:12px;color:#8a8278;text-align:center">Bibiche Metal Newsletter · rock et métal à Paris et en Europe · préparée par Claude 🤘</td></tr>
</table></td></tr></table></body></html>`;
fs.writeFileSync(out, html);
console.log(JSON.stringify({ day, new: n, r10: r10.length, r12: r12.length, fe: rfe.length }));
