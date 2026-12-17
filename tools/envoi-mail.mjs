// Envoie le mail Metal Radar par le SMTP de Gmail, expéditeur « Metal Radar ».
// Usage: GMAIL_USER=... GMAIL_APP_PASSWORD=... node tools/envoi-mail.mjs <dossier mail-images> <nb nouveautés> [test]
import fs from 'fs'; import path from 'path'; import nodemailer from 'nodemailer';
const [,, dir, n, test] = process.argv;
const user = process.env.GMAIL_USER, pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
if (!user || !pass) { console.error('Secrets GMAIL_USER ou GMAIL_APP_PASSWORD manquants'); process.exit(1); }
const html = fs.readFileSync(path.join(dir, 'final.html'), 'utf8');
const text = fs.readFileSync(path.join(dir, 'texte.txt'), 'utf8');
const att = JSON.parse(fs.readFileSync(path.join(dir, 'attachments.json'), 'utf8'))
  .map((a, i) => ({ filename: a.filename, path: a.content.split(':').slice(2).join(':'), cid: 'att' + i, contentDisposition: 'inline' }));
const N = Number(n);
const subject = `${test ? '[Test] ' : ''}Metal Radar : ${N} nouveauté${N > 1 ? 's' : ''}`;
const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
// Adresse « +metalradar » : Apple Mail remplace le nom d'une adresse connue (la sienne) par celui de la fiche contact.
const fromAddr = user.replace('@', '+metalradar@');
const info = await t.sendMail({ from: { name: 'Metal Radar', address: fromAddr }, replyTo: user, to: user, subject, html, text, attachments: att });
console.log('Envoyé :', subject, info.messageId);
