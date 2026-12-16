// Usage: node mail-nouveautes.mjs <index.html> <out.html> [YYYY-MM-DD first-seen day, default today Paris]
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
const btn = (href, label, c) => href ? `<a href="${esc(href)}" style="display:inline-block;padding:8px 14px;border-radius:999px;background-color:${c};color:#111;font-weight:700;font-size:13px;text-decoration:none;font-family:Arial,sans-serif">${label}</a>` : '';
const row = (c, d, title, sub, desc, href, label) => { const [j, n, m, y] = fd(d); return `
<tr><td style="padding:0 0 10px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#141010" style="background-color:#141010;border-left:5px solid ${c};border-radius:4px">
<tr><td width="64" valign="top" style="padding:14px 0 14px 14px;font-family:Arial,sans-serif;color:#fff;text-align:center"><div style="font-size:26px;font-weight:700;line-height:1">${n}</div><div style="font-size:12px;color:#bbb">${m}</div><div style="font-size:11px;color:#888">${j}</div></td>
<td valign="top" style="padding:14px;font-family:Arial,sans-serif"><div style="font-size:16px;font-weight:700;color:#fff">${esc(title)} <span style="display:inline-block;background-color:#f5e6c8;color:#111;font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;vertical-align:middle">Nouveau</span></div>
<div style="font-size:13px;color:${c};margin-top:3px">${esc(sub)}</div>${desc ? `<div style="font-size:13px;color:#ccc;margin-top:6px;line-height:1.45">${esc(desc)}</div>` : ''}
<div style="margin-top:10px">${btn(href, label, c)}</div></td></tr></table></td></tr>`; };
const section = (c, bg, kick, h, rows) => rows.length ? `
<tr><td bgcolor="${bg}" style="background-color:${bg};padding:22px 20px 12px;border-top:5px solid ${c}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-bottom:12px;font-family:Arial,sans-serif"><span style="display:inline-block;background-color:${c};color:#111;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:4px 9px">${kick}</span>
<div style="font-size:22px;color:${c};margin-top:8px">${h}</div></td></tr>${rows.join('')}</table></td></tr>` : '';
const r10 = W.filter(g => isNew(g.d, g.a)).map(g => row('#e3261b', g.d, g.a, `${g.v}${g.t ? ' · ' + g.t : ''}${g.p ? ' · ' + g.p : ''}`, g.x, g.u, 'Infos'));
const r12 = Y.filter(y => isNew(y[0], y[1])).map(y => row('#4aa3df', y[0], y[1], `${y[2]} · ${y[5]}`, '', y[6], 'Billets'));
const rfe = FE.filter(f => isNew(f[1], f[0])).map(f => row('#a78bfa', f[1], f[0], `${f[2]} · ${f[3]}, ${f[4]}`, f[7], f[8], 'Infos'));
const n = r10.length + r12.length + rfe.length;
const edito = (t.match(/<div class="edh"><h2>Édito<\/h2><div class="cd" id="cd"><\/div><\/div>\n<p>([\s\S]*?)<\/p>/) || [])[1] || '';
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bibiche Metal Newsletter : les nouveautés</title></head>
<body bgcolor="#050404" style="margin:0;padding:0;background-color:#050404">
<div style="display:none;max-height:0;overflow:hidden">${n} nouveauté${n > 1 ? 's' : ''} rock et métal depuis la dernière édition.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#050404" style="background-color:#050404"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" bgcolor="#0b0808" style="max-width:640px;width:100%;background-color:#0b0808">
<tr><td bgcolor="#000000" align="center" style="background-color:#000000;padding:30px 20px 24px;border-bottom:4px solid #e3261b"><a href="${SITE}" style="text-decoration:none"><div style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:13px;letter-spacing:6px;color:#f5e6c8;text-transform:uppercase">Les Bibiches présentent</div><div style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:46px;line-height:1.05;font-weight:900;letter-spacing:2px;color:#e3261b;text-transform:uppercase;margin-top:6px">Bibiche Metal</div><div style="font-family:Impact,'Arial Black',Arial,sans-serif;font-size:22px;letter-spacing:8px;color:#ffffff;text-transform:uppercase;margin-top:4px">Newsletter</div><div style="font-family:Arial,sans-serif;font-size:18px;color:#e3261b;margin-top:8px">🤘</div></a></td></tr>
<tr><td bgcolor="#e3261b" style="background-color:#e3261b;padding:8px 20px;font-family:Arial,sans-serif;font-size:13px;color:#fff"><b>Édition n°${ed[1] || ''}</b> · ${esc(ed[2] || '')} · Les nouveautés</td></tr>
<tr><td style="padding:22px 20px;font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#e8e2d8"><div style="font-family:Arial,sans-serif;font-size:12px;font-weight:700;letter-spacing:1px;color:#f5e6c8;text-transform:uppercase;margin-bottom:8px">Salut les Bibiches</div>${edito}</td></tr>
${section('#e3261b', '#3b0b08', 'À côté de chez vous', 'Les 10 prochains jours', r10)}
${section('#4aa3df', '#0b2540', 'À réserver', 'Les grandes salles parisiennes', r12)}
${section('#a78bfa', '#251744', 'Road trip', 'Les festivals', rfe)}
${n ? '' : '<tr><td style="padding:10px 20px 20px;font-family:Arial,sans-serif;color:#ccc;font-size:14px">Rien de nouveau depuis la dernière édition.</td></tr>'}
<tr><td align="center" style="padding:26px 20px 30px"><a href="${SITE}" style="display:inline-block;padding:14px 26px;border-radius:999px;background-color:#f39a2b;color:#111;font-weight:700;font-size:15px;text-decoration:none;font-family:Arial,sans-serif">Voir la newsletter complète</a></td></tr>
<tr><td style="padding:0 20px 24px;font-family:Arial,sans-serif;font-size:11px;color:#777;text-align:center">Bibiche Metal Newsletter · rock et métal à Paris et en Europe · préparée par Claude</td></tr>
</table></td></tr></table></body></html>`;
fs.writeFileSync(out, html);
console.log(JSON.stringify({ day, new: n, r10: r10.length, r12: r12.length, fe: rfe.length }));
