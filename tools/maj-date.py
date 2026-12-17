#!/usr/bin/env python3
"""Met a jour la ligne 'Derniere mise a jour' (#gentime) de la page.
Usage: maj-date.py FICHIER [DUREE]  ex. DUREE = "2 minutes environ" ou "1 heure environ".
Sans DUREE, garde la duree deja ecrite. A lancer avant CHAQUE publication."""
import sys,re,datetime,zoneinfo
p=sys.argv[1];t=open(p).read()
n=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Paris'))
J=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];M=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
m=re.search(r'<p class="gen" id="gentime">(.*?)</p>',t,re.S);assert m
old=m.group(1);dm=re.search(r'générée en ([^.<]+)',old)
dur=sys.argv[2] if len(sys.argv)>2 else (dm.group(1) if dm else 'quelques minutes')
h=f"{n.hour} h {n.minute:02d}"
new=f'<b>Dernière mise à jour :</b> {J[n.weekday()]} {n.day} {M[n.month-1]} {n.year} à {h}, générée en {dur}.'
t=t.replace(m.group(0),f'<p class="gen" id="gentime">{new}</p>')
open(p,'w').write(t);print(new)
